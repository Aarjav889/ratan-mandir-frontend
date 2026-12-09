/** @type {import('next').NextConfig} */

// The NestJS backend. Read at build time (rewrites are baked into the build),
// so set BACKEND_URL in the hosting environment before building.
const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";

const nextConfig = {
  reactStrictMode: true,
  images: {
    // Placeholder image domains can be added here once real product photography
    // is hosted (e.g. a CDN or Vercel Blob). Local /public paths need no entry.
    // Admin-uploaded images (products etc.) are stored on Cloudinary; the Vercel
    // Blob host is the optional fallback storage.
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  // Browser code calls relative /api/... URLs; proxy them to the backend so
  // cookies stay first-party (same origin) and no CORS setup is needed.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
};

module.exports = nextConfig;
