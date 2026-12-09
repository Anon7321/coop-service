import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";
import { fetchPeople } from "@/lib/people";
import BulkVisitForm from "./BulkVisitForm";

export default async function BulkVisitPage() {
  const { supabase, profile } = await requireProfile();
  const [coops, people] = await Promise.all([fetchAllCoops(supabase), fetchPeople(supabase)]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/visits" className="btn bg-orange-500 text-white hover:bg-orange-600">← กลับไปรายการตรวจเยี่ยม</Link>
        <h1 className="text-xl font-semibold">สร้างแบบตรวจเยี่ยมหลายสหกรณ์</h1>
      </div>
      <p className="text-sm text-slate-600">
        เลือกสหกรณ์ วันที่ และผู้ให้บริการ ระบบจะสร้างแบบตรวจเยี่ยมให้สหกรณ์ละ 1 ใบ พร้อมเติมช่อง cadsoft จากทะเบียนสหกรณ์
        แล้วค่อยเข้าไปกรอกรายละเอียดของแต่ละสหกรณ์ทีหลัง หรือพิมพ์ทั้งหมดไปใช้ตอนลงพื้นที่
      </p>
      <BulkVisitForm coops={coops} people={people} currentUserId={profile.id} />
    </div>
  );
}
