import writeXlsxFile, { type Row } from "write-excel-file/node";
import { ORG_LINES } from "@/components/Brand";
import { requireProfile } from "@/lib/auth";
import { fetchPeople } from "@/lib/people";
import { thaiDate } from "@/lib/constants";
import { describeVisitFilters, fetchVisitRows, summarizeVisits, visitColumns } from "@/lib/visitReport";
import { COOP_STATUSES } from "@/lib/visits";

export const dynamic = "force-dynamic";

/** ส่งออกบันทึกการตรวจเยี่ยมตามตัวกรองเป็น Excel (แผ่น "สรุป" และ "การตรวจเยี่ยม") */
export async function GET(request: Request) {
  const { supabase } = await requireProfile();
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const [rows, people] = await Promise.all([fetchVisitRows(supabase, sp), fetchPeople(supabase)]);
  const cols = visitColumns();
  const s = summarizeVisits(rows);

  const head = { fontWeight: "bold" as const, backgroundColor: "#DCE6F5", wrap: true };
  const detail: Row[] = [
    cols.map((c) => ({ value: c.header, ...head })),
    ...rows.map((r) => cols.map((c) => ({ value: c.get(r), wrap: true, alignVertical: "top" as const }))),
  ];
  const block = (title: string, list: [string, number][]): Row[] => [
    [],
    [{ value: title, ...head }, { value: "จำนวน", ...head }],
    ...list.map(([k, n]) => [k, n] as Row),
  ];
  const summary: Row[] = [
    [{ value: "รายงานสรุปผลการตรวจเยี่ยมสหกรณ์ที่ใช้โปรแกรมระบบบัญชีสหกรณ์", fontWeight: "bold" as const, fontSize: 14 }],
    [`${ORG_LINES.service} ${ORG_LINES.office}`],
    [`เงื่อนไข: ${describeVisitFilters(sp, people)}`],
    [`ข้อมูล ณ วันที่ ${thaiDate(new Date().toISOString(), "long")}`],
    [],
    [{ value: "จำนวนครั้งที่ตรวจเยี่ยม", fontWeight: "bold" as const }, s.total],
    [{ value: "จำนวนสหกรณ์", fontWeight: "bold" as const }, s.coops],
    [{ value: "ผ่านมาตรฐานขั้นต่ำ", fontWeight: "bold" as const }, s.minStandard],
    [{ value: "เชื่อมระบบงานย่อยกับบัญชีแยกประเภท", fontWeight: "bold" as const }, s.linkedGl],
    [{ value: "มีประเด็นปัญหา", fontWeight: "bold" as const }, s.withIssues],
    [],
    [{ value: "สถานะโปรแกรมของสหกรณ์", ...head }, ...COOP_STATUSES.map((st) => ({ value: st, ...head }))],
    ...s.bySystem.map((b) => [b.system, ...COOP_STATUSES.map((st) => b.counts[st] ?? 0)] as Row),
    ...block("จังหวัด", s.byProvince),
    ...block("ผู้ให้บริการ", s.byProvider),
  ];

  const buffer = await writeXlsxFile([
    { data: summary, sheet: "สรุป", columns: [{ width: 40 }, ...COOP_STATUSES.map(() => ({ width: 18 }))] },
    { data: detail, sheet: "การตรวจเยี่ยม", columns: cols.map((c) => ({ width: c.width })), stickyRowsCount: 1 },
  ]).toBuffer();

  const name = `รายงานตรวจเยี่ยม-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="visits-report.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}
