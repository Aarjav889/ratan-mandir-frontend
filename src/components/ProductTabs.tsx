"use client";

import { useEffect, useState } from "react";
import { OPEN_TAB_EVENT } from "@/components/ProductHighlights";

export interface ProductTabsContent {
  description: string;
  benefits: string;
  howToWear: string;
  howToWearLabel?: string;
  certificate: string;
  certificateImageUrl?: string;
}

export default function ProductTabs({ content }: { content: ProductTabsContent }) {
  const [activeTab, setActiveTab] = useState<keyof Omit<ProductTabsContent, "howToWearLabel" | "certificateImageUrl">>(
    "description"
  );

  useEffect(() => {
    const open = (e: Event) => setActiveTab((e as CustomEvent<typeof activeTab>).detail);
    window.addEventListener(OPEN_TAB_EVENT, open);
    return () => window.removeEventListener(OPEN_TAB_EVENT, open);
  }, []);

  const tabLabels: { key: keyof Omit<ProductTabsContent, "howToWearLabel" | "certificateImageUrl">; label: string }[] = [
    { key: "description", label: "Description" },
    { key: "benefits", label: "Benefits" },
    { key: "howToWear", label: content.howToWearLabel ?? "How to Wear" },
    { key: "certificate", label: "Certificate" },
  ];

  return (
    <div id="product-tabs" className="scroll-mt-28 rounded-card border border-line bg-card shadow-soft">
      <div className="flex flex-wrap border-b border-line">
        {tabLabels.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-4 font-mulish text-sm font-bold transition-colors ${
              activeTab === tab.key
                ? "border-b-2 border-maroon text-maroon"
                : "text-inkSoft hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div className="p-6">
        <p className="whitespace-pre-line font-mulish text-sm leading-relaxed text-ink">{content[activeTab]}</p>
        {activeTab === "certificate" && content.certificateImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={content.certificateImageUrl} alt="Authenticity certificate" className="mt-4 max-h-96 rounded-card border border-line" />
        )}
      </div>
    </div>
  );
}
