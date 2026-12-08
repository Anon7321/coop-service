import Image from "next/image";
import { ORG_LINES } from "@/components/Brand";

export const metadata = { title: "ปิดปรับปรุงระบบชั่วคราว" };

export default function MaintenancePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white text-center shadow-lg">
        <div className="relative h-40">
          <Image src="/hero.jpg" alt="" fill priority className="object-cover" />
        </div>
        <div className="space-y-3 p-8">
          <p className="text-sm text-slate-500">{ORG_LINES.service}</p>
          <h1 className="text-2xl font-bold text-[#14285a]">ปิดปรับปรุงระบบชั่วคราว</h1>
          <p className="text-slate-600">
            ขณะนี้กำลังปรับปรุงระบบ ขออภัยในความไม่สะดวก
            <br />
            กรุณากลับมาใช้งานใหม่อีกครั้งในภายหลัง
          </p>
          <p className="text-sm text-slate-500">{ORG_LINES.office}</p>
        </div>
        <div className="h-2 bg-gradient-to-r from-[#14285a] via-blue-700 to-sky-400" />
      </div>
    </main>
  );
}
