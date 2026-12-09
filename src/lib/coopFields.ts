// คอลัมน์ในไฟล์ทะเบียนสหกรณ์ (Excel) ที่เก็บไว้ใน cooperatives.details
export const COOP_FIELDS = [
  { key: "status", label: "สถานะ" },
  { key: "audit_office", label: "สตท." },
  { key: "coop_type", label: "ประเภทสหกรณ์" },
  { key: "auditor_type", label: "ประเภทผู้สอบบัญชี" },
  { key: "fiscal_year_end", label: "ปีบัญชี" },
  { key: "members", label: "จำนวนสมาชิก(คน)", number: true },
  { key: "capital", label: "ทุนดำเนินงาน(บาท)", number: true },
  { key: "it", label: "IT" },
  { key: "program_usage", label: "การใช้โปรแกรม" },
  { key: "deposit_amount", label: "ธุรกิจเงินรับฝาก", number: true },
  { key: "deposit_program", label: "การใช้โปรแกรมเงินรับฝาก" },
  { key: "loan_amount", label: "ธุรกิจเงินให้กู้", number: true },
  { key: "loan_program", label: "การใช้โปรแกรมเงินให้กู้" },
  { key: "collect_amount", label: "ธุรกิจรวบรวม", number: true },
  { key: "process_amount", label: "ธุรกิจแปรรูป", number: true },
  { key: "service_amount", label: "ธุรกิจบริการ", number: true },
  { key: "supply_amount", label: "ธุรกิจจัดหาสินค้ามาจำหน่าย", number: true },
  { key: "supply_program", label: "การใช้โปรแกรมจัดหาสินค้ามาจำหน่าย" },
  { key: "member_program", label: "การใช้โปรแกรมสมาชิกและหุ้น" },
  { key: "gl_program", label: "การใช้โปรแกรมแยกประเภท" },
  { key: "program_status", label: "สถานะการใช้โปรแกรม" },
  { key: "difficulty", label: "ความยาก" },
  { key: "size", label: "ขนาด" },
  { key: "grade", label: "จัดชั้น" },
  { key: "accountant", label: "พนักงานบัญชี" },
  { key: "smart", label: "ใช้ smart" },
] as const;

export type CoopDetails = Partial<Record<(typeof COOP_FIELDS)[number]["key"], string | number>>;

export const normHeader = (h: string) => h.replace(/[\s ]+/g, "").toLowerCase();

export function formatDetail(key: string, value: unknown) {
  if (value == null || value === "") return "";
  const f = COOP_FIELDS.find((x) => x.key === key);
  if (f && "number" in f && typeof value === "number") return value.toLocaleString("th-TH", { maximumFractionDigits: 2 });
  return String(value);
}
