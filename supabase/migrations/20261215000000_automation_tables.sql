-- Tables for the weekly competitor analysis automation (n8n writes, the frontend reads).
-- Apply with: npx supabase migration up

create table public.competitors (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  website    text not null,
  focus      text not null default '',
  created_at timestamptz not null default now()
);

create table public.analyses (
  id         uuid primary key default gen_random_uuid(),
  kind       text not null check (kind in ('cogitate', 'market', 'competitor')),
  subject    text not null,
  url        text,
  summary    text not null default '',
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.suggestions (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  format     text not null check (format in ('Long-form article', 'LinkedIn post', 'Video script')),
  persona    text not null,
  reason     text not null default '',
  source     text not null default 'weekly analysis',
  status     text not null default 'New' check (status in ('New', 'Used', 'Dismissed')),
  created_at timestamptz not null default now()
);

create index analyses_created_idx on public.analyses (created_at desc);
create index suggestions_created_idx on public.suggestions (created_at desc);

-- DEVELOPMENT ONLY: open access, same as the other tables. Tighten when sign-in is added.
alter table public.competitors enable row level security;
alter table public.analyses    enable row level security;
alter table public.suggestions enable row level security;

create policy "dev full access" on public.competitors for all to anon, authenticated using (true) with check (true);
create policy "dev full access" on public.analyses    for all to anon, authenticated using (true) with check (true);
create policy "dev full access" on public.suggestions for all to anon, authenticated using (true) with check (true);

grant select, insert, update, delete on public.competitors, public.analyses, public.suggestions to anon, authenticated;
