import TicketForm from "@/components/TicketForm";
import { requireProfile } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";
import { fetchPeople } from "@/lib/people";

export default async function NewTicketPage() {
  const { supabase, profile } = await requireProfile();
  const [coops, people] = await Promise.all([fetchAllCoops(supabase), fetchPeople(supabase)]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">บันทึกใบงานใหม่</h1>
      {coops.length === 0 && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          ยังไม่มีรายชื่อสหกรณ์ในระบบ ให้ผู้ดูแลระบบนำเข้าที่เมนู &quot;ทะเบียนสหกรณ์&quot; ก่อน
        </p>
      )}
      <TicketForm coops={coops} people={people} currentUserId={profile.id} />
    </div>
  );
}
