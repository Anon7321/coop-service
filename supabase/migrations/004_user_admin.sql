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
