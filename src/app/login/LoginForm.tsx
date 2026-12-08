"use client";

import { useActionState } from "react";
import { login } from "./actions";

export default function LoginForm({ notice }: { notice?: string }) {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="space-y-4">
      {(error || notice) && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error ?? notice}</p>
      )}
      <div>
        <label className="label" htmlFor="email">อีเมล</label>
        <input className="input" id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">รหัสผ่าน</label>
        <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      <button className="w-full rounded-full bg-[#14285a] px-6 py-2.5 font-semibold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-50" disabled={pending}>
        {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
      </button>
    </form>
  );
}
