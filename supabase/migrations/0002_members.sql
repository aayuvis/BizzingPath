-- Uprooters Club: members (login and payment). Paste this one file into Supabase → SQL Editor → Run.
-- It does not need 0001. It is safe to run twice.
-- It keeps an email, a plan, a status, dates and Stripe's ids. No lessons, answers, names or progress.
-- Only the server's secret key can read or write: row security is on and there are no public rules.

create table if not exists public.members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  plan text check (plan in ('monthly', 'yearly', 'tester')),
  status text not null default 'none' check (status in ('none', 'trialing', 'active', 'past_due', 'ended', 'tester')),
  access_until timestamptz,
  renews_at timestamptz,
  ends_at timestamptz,
  consent_at timestamptz,
  synced_at timestamptz,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  created_at timestamptz not null default now()
);

-- Who has used a tester code: keyed hashes only, so one email can't use it twice, even with a new account.
create table if not exists public.member_testers (
  code text not null,
  email text not null,
  used_at timestamptz not null default now(),
  primary key (code, email)
);

-- Counters that stop someone asking for thousands of codes. Hashes only, gone after two days.
create table if not exists public.member_hits (
  k text not null,
  since timestamptz not null,
  n int not null default 1,
  primary key (k, since)
);
create index if not exists member_hits_since on public.member_hits (since);

alter table public.members enable row level security;
alter table public.member_testers enable row level security;
alter table public.member_hits enable row level security;
revoke all on public.members, public.member_testers, public.member_hits from anon, authenticated;
grant select, insert, update, delete on public.members, public.member_testers, public.member_hits to service_role;

create or replace function public.members_hit(k text, secs int, most int) returns boolean
language plpgsql security invoker set search_path = '' as $$
declare count_now int;
begin
  delete from public.member_hits h where h.since < now() - interval '2 days';
  insert into public.member_hits as h (k, since)
    values (members_hit.k, to_timestamp(floor(extract(epoch from now()) / secs) * secs))
    on conflict on constraint member_hits_pkey do update set n = h.n + 1
    returning h.n into count_now;
  return count_now <= most;
end $$;

-- One at a time, so the last place can't be taken twice.
create or replace function public.members_take_tester(p_user uuid, p_code text, p_email text, p_max int, p_months int) returns text
language plpgsql security invoker set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('members_take_tester'));
  if exists (select 1 from public.member_testers t where t.code = p_code and t.email = p_email) then return 'used'; end if;
  if (select count(*) from public.member_testers t where t.code = p_code) >= p_max then return 'full'; end if;
  update public.members set plan = 'tester', status = 'tester', access_until = now() + make_interval(months => p_months), renews_at = null, ends_at = null
    where user_id = p_user;
  if not found then return 'none'; end if;
  insert into public.member_testers (code, email) values (p_code, p_email);
  return 'ok';
end $$;

revoke execute on function public.members_hit(text, int, int) from public, anon, authenticated;
revoke execute on function public.members_take_tester(uuid, text, text, int, int) from public, anon, authenticated;
grant execute on function public.members_hit(text, int, int) to service_role;
grant execute on function public.members_take_tester(uuid, text, text, int, int) to service_role;
