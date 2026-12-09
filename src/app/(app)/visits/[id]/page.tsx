import Link from "next/link";
import { notFound } from "next/navigation";
import VisitSheet from "@/components/VisitSheet";
import { requireProfile } from "@/lib/auth";
import { fetchVisit } from "@/lib/visitData";
import DeleteVisitButton from "./DeleteVisitButton";

export default async function VisitDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireProfile();
  const v = await fetchVisit(supabase, Number(id));
  if (!v) notFound();
  const canEdit =
    profile.role === "head" || profile.role === "admin" || v.created_by === profile.id || v.staff_ids?.includes(profile.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/visits" className="btn bg-orange-500 text-white hover:bg-orange-600">← กลับไปรายการตรวจเยี่ยม</Link>
        <h1 className="text-xl font-semibold">บันทึกการตรวจเยี่ยม {v.visit_code}</h1>
        <div className="ml-auto flex gap-2">
          {canEdit && <Link href={`/visits/${v.id}/edit`} className="btn-secondary">แก้ไข</Link>}
          <Link href={`/print/visit/${v.id}`} target="_blank" className="btn bg-orange-500 text-white hover:bg-orange-600">
            พิมพ์ / บันทึก PDF
          </Link>
          {profile.role === "admin" && <DeleteVisitButton id={v.id} code={v.visit_code} />}
        </div>
      </div>
      <div className="card overflow-x-auto">
        <VisitSheet v={v} />
      </div>
    </div>
  );
}
