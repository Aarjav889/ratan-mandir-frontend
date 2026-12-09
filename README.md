# Ratan Mandir — Storefront (Next.js)

The website and admin panel. It has no database access: pages and `/api/*` calls go to the separate
**ratan-mandir-backend** (NestJS) service via `BACKEND_URL` (see `next.config.js` rewrites).

## Run locally
```bash
cp .env.example .env     # BACKEND_URL=http://localhost:4000, same SESSION_SECRET as the backend
npm install
npm run dev              # http://localhost:3000   (start the backend too)
```
Browser requests appear as `localhost:3000/api/...`; Next forwards them to the backend, so cookies stay same-origin.

## Deploy (Vercel)
Import this repo in Vercel (root directory = the repo root). Environment variables:
`BACKEND_URL` (the Render URL, no trailing slash; read at build time), `NEXT_PUBLIC_SITE_URL`,
`SESSION_SECRET` (same as backend), `NEXT_PUBLIC_RAZORPAY_KEY_ID` (optional).
Deploy the backend first. Keep admin image uploads under about 4 MB (Vercel proxy body limit).
