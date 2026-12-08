-- ออก Ticket Number อัตโนมัติเมื่อเว้นว่าง รูปแบบ TK-ปปดดวว-ลำดับ เช่น TK-691208-001
-- (ปี พ.ศ. 2 หลัก เดือน วัน ของวันที่รับบริการ แล้วนับลำดับใหม่ทุกวัน)
create table if not exists public.ticket_counters (
  service_day date primary key,
  last_no int not null default 0
);
alter table public.ticket_counters enable row level security;

create or replace function public.assign_job_code()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  fy int;
  next_no int;
  day_no int;
begin
  fy := extract(year from new.service_date)::int + 543
        + case when extract(month from new.service_date) >= 10 then 1 else 0 end;
  insert into public.job_counters (fiscal_year, last_no) values (fy, 1)
  on conflict (fiscal_year) do update set last_no = job_counters.last_no + 1
  returning last_no into next_no;
  new.fiscal_year := fy;
  new.job_code := 'SRV-' || fy || '-' || lpad(next_no::text, 4, '0');

  if new.ticket_number is null or btrim(new.ticket_number) = '' then
    insert into public.ticket_counters (service_day, last_no) values (new.service_date, 1)
    on conflict (service_day) do update set last_no = ticket_counters.last_no + 1
    returning last_no into day_no;
    new.ticket_number := 'TK-'
      || lpad(((extract(year from new.service_date)::int + 543) % 100)::text, 2, '0')
      || to_char(new.service_date, 'MMDD') || '-' || lpad(day_no::text, 3, '0');
  end if;
  return new;
end;
$$;
