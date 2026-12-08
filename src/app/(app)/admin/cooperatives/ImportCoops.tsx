"use client";

import { useState } from "react";
import { readSheet } from "read-excel-file/browser";
import { importCoops, type CoopRow, type ImportResult } from "./actions";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** หาคอลัมน์จากหัวตาราง ถ้าไม่มีหัวตาราง ใช้ A = ชื่อ, B = จังหวัด, C = รหัส */
function toCoopRows(table: string[][]): CoopRow[] {
  const header = (table[0] ?? []).map((h) => h.replace(/\s+/g, ""));
  const find = (...words: string[]) => header.findIndex((h) => words.some((w) => h.includes(w)));
  let nameCol = find("ชื่อสหกรณ์", "ชื่อ", "name");
  const provCol = find("จังหวัด", "province");
  const codeCol = find("รหัส", "เลขทะเบียน", "code");
  const officeCol = find("พื้นที่", "สำนักงาน", "office");
  const hasHeader = nameCol >= 0 || provCol >= 0;
  if (nameCol < 0) nameCol = 0;
  return table.slice(hasHeader ? 1 : 0).map((r) => ({
    name: r[nameCol] ?? "",
    province: provCol >= 0 ? r[provCol] ?? "" : hasHeader ? "" : r[1] ?? "",
    code: codeCol >= 0 ? r[codeCol] ?? "" : hasHeader ? "" : r[2] ?? "",
    office: officeCol >= 0 ? r[officeCol] ?? "" : hasHeader ? "" : r[3] ?? "",
  }));
}

export default function ImportCoops() {
  const [rows, setRows] = useState<CoopRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setResult(null);
    setError(null);
    if (!file) return;
    try {
      let table: string[][];
      if (/\.csv$/i.test(file.name)) {
        table = parseCsv((await file.text()).replace(/^﻿/, ""));
      } else {
        const data = await readSheet(file);
        table = data.map((r) => r.map((c) => (c == null ? "" : String(c))));
      }
      const parsed = toCoopRows(table).filter((r) => r.name.trim());
      setRows(parsed);
    } catch (err) {
      setError("อ่านไฟล์ไม่ได้: " + (err as Error).message);
    }
  }

  async function onImport() {
    if (!rows) return;
    setBusy(true);
    const total: ImportResult = { added: 0, updated: 0, skipped: 0, unknownProvince: [] };
    for (let i = 0; i < rows.length; i += 2000) {
      const r = await importCoops(rows.slice(i, i + 2000));
      total.added += r.added;
      total.updated += r.updated;
      total.skipped += r.skipped;
      total.unknownProvince.push(...r.unknownProvince);
      if (r.error) {
        total.error = r.error;
        break;
      }
    }
    total.unknownProvince = [...new Set(total.unknownProvince)];
    setResult(total);
    setRows(null);
    setBusy(false);
  }

  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">นำเข้ารายชื่อสหกรณ์จาก Excel หรือ CSV</h2>
      <p className="text-sm text-slate-600">
        แถวแรกเป็นหัวตาราง มีคอลัมน์ &quot;ชื่อสหกรณ์&quot; และ &quot;จังหวัด&quot; (มีคอลัมน์ &quot;รหัส&quot; และ &quot;พื้นที่สำนักงาน&quot; ด้วยก็ได้)
        ถ้าไม่มีหัวตาราง ระบบจะอ่านคอลัมน์ A เป็นชื่อ B จังหวัด C รหัส D พื้นที่สำนักงาน
        สหกรณ์ที่มีอยู่แล้วจะไม่ถูกเพิ่มซ้ำ แต่จะอัปเดตพื้นที่สำนักงานให้ถ้าไฟล์ระบุมา
      </p>
      <input type="file" accept=".xlsx,.csv" onChange={onFile} className="text-sm file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-yellow-400 file:px-4 file:py-2 file:font-medium file:text-slate-900 hover:file:bg-yellow-500" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      {rows && (
        <div className="space-y-2">
          <p className="text-sm">พบ {rows.length.toLocaleString()} รายการ ตัวอย่าง 5 แถวแรก:</p>
          <table className="w-full text-sm">
            <thead className="bg-slate-100 text-left">
              <tr><th className="px-2 py-1">ชื่อสหกรณ์</th><th className="px-2 py-1">จังหวัด</th><th className="px-2 py-1">รหัส</th><th className="px-2 py-1">พื้นที่สำนักงาน</th></tr>
            </thead>
            <tbody>
              {rows.slice(0, 5).map((r, i) => (
                <tr key={i} className="border-t"><td className="px-2 py-1">{r.name}</td><td className="px-2 py-1">{r.province}</td><td className="px-2 py-1">{r.code}</td><td className="px-2 py-1">{r.office}</td></tr>
              ))}
            </tbody>
          </table>
          <button className="btn-primary" onClick={onImport} disabled={busy}>
            {busy ? "กำลังนำเข้า..." : `นำเข้า ${rows.length.toLocaleString()} รายการ`}
          </button>
        </div>
      )}
      {result && (
        <div className={`rounded-md px-3 py-2 text-sm ${result.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>
          เพิ่มใหม่ {result.added.toLocaleString()} รายการ, อัปเดตพื้นที่ {result.updated.toLocaleString()} รายการ, ข้ามเพราะมีอยู่แล้ว {result.skipped.toLocaleString()} รายการ
          {result.unknownProvince.length > 0 && (
            <div className="mt-1 text-amber-800">ไม่รู้จักชื่อจังหวัด (บันทึกโดยไม่มีจังหวัด): {result.unknownProvince.join(", ")}</div>
          )}
          {result.error && <div className="mt-1">เกิดข้อผิดพลาด: {result.error}</div>}
        </div>
      )}
    </div>
  );
}
