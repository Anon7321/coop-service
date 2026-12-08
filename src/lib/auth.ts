import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Profile = { id: string; full_name: string; role: "staff" | "head" | "admin"; active: boolean };

/** ดึงผู้ใช้ปัจจุบันพร้อม profile ถ้าไม่ได้เข้าสู่ระบบจะพาไปหน้า login */
export async function requireProfile() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, active")
    .eq("id", userId)
    .single<Profile>();

  if (!profile) {
    console.error("load profile failed", userId, error?.code, error?.message);
    redirect("/login?error=noprofile");
  }
  if (!profile.active) redirect("/login?error=inactive");
  return { supabase, profile, email: (claims.claims.email as string | undefined) ?? "" };
}

export async function requireAdmin() {
  const ctx = await requireProfile();
  if (ctx.profile.role !== "admin") redirect("/tickets");
  return ctx;
}
