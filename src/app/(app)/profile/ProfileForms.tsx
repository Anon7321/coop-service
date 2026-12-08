"use client";

import { useActionState } from "react";
import { changePassword, updateProfile, type Result } from "./actions";

function Message({ state }: { state: Result }) {
  if (!state) return null;
  return (
    <p className={`rounded-md px-3 py-2 text-sm ${state.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>
      {state.error ?? state.ok}
    </p>
  );
}

export function ProfileForm({ fullName, position, phone, email, role }: {
  fullName: string; position: string; phone: string; email: string; role: string;
}) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-semibold">ข้อมูลส่วนตัว</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">อีเมล (ใช้เข้าสู่ระบบ)</label>
          <input className="input bg-slate-100" value={email} disabled />
        </div>
        <div>
          <label className="label">บทบาท</label>
          <input className="input bg-slate-100" value={role} disabled />
        </div>
        <div>
          <label className="label" htmlFor="full_name">ชื่อ-นามสกุล *</label>
          <input className="input" id="full_name" name="full_name" defaultValue={fullName} required />
        </div>
        <div>
          <label className="label" htmlFor="position">ตำแหน่ง</label>
          <input className="input" id="position" name="position" defaultValue={position} />
        </div>
        <div>
          <label className="label" htmlFor="phone">เบอร์โทร</label>
          <input className="input" id="phone" name="phone" type="tel" defaultValue={phone} />
        </div>
      </div>
      <Message state={state} />
      <button className="btn-primary" disabled={pending}>{pending ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-semibold">เปลี่ยนรหัสผ่าน</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="current">รหัสผ่านเดิม</label>
          <input className="input" id="current" name="current" type="password" required autoComplete="current-password" />
        </div>
        <div>
          <label className="label" htmlFor="next">รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label>
          <input className="input" id="next" name="next" type="password" required minLength={8} autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="confirm">ยืนยันรหัสผ่านใหม่</label>
          <input className="input" id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
        </div>
      </div>
      <Message state={state} />
      <button className="btn-primary" disabled={pending}>{pending ? "กำลังเปลี่ยน..." : "เปลี่ยนรหัสผ่าน"}</button>
    </form>
  );
}
