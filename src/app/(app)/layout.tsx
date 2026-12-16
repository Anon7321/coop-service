import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { logout } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  return (
    <div className="min-h-screen">
      <header className="no-print bg-gradient-to-r from-[#14285a] to-blue-700 text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/dashboard" className="leading-tight" title="หน้าแรก: สรุปผลงานรายบุคคล">
            <span className="block font-semibold">ระบบให้บริการกลุ่มเทคโนโลยีสารสนเทศ</span>
            <span className="block text-xs text-blue-100">สำนักงานตรวจบัญชีสหกรณ์ที่ 3</span>
          </Link>
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <Link href="/dashboard" className="hover:text-blue-200">สรุปผลงาน</Link>
            <Link href="/tickets" className="hover:text-blue-200">ใบงานทั้งหมด</Link>
            <Link href="/tickets/new" className="hover:text-blue-200">บันทึกใบงานใหม่</Link>
            <Link href="/visits" className="hover:text-blue-200">ตรวจเยี่ยม</Link>
            {profile.role === "admin" && (
              <>
                <Link href="/admin/cooperatives" className="hover:text-blue-200">ทะเบียนสหกรณ์</Link>
                <Link href="/admin/users" className="hover:text-blue-200">จัดการผู้ใช้</Link>
                <Link href="/admin/cadsoft" className="hover:text-blue-200">Version cadsoft</Link>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/profile" className="text-blue-50 hover:text-blue-200" title="แก้ไขข้อมูลส่วนตัวและเปลี่ยนรหัสผ่าน">
              {profile.full_name} ({ROLE_LABELS[profile.role]})
            </Link>
            <form action={logout}>
              <button className="text-blue-100 hover:text-red-200">ออกจากระบบ</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
