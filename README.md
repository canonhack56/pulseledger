# PulseLedger
![MIT](https://img.shields.io/badge/license-MIT-green) ![Next.js 15](https://img.shields.io/badge/Next.js-15-black)

A revenue operations dashboard for South African SMEs: collections, quoting and market checks.

```mermaid
flowchart LR
  UI[Public MIT dashboard] -->|license key| API[Private Edge Function]
  API --> DB[(Supabase)]
  API --> LLM
  API --> C[Composio: Gmail, Sheets, Calendar, WhatsApp]
```

## 60-second quickstart
    npm install
    cp .env.example .env.local
    npm run dev

It starts in Sandbox Mode: no keys needed, nothing is sent.

| Feature | Community (free) | Pro Autonomous Engine |
|---|---|---|
| Dashboard and sample data | Yes | Yes |
| Live Gmail, Sheets, Calendar, WhatsApp | No | Yes |
| AI drafting, quoting, market radar | Simulated | Yes |

## [Deploy for Your Business / Get Pro Key](https://wa.me/27000000000?text=Hi%2C%20I%20want%20to%20activate%20PulseLedger%20Pro)

## Deploy
Import the repo into Vercel and add the variables from `.env.example`.

## What Pro does
- Reads your invoices from Google Sheets (tab `Invoices`).
- Drafts reminders into an approvals queue. Nothing sends until you approve.
- Scans your inbox for quote requests and checks your calendar.
- Sends the owner a weekly WhatsApp summary.

## Pro setup
The Pro engine is a separate private backend. Point `NEXT_PUBLIC_PRO_API_URL` and `NEXT_PUBLIC_BILLING_URL` at it and subscribe on `/pricing`.
