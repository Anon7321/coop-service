import VisitForm from "@/components/VisitForm";
import { requireProfile } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";
import { fetchCadsoft } from "@/lib/visitData";

export default async function NewVisitPage() {
  const { supabase, profile } = await requireProfile();
  const [coops, cadsoft, me] = await Promise.all([
    fetchAllCoops(supabase),
    fetchCadsoft(supabase),
    supabase.from("profiles").select("position").eq("id", profile.id).single(),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">บันทึกผลการตรวจเยี่ยม</h1>
      <VisitForm coops={coops} cadsoft={cadsoft} defaultProvider={{ name: profile.full_name, position: me.data?.position ?? "" }} />
    </div>
  );
}
