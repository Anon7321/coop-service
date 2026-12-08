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
