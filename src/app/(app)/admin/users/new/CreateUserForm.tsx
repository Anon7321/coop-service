"use client";

import { useActionState } from "react";
import { ROLE_LABELS } from "@/lib/constants";
import { adminCreateUser } from "../actions";

export default function CreateUserForm() {
  const [state, action, pending] = useActionState(adminCreateUser, null);
  return (
    <form action={action} className="card space-y-4" key={state?.ok ?? "form"}>
      {state && (
        <p className={`rounded-md px-3 py-2 text-sm ${state.error ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"}`}>
          {state.error ?? state.ok}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="email">อีเมล (ใช้เข้าสู่ระบบ) *</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="off" />
        </div>
        <div>
          <label className="label" htmlFor="full_name">ชื่อ-นามสกุล *</label>
          <input className="input" id="full_name" name="full_name" required />
        </div>
        <div>
          <label className="label" htmlFor="position">ตำแหน่ง</label>
          <input className="input" id="position" name="position" />
        </div>
        <div>
          <label className="label" htmlFor="phone">โทรศัพท์</label>
          <input className="input" id="phone" name="phone" />
        </div>
        <div>
          <label className="label" htmlFor="role">บทบาท</label>
          <select className="input" id="role" name="role" defaultValue="staff">
            <option value="staff">{ROLE_LABELS.staff}</option>
            <option value="head">{ROLE_LABELS.head}</option>
          </select>
        </div>
        <div />
        <div>
          <label className="label" htmlFor="password">รหัสผ่านเริ่มต้น * (อย่างน้อย 8 ตัว)</label>
          <input className="input" id="password" name="password" type="password" minLength={8} required autoComplete="new-password" />
        </div>
        <div>
          <label className="label" htmlFor="confirm">ยืนยันรหัสผ่าน *</label>
          <input className="input" id="confirm" name="confirm" type="password" minLength={8} required autoComplete="new-password" />
        </div>
      </div>
      <button className="btn-primary" disabled={pending}>{pending ? "กำลังเพิ่ม..." : "เพิ่มผู้ใช้"}</button>
    </form>
  );
}
