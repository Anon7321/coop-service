import type { SupabaseClient } from "@supabase/supabase-js";
import { thaiDate } from "@/lib/constants";
import { DOC_SYSTEMS, SMART_ROWS, VISIT_DOCS, VISIT_SYSTEMS, type Visit } from "@/lib/visits";

export type VisitFilters = Record<string, string | undefined>;
export type VisitReportRow = Visit & {
  cooperatives: { name: string; office: string | null; provinces: { name: string } | null } | null;
};

/** ใส่ตัวกรองของหน้า "บันทึกผลการตรวจเยี่ยม" (ฟังก์ชันนี้ต้องไม่ async: await builder จะสั่ง query ทันที) */
export function applyVisitFilters<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Q extends { gte: any; lte: any; ilike: any; contains: any },
>(query: Q, sp: VisitFilters): Q {
  const q = (sp.q ?? "").replace(/[,()%*]/g, " ").trim();
  if (sp.from) query = query.gte("visit_date", sp.from);
  if (sp.to) query = query.lte("visit_date", sp.to);
  if (q) query = query.ilike("cooperatives.name", `%${q}%`);
  if (sp.staff) query = query.contains("staff_ids", [sp.staff]);
  return query;
}

export async function fetchVisitRows(supabase: SupabaseClient, sp: VisitFilters) {
  const rows: VisitReportRow[] = [];
  for (let from = 0; from < 10000; from += 1000) {
    const base = supabase
      .from("site_visits")
      .select("*, cooperatives!inner(name, office, provinces(name))")
      .order("visit_date", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + 999);
    const { data, error } = await applyVisitFilters(base, sp).returns<VisitReportRow[]>();
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

export function describeVisitFilters(sp: VisitFilters, people: { id: string; full_name: string }[] = []) {
  const parts: string[] = [];
  if (sp.from || sp.to)
    parts.push(`ช่วงวันที่ ${sp.from ? thaiDate(sp.from, "long") : "เริ่มต้น"} ถึง ${sp.to ? thaiDate(sp.to, "long") : "ปัจจุบัน"}`);
  if (sp.q) parts.push(`สหกรณ์ที่มีคำว่า "${sp.q}"`);
  if (sp.staff) parts.push(`ผู้ให้บริการ ${people.find((p) => p.id === sp.staff)?.full_name ?? ""}`);
  return parts.length ? parts.join(" · ") : "ทุกรายการ";
}

const countBy = (items: string[]) => {
  const m = new Map<string, number>();
  items.filter(Boolean).forEach((k) => m.set(k, (m.get(k) ?? 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "th"));
};

export function summarizeVisits(rows: VisitReportRow[]) {
  const coops = new Set(rows.map((r) => r.cooperative_id));
  // สถานะของสหกรณ์แยกตามระบบ
  const bySystem = VISIT_SYSTEMS.map((system) => {
    const statuses = rows.map((r) => r.programs?.find((p) => p.system === system)?.coop_status ?? "").filter(Boolean);
    return { system, counts: Object.fromEntries(countBy(statuses)) as Record<string, number> };
  });
  return {
    total: rows.length,
    coops: coops.size,
    minStandard: rows.filter((r) => r.min_standard).length,
    linkedGl: rows.filter((r) => r.linked_gl).length,
    withIssues: rows.filter((r) => r.issues?.length).length,
    byProvince: countBy(rows.map((r) => r.cooperatives?.provinces?.name ?? "ไม่ระบุ")),
    byProvider: countBy(rows.flatMap((r) => (r.provider_name ?? "").split(", ").filter(Boolean))),
    bySystem,
  };
}

/** คอลัมน์ Excel แบบ 1 แถวต่อ 1 การตรวจเยี่ยม */
export function visitColumns() {
  type C = { header: string; width: number; get: (r: VisitReportRow) => string | number };
  const cols: C[] = [
    { header: "รหัส", width: 15, get: (r) => r.visit_code },
    { header: "วันที่ตรวจเยี่ยม", width: 14, get: (r) => thaiDate(r.visit_date) },
    { header: "สหกรณ์", width: 36, get: (r) => r.cooperatives?.name ?? "" },
    { header: "จังหวัด", width: 14, get: (r) => r.cooperatives?.provinces?.name ?? "" },
    { header: "พื้นที่สำนักงาน", width: 18, get: (r) => r.cooperatives?.office ?? "" },
  ];
  for (const system of VISIT_SYSTEMS) {
    const p = (r: VisitReportRow) => r.programs?.find((x) => x.system === system);
    cols.push(
      { header: `${system} cadsoft version`, width: 22, get: (r) => p(r)?.cad_version ?? "" },
      { header: `${system} cadsoft สถานะ`, width: 14, get: (r) => p(r)?.cad_status ?? "" },
      { header: `${system} สหกรณ์ version`, width: 22, get: (r) => p(r)?.coop_version ?? "" },
      { header: `${system} สหกรณ์ สถานะ`, width: 18, get: (r) => p(r)?.coop_status ?? "" },
    );
  }
  cols.push(
    { header: "มาตรฐานขั้นต่ำ", width: 12, get: (r) => (r.min_standard ? "✓" : "") },
    { header: "เชื่อมระบบงานย่อยกับบัญชีแยกประเภท", width: 16, get: (r) => (r.linked_gl ? "✓" : "") },
    ...SMART_ROWS.flatMap(({ key, label }) => [
      { header: `${label} วันที่ทำการ`, width: 14, get: (r: VisitReportRow) => thaiDate(r.smart?.[key]?.work_date) },
      { header: `${label} วันที่ส่งข้อมูล`, width: 14, get: (r: VisitReportRow) => thaiDate(r.smart?.[key]?.send_date) },
    ]),
    { header: "ผู้ดูแล Smart", width: 20, get: (r) => r.smart_caretaker ?? "" },
    { header: "ตำแหน่งผู้ดูแล", width: 18, get: (r) => r.smart_caretaker_position ?? "" },
    { header: "ส่งก้อนข้อมูลต่อเดือน", width: 10, get: (r) => r.sends_per_month ?? "" },
    {
      header: "การใช้เอกสารจากระบบ",
      width: 50,
      get: (r) =>
        VISIT_DOCS.filter((d) => r.doc_usage?.[d]?.systems?.length || r.doc_usage?.[d]?.note)
          .map((d) => {
            const u = r.doc_usage[d];
            return `${d}: ${u.systems.filter((s) => (DOC_SYSTEMS as readonly string[]).includes(s)).join("/")}${u.note ? ` (${u.note})` : ""}`;
          })
          .join("\n"),
    },
    { header: "ประเด็นปัญหา", width: 45, get: (r) => (r.issues ?? []).map((i, n) => `${n + 1}. ${i.problem}`).join("\n") },
    { header: "คำแนะนำแนวทางแก้ไข", width: 45, get: (r) => (r.issues ?? []).map((i, n) => `${n + 1}. ${i.advice}`).join("\n") },
    { header: "ข้อสังเกต", width: 40, get: (r) => r.observation ?? "" },
    { header: "ผู้รับบริการ", width: 20, get: (r) => r.receiver_name ?? "" },
    { header: "ตำแหน่งผู้รับบริการ", width: 18, get: (r) => r.receiver_position ?? "" },
    { header: "ผู้ให้บริการ", width: 28, get: (r) => r.provider_name ?? "" },
  );
  return cols;
}
