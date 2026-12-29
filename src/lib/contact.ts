// ONE place for the business contact details. Add the real values in the frontend env file
// (frontend/.env locally, or the hosting dashboard) and restart / rebuild:
//
//   NEXT_PUBLIC_WHATSAPP_NUMBER=91XXXXXXXXXX   digits only, country code first, no "+"
//   NEXT_PUBLIC_PHONE=+91 XXXXX XXXXX          shown in the footer as a tap-to-call link
//   NEXT_PUBLIC_EMAIL=hello@yourdomain.com     shown in the footer as a mailto link
//   NEXT_PUBLIC_BUSINESS_ADDRESS=...           optional, shown in the footer
//
// While a value is empty, every link/line that needs it is hidden (never a fake number).
const clean = (v: string | undefined) => (v ?? "").trim();

export const WHATSAPP_NUMBER = clean(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER).replace(/\D/g, "");
export const PHONE = clean(process.env.NEXT_PUBLIC_PHONE);
export const EMAIL = clean(process.env.NEXT_PUBLIC_EMAIL);
export const BUSINESS_ADDRESS = clean(process.env.NEXT_PUBLIC_BUSINESS_ADDRESS);

/** wa.me link, or null while no WhatsApp number is configured. */
export function whatsappHref(message?: string): string | null {
  if (!WHATSAPP_NUMBER) return null;
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** tel: link, or null while no phone number is configured. */
export function phoneHref(): string | null {
  const digits = PHONE.replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
}

export const CONSULTATION_MESSAGE = "Hi Ratan Mandir, I'd like a free consultation.";
export const SIDDH_FEE = 100;
