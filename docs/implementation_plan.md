# RAVS TECH — Implementation Plan

## Scope & Branding
- Strictly branded as **RAVS TECH** ("Engineering Intelligence. Building Tomorrow." / "Five Minds. One Vision." / "Innovate. Engineer. Transform.").
- Location: Coimbatore, Tamil Nadu, India. Official Email: `ravs.glob@gmail.com`.
- Zero fabricated credentials, certifications, awards, partnerships, testimonials, revenue figures, or completion stats.
- Five equal-prominence co-founders (CEO, CTO, CSMO, CEMO, CFOO) with initials-based avatars; CSMO/CEMO/CFOO marked as pending final founder approval in centralized config.

## Architecture Summary
- **Frontend**: Next.js 15 App Router, React 19, TypeScript strict mode, Tailwind CSS v4, Framer Motion, GSAP ScrollTrigger, Lucide Icons, Recharts.
- **3D / WebGL**: Three.js, React Three Fiber, React Three Drei, custom procedural geometry & GLSL-inspired shaders, WebGL fallback, adaptive particle budgets, hidden-tab suspension, reduced-motion support.
- **Backend**: Next.js Route Handlers, Zod validation, transactional PostgreSQL schema (`supabase/migrations/001_initial_schema.sql`) with Row-Level Security (RLS) + dual-mode repository adapter (Supabase PostgreSQL when configured, durable transactional local file store in `.ravs-local-data/` in `local` development mode).
- **Communication & Notifications**:
  - Unified **RAVS CONNECT** widget + 5-step Project Enquiry Wizard + **RAVS INTELLIGENCE** rule-based assistant.
  - Every submitted enquiry generates one unique ID (`RAVS-YYYY-NNNN`), one revocable tracking token, one shared conversation, and **three independent durable notification jobs** (CEO WhatsApp, CTO WhatsApp, Company Email).
  - Official Meta WhatsApp Business Cloud API adapter + verified HMAC-SHA256 webhook handler (`/api/webhooks/whatsapp`) + Email delivery adapter + webhook handler (`/api/webhooks/email`) + explicitly labeled local test provider (never falsely claims live delivery).
- **Executive Platform (`RAVS COMMAND` at `/admin`)**:
  - Server-side authentication & RBAC for individual CEO and CTO accounts (Supabase Auth in production, scrypt-hashed per-executive accounts with signed HTTP-only sessions in local mode).
  - Modules: Overview, Shared Client Inbox, Enquiries CRM (Kanban + Table), Quotations (with PDF export), Projects & Milestones, Tasks Kanban, Private Finance Overview, Analytics, Notification Centre, Content Management, Settings.

## Phased Delivery
- Phase 0–1: Workspace audit, Git baseline, Next.js + Tailwind + Design Tokens + Centralized Company Config + Navigation & Footer.
- Phase 2–3: Cinematic Intro, 3D RAVS Intelligence Core Homepage, Corporate Pages (About, Technologies 3D Universe, Solutions, Leadership 3D Network, Contact, Privacy, Terms, 404).
- Phase 4: Interactive Project Portfolio (9 projects) & RAVS Innovation Lab (6 interactive simulations with mandatory disclaimer).
- Phase 5–6: RAVS CONNECT, 5-Step Enquiry Wizard, Secure Tracking (`/track`), RAVS INTELLIGENCE assistant, Database Migrations, Outbox Notification Engine, WhatsApp & Email Adapters & Webhooks.
- Phase 7–9: RAVS COMMAND Private Executive Dashboard, Shared Inbox, 12-stage CRM, Quotations + PDF, Projects & Tasks, Private Finance, Analytics, Notification Centre, CMS, Settings.
- Phase 10–11: Security hardening, SEO (`sitemap.ts`, `robots.ts`, JSON-LD), Vitest suite, TypeScript/ESLint/Build checks, Browser verification, Documentation.
