"use client";

import { deleteVisit } from "../actions";

export default function DeleteVisitButton({ id, code }: { id: number; code: string }) {
  return (
    <form
      action={deleteVisit}
      onSubmit={(e) => {
        if (!window.confirm(`ลบบันทึกการตรวจเยี่ยม ${code}? ลบแล้วกู้คืนไม่ได้`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="btn border border-red-300 bg-white text-red-700 hover:bg-red-50">ลบ</button>
    </form>
  );
}
