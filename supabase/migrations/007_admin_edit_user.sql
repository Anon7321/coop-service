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
