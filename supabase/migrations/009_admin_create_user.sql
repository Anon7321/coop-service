-- 009: ผู้ดูแลระบบเพิ่มผู้ใช้ใหม่ได้จากหน้า "จัดการผู้ใช้" (ไม่ต้องเข้า Supabase)
create extension if not exists pgcrypto with schema extensions;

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
