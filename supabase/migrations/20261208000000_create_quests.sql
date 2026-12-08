create table if not exists public.quests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (length(btrim(title)) > 0),
  description text,
  category text not null check (category in ('main', 'side', 'contract', 'treasure')),
  due_date date,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists quests_user_id_created_at_idx
  on public.quests (user_id, created_at desc);

grant select, insert, update, delete on public.quests to authenticated;

alter table public.quests enable row level security;

create policy "Users can view their own quests"
  on public.quests for select
  using ((select auth.uid()) = user_id);

create policy "Users can create their own quests"
  on public.quests for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own quests"
  on public.quests for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own quests"
  on public.quests for delete
  using ((select auth.uid()) = user_id);
