"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "@/components/Logo";

interface NavItem {
  href: string;
  label: string;
  badgeKey?: "toShip";
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard" },
      { href: "/admin/reports", label: "Reports" },
    ],
  },
  {
    title: "Selling",
    items: [
      { href: "/admin/orders", label: "Orders", badgeKey: "toShip" },
      { href: "/admin/shipping", label: "Shipping" },
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/invoices", label: "Invoices & GST" },
      { href: "/admin/coupons", label: "Coupons" },
    ],
  },
  {
    title: "Store",
    items: [
      { href: "/admin/products", label: "Products & stock" },
      { href: "/admin/categories", label: "Categories" },
      { href: "/admin/banners", label: "Banners" },
      { href: "/admin/reviews", label: "Reviews" },
      { href: "/admin/blog", label: "Blog" },
      { href: "/admin/settings", label: "Settings" },
    ],
  },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/admin/login";
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [toShip, setToShip] = useState<number | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (isLoginPage) return;
    fetch("/api/admin/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { email: string } | null) => setAdminEmail(data?.email ?? null))
      .catch(() => setAdminEmail(null));
    fetch("/api/admin/dashboard?period=30d")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { needsAction?: { toShip: number } } | null) => setToShip(data?.needsAction?.toShip ?? null))
      .catch(() => setToShip(null));
  }, [isLoginPage]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
  };

  if (isLoginPage) {
    return <div className="min-h-screen bg-ivory font-mulish text-ink">{children}</div>;
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="flex min-h-screen flex-col bg-ivory font-mulish text-ink lg:flex-row">
      {/* Phone / tablet top bar */}
      <div className="flex items-center justify-between bg-maroonDeep px-4 py-3 text-ivory lg:hidden">
        <span className="font-marcellus text-lg">Ratan Mandir Admin</span>
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="admin-nav"
          onClick={() => setMenuOpen((open) => !open)}
          className="min-h-[44px] rounded-card border border-gold/60 px-4 text-sm font-bold"
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </div>

      <nav
        id="admin-nav"
        aria-label="Admin sections"
        className={`${menuOpen ? "flex" : "hidden"} flex-col gap-1 bg-maroonDeep px-4 py-6 text-ivory lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:overflow-y-auto`}
      >
        <div className="hidden items-center gap-2 px-3 lg:flex">
          <Logo size={36} tone="dark" />
          <div>
            <div className="font-marcellus text-xl leading-tight">Ratan Mandir</div>
            <div className="text-xs text-[#E5C98A]">Admin panel</div>
          </div>
        </div>
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <div className="px-3 pb-1 pt-4 text-xs font-bold text-[#E5C98A]">{group.title}</div>
            {group.items.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[44px] items-center justify-between rounded-[10px] px-3 text-sm ${
                    active ? "bg-ivory font-extrabold text-maroonDeep" : "text-ivory hover:bg-white/10"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badgeKey === "toShip" && toShip ? (
                    <span className="rounded-full bg-saffron px-2 text-xs font-extrabold text-[#2A1608]">{toShip}</span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
        <div className="mt-auto flex flex-col gap-2 border-t border-white/15 px-3 pt-4">
          {adminEmail && <span className="break-all text-xs text-[#E5C98A]">{adminEmail}</span>}
          <button
            type="button"
            onClick={handleLogout}
            className="min-h-[44px] rounded-card border border-gold/60 px-3 text-sm font-semibold text-ivory hover:bg-white/10"
          >
            Log Out
          </button>
        </div>
      </nav>

      <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-8 sm:py-7 lg:pb-7">{children}</main>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-line bg-card lg:hidden">
        {[
          { href: "/admin", label: "Home" },
          { href: "/admin/orders", label: "Orders" },
          { href: "/admin/products", label: "Products" },
          { href: "/admin/reports", label: "Reports" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive(item.href) ? "page" : undefined}
            className={`flex min-h-[56px] items-center justify-center text-[13px] ${isActive(item.href) ? "font-extrabold text-maroon" : "font-semibold text-inkSoft"}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
