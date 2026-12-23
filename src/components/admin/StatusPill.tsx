const STYLES: Record<string, string> = {
  PENDING: "bg-[#F6EDCB] text-[#6E5405]",
  PAID: "bg-[#FDEBD3] text-[#8A4308]",
  SHIPPED: "bg-[#DCE8F7] text-[#1F4A80]",
  DELIVERED: "bg-[#DCF0E2] text-[#1C5E34]",
  CANCELLED: "bg-[#F7DDDD] text-[#8C161C]",
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  PENDING: "Payment pending",
  PAID: "Paid, to ship",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export default function StatusPill({ status, label }: { status: string; label?: string }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${STYLES[status] ?? "bg-ivoryDeep text-ink"}`}>
      {label ?? ORDER_STATUS_LABEL[status] ?? status}
    </span>
  );
}
