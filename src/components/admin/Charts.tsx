import { formatInr } from "@/lib/format";

export function RevenueTrendChart({ current, previous }: { current: number[]; previous: number[] }) {
  const W = 640;
  const H = 260;
  const left = 48;
  const top = 20;
  const bottom = 230;
  const max = Math.max(1, ...current, ...previous);
  const pts = (arr: number[]) =>
    arr.map((v, i) => [left + (arr.length > 1 ? (i / (arr.length - 1)) * (W - 8 - left) : 0), bottom - (v / max) * (bottom - top)] as const);
  const line = (arr: number[]) => pts(arr).map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const cur = pts(current);
  const last = cur[cur.length - 1];
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const compact = (v: number) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${Math.round(v)}`);
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Revenue trend, highest day ${formatInr(Math.max(...current, 0))}`}
      className="h-auto w-full text-xs"
    >
      {ticks.map((t) => {
        const y = bottom - t * (bottom - top);
        return (
          <g key={t}>
            <path d={`M${left} ${y}H${W - 8}`} stroke="#EFE5D0" />
            <text x="0" y={y + 4} fill="#6B5744">{compact(max * t)}</text>
          </g>
        );
      })}
      {current.length > 1 && <path d={`${line(current)} L${cur[cur.length - 1][0]} ${bottom} L${left} ${bottom}Z`} fill="#7A1620" fillOpacity="0.09" />}
      {previous.length > 1 && <path d={line(previous)} fill="none" stroke="#8A6A2F" strokeWidth="2" strokeDasharray="5 5" />}
      {current.length > 1 && <path d={line(current)} fill="none" stroke="#7A1620" strokeWidth="3" />}
      {last && <circle cx={last[0]} cy={last[1]} r="5" fill="#7A1620" />}
    </svg>
  );
}

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export function StatusDonut({ slices }: { slices: DonutSlice[] }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const circ = 2 * Math.PI * 70;
  let offset = 0;
  return (
    <div>
      <svg
        viewBox="0 0 180 180"
        role="img"
        aria-label={`Of ${total} orders: ${slices.map((s) => `${s.value} ${s.label.toLowerCase()}`).join(", ")}`}
        className="mx-auto block h-[180px] w-[180px]"
      >
        <g fill="none" strokeWidth="26" transform="rotate(-90 90 90)">
          {total > 0 &&
            slices.map((s) => {
              const len = (s.value / total) * circ;
              const el = (
                <circle key={s.label} cx="90" cy="90" r="70" stroke={s.color} strokeDasharray={`${len} ${circ}`} strokeDashoffset={-offset} />
              );
              offset += len;
              return el;
            })}
        </g>
        <text x="90" y="92" textAnchor="middle" fill="#3B2A20" style={{ font: "800 28px Mulish, sans-serif" }}>{total}</text>
        <text x="90" y="112" textAnchor="middle" fill="#6B5744" style={{ font: "12px Mulish, sans-serif" }}>orders</text>
      </svg>
      <ul className="mt-4 flex flex-col gap-2 text-sm">
        {slices.map((s) => (
          <li key={s.label} className="flex justify-between">
            <span><span style={{ color: s.color }} aria-hidden="true">●</span> {s.label}</span>
            <strong>{s.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarRows({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="flex flex-col gap-3 text-sm">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between"><span>{r.label}</span><strong>{formatInr(r.value)}</strong></div>
          <div className="mt-1 h-2.5 rounded-md bg-maroon" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
        </div>
      ))}
    </div>
  );
}
