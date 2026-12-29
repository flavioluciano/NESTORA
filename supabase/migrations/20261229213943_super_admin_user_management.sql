-- Super Admin manages platform user accounts only.
-- Family ledgers stay isolated: Super Admin cannot read household snapshots.

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  action text not null,
  target_user_id uuid,
  target_email text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_at_idx
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;

drop policy if exists admin_audit_logs_select_super_admin on public.admin_audit_logs;
create policy admin_audit_logs_select_super_admin
on public.admin_audit_logs for select
to authenticated
using (public.is_super_admin());

grant select on public.admin_audit_logs to authenticated;
grant select, insert, update, delete on public.admin_audit_logs to service_role;

create or replace function public.ensure_family_workspace()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  fid uuid;
  display_name text;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  if public.is_super_admin() then
    raise exception 'Super admin accounts do not have a family workspace';
  end if;

  select family_id
    into fid
  from public.family_memberships
  where user_id = auth.uid()
  order by created_at asc
  limit 1;

  if fid is not null then
    return fid;
  end if;

  select coalesce(full_name, email, 'Família')
    into display_name
  from public.profiles
  where id = auth.uid();

  insert into public.families (name, created_by)
  values (coalesce(display_name, 'Família'), auth.uid())
  returning id into fid;

  insert into public.family_memberships (family_id, user_id, role)
  values (fid, auth.uid(), 'owner');

  insert into public.family_snapshots (family_id, payload, updated_by)
  values (fid, '{}'::jsonb, auth.uid());

  return fid;
end;
$$;

drop policy if exists snapshots_select_member on public.family_snapshots;
create policy snapshots_select_member
on public.family_snapshots for select
to authenticated
using (public.is_family_member(family_id));

-- Remove the accidental family workspace created when Super Admin first signed in.
delete from public.families
where created_by in (select id from public.profiles where is_super_admin = true);

create or replace function public.admin_assert_super_admin()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_super_admin() then
    raise exception 'Only the system Super Admin can manage user accounts';
  end if;
end;
$$;

