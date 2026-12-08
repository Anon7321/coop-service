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
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="card w-full max-w-sm">
        <h1 className="text-lg font-semibold">ระบบบันทึกการให้บริการ</h1>
        <p className="mb-5 text-sm text-slate-500">หลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร</p>
        <LoginForm notice={notice} />
      </div>
    </main>
  );
}
