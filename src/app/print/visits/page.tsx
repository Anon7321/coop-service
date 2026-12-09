import VisitSheet from "@/components/VisitSheet";
import { requireProfile } from "@/lib/auth";
import { fetchVisit } from "@/lib/visitData";
import PrintButton from "../[id]/PrintButton";

export const metadata = { title: "แบบบันทึกผลการตรวจเยี่ยม" };

export default async function PrintVisitsPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  const idList = (ids ?? "").split(",").map(Number).filter(Boolean).slice(0, 200);
  const { supabase } = await requireProfile();
  const visits = (await Promise.all(idList.map((id) => fetchVisit(supabase, id)))).filter((v) => v !== null);
  return (
    <div className="bg-slate-100 py-6 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 12mm; }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] items-center justify-between">
        <span className="text-sm text-slate-600">{visits.length} สหกรณ์</span>
        <PrintButton />
      </div>
      {visits.map((v, i) => (
        <div
          key={v.id}
          className={`mx-auto mb-6 max-w-[210mm] bg-white p-[10mm] shadow print:mb-0 print:max-w-none print:p-0 print:shadow-none ${i ? "break-before-page" : ""}`}
        >
          <VisitSheet v={v} />
        </div>
      ))}
    </div>
  );
}
