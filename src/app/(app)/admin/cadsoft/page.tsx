import { requireAdmin } from "@/lib/auth";
import { fetchCadsoft } from "@/lib/visitData";
import CadsoftForm from "./CadsoftForm";

export default async function CadsoftPage() {
  const { supabase } = await requireAdmin();
  const rows = await fetchCadsoft(supabase);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold">Version ล่าสุดของ cadsoft</h1>
      <p className="text-sm text-slate-600">
        ค่านี้จะถูกเติมให้อัตโนมัติในช่อง &quot;cadsoft&quot; ของแบบบันทึกการตรวจเยี่ยมใหม่ และใช้เทียบเพื่อคำนวณสถานะของสหกรณ์
      </p>
      {rows.length === 0 ? (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">ยังไม่ได้รัน SQL ไฟล์ 010_site_visits.sql ใน Supabase</p>
      ) : (
        <CadsoftForm rows={rows} />
      )}
    </div>
  );
}
