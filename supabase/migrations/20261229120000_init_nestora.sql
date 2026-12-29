-- Nestora family workspace schema
-- Auth users own a family membership. Household state is stored as a JSON snapshot
-- protected by row-level security.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.families (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Família',
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.family_memberships (
  family_id uuid not null references public.families (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'adult', 'restricted', 'child')),
  created_at timestamptz not null default now(),
  primary key (family_id, user_id)
);

create index if not exists family_memberships_user_id_idx
  on public.family_memberships (user_id);

create table if not exists public.family_snapshots (
  family_id uuid primary key references public.families (id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists families_set_updated_at on public.families;
create trigger families_set_updated_at
before update on public.families
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(public.profiles.full_name, excluded.full_name),
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_family_member(target_family_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.family_memberships
    where family_id = target_family_id
      and user_id = auth.uid()
  );
$$;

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

alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_memberships enable row level security;
alter table public.family_snapshots enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
on public.profiles for select
to authenticated
using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists families_select_member on public.families;
create policy families_select_member
on public.families for select
to authenticated
using (public.is_family_member(id));

drop policy if exists families_update_member on public.families;
create policy families_update_member
on public.families for update
to authenticated
using (public.is_family_member(id))
with check (public.is_family_member(id));

drop policy if exists memberships_select_own on public.family_memberships;
create policy memberships_select_own
on public.family_memberships for select
to authenticated
using (user_id = auth.uid() or public.is_family_member(family_id));

drop policy if exists snapshots_select_member on public.family_snapshots;
create policy snapshots_select_member
on public.family_snapshots for select
to authenticated
using (public.is_family_member(family_id));

drop policy if exists snapshots_insert_member on public.family_snapshots;
create policy snapshots_insert_member
on public.family_snapshots for insert
to authenticated
with check (public.is_family_member(family_id));

drop policy if exists snapshots_update_member on public.family_snapshots;
create policy snapshots_update_member
on public.family_snapshots for update
to authenticated
using (public.is_family_member(family_id))
with check (public.is_family_member(family_id));

grant usage on schema public to anon, authenticated, service_role;
grant select, update on public.profiles to authenticated;
grant select, update on public.families to authenticated;
grant select on public.family_memberships to authenticated;
grant select, insert, update on public.family_snapshots to authenticated;
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.families to service_role;
grant select, insert, update, delete on public.family_memberships to service_role;
grant select, insert, update, delete on public.family_snapshots to service_role;

revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.ensure_family_workspace() from public, anon;
revoke all on function public.is_family_member(uuid) from public, anon;
grant execute on function public.ensure_family_workspace() to authenticated, service_role;
grant execute on function public.is_family_member(uuid) to authenticated, service_role;

insert into storage.buckets (id, name, public)
values ('family-documents', 'family-documents', false)
on conflict (id) do nothing;

drop policy if exists family_documents_select on storage.objects;
create policy family_documents_select
on storage.objects for select
to authenticated
using (
  bucket_id = 'family-documents'
  and public.is_family_member(((storage.foldername(name))[1])::uuid)
);

drop policy if exists family_documents_insert on storage.objects;
create policy family_documents_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'family-documents'
  and public.is_family_member(((storage.foldername(name))[1])::uuid)
);

drop policy if exists family_documents_update on storage.objects;
create policy family_documents_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'family-documents'
  and public.is_family_member(((storage.foldername(name))[1])::uuid)
)
with check (
  bucket_id = 'family-documents'
  and public.is_family_member(((storage.foldername(name))[1])::uuid)
);

drop policy if exists family_documents_delete on storage.objects;
create policy family_documents_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'family-documents'
  and public.is_family_member(((storage.foldername(name))[1])::uuid)
);
