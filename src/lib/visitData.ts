import type { SupabaseClient } from "@supabase/supabase-js";
import type { VisitDetail } from "@/components/VisitSheet";
import type { CadsoftRow } from "@/lib/visits";

export async function fetchVisit(supabase: SupabaseClient, id: number) {
  const { data } = await supabase
    .from("site_visits")
    .select("*, cooperatives(name, office, provinces(name))")
    .eq("id", id)
    .maybeSingle<VisitDetail>();
  if (!data) return null;
  const ids = data.staff_ids ?? [];
  if (ids.length) {
    const { data: staff } = await supabase.from("profiles").select("id, full_name, position").in("id", ids);
    data.providers = ids
      .map((sid) => staff?.find((p) => p.id === sid))
      .filter((p): p is { id: string; full_name: string; position: string | null } => !!p)
      .map((p) => ({ name: p.full_name, position: p.position ?? "" }));
  } else if (data.provider_name) {
    data.providers = [{ name: data.provider_name, position: data.provider_position ?? "" }];
  }
  return data;
}

export async function fetchCadsoft(supabase: SupabaseClient) {
  const { data } = await supabase.from("cadsoft_versions").select("system, version, status").order("sort");
  return (data ?? []) as CadsoftRow[];
}
