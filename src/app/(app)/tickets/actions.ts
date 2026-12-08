"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { PROGRAMS, RESULT_TYPES, type ProgramEntry } from "@/lib/constants";

export type FormState = { error?: string } | null;

const text = (fd: FormData, key: string) => {
  const v = String(fd.get(key) ?? "").trim();
  return v === "" ? null : v;
};

export async function saveTicket(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, profile } = await requireProfile();
  const id = text(fd, "id");

  const programs: ProgramEntry[] = [];
  PROGRAMS.forEach((name, i) => {
    if (fd.get(`program_${i}`)) programs.push({ program: name, version: text(fd, `version_${i}`) ?? "" });
  });

  const resultType = text(fd, "result_type");
  const record = {
    ticket_number: text(fd, "ticket_number"),
    service_date: text(fd, "service_date"),
    cooperative_id: Number(fd.get("cooperative_id")) || null,
    reporter_name: text(fd, "reporter_name"),
    reporter_position: text(fd, "reporter_position"),
    reporter_phone: text(fd, "reporter_phone"),
    reporter_email: text(fd, "reporter_email"),
    service_types: fd.getAll("service_types").map(String),
    problem_causes: fd.getAll("problem_causes").map(String),
    problem_cause_other: text(fd, "problem_cause_other"),
    programs,
    program_other: text(fd, "program_other"),
    service_actions: fd.getAll("service_actions").map(String),
    service_action_other: text(fd, "service_action_other"),
    channels: fd.getAll("channels").map(String),
    channel_other: text(fd, "channel_other"),
    backup_date: text(fd, "backup_date"),
    problem_detail: text(fd, "problem_detail"),
    advice_detail: text(fd, "advice_detail"),
    result_type: resultType && resultType in RESULT_TYPES ? resultType : null,
    result_note: text(fd, "result_note"),
    result_date: text(fd, "result_date"),
    staff_ids: [...new Set(fd.getAll("staff_ids").map(String))],
  };

  const missing: string[] = [];
  if (!record.service_date) missing.push("วันที่รับบริการ");
  if (!record.cooperative_id) missing.push("สหกรณ์");
  if (!record.reporter_name) missing.push("ผู้แจ้งปัญหา");
  if (record.service_types.length === 0) missing.push("ประเภทการบริการ");
  if (record.problem_causes.length === 0 && !record.problem_cause_other) missing.push("วิเคราะห์ปัญหา");
  if (programs.length === 0 && !record.program_other) missing.push("โปรแกรม");
  if (record.service_actions.length === 0 && !record.service_action_other) missing.push("การให้บริการ");
  if (record.channels.length === 0 && !record.channel_other) missing.push("ช่องทางการให้บริการ");
  if (!record.problem_detail) missing.push("ปัญหาที่แจ้ง");
  if (record.staff_ids.length === 0) missing.push("เจ้าหน้าที่ผู้ดำเนินการ");
  if (missing.length) return { error: "กรุณากรอก: " + missing.join(", ") };

  if (record.result_type && !record.result_date) return { error: "กรุณาระบุวันที่ของสรุปผลการให้บริการ" };
  if (record.result_date && record.service_date && record.result_date < record.service_date)
    return { error: "วันที่สรุปผลต้องไม่ก่อนวันที่รับบริการ" };
  if (record.reporter_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(record.reporter_email))
    return { error: "รูปแบบอีเมลผู้แจ้งไม่ถูกต้อง" };

  let ticketId = id ? Number(id) : null;
  if (ticketId) {
    const { data, error } = await supabase.from("service_tickets").update(record).eq("id", ticketId).select("id");
    if (error) return { error: "บันทึกไม่สำเร็จ: " + error.message };
    if (!data?.length) return { error: "ไม่มีสิทธิ์แก้ไขใบงานนี้ หรือใบงานถูกปิดแล้ว" };
  } else {
    const { data, error } = await supabase
      .from("service_tickets")
      .insert({ ...record, created_by: profile.id })
      .select("id")
      .single();
    if (error) return { error: "บันทึกไม่สำเร็จ: " + error.message };
    ticketId = data.id;
  }

  revalidatePath("/tickets");
  redirect(`/tickets/${ticketId}`);
}

export async function deleteAttachment(fd: FormData) {
  const { supabase } = await requireProfile();
  const id = Number(fd.get("id"));
  const ticketId = Number(fd.get("ticket_id"));
  const { data } = await supabase.from("attachments").select("file_path").eq("id", id).single();
  if (data) {
    await supabase.storage.from("attachments").remove([data.file_path]);
    await supabase.from("attachments").delete().eq("id", id);
  }
  revalidatePath(`/tickets/${ticketId}`);
}

export async function deleteTicket(fd: FormData) {
  const { supabase, profile } = await requireProfile();
  if (profile.role !== "admin") throw new Error("เฉพาะผู้ดูแลระบบเท่านั้นที่ลบใบงานได้");
  const id = Number(fd.get("id"));

  // ลบไฟล์แนบออกจากที่เก็บไฟล์ก่อน (แถวในตาราง attachments จะถูกลบตามใบงานอัตโนมัติ)
  const { data: files } = await supabase.from("attachments").select("file_path").eq("ticket_id", id);
  if (files?.length) await supabase.storage.from("attachments").remove(files.map((f) => f.file_path));

  const { error } = await supabase.from("service_tickets").delete().eq("id", id);
  if (error) throw new Error("ลบใบงานไม่สำเร็จ: " + error.message);
  revalidatePath("/tickets");
  redirect("/tickets");
}
