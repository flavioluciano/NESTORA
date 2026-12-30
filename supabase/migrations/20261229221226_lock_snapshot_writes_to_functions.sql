-- Household snapshots are written only by the nestora-household Edge Function
-- using the service role. Signed-in family members can still read their own snapshot.

drop policy if exists snapshots_insert_member on public.family_snapshots;
drop policy if exists snapshots_update_member on public.family_snapshots;

revoke insert, update on public.family_snapshots from authenticated;
grant select on public.family_snapshots to authenticated;
grant select, insert, update, delete on public.family_snapshots to service_role;
