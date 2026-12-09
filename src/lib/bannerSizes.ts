// Recommended image sizes for admin-managed banners. Shown in the admin forms
// and used to warn when an uploaded image has the wrong shape.
export interface BannerSize {
  width: number;
  height: number;
}

export const BANNER_SIZES = {
  heroDesktop: { width: 1920, height: 800 }, // 12:5, shown at >= 768px
  heroMobile: { width: 1080, height: 1350 }, // 4:5, shown below 768px
  categoryDesktop: { width: 1920, height: 400 }, // 24:5
  categoryMobile: { width: 1080, height: 540 }, // 2:1
} as const satisfies Record<string, BannerSize>;
