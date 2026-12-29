-- System super admin for Nestora platform operations.
-- Authorization lives on public.profiles.is_super_admin, which users cannot change.

alter table public.profiles
  add column if not exists is_super_admin boolean not null default false;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select p.is_super_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated, service_role;

create or replace function public.protect_super_admin_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_super_admin is distinct from old.is_super_admin
     and auth.uid() is not null then
    raise exception 'Super admin status cannot be changed from the app';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_super_admin_flag() from public, anon, authenticated;

drop trigger if exists profiles_protect_super_admin on public.profiles;
create trigger profiles_protect_super_admin
before update on public.profiles
for each row execute function public.protect_super_admin_flag();

grant select on public.profiles to authenticated;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_super_admin());

drop policy if exists families_select_member on public.families;
create policy families_select_member
on public.families for select
to authenticated
using (public.is_family_member(id) or public.is_super_admin());

drop policy if exists memberships_select_own on public.family_memberships;
create policy memberships_select_own
on public.family_memberships for select
to authenticated
using (user_id = auth.uid() or public.is_family_member(family_id) or public.is_super_admin());

drop policy if exists snapshots_select_member on public.family_snapshots;
create policy snapshots_select_member
on public.family_snapshots for select
to authenticated
using (public.is_family_member(family_id) or public.is_super_admin());
