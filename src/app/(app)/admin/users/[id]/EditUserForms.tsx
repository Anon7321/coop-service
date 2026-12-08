"use client";

import { useActionState } from "react";
import { ROLE_LABELS } from "@/lib/constants";
import { adminSetPassword, adminUpdateUser, type EditResult } from "../actions";

function Message({ state }: { state: EditResult }) {
  if (!state) return null;
  return (
    <p className={`rounded-md px-3 py-2 text-sm ${state.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>
      {state.error ?? state.ok}
    </p>
  );
}

export type EditUser = {
  id: string; email: string; full_name: string; position: string | null; phone: string | null; role: string; active: boolean;
};

export function EditUserForm({ user, isSelf }: { user: EditUser; isSelf: boolean }) {
  const [state, action, pending] = useActionState(adminUpdateUser, null);
  const locked = isSelf || user.role === "admin";
  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-semibold">ข้อมูลส่วนตัว</h2>
      <input type="hidden" name="id" value={user.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">อีเมล (ใช้เข้าสู่ระบบ)</label>
          <input className="input bg-slate-100" value={user.email} disabled />
        </div>
        <div>
          <label className="label" htmlFor="full_name">ชื่อ-นามสกุล *</label>
          <input className="input" id="full_name" name="full_name" defaultValue={user.full_name} required />
        </div>
        <div>
          <label className="label" htmlFor="position">ตำแหน่ง</label>
          <input className="input" id="position" name="position" defaultValue={user.position ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="phone">เบอร์โทร</label>
          <input className="input" id="phone" name="phone" type="tel" defaultValue={user.phone ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="role">บทบาท</label>
          {locked ? (
            <input className="input bg-slate-100" value={ROLE_LABELS[user.role]} disabled />
          ) : (
            <select className="input" id="role" name="role" defaultValue={user.role}>
              <option value="staff">{ROLE_LABELS.staff}</option>
              <option value="head">{ROLE_LABELS.head}</option>
            </select>
          )}
        </div>
        <div className="flex items-end">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="active" defaultChecked={user.active} disabled={locked} className="h-4 w-4" />
            เปิดใช้งานบัญชี (เอาออกเพื่อปิดบัญชีคนที่ไม่ใช้งานแล้ว)
          </label>
        </div>
      </div>
      <Message state={state} />
      <button className="btn-primary" disabled={pending}>{pending ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</button>
    </form>
  );
}

export function SetPasswordForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(adminSetPassword, null);
  return (
    <form action={action} className="card space-y-4">
      <h2 className="font-semibold">ตั้งรหัสผ่านใหม่</h2>
      <p className="text-sm text-slate-600">ใช้เมื่อผู้ใช้ลืมรหัสผ่าน ตั้งรหัสใหม่แล้วแจ้งให้ผู้ใช้ไปเปลี่ยนเองอีกครั้ง</p>
      <input type="hidden" name="id" value={userId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="password">รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</label>
          <input className="input" id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="confirm">ยืนยันรหัสผ่านใหม่</label>
          <input className="input" id="confirm" name="confirm" type="password" minLength={8} required autoComplete="new-password" />
        </div>
      </div>
      <Message state={state} />
      <button className="btn-primary" disabled={pending}>{pending ? "กำลังตั้ง..." : "ตั้งรหัสผ่านใหม่"}</button>
    </form>
  );
}
