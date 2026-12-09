import { COOP_FIELDS, normHeader, type CoopDetails } from "@/lib/coopFields";

export type CoopRow = { name: string; province: string; code: string; office: string; details?: CoopDetails };

export type Cell = string | number | boolean | Date | null | undefined;

const cellText = (c: Cell) => {
  if (c == null) return "";
  if (c instanceof Date) return `${c.getUTCDate()}/${c.getUTCMonth() + 1}/${c.getUTCFullYear()}`;
  return String(c).trim();
};

/** หาคอลัมน์จากหัวตาราง ถ้าไม่มีหัวตาราง ใช้ A = ชื่อ, B = จังหวัด, C = รหัส, D = พื้นที่สำนักงาน
 *  รองรับไฟล์ทะเบียนสหกรณ์ของ สตท. (คอลัมน์ สตส. ใช้เป็นพื้นที่สำนักงานและจังหวัด และเก็บคอลัมน์อื่นทั้งหมดไว้ด้วย) */
export function toCoopRows(table: Cell[][]): CoopRow[] {
  const header = (table[0] ?? []).map((h) => normHeader(cellText(h)));
  const find = (...words: string[]) => header.findIndex((h) => words.some((w) => h.includes(normHeader(w))));
  const exact = (label: string) => header.indexOf(normHeader(label));
  let nameCol = find("ชื่อสหกรณ์", "ชื่อ", "name");
  const provCol = find("จังหวัด", "province");
  const codeCol = find("รหัส", "เลขทะเบียน", "code");
  const officeCol = find("พื้นที่", "สำนักงาน", "office");
  const sts = exact("สตส.");
  const detailCols = COOP_FIELDS.map((f) => ({ key: f.key, col: exact(f.label), number: "number" in f }))
    .filter((d) => d.col >= 0);
  const hasHeader = nameCol >= 0 || provCol >= 0;
  if (nameCol < 0) nameCol = 0;
  return table.slice(hasHeader ? 1 : 0).map((r) => {
    const t = (i: number) => (i >= 0 ? cellText(r[i]) : "");
    const stsText = t(sts);
    const details: CoopDetails = {};
    for (const d of detailCols) {
      const v = r[d.col];
      if (v == null || v === "") continue;
      details[d.key] = d.number && typeof v === "number" ? v : cellText(v);
    }
    return {
      name: t(nameCol),
      province: provCol >= 0 ? t(provCol) : stsText ? stsText.replace(/\s*พื้นที่.*$/, "") : hasHeader ? "" : t(1),
      code: codeCol >= 0 ? t(codeCol) : hasHeader ? "" : t(2),
      office: officeCol >= 0 ? t(officeCol) : stsText || (hasHeader ? "" : t(3)),
      ...(detailCols.length ? { details } : {}),
    };
  });
}

