import Link from "next/link";
import { apiGet } from "@/lib/api";
import type { CategoryBannerDto } from "@/types/api";

/**
 * Admin-managed strip at the top of a category's shop pages. Renders nothing
 * when no active banner exists for the slug (or the banners API is down), so
 * pages look exactly as before until an admin adds one.
 */
export default async function CategoryBanner({ slug }: { slug: string }) {
  const banner = await apiGet<{ banner: CategoryBannerDto | null }>(`/banners/category/${encodeURIComponent(slug)}`)
    .then((r) => r.banner)
    .catch(() => null);
  if (!banner) return null;

  const content = (
    <div className="relative overflow-hidden rounded-card border border-line shadow-soft">
      <picture>
        <source media="(min-width: 768px)" srcSet={banner.desktopImageUrl} />
        {/* eslint-disable-next-line @next/next/no-img-element -- admin-uploaded external image, art-directed via <picture> */}
        <img
          src={banner.mobileImageUrl}
          alt={banner.altText}
          width={1080}
          height={540}
          className="aspect-[2/1] w-full object-cover md:aspect-[24/5]"
        />
      </picture>
    </div>
  );

  return (
    <div className="container-page pt-6">
      {banner.linkHref ? (
        <Link href={banner.linkHref} className="block">
          {content}
        </Link>
      ) : (
        content
      )}
    </div>
  );
}
