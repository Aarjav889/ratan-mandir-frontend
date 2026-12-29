import type { ProductCardData } from "@/components/ProductCard";

export type CategoryType =
  | "RUDRAKSHA"
  | "GEMSTONE"
  | "ENERGY_STONE"
  | "SPIRITUAL_JEWELLERY"
  | "KARUNGALI"
  | "VASTU"
  | "ZODIAC"
  | "GIFT_HAMPER"
  | "CUSTOM";

export interface MenuPreviewProduct {
  slug: string;
  name: string;
  image: string;
}
export type MegaMenuPreview = Record<string, MenuPreviewProduct[]>;

export interface ReviewDto {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
}

export interface VarietyDto {
  slug: string;
  label: string;
  description: string;
}

export interface MukhiInfoDto {
  id: string;
  mukhiNumber: number;
  deity: string;
  significance: string;
}

export interface HomeData {
  bestsellers: ProductCardData[];
  newArrivals: ProductCardData[];
  testimonials: ReviewDto[];
}

export interface ProductDetailDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  basePrice: string;
  mrp: string | null;
  categoryType: CategoryType;
  mukhiNumber: number | null;
  gemstoneName: string | null;
  howToWear?: string | null;
  benefits?: string | null;
  certificateInfo?: string | null;
  certificateImageUrl?: string | null;
  seeks?: string[];
  origin: string | null;
  isCertified: boolean;
  badge: string | null;
  images: { url: string; altText: string }[];
  variants: { id: string; label: string; priceOverride: string | null; stock: number }[];
  reviews: ReviewDto[];
}

export interface ProductPageData {
  product: ProductDetailDto;
  related: ProductCardData[];
}

export interface VarietyPageData {
  variety: VarietyDto;
  siblings: VarietyDto[];
  products: ProductCardData[];
  availableSeeks: string[];
}

export interface DashboardData {
  totalProducts: number;
  activeProducts: number;
  inactiveProducts: number;
  totalOrders: number;
  pendingOrders: number;
  lowStockVariants: number;
  revenue: string;
  period: DashboardPeriod;
  stats: Record<"revenue" | "orders" | "avgOrder" | "newCustomers", DashboardStat>;
  revenueTrend: { current: number[]; previous: number[]; startsAt: string };
  statusCounts: Record<"DELIVERED" | "SHIPPED" | "PAID" | "PENDING" | "CANCELLED", number>;
  needsAction: {
    toShip: number;
    oldestToShipDays: number;
    pendingPayments: number;
    pendingValue: number;
    lowStock: number;
    soldOut: number;
    missingInvoices: number;
  };
  salesByCategory: { category: string; total: number }[];
  bestSellers: { name: string; sold: number; revenue: number }[];
  latestOrders: {
    id: string;
    orderNumber: number;
    customer: string;
    items: string;
    amount: number;
    status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  }[];
}

export type DashboardPeriod = "today" | "7d" | "30d" | "year";

export interface DashboardStat {
  value: number;
  /** Percent change vs the previous period; null when there is no previous data. */
  delta: number | null;
  series: number[];
}

export interface SitemapData {
  products: { slug: string; updatedAt: string }[];
  mukhiNumbers: number[];
  rudrakshaVarietySlugs: string[];
  categoryVarieties: { category: string; slug: string }[];
}

export interface HeroSlideDto {
  id: string;
  position: number;
  isActive: boolean;
  desktopImageUrl: string | null;
  mobileImageUrl: string | null;
  altText: string;
  theme: "LIGHT" | "DARK";
  textAlign: "LEFT" | "CENTER" | "RIGHT";
  eyebrow: string | null;
  heading: string;
  subtext: string | null;
  primaryLabel: string | null;
  primaryHref: string | null;
  secondaryLabel: string | null;
  secondaryHref: string | null;
}

export interface CategoryBannerDto {
  id: string;
  categorySlug: string;
  isActive: boolean;
  desktopImageUrl: string;
  mobileImageUrl: string;
  altText: string;
  heading: string | null;
  subtext: string | null;
  linkHref: string | null;
}

export interface AnnouncementDto {
  enabled: boolean;
  messages: string[];
}

export type CategoryStatus = "LIVE" | "COMING_SOON" | "INACTIVE";

export interface AdminBuiltInCategory {
  kind: "builtin";
  type: string;
  name: string;
  description: string;
  status: CategoryStatus;
  sortOrder: number;
  subCategories: number;
  products: number;
}

export interface AdminCustomCategoryRow {
  kind: "custom";
  id: string;
  slug: string;
  name: string;
  description: string;
  status: CategoryStatus;
  sortOrder: number;
  subCategories: number;
  products: number;
}

export type AdminCategoryRow = AdminBuiltInCategory | AdminCustomCategoryRow;

export interface SubCategoryDto {
  id: string;
  slug: string;
  name: string;
  status: CategoryStatus;
  sortOrder: number;
  products: number;
}

export interface CustomCategoryDetail {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: CategoryStatus;
  sortOrder: number;
  products: number;
  subCategories: SubCategoryDto[];
}

export interface CategoryStatusResponse {
  statuses: Record<string, CategoryStatus>;
  custom: {
    slug: string;
    name: string;
    description: string;
    status: CategoryStatus;
    href: string;
    subItems: { label: string; href: string }[];
  }[];
}

export interface CustomCategoryPageData {
  category: { slug: string; name: string; description: string };
  subCategories: { slug: string; label: string }[];
  activeSub: string | null;
  products: ProductCardData[];
  availableSeeks: string[];
}

/** GET /catalog/categories/:category — all products of a built-in category. */
export interface CategoryLandingData {
  category: { slug: string; label: string };
  siblings: { slug: string; label: string; description?: string }[];
  products: import("@/components/ProductCard").ProductCardData[];
  availableSeeks: string[];
}
