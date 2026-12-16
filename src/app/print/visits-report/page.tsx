import { ORG_LINES } from "@/components/Brand";
import { requireProfile } from "@/lib/auth";
import { fetchPeople } from "@/lib/people";
import { thaiDate } from "@/lib/constants";
import { describeVisitFilters, fetchVisitRows, summarizeVisits } from "@/lib/visitReport";
import { COOP_STATUSES } from "@/lib/visits";
import PrintButton from "../[id]/PrintButton";

export const metadata = { title: "รายงานสรุปผลการตรวจเยี่ยม" };

const cell = "border border-black px-1.5 py-0.5";

function CountTable({ title, list }: { title: string; list: [string, number][] }) {
  return (
    <table className="w-full border-collapse text-[11px]">
      <thead>
        <tr className="bg-slate-100 print:bg-slate-100">
          <th className={`${cell} text-left`}>{title}</th>
          <th className={`${cell} w-14 text-right`}>จำนวน</th>
        </tr>
      </thead>
      <tbody>
        {list.length === 0 && (
          <tr><td colSpan={2} className={`${cell} text-center`}>-</td></tr>
        )}
        {list.map(([k, n]) => (
          <tr key={k}>
            <td className={cell}>{k}</td>
            <td className={`${cell} text-right`}>{n.toLocaleString("th-TH")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function VisitsReportPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, profile } = await requireProfile();
  const [rows, people] = await Promise.all([fetchVisitRows(supabase, sp), fetchPeople(supabase)]);
  const s = summarizeVisits(rows);

  return (
    <div className="bg-slate-100 py-6 print:bg-white print:py-0">
      <style>{`@page { size: A4 landscape; margin: 10mm; }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[297mm] items-center justify-between gap-2 px-2">
        <span className="text-sm text-slate-600">ในหน้าต่างพิมพ์ เลือก &quot;บันทึกเป็น PDF&quot; เพื่อได้ไฟล์ PDF</span>
        <PrintButton />
      </div>
      <div className="mx-auto max-w-[297mm] space-y-4 bg-white p-[8mm] text-[12px] leading-snug text-black shadow print:max-w-none print:p-0 print:shadow-none">
        <div className="text-center">
          <h1 className="text-[16px] font-bold">รายงานสรุปผลการตรวจเยี่ยมสหกรณ์ที่ใช้โปรแกรมระบบบัญชีสหกรณ์</h1>
          <div>{ORG_LINES.service} {ORG_LINES.dept} {ORG_LINES.office}</div>
          <div>เงื่อนไข: {describeVisitFilters(sp, people)}</div>
          <div className="text-[11px] text-slate-600">
            ข้อมูล ณ วันที่ {thaiDate(new Date().toISOString(), "long")} · พิมพ์โดย {profile.full_name}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-3 text-center">
          {[
            ["ตรวจเยี่ยม (ครั้ง)", s.total],
            ["สหกรณ์ (แห่ง)", s.coops],
            ["ผ่านมาตรฐานขั้นต่ำ", s.minStandard],
            ["เชื่อมงานย่อยกับแยกประเภท", s.linkedGl],
            ["มีประเด็นปัญหา", s.withIssues],
          ].map(([label, n]) => (
            <div key={label} className="border border-black py-2">
              <div className="text-[11px]">{label}</div>
              <div className="text-[18px] font-bold">{Number(n).toLocaleString("th-TH")}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-[2fr_1fr_1fr] items-start gap-3">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-100">
                <th className={`${cell} text-left`}>สถานะโปรแกรมของสหกรณ์</th>
                {COOP_STATUSES.map((st) => (
                  <th key={st} className={cell}>{st}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.bySystem.map((b) => (
                <tr key={b.system}>
                  <td className={cell}>{b.system}</td>
                  {COOP_STATUSES.map((st) => (
                    <td key={st} className={`${cell} text-right`}>{b.counts[st] ?? ""}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <CountTable title="จังหวัด" list={s.byProvince} />
          <CountTable title="ผู้ให้บริการ" list={s.byProvider} />
        </div>

        <div className="break-before-page">
          <h2 className="mb-1 font-bold">รายการตรวจเยี่ยม ({rows.length.toLocaleString("th-TH")} รายการ)</h2>
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-100">
                {["ลำดับ", "รหัส", "วันที่", "สหกรณ์", "จังหวัด", "โปรแกรมที่ต้องปรับปรุง", "ประเด็นปัญหา", "ผู้ให้บริการ"].map((h) => (
                  <th key={h} className={`${cell} text-left`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.id} className="break-inside-avoid align-top">
                  <td className={`${cell} text-right`}>{i + 1}</td>
                  <td className={`${cell} whitespace-nowrap`}>{r.visit_code}</td>
                  <td className={`${cell} whitespace-nowrap`}>{thaiDate(r.visit_date)}</td>
                  <td className={cell}>{r.cooperatives?.name}</td>
                  <td className={cell}>{r.cooperatives?.provinces?.name}</td>
                  <td className={cell}>
                    {(r.programs ?? []).filter((p) => p.coop_status === "ต้องปรับปรุงเวอร์ชัน").map((p) => p.system).join(", ")}
                  </td>
                  <td className={cell}>{(r.issues ?? []).map((x) => x.problem).filter(Boolean).join("; ")}</td>
                  <td className={cell}>{r.provider_name}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} className={`${cell} py-4 text-center`}>ไม่พบบันทึกการตรวจเยี่ยม</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
