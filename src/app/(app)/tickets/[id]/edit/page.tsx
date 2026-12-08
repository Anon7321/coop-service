import { notFound } from "next/navigation";
import TicketForm from "@/components/TicketForm";
import { requireProfile } from "@/lib/auth";
import { fetchAllCoops } from "@/lib/coops";
import type { Ticket } from "@/lib/constants";

export default async function EditTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireProfile();
  const { data: ticket } = await supabase.from("service_tickets").select("*").eq("id", Number(id)).single<Ticket>();
  if (!ticket) notFound();
  const coops = await fetchAllCoops(supabase);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">แก้ไขใบงาน {ticket.job_code}</h1>
      <TicketForm ticket={ticket} coops={coops} />
    </div>
  );
}
