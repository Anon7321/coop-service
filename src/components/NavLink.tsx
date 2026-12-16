"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

function Pending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={`ml-1 inline-block h-1.5 w-1.5 rounded-full bg-white transition-opacity ${pending ? "animate-pulse opacity-100" : "opacity-0"}`}
    />
  );
}

/** เมนูด้านบน: ไฮไลต์หน้าที่เปิดอยู่ ยุบตัวเล็กน้อยตอนกด และมีจุดกระพริบระหว่างโหลดหน้าใหม่ */
export function NavLink({ href, children, exclude = [] }: { href: string; children: React.ReactNode; exclude?: string[] }) {
  const pathname = usePathname();
  const active =
    (pathname === href || pathname.startsWith(href + "/")) &&
    !exclude.some((x) => pathname === x || pathname.startsWith(x + "/"));
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center rounded-md px-2.5 py-1 transition duration-150 ease-out active:scale-95 ${
        active ? "bg-white/20 font-semibold text-white shadow-inner" : "text-blue-50 hover:bg-white/10 hover:text-white"
      }`}
    >
      {children}
      <Pending />
    </Link>
  );
}
