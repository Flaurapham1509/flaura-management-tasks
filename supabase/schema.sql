-- Flaura single-row user state store. Run in Supabase SQL Editor.
create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"projects":[],"tasks":[],"habits":[],"cats":[]}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_data enable row level security;
revoke all on public.user_data from anon;
grant select, insert, update on public.user_data to authenticated;
drop policy if exists "Users read own Flaura data" on public.user_data;
create policy "Users read own Flaura data" on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own Flaura data" on public.user_data;
create policy "Users insert own Flaura data" on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own Flaura data" on public.user_data;
create policy "Users update own Flaura data" on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
