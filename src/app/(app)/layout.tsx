import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { logout } from "../login/actions";
import { NavLink } from "@/components/NavLink";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-40 bg-gradient-to-r from-[#14285a] to-blue-700 text-white shadow">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/dashboard" className="leading-tight transition active:scale-[0.98]" title="หน้าแรก: สรุปผลงานรายบุคคล">
            <span className="block font-semibold">ระบบให้บริการกลุ่มเทคโนโลยีสารสนเทศ</span>
            <span className="block text-xs text-blue-100">สำนักงานตรวจบัญชีสหกรณ์ที่ 3</span>
          </Link>
          <nav className="flex flex-wrap gap-x-1 gap-y-1 text-sm">
            <NavLink href="/dashboard">สรุปผลงาน</NavLink>
            <NavLink href="/tickets" exclude={["/tickets/new"]}>ใบงานทั้งหมด</NavLink>
            <NavLink href="/tickets/new">บันทึกใบงานใหม่</NavLink>
            <NavLink href="/visits">ตรวจเยี่ยม</NavLink>
            {profile.role === "admin" && (
              <>
                <NavLink href="/admin/cooperatives">ทะเบียนสหกรณ์</NavLink>
                <NavLink href="/admin/users">จัดการผู้ใช้</NavLink>
                <NavLink href="/admin/cadsoft">Version cadsoft</NavLink>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/profile" className="rounded-md px-2 py-1 text-blue-50 transition hover:bg-white/10 hover:text-white active:scale-95" title="แก้ไขข้อมูลส่วนตัวและเปลี่ยนรหัสผ่าน">
              {profile.full_name} ({ROLE_LABELS[profile.role]})
            </Link>
            <form action={logout}>
              <button className="rounded-md px-2 py-1 text-blue-100 transition hover:bg-white/10 hover:text-red-200 active:scale-95">ออกจากระบบ</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
