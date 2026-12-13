-- Committee Report submissions for the DLA Kappas member portal
-- Builder: /portal/committee-report-builder.html
-- Tracker: /portal/admin-committee-reports.html
-- Email:   Edge Function committee-report-email (called by the builder after upload)

-- ── Meetings that reports are filed against ─────────────────────────
create table if not exists public.committee_report_meetings (
  id           uuid primary key default gen_random_uuid(),
  meeting_date date not null unique,
  due_date     date,
  is_open      boolean not null default true,
  notes        text,
  created_at   timestamptz not null default now()
);

alter table public.committee_report_meetings enable row level security;

create policy "Members can view report meetings"
  on public.committee_report_meetings for select
  to authenticated using (true);

create policy "Admins can add report meetings"
  on public.committee_report_meetings for insert
  to authenticated with check (public.is_admin());

create policy "Admins can update report meetings"
  on public.committee_report_meetings for update
  to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "Admins can delete report meetings"
  on public.committee_report_meetings for delete
  to authenticated using (public.is_admin());

-- ── Report submissions ──────────────────────────────────────────────
create table if not exists public.committee_reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid default auth.uid() references public.members(id) on delete set null,
  reporter_name  text,
  reporter_email text,
  committee      text not null,
  meeting_date   date not null,
  title_font     text not null default 'Poppins',
  title_case     text not null default 'as' check (title_case in ('as','upper')),
  actions        text not null default '',
  celebrations   text not null default '',
  asks           text not null default '',
  days           text not null default '',
  -- [{ "name": "...", "path": "<uid>/<report id>/<file>", "type": "...", "size": 123 }]
  attachments    jsonb not null default '[]'::jsonb,
  slide_path     text,
  slide_format   text check (slide_format in ('pptx','png','jpg','pdf')),
  recipients     text[] not null default '{}',
  cc_email       text,
  status         text not null default 'submitted'
                   check (status in ('submitted','received','returned')),
  email_status   text not null default 'pending'
                   check (email_status in ('pending','sent','failed')),
  email_error    text,
  sort_order     integer,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (committee, meeting_date)
);

create index if not exists committee_reports_meeting_idx on public.committee_reports (meeting_date);
create index if not exists committee_reports_reporter_idx on public.committee_reports (reporter_id);

create or replace function public.set_committee_reports_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists set_committee_reports_updated_at on public.committee_reports;
create trigger set_committee_reports_updated_at
  before update on public.committee_reports
  for each row execute function public.set_committee_reports_updated_at();

-- Members can't set review/email fields themselves; a member's save always
-- re-opens the report as 'submitted' with a fresh 'pending' email.
-- Admins and the Edge Function (service role) can set them.
create or replace function public.guard_committee_report_fields()
returns trigger language plpgsql security definer set search_path = public as $$
declare jwt_role text := coalesce(current_setting('request.jwt.claims', true)::json->>'role', '');
begin
  if jwt_role = 'service_role' or public.is_admin() then
    return new;
  end if;
  new.status       := 'submitted';
  new.email_status := 'pending';
  new.email_error  := null;
  if tg_op = 'UPDATE' then
    new.sort_order  := old.sort_order;
    new.reporter_id := old.reporter_id;
  else
    new.sort_order  := null;
  end if;
  return new;
end $$;

drop trigger if exists guard_committee_report_fields on public.committee_reports;
create trigger guard_committee_report_fields
  before insert or update on public.committee_reports
  for each row execute function public.guard_committee_report_fields();

alter table public.committee_reports enable row level security;

create policy "Members can submit own committee reports"
  on public.committee_reports for insert
  to authenticated with check (reporter_id = (select auth.uid()));

create policy "Members view own committee reports, admins view all"
  on public.committee_reports for select
  to authenticated using (reporter_id = (select auth.uid()) or public.is_admin());

-- Reporters can revise until the Keeper of Records marks it received (or returns it)
create policy "Members update own open reports, admins update all"
  on public.committee_reports for update
  to authenticated
  using ((reporter_id = (select auth.uid()) and status in ('submitted','returned')) or public.is_admin())
  with check ((reporter_id = (select auth.uid())) or public.is_admin());

create policy "Admins can delete committee reports"
  on public.committee_reports for delete
  to authenticated using (public.is_admin());

-- ── Private storage for slides + attachments ────────────────────────
-- Files live at <auth uid>/<report id>/<file name>
insert into storage.buckets (id, name, public, file_size_limit)
values ('committee-reports', 'committee-reports', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = 10485760;

create policy "Members upload to own committee report folder"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'committee-reports'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Members replace files in own committee report folder"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'committee-reports'
         and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Members read own committee report files, admins read all"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'committee-reports'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));

create policy "Members delete own committee report files, admins delete all"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'committee-reports'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));

-- Trigger-only functions: no one should call them through the API.
revoke execute on function public.guard_committee_report_fields() from public, anon, authenticated;
revoke execute on function public.set_committee_reports_updated_at() from public, anon, authenticated;
