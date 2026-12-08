-- 008: นับ "รวมระยะเวลาดำเนินการ" แบบรวมวันรับงาน
-- เสร็จภายในวันที่รับงาน = 1 วัน, เสร็จวันถัดไป = 2 วัน ไปเรื่อย ๆ
-- ใบงานเก่าทั้งหมดจะคำนวณใหม่อัตโนมัติ
alter table public.service_tickets drop column if exists total_days;
alter table public.service_tickets
  add column total_days int generated always as (result_date - service_date + 1) stored;
comment on column public.service_tickets.total_days is 'รวมระยะเวลาดำเนินการ (วัน) เสร็จวันเดียวกัน = 1 วัน';
grant select on public.service_tickets to authenticated;
