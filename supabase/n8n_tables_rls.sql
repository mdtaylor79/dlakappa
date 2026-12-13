-- n8n tables in public: second lock (applied 2026-12-13)
-- n8n connects as the tables' owner (dlakappas). Owners skip RLS unless it is
-- forced, so n8n keeps working. The public API roles (anon, authenticated) had
-- no grants on these tables before this change; RLS is defense in depth.

-- 1) Let the postgres user act as the table owner (only the owner can change RLS)
grant dlakappas to postgres with set true;

-- 2) Turn on RLS for every n8n table that doesn't have it
set local role dlakappas;
do $$
declare t record;
begin
  for t in
    select c.relname from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
      and not c.relrowsecurity and pg_get_userbyid(c.relowner) = 'dlakappas'
  loop
    execute format('alter table public.%I enable row level security', t.relname);
  end loop;
end $$;
reset role;

-- Note: if an n8n update adds new tables, run step 2 again.

-- ── UNDO (only if n8n ever misbehaves because of this) ──────────────
-- set local role dlakappas;
-- do $$
-- declare t record;
-- begin
--   for t in select c.relname from pg_class c
--     where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
--       and pg_get_userbyid(c.relowner) = 'dlakappas'
--   loop
--     execute format('alter table public.%I disable row level security', t.relname);
--   end loop;
-- end $$;
-- reset role;
