-- Uprooters Club: who said yes to news by email. Paste into Supabase → SQL Editor → Run. Safe to run twice.
-- Empty means no. Deleting an account deletes this with it.
alter table public.members add column if not exists news_at timestamptz;  -- when they said yes
alter table public.members add column if not exists news_words text;      -- which wording they said yes to
notify pgrst, 'reload schema';
select 'Done' as "News by email";
