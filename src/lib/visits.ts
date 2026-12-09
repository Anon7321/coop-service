// แบบบันทึกผลการตรวจเยี่ยม สหกรณ์ที่ใช้โปรแกรมระบบบัญชีสหกรณ์ที่พัฒนาโดยกรมตรวจบัญชีสหกรณ์

export const VISIT_SYSTEMS = [
  "บัญชีแยกประเภท",
  "สมาชิกและหุ้น",
  "เงินให้กู้",
  "เงินให้กู้ web",
  "วิเคราะห์อายุหนี้",
  "สินค้า",
  "เงินฝาก",
  "ออมทรัพย์",
] as const;

export const COOP_STATUSES = ["เป็นปัจจุบัน", "ต้องปรับปรุงเวอร์ชัน", "ใช้โปรแกรมอื่น", "ไม่ได้ใช้งาน"] as const;

export const DOC_SYSTEMS = ["บัญชีแยกประเภท", "สมาชิกและหุ้น", "เงินให้กู้", "เงินรับฝาก", "สินค้า"] as const;

export const VISIT_DOCS = [
  "ใบสำคัญรับ - จ่าย",
  "งบทดลอง",
  "งบการเงิน",
  "รายงานเงินสดรับ – จ่าย",
  "รายงานบัญชีแยกประเภท",
  "ระบบเตือนภัยทางการเงิน",
  "คำขอกู้/สัญญาเงินกู้",
  "ใบเสร็จรับเงิน",
  "ใบสำคัญจ่าย",
  "สมุดคู่มือสมาชิก",
  "รายงานการวิเคราะห์อายุหนี้",
  "สลิปฝาก - ถอนเงิน",
  "สมุดบัญชีเงินฝาก",
  "แผ่นการ์ด/ทะเบียนย่อย",
] as const;

export const SMART_ROWS = [
  { key: "member", label: "Smart_member" },
  { key: "manage", label: "Smart_manage" },
] as const;

export type VisitProgram = {
  system: string;
  cad_version: string;
  cad_status: string;
  coop_version: string;
  coop_status: string;
};
export type CadsoftRow = { system: string; version: string | null; status: string | null };
export type SmartDates = { work_date?: string; send_date?: string };
export type DocUsage = Record<string, { systems: string[]; note?: string }>;
export type Issue = { problem: string; advice: string };

export type Visit = {
  id: number;
  visit_code: string;
  visit_date: string;
  cooperative_id: number;
  programs: VisitProgram[];
  min_standard: boolean;
  linked_gl: boolean;
  smart: Record<string, SmartDates>;
  smart_caretaker: string | null;
  smart_caretaker_position: string | null;
  sends_per_month: string | null;
  doc_usage: DocUsage;
  issues: Issue[];
  observation: string | null;
  receiver_name: string | null;
  receiver_position: string | null;
  provider_name: string | null;
  provider_position: string | null;
  staff_ids: string[];
  created_by: string;
  created_at: string;
  updated_at: string;
};

/** ตัดคำว่า Version และวันที่ในวงเล็บออก เช่น "Version 2.2 Patch 1 (20 มิถุนายน 2557)" -> "2.2 patch 1" */
export function normVersion(v: string) {
  return v
    .replace(/\(.*?\)/g, " ")
    .replace(/^\s*version\s*/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** สถานะอัตโนมัติ: ไม่มี version = ไม่ได้ใช้งาน, ไม่ใช่เลข version ของกรมฯ = ใช้โปรแกรมอื่น,
 *  ตรงกับ cadsoft = เป็นปัจจุบัน, ไม่ตรง = ต้องปรับปรุงเวอร์ชัน */
export function autoStatus(coopVersion: string, cadVersion: string) {
  const v = normVersion(coopVersion);
  if (!v) return "ไม่ได้ใช้งาน";
  if (!/^\d/.test(v)) return "ใช้โปรแกรมอื่น";
  const cad = normVersion(cadVersion);
  if (!cad || v === cad) return "เป็นปัจจุบัน";
  return "ต้องปรับปรุงเวอร์ชัน";
}

/** แปลงข้อมูลโปรแกรมจากทะเบียนสหกรณ์ (นำเข้าจาก Excel) เป็นช่อง cadsoft ของแบบตรวจเยี่ยม */
export function programsFromRegistry(d: Record<string, unknown> | null | undefined) {
  if (!d) return [];
  const programStatus = typeof d.program_status === "string" && d.program_status !== "-" ? d.program_status : "";
  const out: { system: string; cad_version: string; cad_status: string }[] = [];
  const add = (system: string, raw: unknown) => {
    const v = typeof raw === "string" ? raw.trim() : "";
    if (!v || v === "-") return;
    const isCad = /^version/i.test(v);
    out.push({
      system,
      cad_version: isCad ? v.replace(/^version\s*/i, "") : v,
      cad_status: isCad ? programStatus || "ใช้งาน" : "ใช้โปรแกรมอื่น",
    });
  };
  add("บัญชีแยกประเภท", d.gl_program);
  add("สมาชิกและหุ้น", d.member_program);
  const loan = typeof d.loan_program === "string" ? d.loan_program : "";
  add(/web/i.test(loan) ? "เงินให้กู้ web" : "เงินให้กู้", loan);
  add("สินค้า", d.supply_program);
  add("เงินฝาก", d.deposit_program);
  return out;
}

/** แปลงชื่อโปรแกรมในใบงาน เป็นชื่อระบบในแบบตรวจเยี่ยม */
export const TICKET_PROGRAM_TO_SYSTEM: Record<string, string> = {
  "ระบบสมาชิกและหุ้น": "สมาชิกและหุ้น",
  "ระบบเงินให้กู้": "เงินให้กู้",
  "ระบบสินค้า": "สินค้า",
  "ระบบบัญชีสหกรณ์ออมทรัพย์": "ออมทรัพย์",
  "ระบบบัญชีแยกประเภท(Web Edition)": "บัญชีแยกประเภท",
  "ระบบเงินให้กู้(Web Edition)": "เงินให้กู้ web",
  "ระบบสินค้า(Web Edition)": "สินค้า",
  "ระบบเงินรับฝาก(Web Edition)": "เงินฝาก",
};
