-- Lets a person approve content suggestions on the Competitor Analysis page.
-- Run once in Supabase Studio (SQL Editor) or with: npx supabase migration up

alter table public.suggestions
  add column if not exists approved_by text,
  add column if not exists approved_at timestamptz;

alter table public.suggestions drop constraint if exists suggestions_status_check;
alter table public.suggestions
  add constraint suggestions_status_check
  check (status in ('New', 'Approved', 'Published', 'Used', 'Dismissed'));
