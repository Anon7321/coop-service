"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";

export type Result = { ok?: string; error?: string } | null;

export async function updateProfile(_prev: Result, fd: FormData): Promise<Result> {
  const { supabase } = await requireProfile();
  const full_name = String(fd.get("full_name") ?? "").trim();
  if (!full_name) return { error: "กรุณากรอกชื่อ-นามสกุล" };
  const { error } = await supabase.rpc("update_my_profile", {
    p_full_name: full_name,
    p_position: String(fd.get("position") ?? ""),
    p_phone: String(fd.get("phone") ?? ""),
  });
  if (error) return { error: "บันทึกไม่สำเร็จ: " + error.message };
  revalidatePath("/", "layout");
  return { ok: "บันทึกข้อมูลส่วนตัวแล้ว" };
}

export async function changePassword(_prev: Result, fd: FormData): Promise<Result> {
  const { supabase, email } = await requireProfile();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (next.length < 8) return { error: "รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร" };
  if (next !== confirm) return { error: "รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน" };
  if (next === current) return { error: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม" };

  // ยืนยันรหัสผ่านเดิมก่อนเปลี่ยน
  const check = await supabase.auth.signInWithPassword({ email, password: current });
  if (check.error) return { error: "รหัสผ่านเดิมไม่ถูกต้อง" };

  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return { error: "เปลี่ยนรหัสผ่านไม่สำเร็จ: " + error.message };
  return { ok: "เปลี่ยนรหัสผ่านแล้ว ครั้งหน้าให้ใช้รหัสผ่านใหม่" };
}
