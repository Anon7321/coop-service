import type { SupabaseClient } from "@supabase/supabase-js";
import { RESULT_TYPES, STATUS_LABELS, thaiDate, type ProgramEntry, type ResultType } from "@/lib/constants";
import type { Person } from "@/lib/people";

export type TicketFilters = Record<string, string | undefined>;

/** คำค้นที่ทำความสะอาดแล้ว และ id สหกรณ์ที่ชื่อตรงกับคำค้น (ต้องเรียกก่อน applyTicketFilters) */
export async function prepareSearch(supabase: SupabaseClient, sp: TicketFilters) {
  const q = (sp.q ?? "").replace(/[,()%*]/g, " ").trim();
  if (!q) return { q, coopIds: [] as number[] };
  const { data } = await supabase.from("cooperatives").select("id").ilike("name", `%${q}%`).limit(300);
  return { q, coopIds: (data ?? []).map((c) => c.id as number) };
}

/** ใส่เงื่อนไขกรองจากหน้า "ใบงานทั้งหมด" (ใช้ร่วมกันทั้งหน้าจอ, Excel และรายงาน PDF)
 *  ฟังก์ชันนี้ต้องไม่ async เพราะการ await query builder จะสั่งให้ query ทำงานทันที */
export function applyTicketFilters<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Q extends { gte: any; lte: any; eq: any; contains: any; is: any; not: any; or: any },
>(query: Q, sp: TicketFilters, search: { q: string; coopIds: number[] }): Q {
  if (sp.from) query = query.gte("service_date", sp.from);
  if (sp.to) query = query.lte("service_date", sp.to);
  if (sp.province) query = query.eq("cooperatives.province_id", Number(sp.province));
  if (sp.office) query = query.eq("cooperatives.office", sp.office);
  if (sp.staff) query = query.contains("staff_ids", [sp.staff]);
  if (sp.status) query = query.eq("status", sp.status);
  if (sp.result === "open") query = query.is("result_type", null);
  if (sp.result === "done") query = query.not("result_type", "is", null);
  const { q, coopIds } = search;
  if (q) {
    const ors = [
      `job_code.ilike.%${q}%`,
      `ticket_number.ilike.%${q}%`,
      `reporter_name.ilike.%${q}%`,
      `problem_detail.ilike.%${q}%`,
    ];
    if (coopIds.length) ors.push(`cooperative_id.in.(${coopIds.join(",")})`);
    query = query.or(ors.join(","));
  }
  return query;
}

export type ReportRow = {
  id: number;
  job_code: string;
  ticket_number: string | null;
  service_date: string;
  reporter_name: string;
  reporter_position: string | null;
  reporter_phone: string | null;
  service_types: string[];
  problem_causes: string[];
  problem_cause_other: string | null;
  programs: ProgramEntry[];
  program_other: string | null;
  service_actions: string[];
  service_action_other: string | null;
  channels: string[];
  channel_other: string | null;
  problem_detail: string;
  advice_detail: string | null;
  result_type: ResultType | null;
  result_note: string | null;
  result_date: string | null;
  total_days: number | null;
  status: string;
  staff_ids: string[];
  cooperatives: { name: string; office: string | null; provinces: { name: string } | null } | null;
  profiles: { full_name: string } | null;
};

const REPORT_SELECT =
  "id, job_code, ticket_number, service_date, reporter_name, reporter_position, reporter_phone, service_types, problem_causes, problem_cause_other, programs, program_other, service_actions, service_action_other, channels, channel_other, problem_detail, advice_detail, result_type, result_note, result_date, total_days, status, staff_ids, cooperatives!inner(name, province_id, office, provinces(name)), profiles!service_tickets_created_by_fkey(full_name)";

export const REPORT_LIMIT = 10000;

