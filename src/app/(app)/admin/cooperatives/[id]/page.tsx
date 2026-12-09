import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { COOP_FIELDS, formatDetail, type CoopDetails } from "@/lib/coopFields";

type Coop = {
  id: number; name: string; code: string | null; office: string | null; details: CoopDetails | null;
  provinces: { name: string } | null;
};

export default async function CoopDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data: c } = await supabase
    .from("cooperatives")
    .select("id, name, code, office, details, provinces(name)")
    .eq("id", Number(id))
    .maybeSingle<Coop>();
  if (!c) notFound();
  const rows: [string, string][] = [
    ["รหัส", c.code ?? ""],
    ["จังหวัด", c.provinces?.name ?? ""],
    ["สตส. / พื้นที่สำนักงาน", c.office ?? ""],
    ...COOP_FIELDS.map((f) => [f.label, formatDetail(f.key, c.details?.[f.key])] as [string, string]),
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href="/admin/cooperatives" className="btn bg-orange-500 text-white hover:bg-orange-600">← กลับไปทะเบียนสหกรณ์</Link>
      <h1 className="text-xl font-semibold">{c.name}</h1>
      <dl className="card divide-y divide-slate-100">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-2 sm:grid-cols-3">
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="text-sm sm:col-span-2">{value || <span className="text-slate-400">-</span>}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
