import { notFound } from "next/navigation";
import VisitForm from "@/components/VisitForm";
import { requireProfile } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";
import { fetchCadsoft, fetchVisit } from "@/lib/visitData";

export default async function EditVisitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile();
  const visit = await fetchVisit(supabase, Number(id));
  if (!visit) notFound();
  const [coops, cadsoft] = await Promise.all([fetchAllCoops(supabase), fetchCadsoft(supabase)]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">แก้ไขบันทึกการตรวจเยี่ยม {visit.visit_code}</h1>
      <VisitForm visit={visit} coops={coops} cadsoft={cadsoft} defaultProvider={{ name: profile.full_name, position: "" }} />
    </div>
  );
}
