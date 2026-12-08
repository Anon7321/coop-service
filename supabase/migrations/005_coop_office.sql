-- เพิ่ม "พื้นที่สำนักงานที่รับผิดชอบ" ให้ทะเบียนสหกรณ์
alter table public.cooperatives add column if not exists office text;
create index if not exists cooperatives_office_idx on public.cooperatives (office);
