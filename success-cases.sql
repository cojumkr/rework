-- Run once in Supabase SQL Editor before deploying. Safe to rerun.
begin;
create table if not exists public.success_cases (
 id uuid primary key default gen_random_uuid(),
 org text not null check (char_length(org) between 1 and 120),
 role text not null check (char_length(role) between 1 and 120),
 stage text not null check(stage in ('합격 사례','서류 합격','최종 합격','입사 완료')),
 source text not null check(source in ('가족·지인 지원','컨설팅 고객')),
 result_date date,
 published boolean not null default false,
 application_id uuid unique references public.applications(id) on delete set null,
 created_at timestamptz not null default now()
);
alter table public.success_cases enable row level security;
revoke all on public.success_cases from anon, authenticated;
grant select,insert,update,delete on public.success_cases to authenticated;
drop policy if exists cases_admin on public.success_cases;
create policy cases_admin on public.success_cases for all to authenticated using (public.is_rework_admin()) with check (public.is_rework_admin());
-- Public RPC exposes only approved display fields, never application IDs or customer information.
create or replace function public.public_success_cases() returns table(org text, role text, stage text, source text, result_date date)
language sql stable security definer set search_path='' as $$
 select c.org,c.role,c.stage,c.source,c.result_date from public.success_cases c where c.published order by c.result_date desc nulls last,c.created_at desc,c.id;
$$;
revoke all on function public.public_success_cases() from public;
grant execute on function public.public_success_cases() to anon, authenticated;
insert into public.success_cases(id,org,role,stage,source,published) values
('b0000000-0000-4000-8000-000000000001','한국생명존중희망재단','재택근무직','합격 사례','가족·지인 지원',true),
('b0000000-0000-4000-8000-000000000002','국민연금공단','공무직','합격 사례','가족·지인 지원',true),
('b0000000-0000-4000-8000-000000000003','국립암센터','업무지원직','합격 사례','가족·지인 지원',true),
('b0000000-0000-4000-8000-000000000004','분당서울대학교병원','업무지원직','합격 사례','가족·지인 지원',true),
('b0000000-0000-4000-8000-000000000005','한국도로공사서비스','콜센터 고객상담직','최종 합격','가족·지인 지원',true)
on conflict(id) do nothing;
notify pgrst, 'reload schema';
commit;
