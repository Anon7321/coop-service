"use client";

import { useActionState, useMemo, useState } from "react";
import { createVisitsBulk } from "../actions";
import type { CoopOption } from "@/components/TicketForm";
import type { Person } from "@/lib/people";

export default function BulkVisitForm({
  coops,
  people,
  currentUserId,
}: {
  coops: CoopOption[];
  people: Person[];
  currentUserId: string;
}) {
  const [state, action, pending] = useActionState(createVisitsBulk, null);
  const labelOf = (c: CoopOption) => (c.province ? `${c.name} (${c.province})` : c.name);
  const byLabel = useMemo(() => new Map(coops.map((c) => [labelOf(c), c])), [coops]);
  const offices = useMemo(
    () => [...new Set(coops.map((c) => c.office).filter((o): o is string => !!o))].sort((a, b) => a.localeCompare(b, "th")),
    [coops],
  );
  const [picked, setPicked] = useState<CoopOption[]>([]);
  const [text, setText] = useState("");
  const [office, setOffice] = useState("");
  const pickedIds = new Set(picked.map((c) => c.id));
  const add = (list: CoopOption[]) => setPicked((prev) => [...prev, ...list.filter((c) => !prev.some((p) => p.id === c.id))]);

  const onText = (v: string) => {
    const c = byLabel.get(v);
    if (c) {
      add([c]);
      setText("");
    } else setText(v);
  };

  return (
    <form action={action} className="space-y-5">
      <fieldset className="card space-y-3">
        <legend className="px-1 text-base font-semibold text-blue-900">1. เลือกสหกรณ์</legend>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="coop">พิมพ์ชื่อแล้วเลือกจากรายการ (เพิ่มได้เรื่อยๆ)</label>
            <input className="input" id="coop" list="coop-list" value={text} onChange={(e) => onText(e.target.value)} autoComplete="off" />
            <datalist id="coop-list">
              {coops.filter((c) => !pickedIds.has(c.id)).map((c) => (
                <option key={c.id} value={labelOf(c)} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="office">หรือเพิ่มทั้งพื้นที่</label>
            <div className="flex gap-2">
              <select className="input" id="office" value={office} onChange={(e) => setOffice(e.target.value)}>
                <option value="">เลือกพื้นที่</option>
                {offices.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
              <button
                type="button"
                className="btn-secondary shrink-0"
                disabled={!office}
                onClick={() => add(coops.filter((c) => c.office === office))}
              >
                เพิ่ม
              </button>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span>เลือกแล้ว {picked.length} สหกรณ์</span>
          {picked.length > 0 && (
            <button type="button" className="text-red-600 hover:underline" onClick={() => setPicked([])}>ล้างทั้งหมด</button>
          )}
        </div>
        {picked.length > 0 && (
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto rounded border border-slate-200">
            {picked.map((c, i) => (
              <li key={c.id} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                <span className="w-6 text-right text-slate-400">{i + 1}.</span>
                <span className="flex-1">{c.name}</span>
                <span className="text-slate-500">{c.province}</span>
                <input type="hidden" name="coop_ids" value={c.id} />
                <button type="button" className="px-2 text-red-600" onClick={() => setPicked((p) => p.filter((x) => x.id !== c.id))} title="เอาออก">✕</button>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <fieldset className="card space-y-3">
        <legend className="px-1 text-base font-semibold text-blue-900">2. วันที่และผู้ให้บริการ</legend>
        <div className="max-w-xs">
          <label className="label" htmlFor="visit_date">วันที่เข้าตรวจเยี่ยม/ติดตาม *</label>
          <input className="input" type="date" id="visit_date" name="visit_date" required defaultValue={new Date().toISOString().slice(0, 10)} />
        </div>
        <div>
          <span className="label">ผู้ให้บริการ * (เลือกได้หลายคน)</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {people.filter((p) => p.active).map((p) => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="staff_ids" value={p.id} defaultChecked={p.id === currentUserId} className="h-4 w-4" />
                {p.full_name}
                {p.position && <span className="text-xs text-slate-500">({p.position})</span>}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {state?.error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary" disabled={pending || picked.length === 0}>
        {pending ? "กำลังสร้าง..." : `สร้างแบบตรวจเยี่ยม ${picked.length} สหกรณ์`}
      </button>
    </form>
  );
}
