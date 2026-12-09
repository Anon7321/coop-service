import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { thaiDate } from "@/lib/constants";

type Row = { id: number; visit_code: string; visit_date: string; cooperatives: { name: string; provinces: { name: string } | null } | null };

export default async function BatchPage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids } = await searchParams;
  const idList = (ids ?? "").split(",").map(Number).filter(Boolean);
  const { supabase } = await requireProfile();
  const { data } = idList.length
    ? await supabase
        .from("site_visits")
        .select("id, visit_code, visit_date, cooperatives(name, provinces(name))")
        .in("id", idList)
        .order("id")
        .returns<Row[]>()
    : { data: [] as Row[] };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/visits" className="btn bg-orange-500 text-white hover:bg-orange-600">← กลับไปรายการตรวจเยี่ยม</Link>
        <h1 className="text-xl font-semibold">สร้างแบบตรวจเยี่ยมแล้ว {data?.length ?? 0} ใบ</h1>
        {!!data?.length && (
          <Link href={`/print/visits?ids=${idList.join(",")}`} target="_blank" className="btn bg-orange-500 text-white hover:bg-orange-600 sm:ml-auto">
            พิมพ์ทั้งหมด / บันทึก PDF
          </Link>
        )}
      </div>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-slate-600">
            <tr><th className="px-3 py-2">รหัส</th><th className="px-3 py-2">วันที่</th><th className="px-3 py-2">สหกรณ์</th><th className="px-3 py-2">จังหวัด</th><th /></tr>
          </thead>
          <tbody>
            {data?.map((v) => (
              <tr key={v.id} className="border-t border-slate-100">
                <td className="px-3 py-2 font-medium">
                  <Link href={`/visits/${v.id}`} className="text-blue-700 hover:underline">{v.visit_code}</Link>
                </td>
                <td className="px-3 py-2">{thaiDate(v.visit_date)}</td>
                <td className="px-3 py-2">{v.cooperatives?.name}</td>
                <td className="px-3 py-2">{v.cooperatives?.provinces?.name}</td>
                <td className="px-3 py-2 text-right">
                  <Link href={`/visits/${v.id}/edit`} className="btn-secondary py-1">กรอกรายละเอียด</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
