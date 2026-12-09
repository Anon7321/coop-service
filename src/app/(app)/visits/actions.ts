"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin, requireProfile } from "@/lib/auth";
import {
  DOC_SYSTEMS,
  SMART_ROWS,
  VISIT_DOCS,
  VISIT_SYSTEMS,
  programsFromRegistry,
  type DocUsage,
  type Issue,
  type VisitProgram,
} from "@/lib/visits";

export type VisitFormState = { error?: string; ok?: string } | null;

const text = (fd: FormData, key: string) => {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
};

function parseJson<T>(raw: FormDataEntryValue | null, fallback: T): T {
  try {
    return raw ? (JSON.parse(String(raw)) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function saveVisit(_prev: VisitFormState, fd: FormData): Promise<VisitFormState> {
  const { supabase, profile } = await requireProfile();
  const id = text(fd, "id");

  const programs = parseJson<VisitProgram[]>(fd.get("programs_json"), [])
    .filter((p) => (VISIT_SYSTEMS as readonly string[]).includes(p.system))
    .map((p) => ({
      system: p.system,
      cad_version: String(p.cad_version ?? "").trim(),
      cad_status: String(p.cad_status ?? "").trim(),
      coop_version: String(p.coop_version ?? "").trim(),
      coop_status: String(p.coop_status ?? "").trim(),
    }));
  const issues = parseJson<Issue[]>(fd.get("issues_json"), [])
    .map((i) => ({ problem: String(i.problem ?? "").trim(), advice: String(i.advice ?? "").trim() }))
    .filter((i) => i.problem || i.advice);

  const doc_usage: DocUsage = {};
  VISIT_DOCS.forEach((doc, i) => {
    const systems = fd.getAll(`doc_${i}`).map(String).filter((s) => (DOC_SYSTEMS as readonly string[]).includes(s));
    const note = text(fd, `docnote_${i}`);
    if (systems.length || note) doc_usage[doc] = { systems, ...(note ? { note } : {}) };
  });

  const smart: Record<string, { work_date?: string; send_date?: string }> = {};
  SMART_ROWS.forEach(({ key }) => {
    const work_date = text(fd, `smart_${key}_work`);
    const send_date = text(fd, `smart_${key}_send`);
    if (work_date || send_date) smart[key] = { ...(work_date ? { work_date } : {}), ...(send_date ? { send_date } : {}) };
  });

  const record = {
    visit_date: text(fd, "visit_date"),
    cooperative_id: Number(fd.get("cooperative_id")) || null,
    programs,
    min_standard: fd.get("min_standard") === "on",
    linked_gl: fd.get("linked_gl") === "on",
    smart,
    smart_caretaker: text(fd, "smart_caretaker"),
    smart_caretaker_position: text(fd, "smart_caretaker_position"),
    sends_per_month: text(fd, "sends_per_month"),
    doc_usage,
    issues,
    observation: text(fd, "observation"),
    receiver_name: text(fd, "receiver_name"),
    receiver_position: text(fd, "receiver_position"),
    staff_ids: [...new Set(fd.getAll("staff_ids").map(String))],
    provider_name: null as string | null,
    provider_position: null as string | null,
  };

  const missing: string[] = [];
  if (!record.visit_date) missing.push("วันที่เข้าตรวจเยี่ยม");
  if (!record.cooperative_id) missing.push("สหกรณ์");
  if (record.staff_ids.length === 0) missing.push("ผู้ให้บริการ");
  if (missing.length) return { error: "กรุณากรอก: " + missing.join(", ") };

  // เก็บชื่อ/ตำแหน่งผู้ให้บริการไว้ด้วย (ใช้แสดงในรายการ)
  const { data: staff } = await supabase.from("profiles").select("id, full_name, position").in("id", record.staff_ids);
  const ordered = record.staff_ids.map((sid) => staff?.find((p) => p.id === sid)).filter(Boolean) as {
    full_name: string;
    position: string | null;
  }[];
  record.provider_name = ordered.map((p) => p.full_name).join(", ") || null;
  record.provider_position = ordered.map((p) => p.position ?? "").join(", ") || null;

  let visitId = id ? Number(id) : null;
  if (visitId) {
    const { data, error } = await supabase.from("site_visits").update(record).eq("id", visitId).select("id");
    if (error) return { error: "บันทึกไม่สำเร็จ: " + error.message };
    if (!data?.length) return { error: "ไม่มีสิทธิ์แก้ไขบันทึกนี้" };
  } else {
    const { data, error } = await supabase
      .from("site_visits")
      .insert({ ...record, created_by: profile.id })
      .select("id")
      .single();
    if (error) {
      if (error.message.includes("site_visits")) return { error: "ยังไม่ได้รัน SQL ไฟล์ 010_site_visits.sql ใน Supabase" };
      return { error: "บันทึกไม่สำเร็จ: " + error.message };
    }
    visitId = data.id;
  }

  revalidatePath("/visits");
  redirect(`/visits/${visitId}`);
}

export async function deleteVisit(fd: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("site_visits").delete().eq("id", Number(fd.get("id")));
  revalidatePath("/visits");
  redirect("/visits");
}

export type CoopProgramFill = {
  source: string | null;
  rows: { system: string; cad_version: string; cad_status: string }[];
};

/** ดึงข้อมูลช่อง cadsoft (version/สถานะ) ของสหกรณ์จากทะเบียนสหกรณ์ที่นำเข้า */
export async function loadCoopPrograms(coopId: number): Promise<CoopProgramFill> {
  const { supabase } = await requireProfile();
  if (!coopId) return { source: null, rows: [] };
  const { data: coop } = await supabase.from("cooperatives").select("details").eq("id", coopId).maybeSingle();
  const rows = programsFromRegistry(coop?.details as Record<string, unknown> | null);
  return { source: rows.length ? "ทะเบียนสหกรณ์" : null, rows };
}

export async function saveCadsoft(_prev: VisitFormState, fd: FormData): Promise<VisitFormState> {
  const { supabase } = await requireAdmin();
  for (const system of VISIT_SYSTEMS) {
    const i = VISIT_SYSTEMS.indexOf(system);
    const { error } = await supabase
      .from("cadsoft_versions")
      .update({ version: text(fd, `version_${i}`), status: text(fd, `status_${i}`), updated_at: new Date().toISOString() })
      .eq("system", system);
    if (error) return { error: "บันทึกไม่สำเร็จ: " + error.message };
  }
  revalidatePath("/admin/cadsoft");
  return { ok: "บันทึก version ของ cadsoft แล้ว" };
}

/** สร้างแบบตรวจเยี่ยมหลายสหกรณ์พร้อมกัน (วันที่และผู้ให้บริการเดียวกัน) ช่อง cadsoft ดึงจากทะเบียนสหกรณ์ */
export async function createVisitsBulk(_prev: VisitFormState, fd: FormData): Promise<VisitFormState> {
  const { supabase, profile } = await requireProfile();
  const coopIds = [...new Set(fd.getAll("coop_ids").map(Number).filter(Boolean))];
  const visit_date = text(fd, "visit_date");
  const staff_ids = [...new Set(fd.getAll("staff_ids").map(String))];
  const missing: string[] = [];
  if (!coopIds.length) missing.push("สหกรณ์อย่างน้อย 1 แห่ง");
  if (!visit_date) missing.push("วันที่เข้าตรวจเยี่ยม");
  if (!staff_ids.length) missing.push("ผู้ให้บริการ");
  if (missing.length) return { error: "กรุณาเลือก: " + missing.join(", ") };
  if (coopIds.length > 200) return { error: "สร้างได้ครั้งละไม่เกิน 200 สหกรณ์" };

  const [{ data: coops }, { data: cad }, { data: staff }] = await Promise.all([
    supabase.from("cooperatives").select("id, details").in("id", coopIds),
    supabase.from("cadsoft_versions").select("system, version, status"),
    supabase.from("profiles").select("id, full_name, position").in("id", staff_ids),
  ]);
  const cadBy = new Map((cad ?? []).map((c) => [c.system as string, c]));
  const detailsBy = new Map((coops ?? []).map((c) => [c.id as number, c.details as Record<string, unknown> | null]));
  const ordered = staff_ids.map((sid) => staff?.find((p) => p.id === sid)).filter(Boolean) as {
    full_name: string;
    position: string | null;
  }[];

  const records = coopIds.map((cooperative_id) => {
    const reg = new Map(programsFromRegistry(detailsBy.get(cooperative_id)).map((r) => [r.system, r]));
    const programs: VisitProgram[] = VISIT_SYSTEMS.map((system) => {
      const r = reg.get(system);
      const c = cadBy.get(system);
      return {
        system,
        cad_version: r ? r.cad_version : reg.size ? "" : (c?.version ?? ""),
        cad_status: r ? r.cad_status : reg.size ? "" : (c?.status ?? ""),
        coop_version: "",
        coop_status: "",
      };
    });
    return {
      visit_date,
      cooperative_id,
      programs,
      staff_ids,
      provider_name: ordered.map((p) => p.full_name).join(", ") || null,
      provider_position: ordered.map((p) => p.position ?? "").join(", ") || null,
      created_by: profile.id,
    };
  });

  const { data, error } = await supabase.from("site_visits").insert(records).select("id");
  if (error) return { error: "สร้างไม่สำเร็จ: " + error.message };
  revalidatePath("/visits");
  redirect(`/visits/batch?ids=${(data ?? []).map((d) => d.id).join(",")}`);
}
