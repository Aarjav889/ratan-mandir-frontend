import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { DashboardData, DashboardPeriod } from "@/types/api";
import { formatInr } from "@/lib/format";
import PageHeader from "@/components/admin/PageHeader";
import Panel from "@/components/admin/Panel";
import StatCard from "@/components/admin/StatCard";
import StatusPill from "@/components/admin/StatusPill";
import { BarRows, RevenueTrendChart, StatusDonut } from "@/components/admin/Charts";

// Always render per-request: this is live admin data, behind the admin session.
export const dynamic = "force-dynamic";

const PERIODS: { value: DashboardPeriod; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "year", label: "This year" },
];

const CATEGORY_LABEL: Record<string, string> = {
  RUDRAKSHA: "Rudraksha",
  GEMSTONE: "Gemstones",
  ENERGY_STONE: "Energy stones",
  SPIRITUAL_JEWELLERY: "Spiritual jewellery",
  KARUNGALI: "Karungali",
  VASTU: "Vastu",
  ZODIAC: "Zodiac",
  GIFT_HAMPER: "Gift hampers",
};

function ActionCard({ href, value, title, note, urgent }: { href: string; value: number; title: string; note: string; urgent?: boolean }) {
  return (
    <Link href={href} className="rounded-[10px] bg-card p-3.5 text-ink hover:shadow-soft">
      <strong className={`text-2xl ${urgent ? "text-[#A11D22]" : "text-[#9A4E0A]"}`}>{value}</strong>
      <div className="font-bold">{title}</div>
      <div className="text-xs text-inkSoft">{note}</div>
    </Link>
  );
}

