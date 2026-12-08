"use client";

import { useActionState, useMemo, useState } from "react";
import {
  CHANNELS,
  PROBLEM_CAUSES,
  PROGRAMS,
  RESULT_TYPES,
  SERVICE_ACTIONS,
  SERVICE_TYPES,
  type Ticket,
} from "@/lib/constants";
import { saveTicket } from "@/app/(app)/tickets/actions";
import type { Person } from "@/lib/people";

export type CoopOption = { id: number; name: string; province: string | null; office?: string | null };

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="card">
      <legend className="px-1 text-base font-semibold text-blue-900">{title}</legend>
      <div className="mt-2 space-y-4">{children}</div>
    </fieldset>
  );
}

function CheckGroup({
  name,
  options,
  selected,
  otherName,
  otherValue,
  label,
}: {
  name: string;
  options: readonly string[];
  selected: string[];
  otherName?: string;
  otherValue?: string | null;
  label: string;
}) {
  return (
    <div>
      <span className="label">{label} *</span>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={o} defaultChecked={selected.includes(o)} className="h-4 w-4" />
            {o}
          </label>
        ))}
      </div>
      {otherName && (
        <div className="mt-2 flex items-center gap-2">
          <span className="shrink-0 text-sm">อื่นๆ</span>
          <input className="input" name={otherName} defaultValue={otherValue ?? ""} placeholder="ระบุ (ถ้ามี)" />
        </div>
      )}
    </div>
  );
}

