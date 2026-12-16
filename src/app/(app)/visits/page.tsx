import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { thaiDate } from "@/lib/constants";
import type { VisitProgram } from "@/lib/visits";
import { applyVisitFilters } from "@/lib/visitReport";
import { fetchPeople } from "@/lib/people";

const PAGE_SIZE = 50;

type Row = {
  id: number;
  visit_code: string;
  visit_date: string;
  provider_name: string | null;
  programs: VisitProgram[];
  cooperatives: { name: string; provinces: { name: string } | null } | null;
};

export default async function VisitsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireProfile();
  const page = Math.max(1, Number(sp.page) || 1);
  const people = await fetchPeople(supabase);

  let query = supabase
    .from("site_visits")
    .select("id, visit_code, visit_date, provider_name, programs, cooperatives!inner(name, provinces(name))", { count: "exact" })
    .order("visit_date", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  query = applyVisitFilters(query, sp);
  const { data, count, error } = await query.returns<Row[]>();
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const filterQs = new URLSearchParams(
    Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][],
  ).toString();
  const pageHref = (p: number) => {
    const params = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    params.set("page", String(p));
    return `/visits?${params}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">บันทึกผลการตรวจเยี่ยม</h1>
        <div className="flex flex-wrap gap-2">
          <a href={`/visits/export?${filterQs}`} className="btn bg-green-600 text-white hover:bg-green-700">ส่งออก Excel</a>
          <a href={`/print/visits-report?${filterQs}`} target="_blank" className="btn bg-orange-500 text-white hover:bg-orange-600">
            รายงานตรวจเยี่ยม (PDF)
          </a>
          <Link href="/visits/bulk" className="btn bg-yellow-400 text-slate-900 hover:bg-yellow-500">+ สร้างหลายสหกรณ์</Link>
          <Link href="/visits/new" className="btn-primary">+ บันทึกการตรวจเยี่ยม</Link>
        </div>
      </div>

      <form className="card grid gap-3 sm:grid-cols-5" method="get">
        <div className="sm:col-span-2">
          <label className="label">ชื่อสหกรณ์</label>
          <input className="input" name="q" defaultValue={sp.q ?? ""} placeholder="พิมพ์บางส่วนของชื่อ" />
        </div>
        <div>
          <label className="label">ตั้งแต่วันที่</label>
          <input className="input" type="date" name="from" defaultValue={sp.from ?? ""} />
        </div>
        <div>
          <label className="label">ถึงวันที่</label>
          <input className="input" type="date" name="to" defaultValue={sp.to ?? ""} />
        </div>
        <div>
          <label className="label">ผู้ให้บริการ</label>
          <select className="input" name="staff" defaultValue={sp.staff ?? ""}>
            <option value="">ทั้งหมด</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2 sm:col-span-5">
          <button className="btn-primary">ค้นหา</button>
          <Link href="/visits" className="btn-secondary">ล้างตัวกรอง</Link>
          <span className="ml-auto self-center text-sm text-slate-500">พบ {count ?? 0} รายการ</span>
        </div>
      </form>

      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          โหลดข้อมูลไม่สำเร็จ: {error.message.includes("site_visits") ? "ยังไม่ได้รัน SQL ไฟล์ 010_site_visits.sql ใน Supabase" : error.message}
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">รหัส</th>
              <th className="px-3 py-2">วันที่ตรวจเยี่ยม</th>
              <th className="px-3 py-2">สหกรณ์</th>
              <th className="px-3 py-2">จังหวัด</th>
              <th className="px-3 py-2">โปรแกรมที่ใช้งาน</th>
              <th className="px-3 py-2">ผู้ให้บริการ</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((v) => {
              const used = (v.programs ?? []).filter((p) => p.cad_version);
              const outdated = used.filter((p) => p.coop_status === "ต้องปรับปรุงเวอร์ชัน").length;
              return (
                <tr key={v.id} className="border-t border-slate-100 hover:bg-blue-50">
                  <td className="px-3 py-2 font-medium">
                    <Link href={`/visits/${v.id}`} className="text-blue-700 hover:underline">{v.visit_code}</Link>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2">{thaiDate(v.visit_date)}</td>
                  <td className="px-3 py-2">{v.cooperatives?.name}</td>
                  <td className="px-3 py-2">{v.cooperatives?.provinces?.name}</td>
                  <td className="px-3 py-2">
                    {used.length} ระบบ
                    {outdated > 0 && (
                      <span className="ml-2 rounded bg-orange-100 px-2 py-0.5 text-orange-800">ต้องปรับปรุง {outdated}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">{v.provider_name}</td>
                </tr>
              );
            })}
            {data?.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-slate-500">ยังไม่มีบันทึกการตรวจเยี่ยม</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Link href={pageHref(page - 1)} className="btn-secondary">ก่อนหน้า</Link>}
          <span>หน้า {page} / {totalPages}</span>
          {page < totalPages && <Link href={pageHref(page + 1)} className="btn-secondary">ถัดไป</Link>}
        </div>
      )}
    </div>
  );
}
