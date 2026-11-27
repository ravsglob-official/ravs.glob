# Deployment & Supabase Production Guide

## 1. Supabase Setup
1. Create a Supabase project in your target region (e.g., `ap-south-1` Mumbai for Coimbatore latency).
2. Apply the relational PostgreSQL migration and Row-Level Security policies:
   ```sql
   -- Run supabase/migrations/001_initial_schema.sql in Supabase SQL Editor
   ```
3. In **Supabase Auth**, create two individual executive user accounts (one for CEO RAMKRISHNAMOORTHY KR, one for CTO SARVESH R), assign `app_metadata.role = "CEO"` / `"CTO"`, enroll MFA (TOTP), and insert their `user_id` into `public.user_roles`.
4. Confirm RLS is active on all 20 tables.

## 2. Hosting Deployment (Vercel)
1. Connect the Git repository to Vercel (do NOT deploy publicly without founder sign-off on CSMO/CEMO/CFOO titles and final approved domain).
2. Configure all environment variables from `.env.example` in Vercel Project Settings:
   - Set `NEXT_PUBLIC_SITE_URL` to your approved production domain (used for canonical URLs, sitemap, robots.txt and dashboard links).
   - Set `NOTIFICATION_MODE=production`.
   - Generate 64-char random hex secrets for `AUTH_SECRET` and `NOTIFICATION_WORKER_SECRET`.
3. Verify `/api/health` shows `configured` across Supabase, WhatsApp Cloud API, and Email Provider.
4. Run a controlled end-to-end integration test enquiry and verify:
   - Enquiry stored in PostgreSQL
   - CEO WhatsApp received alert
   - CTO WhatsApp received alert
   - `ravs.glob@gmail.com` received HTML notification email
   - Executive sign-in works for both CEO and CTO accounts with MFA
