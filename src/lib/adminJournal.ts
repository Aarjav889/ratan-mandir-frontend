// Admin-side Journal types (backend/src/journal/README.md). Browser code calls relative /api/... URLs.

export type DisplayStatus = "draft" | "published" | "scheduled";

export interface AdminCategory {
  id: string;
  slug: string;
  name: string;
  hidden: boolean;
  sortOrder: number;
  posts: number;
}

export interface AdminPostRow {
  id: string;
  slug: string;
  title: string;
  status: "DRAFT" | "PUBLISHED";
  displayStatus: DisplayStatus;
  publishedAt: string;
  updatedAt: string;
  category: { id: string; slug: string; name: string; hidden: boolean };
}

export interface AdminPostFull extends AdminPostRow {
  summary: string;
  body: string;
  categoryId: string;
  metaDescription: string;
  createdAt: string;
}

export const STATUS_LABEL: Record<DisplayStatus, string> = {
  draft: "Draft",
  published: "Published",
  scheduled: "Scheduled",
};

export async function readError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.error === "string") return body.error;
    if (Array.isArray(body?.error) && body.error[0]) return String(body.error[0]);
  } catch {
    /* ignore */
  }
  return fallback;
}
