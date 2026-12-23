import { redirect } from "next/navigation";

// Login is now a one-time code (WhatsApp or email); there are no passwords to create or reset.
export default function Page({ searchParams }: { searchParams: { next?: string } }) {
  redirect(searchParams.next ? `/account/login?next=${encodeURIComponent(searchParams.next)}` : "/account/login");
}
