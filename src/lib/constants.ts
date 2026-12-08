// ตัวเลือกตามแบบฟอร์มกระดาษ "แบบรายละเอียดการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร"

export const SERVICE_TYPES = ["แนะนำ/ให้คำปรึกษา", "แก้ไขข้อมูล"] as const;

export const PROBLEM_CAUSES = [
  "การติดตั้งโปรแกรม",
  "การบันทึกข้อมูล",
  "การแสดงรายงาน",
  "การเข้า/ออกจากระบบ",
  "การเชื่อมโยงโปรแกรม",
  "อุปกรณ์คอมพิวเตอร์",
  "ระบบปฏิบัติการ",
  "ระบบเครือข่าย",
  "ไวรัสคอมพิวเตอร์",
] as const;

export const PROGRAMS = [
  "ระบบสมาชิกและหุ้น",
  "ระบบเงินให้กู้",
  "ระบบสินค้า",
  "ระบบบัญชีสหกรณ์ออมทรัพย์",
  "ระบบบัญชีแยกประเภท(Web Edition)",
  "ระบบเงินให้กู้(Web Edition)",
  "ระบบสินค้า(Web Edition)",
  "ระบบเงินรับฝาก(Web Edition)",
] as const;

export const SERVICE_ACTIONS = [
  "ติดตั้งโปรแกรมใหม่/เพิ่ม",
  "เข้าเยี่ยมสหกรณ์",
  "ส่งปัญหาเข้า CAD WORKFLOW",
  "ปรับปรุงโปรแกรมฯ",
  "สหกรณ์นำเครื่องมาสตท.",
  "ตรวจสอบข้อมูล",
] as const;

export const CHANNELS = ["Remote Teamviewer", "โทรศัพท์", "Line", "E-mail", "ไปรษณีย์"] as const;

export const RESULT_TYPES = {
  notified: "แจ้งสตส. ดำเนินการแก้ไขปัญหาให้สหกรณ์ตามคำแนะนำประสาน",
  done_staff: "ดำเนินการแล้วเสร็จ โดย สตท.",
  done_dev: "ดำเนินการแล้วเสร็จ โดยส่วนพัฒนาระบบฯ",
} as const;

export type ResultType = keyof typeof RESULT_TYPES;

export const STATUS_LABELS: Record<string, string> = {
  draft: "ร่าง",
  in_progress: "กำลังดำเนินการ",
  submitted: "รอหัวหน้ารับทราบ",
  closed: "ปิดแล้ว",
};

export const ROLE_LABELS: Record<string, string> = {
  staff: "เจ้าหน้าที่",
  head: "หัวหน้ากลุ่ม",
  admin: "ผู้ดูแลระบบ",
};

export type ProgramEntry = { program: string; version: string };

export type Ticket = {
  id: number;
  job_code: string;
  ticket_number: string | null;
  service_date: string;
  cooperative_id: number;
  reporter_name: string;
  reporter_position: string | null;
  reporter_phone: string | null;
  reporter_email: string | null;
  service_types: string[];
  problem_causes: string[];
  problem_cause_other: string | null;
  programs: ProgramEntry[];
  program_other: string | null;
  service_actions: string[];
  service_action_other: string | null;
  channels: string[];
  channel_other: string | null;
  backup_date: string | null;
  problem_detail: string;
  advice_detail: string | null;
  result_type: ResultType | null;
  result_note: string | null;
  result_date: string | null;
  total_days: number | null;
  status: string;
  created_by: string;
  staff_ids: string[];
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
};

/** แสดงวันที่แบบไทย พ.ศ. เช่น 8 ธ.ค. 2569 */
export function thaiDate(value: string | null | undefined, style: "short" | "long" = "short") {
  if (!value) return "";
  const d = new Date(value.length === 10 ? value + "T00:00:00" : value);
  return d.toLocaleDateString("th-TH", { day: "numeric", month: style === "short" ? "short" : "long", year: "numeric" });
}
