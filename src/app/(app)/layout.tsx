import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { logout } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  return (
    <div className="min-h-screen">
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/tickets" className="font-semibold text-blue-800">ระบบบันทึกการให้บริการ</Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/tickets" className="hover:text-blue-700">ใบงานทั้งหมด</Link>
            <Link href="/tickets/new" className="hover:text-blue-700">บันทึกใบงานใหม่</Link>
            {profile.role === "admin" && (
              <>
                <Link href="/admin/cooperatives" className="hover:text-blue-700">ทะเบียนสหกรณ์</Link>
                <Link href="/admin/users" className="hover:text-blue-700">จัดการผู้ใช้</Link>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/profile" className="text-slate-600 hover:text-blue-700" title="แก้ไขข้อมูลส่วนตัวและเปลี่ยนรหัสผ่าน">
              {profile.full_name} ({ROLE_LABELS[profile.role]})
            </Link>
            <form action={logout}>
              <button className="text-slate-500 hover:text-red-600">ออกจากระบบ</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
