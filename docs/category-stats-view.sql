-- category_stats View 생성 SQL
-- Supabase SQL Editor에서 실행하면 View를 일반 테이블처럼 조회할 수 있습니다.

drop view if exists public.category_stats;

create view public.category_stats as
select
  c.id as category_id,
  c.name as category_name,
  count(t.id)::bigint as total_count,
  count(t.id) filter (where t.checked = true)::bigint as completed_count,
  count(t.id) filter (where t.checked = false)::bigint as remaining_count,
  avg((t.completed_at - t.target_date)::numeric) filter (
    where t.checked = true
      and t.completed_at is not null
      and t.target_date is not null
  ) as average_speed_days
from public.categories c
left join public.todos t
  on t.category_id = c.id
group by c.id, c.name;

grant select on public.category_stats to anon, authenticated;
