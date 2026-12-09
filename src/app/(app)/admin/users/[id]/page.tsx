import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { EditUserForm, SetPasswordForm, type EditUser } from "./EditUserForms";

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireAdmin();
  const { data } = await supabase.rpc("admin_list_users");
  const user = ((data ?? []) as EditUser[]).find((u) => u.id === id);
  if (!user) notFound();
  return (
    <div className="space-y-4">
      <Link href="/admin/users" className="btn bg-orange-500 text-white hover:bg-orange-600 self-start">← กลับไปรายชื่อผู้ใช้งาน</Link>
      <h1 className="text-xl font-semibold">แก้ไขผู้ใช้: {user.full_name}</h1>
      <EditUserForm user={user} isSelf={user.id === profile.id} />
      <SetPasswordForm userId={user.id} />
    </div>
  );
}
