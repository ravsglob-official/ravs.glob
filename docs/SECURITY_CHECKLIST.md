# RAVS TECH — Security & Privacy Checklist

- [x] **No Public Exposure of Executive WhatsApp Numbers**: `+919003630276` and `+916385405671` exist exclusively in protected server-side environment variables and are masked in dashboard views.
- [x] **Strict Brand Integrity & Anti-Fabrication**: Zero invented registrations, awards, testimonials, employee counts, certifications or revenue numbers; branded strictly as RAVS TECH across all code, routes, UI and documentation.
- [x] **Private Executive Dashboard Authentication**: Server-side session verification on every `/admin/*` page and `/api/admin/*` route; individual CEO and CTO accounts; signed HTTP-only `SameSite=Lax` cookies; Supabase Auth + MFA support for production.
- [x] **Search Engine Exclusion**: `robots.ts` disallows `/admin` and `/api/admin/`, `app/admin/layout.tsx` sets `noindex, nofollow`, and `next.config.ts` sets `X-Robots-Tag: noindex, nofollow, noarchive` + `Cache-Control: no-store`.
- [x] **PostgreSQL Row-Level Security (RLS)**: `supabase/migrations/001_initial_schema.sql` enables RLS across all 20 tables with strict `is_authorized_executive()` policies.
- [x] **Dual-Factor Client Tracking**: Reference ID alone never grants access to private client enquiries — both `referenceId` and SHA-256-verified revocable `trackingToken` are required.
- [x] **Input Validation & Spam Protection**: Zod schemas on all public & admin APIs, honeypot field, sliding-window rate limiting, CR/LF email header sanitization, HTML escaping.
- [x] **Verified Webhooks**: HMAC-SHA256 verification on `/api/webhooks/whatsapp` (`X-Hub-Signature-256`) and `/api/webhooks/email`.
- [x] **Security Headers & CSP**: Strict CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS in `next.config.ts`.
- [x] **Simulation & Prototype Disclaimers**: All 6 Innovation Lab simulations display `SIMULATION — NOT LIVE TELEMETRY`; automotive brake prototype, projector hardware attribution, industrial concepts and academic integrity policies are explicitly stated.
