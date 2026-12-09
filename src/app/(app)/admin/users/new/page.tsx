import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import CreateUserForm from "./CreateUserForm";

export default async function NewUserPage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">เพิ่มผู้ใช้</h1>
        <Link href="/admin/users" className="btn-secondary">กลับไปรายชื่อผู้ใช้</Link>
      </div>
      <CreateUserForm />
    </div>
  );
}
