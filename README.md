# RAVS TECH

**Engineering Intelligence. Building Tomorrow.**  
*Five Minds. One Vision. · Innovate. Engineer. Transform.*  
Coimbatore, Tamil Nadu, India · [ravs.glob@gmail.com](mailto:ravs.glob@gmail.com)

---

## Overview

RAVS TECH is a full-stack interactive technology platform uniting:
- **Corporate Technology Website**: Cinematic dark engineering visual system, 3D RAVS Intelligence Core hero (with WebGL/reduced-motion fallback), 3D Technology Universe (10 domains + accessible 2D directory), 8 Solution Categories, 9-stage Project Development Process, and Five Co-Founder Leadership Network.
- **Interactive Project Portfolio**: 9 editable candidate engineering projects with honest status tracking, architectural breakdowns, disclaimers and search/domain filtering.
- **RAVS Innovation Lab**: 6 functioning client-side simulations (Neural Network Explorer, Smart City Control Centre, Industrial Machine Digital Twin, AI Decision Intelligence, Intelligent Cooling System, Brake Temperature Monitoring) all displaying the mandatory `SIMULATION — NOT LIVE TELEMETRY` banner.
- **RAVS CONNECT & RAVS INTELLIGENCE**: Unified floating client communication portal (`Talk to RAVS TECH`), 5-step Project Enquiry Wizard (INR budget default), dual-factor Secure Enquiry Tracker (`/track`), and verified rule-based assistant.
- **Transactional 3-Destination Notification Infrastructure**: Every submitted enquiry creates one database record, one shared conversation, and **three independent durable outbox notification jobs**:
  1. CEO WhatsApp — RAMKRISHNAMOORTHY KR (`CEO_WHATSAPP_NUMBER`)
  2. CTO WhatsApp — SARVESH R (`CTO_WHATSAPP_NUMBER`)
  3. Official Company Email (`COMPANY_EMAIL`)
- **RAVS COMMAND (`/admin`)**: Private executive dashboard restricted to individual CEO and CTO accounts with Overview, Shared Client Inbox, 12-stage CRM (Kanban + Table + CSV Export), Quotations (with branded PDF export), Projects & Weighted Milestones, Task Kanban, Private Financial Overview, Operational Analytics, Notification Centre, Website CMS, and Settings.

---

## Local Setup Instructions

### Prerequisites
- Node.js 20+ (tested on Node v24.16.0)
- npm 10+

### Quick Start
```bash
# 1. Install dependencies
npm install

# 2. Copy environment configuration
cp .env.example .env.local

# 3. Start development server (runs safely in local mode by default)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Local Development Mode Executive Sign-In (`/admin/login`)
In `NOTIFICATION_MODE=local`, two individual executive accounts are available for local testing (override via `DEV_CEO_PASSWORD` / `DEV_CTO_PASSWORD` in `.env.local`; disabled automatically when `NOTIFICATION_MODE=production`):
- **CEO (RAMKRISHNAMOORTHY KR)**: `ceo@ravstech.local` / `RAVS-CEO-Local#2026`
- **CTO (SARVESH R)**: `cto@ravstech.local` / `RAVS-CTO-Local#2026`

> **Production Note**: In `production` mode, local bootstrap credentials are disabled and authentication runs exclusively through Supabase Auth with MFA.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Production build check |
| `npm run start` | Start production server |
| `npm run typecheck` | Strict TypeScript verification (`tsc --noEmit`) |
| `npm run lint` | ESLint verification |
| `npm run test` | Run Vitest unit & integration suite |

---

## Documentation Index
- [WhatsApp Business Cloud API Setup](docs/WHATSAPP_SETUP.md)
- [Email & Gmail Notification Setup](docs/EMAIL_SETUP.md)
- [Deployment & Supabase Guide](docs/DEPLOYMENT.md)
- [Security & Privacy Checklist](docs/SECURITY_CHECKLIST.md)
- [Known Limitations & Future Enhancements](docs/KNOWN_LIMITATIONS.md)
- [Implementation Plan](docs/implementation_plan.md)
- [Development Progress Log](docs/PROGRESS.md)
