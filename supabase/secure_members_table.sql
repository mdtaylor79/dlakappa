-- Lock down public.members (applied 2026-12-14)
-- Before: four policies allowed anyone, even without signing in, to read,
-- add, edit and delete every member; the is_admin safeguard never ran
-- (it checked current_user, which is always 'postgres' inside a
-- SECURITY DEFINER function); members could edit their own dues.

-- 1) Remove the allow-everything policies and the old own-row policies
drop policy if exists admin_select_all       on public.members;
drop policy if exists admin_insert           on public.members;
drop policy if exists admin_update_all       on public.members;
drop policy if exists admin_delete           on public.members;
drop policy if exists "members read own row"   on public.members;
drop policy if exists "members update own row" on public.members;

-- 2) Signed-in members see and edit their own row; admins see and edit all
create policy "Members read own row, admins read all"
  on public.members for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "Members update own row, admins update all"
  on public.members for update to authenticated
  using (id = (select auth.uid()) or public.is_admin())
  with check (id = (select auth.uid()) or public.is_admin());

create policy "Admins add members"
  on public.members for insert to authenticated
  with check (public.is_admin());

create policy "Admins delete members"
  on public.members for delete to authenticated
  using (public.is_admin());

-- 3) The public (signed-out) key gets no access at all; trim extra rights
revoke all on public.members from anon;
revoke truncate, references, trigger on public.members from authenticated;

-- 4) Working safeguard: a non-admin editing his own row can change only
--    name, phone and email. Dues, tier, join date and admin status stay put.
create or replace function public.protect_admin_fields()
returns trigger language plpgsql security definer set search_path = public as $$
declare jwt_role text := coalesce(current_setting('request.jwt.claims', true)::json->>'role', '');
begin
  -- Dashboard SQL / migrations (no API caller), server jobs, and admins
  if jwt_role in ('', 'service_role') or public.is_admin() then
    return new;
  end if;
  new.id              := old.id;
  new.is_admin        := old.is_admin;
  new.dues_paid       := old.dues_paid;
  new.chapter_dues    := old.chapter_dues;
  new.province_dues   := old.province_dues;
  new.ihq_dues        := old.ihq_dues;
  new.swp_life        := old.swp_life;
  new.ihq_life        := old.ihq_life;
  new.membership_tier := old.membership_tier;
  new.join_date       := old.join_date;
  new.created_at      := old.created_at;
  return new;
end $$;

revoke execute on function public.protect_admin_fields() from public, anon, authenticated;