export default function TicketForm({
  ticket,
  coops,
  people,
  currentUserId,
}: {
  ticket?: Ticket;
  coops: CoopOption[];
  people: Person[];
  currentUserId: string;
}) {
  const initialStaff = ticket?.staff_ids?.length ? ticket.staff_ids : [currentUserId];
  const [state, action, pending] = useActionState(saveTicket, null);

  const labelOf = (c: CoopOption) => (c.province ? `${c.name} (${c.province})` : c.name);
  const initialCoop = coops.find((c) => c.id === ticket?.cooperative_id);
  const [coopText, setCoopText] = useState(initialCoop ? labelOf(initialCoop) : "");
  const coopByLabel = useMemo(() => new Map(coops.map((c) => [labelOf(c), c])), [coops]);
  const selectedCoop = coopByLabel.get(coopText);

  const [resultType, setResultType] = useState<string>(ticket?.result_type ?? "");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={action} className="space-y-5">
      {ticket && <input type="hidden" name="id" value={ticket.id} />}

      <Section title="1. ข้อมูลงานและสหกรณ์">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label">รหัสงานในระบบ</label>
            <input className="input bg-slate-100" value={ticket?.job_code ?? "ออกให้อัตโนมัติเมื่อบันทึก"} disabled />
          </div>
          <div>
            <label className="label" htmlFor="service_date">วันที่รับบริการ *</label>
            <input className="input" type="date" id="service_date" name="service_date" required defaultValue={ticket?.service_date ?? today} />
          </div>
          <div>
            <label className="label" htmlFor="ticket_number">Ticket Number</label>
            <input className="input" id="ticket_number" name="ticket_number" defaultValue={ticket?.ticket_number ?? ""} placeholder={ticket ? "" : "เว้นว่างเพื่อออกเลขอัตโนมัติ"} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="coop">สหกรณ์ * (พิมพ์ชื่อแล้วเลือกจากรายการ)</label>
            <input
              className="input"
              id="coop"
              list="coop-list"
              value={coopText}
              onChange={(e) => setCoopText(e.target.value)}
              placeholder="เช่น สหกรณ์ออมทรัพย์..."
              autoComplete="off"
            />
            <datalist id="coop-list">
              {coops.map((c) => (
                <option key={c.id} value={labelOf(c)} />
              ))}
            </datalist>
            <input type="hidden" name="cooperative_id" value={selectedCoop?.id ?? ""} />
            {coopText && !selectedCoop && (
              <p className="mt-1 text-xs text-amber-700">ยังไม่ได้เลือกสหกรณ์จากรายการ ถ้าไม่พบให้ผู้ดูแลระบบเพิ่มในทะเบียนสหกรณ์</p>
            )}
          </div>
          <div>
            <label className="label">จังหวัด</label>
            <input className="input bg-slate-100" value={selectedCoop?.province ?? ""} disabled />
            {selectedCoop?.office && <p className="mt-1 text-xs text-slate-500">พื้นที่: {selectedCoop.office}</p>}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <label className="label" htmlFor="reporter_name">ผู้แจ้งปัญหา *</label>
            <input className="input" id="reporter_name" name="reporter_name" required defaultValue={ticket?.reporter_name ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="reporter_position">ตำแหน่ง</label>
            <input className="input" id="reporter_position" name="reporter_position" defaultValue={ticket?.reporter_position ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="reporter_phone">โทร</label>
            <input className="input" id="reporter_phone" name="reporter_phone" type="tel" defaultValue={ticket?.reporter_phone ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="reporter_email">E-mail</label>
            <input className="input" id="reporter_email" name="reporter_email" type="email" defaultValue={ticket?.reporter_email ?? ""} />
          </div>
        </div>
      </Section>

      <Section title="2. ประเภทการบริการและวิเคราะห์ปัญหา">
        <CheckGroup label="ประเภทการบริการ" name="service_types" options={SERVICE_TYPES} selected={ticket?.service_types ?? []} />
        <CheckGroup
          label="วิเคราะห์ปัญหา"
          name="problem_causes"
          options={PROBLEM_CAUSES}
          selected={ticket?.problem_causes ?? []}
          otherName="problem_cause_other"
          otherValue={ticket?.problem_cause_other}
        />
      </Section>

      <Section title="3. โปรแกรม การให้บริการ และช่องทาง">
        <div>
          <span className="label">โปรแกรมและเวอร์ชัน *</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {PROGRAMS.map((p, i) => {
              const existing = ticket?.programs.find((x) => x.program === p);
              return (
                <div key={p} className="flex items-center gap-2 text-sm">
                  <label className="flex flex-1 items-center gap-2">
                    <input type="checkbox" name={`program_${i}`} defaultChecked={!!existing} className="h-4 w-4" />
                    {p}
                  </label>
                  <span className="text-slate-500">V.</span>
                  <input className="input w-28" name={`version_${i}`} defaultValue={existing?.version ?? ""} />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="shrink-0 text-sm">อื่นๆ</span>
            <input className="input" name="program_other" defaultValue={ticket?.program_other ?? ""} placeholder="ระบุโปรแกรมและเวอร์ชัน (ถ้ามี)" />
          </div>
        </div>
        <CheckGroup
          label="การให้บริการ"
          name="service_actions"
          options={SERVICE_ACTIONS}
          selected={ticket?.service_actions ?? []}
          otherName="service_action_other"
          otherValue={ticket?.service_action_other}
        />
        <CheckGroup
          label="ช่องทางการให้บริการ"
          name="channels"
          options={CHANNELS}
          selected={ticket?.channels ?? []}
          otherName="channel_other"
          otherValue={ticket?.channel_other}
        />
        <div className="sm:w-1/3">
          <label className="label" htmlFor="backup_date">สำรองข้อมูลวันที่</label>
          <input className="input" type="date" id="backup_date" name="backup_date" defaultValue={ticket?.backup_date ?? ""} />
        </div>
      </Section>

      <Section title="4. ปัญหาและคำแนะนำ">
        <div>
          <label className="label" htmlFor="problem_detail">ปัญหาที่แจ้ง *</label>
          <textarea className="input min-h-32" id="problem_detail" name="problem_detail" required defaultValue={ticket?.problem_detail ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="advice_detail">คำแนะนำ/แนวทางแก้ไข</label>
          <textarea className="input min-h-32" id="advice_detail" name="advice_detail" defaultValue={ticket?.advice_detail ?? ""} />
        </div>
      </Section>

      <Section title="5. สรุปผลการให้บริการ (กรอกเมื่อดำเนินการเสร็จ)">
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="result_type" value="" checked={resultType === ""} onChange={() => setResultType("")} />
            ยังไม่สรุปผล
          </label>
          {Object.entries(RESULT_TYPES).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2">
              <input type="radio" name="result_type" value={key} checked={resultType === key} onChange={() => setResultType(key)} />
              {label}
            </label>
          ))}
        </div>
        {resultType && (
          <div className="grid gap-4 sm:grid-cols-3">
            {resultType === "notified" && (
              <div className="sm:col-span-2">
                <label className="label" htmlFor="result_note">รายละเอียดที่ประสาน</label>
                <input className="input" id="result_note" name="result_note" defaultValue={ticket?.result_note ?? ""} />
              </div>
            )}
            <div>
              <label className="label" htmlFor="result_date">วันที่ *</label>
              <input className="input" type="date" id="result_date" name="result_date" defaultValue={ticket?.result_date ?? ""} />
            </div>
          </div>
        )}
        <p className="text-xs text-slate-500">ระบบคำนวณ &quot;รวมระยะเวลาดำเนินการ&quot; จากวันที่รับบริการถึงวันที่สรุปผลให้อัตโนมัติ</p>
      </Section>

      <Section title="6. เจ้าหน้าที่ผู้ดำเนินการ (รายงานผลโดย)">
        <div>
          <span className="label">เลือกได้หลายคน *</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {people
              .filter((p) => p.active || initialStaff.includes(p.id))
              .map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name="staff_ids"
                    value={p.id}
                    defaultChecked={initialStaff.includes(p.id)}
                    className="h-4 w-4"
                  />
                  {p.full_name}
                  {p.id === currentUserId && <span className="text-xs text-slate-400">(ฉัน)</span>}
                </label>
              ))}
          </div>
        </div>
      </Section>

      {state?.error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-3">
        <button className="btn-primary" disabled={pending}>{pending ? "กำลังบันทึก..." : "บันทึกใบงาน"}</button>
        <a href={ticket ? `/tickets/${ticket.id}` : "/tickets"} className="btn-secondary">ยกเลิก</a>
      </div>
    </form>
  );
}
