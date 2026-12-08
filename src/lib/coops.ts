import type { SupabaseClient } from "@supabase/supabase-js";
import type { CoopOption } from "@/components/TicketForm";

type Row = { id: number; name: string; code: string | null; office: string | null; provinces: { name: string } | null };

/** ดึงสหกรณ์ทั้งหมด (Supabase คืนครั้งละไม่เกิน 1,000 แถว จึงดึงเป็นรอบ) */
export async function fetchAllCoops(supabase: SupabaseClient) {
  const all: (CoopOption & { code: string | null })[] = [];
  const size = 1000;
  for (let from = 0; ; from += size) {
    const { data, error } = await supabase
      .from("cooperatives")
      .select("id, name, code, office, provinces(name)")
      .order("name")
      .range(from, from + size - 1)
      .returns<Row[]>();
    if (error) throw new Error(error.message);
    all.push(...data.map((r) => ({ id: r.id, name: r.name, code: r.code, office: r.office, province: r.provinces?.name ?? null })));
    if (data.length < size) break;
  }
  return all;
}
