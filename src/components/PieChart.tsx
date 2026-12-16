// กราฟวงกลม (โดนัท) แบบ SVG ล้วน ใช้ได้ทั้งบนหน้าจอและตอนพิมพ์
// สีของแต่ละชิ้นกำหนดมาจากผู้เรียก เพื่อให้สีผูกกับคน/ประเภทงานเสมอ ไม่เปลี่ยนตามลำดับมากน้อย

export type Slice = { label: string; value: number; color: string };

export const SERIES_COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
export const OTHER_COLOR = "#9ca3af";

function arcPath(cx: number, cy: number, r: number, inner: number, start: number, end: number) {
  const pt = (rad: number, a: number) => [cx + rad * Math.sin(a), cy - rad * Math.cos(a)];
  const large = end - start > Math.PI ? 1 : 0;
  const [x1, y1] = pt(r, start);
  const [x2, y2] = pt(r, end);
  const [x3, y3] = pt(inner, end);
  const [x4, y4] = pt(inner, start);
  return `M${x1} ${y1} A${r} ${r} 0 ${large} 1 ${x2} ${y2} L${x3} ${y3} A${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`;
}

export function PieChart({
  slices,
  size = 200,
  centerLabel,
  unit = "ชิ้น",
}: {
  slices: Slice[];
  size?: number;
  centerLabel?: string;
  unit?: string;
}) {
  const shown = slices.filter((s) => s.value > 0);
  const total = shown.reduce((a, s) => a + s.value, 0);
  const c = size / 2;
  const r = c - 2;
  const inner = r * 0.58;

  return (
    <div className="flex flex-wrap items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={centerLabel ?? "กราฟวงกลม"}>
        {total === 0 ? (
          <circle cx={c} cy={c} r={(r + inner) / 2} fill="none" stroke="#e5e7eb" strokeWidth={r - inner} />
        ) : shown.length === 1 ? (
          <circle cx={c} cy={c} r={(r + inner) / 2} fill="none" stroke={shown[0].color} strokeWidth={r - inner}>
            <title>{`${shown[0].label}: ${shown[0].value} ${unit} (100%)`}</title>
          </circle>
        ) : (
          (() => {
            let angle = 0;
            return shown.map((s) => {
              const start = angle;
              angle += (s.value / total) * Math.PI * 2;
              return (
                <path
                  key={s.label}
                  d={arcPath(c, c, r, inner, start, angle)}
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth={2}
                  className="transition-opacity hover:opacity-80"
                >
                  <title>{`${s.label}: ${s.value} ${unit} (${Math.round((s.value / total) * 100)}%)`}</title>
                </path>
              );
            });
          })()
        )}
        <text x={c} y={c - 2} textAnchor="middle" className="fill-slate-900" fontSize={size / 7} fontWeight={600}>
          {total}
        </text>
        <text x={c} y={c + size / 10} textAnchor="middle" className="fill-slate-500" fontSize={size / 16}>
          {centerLabel ?? unit}
        </text>
      </svg>
      <ul className="space-y-1 text-sm">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 shrink-0 rounded-sm" style={{ background: s.color }} />
            <span className="text-slate-700">{s.label}</span>
            <span className="ml-auto pl-3 font-medium tabular-nums text-slate-900">
              {s.value}
              {total > 0 && <span className="ml-1 text-xs font-normal text-slate-500">({Math.round((s.value / total) * 100)}%)</span>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
