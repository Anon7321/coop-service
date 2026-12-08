"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";

export type CoopRow = { name: string; province: string; code: string };
export type ImportResult = { added: number; skipped: number; unknownProvince: string[]; error?: string };

const cleanProvince = (p: string) =>
  p.replace(/^จังหวัด/, "").replace(/^จ\.\s*/, "").replace(/\s+/g, "").trim();

const key = (name: string, provinceId: number | null) => `${name.replace(/\s+/g, " ").trim()}|${provinceId ?? 0}`;

export async function importCoops(rows: CoopRow[]): Promise<ImportResult> {
  const { supabase } = await requireAdmin();
  const { data: provinces } = await supabase.from("provinces").select("id, name");
  const provinceId = new Map((provinces ?? []).map((p) => [p.name.replace(/\s+/g, ""), p.id as number]));
  // ชื่อที่มักสะกดต่างกัน
  provinceId.set("กทม", provinceId.get("กรุงเทพมหานคร")!);
  provinceId.set("กรุงเทพฯ", provinceId.get("กรุงเทพมหานคร")!);
  provinceId.set("กรุงเทพ", provinceId.get("กรุงเทพมหานคร")!);

  const existing = await fetchAllCoops(supabase);
  const provinceIdByName = new Map((provinces ?? []).map((p) => [p.name, p.id as number]));
  const seen = new Set(existing.map((c) => key(c.name, c.province ? provinceIdByName.get(c.province) ?? null : null)));
  const seenCodes = new Set(existing.map((c) => c.code).filter(Boolean));

  const unknown = new Set<string>();
  const toInsert: { name: string; province_id: number | null; code: string | null }[] = [];
  let skipped = 0;

  for (const r of rows) {
    const name = r.name.replace(/\s+/g, " ").trim();
    if (!name) continue;
    const pName = cleanProvince(r.province ?? "");
    const pid = pName ? provinceId.get(pName) ?? null : null;
    if (pName && pid == null) unknown.add(r.province);
    const code = r.code?.trim() || null;
    const k = key(name, pid);
    if (seen.has(k) || (code && seenCodes.has(code))) {
      skipped++;
      continue;
    }
    seen.add(k);
    if (code) seenCodes.add(code);
    toInsert.push({ name, province_id: pid, code });
  }

  for (let i = 0; i < toInsert.length; i += 500) {
    const { error } = await supabase.from("cooperatives").insert(toInsert.slice(i, i + 500));
    if (error) return { added: i, skipped, unknownProvince: [...unknown], error: error.message };
  }
  revalidatePath("/admin/cooperatives");
  return { added: toInsert.length, skipped, unknownProvince: [...unknown] };
}

export async function addCoop(fd: FormData) {
  const { supabase } = await requireAdmin();
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return;
  await supabase.from("cooperatives").insert({
    name,
    province_id: Number(fd.get("province_id")) || null,
    code: String(fd.get("code") ?? "").trim() || null,
  });
  revalidatePath("/admin/cooperatives");
}

export async function deleteCoop(fd: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("cooperatives").delete().eq("id", Number(fd.get("id")));
  revalidatePath("/admin/cooperatives");
}
