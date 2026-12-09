"use client";

import { useEffect, useState } from "react";
import type { AnnouncementDto } from "@/types/api";

// Shown until the admin-managed messages load (and if the request fails).
const DEFAULT_MESSAGES = [
  "Free Shipping on Orders Above ₹499",
  "Authenticity Guaranteed",
  "Special Offers Inside",
];

export default function AnnouncementBar() {
  const [messages, setMessages] = useState<string[]>(DEFAULT_MESSAGES);
  const [enabled, setEnabled] = useState(true);
  const [active, setActive] = useState(0);

  useEffect(() => {
    fetch("/api/banners/announcement")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AnnouncementDto | null) => {
        if (!data) return;
        setEnabled(data.enabled);
        if (data.messages.length > 0) setMessages(data.messages);
        setActive(0);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (messages.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(() => {
      setActive((prev) => (prev + 1) % messages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [messages.length]);

  if (!enabled || messages.length === 0) return null;

  return (
    <div className="bg-maroonDeep text-ivory">
      <div className="container-page flex h-9 items-center justify-center md:justify-between">
        {/* Mobile: single rotating message, fixed height so text swaps don't shift layout */}
        <div className="relative h-4 w-full overflow-hidden md:hidden">
          {messages.map((message, index) => (
            <span
              key={`${index}-${message}`}
              className={`absolute inset-0 flex items-center justify-center font-mulish text-[11px] font-semibold tracking-wide transition-opacity duration-500 ${
                index === active ? "opacity-100" : "opacity-0"
              }`}
            >
              {message}
            </span>
          ))}
        </div>

        {/* Desktop: all messages, always visible */}
        <div className="hidden w-full items-center justify-center gap-8 md:flex">
          {messages.map((message, index) => (
            <span key={`${index}-${message}`} className="font-mulish text-[11px] font-semibold tracking-wide">
              {message}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
