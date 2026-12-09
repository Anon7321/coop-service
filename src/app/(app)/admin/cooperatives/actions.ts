"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";
import type { CoopDetails } from "@/lib/coopFields";

import type { CoopRow } from "@/lib/coopImport";
export type { CoopRow };
export type ImportResult = { added: number; updated: number; skipped: number; unknownProvince: string[]; error?: string };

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
  const oldDetails = new Map<number, string>();
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from("cooperatives").select("id, details").order("id").range(from, from + 999);
    (data ?? []).forEach((d) => oldDetails.set(d.id as number, stable(d.details ?? {})));
    if (!data || data.length < 1000) break;
  }
  const provinceIdByName = new Map((provinces ?? []).map((p) => [p.name, p.id as number]));
  const byKey = new Map(existing.map((c) => [key(c.name, c.province ? provinceIdByName.get(c.province) ?? null : null), c]));
  const byCode = new Map(existing.filter((c) => c.code).map((c) => [c.code as string, c]));
  const seen = new Set(byKey.keys());
  const seenCodes = new Set(existing.map((c) => c.code).filter(Boolean));

  type Rec = { name: string; province_id: number | null; code: string | null; office: string | null; details?: CoopDetails };
  const unknown = new Set<string>();
  const toInsert: Rec[] = [];
  const toUpdate: (Rec & { id: number })[] = [];
  let skipped = 0;

  for (const r of rows) {
    const name = r.name.replace(/\s+/g, " ").trim();
    if (!name) continue;
    const pName = cleanProvince(r.province ?? "");
    const pid = pName ? provinceId.get(pName) ?? null : null;
    if (pName && pid == null) unknown.add(r.province);
    const code = r.code?.trim() || null;
    const office = r.office?.replace(/\s+/g, " ").trim() || null;
    const details = r.details;
    const k = key(name, pid);
    // หาสหกรณ์เดิมจากรหัสก่อน แล้วค่อยจากชื่อ+จังหวัด
    const found = (code ? byCode.get(code) : undefined) ?? byKey.get(k);
    if (found || seen.has(k) || (code && seenCodes.has(code))) {
      if (!found) {
        skipped++;
        continue;
      }
      const foundPid = found.province ? provinceIdByName.get(found.province) ?? null : null;
      const changed =
        (office && found.office !== office) ||
        (pid && foundPid !== pid) ||
        (code && found.code !== code) ||
        (details && oldDetails.get(found.id) !== stable(details));
      if (!changed) {
        skipped++;
        continue;
      }
      toUpdate.push({
        id: found.id,
        name: found.name,
        province_id: pid ?? foundPid,
        code: code ?? found.code ?? null,
        office: office ?? found.office ?? null,
        ...(details ? { details } : {}),
      });
      continue;
    }
    seen.add(k);
    if (code) seenCodes.add(code);
    toInsert.push({ name, province_id: pid, code, office, ...(details ? { details } : {}) });
  }

  for (let i = 0; i < toInsert.length; i += 500) {
    const { error } = await supabase.from("cooperatives").insert(toInsert.slice(i, i + 500));
    if (error) return { added: i, updated: 0, skipped, unknownProvince: [...unknown], error: friendly(error.message) };
  }
  for (let i = 0; i < toUpdate.length; i += 500) {
    const { error } = await supabase.from("cooperatives").upsert(toUpdate.slice(i, i + 500), { onConflict: "id" });
    if (error) return { added: toInsert.length, updated: i, skipped, unknownProvince: [...unknown], error: friendly(error.message) };
  }
  revalidatePath("/admin/cooperatives");
  return { added: toInsert.length, updated: toUpdate.length, skipped, unknownProvince: [...unknown] };
}

const stable = (o: object) => JSON.stringify(Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b))));

const friendly = (msg: string) =>
  msg.includes("details") ? "ยังไม่ได้รัน SQL ไฟล์ 011_coop_details.sql ใน Supabase" : msg;

export async function addCoop(fd: FormData) {
  const { supabase } = await requireAdmin();
  const name = String(fd.get("name") ?? "").trim();
  if (!name) return;
  await supabase.from("cooperatives").insert({
    name,
    province_id: Number(fd.get("province_id")) || null,
    code: String(fd.get("code") ?? "").trim() || null,
    office: String(fd.get("office") ?? "").trim() || null,
  });
  revalidatePath("/admin/cooperatives");
}

export async function deleteCoop(fd: FormData) {
  const { supabase } = await requireAdmin();
  await supabase.from("cooperatives").delete().eq("id", Number(fd.get("id")));
  revalidatePath("/admin/cooperatives");
}

export async function updateCoopOffice(fd: FormData) {
  const { supabase } = await requireAdmin();
  await supabase
    .from("cooperatives")
    .update({ office: String(fd.get("office") ?? "").trim() || null })
    .eq("id", Number(fd.get("id")));
  revalidatePath("/admin/cooperatives");
}
