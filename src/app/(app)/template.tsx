// เล่นเอฟเฟกต์ค่อย ๆ แสดงทุกครั้งที่เปลี่ยนหน้า
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
