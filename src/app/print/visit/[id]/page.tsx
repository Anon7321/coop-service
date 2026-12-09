import { notFound } from "next/navigation";
import VisitSheet from "@/components/VisitSheet";
import { requireProfile } from "@/lib/auth";
import { fetchVisit } from "@/lib/visitData";
import PrintButton from "../../[id]/PrintButton";

export const metadata = { title: "แบบบันทึกผลการตรวจเยี่ยม" };

export default async function PrintVisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile();
  const v = await fetchVisit(supabase, Number(id));
  if (!v) notFound();
  return (
    <div className="bg-slate-100 py-6 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 12mm; }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] justify-end">
        <PrintButton />
      </div>
      <div className="mx-auto max-w-[210mm] bg-white p-[10mm] shadow print:max-w-none print:p-0 print:shadow-none">
        <VisitSheet v={v} />
      </div>
    </div>
  );
}
