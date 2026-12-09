import { cookies } from "next/headers";

// Server-side only (server components / sitemap). Browser code keeps calling
// relative `/api/...` URLs, which next.config.js rewrites to the backend.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
  }
}

interface ApiGetOptions {
  /** Forward the admin session cookie (for admin-only endpoints). */
  admin?: boolean;
}

export async function apiGet<T>(path: string, options: ApiGetOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.admin) {
    const token = cookies().get("admin_session")?.value;
    if (token) headers.cookie = `admin_session=${token}`;
  }

  const res = await fetch(`${BACKEND_URL}/api${path}`, { cache: "no-store", headers });
  if (!res.ok) {
    throw new ApiError(res.status, `GET ${path} failed with ${res.status}`);
  }
  return (await res.json()) as T;
}

/** Like apiGet, but resolves to null on a 404 so pages can call notFound(). */
export async function apiGetOrNull<T>(path: string, options: ApiGetOptions = {}): Promise<T | null> {
  try {
    return await apiGet<T>(path, options);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
