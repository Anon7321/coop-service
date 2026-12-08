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
