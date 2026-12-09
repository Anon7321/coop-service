"use client";

import { useActionState } from "react";
import { saveCadsoft } from "@/app/(app)/visits/actions";
import { VISIT_SYSTEMS, type CadsoftRow } from "@/lib/visits";

export default function CadsoftForm({ rows }: { rows: CadsoftRow[] }) {
  const [state, action, pending] = useActionState(saveCadsoft, null);
  const bySystem = new Map(rows.map((r) => [r.system, r]));
  return (
    <form action={action} className="card space-y-4">
      <table className="w-full text-sm">
        <thead className="bg-slate-100 text-left text-slate-600">
          <tr>
            <th className="px-2 py-1">ระบบ</th>
            <th className="px-2 py-1">Version</th>
            <th className="px-2 py-1">สถานะ</th>
          </tr>
        </thead>
        <tbody>
          {VISIT_SYSTEMS.map((s, i) => (
            <tr key={s} className="border-t border-slate-100">
              <td className="px-2 py-1 font-medium">{s}</td>
              <td className="px-1 py-1">
                <input className="input py-1" name={`version_${i}`} defaultValue={bySystem.get(s)?.version ?? ""} placeholder="เช่น 2.5.1" />
              </td>
              <td className="px-1 py-1">
                <input className="input py-1" name={`status_${i}`} defaultValue={bySystem.get(s)?.status ?? ""} placeholder="เช่น เผยแพร่แล้ว" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {state && (
        <p className={`rounded-md px-3 py-2 text-sm ${state.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>
          {state.error ?? state.ok}
        </p>
      )}
      <button className="btn-primary" disabled={pending}>{pending ? "กำลังบันทึก..." : "บันทึก"}</button>
    </form>
  );
}
