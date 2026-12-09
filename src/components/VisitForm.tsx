"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { loadCoopPrograms, saveVisit } from "@/app/(app)/visits/actions";
import type { CoopOption } from "@/components/TicketForm";
import type { Person } from "@/lib/people";
import {
  COOP_STATUSES,
  DOC_SYSTEMS,
  SMART_ROWS,
  VISIT_DOCS,
  VISIT_SYSTEMS,
  autoStatus,
  type CadsoftRow,
  type Issue,
  type Visit,
  type VisitProgram,
} from "@/lib/visits";

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <fieldset className="card">
      <legend className="px-1 text-base font-semibold text-blue-900">{title}</legend>
      {aside}
      <div className="mt-2 space-y-4">{children}</div>
    </fieldset>
  );
}

function blankPrograms(cadsoft: CadsoftRow[]): VisitProgram[] {
  const cad = new Map(cadsoft.map((c) => [c.system, c]));
  return VISIT_SYSTEMS.map((system) => ({
    system,
    cad_version: cad.get(system)?.version ?? "",
    cad_status: cad.get(system)?.status ?? "",
    coop_version: "",
    coop_status: "",
  }));
}

export default function VisitForm({
  visit,
  coops,
  cadsoft,
  people,
  currentUserId,
}: {
  visit?: Visit;
  coops: CoopOption[];
  cadsoft: CadsoftRow[];
  people: Person[];
  currentUserId: string;
}) {
  const initialStaff = visit?.staff_ids?.length ? visit.staff_ids : visit ? [visit.created_by] : [currentUserId];
  const [state, action, pending] = useActionState(saveVisit, null);
  const today = new Date().toISOString().slice(0, 10);

  const labelOf = (c: CoopOption) => (c.province ? `${c.name} (${c.province})` : c.name);
  const initialCoop = coops.find((c) => c.id === visit?.cooperative_id);
  const [coopText, setCoopText] = useState(initialCoop ? labelOf(initialCoop) : "");
  const coopByLabel = useMemo(() => new Map(coops.map((c) => [labelOf(c), c])), [coops]);
  const selectedCoop = coopByLabel.get(coopText);

  const [programs, setPrograms] = useState<VisitProgram[]>(() => {
    const base = blankPrograms(cadsoft);
    if (!visit) return base;
    const saved = new Map(visit.programs.map((p) => [p.system, p]));
    return base.map((b) => saved.get(b.system) ?? b);
  });
  const [fillNote, setFillNote] = useState<string | null>(null);
  const [loading, startLoading] = useTransition();
  const lastLoaded = useRef<number | null>(visit?.cooperative_id ?? null);

  // เลือกสหกรณ์แล้ว ดึงโปรแกรม/version/สถานะ ที่สหกรณ์ใช้งานมาให้อัตโนมัติ
  useEffect(() => {
    const coopId = selectedCoop?.id;
    if (!coopId || coopId === lastLoaded.current) return;
    lastLoaded.current = coopId;
    startLoading(async () => {
      const fill = await loadCoopPrograms(coopId);
      const found = new Map(fill.rows.map((r) => [r.system, r]));
      const base = new Map(blankPrograms(cadsoft).map((b) => [b.system, b]));
      // ช่อง cadsoft มาจากทะเบียนสหกรณ์ (ถ้าไม่มีใช้ค่าที่ผู้ดูแลตั้งไว้) ช่องสหกรณ์ที่ใช้งานเว้นว่างให้กรอกตอนตรวจเยี่ยม
      setPrograms((prev) =>
        prev.map((p) => {
          const f = found.get(p.system);
          const b = base.get(p.system);
          return {
            ...p,
            cad_version: f?.cad_version ?? (fill.rows.length ? "" : b?.cad_version ?? ""),
            cad_status: f?.cad_status ?? (fill.rows.length ? "" : b?.cad_status ?? ""),
            coop_version: "",
            coop_status: "",
          };
        }),
      );
      setFillNote(
        fill.source
          ? "ช่อง cadsoft ดึงจากทะเบียนสหกรณ์แล้ว กรอก version ที่สหกรณ์ใช้งานจริง สถานะจะคำนวณให้อัตโนมัติ"
          : "ไม่พบข้อมูลโปรแกรมของสหกรณ์นี้ในทะเบียนสหกรณ์ ช่อง cadsoft ใช้ค่าที่ผู้ดูแลระบบตั้งไว้",
      );
    });
  }, [selectedCoop?.id, cadsoft]);

  const setProgram = (i: number, patch: Partial<VisitProgram>) =>
    setPrograms((prev) =>
      prev.map((p, j) => {
        if (j !== i) return p;
        const next = { ...p, ...patch };
        if ("coop_version" in patch || "cad_version" in patch) next.coop_status = autoStatus(next.coop_version, next.cad_version);
        return next;
      }),
    );

  const [issues, setIssues] = useState<Issue[]>(() =>
    visit?.issues?.length ? visit.issues : [{ problem: "", advice: "" }, { problem: "", advice: "" }, { problem: "", advice: "" }],
  );
  const setIssue = (i: number, patch: Partial<Issue>) => setIssues((prev) => prev.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <form action={action} className="space-y-5">
      {visit && <input type="hidden" name="id" value={visit.id} />}
      <input type="hidden" name="programs_json" value={JSON.stringify(programs)} />
      <input type="hidden" name="issues_json" value={JSON.stringify(issues)} />

      <Section title="1. สหกรณ์และวันที่เข้าตรวจเยี่ยม">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="coop">สหกรณ์ * (พิมพ์ชื่อแล้วเลือกจากรายการ)</label>
            <input
              className="input"
              id="coop"
              list="coop-list"
              value={coopText}
              onChange={(e) => setCoopText(e.target.value)}
              placeholder="เช่น สหกรณ์การเกษตร..."
              autoComplete="off"
            />
            <datalist id="coop-list">
              {coops.map((c) => (
                <option key={c.id} value={labelOf(c)} />
              ))}
            </datalist>
            <input type="hidden" name="cooperative_id" value={selectedCoop?.id ?? ""} />
            {coopText && !selectedCoop && (
              <p className="mt-1 text-xs text-amber-700">ยังไม่ได้เลือกสหกรณ์จากรายการ</p>
            )}
          </div>
          <div>
            <label className="label">จังหวัด</label>
            <input className="input bg-slate-100" value={selectedCoop?.province ?? ""} disabled />
          </div>
          <div>
            <label className="label" htmlFor="visit_date">วันที่เข้าตรวจเยี่ยม/ติดตาม *</label>
            <input className="input" type="date" id="visit_date" name="visit_date" required defaultValue={visit?.visit_date ?? today} />
          </div>
        </div>
      </Section>

      <Section
        title="2. โปรแกรมระบบบัญชีที่ใช้"
        aside={
          <p className="text-xs text-slate-500">
            {loading ? "กำลังดึงข้อมูลโปรแกรมของสหกรณ์..." : (fillNote ?? "เลือกสหกรณ์แล้วระบบจะดึงโปรแกรม version และสถานะ ของ cadsoft จากทะเบียนสหกรณ์มาให้")}
          </p>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="bg-slate-100 text-slate-600">
                <th rowSpan={2} className="px-2 py-1 text-left">ระบบ</th>
                <th colSpan={2} className="border-l border-slate-200 px-2 py-1">cadsoft</th>
                <th colSpan={2} className="border-l border-slate-200 px-2 py-1">สหกรณ์ที่ใช้งาน</th>
              </tr>
              <tr className="bg-slate-50 text-slate-600">
                <th className="border-l border-slate-200 px-2 py-1">Version</th>
                <th className="px-2 py-1">สถานะ</th>
                <th className="border-l border-slate-200 px-2 py-1">Version</th>
                <th className="px-2 py-1">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {programs.map((p, i) => (
                <tr key={p.system} className="border-t border-slate-100">
                  <td className="px-2 py-1 font-medium">{p.system}</td>
                  <td className="border-l border-slate-100 px-1 py-1">
                    <input className="input py-1" value={p.cad_version} onChange={(e) => setProgram(i, { cad_version: e.target.value })} />
                  </td>
                  <td className="px-1 py-1">
                    <input className="input py-1" value={p.cad_status} onChange={(e) => setProgram(i, { cad_status: e.target.value })} />
                  </td>
                  <td className="border-l border-slate-100 px-1 py-1">
                    <input
                      className="input py-1"
                      value={p.coop_version}
                      onChange={(e) => setProgram(i, { coop_version: e.target.value })}
                      placeholder="ไม่ใช้งาน เว้นว่าง"
                    />
                  </td>
                  <td className="px-1 py-1">
                    <select
                      className={`input py-1 ${
                        p.coop_status === "เป็นปัจจุบัน"
                          ? "text-green-700"
                          : p.coop_status === "ต้องปรับปรุงเวอร์ชัน"
                            ? "text-orange-600"
                            : "text-slate-500"
                      }`}
                      value={p.coop_status}
                      onChange={(e) => setPrograms((prev) => prev.map((x, j) => (j === i ? { ...x, coop_status: e.target.value } : x)))}
                    >
                      <option value="">-</option>
                      {COOP_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">
          ช่อง cadsoft ดึงจากทะเบียนสหกรณ์ สถานะของสหกรณ์คำนวณอัตโนมัติเมื่อกรอก version โดยเทียบกับช่อง cadsoft (เปลี่ยนเองได้)
        </p>
      </Section>

      <Section title="3. มาตรฐานและระบบ Smart">
        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="min_standard" defaultChecked={visit?.min_standard} className="h-4 w-4" />
            มาตรฐานขั้นต่ำในการใช้ระบบสารสนเทศ
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="linked_gl" defaultChecked={visit?.linked_gl} className="h-4 w-4" />
            มีการเชื่อมระบบงานย่อยกับบัญชีแยกประเภท
          </label>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-100 text-slate-600">
                <th className="px-2 py-1 text-left">Smart</th>
                <th className="px-2 py-1">วันที่ทำการ</th>
                <th className="px-2 py-1">วันที่ส่งข้อมูล</th>
              </tr>
            </thead>
            <tbody>
              {SMART_ROWS.map(({ key, label }) => (
                <tr key={key}>
                  <td className="px-2 py-1">{label}</td>
                  <td className="px-1 py-1">
                    <input className="input py-1" type="date" name={`smart_${key}_work`} defaultValue={visit?.smart?.[key]?.work_date ?? ""} />
                  </td>
                  <td className="px-1 py-1">
                    <input className="input py-1" type="date" name={`smart_${key}_send`} defaultValue={visit?.smart?.[key]?.send_date ?? ""} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="smart_caretaker">ผู้ดูแล</label>
              <input className="input" id="smart_caretaker" name="smart_caretaker" defaultValue={visit?.smart_caretaker ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="smart_caretaker_position">ตำแหน่ง</label>
              <input className="input" id="smart_caretaker_position" name="smart_caretaker_position" defaultValue={visit?.smart_caretaker_position ?? ""} />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="sends_per_month">จำนวนครั้งที่ส่งก้อนข้อมูลต่อเดือน</label>
              <input className="input" id="sends_per_month" name="sends_per_month" defaultValue={visit?.sends_per_month ?? ""} />
            </div>
          </div>
        </div>
      </Section>

      <Section title="4. การนำระบบสารสนเทศไปใช้งาน (เลือกเฉพาะที่ใช้งาน)">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="bg-slate-100 text-slate-600">
                <th className="px-2 py-1 text-left">การใช้เอกสารจากระบบ</th>
                {DOC_SYSTEMS.map((s) => (
                  <th key={s} className="px-2 py-1 text-center">{s}</th>
                ))}
                <th className="px-2 py-1 text-left">หมายเหตุ</th>
              </tr>
            </thead>
            <tbody>
              {VISIT_DOCS.map((doc, i) => (
                <tr key={doc} className="border-t border-slate-100">
                  <td className="px-2 py-1">{doc}</td>
                  {DOC_SYSTEMS.map((s) => (
                    <td key={s} className="px-2 py-1 text-center">
                      <input
                        type="checkbox"
                        name={`doc_${i}`}
                        value={s}
                        defaultChecked={visit?.doc_usage?.[doc]?.systems?.includes(s)}
                        className="h-4 w-4"
                        aria-label={`${doc} ${s}`}
                      />
                    </td>
                  ))}
                  <td className="px-1 py-1">
                    <input className="input py-1" name={`docnote_${i}`} defaultValue={visit?.doc_usage?.[doc]?.note ?? ""} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="5. ประเด็นปัญหา/คำแนะนำแนวทางแก้ไข">
        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_1fr_auto] gap-2 text-sm font-medium text-slate-600 sm:grid">
            <span>ประเด็นปัญหาของสหกรณ์</span>
            <span>คำแนะนำแนวทางแก้ไข</span>
            <span className="w-8" />
          </div>
          {issues.map((it, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <textarea className="input" rows={2} value={it.problem} onChange={(e) => setIssue(i, { problem: e.target.value })} placeholder="ประเด็นปัญหา" />
              <textarea className="input" rows={2} value={it.advice} onChange={(e) => setIssue(i, { advice: e.target.value })} placeholder="คำแนะนำ" />
              <button
                type="button"
                className="h-9 w-8 self-start rounded text-red-600 hover:bg-red-50"
                onClick={() => setIssues((prev) => prev.filter((_, j) => j !== i))}
                title="ลบแถวนี้"
              >
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn-secondary" onClick={() => setIssues((prev) => [...prev, { problem: "", advice: "" }])}>
            + เพิ่มแถว
          </button>
        </div>
        <div>
          <label className="label" htmlFor="observation">ข้อสังเกต</label>
          <textarea className="input" id="observation" name="observation" rows={4} defaultValue={visit?.observation ?? ""} />
        </div>
      </Section>

      <Section title="6. ผู้รับบริการ / ผู้ให้บริการ">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <div>
              <label className="label" htmlFor="receiver_name">ผู้รับบริการ</label>
              <input className="input" id="receiver_name" name="receiver_name" defaultValue={visit?.receiver_name ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="receiver_position">ตำแหน่ง</label>
              <input className="input" id="receiver_position" name="receiver_position" defaultValue={visit?.receiver_position ?? ""} />
            </div>
          </div>
          <div>
            <span className="label">ผู้ให้บริการ * (เลือกได้หลายคน)</span>
            <div className="space-y-2">
              {people
                .filter((p) => p.active || initialStaff.includes(p.id))
                .map((p) => (
                  <label key={p.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="staff_ids" value={p.id} defaultChecked={initialStaff.includes(p.id)} className="h-4 w-4" />
                    {p.full_name}
                    {p.position && <span className="text-xs text-slate-500">({p.position})</span>}
                    {p.id === currentUserId && <span className="text-xs text-slate-400">ฉัน</span>}
                  </label>
                ))}
            </div>
            <p className="mt-2 text-xs text-slate-500">ตำแหน่งดึงจากข้อมูลผู้ใช้ แก้ได้ที่หน้า &quot;ข้อมูลของฉัน&quot;</p>
          </div>
        </div>
      </Section>

      {state?.error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn-primary" disabled={pending}>{pending ? "กำลังบันทึก..." : "บันทึก"}</button>
      </div>
    </form>
  );
}
