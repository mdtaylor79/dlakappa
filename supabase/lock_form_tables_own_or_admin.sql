-- ============================================================
-- Lock down portal form tables (Dec 17, 2026)
--
-- Before: any signed-in brother could READ and EDIT every row in these
-- tables (payee Zelle info, mailing addresses, bank names, emergency
-- contacts) and could change a request's status (e.g. mark his own
-- budget request "Approved").
--
-- After:
--   * Read:  a brother sees only rows he submitted (submitted_by = his
--            login, or the row's email matches his sign-in email);
--            admins (members.is_admin, via public.is_admin()) see all.
--   * Edit:  admins only.
--   * Add:   unchanged (forms keep working).
--   * New column submitted_by is stamped automatically with the
--     submitter's login, so the form can read back the row it just
--     saved (for its reference number) even if he typed another email.
-- business_directory is left as is (a shared directory with its own rules).
-- ============================================================

do $$
declare
  t   text;
  pol record;
  has_email boolean;
  own text;
begin
  foreach t in array array['budget_requests','payment_requests','reimbursement_requests','flyer_requests',
                           'event_submissions','post_event_summaries','committee_signups','bylaw_proposals',
                           'new_candidate_forms','reclamation_forms','volunteers'] loop

    execute format('alter table public.%I add column if not exists submitted_by uuid default auth.uid()', t);

    -- remove the old wide-open read and edit rules
    for pol in select policyname from pg_policies
               where schemaname = 'public' and tablename = t and cmd in ('SELECT','UPDATE','DELETE') loop
      execute format('drop policy %I on public.%I', pol.policyname, t);
    end loop;

    select exists(select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = t and column_name = 'email') into has_email;
    own := 'submitted_by = (select auth.uid())';
    if has_email then
      own := own || ' or lower(email) = lower((select auth.jwt()) ->> ''email'')';
    end if;

    execute format('create policy "Own rows or admin can read" on public.%I for select to authenticated using ((%s) or (select public.is_admin()))', t, own);
    execute format('create policy "Admins can update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "Admins can delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);

    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
    execute format('revoke select, update, delete on public.%I from anon', t);
  end loop;
end $$;

-- Undo (restores the old open rules; not recommended):
--   for each table: drop the three policies above, then
--   create policy "Allow authenticated select" on public.<t> for select to authenticated using (true);
--   create policy "Allow authenticated update" on public.<t> for update to authenticated using (true);
