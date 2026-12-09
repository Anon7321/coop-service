import type { SupabaseClient } from "@supabase/supabase-js";
import type { VisitDetail } from "@/components/VisitSheet";
import type { CadsoftRow } from "@/lib/visits";

export async function fetchVisit(supabase: SupabaseClient, id: number) {
  const { data } = await supabase
    .from("site_visits")
    .select("*, cooperatives(name, office, provinces(name))")
    .eq("id", id)
    .maybeSingle<VisitDetail>();
  return data;
}

export async function fetchCadsoft(supabase: SupabaseClient) {
  const { data } = await supabase.from("cadsoft_versions").select("system, version, status").order("sort");
  return (data ?? []) as CadsoftRow[];
}
