import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { STATUS_LABELS, thaiDate } from "@/lib/constants";
import { fetchPeople, namesOf } from "@/lib/people";

const PAGE_SIZE = 50;

type Row = {
  id: number;
  job_code: string;
  service_date: string;
  reporter_name: string;
  problem_detail: string;
  status: string;
  result_type: string | null;
  cooperatives: { name: string; office: string | null; provinces: { name: string } | null } | null;
  profiles: { full_name: string } | null;
  staff_ids: string[];
};

export default async function TicketsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireProfile();

  const q = (sp.q ?? "").replace(/[,()%*]/g, " ").trim();
  const page = Math.max(1, Number(sp.page) || 1);

  const { data: provinces } = await supabase.from("provinces").select("id, name").order("name");
  const people = await fetchPeople(supabase);
  const { data: officeRows } = await supabase.from("cooperatives").select("office").not("office", "is", null).limit(5000);
  const offices = [...new Set((officeRows ?? []).map((r) => r.office as string))].sort((a, b) => a.localeCompare(b, "th"));

  let query = supabase
    .from("service_tickets")
    .select(
      "id, job_code, staff_ids, service_date, reporter_name, problem_detail, status, result_type, cooperatives!inner(name, province_id, office, provinces(name)), profiles!service_tickets_created_by_fkey(full_name)",
      { count: "exact" },
    )
    .order("service_date", { ascending: false })
    .order("id", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (sp.from) query = query.gte("service_date", sp.from);
  if (sp.to) query = query.lte("service_date", sp.to);
  if (sp.province) query = query.eq("cooperatives.province_id", Number(sp.province));
  if (sp.office) query = query.eq("cooperatives.office", sp.office);
  if (sp.staff) query = query.contains("staff_ids", [sp.staff]);
  if (sp.status) query = query.eq("status", sp.status);
  if (sp.result === "open") query = query.is("result_type", null);
  if (sp.result === "done") query = query.not("result_type", "is", null);
  if (q) {
    const { data: coopHits } = await supabase.from("cooperatives").select("id").ilike("name", `%${q}%`).limit(300);
    const ors = [
      `job_code.ilike.%${q}%`,
      `ticket_number.ilike.%${q}%`,
      `reporter_name.ilike.%${q}%`,
      `problem_detail.ilike.%${q}%`,
    ];
    if (coopHits?.length) ors.push(`cooperative_id.in.(${coopHits.map((c) => c.id).join(",")})`);
    query = query.or(ors.join(","));
  }

  const { data, count, error } = await query.returns<Row[]>();
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const pageHref = (p: number) => {
    const params = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    params.set("page", String(p));
    return `/tickets?${params}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">ใบงานทั้งหมด</h1>
        <Link href="/tickets/new" className="btn-primary">+ บันทึกใบงานใหม่</Link>
      </div>

      <form className="card grid gap-3 sm:grid-cols-4 lg:grid-cols-8" method="get">
        <div className="sm:col-span-2">
          <label className="label">ค้นหา</label>
          <input className="input" name="q" defaultValue={sp.q ?? ""} placeholder="รหัสงาน, สหกรณ์, ผู้แจ้ง, ปัญหา" />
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
          <label className="label">จังหวัด</label>
          <select className="input" name="province" defaultValue={sp.province ?? ""}>
            <option value="">ทั้งหมด</option>
            {provinces?.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">พื้นที่สำนักงาน</label>
          <select className="input" name="office" defaultValue={sp.office ?? ""}>
            <option value="">ทั้งหมด</option>
            {offices.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">ผู้จัดทำ</label>
          <select className="input" name="staff" defaultValue={sp.staff ?? ""}>
            <option value="">ทั้งหมด</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">ผลการดำเนินการ</label>
          <select className="input" name="result" defaultValue={sp.result ?? ""}>
            <option value="">ทั้งหมด</option>
            <option value="open">ยังไม่สรุปผล</option>
            <option value="done">สรุปผลแล้ว</option>
          </select>
        </div>
        <div className="flex gap-2 sm:col-span-4 lg:col-span-8">
          <button className="btn-primary">ค้นหา</button>
          <Link href="/tickets" className="btn-secondary">ล้างตัวกรอง</Link>
          <span className="ml-auto self-center text-sm text-slate-500">พบ {count ?? 0} รายการ</span>
        </div>
      </form>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">โหลดข้อมูลไม่สำเร็จ: {error.message}</p>}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-slate-600">
            <tr>
              <th className="px-3 py-2">รหัสงาน</th>
              <th className="px-3 py-2">วันที่รับบริการ</th>
              <th className="px-3 py-2">สหกรณ์</th>
              <th className="px-3 py-2">จังหวัด</th>
              <th className="px-3 py-2">พื้นที่</th>
              <th className="px-3 py-2">ปัญหาที่แจ้ง</th>
              <th className="px-3 py-2">ผู้จัดทำ</th>
              <th className="px-3 py-2">สถานะ</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((t) => (
              <tr key={t.id} className="border-t border-slate-100 hover:bg-blue-50">
                <td className="px-3 py-2 font-medium">
                  <Link href={`/tickets/${t.id}`} className="text-blue-700 hover:underline">{t.job_code}</Link>
                </td>
                <td className="whitespace-nowrap px-3 py-2">{thaiDate(t.service_date)}</td>
                <td className="px-3 py-2">{t.cooperatives?.name}</td>
                <td className="px-3 py-2">{t.cooperatives?.provinces?.name}</td>
                <td className="px-3 py-2">{t.cooperatives?.office}</td>
                <td className="max-w-xs truncate px-3 py-2" title={t.problem_detail}>{t.problem_detail}</td>
                <td className="px-3 py-2">{namesOf(t.staff_ids, people) || t.profiles?.full_name}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  {t.result_type ? (
                    <span className="rounded bg-green-100 px-2 py-0.5 text-green-800">สรุปผลแล้ว</span>
                  ) : (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">{STATUS_LABELS[t.status]}</span>
                  )}
                </td>
              </tr>
            ))}
            {data?.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-8 text-center text-slate-500">ไม่พบใบงาน</td>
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
