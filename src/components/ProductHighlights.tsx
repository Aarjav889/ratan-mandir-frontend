"use client";

import Link from "next/link";

// Opens the "Certificate" tab (ProductTabs listens for this event) and scrolls to it.
export const OPEN_TAB_EVENT = "rm:open-product-tab";

const CertificateIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-gold">
    <rect x="3" y="4" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path d="M7 8.5h10M7 11.5h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="16" cy="15" r="2.4" fill="currentColor" />
    <path d="M14.8 17l-.8 3.2 2-1 2 1-.8-3.2" fill="currentColor" />
  </svg>
);
const ShieldIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0 text-gold">
    <path d="M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M8.8 12l2.2 2.2 4.2-4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Our two main promises, side by side right under the price (also at 375px). */
export default function ProductHighlights() {
  const openCertificate = () => {
    window.dispatchEvent(new CustomEvent(OPEN_TAB_EVENT, { detail: "certificate" }));
    document.getElementById("product-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="grid grid-cols-2 gap-2.5">
      <button
        type="button"
        onClick={openCertificate}
        className="flex flex-col items-start gap-1.5 rounded-card border-2 border-gold bg-maroon p-3 text-left text-ivory shadow-soft transition-transform hover:scale-[1.01]"
      >
        <CertificateIcon />
        <span className="font-mulish text-xs font-extrabold uppercase tracking-wide text-gold sm:text-sm">Individual Certificate</span>
        <span className="font-mulish text-[11px] leading-snug text-ivory/90 sm:text-xs">One for every piece, not a batch certificate</span>
      </button>

      <Link
        href="/replacement-policy"
        className="flex flex-col items-start gap-1.5 rounded-card border border-gold bg-ink p-3 text-left text-ivory shadow-soft transition-transform hover:scale-[1.01]"
      >
        <ShieldIcon />
        <span className="font-mulish text-xs font-bold uppercase tracking-wide text-gold">6 Months Replacement</span>
        <span className="font-mulish text-[11px] leading-snug text-ivory/80 sm:text-xs">For colour fading. ₹100 handling charge</span>
      </Link>
    </div>
  );
}
