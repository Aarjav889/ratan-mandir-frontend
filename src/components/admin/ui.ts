// Class strings taken straight from the admin design, shared by every admin screen.
export const btnPrimary =
  "inline-flex h-11 items-center justify-center rounded-[10px] bg-maroon px-[18px] text-sm font-extrabold text-ivory hover:bg-maroonDeep disabled:opacity-60";
export const btnGhost =
  "inline-flex h-11 items-center justify-center rounded-[10px] border border-gold bg-card px-4 text-sm font-extrabold text-maroon hover:bg-ivoryDeep disabled:opacity-60";
export const inputCls =
  "h-11 box-border rounded-[10px] border border-line bg-card px-3.5 text-sm text-ink outline-none focus:border-gold";
export const cardCls = "min-w-0 rounded-[14px] border border-line bg-card p-5";
export const thCls = "px-3 py-2.5 text-left text-xs font-bold text-[#6B5744] border-b border-line";
export const tdCls = "px-3 py-[11px] border-b border-[#F0E7D3]";
export const pillBase = "inline-block whitespace-nowrap rounded-full px-2.5 py-[3px] text-xs font-bold";
export const pillTone = {
  amber: "bg-[#FDEBD3] text-[#8A4308]",
  yellow: "bg-[#F6EDCB] text-[#6E5405]",
  blue: "bg-[#DCE8F7] text-[#1F4A80]",
  green: "bg-[#DCF0E2] text-[#1C5E34]",
  red: "bg-[#F7DDDD] text-[#8C161C]",
  grey: "bg-[#EDE6D8] text-[#5A4A38]",
} as const;
