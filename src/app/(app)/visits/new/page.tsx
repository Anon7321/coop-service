import VisitForm from "@/components/VisitForm";
import { requireProfile } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";
import { fetchPeople } from "@/lib/people";
import { fetchCadsoft } from "@/lib/visitData";

export default async function NewVisitPage() {
  const { supabase, profile } = await requireProfile();
  const [coops, cadsoft, people] = await Promise.all([fetchAllCoops(supabase), fetchCadsoft(supabase), fetchPeople(supabase)]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">บันทึกผลการตรวจเยี่ยม</h1>
      <VisitForm coops={coops} cadsoft={cadsoft} people={people} currentUserId={profile.id} />
    </div>
  );
}
