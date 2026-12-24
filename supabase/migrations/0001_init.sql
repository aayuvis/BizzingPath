-- Uprooters Club — initial schema (BUILD.md §8). RLS on every table:
-- a user reads and writes only their own rows. Never add a column for visa or
-- immigration status, religion, caste, health, sexual orientation, family
-- plans or age (§9; tests/unit/privacy.test.ts reads this file).

create extension if not exists pgcrypto;

create table public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text,
  timezone text,
  created_at timestamptz not null default now()
);

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  door text check (door in ('expat', 'american')),
  lens text check (lens in ('IN', 'CN', 'DE', 'JP', 'KR', 'US', 'OTHER')),
  secondary_lens text check (secondary_lens in ('IN', 'CN', 'DE', 'JP', 'KR', 'US')),
  other_country_text text,
  years_in_us_band text check (years_in_us_band in ('not_yet', 'lt_6m', '6_24m', 'gt_2y')),
  role_level text,
  industry text,
  goals text[] not null default '{}',
  feedback_heard text[] not null default '{}',
  daily_minutes int,
  reminder_time time,
  voice_on boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.presence_profile (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  score numeric(3, 2) not null,
  trend_30d numeric(4, 2),
  source text not null check (source in ('diagnostic', 'roleplay', 'checkpoint')),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table public.mastery (
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text not null,
  state text not null check (state in ('learn', 'practice', 'apply', 'prove')),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

create table public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  pack_id text not null,
  status text not null check (status in ('started', 'completed')),
  last_step text,
  completed_at timestamptz,
  quiz_score int,
  updated_at timestamptz not null default now(),
  primary key (user_id, pack_id)
);

create table public.quiz_answers (
  user_id uuid not null references auth.users (id) on delete cascade,
  pack_id text not null,
  question_id text not null,
  chosen_index int not null,
  correct boolean not null,
  answered_at timestamptz not null default now()
);
create index on public.quiz_answers (user_id, pack_id);

create table public.roleplay_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  roleplay_id text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  mode text not null check (mode in ('voice', 'text')),
  scores_json jsonb,
  best_line text,
  change_line_json jsonb,
  retry_of uuid references public.roleplay_sessions (id) on delete set null,
  transcript_expires_at timestamptz not null default (now() + interval '30 days')
);
create index on public.roleplay_sessions (user_id, roleplay_id);

-- Transcripts: deleted after 30 days unless the user saves them (§9).
create table public.roleplay_transcripts (
  session_id uuid primary key references public.roleplay_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  transcript_json jsonb not null,
  saved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.challenges (
  user_id uuid not null references auth.users (id) on delete cascade,
  pack_id text not null,
  committed_at timestamptz not null default now(),
  outcome text,
  outcome_at timestamptz,
  primary key (user_id, pack_id, committed_at)
);

create table public.checkpoints (
  user_id uuid not null references auth.users (id) on delete cascade,
  pack_id text not null,
  rating int not null,
  asked_at timestamptz not null default now(),
  re_asked_at timestamptz,
  primary key (user_id, pack_id, asked_at)
);

create table public.phrases_saved (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  phrase_text text not null,
  source_pack_id text,
  created_at timestamptz not null default now()
);

create table public.word_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  word_id text not null,
  box int not null default 0,
  last_seen timestamptz,
  clarity_score numeric(3, 2),
  primary key (user_id, word_id)
);

create table public.rewrites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  stop_phrase_count int not null default 0,
  saved_text text -- null unless the user saves it
);

create table public.tomorrow_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  goal text,
  event_at timestamptz,
  plan_json jsonb,
  debrief_json jsonb
);

create table public.tool_outputs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tool_id text not null,
  output_json jsonb not null,
  saved_at timestamptz not null default now() -- rows exist only when saved
);

create table public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stripe_customer_id text,
  status text,
  plan text,
  renews_at timestamptz
);

create table public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  rollout_pct int not null default 100 check (rollout_pct between 0 and 100)
);

-- ── RLS ───────────────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'presence_profile', 'mastery', 'lesson_progress', 'quiz_answers',
    'roleplay_sessions', 'roleplay_transcripts', 'challenges', 'checkpoints',
    'phrases_saved', 'word_progress', 'rewrites', 'tomorrow_events', 'tool_outputs'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'create policy "own rows" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

alter table public.users enable row level security;
create policy "own row" on public.users for all using (auth.uid() = id) with check (auth.uid() = id);

-- Subscriptions are written by the Stripe webhook (service role); users only read theirs.
alter table public.subscriptions enable row level security;
create policy "read own" on public.subscriptions for select using (auth.uid() = user_id);

-- Flags are readable by everyone signed in; written only by the service role.
alter table public.feature_flags enable row level security;
create policy "read flags" on public.feature_flags for select using (auth.role() = 'authenticated');

-- ── 30-day transcript deletion (§9), run daily by pg_cron or a scheduled job.
create or replace function public.purge_expired_transcripts() returns int
language sql security definer set search_path = public as $$
  with gone as (
    delete from public.roleplay_transcripts t
    using public.roleplay_sessions s
    where t.session_id = s.id and not t.saved and s.transcript_expires_at < now()
    returning 1
  )
  select count(*)::int from gone;
$$;
