# ระบบบันทึกการให้บริการหลังวางโปรแกรมระบบบัญชีสหกรณ์ครบวงจร (ระยะที่ 1)

เว็บสำหรับบันทึกใบงานแทนแบบฟอร์มกระดาษ สร้างด้วย Next.js และ Supabase (PostgreSQL)

## สิ่งที่ทำได้ในระยะที่ 1

- เข้าสู่ระบบด้วยอีเมลและรหัสผ่าน แยกบทบาท เจ้าหน้าที่ / หัวหน้ากลุ่ม / ผู้ดูแลระบบ
- บันทึกและแก้ไขใบงานครบทุกช่องตามฟอร์มกระดาษ
- ออกรหัสงานอัตโนมัติตามปีงบประมาณ เช่น SRV-2570-0001 (เริ่มนับใหม่ทุก 1 ต.ค.)
- คำนวณ "รวมระยะเวลาดำเนินการ" จากวันที่รับบริการถึงวันที่สรุปผลให้อัตโนมัติ
- รายการใบงาน ค้นหาและกรองตามวันที่ จังหวัด และผลการดำเนินการ
- แนบไฟล์ในใบงาน
- พิมพ์หรือบันทึกเป็น PDF ในหน้าตาเดียวกับฟอร์มกระดาษ
- ผู้ดูแลระบบนำเข้ารายชื่อสหกรณ์จากไฟล์ Excel (.xlsx) หรือ CSV

ระยะถัดไป: ส่งหัวหน้ารับทราบและแจ้งเตือนทางอีเมล (ระยะที่ 2), รายงานสรุปและนำเข้าข้อมูลเก่าจาก PDF (ระยะที่ 3)

## วิธีติดตั้ง (ใช้แพ็กเกจฟรีทั้งหมด)

### 1. สร้างฐานข้อมูลบน Supabase

1. สมัครที่ https://supabase.com แล้วกด New project (เลือก Region: Southeast Asia (Singapore))
2. เข้าเมนู SQL Editor วางเนื้อหาไฟล์ `supabase/schema.sql` ทั้งไฟล์ แล้วกด Run
3. เข้าเมนู Authentication > Sign In / Providers ปิด "Allow new users to sign up" เพื่อไม่ให้คนนอกสมัครเอง
4. เข้าเมนู Authentication > Users กด Add user > Create new user ใส่อีเมลและรหัสผ่านของผู้ใช้ทั้ง 6 คน (ติ๊ก Auto Confirm User)
5. กลับไปที่ SQL Editor ตั้งชื่อและบทบาท (แก้อีเมลและชื่อให้ตรง):

```sql
update profiles set full_name = 'ชื่อ นามสกุล', role = 'admin'
where id = (select id from auth.users where email = 'admin@example.com');

update profiles set full_name = 'ชื่อหัวหน้า', role = 'head'
where id = (select id from auth.users where email = 'head@example.com');

update profiles set full_name = 'ชื่อเจ้าหน้าที่'
where id = (select id from auth.users where email = 'staff1@example.com');
```

บทบาท: `staff` = เจ้าหน้าที่, `head` = หัวหน้ากลุ่มเทคโนโลยีสารสนเทศ, `admin` = ผู้ดูแลระบบ (นำเข้ารายชื่อสหกรณ์ได้)

6. เข้าเมนู Project Settings > API Keys คัดลอก Project URL และ Publishable key ไว้ใช้ในขั้นตอนที่ 2

### 2. วางเว็บบน Vercel

1. อัปโหลดโค้ดนี้ขึ้น GitHub (repository แบบ private)
2. สมัครที่ https://vercel.com ด้วยบัญชี GitHub แล้วกด Add New > Project เลือก repository นี้
3. ในหัวข้อ Environment Variables ใส่
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key
4. กด Deploy รอประมาณ 1 ถึง 2 นาที จะได้ลิงก์เว็บ เช่น `https://coop-service.vercel.app`
5. กลับไปที่ Supabase > Authentication > URL Configuration ใส่ลิงก์เว็บในช่อง Site URL

### 3. เริ่มใช้งาน

1. ผู้ดูแลระบบเข้าเว็บ ไปที่เมนู "ทะเบียนสหกรณ์" แล้วนำเข้าไฟล์รายชื่อสหกรณ์
   (แถวแรกเป็นหัวตาราง มีคอลัมน์ "ชื่อสหกรณ์" และ "จังหวัด" มี "รหัส" ด้วยก็ได้)
2. เจ้าหน้าที่เริ่มบันทึกใบงานที่เมนู "บันทึกใบงานใหม่"

## ข้อควรรู้เรื่องแพ็กเกจฟรี

- Supabase แบบฟรีจะหยุดโปรเจกต์ถ้าไม่มีการใช้งานเกิน 7 วัน เข้า Supabase แล้วกด Restore เพื่อเปิดใหม่
- แบบฟรีไม่มีการสำรองข้อมูลอัตโนมัติ ควรสำรองเองเป็นระยะด้วยคำสั่ง `pg_dump` (ปุ่มส่งออกข้อมูลจะเพิ่มในระยะที่ 3)

## พัฒนาบนเครื่อง

```bash
cp .env.example .env.local   # แล้วใส่ค่าจาก Supabase
npm install
npm run dev                   # เปิด http://localhost:3000
```

## โครงสร้างไฟล์หลัก

| ไฟล์ | หน้าที่ |
| --- | --- |
| `supabase/schema.sql` | ตาราง สิทธิ์ (RLS) และการออกรหัสงาน |
| `src/lib/constants.ts` | ตัวเลือกทั้งหมดตามฟอร์มกระดาษ แก้ที่นี่ถ้าต้องการเพิ่มตัวเลือก |
| `src/components/TicketForm.tsx` | ฟอร์มบันทึก/แก้ไขใบงาน |
| `src/app/(app)/tickets` | รายการ รายละเอียด และการบันทึกใบงาน |
| `src/app/print/[id]` | หน้าพิมพ์ฟอร์ม |
| `src/app/(app)/admin/cooperatives` | ทะเบียนสหกรณ์และการนำเข้า |
| `src/app/print/tickets` | รายงานสรุปใบงาน (พิมพ์/บันทึก PDF) |
| `src/app/(app)/tickets/export` | ส่งออกใบงานเป็น Excel |

## ปิดเว็บไซต์ชั่วคราวเพื่อปรับปรุง

1. Vercel > Settings > Environment Variables เพิ่ม `SITE_MAINTENANCE` = `1`
2. สั่ง deploy ใหม่ (กด Redeploy หรือ push commit ใหม่เข้า main)

เปิดกลับ: ลบตัวแปร `SITE_MAINTENANCE` แล้ว deploy ใหม่อีกครั้ง
