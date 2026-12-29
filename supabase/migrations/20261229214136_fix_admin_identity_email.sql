-- auth.identities.email is generated; Super Admin writes must not insert or update it.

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
