import { jwtVerify } from "jose";

// Verify-only. Sessions are issued by the backend (NestJS); the frontend
// middleware only needs to read them to redirect logged-out visitors.
// Needs the same SESSION_SECRET as the backend.

export type SessionRole = "admin" | "customer";

export async function verifySessionRole(token: string): Promise<SessionRole | null> {
  const raw = process.env.SESSION_SECRET;
  if (!raw) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(raw));
    if (payload.role === "admin" && typeof payload.adminId === "string") return "admin";
    if (payload.role === "customer" && typeof payload.customerId === "string") return "customer";
    return null;
  } catch {
    return null;
  }
}
