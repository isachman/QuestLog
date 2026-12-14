alter table public.quests
  add column if not exists location text,
  add column if not exists sort_order integer;

with ranked_quests as (
  select
    id,
    row_number() over (
      partition by user_id, category
      order by created_at desc, id
    ) - 1 as position
  from public.quests
  where sort_order is null
)
update public.quests
set sort_order = ranked_quests.position
from ranked_quests
where public.quests.id = ranked_quests.id;

alter table public.quests
  alter column sort_order set default 0,
  alter column sort_order set not null;

create index if not exists quests_user_id_sort_order_idx
  on public.quests (user_id, sort_order);
