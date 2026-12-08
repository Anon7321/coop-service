import Image from "next/image";
import Link from "next/link";
import { ORG_LINES } from "@/components/Brand";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-blue-100 p-4">
      <section className="relative w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="grid items-stretch md:grid-cols-[1.15fr_1fr]">
          <div className="relative z-10 flex flex-col justify-center space-y-6 px-8 py-12 md:py-20 md:pr-4 md:pl-14">
            <h1 className="space-y-2 text-2xl leading-snug font-bold md:text-[2rem]">
              <span className="block text-[#14285a]">{ORG_LINES.service}</span>
              <span className="block text-blue-700">{ORG_LINES.dept}</span>
              <span className="block text-[#14285a]">{ORG_LINES.office}</span>
            </h1>
            <p className="text-slate-600">
              ระบบบันทึกการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร
            </p>
            <Link
              href="/tickets"
              className="inline-flex self-start items-center gap-2 rounded-full border-2 border-[#14285a] bg-white px-8 py-3 text-lg font-semibold text-[#14285a] shadow-sm transition hover:bg-[#14285a] hover:text-white"
            >
              เข้าสู่บริการ
              <span aria-hidden>→</span>
            </Link>
          </div>
          <div className="relative h-72 md:h-full md:min-h-[460px]">
            <Image src="/hero.jpg" alt="ภาพประกอบระบบสารสนเทศ" fill priority className="object-cover object-right" sizes="(min-width: 768px) 50vw, 100vw" />
            <div className="absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-white to-transparent md:block" />
          </div>
        </div>
        <div className="h-3 bg-gradient-to-r from-blue-700 via-blue-600 to-[#14285a]" />
      </section>
    </main>
  );
}
