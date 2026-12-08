import writeXlsxFile, { type Row } from "write-excel-file/node";
import { requireProfile } from "@/lib/auth";
import { fetchPeople } from "@/lib/people";
import { describeFilters, fetchReportRows, reportColumns, summarize } from "@/lib/ticketFilters";
import { ORG_LINES } from "@/components/Brand";
import { thaiDate } from "@/lib/constants";

export const dynamic = "force-dynamic";

/** ส่งออกใบงานตามตัวกรองเป็นไฟล์ Excel (แผ่น "ใบงาน" และ "สรุป") */
export async function GET(request: Request) {
  const { supabase } = await requireProfile();
  const sp = Object.fromEntries(new URL(request.url).searchParams);
  const people = await fetchPeople(supabase);
  const rows = await fetchReportRows(supabase, sp);
  const cols = reportColumns(people);
  const filterText = await describeFilters(supabase, sp, people);

  const head = { fontWeight: "bold" as const, backgroundColor: "#DCE6F5", wrap: true };
  const detail: Row[] = [
    cols.map((c) => ({ value: c.header, ...head })),
    ...rows.map((r) => cols.map((c) => ({ value: c.get(r), wrap: true, alignVertical: "top" as const }))),
  ];

  const s = summarize(rows, people);
  const block = (title: string, list: [string, number][]): Row[] => [
    [],
    [{ value: title, ...head }, { value: "จำนวน", ...head }],
    ...list.map(([k, n]) => [k, n] as Row),
  ];
  const summary: Row[] = [
    [{ value: "รายงานสรุปการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร", fontWeight: "bold" as const, fontSize: 14 }],
    [`${ORG_LINES.service} ${ORG_LINES.office}`],
    [`เงื่อนไข: ${filterText}`],
    [`ข้อมูล ณ วันที่ ${thaiDate(new Date().toISOString(), "long")}`],
    [],
    [{ value: "ใบงานทั้งหมด", fontWeight: "bold" as const }, s.total],
    [{ value: "สรุปผลแล้ว", fontWeight: "bold" as const }, s.done],
    [{ value: "ยังไม่สรุปผล", fontWeight: "bold" as const }, s.total - s.done],
    ...block("ผลการดำเนินการ", s.byResult),
    ...block("สาเหตุของปัญหา", s.byCause),
    ...block("โปรแกรม", s.byProgram),
    ...block("ช่องทางการให้บริการ", s.byChannel),
    ...block("จังหวัด", s.byProvince),
    ...block("ผู้จัดทำ", s.byStaff),
  ];

  const buffer = await writeXlsxFile([
    { data: summary, sheet: "สรุป", columns: [{ width: 60 }, { width: 12 }] },
    { data: detail, sheet: "ใบงาน", columns: cols.map((c) => ({ width: c.width })), stickyRowsCount: 1 },
  ]).toBuffer();

  const name = `รายงานใบงาน-${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="tickets-report.xlsx"; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
}
