-- 011: เก็บข้อมูลทะเบียนสหกรณ์เพิ่มเติมจากไฟล์ Excel (สถานะ ประเภท ปีบัญชี สมาชิก ทุน โปรแกรมที่ใช้ ฯลฯ)
alter table public.cooperatives add column if not exists details jsonb not null default '{}';
