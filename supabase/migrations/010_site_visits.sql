-- 010: แบบบันทึกผลการตรวจเยี่ยม สหกรณ์ที่ใช้โปรแกรมระบบบัญชีสหกรณ์ที่พัฒนาโดยกรมตรวจบัญชีสหกรณ์

-- version ล่าสุดของโปรแกรม cadsoft (ผู้ดูแลระบบตั้งค่า)
create table if not exists public.cadsoft_versions (
  system text primary key,
  sort int not null default 0,
  version text,
  status text,
  updated_at timestamptz not null default now()
);
insert into public.cadsoft_versions (system, sort) values
  ('บัญชีแยกประเภท', 1), ('สมาชิกและหุ้น', 2), ('เงินให้กู้', 3), ('เงินให้กู้ web', 4),
  ('วิเคราะห์อายุหนี้', 5), ('สินค้า', 6), ('เงินฝาก', 7), ('ออมทรัพย์', 8)
on conflict (system) do nothing;

create table if not exists public.visit_counters (
  fiscal_year int primary key,
  last_no int not null default 0
);

create table if not exists public.site_visits (
  id bigserial primary key,
  visit_code text unique,
  visit_date date not null,
  cooperative_id bigint not null references public.cooperatives(id),
  programs jsonb not null default '[]',      -- [{system, cad_version, cad_status, coop_version, coop_status}]
  min_standard boolean not null default false,
  linked_gl boolean not null default false,
  smart jsonb not null default '{}',         -- {member:{work_date,send_date}, manage:{work_date,send_date}}
  smart_caretaker text,
  smart_caretaker_position text,
  sends_per_month text,
  doc_usage jsonb not null default '{}',     -- {"ชื่อเอกสาร": {"systems": [...], "note": "..."}}
  issues jsonb not null default '[]',        -- [{problem, advice}]
  observation text,
  receiver_name text,
  receiver_position text,
  provider_name text,
  provider_position text,
  staff_ids uuid[] not null default '{}',
  created_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists site_visits_date_idx on public.site_visits (visit_date desc);
create index if not exists site_visits_coop_idx on public.site_visits (cooperative_id);

-- รหัสการตรวจเยี่ยมตามปีงบประมาณ เช่น VST-2570-0001
create or replace function public.assign_visit_code()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  fy int;
  next_no int;
begin
  fy := extract(year from new.visit_date)::int + 543
        + case when extract(month from new.visit_date) >= 10 then 1 else 0 end;
  insert into public.visit_counters (fiscal_year, last_no) values (fy, 1)
  on conflict (fiscal_year) do update set last_no = visit_counters.last_no + 1
  returning last_no into next_no;
  new.visit_code := 'VST-' || fy || '-' || lpad(next_no::text, 4, '0');
  return new;
end;
$$;
drop trigger if exists site_visits_code on public.site_visits;
create trigger site_visits_code before insert on public.site_visits
  for each row execute function public.assign_visit_code();
drop trigger if exists site_visits_touch on public.site_visits;
create trigger site_visits_touch before update on public.site_visits
  for each row execute function public.touch_updated_at();

alter table public.cadsoft_versions enable row level security;
alter table public.visit_counters enable row level security;
alter table public.site_visits enable row level security;

drop policy if exists "read cadsoft" on public.cadsoft_versions;
create policy "read cadsoft" on public.cadsoft_versions for select to authenticated
  using (public.current_role_is(array['staff','head','admin']));
drop policy if exists "admin write cadsoft" on public.cadsoft_versions;
create policy "admin write cadsoft" on public.cadsoft_versions for update to authenticated
  using (public.current_role_is(array['admin'])) with check (public.current_role_is(array['admin']));

drop policy if exists "read visits" on public.site_visits;
create policy "read visits" on public.site_visits for select to authenticated
  using (public.current_role_is(array['staff','head','admin']));
drop policy if exists "insert visits" on public.site_visits;
create policy "insert visits" on public.site_visits for insert to authenticated
  with check (created_by = auth.uid() and public.current_role_is(array['staff','head','admin']));
drop policy if exists "update visits" on public.site_visits;
create policy "update visits" on public.site_visits for update to authenticated
  using (
    ((created_by = auth.uid() or auth.uid() = any(staff_ids)) and public.current_role_is(array['staff','head','admin']))
    or public.current_role_is(array['head','admin'])
  );
drop policy if exists "admin delete visits" on public.site_visits;
create policy "admin delete visits" on public.site_visits for delete to authenticated
  using (public.current_role_is(array['admin']));

grant select, insert, update, delete on public.site_visits, public.cadsoft_versions to authenticated;
grant usage, select on sequence public.site_visits_id_seq to authenticated;
