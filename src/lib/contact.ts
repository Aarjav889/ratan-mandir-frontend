// ONE place for the business contact details. The WhatsApp number, email and address have
// built-in values; an env var (frontend/.env or the hosting dashboard) overrides them:
//
//   NEXT_PUBLIC_WHATSAPP_NUMBER=91XXXXXXXXXX   digits only, country code first, no "+"
//   NEXT_PUBLIC_PHONE=+91 XXXXX XXXXX          shown in the footer as a tap-to-call link
//   NEXT_PUBLIC_EMAIL=hello@yourdomain.com     shown in the footer as a mailto link
//   NEXT_PUBLIC_BUSINESS_ADDRESS=...           optional, shown in the footer
//
// PHONE has no built-in value; while it is empty the call link is hidden.
const clean = (v: string | undefined) => (v ?? "").trim();

export const WHATSAPP_NUMBER = (clean(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER) || "917974006858").replace(/\D/g, "");
export const PHONE = clean(process.env.NEXT_PUBLIC_PHONE);
export const EMAIL = clean(process.env.NEXT_PUBLIC_EMAIL) || "support@ratanmandir.com";
export const BUSINESS_ADDRESS =
  clean(process.env.NEXT_PUBLIC_BUSINESS_ADDRESS) ||
  "42, G2 Chanakya Pride, in front of Mahaveer Park, Indore, Madhya Pradesh - 452018, India";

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
