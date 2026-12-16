import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { thaiDate } from "@/lib/constants";
import { fetchPeople } from "@/lib/people";
import { OTHER_COLOR, PieChart, SERIES_COLORS, type Slice } from "@/components/PieChart";

type TicketRow = { staff_ids: string[] | null; service_types: string[] | null };
type VisitRow = { staff_ids: string[] | null };

const TYPE_ADVISE = "แนะนำ/ให้คำปรึกษา";
const TYPE_FIX = "แก้ไขข้อมูล";
const WORK_COLORS = { advise: SERIES_COLORS[0], fix: SERIES_COLORS[1], visit: SERIES_COLORS[2], other: OTHER_COLOR };

/** วันเริ่มปีงบประมาณปัจจุบัน (1 ต.ค.) */
function fiscalStart(today = new Date()) {
  const y = today.getMonth() >= 9 ? today.getFullYear() : today.getFullYear() - 1;
  return `${y}-10-01`;
}

const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);

type Stat = { tickets: number; advise: number; fix: number; otherTicket: number; visits: number };
const emptyStat = (): Stat => ({ tickets: 0, advise: 0, fix: 0, otherTicket: 0, visits: 0 });

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase } = await requireProfile();
  const from = sp.all ? "" : isDate(sp.from) ? sp.from! : sp.from === "" ? "" : fiscalStart();
  const to = isDate(sp.to) ? sp.to! : "";

  const [people, tickets, visits] = await Promise.all([
    fetchPeople(supabase),
    (async () => {
      const rows: TicketRow[] = [];
      for (let start = 0; ; start += 1000) {
        let q = supabase.from("service_tickets").select("staff_ids, service_types").order("id").range(start, start + 999);
        if (from) q = q.gte("service_date", from);
        if (to) q = q.lte("service_date", to);
        const { data, error } = await q.returns<TicketRow[]>();
        if (error || !data) break;
        rows.push(...data);
        if (data.length < 1000) break;
      }
      return rows;
    })(),
    (async () => {
      const rows: VisitRow[] = [];
      for (let start = 0; ; start += 1000) {
        let q = supabase.from("site_visits").select("staff_ids").order("id").range(start, start + 999);
        if (from) q = q.gte("visit_date", from);
        if (to) q = q.lte("visit_date", to);
        const { data, error } = await q.returns<VisitRow[]>();
        if (error || !data) break;
        rows.push(...data);
        if (data.length < 1000) break;
      }
      return rows;
    })(),
  ]);

  // งานหนึ่งชิ้นที่มีผู้ปฏิบัติงานหลายคน นับให้ทุกคนในชิ้นนั้น
  const stats = new Map<string, Stat>();
  const statOf = (id: string) => {
    if (!stats.has(id)) stats.set(id, emptyStat());
    return stats.get(id)!;
  };
  for (const t of tickets) {
    const types = t.service_types ?? [];
    for (const id of new Set(t.staff_ids ?? [])) {
      const s = statOf(id);
      s.tickets++;
      if (types.includes(TYPE_ADVISE)) s.advise++;
      if (types.includes(TYPE_FIX)) s.fix++;
      if (!types.includes(TYPE_ADVISE) && !types.includes(TYPE_FIX)) s.otherTicket++;
    }
  }
  for (const v of visits) for (const id of new Set(v.staff_ids ?? [])) statOf(id).visits++;

  // สีผูกกับคนตามลำดับรายชื่อ (ไม่เปลี่ยนตามว่าใครทำมากน้อย)
  const listed = people.filter((p) => p.active || stats.has(p.id));
  const colorOf = new Map(listed.map((p, i) => [p.id, SERIES_COLORS[i] ?? OTHER_COLOR]));
  const rows = listed.map((p) => {
    const s = stats.get(p.id) ?? emptyStat();
    return { person: p, ...s, total: s.tickets + s.visits };
  });
  const sum = rows.reduce(
    (a, r) => ({
      tickets: a.tickets + r.tickets,
      advise: a.advise + r.advise,
      fix: a.fix + r.fix,
      otherTicket: a.otherTicket + r.otherTicket,
      visits: a.visits + r.visits,
      total: a.total + r.total,
    }),
    { tickets: 0, advise: 0, fix: 0, otherTicket: 0, visits: 0, total: 0 },
  );
  const showOther = sum.otherTicket > 0;
  const personSlices = (pick: (r: (typeof rows)[number]) => number): Slice[] =>
    rows.map((r) => ({ label: r.person.full_name, value: pick(r), color: colorOf.get(r.person.id)! }));
  const workSlices = (r: { advise: number; fix: number; otherTicket: number; visits: number }): Slice[] => [
    { label: `ใบงาน ${TYPE_ADVISE}`, value: r.advise, color: WORK_COLORS.advise },
    { label: `ใบงาน ${TYPE_FIX}`, value: r.fix, color: WORK_COLORS.fix },
    ...(showOther ? [{ label: "ใบงานไม่ระบุประเภท", value: r.otherTicket, color: WORK_COLORS.other }] : []),
    { label: "ตรวจเยี่ยม", value: r.visits, color: WORK_COLORS.visit },
  ];

  const period = from || to ? `${from ? thaiDate(from, "long") : "เริ่มต้น"} ถึง ${to ? thaiDate(to, "long") : "ปัจจุบัน"}` : "ทั้งหมด";
  const linkQs = (staff: string) => {
    const p = new URLSearchParams({ staff });
    if (from) p.set("from", from);
    if (to) p.set("to", to);
    return p.toString();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">สรุปผลงานรายบุคคล</h1>
          <p className="text-sm text-slate-500">ช่วงเวลา: {period}</p>
        </div>
        <form className="flex flex-wrap items-end gap-2">
          <div>
            <label className="label" htmlFor="from">ตั้งแต่วันที่</label>
            <input id="from" type="date" name="from" defaultValue={from} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="to">ถึงวันที่</label>
            <input id="to" type="date" name="to" defaultValue={to} className="input" />
          </div>
          <button className="btn btn-primary">แสดง</button>
          <Link href="/dashboard" className="btn btn-secondary">ปีงบประมาณนี้</Link>
          <Link href="/dashboard?all=1" className="btn btn-secondary">ทั้งหมด</Link>
        </form>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="text-sm text-slate-500">ใบงานบริการ</div>
          <div className="text-3xl font-semibold tabular-nums">{tickets.length}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">การตรวจเยี่ยม</div>
          <div className="text-3xl font-semibold tabular-nums">{visits.length}</div>
        </div>
        <div className="card">
          <div className="text-sm text-slate-500">รวมงานทั้งหมด</div>
          <div className="text-3xl font-semibold tabular-nums">{tickets.length + visits.length}</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card">
          <h2 className="mb-3 font-semibold">สัดส่วนงานทั้งหมดรายคน</h2>
          <PieChart slices={personSlices((r) => r.total)} size={170} centerLabel="ชิ้นงาน" />
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">ใบงานบริการรายคน</h2>
          <PieChart slices={personSlices((r) => r.tickets)} size={170} centerLabel="ใบงาน" />
        </div>
        <div className="card">
          <h2 className="mb-3 font-semibold">การตรวจเยี่ยมรายคน</h2>
          <PieChart slices={personSlices((r) => r.visits)} size={170} centerLabel="ครั้ง" />
        </div>
      </div>

      <div className="card overflow-x-auto">
        <h2 className="mb-3 font-semibold">ตารางสรุปงานรายคน</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-600">
              <th className="py-2 pr-3">ผู้ปฏิบัติงาน</th>
              <th className="px-3 text-right">{TYPE_ADVISE}</th>
              <th className="px-3 text-right">{TYPE_FIX}</th>
              {showOther && <th className="px-3 text-right">ไม่ระบุประเภท</th>}
              <th className="px-3 text-right">รวมใบงาน</th>
              <th className="px-3 text-right">ตรวจเยี่ยม</th>
              <th className="px-3 text-right">รวมทั้งหมด</th>
              <th className="pl-3 text-right">สัดส่วน</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.person.id} className="border-b last:border-0">
                <td className="py-2 pr-3">
                  <span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ background: colorOf.get(r.person.id) }} />
                  {r.person.full_name}
                  {!r.person.active && <span className="ml-1 text-xs text-slate-400">(ปิดใช้งาน)</span>}
                </td>
                <td className="px-3 text-right tabular-nums">{r.advise}</td>
                <td className="px-3 text-right tabular-nums">{r.fix}</td>
                {showOther && <td className="px-3 text-right tabular-nums">{r.otherTicket}</td>}
                <td className="px-3 text-right tabular-nums">
                  <Link href={`/tickets?${linkQs(r.person.id)}`} className="text-blue-700 hover:underline">{r.tickets}</Link>
                </td>
                <td className="px-3 text-right tabular-nums">
                  <Link href={`/visits?${linkQs(r.person.id)}`} className="text-blue-700 hover:underline">{r.visits}</Link>
                </td>
                <td className="px-3 text-right font-semibold tabular-nums">{r.total}</td>
                <td className="pl-3 text-right tabular-nums text-slate-600">
                  {sum.total ? `${Math.round((r.total / sum.total) * 100)}%` : "-"}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 font-semibold">
              <td className="py-2 pr-3">รวม (นับซ้ำงานที่ทำร่วมกัน)</td>
              <td className="px-3 text-right tabular-nums">{sum.advise}</td>
              <td className="px-3 text-right tabular-nums">{sum.fix}</td>
              {showOther && <td className="px-3 text-right tabular-nums">{sum.otherTicket}</td>}
              <td className="px-3 text-right tabular-nums">{sum.tickets}</td>
              <td className="px-3 text-right tabular-nums">{sum.visits}</td>
              <td className="px-3 text-right tabular-nums">{sum.total}</td>
              <td className="pl-3 text-right">100%</td>
            </tr>
          </tfoot>
        </table>
        <p className="mt-3 text-xs text-slate-500">
          งานที่ทำร่วมกันหลายคนนับให้ทุกคน และใบงานที่เลือกทั้ง 2 ประเภทนับในทั้งสองช่อง กดตัวเลขเพื่อดูรายการงานของคนนั้น
        </p>
      </div>

      <div>
        <h2 className="mb-3 font-semibold">ประเภทงานของแต่ละคน</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <div key={r.person.id} className="card">
              <div className="mb-3 flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded-sm" style={{ background: colorOf.get(r.person.id) }} />
                <span className="font-semibold">{r.person.full_name}</span>
                {r.person.position && <span className="text-xs text-slate-500">{r.person.position}</span>}
              </div>
              <PieChart slices={workSlices(r)} size={140} centerLabel="ชิ้นงาน" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
