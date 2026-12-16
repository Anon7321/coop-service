import Image from "next/image";
import { redirect } from "next/navigation";
import { ORG_LINES } from "@/components/Brand";
import { createClient } from "@/lib/supabase/server";
import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;

  // เข้าสู่ระบบอยู่แล้ว (และไม่ได้ถูกส่งกลับมาเพราะบัญชีมีปัญหา) ให้ไปหน้าใบงานเลย
  if (!error) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    if (data?.claims) redirect("/dashboard");
  }

  const notice =
    error === "inactive"
      ? "บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ"
      : error === "noprofile"
        ? "รหัสผ่านถูกต้อง แต่บัญชีนี้ยังไม่มีข้อมูลผู้ใช้ในระบบ กรุณาให้ผู้ดูแลระบบเพิ่มข้อมูลผู้ใช้ (ตาราง profiles)"
        : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-blue-100 p-4">
      <section className="relative w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="grid items-stretch md:grid-cols-[1.15fr_1fr]">
          <div className="relative z-10 flex flex-col justify-center space-y-6 px-8 py-10 md:py-14 md:pr-4 md:pl-14">
            <h1 className="space-y-1 text-2xl leading-snug font-bold md:text-[1.75rem]">
              <span className="block text-[#14285a]">{ORG_LINES.service}</span>
              <span className="block text-blue-700">{ORG_LINES.dept}</span>
              <span className="block text-[#14285a]">{ORG_LINES.office}</span>
            </h1>
            <p className="text-sm text-slate-600">ระบบบันทึกการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร</p>
            <div className="max-w-sm">
              <LoginForm notice={notice} />
            </div>
          </div>
          <div className="relative h-64 md:h-full md:min-h-[520px]">
            <Image src="/hero.jpg" alt="ภาพประกอบระบบสารสนเทศ" fill priority className="object-cover object-right" sizes="(min-width: 768px) 50vw, 100vw" />
            <div className="absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-white to-transparent md:block" />
          </div>
        </div>
        <div className="h-3 bg-gradient-to-r from-blue-700 via-blue-600 to-[#14285a]" />
      </section>
    </main>
  );
}
