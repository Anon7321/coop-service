-- =============================================================
-- ระบบบันทึกการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร
-- โครงสร้างฐานข้อมูล ระยะที่ 1
-- รันไฟล์นี้ใน Supabase > SQL Editor ครั้งเดียว
-- =============================================================

-- ---------- ผู้ใช้ ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'staff' check (role in ('staff', 'head', 'admin')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- สร้าง profile อัตโนมัติเมื่อเพิ่มผู้ใช้ใน Supabase Auth
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ตรวจบทบาทของผู้ใช้ปัจจุบัน
create or replace function public.current_role_is(roles text[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and active and role = any(roles)
  );
$$;

-- ---------- จังหวัด ----------
create table if not exists public.provinces (
  id serial primary key,
  name text not null unique
);

insert into public.provinces (name) values
('กรุงเทพมหานคร'),('กระบี่'),('กาญจนบุรี'),('กาฬสินธุ์'),('กำแพงเพชร'),('ขอนแก่น'),('จันทบุรี'),('ฉะเชิงเทรา'),
('ชลบุรี'),('ชัยนาท'),('ชัยภูมิ'),('ชุมพร'),('เชียงราย'),('เชียงใหม่'),('ตรัง'),('ตราด'),('ตาก'),('นครนายก'),
('นครปฐม'),('นครพนม'),('นครราชสีมา'),('นครศรีธรรมราช'),('นครสวรรค์'),('นนทบุรี'),('นราธิวาส'),('น่าน'),
('บึงกาฬ'),('บุรีรัมย์'),('ปทุมธานี'),('ประจวบคีรีขันธ์'),('ปราจีนบุรี'),('ปัตตานี'),('พระนครศรีอยุธยา'),
('พะเยา'),('พังงา'),('พัทลุง'),('พิจิตร'),('พิษณุโลก'),('เพชรบุรี'),('เพชรบูรณ์'),('แพร่'),('ภูเก็ต'),
('มหาสารคาม'),('มุกดาหาร'),('แม่ฮ่องสอน'),('ยโสธร'),('ยะลา'),('ร้อยเอ็ด'),('ระนอง'),('ระยอง'),('ราชบุรี'),
('ลพบุรี'),('ลำปาง'),('ลำพูน'),('เลย'),('ศรีสะเกษ'),('สกลนคร'),('สงขลา'),('สตูล'),('สมุทรปราการ'),
('สมุทรสงคราม'),('สมุทรสาคร'),('สระแก้ว'),('สระบุรี'),('สิงห์บุรี'),('สุโขทัย'),('สุพรรณบุรี'),('สุราษฎร์ธานี'),
('สุรินทร์'),('หนองคาย'),('หนองบัวลำภู'),('อ่างทอง'),('อำนาจเจริญ'),('อุดรธานี'),('อุตรดิตถ์'),('อุทัยธานี'),
('อุบลราชธานี')
on conflict (name) do nothing;

-- ---------- สหกรณ์ ----------
create table if not exists public.cooperatives (
  id bigserial primary key,
  code text unique,
  name text not null,
  province_id int references public.provinces(id),
  created_at timestamptz not null default now()
);
create unique index if not exists cooperatives_name_province_key
  on public.cooperatives (name, coalesce(province_id, 0));

-- ---------- ใบงานบริการ ----------
create table if not exists public.job_counters (
  fiscal_year int primary key,  -- ปีงบประมาณ พ.ศ.
  last_no int not null default 0
);

create table if not exists public.service_tickets (
  id bigserial primary key,
  job_code text unique,                 -- รหัสงานในระบบ (ออกอัตโนมัติ)
  fiscal_year int,
  ticket_number text,                   -- Ticket Number
  service_date date not null,           -- วันที่รับบริการ
  cooperative_id bigint not null references public.cooperatives(id),
  reporter_name text not null,          -- ผู้แจ้งปัญหา
  reporter_position text,
  reporter_phone text,
  reporter_email text,
  service_types text[] not null default '{}',     -- ประเภทการบริการ
  problem_causes text[] not null default '{}',    -- วิเคราะห์ปัญหา
  problem_cause_other text,
  programs jsonb not null default '[]',           -- [{"program": "...", "version": "..."}]
  program_other text,
  service_actions text[] not null default '{}',   -- การให้บริการ
  service_action_other text,
  channels text[] not null default '{}',          -- ช่องทางการให้บริการ
  channel_other text,
  backup_date date,                     -- สำรองข้อมูลวันที่
  problem_detail text not null,         -- ปัญหาที่แจ้ง
  advice_detail text,                   -- คำแนะนำ/แนวทางแก้ไข
  result_type text check (result_type in ('notified', 'done_staff', 'done_dev')), -- สรุปผล
  result_note text,                     -- ข้อความประกอบ (กรณีแจ้งสตส.)
  result_date date,
  total_days int generated always as (result_date - service_date + 1) stored, -- รวมระยะเวลาดำเนินการ (วัน) เสร็จวันเดียวกัน = 1 วัน
  status text not null default 'in_progress'
    check (status in ('draft', 'in_progress', 'submitted', 'closed')),
  created_by uuid not null default auth.uid() references public.profiles(id),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists service_tickets_service_date_idx on public.service_tickets (service_date desc);
create index if not exists service_tickets_coop_idx on public.service_tickets (cooperative_id);

-- ออกรหัสงานตามปีงบประมาณ (1 ต.ค. - 30 ก.ย.) เช่น SRV-2570-0001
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

drop trigger if exists service_tickets_job_code on public.service_tickets;
create trigger service_tickets_job_code
  before insert on public.service_tickets
  for each row execute function public.assign_job_code();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists service_tickets_touch on public.service_tickets;
create trigger service_tickets_touch
  before update on public.service_tickets
  for each row execute function public.touch_updated_at();

-- ---------- ไฟล์แนบ ----------
create table if not exists public.attachments (
  id bigserial primary key,
  ticket_id bigint not null references public.service_tickets(id) on delete cascade,
  file_name text not null,
  file_path text not null,
  uploaded_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);

insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', false)
on conflict (id) do nothing;

-- ---------- สิทธิ์ให้ Data API เข้าถึงตาราง (โปรเจกต์ Supabase ใหม่ไม่ให้สิทธิ์อัตโนมัติ) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.current_role_is(text[]) to authenticated;

-- ---------- สิทธิ์การเข้าถึง (Row Level Security) ----------
alter table public.profiles enable row level security;
alter table public.provinces enable row level security;
alter table public.cooperatives enable row level security;
alter table public.job_counters enable row level security;
alter table public.service_tickets enable row level security;
alter table public.attachments enable row level security;

-- ผู้ใช้ที่ active ทุกคนอ่านข้อมูลได้
drop policy if exists "read profiles" on public.profiles;
create policy "read profiles" on public.profiles for select to authenticated using (true);
drop policy if exists "admin manage profiles" on public.profiles;
create policy "admin manage profiles" on public.profiles for update to authenticated
  using (public.current_role_is(array['admin'])) with check (public.current_role_is(array['admin']));

drop policy if exists "read provinces" on public.provinces;
create policy "read provinces" on public.provinces for select to authenticated using (true);

drop policy if exists "read cooperatives" on public.cooperatives;
create policy "read cooperatives" on public.cooperatives for select to authenticated
  using (public.current_role_is(array['staff','head','admin']));
drop policy if exists "admin write cooperatives" on public.cooperatives;
create policy "admin write cooperatives" on public.cooperatives for all to authenticated
  using (public.current_role_is(array['admin'])) with check (public.current_role_is(array['admin']));

drop policy if exists "read tickets" on public.service_tickets;
create policy "read tickets" on public.service_tickets for select to authenticated
  using (public.current_role_is(array['staff','head','admin']));
drop policy if exists "insert own tickets" on public.service_tickets;
create policy "insert own tickets" on public.service_tickets for insert to authenticated
  with check (created_by = auth.uid() and public.current_role_is(array['staff','head','admin']));
-- เจ้าของใบงานแก้ได้จนกว่าจะปิดงาน หัวหน้าและผู้ดูแลแก้ได้เสมอ
drop policy if exists "update tickets" on public.service_tickets;
create policy "update tickets" on public.service_tickets for update to authenticated
  using (
    (created_by = auth.uid() and status <> 'closed' and public.current_role_is(array['staff','head','admin']))
    or public.current_role_is(array['head','admin'])
  );
drop policy if exists "admin delete tickets" on public.service_tickets;
create policy "admin delete tickets" on public.service_tickets for delete to authenticated
  using (public.current_role_is(array['admin']));

drop policy if exists "read attachments" on public.attachments;
create policy "read attachments" on public.attachments for select to authenticated
  using (public.current_role_is(array['staff','head','admin']));
drop policy if exists "insert attachments" on public.attachments;
create policy "insert attachments" on public.attachments for insert to authenticated
  with check (uploaded_by = auth.uid() and public.current_role_is(array['staff','head','admin']));
drop policy if exists "delete attachments" on public.attachments;
create policy "delete attachments" on public.attachments for delete to authenticated
  using (uploaded_by = auth.uid() or public.current_role_is(array['admin']));

drop policy if exists "read attachment files" on storage.objects;
create policy "read attachment files" on storage.objects for select to authenticated
  using (bucket_id = 'attachments' and public.current_role_is(array['staff','head','admin']));
drop policy if exists "upload attachment files" on storage.objects;
create policy "upload attachment files" on storage.objects for insert to authenticated
  with check (bucket_id = 'attachments' and public.current_role_is(array['staff','head','admin']));
drop policy if exists "delete attachment files" on storage.objects;
create policy "delete attachment files" on storage.objects for delete to authenticated
  using (bucket_id = 'attachments' and (owner = auth.uid() or public.current_role_is(array['admin'])));

-- ---------- สร้าง profile ให้ผู้ใช้ที่มีอยู่ก่อนรันไฟล์นี้ ----------
insert into public.profiles (id, full_name)
select id, split_part(email, '@', 1) from auth.users
on conflict (id) do nothing;
-- ให้ผู้ใช้แก้ข้อมูลส่วนตัวของตัวเองได้ (ชื่อ ตำแหน่ง เบอร์โทร) แต่แก้บทบาทตัวเองไม่ได้
alter table public.profiles add column if not exists position text;
alter table public.profiles add column if not exists phone text;

create or replace function public.update_my_profile(p_full_name text, p_position text, p_phone text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if coalesce(btrim(p_full_name), '') = '' then
    raise exception 'full name required';
  end if;
  update public.profiles
     set full_name = btrim(p_full_name),
         position = nullif(btrim(p_position), ''),
         phone = nullif(btrim(p_phone), '')
   where id = auth.uid();
end;
$$;

revoke execute on function public.update_my_profile(text, text, text) from public, anon;
grant execute on function public.update_my_profile(text, text, text) to authenticated;
-- หน้าจัดการผู้ใช้: ผู้ดูแลระบบ (มีได้คนเดียว) ดูรายชื่อพร้อมอีเมล เปลี่ยนบทบาท และเปิด/ปิดบัญชีผู้อื่นได้

-- รายชื่อผู้ใช้พร้อมอีเมล (เฉพาะผู้ดูแลระบบ)
create or replace function public.admin_list_users()
returns table (id uuid, email text, full_name text, "position" text, phone text, role text, active boolean, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.current_role_is(array['admin']) then
    raise exception 'admin only';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.position, p.phone, p.role, p.active, u.last_sign_in_at
    from public.profiles p join auth.users u on u.id = p.id
    order by p.role = 'admin' desc, p.full_name;
end;
$$;

-- เปลี่ยนบทบาท/สถานะของผู้อื่น ตั้งเป็น admin ไม่ได้ (ผู้ดูแลระบบมีคนเดียว) และแก้ตัวเองไม่ได้
create or replace function public.admin_set_user(p_user_id uuid, p_role text, p_active boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.current_role_is(array['admin']) then
    raise exception 'admin only';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'cannot change own role';
  end if;
  if p_role not in ('staff', 'head') then
    raise exception 'role must be staff or head';
  end if;
  update public.profiles set role = p_role, active = p_active where id = p_user_id;
end;
$$;

revoke execute on function public.admin_list_users() from public, anon;
revoke execute on function public.admin_set_user(uuid, text, boolean) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_user(uuid, text, boolean) to authenticated;

-- บังคับให้มีผู้ดูแลระบบได้ไม่เกิน 1 คน
create unique index if not exists profiles_single_admin on public.profiles ((true)) where role = 'admin';
-- เพิ่ม "พื้นที่สำนักงานที่รับผิดชอบ" ให้ทะเบียนสหกรณ์
alter table public.cooperatives add column if not exists office text;
create index if not exists cooperatives_office_idx on public.cooperatives (office);
-- ใบงานหนึ่งใบมีเจ้าหน้าที่ผู้ดำเนินการ (ผู้จัดทำ) ได้หลายคน
alter table public.service_tickets add column if not exists staff_ids uuid[] not null default '{}';
create index if not exists service_tickets_staff_idx on public.service_tickets using gin (staff_ids);

-- ใบงานเดิม: ใส่ผู้บันทึกเป็นผู้จัดทำ
update public.service_tickets set staff_ids = array[created_by] where staff_ids = '{}';

-- ผู้จัดทำทุกคนแก้ใบงานได้จนกว่าจะปิดงาน หัวหน้าและผู้ดูแลแก้ได้เสมอ
drop policy if exists "update tickets" on public.service_tickets;
create policy "update tickets" on public.service_tickets for update to authenticated
  using (
    ((created_by = auth.uid() or auth.uid() = any(staff_ids)) and status <> 'closed'
      and public.current_role_is(array['staff','head','admin']))
    or public.current_role_is(array['head','admin'])
  );
-- ผู้ดูแลระบบแก้ข้อมูลส่วนตัวของผู้ใช้ทุกคนได้ และตั้งรหัสผ่านใหม่ให้ได้
create extension if not exists pgcrypto with schema extensions;

create or replace function public.admin_update_user(
  p_user_id uuid, p_full_name text, p_position text, p_phone text, p_role text, p_active boolean
) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.current_role_is(array['admin']) then
    raise exception 'admin only';
  end if;
  if coalesce(btrim(p_full_name), '') = '' then
    raise exception 'full name required';
  end if;
  if p_user_id = auth.uid() then
    -- ผู้ดูแลระบบแก้ข้อมูลตัวเองได้ แต่เปลี่ยนบทบาท/ปิดบัญชีตัวเองไม่ได้
    update public.profiles
       set full_name = btrim(p_full_name), position = nullif(btrim(p_position), ''), phone = nullif(btrim(p_phone), '')
     where id = p_user_id;
    return;
  end if;
  if p_role not in ('staff', 'head') then
    raise exception 'role must be staff or head';
  end if;
  update public.profiles
     set full_name = btrim(p_full_name), position = nullif(btrim(p_position), ''), phone = nullif(btrim(p_phone), ''),
         role = p_role, active = p_active
   where id = p_user_id;
end;
$$;

create or replace function public.admin_set_password(p_user_id uuid, p_password text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  if not public.current_role_is(array['admin']) then
    raise exception 'admin only';
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'password must be at least 8 characters';
  end if;
  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')),
         updated_at = now()
   where id = p_user_id;
end;
$$;

revoke execute on function public.admin_update_user(uuid, text, text, text, text, boolean) from public, anon;
revoke execute on function public.admin_set_password(uuid, text) from public, anon;
grant execute on function public.admin_update_user(uuid, text, text, text, text, boolean) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;


create or replace function public.admin_create_user(
  p_email text, p_password text, p_full_name text, p_position text, p_phone text, p_role text
) returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if not public.current_role_is(array['admin']) then
    raise exception 'admin only';
  end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email';
  end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'password must be at least 8 characters';
  end if;
  if coalesce(btrim(p_full_name), '') = '' then
    raise exception 'full name required';
  end if;
  if p_role not in ('staff', 'head') then
    raise exception 'role must be staff or head';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'email already exists';
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', btrim(p_full_name)),
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (v_id::text, v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now(), now());

  -- profile ถูกสร้างโดย trigger on_auth_user_created แล้ว เติมข้อมูลที่เหลือ
  insert into public.profiles (id, full_name) values (v_id, btrim(p_full_name)) on conflict (id) do nothing;
  update public.profiles
     set full_name = btrim(p_full_name), position = nullif(btrim(p_position), ''),
         phone = nullif(btrim(p_phone), ''), role = p_role, active = true
   where id = v_id;
  return v_id;
end;
$$;

revoke execute on function public.admin_create_user(text, text, text, text, text, text) from public, anon;
grant execute on function public.admin_create_user(text, text, text, text, text, text) to authenticated;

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

-- 011: เก็บข้อมูลทะเบียนสหกรณ์เพิ่มเติมจากไฟล์ Excel (สถานะ ประเภท ปีบัญชี สมาชิก ทุน โปรแกรมที่ใช้ ฯลฯ)
alter table public.cooperatives add column if not exists details jsonb not null default '{}';
