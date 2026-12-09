import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import type { CoopDetails } from "@/lib/coopFields";
import ImportCoops from "./ImportCoops";
import { addCoop, deleteCoop, updateCoopOffice } from "./actions";

type Row = { id: number; name: string; code: string | null; office: string | null; details: CoopDetails | null; provinces: { name: string } | null };

export default async function CoopsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { supabase } = await requireAdmin();
  const { data: provinces } = await supabase.from("provinces").select("id, name").order("name");

  let query = supabase.from("cooperatives").select("id, name, code, office, details, provinces(name)", { count: "exact" }).order("name").limit(100);
  if (q?.trim()) query = query.ilike("name", `%${q.trim()}%`);
  const { data, count, error } = await query.returns<Row[]>();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">ทะเบียนสหกรณ์</h1>
      <ImportCoops />

      <form action={addCoop} className="card grid gap-3 sm:grid-cols-6">
        <h2 className="font-semibold sm:col-span-6">เพิ่มสหกรณ์ทีละรายการ</h2>
        <input className="input sm:col-span-2" name="name" placeholder="ชื่อสหกรณ์" required />
        <select className="input" name="province_id" defaultValue="">
          <option value="">เลือกจังหวัด</option>
          {provinces?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input className="input" name="code" placeholder="รหัส (ถ้ามี)" />
        <input className="input" name="office" placeholder="พื้นที่สำนักงาน" />
        <button className="btn-primary">เพิ่ม</button>
      </form>

      <div className="card space-y-3">
        <form className="flex gap-2" method="get">
          <input className="input" name="q" defaultValue={q ?? ""} placeholder="ค้นหาชื่อสหกรณ์" />
          <button className="btn-secondary">ค้นหา</button>
        </form>
        {error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error.message.includes("details") ? "ยังไม่ได้รัน SQL ไฟล์ 011_coop_details.sql ใน Supabase" : error.message}
          </p>
        )}
        <p className="text-sm text-slate-500">ทั้งหมด {(count ?? 0).toLocaleString()} รายการ (แสดงไม่เกิน 100 รายการ)</p>
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-slate-600">
            <tr><th className="px-3 py-2">ชื่อสหกรณ์</th><th className="px-3 py-2">จังหวัด</th><th className="px-3 py-2">รหัส</th><th className="px-3 py-2">ประเภท / สถานะ</th><th className="px-3 py-2">การใช้โปรแกรม</th><th className="px-3 py-2">พื้นที่สำนักงานที่รับผิดชอบ</th><th /></tr>
          </thead>
          <tbody>
            {data?.map((c) => (
              <tr key={c.id} className="border-t border-slate-100">
                <td className="px-3 py-2">
                  <Link href={`/admin/cooperatives/${c.id}`} className="text-blue-700 hover:underline">{c.name}</Link>
                </td>
                <td className="px-3 py-2">{c.provinces?.name}</td>
                <td className="px-3 py-2">{c.code}</td>
                <td className="px-3 py-2">
                  {c.details?.coop_type}
                  {c.details?.status && (
                    <div className={`text-xs ${c.details.status === "ดำเนินธุรกิจ" ? "text-green-700" : "text-red-600"}`}>{c.details.status}</div>
                  )}
                </td>
                <td className="px-3 py-2">
                  {c.details?.program_usage}
                  {c.details?.program_status && c.details.program_status !== "-" && (
                    <div className="text-xs text-slate-500">{c.details.program_status}</div>
                  )}
                </td>
                <td className="px-3 py-2">
                  <form action={updateCoopOffice} className="flex gap-1">
                    <input type="hidden" name="id" value={c.id} />
                    <input className="input py-1" name="office" defaultValue={c.office ?? ""} />
                    <button className="btn-secondary px-2 py-1 text-xs">บันทึก</button>
                  </form>
                </td>
                <td className="px-3 py-2 text-right">
                  <form action={deleteCoop}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="text-xs text-red-600 hover:underline" title="ลบได้เฉพาะสหกรณ์ที่ยังไม่มีใบงาน">ลบ</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