export default async function AdminDashboardPage({ searchParams }: { searchParams: { period?: string } }) {
  const period = PERIODS.find((p) => p.value === searchParams.period)?.value ?? "30d";
  const data = await apiGet<DashboardData>(`/admin/dashboard?period=${period}`, { admin: true });
  const { stats, needsAction: na } = data;
  const periodLabel = PERIODS.find((p) => p.value === period)!.label.toLowerCase();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Namaste, here is your store"
        subtitle={`Showing ${periodLabel}`}
        actions={
          <>
            <div className="flex gap-0.5 rounded-[10px] border border-line bg-card p-1" role="group" aria-label="Period">
              {PERIODS.map((p) => (
                <Link
                  key={p.value}
                  href={`/admin?period=${p.value}`}
                  aria-current={p.value === period ? "true" : undefined}
                  className={`flex min-h-[44px] items-center rounded-lg px-3.5 text-[13px] ${
                    p.value === period ? "bg-maroon font-extrabold text-ivory" : "font-semibold text-inkSoft"
                  }`}
                >
                  {p.label}
                </Link>
              ))}
            </div>
            <Link
              href="/admin/products/new"
              className="inline-flex min-h-[52px] items-center rounded-[10px] bg-maroon px-5 text-sm font-extrabold text-ivory hover:bg-maroonDeep"
            >
              + Add product
            </Link>
          </>
        }
      />

      <section aria-label="Needs your action" className="flex flex-col gap-3 rounded-card border border-[#EFCB93] bg-[#FFF1DC] p-4">
        <h2 className="text-[15px] font-bold">Needs your action</h2>
        <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
          <ActionCard href="/admin/shipping" value={na.toShip} title="Paid orders to ship" note={na.toShip ? `Oldest is ${na.oldestToShipDays} days old` : "All caught up"} />
          <ActionCard href="/admin/orders" value={na.pendingPayments} title="Payments pending" note={`Worth ${formatInr(na.pendingValue)}`} />
          <ActionCard href="/admin/products" value={na.lowStock} title="Variants low on stock" note={`${na.soldOut} are already sold out`} urgent />
          <ActionCard href="/admin/invoices" value={na.missingInvoices} title="Invoices missing" note="Paid orders without GST bill" />
        </div>
      </section>

      <section aria-label="Key numbers" className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        <StatCard label="Revenue" value={formatInr(stats.revenue.value)} delta={stats.revenue.delta} series={stats.revenue.series} />
        <StatCard label="Orders" value={String(stats.orders.value)} delta={stats.orders.delta} series={stats.orders.series} />
        <StatCard label="Average paid order" value={formatInr(stats.avgOrder.value)} delta={stats.avgOrder.delta} series={stats.avgOrder.series} />
        <StatCard label="New customers" value={String(stats.newCustomers.value)} delta={stats.newCustomers.delta} />
      </section>

      <div className="flex flex-wrap gap-4">
        <Panel title="Revenue trend" subtitle="This period (solid) and previous (dashed)" className="flex-[2_1_520px]">
          <RevenueTrendChart current={data.revenueTrend.current} previous={data.revenueTrend.previous} />
        </Panel>
        <Panel title="Order status" className="flex-[1_1_300px]">
          <StatusDonut
            slices={[
              { label: "Delivered", value: data.statusCounts.DELIVERED, color: "#2F7D4F" },
              { label: "Shipped", value: data.statusCounts.SHIPPED, color: "#2C5F9E" },
              { label: "Paid, to ship", value: data.statusCounts.PAID, color: "#E08A2C" },
              { label: "Payment pending", value: data.statusCounts.PENDING, color: "#C9A24B" },
              { label: "Cancelled", value: data.statusCounts.CANCELLED, color: "#7A1620" },
            ]}
          />
        </Panel>
      </div>

      <div className="flex flex-wrap gap-4">
        <Panel title="Sales by category" className="flex-[1_1_420px]">
          {data.salesByCategory.length ? (
            <BarRows rows={data.salesByCategory.map((c) => ({ label: CATEGORY_LABEL[c.category] ?? c.category, value: c.total }))} />
          ) : (
            <p className="text-sm text-inkSoft">No paid sales in this period.</p>
          )}
        </Panel>
        <Panel title="Best sellers" className="flex-[1_1_420px] overflow-x-auto">
          {data.bestSellers.length ? (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs font-bold text-inkSoft">
                  <th scope="col" className="py-2.5 pr-3">Product</th>
                  <th scope="col" className="px-3 py-2.5">Sold</th>
                  <th scope="col" className="py-2.5 pl-3">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {data.bestSellers.map((p) => (
                  <tr key={p.name} className="border-b border-ivoryDeep last:border-0">
                    <th scope="row" className="py-2.5 pr-3 font-normal">{p.name}</th>
                    <td className="px-3 py-2.5">{p.sold}</td>
                    <td className="py-2.5 pl-3">{formatInr(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-inkSoft">No paid sales in this period.</p>
          )}
        </Panel>
      </div>

      <Panel
        title="Latest orders"
        className="overflow-x-auto"
        action={<Link href="/admin/orders" className="py-3 text-sm font-extrabold text-maroon hover:underline">View all orders</Link>}
      >
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs font-bold text-inkSoft">
              <th scope="col" className="py-2.5 pr-3">Order</th>
              <th scope="col" className="px-3 py-2.5">Customer</th>
              <th scope="col" className="px-3 py-2.5">Items</th>
              <th scope="col" className="px-3 py-2.5">Amount</th>
              <th scope="col" className="py-2.5 pl-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.latestOrders.map((o) => (
              <tr key={o.id} className="border-b border-ivoryDeep last:border-0">
                <td className="py-2.5 pr-3"><Link href={`/admin/orders/${o.id}`} className="font-semibold text-maroon hover:underline">#{o.orderNumber}</Link></td>
                <td className="px-3 py-2.5">{o.customer}</td>
                <td className="px-3 py-2.5">{o.items}</td>
                <td className="px-3 py-2.5">{formatInr(o.amount)}</td>
                <td className="py-2.5 pl-3"><StatusPill status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