create or replace function public.admin_write_audit(
  p_action text,
  p_target_user_id uuid,
  p_target_email text,
  p_details jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.admin_audit_logs (actor_id, action, target_user_id, target_email, details)
  values (auth.uid(), p_action, p_target_user_id, p_target_email, coalesce(p_details, '{}'::jsonb));
end;
$$;

create or replace function public.admin_user_status(
  p_is_super_admin boolean,
  p_banned_until timestamptz,
  p_confirmed_at timestamptz
)
returns text
language sql
immutable
as $$
  select case
    when p_is_super_admin then 'super_admin'
    when p_banned_until is not null and p_banned_until > now() then 'suspended'
    when p_confirmed_at is null then 'unconfirmed'
    else 'active'
  end;
$$;

create or replace function public.admin_overview_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  result jsonb;
begin
  perform public.admin_assert_super_admin();

  select jsonb_build_object(
    'total_users', count(*) filter (where coalesce(p.is_super_admin, false) = false),
    'active_users', count(*) filter (
      where coalesce(p.is_super_admin, false) = false
        and (u.banned_until is null or u.banned_until <= now())
        and u.email_confirmed_at is not null
    ),
    'suspended_users', count(*) filter (
      where coalesce(p.is_super_admin, false) = false
        and u.banned_until is not null
        and u.banned_until > now()
    ),
    'unconfirmed_users', count(*) filter (
      where coalesce(p.is_super_admin, false) = false
        and u.email_confirmed_at is null
    ),
    'family_workspaces', (select count(*) from public.families),
    'super_admins', count(*) filter (where coalesce(p.is_super_admin, false) = true)
  )
  into result
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.deleted_at is null;

  return result;
end;
$$;

create or replace function public.admin_list_users(
  p_search text default null,
  p_status text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  result jsonb;
  needle text := nullif(trim(coalesce(p_search, '')), '');
begin
  perform public.admin_assert_super_admin();

  select coalesce(jsonb_agg(row_data order by created_at desc), '[]'::jsonb)
  into result
  from (
    select
      u.created_at,
      jsonb_build_object(
        'id', u.id,
        'email', u.email,
        'full_name', coalesce(p.full_name, ''),
        'is_super_admin', coalesce(p.is_super_admin, false),
        'confirmed', u.email_confirmed_at is not null,
        'banned', u.banned_until is not null and u.banned_until > now(),
        'status', public.admin_user_status(coalesce(p.is_super_admin, false), u.banned_until, u.email_confirmed_at),
        'created_at', u.created_at,
        'last_sign_in_at', u.last_sign_in_at,
        'family_id', f.id,
        'family_name', f.name,
        'family_role', m.role
      ) as row_data
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join lateral (
      select fm.family_id, fm.role
      from public.family_memberships fm
      where fm.user_id = u.id
      order by fm.created_at asc
      limit 1
    ) m on true
    left join public.families f on f.id = m.family_id
    where u.deleted_at is null
      and (
        needle is null
        or u.email ilike '%' || needle || '%'
        or coalesce(p.full_name, '') ilike '%' || needle || '%'
        or coalesce(f.name, '') ilike '%' || needle || '%'
      )
      and (
        p_status is null
        or p_status = ''
        or p_status = 'all'
        or public.admin_user_status(coalesce(p.is_super_admin, false), u.banned_until, u.email_confirmed_at) = p_status
      )
  ) listed;

  return result;
end;
$$;

create or replace function public.admin_get_user(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  result jsonb;
begin
  perform public.admin_assert_super_admin();

  select jsonb_build_object(
    'id', u.id,
    'email', u.email,
    'full_name', coalesce(p.full_name, ''),
    'is_super_admin', coalesce(p.is_super_admin, false),
    'confirmed', u.email_confirmed_at is not null,
    'banned', u.banned_until is not null and u.banned_until > now(),
    'banned_until', u.banned_until,
    'status', public.admin_user_status(coalesce(p.is_super_admin, false), u.banned_until, u.email_confirmed_at),
    'created_at', u.created_at,
    'last_sign_in_at', u.last_sign_in_at,
    'memberships', coalesce((
      select jsonb_agg(jsonb_build_object(
        'family_id', f.id,
        'family_name', f.name,
        'role', m.role,
        'created_at', m.created_at
      ) order by m.created_at)
      from public.family_memberships m
      join public.families f on f.id = m.family_id
      where m.user_id = u.id
    ), '[]'::jsonb)
  )
  into result
  from auth.users u
  left join public.profiles p on p.id = u.id
  where u.id = p_user_id
    and u.deleted_at is null;

  if result is null then
    raise exception 'User not found';
  end if;

  return result;
end;
$$;

create or replace function public.admin_create_user(
  p_email text,
  p_password text,
  p_full_name text,
  p_confirm boolean default true
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  new_id uuid := gen_random_uuid();
  inst uuid;
  clean_email text := lower(trim(p_email));
  clean_name text := nullif(trim(coalesce(p_full_name, '')), '');
begin
  perform public.admin_assert_super_admin();

  if clean_email is null or position('@' in clean_email) = 0 then
    raise exception 'A valid email is required';
  end if;
  if p_password is null or length(p_password) < 6 then
    raise exception 'Password must have at least 6 characters';
  end if;
  if exists (select 1 from auth.users where lower(email) = clean_email and deleted_at is null) then
    raise exception 'A user with this email already exists';
  end if;

  select instance_id into inst from auth.users limit 1;
  if inst is null then
    inst := '00000000-0000-0000-0000-000000000000';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    inst,
    new_id,
    'authenticated',
    'authenticated',
    clean_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')),
    case when coalesce(p_confirm, true) then now() else null end,
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', coalesce(clean_name, split_part(clean_email, '@', 1))),
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

  insert into auth.identities (
    id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(),
    new_id::text,
    new_id,
    jsonb_build_object(
      'sub', new_id::text,
      'email', clean_email,
      'full_name', coalesce(clean_name, split_part(clean_email, '@', 1)),
      'email_verified', coalesce(p_confirm, true),
      'phone_verified', false
    ),
    'email',
    now(),
    now(),
    now()
  );

  perform public.admin_write_audit(
    'user.create',
    new_id,
    clean_email,
    jsonb_build_object('full_name', coalesce(clean_name, split_part(clean_email, '@', 1)), 'confirmed', coalesce(p_confirm, true))
  );

  return public.admin_get_user(new_id);
end;
$$;

create or replace function public.admin_update_user(
  p_user_id uuid,
  p_full_name text,
  p_email text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target public.profiles%rowtype;
  clean_email text := nullif(lower(trim(coalesce(p_email, ''))), '');
  clean_name text := nullif(trim(coalesce(p_full_name, '')), '');
begin
  perform public.admin_assert_super_admin();

  select * into target from public.profiles where id = p_user_id;
  if not found then
    raise exception 'User not found';
  end if;
  if target.is_super_admin then
    raise exception 'Super Admin accounts cannot be changed from user management';
  end if;
  if clean_name is null then
    raise exception 'Name is required';
  end if;

  if clean_email is not null then
    if position('@' in clean_email) = 0 then
      raise exception 'A valid email is required';
    end if;
    if exists (
      select 1 from auth.users
      where lower(email) = clean_email
        and id <> p_user_id
        and deleted_at is null
    ) then
      raise exception 'A user with this email already exists';
    end if;

    update auth.users
      set email = clean_email,
          updated_at = now()
    where id = p_user_id;

    update auth.identities
      set identity_data = coalesce(identity_data, '{}'::jsonb) || jsonb_build_object('email', clean_email),
          updated_at = now()
    where user_id = p_user_id
      and provider = 'email';
  end if;

  update public.profiles
    set full_name = clean_name,
        email = coalesce(clean_email, email),
        updated_at = now()
  where id = p_user_id;

  update auth.users
    set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', clean_name),
        updated_at = now()
  where id = p_user_id;

  perform public.admin_write_audit(
    'user.update',
    p_user_id,
    coalesce(clean_email, target.email),
    jsonb_build_object('full_name', clean_name, 'email', coalesce(clean_email, target.email))
  );

  return public.admin_get_user(p_user_id);
end;
$$;

create or replace function public.admin_set_password(
  p_user_id uuid,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, extensions
as $$
declare
  target public.profiles%rowtype;
begin
  perform public.admin_assert_super_admin();

  select * into target from public.profiles where id = p_user_id;
  if not found then
    raise exception 'User not found';
  end if;
  if target.is_super_admin then
    raise exception 'Super Admin accounts cannot be changed from user management';
  end if;
  if p_password is null or length(p_password) < 6 then
    raise exception 'Password must have at least 6 characters';
  end if;

  update auth.users
    set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
        updated_at = now()
  where id = p_user_id;

  perform public.admin_write_audit('user.set_password', p_user_id, target.email, '{}'::jsonb);
  return public.admin_get_user(p_user_id);
end;
$$;

create or replace function public.admin_set_banned(
  p_user_id uuid,
  p_banned boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target public.profiles%rowtype;
begin
  perform public.admin_assert_super_admin();

  if p_user_id = auth.uid() then
    raise exception 'You cannot suspend your own Super Admin account';
  end if;

  select * into target from public.profiles where id = p_user_id;
  if not found then
    raise exception 'User not found';
  end if;
  if target.is_super_admin then
    raise exception 'Super Admin accounts cannot be changed from user management';
  end if;

  update auth.users
    set banned_until = case when p_banned then now() + interval '100 years' else null end,
        updated_at = now()
  where id = p_user_id;

  perform public.admin_write_audit(
    case when p_banned then 'user.suspend' else 'user.reactivate' end,
    p_user_id,
    target.email,
    jsonb_build_object('banned', p_banned)
  );

  return public.admin_get_user(p_user_id);
end;
$$;

create or replace function public.admin_confirm_email(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target public.profiles%rowtype;
begin
  perform public.admin_assert_super_admin();

  select * into target from public.profiles where id = p_user_id;
  if not found then
    raise exception 'User not found';
  end if;
  if target.is_super_admin then
    raise exception 'Super Admin accounts cannot be changed from user management';
  end if;

  update auth.users
    set email_confirmed_at = coalesce(email_confirmed_at, now()),
        updated_at = now()
  where id = p_user_id;

  update auth.identities
    set identity_data = coalesce(identity_data, '{}'::jsonb) || jsonb_build_object('email_verified', true),
        updated_at = now()
  where user_id = p_user_id
    and provider = 'email';

  perform public.admin_write_audit('user.confirm_email', p_user_id, target.email, '{}'::jsonb);
  return public.admin_get_user(p_user_id);
end;
$$;

create or replace function public.admin_delete_user(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  target public.profiles%rowtype;
begin
  perform public.admin_assert_super_admin();

  if p_user_id = auth.uid() then
    raise exception 'You cannot delete your own Super Admin account';
  end if;

  select * into target from public.profiles where id = p_user_id;
  if not found then
    raise exception 'User not found';
  end if;
  if target.is_super_admin then
    raise exception 'Super Admin accounts cannot be changed from user management';
  end if;

  -- Remove family workspaces owned by this account. Household data is deleted with the account,
  -- never opened or edited by Super Admin.
  delete from public.families
  where created_by = p_user_id;

  delete from public.family_memberships
  where user_id = p_user_id;

  perform public.admin_write_audit('user.delete', p_user_id, target.email, jsonb_build_object('full_name', target.full_name));

  delete from auth.users where id = p_user_id;

  return jsonb_build_object('deleted', true, 'id', p_user_id, 'email', target.email);
end;
$$;

create or replace function public.admin_list_audit(p_limit integer default 40)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  perform public.admin_assert_super_admin();

  select coalesce(jsonb_agg(row_data order by created_at desc), '[]'::jsonb)
  into result
  from (
    select
      l.created_at,
      jsonb_build_object(
        'id', l.id,
        'action', l.action,
        'actor_id', l.actor_id,
        'actor_email', actor.email,
        'target_user_id', l.target_user_id,
        'target_email', l.target_email,
        'details', l.details,
        'created_at', l.created_at
      ) as row_data
    from public.admin_audit_logs l
    left join public.profiles actor on actor.id = l.actor_id
    order by l.created_at desc
    limit greatest(1, least(coalesce(p_limit, 40), 100))
  ) listed;

  return result;
end;
$$;

revoke all on function public.admin_assert_super_admin() from public, anon, authenticated;
revoke all on function public.admin_write_audit(text, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function public.admin_user_status(boolean, timestamptz, timestamptz) from public, anon;
revoke all on function public.admin_overview_stats() from public, anon;
revoke all on function public.admin_list_users(text, text) from public, anon;
revoke all on function public.admin_get_user(uuid) from public, anon;
revoke all on function public.admin_create_user(text, text, text, boolean) from public, anon;
revoke all on function public.admin_update_user(uuid, text, text) from public, anon;
revoke all on function public.admin_set_password(uuid, text) from public, anon;
revoke all on function public.admin_set_banned(uuid, boolean) from public, anon;
revoke all on function public.admin_confirm_email(uuid) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
revoke all on function public.admin_list_audit(integer) from public, anon;

grant execute on function public.admin_user_status(boolean, timestamptz, timestamptz) to authenticated, service_role;
grant execute on function public.admin_overview_stats() to authenticated, service_role;
grant execute on function public.admin_list_users(text, text) to authenticated, service_role;
grant execute on function public.admin_get_user(uuid) to authenticated, service_role;
grant execute on function public.admin_create_user(text, text, text, boolean) to authenticated, service_role;
grant execute on function public.admin_update_user(uuid, text, text) to authenticated, service_role;
grant execute on function public.admin_set_password(uuid, text) to authenticated, service_role;
grant execute on function public.admin_set_banned(uuid, boolean) to authenticated, service_role;
grant execute on function public.admin_confirm_email(uuid) to authenticated, service_role;
grant execute on function public.admin_delete_user(uuid) to authenticated, service_role;
grant execute on function public.admin_list_audit(integer) to authenticated, service_role;
