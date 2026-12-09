import { thaiDate } from "@/lib/constants";
import { DOC_SYSTEMS, SMART_ROWS, VISIT_DOCS, VISIT_SYSTEMS, type Visit } from "@/lib/visits";

export type VisitDetail = Visit & {
  cooperatives: { name: string; office: string | null; provinces: { name: string } | null } | null;
  providers?: { name: string; position: string }[];
};

const cell = "border border-black px-1.5 py-0.5";
const Fill = ({ children, className = "" }: { children?: React.ReactNode; className?: string }) => (
  <span className={`inline-block border-b border-dotted border-black px-1 ${className}`}>{children || " "}</span>
);
const Box = ({ on }: { on: boolean }) => (
  <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center border border-black text-[10px] leading-none">
    {on ? "✓" : ""}
  </span>
);

/** แบบบันทึกผลการตรวจเยี่ยม จัดหน้าตามแบบฟอร์มกระดาษ (ใช้ทั้งหน้ารายละเอียดและหน้าพิมพ์) */
export default function VisitSheet({ v }: { v: VisitDetail }) {
  const prog = new Map(v.programs.map((p) => [p.system, p]));
  const coopName = (v.cooperatives?.name ?? "").replace(/\s*จำกัด\s*$/, "");
  const issueRows = Math.max(v.issues.length, 8);
  const d = new Date(v.visit_date + "T00:00:00");
  const day = d.toLocaleDateString("th-TH", { day: "numeric" });
  const month = d.toLocaleDateString("th-TH", { month: "long" });
  const year = d.toLocaleDateString("th-TH", { year: "numeric" }).replace(/\D/g, "");

  return (
    <div className="space-y-4 text-[12.5px] leading-snug text-black">
      <div className="space-y-1.5 text-center font-bold">
        <div className="text-[15px]">แบบบันทึกผลการตรวจเยี่ยม</div>
        <div className="text-[14px]">สหกรณ์ที่ใช้โปรแกรมระบบบัญชีสหกรณ์ที่พัฒนาโดยกรมตรวจบัญชีสหกรณ์</div>
        <div>
          สหกรณ์<Fill className="min-w-72 font-normal">{coopName}</Fill>จำกัด จังหวัด
          <Fill className="min-w-28 font-normal">{v.cooperatives?.provinces?.name}</Fill>
        </div>
        <div>
          วันที่เข้าตรวจเยี่ยม/ติดตามการใช้โปรแกรมฯ<Fill className="min-w-60 font-normal">{thaiDate(v.visit_date, "long")}</Fill>
        </div>
      </div>

      <div>
        <div className="mb-1 font-bold">โปรแกรมระบบบัญชีที่ใช้</div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th colSpan={3} className={cell}>cadsoft</th>
              <th colSpan={3} className={cell}>สหกรณ์ที่ใช้งาน</th>
            </tr>
            <tr>
              {["ระบบ", "Version", "สถานะ", "ระบบ", "Version", "สถานะ"].map((h, i) => (
                <th key={i} className={cell}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {VISIT_SYSTEMS.map((s) => {
              const p = prog.get(s);
              return (
                <tr key={s}>
                  <td className={cell}>{s}</td>
                  <td className={`${cell} text-center`}>{p?.cad_version}</td>
                  <td className={`${cell} text-center`}>{p?.cad_status}</td>
                  <td className={cell}>{s}</td>
                  <td className={`${cell} text-center`}>{p?.coop_version}</td>
                  <td className={`${cell} text-center`}>{p?.coop_status}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-1.5 pl-8">
        <div className="flex items-center gap-2"><Box on={v.min_standard} /> มาตรฐานขั้นต่ำในการใช้ระบบสารสนเทศ</div>
        <div className="flex items-center gap-2"><Box on={v.linked_gl} /> มีการเชื่อมระบบงานย่อยกับบัญชีแยกประเภท</div>
        <table className="mt-2">
          <thead>
            <tr className="text-left">
              <th className="pr-6">Smart</th>
              <th className="pr-6">วันที่ทำการ</th>
              <th className="pr-6">วันที่ส่งข้อมูล</th>
              <th>ผู้ดูแล</th>
            </tr>
          </thead>
          <tbody>
            {SMART_ROWS.map(({ key, label }, i) => (
              <tr key={key}>
                <td className="pr-6">{label}</td>
                <td className="pr-6"><Fill className="min-w-28">{thaiDate(v.smart?.[key]?.work_date)}</Fill></td>
                <td className="pr-6"><Fill className="min-w-28">{thaiDate(v.smart?.[key]?.send_date)}</Fill></td>
                <td>
                  {i === 0 ? (
                    <Fill className="min-w-48">{v.smart_caretaker}</Fill>
                  ) : (
                    <>ตำแหน่ง<Fill className="min-w-40">{v.smart_caretaker_position}</Fill></>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-1">
          จำนวนครั้งที่ส่งก้อนข้อมูลต่อเดือน <Fill className="min-w-48">{v.sends_per_month}</Fill>
        </div>
      </div>

      <div>
        <div className="mb-1 font-bold">การนำระบบสารสนเทศไปใช้งาน (ใส่เครื่องหมาย/เฉพาะที่ใช้งาน)</div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={cell}>การใช้เอกสารจากระบบ</th>
              {DOC_SYSTEMS.map((s) => (
                <th key={s} className={`${cell} w-16`}>{s}</th>
              ))}
              <th className={cell}>หมายเหตุ</th>
            </tr>
          </thead>
          <tbody>
            {VISIT_DOCS.map((doc) => (
              <tr key={doc}>
                <td className={cell}>{doc}</td>
                {DOC_SYSTEMS.map((s) => (
                  <td key={s} className={`${cell} text-center`}>{v.doc_usage?.[doc]?.systems?.includes(s) ? "✓" : ""}</td>
                ))}
                <td className={cell}>{v.doc_usage?.[doc]?.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="break-before-page">
        <div className="mb-1 font-bold">ประเด็นปัญหา/คำแนะนำแนวทางแก้ไข</div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${cell} w-1/2`}>ประเด็นปัญหาของสหกรณ์</th>
              <th className={cell}>คำแนะนำแนวทางแก้ไข</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: issueRows }, (_, i) => (
              <tr key={i} className="align-top">
                <td className={`${cell} h-6 whitespace-pre-wrap`}>{v.issues[i]?.problem}</td>
                <td className={`${cell} whitespace-pre-wrap`}>{v.issues[i]?.advice}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={2} className={`${cell} min-h-24 align-top`}>
                <div className="font-bold">ข้อสังเกต</div>
                <div className="min-h-20 whitespace-pre-wrap">{v.observation}</div>
              </td>
            </tr>
            <tr>
              <td className={`${cell} py-3 align-top`}>
                <div className="pr-8 text-right font-bold">ผู้รับบริการ</div>
                <div className="mt-1">(<Fill className="min-w-60 text-center">{v.receiver_name}</Fill>)</div>
                <div>ตำแหน่ง<Fill className="min-w-52">{v.receiver_position}</Fill></div>
              </td>
              <td className={`${cell} py-3`}>
                <div className="pr-8 text-right font-bold">ผู้ให้บริการ</div>
                {(v.providers?.length ? v.providers : [{ name: "", position: "" }]).map((p, i) => (
                  <div key={i} className={i ? "mt-4" : ""}>
                    <div className="mt-1">(<Fill className="min-w-60 text-center">{p.name}</Fill>)</div>
                    <div>ตำแหน่ง<Fill className="min-w-52">{p.position}</Fill></div>
                  </div>
                ))}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className={`${cell} py-1 text-center font-bold`}>
                วันที่<Fill className="min-w-16 font-normal">{day}</Fill>/<Fill className="min-w-32 font-normal">{month}</Fill>/
                <Fill className="min-w-20 font-normal">{year}</Fill>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
