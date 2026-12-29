// Types and helpers for the Journal (blog). Shapes follow backend/src/journal/README.md.

export interface JournalCategory {
  slug: string;
  name: string;
}

export interface JournalPostCard {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  category: JournalCategory;
}

export interface JournalListResponse {
  latest: JournalPostCard | null;
  items: JournalPostCard[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface JournalPostFull {
  slug: string;
  title: string;
  summary: string;
  body: string;
  metaDescription: string;
  publishedAt: string;
  updatedAt: string;
  category: JournalCategory;
}

export interface JournalPostResponse {
  post: JournalPostFull;
  readNext: JournalPostCard[];
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "28 Dec 2026" (UTC, so server and browser always agree). */
export function formatJournalDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
