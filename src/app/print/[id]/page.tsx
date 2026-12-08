import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import {
  CHANNELS,
  PROBLEM_CAUSES,
  PROGRAMS,
  RESULT_TYPES,
  SERVICE_ACTIONS,
  SERVICE_TYPES,
  thaiDate,
  type Ticket,
} from "@/lib/constants";
import PrintButton from "./PrintButton";
import { fetchPeople, namesOf } from "@/lib/people";

type Detail = Ticket & {
  cooperatives: { name: string; provinces: { name: string } | null } | null;
  creator: { full_name: string } | null;
  approver: { full_name: string } | null;
};

function Box({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-start gap-1.5">
      <span className="mt-0.5 inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center border border-black text-[10px] leading-none">
        {on ? "✓" : ""}
      </span>
      <span>{children}</span>
    </span>
  );
}

function Fill({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return <span className={`inline-block border-b border-dotted border-black px-1 ${className}`}>{children || " "}</span>;
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex border-b border-black px-2 py-1.5">
      <div className="w-36 shrink-0 font-semibold">{title}</div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

export default async function PrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile();
  const { data: t } = await supabase
    .from("service_tickets")
    .select(
      "*, cooperatives(name, provinces(name)), creator:profiles!service_tickets_created_by_fkey(full_name), approver:profiles!service_tickets_approved_by_fkey(full_name)",
    )
    .eq("id", Number(id))
    .single<Detail>();
  if (!t) notFound();
  const people = await fetchPeople(supabase);

  const prog = (name: string) => t.programs.find((p) => p.program === name);
  const resultDate = (key: string) => (t.result_type === key ? thaiDate(t.result_date, "long") : "");

  return (
    <div className="bg-slate-100 py-6 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 10mm; }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] justify-end">
        <PrintButton />
      </div>
      <div className="mx-auto max-w-[210mm] bg-white p-[8mm] text-[12.5px] leading-snug text-black shadow print:max-w-none print:p-0 print:shadow-none">
        <div className="border border-black">
          {/* หัวฟอร์ม */}
          <div className="flex border-b border-black">
            <div className="flex-1">
              <div className="border-b border-black py-2 text-center text-[14px] font-bold">
                แบบรายละเอียดการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร
              </div>
              <div className="px-2 py-1.5">
                <b>วันที่รับบริการ*</b> <Fill>{thaiDate(t.service_date, "long")}</Fill> <b>สหกรณ์*</b>{" "}
                <Fill className="min-w-60">{t.cooperatives?.name}</Fill> <b>จังหวัด</b>{" "}
                <Fill>{t.cooperatives?.provinces?.name}</Fill>
              </div>
            </div>
            <div className="w-40 border-l border-black bg-slate-100 p-2 text-center print:bg-slate-100">
              <div className="font-bold">รหัสงานในระบบ</div>
              <div className="mt-2 text-[14px]">{t.job_code}</div>
            </div>
          </div>
          <div className="border-b border-black px-2 py-1.5">
            <b>ผู้แจ้งปัญหา*</b> <Fill className="min-w-40">{t.reporter_name}</Fill> <b>ตำแหน่ง</b>{" "}
            <Fill className="min-w-28">{t.reporter_position}</Fill> <b>โทร</b> <Fill className="min-w-24">{t.reporter_phone}</Fill>{" "}
            <b>E-mail</b> <Fill className="min-w-32">{t.reporter_email}</Fill>
          </div>

          <Row title="ประเภทการบริการ">
            <div className="flex gap-10">
              {SERVICE_TYPES.map((o) => (
                <Box key={o} on={t.service_types.includes(o)}>{o}</Box>
              ))}
            </div>
          </Row>

          <Row title="วิเคราะห์ปัญหา">
            <div className="grid grid-cols-4 gap-x-3 gap-y-1">
              {PROBLEM_CAUSES.map((o) => (
                <Box key={o} on={t.problem_causes.includes(o)}>{o}</Box>
              ))}
              <span className="col-span-3">
                <Box on={!!t.problem_cause_other}>อื่นๆ <Fill className="min-w-48">{t.problem_cause_other}</Fill></Box>
              </span>
            </div>
          </Row>

          <div className="flex border-b border-black">
            <div className="flex flex-1 px-2 py-1.5">
              <div className="w-20 shrink-0 font-semibold">โปรแกรม :</div>
              <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-1">
                {PROGRAMS.map((p) => (
                  <Box key={p} on={!!prog(p)}>
                    {p} V.<Fill className="min-w-14">{prog(p)?.version}</Fill>
                  </Box>
                ))}
                <span className="col-span-2">
                  <Box on={!!t.program_other}>อื่นๆ <Fill className="min-w-48">{t.program_other}</Fill></Box>
                </span>
              </div>
            </div>
          </div>
          <div className="flex border-b border-black">
            <div className="flex-1 border-r border-black px-2 py-1.5">
              <b>สำรองข้อมูลวันที่:</b> {thaiDate(t.backup_date, "long")}
            </div>
            <div className="flex-1 px-2 py-1.5">
              <b>Ticket Number :</b> {t.ticket_number}
            </div>
          </div>

          <Row title="การให้บริการ">
            <div className="grid grid-cols-3 gap-x-3 gap-y-1">
              {SERVICE_ACTIONS.map((o) => (
                <Box key={o} on={t.service_actions.includes(o)}>{o}</Box>
              ))}
              <span className="col-span-3">
                <Box on={!!t.service_action_other}>อื่นๆ <Fill className="min-w-48">{t.service_action_other}</Fill></Box>
              </span>
            </div>
          </Row>

          <Row title="ช่องทางการให้บริการ">
            <div className="grid grid-cols-3 gap-x-3 gap-y-1">
              {CHANNELS.map((o) => (
                <Box key={o} on={t.channels.includes(o)}>{o}</Box>
              ))}
              <Box on={!!t.channel_other}>อื่นๆ <Fill className="min-w-24">{t.channel_other}</Fill></Box>
            </div>
          </Row>

          <div className="border-b border-black px-2 py-1.5">
            <div className="font-semibold underline">ปัญหาที่แจ้ง</div>
            <p className="min-h-28 whitespace-pre-wrap py-1">{t.problem_detail}</p>
          </div>
          <div className="border-b border-black px-2 py-1.5">
            <div className="font-semibold underline">คำแนะนำ/แนวทางแก้ไข</div>
            <p className="min-h-28 whitespace-pre-wrap py-1">{t.advice_detail}</p>
          </div>

          <div className="px-2 py-1.5">
            <div className="font-semibold underline">สรุปผลการให้บริการ</div>
            <div className="space-y-1.5 py-1 pl-6">
              <div>
                <Box on={t.result_type === "notified"}>
                  {RESULT_TYPES.notified} <Fill className="min-w-40">{t.result_type === "notified" ? t.result_note : ""}</Fill> วันที่{" "}
                  <Fill className="min-w-24">{resultDate("notified")}</Fill>
                </Box>
              </div>
              <div>
                <Box on={t.result_type === "done_staff"}>
                  {RESULT_TYPES.done_staff} วันที่ <Fill className="min-w-24">{resultDate("done_staff")}</Fill>
                </Box>
              </div>
              <div>
                <Box on={t.result_type === "done_dev"}>
                  {RESULT_TYPES.done_dev} วันที่ <Fill className="min-w-24">{resultDate("done_dev")}</Fill>
                </Box>
              </div>
              <div>
                <Box on={t.total_days != null}>
                  รวมระยะเวลาดำเนินการ <Fill className="min-w-12">{t.total_days ?? ""}</Fill> วัน
                </Box>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-[14rem_1fr] gap-y-2">
              <b>รายงานผลโดย</b>
              <span>
                <Fill className="min-w-56 text-center">{namesOf(t.staff_ids, people) || t.creator?.full_name}</Fill> <b>เจ้าหน้าที่ผู้ดำเนินการ</b>
              </span>
              <b>รับทราบผลการดำเนินการ (ผู้ตรวจสอบ)</b>
              <span>
                <Fill className="min-w-56 text-center">
                  {t.approver?.full_name}
                  {t.approved_at ? ` (${thaiDate(t.approved_at)})` : ""}
                </Fill>{" "}
                <b>หัวหน้ากลุ่มเทคโนโลยีสารสนเทศ</b>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
