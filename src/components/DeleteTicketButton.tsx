"use client";

import { deleteTicket } from "@/app/(app)/tickets/actions";

export default function DeleteTicketButton({ id, jobCode }: { id: number; jobCode: string }) {
  return (
    <form
      action={deleteTicket}
      onSubmit={(e) => {
        if (!window.confirm(`ลบใบงาน ${jobCode} และไฟล์แนบทั้งหมด? ลบแล้วกู้คืนไม่ได้`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn border border-red-300 bg-white text-red-700 hover:bg-red-50">ลบใบงาน</button>
    </form>
  );
}
