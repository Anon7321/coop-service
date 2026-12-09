import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABELS, thaiDate } from "@/lib/constants";
import { setUser } from "./actions";

type U = {
  id: string; email: string; full_name: string; position: string | null; phone: string | null;
  role: string; active: boolean; last_sign_in_at: string | null;
};

export default async function UsersPage() {
  const { supabase, profile } = await requireAdmin();
  const { data: rows, error } = await supabase.rpc("admin_list_users");
  const data = rows as U[] | null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">จัดการผู้ใช้</h1>
        <Link href="/admin/users/new" className="btn-primary">+ เพิ่มผู้ใช้</Link>
      </div>
      <p className="text-sm text-slate-600">
        กดที่ชื่อเพื่อแก้ข้อมูลส่วนตัวหรือตั้งรหัสผ่านใหม่ เปลี่ยนบทบาทและปิดบัญชีได้ที่นี่ ผู้ดูแลระบบมีได้คนเดียว
        กดปุ่ม &quot;เพิ่มผู้ใช้&quot; เพื่อสร้างบัญชีใหม่พร้อมรหัสผ่านเริ่มต้น
      </p>
      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">โหลดรายชื่อไม่สำเร็จ: {error.message}</p>}
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">ชื่อ</th>
              <th className="px-3 py-2">อีเมล</th>
              <th className="px-3 py-2">เข้าใช้ล่าสุด</th>
              <th className="px-3 py-2">บทบาท / สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((u) => (
              <tr key={u.id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <Link href={`/admin/users/${u.id}`} className="font-medium text-blue-700 hover:underline">{u.full_name}</Link>
                  <div className="text-xs text-slate-500">{[u.position, u.phone].filter(Boolean).join(" · ")}</div>
                </td>
                <td className="px-3 py-2">{u.email}</td>
                <td className="px-3 py-2">{thaiDate(u.last_sign_in_at)}</td>
                <td className="px-3 py-2">
                  {u.role === "admin" || u.id === profile.id ? (
                    <span className="rounded bg-blue-100 px-2 py-0.5 text-blue-800">{ROLE_LABELS[u.role]}</span>
                  ) : (
                    <form action={setUser} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={u.id} />
                      <select name="role" defaultValue={u.role} className="input w-36 py-1">
                        <option value="staff">{ROLE_LABELS.staff}</option>
                        <option value="head">{ROLE_LABELS.head}</option>
                      </select>
                      <label className="flex items-center gap-1">
                        <input type="checkbox" name="active" defaultChecked={u.active} /> ใช้งานได้
                      </label>
                      <button className="btn-secondary py-1">บันทึก</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
