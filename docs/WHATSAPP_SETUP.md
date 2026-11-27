# Official Meta WhatsApp Business Cloud API Setup Guide

RAVS TECH integrates exclusively with the **official Meta WhatsApp Business Cloud API** (`lib/whatsapp/client.ts`). Unofficial WhatsApp Web scrapers, browser redirects or automation hacks are never used.

## Prerequisites
1. A verified **Meta Business Portfolio** and **WhatsApp Business Account (WABA)**.
2. A registered business sender phone number connected to WhatsApp Cloud API.
3. A permanent **System User Access Token** with `whatsapp_business_messaging` permission.
4. Explicit opt-in from both internal executive recipients:
   - CEO — RAMKRISHNAMOORTHY KR (`CEO_WHATSAPP_NUMBER=+919003630276`)
   - CTO — SARVESH R (`CTO_WHATSAPP_NUMBER=+916385405671`)

## Approved Message Template
Create and get Meta approval for a Utility template named `ravs_new_enquiry_alert` (English `en`) with 7 body variables:

```text
RAVS TECH — NEW CLIENT ENQUIRY
Enquiry ID: {{1}}
Client: {{2}}
Project: {{3}}
Category: {{4}}
Budget: {{5}}
Deadline: {{6}}
Summary: {{7}}

Open RAVS Command to view complete client details.
```

> **Privacy Rule**: Do not include client email/phone or full sensitive documents in WhatsApp template alerts. Executives view complete details inside authenticated RAVS COMMAND.

## Environment Variables (Server-Side Only)
Set these in Vercel / hosting secrets (NEVER prefix with `NEXT_PUBLIC_`):
```env
NOTIFICATION_MODE=integration # or production
META_GRAPH_API_VERSION=v22.0
WHATSAPP_ACCESS_TOKEN=...
WHATSAPP_PHONE_NUMBER_ID=...
WHATSAPP_BUSINESS_ACCOUNT_ID=...
WHATSAPP_APP_SECRET=...
WHATSAPP_WEBHOOK_VERIFY_TOKEN=...
WHATSAPP_TEMPLATE_NAME=ravs_new_enquiry_alert
CEO_WHATSAPP_NUMBER=+919003630276
CTO_WHATSAPP_NUMBER=+916385405671
```

## Verified Webhook Setup
1. In Meta App Dashboard → WhatsApp → Configuration, set Callback URL to:
   `https://<your-approved-domain>/api/webhooks/whatsapp`
2. Set Verify Token to match `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
3. Subscribe to `messages` status events (`sent`, `delivered`, `read`, `failed`).
4. `app/api/webhooks/whatsapp/route.ts` verifies `X-Hub-Signature-256` using `WHATSAPP_APP_SECRET` before updating notification job states.
