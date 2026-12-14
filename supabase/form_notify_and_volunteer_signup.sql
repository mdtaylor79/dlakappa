-- ============================================================
-- Form emails + volunteer sign-up fix (Dec 14, 2026)
--
-- 1. One trigger function, notify_form_submission(), tells the
--    form-notify Edge Function about each new form row. It sends only
--    the table name and row id; the function re-reads the row itself.
--    If the call fails, the form still saves.
-- 2. Nine forms get that trigger. The four old email triggers
--    (which sent from Resend's test address) are removed.
-- 3. The volunteers table gets the missing "anyone can sign up" rule,
--    and signed-in brothers can upload a TABC certificate too.
-- ============================================================

create or replace function public.notify_form_submission()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  begin
    perform net.http_post(
      url     := 'https://eithccduveikejdhvnmq.supabase.co/functions/v1/form-notify',
      body    := jsonb_build_object('table', TG_TABLE_NAME, 'id', NEW.id),
      headers := jsonb_build_object('Content-Type', 'application/json')
    );
  exception when others then
    raise warning 'form-notify call failed for % %: %', TG_TABLE_NAME, NEW.id, sqlerrm;
  end;
  return NEW;
end;
$$;
revoke all on function public.notify_form_submission() from public, anon, authenticated;

-- Old webhook triggers that used onboarding@resend.dev
drop trigger if exists "budget-email-trigger"        on public.budget_requests;
drop trigger if exists "payment-email-trigger"       on public.payment_requests;
drop trigger if exists "reimbursement-email-trigger" on public.reimbursement_requests;
drop trigger if exists "flyer-request-email-trigger" on public.flyer_requests;

do $$
declare t text;
begin
  foreach t in array array['budget_requests','payment_requests','reimbursement_requests','flyer_requests',
                           'new_candidate_forms','reclamation_forms','committee_signups',
                           'post_event_summaries','business_directory'] loop
    execute format('drop trigger if exists form_notify on public.%I', t);
    execute format('create trigger form_notify after insert on public.%I
                    for each row execute function public.notify_form_submission()', t);
  end loop;
end $$;

-- Volunteer sign-up: allow new registrations (status must stay "Registered")
drop policy if exists "Anyone can register to volunteer" on public.volunteers;
create policy "Anyone can register to volunteer" on public.volunteers
  for insert to anon, authenticated
  with check (coalesce(status, 'Registered') = 'Registered');

-- TABC certificate upload for signed-in brothers (anon could already upload)
drop policy if exists "Allow authenticated upload certs" on storage.objects;
create policy "Allow authenticated upload certs" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'volunteer-certs');

-- Undo:
--   drop trigger form_notify on each of the nine tables; drop function public.notify_form_submission();
--   drop policy "Anyone can register to volunteer" on public.volunteers;
--   drop policy "Allow authenticated upload certs" on storage.objects;
