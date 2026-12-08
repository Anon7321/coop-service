import Link from "next/link";
import { ORG_LINES } from "@/components/Brand";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const notice =
    error === "inactive"
      ? "บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ"
      : error === "noprofile"
        ? "รหัสผ่านถูกต้อง แต่บัญชีนี้ยังไม่มีข้อมูลผู้ใช้ในระบบ กรุณาให้ผู้ดูแลระบบเพิ่มข้อมูลผู้ใช้ (ตาราง profiles)"
        : undefined;
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-blue-100 p-4">
      <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200">
        <div className="bg-gradient-to-r from-[#14285a] to-blue-700 px-6 py-5 text-white">
          <p className="text-xs text-blue-100">{ORG_LINES.dept} · {ORG_LINES.office}</p>
          <h1 className="mt-1 text-lg font-semibold">ระบบบันทึกการให้บริการ</h1>
          <p className="text-sm text-blue-100">{ORG_LINES.service}</p>
        </div>
        <div className="p-6">
        <LoginForm notice={notice} />
        <Link href="/" className="mt-4 block text-center text-sm text-slate-500 hover:text-blue-700">← กลับหน้าแรก</Link>
        </div>
      </div>
    </main>
  );
}
