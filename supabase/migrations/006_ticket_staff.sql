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
