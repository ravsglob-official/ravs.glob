# Email & Gmail Notification Setup Guide

RAVS TECH dispatches an independent official company email notification (`[RAVS TECH] New Client Enquiry — {enquiryId}`) to `ravs.glob@gmail.com` for every submitted website enquiry.

## Recommended Transactional Provider (Resend)
1. Create an account at a transactional email provider (adapter ready for Resend API in `lib/email/client.ts`).
2. Verify your sending domain (SPF, DKIM, DMARC) — e.g., `notifications@ravstech.in`.
3. Configure server-side environment variables:
```env
COMPANY_EMAIL=ravs.glob@gmail.com
EMAIL_PROVIDER=resend
EMAIL_PROVIDER_API_KEY=re_xxxxxxxxx
EMAIL_FROM=RAVS TECH <notifications@ravstech.in>
EMAIL_WEBHOOK_SECRET=replace-with-webhook-signing-secret
```
4. Register the webhook endpoint `https://<your-approved-domain>/api/webhooks/email` to receive verified `email.sent`, `email.delivered`, `email.opened` and `email.bounced` events.

## Direct Email vs. Website Enquiry Policy
- `ravs.glob@gmail.com` is publicly displayed as an alternative contact channel.
- Direct emails sent by clients to `ravs.glob@gmail.com` do **not** automatically trigger the RAVS CONNECT enquiry workflow unless optional Gmail OAuth inbox synchronization is explicitly authorized, configured with loop prevention, and verified.
- Never store or expose raw Gmail passwords or OAuth refresh tokens in frontend code or Git.
