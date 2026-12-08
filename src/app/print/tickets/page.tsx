import { requireProfile } from "@/lib/auth";
import { ORG_LINES } from "@/components/Brand";
import { thaiDate } from "@/lib/constants";
import { fetchPeople } from "@/lib/people";
import { describeFilters, fetchReportRows, resultLabel, staffNames, summarize } from "@/lib/ticketFilters";
import PrintButton from "../[id]/PrintButton";

export const metadata = { title: "รายงานสรุปใบงาน" };

function CountTable({ title, list }: { title: string; list: [string, number][] }) {
  return (
    <table className="w-full border-collapse text-[11px]">
      <thead>
        <tr className="bg-slate-100 print:bg-slate-100">
          <th className="border border-black px-1.5 py-1 text-left">{title}</th>
          <th className="w-14 border border-black px-1.5 py-1 text-right">จำนวน</th>
        </tr>
      </thead>
      <tbody>
        {list.length === 0 && (
          <tr>
            <td colSpan={2} className="border border-black px-1.5 py-1 text-center text-slate-500">-</td>
          </tr>
        )}
        {list.map(([k, n]) => (
          <tr key={k}>
            <td className="border border-black px-1.5 py-0.5">{k}</td>
            <td className="border border-black px-1.5 py-0.5 text-right">{n.toLocaleString("th-TH")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function TicketsReportPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireProfile();
  const people = await fetchPeople(supabase);
  const rows = await fetchReportRows(supabase, sp);
  const s = summarize(rows, people);
  const filterText = await describeFilters(supabase, sp, people);

  return (
    <div className="bg-slate-100 py-6 print:bg-white print:py-0">
      <style>{`@page { size: A4 landscape; margin: 10mm; }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[297mm] items-center justify-between gap-2 px-2">
        <span className="text-sm text-slate-600">ในหน้าต่างพิมพ์ เลือก &quot;บันทึกเป็น PDF&quot; เพื่อได้ไฟล์ PDF</span>
        <PrintButton />
      </div>
      <div className="mx-auto max-w-[297mm] space-y-4 bg-white p-[8mm] text-[12px] leading-snug text-black shadow print:max-w-none print:p-0 print:shadow-none">
        <div className="text-center">
          <h1 className="text-[16px] font-bold">รายงานสรุปการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร</h1>
          <div>
            {ORG_LINES.service} {ORG_LINES.dept} {ORG_LINES.office}
          </div>
          <div>เงื่อนไข: {filterText}</div>
          <div className="text-[11px] text-slate-600">
            ข้อมูล ณ วันที่ {thaiDate(new Date().toISOString(), "long")} · พิมพ์โดย {profile.full_name}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            ["ใบงานทั้งหมด", s.total],
            ["สรุปผลแล้ว", s.done],
            ["ยังไม่สรุปผล", s.total - s.done],
          ].map(([label, n]) => (
            <div key={label} className="border border-black py-2">
              <div className="text-[11px]">{label}</div>
              <div className="text-[18px] font-bold">{Number(n).toLocaleString("th-TH")}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 items-start gap-3">
          <CountTable title="ผลการดำเนินการ" list={s.byResult} />
          <CountTable title="สาเหตุของปัญหา" list={s.byCause} />
          <CountTable title="โปรแกรม" list={s.byProgram} />
          <CountTable title="ช่องทางการให้บริการ" list={s.byChannel} />
          <CountTable title="จังหวัด" list={s.byProvince} />
          <CountTable title="ผู้จัดทำ" list={s.byStaff} />
        </div>

        <div className="break-before-page">
          <h2 className="mb-1 font-bold">รายการใบงาน ({rows.length.toLocaleString("th-TH")} รายการ)</h2>
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-100">
                {["ลำดับ", "รหัสงาน", "วันที่", "สหกรณ์", "จังหวัด", "ผู้แจ้ง", "ปัญหาที่แจ้ง", "ผลการดำเนินการ", "รวม (วัน)", "ผู้จัดทำ"].map((h) => (
                  <th key={h} className="border border-black px-1 py-1 text-left">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className="break-inside-avoid align-top">
                  <td className="border border-black px-1 py-0.5 text-right">{i + 1}</td>
                  <td className="whitespace-nowrap border border-black px-1 py-0.5">{r.job_code}</td>
                  <td className="whitespace-nowrap border border-black px-1 py-0.5">{thaiDate(r.service_date)}</td>
                  <td className="border border-black px-1 py-0.5">{r.cooperatives?.name}</td>
                  <td className="border border-black px-1 py-0.5">{r.cooperatives?.provinces?.name}</td>
                  <td className="border border-black px-1 py-0.5">{r.reporter_name}</td>
                  <td className="border border-black px-1 py-0.5">{r.problem_detail}</td>
                  <td className="border border-black px-1 py-0.5">{resultLabel(r)}</td>
                  <td className="border border-black px-1 py-0.5 text-right">{r.total_days ?? ""}</td>
                  <td className="border border-black px-1 py-0.5">{staffNames(r, people)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="border border-black px-1 py-4 text-center">ไม่พบใบงาน</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
