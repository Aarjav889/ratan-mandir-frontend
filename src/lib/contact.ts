// Single place for the business WhatsApp number (digits only, with country code, no "+").
// Set NEXT_PUBLIC_WHATSAPP_NUMBER in the frontend env; falls back to a placeholder.
export const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "910000000000";

export function whatsappHref(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const CONSULTATION_MESSAGE = "Hi Ratan Mandir, I'd like a free consultation.";
export const SIDDH_FEE = 100;
