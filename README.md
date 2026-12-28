# SpendPort

**Cross-chain pay-to-card on Solana** powered by [Vibed Cards API](https://vibed.cards/developers/docs), [Circle CCTP V2](https://developers.circle.com/stablecoins/cctp-getting-started), [LI.FI](https://li.quest), and [Supabase](https://supabase.com).

Create one persistent virtual USD Mastercard (`Online` or `Tap-to-Pay` for Apple Pay / Google Pay) and get a permanent payment link (`/pay/[username]`). Clients or your own wallets can fund it from Tron USDT, Base, Arbitrum, or Polygon USDC—settling to Solana USDC with **$0 repeat card issuance fees**.

---

## Architecture Summary

- **Framework:** Next.js App Router (TypeScript, Tailwind CSS)
- **Database & Auth:** Supabase PostgreSQL with Row Level Security (`SELECT`-only for authenticated owners; server-side Service Role writes) and Supabase Realtime
- **Card Rail (`server-only`):** `src/lib/providers/vibed.ts` wrapping `https://vibed.cards/api/v1` (`POST /payments`, `Idempotency-Key`, `client_ref`, `GET /cards/{id}?reveal=true`, `wallet-code`, freeze/unfreeze/close, and sandbox simulators)
- **Webhooks:** `POST /api/webhooks/vibed` with raw-body (`await req.text()`) constant-time HMAC-SHA256 verification (`X-Vibed-Signature`) and atomic `vibed_event_id` deduplication
- **Cross-Chain Quotes (`server-only`):** `src/lib/quotes.ts` using keyless LI.FI (`https://li.quest/v1/quote`) or server-side Relay (`POST /quote/v3`)
- **On-Chain Testnet Bridge:** `src/lib/bridge-cctp.ts` using `@circle-fin/bridge-kit` (`CCTP V2` FAST mode with `useForwarder: true`) from Base Sepolia USDC to Solana Devnet USDC, verified server-side on Base Sepolia RPC via `viem`

---

## Environment Variables

| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anon/publishable key |
| `NEXT_PUBLIC_APP_URL` | Public | Deployed app URL (e.g. `https://spend-port.vercel.app`) |
| `NEXT_PUBLIC_SOLANA_DEVNET_RPC` | Public | Solana Devnet RPC (`https://api.devnet.solana.com`) |
| `NEXT_PUBLIC_BASE_SEPOLIA_RPC` | Public | Base Sepolia RPC (`https://sepolia.base.org`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase secret / `service_role` key |
| `VIBED_API_KEY` | Server-only | Vibed API key (`vbd_test_...` for sandbox) |
| `VIBED_API_BASE_URL` | Server-only | `https://vibed.cards/api/v1` |
| `VIBED_WEBHOOK_SECRET` | Server-only | Vibed webhook HMAC signing secret (`whsec_...`) |
| `RELAY_API_KEY` | Server-only (Optional) | Relay API key; omit to use keyless LI.FI quotes |

---

## 60-Second Judge Test Script

1. **Landing & Live Quote (`/`)**
   - Pick **Tron USDT** or **Base USDC** in the **Live Cross-Chain Quote** widget and enter `$100` to verify live Solana USDC conversion.
   - Click **Instant Judge / Voter Demo** (1-click demo session, no email signup needed).
2. **Onboarding (`/onboarding`)**
   - Claim a handle (e.g. `judge_demo`), select **Online Card** (or **Tap-to-Pay** with E.164 phone), and click **Create My SpendPort Card**.
3. **Cross-Chain Deposit (`/dashboard` or `/pay/[username]`)**
   - Open your `/pay/[username]` link in an incognito tab (or click **Fund My Card** on `/dashboard`).
   - Run an **Instant Sandbox Deposit** (e.g. `$25` from Base USDC) — confirm the immediate **Payment Settled** receipt screen appears to prevent duplicate clicks.
   - *(Optional On-Chain Proof)* Switch to **Real On-Chain Testnet (CCTP V2)** with Base Sepolia ETH + USDC from `https://faucet.circle.com` to execute a real CCTP V2 FAST transfer and view clickable BaseScan / Solana Devnet Explorer links in **Activity**.
4. **Card Controls, Spend Simulation & Verified Webhooks (`/dashboard`)**
   - If the card is `activation_pending`, click **Activate Card** in **Sandbox Controls**.
   - Click **Reveal Details** to fetch ephemeral PAN/CVV/expiry (`Cache-Control: no-store`, auto-masks in 30s).
   - Click **Simulate $15.00 Spotify (Approve)** and **Simulate $500.00 (Decline)** and verify both appear in **Activity**.
   - Click **Webhooks (N)** in the header to inspect live `HMAC-SHA256 Verified` webhook payloads.

---

## Local Development

```bash
npm install
npm run dev
```
