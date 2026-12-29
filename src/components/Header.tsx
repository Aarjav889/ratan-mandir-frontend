"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CONSULTATION_MESSAGE, whatsappHref } from "@/lib/contact";
import { useCart } from "@/context/CartContext";
import { useCartDrawer } from "@/context/CartDrawerContext";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import AnnouncementBar from "@/components/header/AnnouncementBar";
import SearchBar from "@/components/header/SearchBar";
import MegaMenu from "@/components/header/MegaMenu";
import MobileNav from "@/components/header/MobileNav";
import MobileStickyNav from "@/components/header/MobileStickyNav";
import type { MegaMenuPreview } from "@/types/api";
import Logo from "@/components/Logo";

export default function Header() {
  const { itemCount } = useCart();
  const { open: openCartDrawer } = useCartDrawer();
  const { customer } = useAuth();
  const { count: wishlistCount } = useWishlist();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [menuPreview, setMenuPreview] = useState<MegaMenuPreview>({});

  // Fetched client-side (not in the root layout) so the header never
  // depends on a per-navigation server-side DB query — that previously
  // made every page transition re-run a full-catalog fetch as part of
  // rendering the shared layout, causing a visible flash/delay.
  useEffect(() => {
    fetch("/api/mega-menu-preview")
      .then((res) => res.json())
      .then((data: { preview: MegaMenuPreview }) => setMenuPreview(data.preview))
      .catch(() => setMenuPreview({}));
  }, []);

  // Clicking the logo while already on the home page doesn't navigate, so
  // refresh the data and scroll to the top instead; elsewhere the Link navigates.
  const handleLogoClick = () => {
    setMobileNavOpen(false);
    if (pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ivory/95 backdrop-blur">
        <AnnouncementBar />

        <div className="container-page flex h-20 items-center gap-4">
          {/* The hamburger (categories) and cart controls are intentionally
              absent here on mobile — MobileStickyNav's bottom bar already
              has both (Categories opens this same MobileNav drawer via
              onOpenCategories; Cart opens the same drawer via
              openCartDrawer), so showing them in the header too was pure
              duplication on small screens. */}
          <Link href="/" onClick={handleLogoClick} aria-label="Ratan Mandir — home" className="flex items-center gap-3 leading-none">
            <Logo size={64} priority />
            <span className="font-yatra text-lg leading-none text-maroon md:hidden">रतन मंदिर</span>
            <span className="font-yatra hidden text-xs leading-snug tracking-wide text-inkSoft xl:block">
              रतन मंदिर
              <br />
              Authentic Rudraksha &amp; Spiritual Jewellery
            </span>
          </Link>

          <div className="hidden min-w-0 flex-1 justify-center px-2 md:flex lg:px-6">
            <SearchBar className="max-w-md" />
          </div>

          <div className="ml-auto flex items-center gap-3">
            {whatsappHref(CONSULTATION_MESSAGE) && (
              <a
                href={whatsappHref(CONSULTATION_MESSAGE) ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                className="whitespace-nowrap rounded-card bg-maroon px-3 py-2 font-mulish text-xs font-bold text-ivory shadow-soft transition-colors hover:bg-maroonDeep md:px-4 md:text-sm"
              >
                <span className="xl:hidden">Free Consult</span>
                <span className="hidden xl:inline">Get Free Consultation</span>
              </a>
            )}
            {/* Desktop gets the text pill; mobile previously had no login
                entry point at all other than scrolling to the bottom of
                the categories drawer — this icon makes it directly visible
                in the header on every screen size. */}
            <Link
              href={customer ? "/account/orders" : "/account/login"}
              aria-label={customer ? "Your account" : "Login"}
              className="flex items-center rounded-card border border-gold/60 bg-card p-2.5 text-maroon shadow-soft transition-colors hover:border-gold md:hidden"
            >
              <PersonIcon />
            </Link>
            <Link
              href={customer ? "/account/orders" : "/account/login"}
              className="hidden rounded-card border border-gold/60 bg-card px-4 py-2 font-mulish text-sm font-semibold text-maroon shadow-soft transition-colors hover:border-gold md:block"
            >
              {customer ? customer.name.split(" ")[0] : "Login"}
            </Link>
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden items-center rounded-card border border-gold/60 bg-card p-2.5 text-maroon shadow-soft transition-colors hover:border-gold md:flex"
            >
              <HeartIcon />
              {wishlistCount > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-maroon px-1 font-mulish text-xs font-bold text-ivory">
                  {wishlistCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={openCartDrawer}
              className="relative hidden items-center gap-2 rounded-card border border-gold/60 bg-card px-4 py-2 font-mulish text-sm font-semibold text-maroon shadow-soft transition-colors hover:border-gold md:flex"
            >
              Cart
              {itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-maroon px-1 font-mulish text-xs font-bold text-ivory">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="hidden border-t border-line md:block">
          <div className="container-page flex h-14 items-center">
            <MegaMenu menuPreview={menuPreview} />
          </div>
        </div>
      </header>

      <MobileNav open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} menuPreview={menuPreview} />
      <MobileStickyNav onOpenCategories={() => setMobileNavOpen(true)} />
    </>
  );
}

function HeartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20s-7-4.35-9.5-8.5C.8 8 2.5 4.5 6 4.5c2 0 3.5 1 6 3.5 2.5-2.5 4-3.5 6-3.5 3.5 0 5.2 3.5 3.5 7-2.5 4.15-9.5 8.5-9.5 8.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4.5 20c1.2-3.8 4.2-6 7.5-6s6.3 2.2 7.5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
