# Known Limitations & Future Enhancements

## External Integration Readiness vs. Implementation Completeness
The full RAVS TECH platform (frontend, 3D scenes, Innovation Lab, RAVS CONNECT, Enquiry Wizard, Notification Outbox, WhatsApp/Email Adapters, Webhooks, RAVS COMMAND Executive Dashboard, CRM, Quotations PDF, Projects, Tasks, Finance, Analytics, CMS, Settings, PostgreSQL/RLS Migration, and Automated Test Suite) is **implemented and verified locally**.

External live delivery requires valid production credentials:
1. **Supabase PostgreSQL & Auth**: In `local` mode, data persists to `.ravs-local-data/ravs-store.json` so the platform works immediately without cloud keys. Provisioning Supabase and running `001_initial_schema.sql` activates multi-user PostgreSQL + Realtime + MFA.
2. **Meta WhatsApp Business Cloud API**: In `local` mode, notifications execute through the explicitly labeled `local_test` adapter (never claiming live WhatsApp delivery). Configuring `WHATSAPP_*` variables and setting `NOTIFICATION_MODE=integration` or `production` activates real Meta Graph API calls.
3. **Transactional Email & Optional Gmail Sync**: Configuring `EMAIL_PROVIDER_API_KEY` and `EMAIL_FROM` activates live email delivery to `ravs.glob@gmail.com`. Inbound Gmail inbox sync requires separate Google Cloud OAuth verification.

## Governance Items Pending Founder Sign-Off
- **Executive Titles**: CSMO (RITHIK AR), CEMO (ABHINAV H), and CFOO (AKARSSH SL) are flagged as `titleApprovalPending: true` in centralized config (`/admin/settings`) pending final founder approval prior to public deployment.
- **Official Brand Assets**: Uses a clean typographic `RAVS TECH` wordmark and initials-based executive avatars until official logo artwork and executive photographs are supplied.
- **Production Domain**: Update `NEXT_PUBLIC_SITE_URL` to the final approved domain before public launch.

## Future Enhancements
- Distributed Redis/Upstash rate limiting for multi-region serverless scale.
- Scheduled background worker (Vercel Cron / Supabase Edge Function) for automatic exponential backoff retries of failed outbox notification jobs.
- Optional server-side LLM integration behind `RAVS INTELLIGENCE` with strict public-knowledge RAG and prompt-injection defenses.
- Progressive Web App (`manifest.json` + service worker) for convenient mobile access to RAVS COMMAND.
