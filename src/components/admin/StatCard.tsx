export default function StatCard({
  label,
  value,
  delta,
  series,
}: {
  label: string;
  value: string;
  delta?: number | null;
  series?: number[];
}) {
  let path = "";
  if (series && series.length > 1) {
    const max = Math.max(...series);
    const min = Math.min(...series);
    const span = max - min || 1;
    path = series
      .map((v, i) => `${i === 0 ? "M" : "L"}${((i / (series.length - 1)) * 200).toFixed(1)} ${(32 - ((v - min) / span) * 28).toFixed(1)}`)
      .join(" ");
  }
  return (
    <div className="rounded-card border border-line bg-card p-[18px]">
      <div className="text-[13px] font-bold text-inkSoft">{label}</div>
      <div className="text-3xl font-extrabold">{value}</div>
      {delta != null && (
        <div className={`text-[13px] font-bold ${delta >= 0 ? "text-[#1F6B3A]" : "text-[#A11D22]"}`}>
          {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}% vs previous period
        </div>
      )}
      {path && (
        <svg viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true" className="mt-2 h-9 w-full">
          <path d={path} fill="none" stroke="#7A1620" strokeWidth="2.5" />
        </svg>
      )}
    </div>
  );
}