/** ดึงใบงานทั้งหมดตามตัวกรอง (ทีละ 1,000 แถว) เรียงตามวันที่ */
export async function fetchReportRows(supabase: SupabaseClient, sp: TicketFilters) {
  const rows: ReportRow[] = [];
  const search = await prepareSearch(supabase, sp);
  for (let from = 0; from < REPORT_LIMIT; from += 1000) {
    const base = supabase
      .from("service_tickets")
      .select(REPORT_SELECT)
      .order("service_date", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + 999);
    const { data, error } = await applyTicketFilters(base, sp, search).returns<ReportRow[]>();
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

const withOther = (list: string[], other: string | null) => [...list, ...(other ? [`อื่นๆ: ${other}`] : [])].join(", ");

export function staffNames(r: ReportRow, people: Person[]) {
  const map = new Map(people.map((p) => [p.id, p.full_name]));
  const names = (r.staff_ids ?? []).map((id) => map.get(id)).filter(Boolean);
  return names.length ? names.join(", ") : (r.profiles?.full_name ?? "");
}

export function resultLabel(r: ReportRow) {
  return r.result_type ? RESULT_TYPES[r.result_type] : `ยังไม่สรุปผล (${STATUS_LABELS[r.status] ?? r.status})`;
}

/** คอลัมน์สำหรับ Excel */
export function reportColumns(people: Person[]) {
  return [
    { header: "รหัสงาน", width: 16, get: (r: ReportRow) => r.job_code },
    { header: "Ticket Number", width: 16, get: (r: ReportRow) => r.ticket_number ?? "" },
    { header: "วันที่รับบริการ", width: 14, get: (r: ReportRow) => thaiDate(r.service_date) },
    { header: "สหกรณ์", width: 36, get: (r: ReportRow) => r.cooperatives?.name ?? "" },
    { header: "จังหวัด", width: 14, get: (r: ReportRow) => r.cooperatives?.provinces?.name ?? "" },
    { header: "พื้นที่สำนักงาน", width: 18, get: (r: ReportRow) => r.cooperatives?.office ?? "" },
    { header: "ผู้แจ้งปัญหา", width: 20, get: (r: ReportRow) => r.reporter_name },
    { header: "ตำแหน่ง", width: 16, get: (r: ReportRow) => r.reporter_position ?? "" },
    { header: "โทร", width: 14, get: (r: ReportRow) => r.reporter_phone ?? "" },
    { header: "ประเภทการให้บริการ", width: 22, get: (r: ReportRow) => r.service_types.join(", ") },
    { header: "สาเหตุของปัญหา", width: 28, get: (r: ReportRow) => withOther(r.problem_causes, r.problem_cause_other) },
    {
      header: "โปรแกรม",
      width: 30,
      get: (r: ReportRow) =>
        withOther(
          (r.programs ?? []).map((p) => (p.version ? `${p.program} (${p.version})` : p.program)),
          r.program_other,
        ),
    },
    { header: "การให้บริการ", width: 28, get: (r: ReportRow) => withOther(r.service_actions, r.service_action_other) },
    { header: "ช่องทาง", width: 20, get: (r: ReportRow) => withOther(r.channels, r.channel_other) },
    { header: "รายละเอียดปัญหา", width: 45, get: (r: ReportRow) => r.problem_detail },
    { header: "คำแนะนำ/การแก้ไข", width: 45, get: (r: ReportRow) => r.advice_detail ?? "" },
    { header: "ผลการดำเนินการ", width: 36, get: (r: ReportRow) => resultLabel(r) },
    { header: "หมายเหตุผล", width: 24, get: (r: ReportRow) => r.result_note ?? "" },
    { header: "วันที่แล้วเสร็จ", width: 14, get: (r: ReportRow) => thaiDate(r.result_date) },
    { header: "รวม (วัน)", width: 9, get: (r: ReportRow) => r.total_days ?? "" },
    { header: "ผู้จัดทำ", width: 28, get: (r: ReportRow) => staffNames(r, people) },
  ];
}

/** สรุปจำนวนแยกตามหัวข้อ เรียงมากไปน้อย */
export function countBy(rows: ReportRow[], keys: (r: ReportRow) => string[]) {
  const m = new Map<string, number>();
  rows.forEach((r) => keys(r).forEach((k) => k && m.set(k, (m.get(k) ?? 0) + 1)));
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "th"));
}

export function summarize(rows: ReportRow[], people: Person[]) {
  const map = new Map(people.map((p) => [p.id, p.full_name]));
  return {
    total: rows.length,
    done: rows.filter((r) => r.result_type).length,
    byResult: countBy(rows, (r) => [r.result_type ? RESULT_TYPES[r.result_type] : "ยังไม่สรุปผล"]),
    byCause: countBy(rows, (r) => [...r.problem_causes, ...(r.problem_cause_other ? ["อื่นๆ"] : [])]),
    byProgram: countBy(rows, (r) => [...(r.programs ?? []).map((p) => p.program), ...(r.program_other ? ["อื่นๆ"] : [])]),
    byChannel: countBy(rows, (r) => [...r.channels, ...(r.channel_other ? ["อื่นๆ"] : [])]),
    byProvince: countBy(rows, (r) => [r.cooperatives?.provinces?.name ?? "ไม่ระบุ"]),
    byStaff: countBy(rows, (r) =>
      r.staff_ids?.length ? r.staff_ids.map((id) => map.get(id) ?? "") : [r.profiles?.full_name ?? "ไม่ระบุ"],
    ),
  };
}

/** ข้อความอธิบายตัวกรองที่ใช้ เช่น "ช่วงวันที่ 1 ต.ค. 2569 ถึง 31 ธ.ค. 2569" */
export async function describeFilters(supabase: SupabaseClient, sp: TicketFilters, people: Person[]) {
  const parts: string[] = [];
  if (sp.from || sp.to) parts.push(`ช่วงวันที่ ${sp.from ? thaiDate(sp.from, "long") : "เริ่มต้น"} ถึง ${sp.to ? thaiDate(sp.to, "long") : "ปัจจุบัน"}`);
  if (sp.province) {
    const { data } = await supabase.from("provinces").select("name").eq("id", Number(sp.province)).single();
    if (data) parts.push(`จังหวัด${data.name}`);
  }
  if (sp.office) parts.push(`พื้นที่ ${sp.office}`);
  if (sp.staff) parts.push(`ผู้จัดทำ ${people.find((p) => p.id === sp.staff)?.full_name ?? ""}`);
  if (sp.result === "open") parts.push("เฉพาะที่ยังไม่สรุปผล");
  if (sp.result === "done") parts.push("เฉพาะที่สรุปผลแล้ว");
  if (sp.q) parts.push(`คำค้น "${sp.q}"`);
  return parts.length ? parts.join(" · ") : "ทุกรายการ";
}
