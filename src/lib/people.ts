import type { SupabaseClient } from "@supabase/supabase-js";

export type Person = { id: string; full_name: string; active: boolean; position?: string | null };

export async function fetchPeople(supabase: SupabaseClient) {
  const { data } = await supabase.from("profiles").select("id, full_name, active, position").order("full_name");
  return (data ?? []) as Person[];
}

export function namesOf(ids: string[] | null | undefined, people: Person[]) {
  const map = new Map(people.map((p) => [p.id, p.full_name]));
  return (ids ?? []).map((id) => map.get(id)).filter(Boolean).join(", ");
}
