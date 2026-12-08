import Link from "next/link";
import { notFound } from "next/navigation";
import AttachmentUploader from "@/components/AttachmentUploader";
import DeleteTicketButton from "@/components/DeleteTicketButton";
import { requireProfile } from "@/lib/auth";
import { RESULT_TYPES, STATUS_LABELS, thaiDate, type Ticket } from "@/lib/constants";
import { deleteAttachment } from "../actions";
import { fetchPeople, namesOf } from "@/lib/people";

type Detail = Ticket & {
  cooperatives: { name: string; office: string | null; provinces: { name: string } | null } | null;
  creator: { full_name: string } | null;
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-slate-100 py-2 sm:grid-cols-4">
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="text-sm sm:col-span-3">{children || <span className="text-slate-400">-</span>}</dd>
    </div>
  );
}

const withOther = (items: string[], other: string | null) => [...items, ...(other ? [`อื่นๆ: ${other}`] : [])].join(", ");

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile();
  const { data: t } = await supabase
    .from("service_tickets")
    .select("*, cooperatives(name, office, provinces(name)), creator:profiles!service_tickets_created_by_fkey(full_name)")
    .eq("id", Number(id))
    .single<Detail>();
  if (!t) notFound();
  const people = await fetchPeople(supabase);

  const { data: files } = await supabase
    .from("attachments")
    .select("id, file_name, file_path, uploaded_by")
    .eq("ticket_id", t.id)
    .order("id");
  const signed = files?.length
    ? (await supabase.storage.from("attachments").createSignedUrls(files.map((f) => f.file_path), 3600)).data
    : [];

  const canEdit =
    profile.role === "head" || profile.role === "admin" || ((t.created_by === profile.id || t.staff_ids?.includes(profile.id)) && t.status !== "closed");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold">ใบงาน {t.job_code}</h1>
        <span className="rounded bg-slate-100 px-2 py-0.5 text-sm">{t.result_type ? "สรุปผลแล้ว" : STATUS_LABELS[t.status]}</span>
        <div className="ml-auto flex gap-2">
          {canEdit && <Link href={`/tickets/${t.id}/edit`} className="btn-secondary">แก้ไข</Link>}
          <Link href={`/print/${t.id}`} target="_blank" className="btn-primary">พิมพ์ / บันทึก PDF</Link>
          {profile.role === "admin" && <DeleteTicketButton id={t.id} jobCode={t.job_code} />}
        </div>
      </div>

      <dl className="card">
        <Row label="วันที่รับบริการ">{thaiDate(t.service_date, "long")}</Row>
        <Row label="Ticket Number">{t.ticket_number}</Row>
        <Row label="สหกรณ์">{t.cooperatives?.name}</Row>
        <Row label="จังหวัด">{t.cooperatives?.provinces?.name}</Row>
        <Row label="พื้นที่สำนักงานที่รับผิดชอบ">{t.cooperatives?.office}</Row>
        <Row label="ผู้แจ้งปัญหา">
          {[t.reporter_name, t.reporter_position && `ตำแหน่ง ${t.reporter_position}`, t.reporter_phone && `โทร ${t.reporter_phone}`, t.reporter_email]
            .filter(Boolean)
            .join(" · ")}
        </Row>
        <Row label="ประเภทการบริการ">{t.service_types.join(", ")}</Row>
        <Row label="วิเคราะห์ปัญหา">{withOther(t.problem_causes, t.problem_cause_other)}</Row>
        <Row label="โปรแกรม">
          {withOther(
            t.programs.map((p) => (p.version ? `${p.program} V.${p.version}` : p.program)),
            t.program_other,
          )}
        </Row>
        <Row label="การให้บริการ">{withOther(t.service_actions, t.service_action_other)}</Row>
        <Row label="ช่องทางการให้บริการ">{withOther(t.channels, t.channel_other)}</Row>
        <Row label="สำรองข้อมูลวันที่">{thaiDate(t.backup_date, "long")}</Row>
        <Row label="ปัญหาที่แจ้ง"><p className="whitespace-pre-wrap">{t.problem_detail}</p></Row>
        <Row label="คำแนะนำ/แนวทางแก้ไข"><p className="whitespace-pre-wrap">{t.advice_detail}</p></Row>
        <Row label="สรุปผลการให้บริการ">
          {t.result_type &&
            `${RESULT_TYPES[t.result_type]}${t.result_note ? ` ${t.result_note}` : ""} วันที่ ${thaiDate(t.result_date, "long")}`}
        </Row>
        <Row label="รวมระยะเวลาดำเนินการ">{t.total_days != null ? `${t.total_days} วัน` : ""}</Row>
        <Row label="รายงานผลโดย">{namesOf(t.staff_ids, people) || t.creator?.full_name}</Row>
        <Row label="ผู้บันทึกในระบบ">{t.creator?.full_name}</Row>
      </dl>

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">ไฟล์แนบ</h2>
          <AttachmentUploader ticketId={t.id} />
        </div>
        {files?.length ? (
          <ul className="space-y-1 text-sm">
            {files.map((f, i) => (
              <li key={f.id} className="flex items-center gap-3">
                <a href={signed?.[i]?.signedUrl ?? "#"} target="_blank" className="text-blue-700 hover:underline">{f.file_name}</a>
                {(f.uploaded_by === profile.id || profile.role === "admin") && (
                  <form action={deleteAttachment}>
                    <input type="hidden" name="id" value={f.id} />
                    <input type="hidden" name="ticket_id" value={t.id} />
                    <button className="text-xs text-red-600 hover:underline">ลบ</button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">ยังไม่มีไฟล์แนบ</p>
        )}
      </section>
    </div>
  );
}
