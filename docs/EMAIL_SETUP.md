# Email & Gmail Notification Setup Guide

RAVS TECH dispatches an independent official company email notification (`[RAVS TECH] New Client Enquiry — {enquiryId}`) to `ravs.glob@gmail.com` for every submitted website enquiry.

---

## Option A: Direct Gmail SMTP with Google App Password (Fastest — No Custom Domain Needed)

1. Sign in to the Google account `ravs.glob@gmail.com`.
2. Ensure **2-Step Verification** is turned on in [Google Account Security](https://myaccount.google.com/security).
3. Open [Google App Passwords](https://myaccount.google.com/apppasswords), create an app password named `RAVS TECH Website`, and copy the 16-character password.
4. Add these server-side variables to `.env.local` (never commit `.env.local`):
```env
NOTIFICATION_MODE=integration
COMPANY_EMAIL=ravs.glob@gmail.com
EMAIL_PROVIDER=gmail_smtp
GMAIL_SMTP_USER=ravs.glob@gmail.com
GMAIL_SMTP_APP_PASSWORD=xxxx xxxx xxxx xxxx
EMAIL_FROM=RAVS TECH <ravs.glob@gmail.com>
```
5. Restart the Next.js server (`npm run build && npm run start` or `npm run dev`).

---

## Option B: Transactional Email Provider (Resend — Recommended for Custom Production Domain)
1. Create an account on Resend and verify your sending domain (SPF, DKIM, DMARC) — e.g., `notifications@ravstech.in`.
2. Configure server-side environment variables:
```env
NOTIFICATION_MODE=production
COMPANY_EMAIL=ravs.glob@gmail.com
EMAIL_PROVIDER=resend
EMAIL_PROVIDER_API_KEY=re_xxxxxxxxx
EMAIL_FROM=RAVS TECH <notifications@ravstech.in>
EMAIL_WEBHOOK_SECRET=replace-with-webhook-signing-secret
```
3. Register the webhook endpoint `https://<your-approved-domain>/api/webhooks/email` to receive verified `email.sent`, `email.delivered`, `email.opened` and `email.bounced` events.

---

## Direct Email vs. Website Enquiry Policy
- `ravs.glob@gmail.com` is publicly displayed as an alternative contact channel.
- Direct emails sent by clients to `ravs.glob@gmail.com` do **not** automatically trigger the RAVS CONNECT enquiry workflow unless optional Gmail OAuth inbox synchronization is explicitly authorized, configured with loop prevention, and verified.
- Never store or expose raw Gmail passwords, App Passwords, or OAuth refresh tokens in frontend code or Git.
