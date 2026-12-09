"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export async function setUser(fd: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_set_user", {
    p_user_id: String(fd.get("id")),
    p_role: String(fd.get("role")),
    p_active: fd.get("active") === "on",
  });
  if (error) console.error("admin_set_user failed", error.message);
  revalidatePath("/admin/users");
}

export type EditResult = { ok?: string; error?: string } | null;

export async function adminUpdateUser(_prev: EditResult, fd: FormData): Promise<EditResult> {
  const { supabase } = await requireAdmin();
  const full_name = String(fd.get("full_name") ?? "").trim();
  if (!full_name) return { error: "กรุณากรอกชื่อ-นามสกุล" };
  const { error } = await supabase.rpc("admin_update_user", {
    p_user_id: String(fd.get("id")),
    p_full_name: full_name,
    p_position: String(fd.get("position") ?? ""),
    p_phone: String(fd.get("phone") ?? ""),
    p_role: String(fd.get("role") ?? "staff"),
    p_active: fd.get("active") === "on",
  });
  if (error) return { error: "บันทึกไม่สำเร็จ: " + error.message };
  revalidatePath("/admin/users");
  revalidatePath("/", "layout");
  return { ok: "บันทึกข้อมูลแล้ว" };
}

export async function adminSetPassword(_prev: EditResult, fd: FormData): Promise<EditResult> {
  const { supabase } = await requireAdmin();
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
  if (password !== String(fd.get("confirm") ?? "")) return { error: "รหัสผ่านทั้งสองช่องไม่ตรงกัน" };
  const { error } = await supabase.rpc("admin_set_password", { p_user_id: String(fd.get("id")), p_password: password });
  if (error) return { error: "ตั้งรหัสผ่านไม่สำเร็จ: " + error.message };
  return { ok: "ตั้งรหัสผ่านใหม่แล้ว แจ้งรหัสนี้ให้ผู้ใช้ และให้เปลี่ยนเองที่หน้า \"ข้อมูลของฉัน\"" };
}

const CREATE_ERRORS: Record<string, string> = {
  "email already exists": "อีเมลนี้มีในระบบแล้ว",
  "invalid email": "รูปแบบอีเมลไม่ถูกต้อง",
  "password must be at least 8 characters": "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร",
  "full name required": "กรุณากรอกชื่อ-นามสกุล",
  "role must be staff or head": "บทบาทต้องเป็นเจ้าหน้าที่หรือหัวหน้ากลุ่ม",
};

export async function adminCreateUser(_prev: EditResult, fd: FormData): Promise<EditResult> {
  const { supabase } = await requireAdmin();
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  const full_name = String(fd.get("full_name") ?? "").trim();
  if (!email || !full_name) return { error: "กรุณากรอกอีเมลและชื่อ-นามสกุล" };
  if (password.length < 8) return { error: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
  if (password !== String(fd.get("confirm") ?? "")) return { error: "รหัสผ่านทั้งสองช่องไม่ตรงกัน" };
  const { error } = await supabase.rpc("admin_create_user", {
    p_email: email,
    p_password: password,
    p_full_name: full_name,
    p_position: String(fd.get("position") ?? ""),
    p_phone: String(fd.get("phone") ?? ""),
    p_role: String(fd.get("role") ?? "staff"),
  });
  if (error) {
    if (error.message.includes("admin_create_user")) {
      return { error: "ยังไม่ได้รัน SQL ไฟล์ 009_admin_create_user.sql ใน Supabase" };
    }
    return { error: "เพิ่มผู้ใช้ไม่สำเร็จ: " + (CREATE_ERRORS[error.message] ?? error.message) };
  }
  revalidatePath("/admin/users");
  revalidatePath("/", "layout");
  return { ok: `เพิ่ม ${full_name} แล้ว แจ้งอีเมล ${email.toLowerCase()} และรหัสผ่านให้ผู้ใช้ แล้วให้เปลี่ยนรหัสเองที่หน้า "ข้อมูลของฉัน"` };
}
