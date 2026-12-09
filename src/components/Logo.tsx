import Image from "next/image";

/**
 * The Ratan Mandir logo (public/images/logo.png — black artwork on a white
 * background). The white square is hidden with blend modes so it works without
 * a transparent file:
 *  - tone="light" (on ivory/white): multiply makes the white vanish.
 *  - tone="dark"  (on the maroon footer): invert flips the artwork to white and
 *    screen makes the (now black) square vanish.
 * Replace logo.png with a transparent PNG at any time; both tones keep working.
 */
export default function Logo({
  size = 56,
  tone = "light",
  priority = false,
  className = "",
}: {
  size?: number;
  tone?: "light" | "dark";
  priority?: boolean;
  className?: string;
}) {
  return (
    <Image
      src="/images/logo.png"
      alt="Ratan Mandir"
      width={size}
      height={size}
      priority={priority}
      className={`shrink-0 object-contain ${
        tone === "dark" ? "invert mix-blend-screen" : "mix-blend-multiply"
      } ${className}`}
    />
  );
}
