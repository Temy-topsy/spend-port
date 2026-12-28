# SpendPort: Product Requirements Document (PRD)

> **Instructions for AI Coding Agents (Antigravity, Codex, Cursor, Claude):**
> Read this entire document before writing code. Do not invent features outside the defined scope. Before implementing any Vibed Cards API call, fetch and verify the exact request/response schemas from `https://vibed.cards/llms.txt` and `https://vibed.cards/openapi.json`. Never mock Vibed API responses or webhook signatures; every sandbox flow must execute against real Vibed Sandbox endpoints (`vbd_test_`) and verify real HMAC-SHA256 webhooks.

---

## 1. Project Overview

### 1.1 Product Summary
**SpendPort** is a cross-chain pay-to-card web application built on Solana and the Vibed white-label Cards API for the **Vibed $25,000 Solana Hackathon** (Target Track: **Bring Users to Solana**; Secondary Track: **Community Choice**).

SpendPort lets freelancers, remote workers, and crypto earners create one virtual USD Mastercard (either an email-only online card or an Apple Pay / Google Pay card) and receive a permanent personal payment link (`spendport.app/pay/[username]`). Users can share that link with clients to get paid directly onto their card, or use it themselves to fund their own card from Tron USDT or EVM USDC (Base, Arbitrum, Polygon) without needing a Solana wallet or holding SOL for gas.

### 1.2 The Problem
1. **Fragmented stablecoin payouts:** Freelancers and crypto earners frequently hold or receive Tron USDT and EVM USDC (Base, Arbitrum, Polygon), but spending it in daily life requires manual bridges, risky P2P off-ramps, or unreliable local cards.
2. **Vibed's Solana-only deposit barrier:** Vibed natively settles deposits on Solana (`vibed.cards/docs`), meaning users holding funds on EVM chains or Tron face friction (and risk of lost funds if sent on unsupported networks) before they can load a virtual card.
3. **One-time vs. recurring unit economics:** Issuing a new card per payment burns card issuance fees (`$20.10` for standard cards per `GET /api/v1/pricing`, or lower for online cards). SpendPort solves this by issuing **one persistent card per user** and reloading that exact card on every subsequent cross-chain payment with zero repeat issuance cost.

### 1.3 Hackathon Constraints & Judging Alignment
* **Dates:** Applications close December 31, 2026. Building, live product submissions, and voting end January 7, 2027.
* **Testnet / Sandbox Mandate:** The hackathon deployment runs 100% on testnet and Vibed Sandbox (`$0` real funds required), architected behind clean service abstractions so production deployment only requires swapping environment keys (`vbd_test_` to `vbd_live_`) and enabling mainnet routing.
* **Radical Transparency Rule:** Never disguise simulated sandbox actions as mainnet transfers. Present two clearly labeled funding modes on the checkout page that converge into the exact same server-side Vibed Cards API pipeline.
* **Judging Criteria Mapping:**
  1. **Real Users & Usage:** Public live metrics counter (cards issued in sandbox, cross-chain routes processed, verified webhooks ingested) plus frictionless onboarding so 50+ testers can run the full loop before January 7.
  2. **Depth of Vibed Usage:** Full integration of both `online` and `standard` card types, `POST /payments`, `Idempotency-Key` headers, `client_ref` mapping, `GET /cards/{id}?reveal=true`, `POST /cards/{id}/wallet-code`, card freeze/close, live HMAC-SHA256 webhook verification, and official sandbox simulators.
  3. **Use of Solana:** Solana USDC settlement layer, real Base Sepolia to Solana Devnet bridging via Circle CCTP V2 (`@circle-fin/bridge-kit`) with verifiable Solana Explorer hashes, and support for existing Solana tokens (USDC, SOL, BONK) as funding options (satisfying Vibed's "Bring an existing token" path at `$0` launch cost).
  4. **Product Quality & Originality:** Minimal, bank-grade UI with zero AI clutter and a dual-purpose model (self-serve Tron/EVM top-up + shareable client pay-to-card links).

### 1.4 Strict Out-of-Scope Boundaries (Do Not Build)
Do NOT add any of the following:
* Vibed white-label Telegram card bot.
* Vibed white-label trading terminal or profit auto-sweeping.
* Launching a new token on the Vibed launchpad.
* Custom escrow smart contracts or custodial hot wallets holding user funds.
* KYC/AML verification modules or AI agent spend-guard modules.
* Multi-currency fiat bank withdrawals.

---

## 2. Design Philosophy

SpendPort must look and feel like a real, high-craft financial utility (inspired by Stripe Checkout, Mercury, and Linear), **never like a generic AI-generated Web3 template**.

### 2.1 Anti-Slop Rules (Hard Constraints)
* **No dark-mode neon cliches:** Do NOT use purple/cyan gradient hero text, glowing neon borders, floating 3D crypto coins, glassmorphism blur cards over mesh blobs, or Matrix-style dark backgrounds.
* **Light-first financial clarity:** Default to a crisp, sunlit neutral canvas (`#FAFAFA` background, `#FFFFFF` elevated surfaces, `#0A0A0A` primary ink). Financial software communicates trust through restraint, contrast, and alignment.
* **Generous whitespace:** Every screen should breathe. Limit each viewport to one primary action. Do not cram 8 stat cards onto a dashboard.
* **Honest states over fake polish:** Show real technical states (`waiting`, `activation_pending`, `active`, `signature_verified`) using understated monospace pills and clean status dots rather than loud banners.
* **Tabular numbers everywhere:** Every dollar balance, fee breakdown, chain quote, card number, and timestamp MUST use `font-variant-numeric: tabular-nums` so numbers align cleanly and never jitter during updates.
* **Zero decorative copy:** Replace vague marketing fluff ("Revolutionizing the future of decentralized spending") with concrete functional copy ("Send Tron USDT or Base USDC. Lands on your Solana virtual card.").

---

## 3. Design System

### 3.1 Color Tokens (CSS Variables / Tailwind Config)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#FAFAFA` | Main page background |
| `--bg-surface` | `#FFFFFF` | Primary containers, checkout sheet, table backgrounds |
| `--bg-subtle` | `#F4F4F5` | Secondary pills, inactive segmented controls, code panels |
| `--border-default` | `#E4E4E7` | Hairline 1px structural borders (`border-zinc-200`) |
| `--border-strong` | `#D4D4D8` | Input focus-hover states, dividers |
| `--text-primary` | `#09090B` | Headings, balances, primary labels |
| `--text-secondary` | `#52525B` | Descriptions, metadata, fee breakdowns |
| `--text-muted` | `#A1A1AA` | Placeholders, timestamps |
| `--accent-primary` | `#111827` | Primary CTA buttons (high-contrast obsidian black with `#FFFFFF` text) |
| `--accent-hover` | `#27272A` | Hover state for primary buttons |
| `--status-success` | `#059669` | Verified webhooks, active card dot, approved transactions (`#ECFDF5` soft bg) |
| `--status-warning` | `#D97706` | `activation_pending`, sandbox environment badge (`#FFFBEB` soft bg) |
| `--status-error` | `#DC2626` | Declined transactions, invalid signature, errors (`#FEF2F2` soft bg) |
| `--card-obsidian` | `#121316` | Virtual Mastercard surface (matte dark charcoal with subtle hairline metallic border, zero neon glow) |

### 3.2 Typography
* **Primary UI Font:** `Inter` or `Geist Sans` (clean geometric sans-serif).
* **Monospace Font:** `JetBrains Mono` or `Geist Mono` (strictly for card numbers, CVV, transaction hashes, Solana addresses, webhook JSON payloads, and `X-Vibed-Signature` digests).
* **Type Scale:**
  * Page Title: `28px` to `32px`, `font-semibold`, `tracking-[-0.02em]`.
  * Balance Display: `36px` to `40px`, `font-semibold`, `tracking-[-0.03em]`, `tabular-nums`.
  * Section Heading: `16px`, `font-medium`, `text-zinc-900`.
  * Body / Form Labels: `14px`, `leading-relaxed`.
  * Technical Metadata / Badges: `12px`, `font-mono`.

### 3.3 Spacing, Radii & Elevation
* **Grid & Widths:** Max content width `1040px` for the dashboard; centered `460px` single-column sheet for the public `/pay/[username]` checkout page.
* **Border Radius:** `12px` (`rounded-xl`) for major containers and the virtual card; `8px` (`rounded-lg`) for inputs and buttons; `9999px` (`rounded-full`) for status pills only.
* **Elevation:** Avoid heavy drop shadows. Use `1px solid #E4E4E7` borders and at most a hairline shadow (`0 1px 2px rgba(0,0,0,0.04)`) on primary cards and checkout sheets.
* **Mobile First:** All interactive controls must have at least `44px` tap height so voters opening links from X or WhatsApp can complete the entire flow one-handed.

---

## 4. Components

Build modular, reusable React components under `src/components/`:

1. **`TopNav`**: Minimal header with SpendPort wordmark, a subtle `SANDBOX / TESTNET` indicator pill, live platform counter pill (e.g., `42 cards issued`), and clean auth/dashboard links.
2. **`VirtualCardDisplay`**: Realistic 1.586:1 aspect-ratio matte charcoal Mastercard visual displaying last 4 digits, cardholder label, status badge (`issuing`, `activation_pending`, `active`, `frozen`, `closed`), card tier tag (`Online` vs. `Tap-to-Pay`), and live balance. Includes a one-click **"Reveal Details"** toggle (`GET /api/cards/[id]?reveal=true`) that fetches PAN/CVV/billing address on demand without logging them, plus copy buttons.
3. **`CardTierSelector`**: Clean two-option radio card during onboarding:
   * **Online Card (`type: "online"`)**: Email only, no phone number required, ideal for SaaS and online checkout.
   * **Tap-to-Pay Card (`type: "standard"`)**: Requires international phone number, Apple Pay and Google Pay ready.
4. **`CrossChainPaySheet`** (Used on `/pay/[username]` and in the user's "Fund My Card" modal):
   * **Mode Toggle (Segmented Control):**
     * `Instant Sandbox Deposit` (Default, zero-friction testing with live cross-chain quotes).
     * `Real On-Chain Testnet` (Live Base Sepolia USDC to Solana Devnet via Circle CCTP V2).
   * **Asset & Chain Picker:** Tron (USDT), Base (USDC), Arbitrum (USDC), Polygon (USDC), plus existing Solana tokens (USDC, SOL, BONK).
   * **Amount Input:** Enforces `$10` minimum on first card funding and `$9` minimum on repeat top-ups with inline validation.
   * **Live Quote Breakdown:** Displays live cross-chain bridge fee, estimated arrival time, destination Solana USDC amount, and transparent SpendPort/Vibed fee breakdown.
   * **Action Button:** Executes either the server-side Sandbox payment pipeline or the client-signed Circle CCTP V2 bridge flow.
5. **`PayLinkShareCard`**: Displays the user's permanent URL (`https://[domain]/pay/[username]`) with 1-click Copy Link, Share to X/WhatsApp, and a button to preview their public checkout page.
6. **`SandboxControlBar`** (Visible on Dashboard in Sandbox Mode):
   * **"Activate Card"** button (`POST /sandbox/cards/{id}/activate`) if `activation_pending` is true.
   * **"Simulate Purchase"** dropdown/buttons (`POST /sandbox/cards/{id}/transactions`) with presets like `$15.00 Spotify (Approve)` and `$500.00 Over-Limit (Decline)`.
   * **"Get Apple/Google Pay Code"** button (`POST /cards/{id}/wallet-code`).
   * **"Freeze / Close Card"** controls.
   * **"Judge Reset"** button (`POST /sandbox/reset` or session reset) to let judges replay from a clean state.
7. **`ActivityFeed`**: Chronological ledger of cross-chain deposits, card top-ups, purchases, declines (with exact decline reason), and refunds, showing clickable BaseScan / Solana Devnet Explorer links when funded via On-Chain Testnet mode.
8. **`WebhookInspectorDrawer`**: Slide-over drawer (accessible from a subtle `"Webhooks (N)"` button in the dashboard header) displaying live ingested Vibed webhook events (`payment.completed`, `card.issued`, `topup.completed`, `card.transaction`, `card.otp`), timestamp, HTTP status, green **`HMAC-SHA256 Verified`** badge (`X-Vibed-Signature`), and expandable formatted JSON payload.
9. **`JudgeWalkthroughBanner`**: Collapsible 3-step checklist strip at the top of the dashboard ("1. Copy or open your pay link -> 2. Run a cross-chain deposit -> 3. Activate card & simulate a purchase while watching verified webhooks") so judges and voters finish the core loop in under 60 seconds.

---

## 5. Information Architecture

### 5.1 Route Map
| Route | Access | Purpose |
| :--- | :--- | :--- |
| `/` | Public | Focused landing page: value proposition, live interactive cross-chain quote preview, live sandbox platform stats, and 1-click "Create Your SpendPort Card" / "Try Sandbox Demo" entry points. |
| `/auth` | Public | Passwordless Email / Magic Link login via Supabase Auth (plus a 1-click "Continue as Demo User" option for instant voter/judge exploration). |
| `/onboarding` | Authenticated (no card yet) | 2-step setup: claim unique `@username` for permanent pay link + choose card tier (`Online` vs. `Tap-to-Pay`, capturing phone number only if `standard` is selected). |
| `/dashboard` | Authenticated | Main control center: `VirtualCardDisplay`, `PayLinkShareCard`, `Fund My Card` trigger, `SandboxControlBar`, `ActivityFeed`, and `WebhookInspectorDrawer`. |
| `/pay/[username]` | Public | Shareable cross-chain checkout page for clients or self-funding. Works with zero login required. Hosts `CrossChainPaySheet` with both Instant Sandbox and Real Testnet modes, plus live status tracker (`Quoted -> Bridged to Solana -> Vibed Payment Settled -> Card Funded`). |

### 5.2 Core User Flows
* **Flow A (Earner Setup & Self-Serve Top-Up):** `/` -> Sign in -> Claim `@username` & select `Online` or `Tap-to-Pay` card -> Land on `/dashboard` -> Click `Fund My Card` -> Pick Tron USDT or Base USDC -> Run deposit -> Watch webhook update balance -> Activate card -> Reveal card details -> Simulate a `$15` purchase and a `$500` decline.
* **Flow B (Client Pay-to-Card Link):** Earner copies `/pay/topsy` -> Client or friend opens `/pay/topsy` on mobile -> Picks chain (e.g., Base USDC) -> Uses either `Instant Sandbox Deposit` (1 click) or `Real On-Chain Testnet` (MetaMask Base Sepolia -> Solana Devnet CCTP V2) -> Payment settles to Solana USDC and triggers Vibed `POST /payments` -> Earner's dashboard updates in real time.

---

## 6. Architecture

### 6.1 Technology Stack (100% Free Tier for Hackathon)
* **Framework:** Next.js (App Router) + React + TypeScript + Tailwind CSS.
* **Database & Auth:** Supabase (PostgreSQL, Supabase Auth, Supabase Realtime for live dashboard updates when webhooks land).
* **IDE & Backend Automation:** Google Antigravity IDE with the official Supabase Plugin (`agy plugin install supabase@antigravity-plugins-partners`) for MCP schema migrations, RLS advisors, and log inspection, plus Solana Agent Setup (`https://solana.com/developers/docs/intro/agent-setup.md`).
* **Card Rail:** Vibed Cards API (`https://vibed.cards/api/v1`) via `VIBED_API_KEY` (`vbd_test_...` for hackathon; `vbd_live_...` for production) and `VIBED_WEBHOOK_SECRET`.
* **Cross-Chain Quote Engine (Instant Mode & Mainnet Rail):**
  * **Primary Option A (Zero API Key):** LI.FI API (`https://li.quest/v1/quote`) for live Tron/EVM-to-Solana USDC routing quotes.
  * **Primary Option B (With Free API Key):** Relay Protocol API (`POST https://api.relay.link/quote/v3`) called strictly server-side with `x-api-key: process.env.RELAY_API_KEY` (never client-side, or it returns `401 UNAUTHORIZED_QUOTE`).
* **Real On-Chain Testnet Bridge (Judge Proof Mode):** Circle Bridge Kit (`@circle-fin/bridge-kit`, `@circle-fin/adapter-viem-v2`, `@circle-fin/adapter-solana`) executing **CCTP V2** (NOT deprecated CCTP V1) in FAST mode (~8 to 20 seconds) from Base Sepolia USDC to Solana Devnet USDC, paired with `viem` and `@solana/web3.js`.
* **Hosting:** Vercel (provides instant HTTPS endpoint for `https://[domain]/api/webhooks/vibed`).

### 6.2 Provider Abstraction Layer (Vendor Safety)
All Vibed API interactions MUST live inside a dedicated server-side module (`src/lib/providers/vibed.ts`) implementing a clean `CardProvider` interface (`createPayment`, `getCard`, `revealCard`, `getTransactions`, `getWalletCode`, `freezeCard`, `closeCard`, `simulatePayment`, `simulateActivation`, `simulateTransaction`, `verifyWebhookSignature`). No React component or API route should call `fetch('https://vibed.cards/...')` directly outside this module.

### 6.3 Database Schema (Supabase Postgres with RLS)
1. **`profiles`**
   * `id` (uuid, PK, references `auth.users`)
   * `username` (text, unique, lowercase alphanumeric)
   * `email` (text, not null)
   * `phone` (text, nullable; required only for `standard` cards)
   * `created_at` (timestamptz)
2. **`cards`**
   * `id` (uuid, PK)
   * `user_id` (uuid, FK -> `profiles.id`)
   * `vibed_card_id` (text, unique, nullable until issued)
   * `client_ref` (text, not null; maps to `user_id`)
   * `card_type` (text: `'online' | 'standard'`)
   * `label` (text)
   * `status` (text: `'unfunded' | 'issuing' | 'activation_pending' | 'active' | 'frozen' | 'closed'`)
   * `last4` (text, nullable)
   * `balance_usd` (numeric, default `0`)
   * `created_at`, `updated_at` (timestamptz)
3. **`funding_orders`**
   * `id` (uuid, PK)
   * `recipient_user_id` (uuid, FK -> `profiles.id`)
   * `card_id` (uuid, FK -> `cards.id`, nullable)
   * `mode` (text: `'sandbox_instant' | 'testnet_cctp_v2'`)
   * `source_chain` (text: `'tron' | 'base' | 'arbitrum' | 'polygon' | 'solana' | 'base_sepolia'`)
   * `source_token` (text: `'USDT' | 'USDC' | 'SOL' | 'BONK'`)
   * `amount_usd` (numeric, not null)
   * `quote_payload` (jsonb, stores live Relay/LI.FI quote snapshot)
   * `source_tx_hash` (text, nullable; BaseScan hash for CCTP V2)
   * `solana_tx_hash` (text, nullable; Solana Devnet Explorer hash for CCTP V2)
   * `vibed_payment_id` (text, nullable)
   * `vibed_deposit_address` (text, nullable)
   * `idempotency_key` (text, unique, not null)
   * `status` (text: `'quoted' | 'bridging' | 'solana_settled' | 'vibed_pending' | 'completed' | 'failed'`)
   * `created_at`, `updated_at` (timestamptz)
4. **`card_transactions`**
   * `id` (uuid, PK)
   * `card_id` (uuid, FK -> `cards.id`)
   * `vibed_tx_id` (text, unique)
   * `type` (text: `'topup' | 'purchase' | 'decline' | 'refund'`)
   * `merchant_name` (text, nullable)
   * `amount_usd` (numeric)
   * `status` (text)
   * `decline_reason` (text, nullable)
   * `created_at` (timestamptz)
5. **`webhook_events`**
   * `id` (uuid, PK)
   * `vibed_event_id` (text, unique; prevents duplicate replay processing)
   * `event_type` (text)
   * `card_id` (text, nullable)
   * `client_ref` (text, nullable)
   * `signature_verified` (boolean, not null)
   * `payload` (jsonb, not null)
   * `received_at` (timestamptz)

**Row Level Security (RLS):**
* Enable RLS on every table and run Supabase database advisors before shipping.
* Users can only `SELECT` their own `profiles`, `cards`, `funding_orders`, `card_transactions`, and `webhook_events` (matched via `auth.uid()`).
* Public `/pay/[username]` queries read ONLY `username`, `card_type`, and `has_active_card` via a restricted server route or safe view (never exposing email, phone, or card PAN).
* All writes to `cards`, `funding_orders`, `card_transactions`, and `webhook_events` occur server-side using the Supabase Service Role key after server-side validation.

### 6.4 Server-Side API Routes (`src/app/api/`)
| Endpoint | Method | Responsibility |
| :--- | :--- | :--- |
| `/api/pricing` | `GET` | Fetches and caches live Vibed pricing (`GET /api/v1/pricing`) so UI fee breakdowns stay accurate. |
| `/api/quotes` | `POST` | Server-side proxy to LI.FI or Relay `POST /quote/v3` (attaching `x-api-key` server-side if Relay is used). Returns real fee, ETA, and output Solana USDC amount. |
| `/api/pay/initiate` | `POST` | Validates amount (`>= $10` first load, `>= $9` reload), generates UUID `Idempotency-Key`, calls Vibed `POST /payments` with `client_ref` to get a Solana USDC deposit target, and saves a `funding_orders` row. |
| `/api/pay/complete-sandbox` | `POST` | For Instant Sandbox Mode (and post-CCTP V2 testnet confirmation): calls real Vibed `POST /sandbox/payments/{id}/pay` using the saved `vibed_payment_id` and records `source_tx_hash` / `solana_tx_hash` if bridged on-chain. |
| `/api/cards/[id]` | `GET` | Verifies card ownership, fetches live card state from Vibed `GET /api/v1/cards/{id}` (supports `?reveal=true` without storing or logging sensitive PAN/CVV). |
| `/api/cards/[id]/wallet-code` | `POST` | Calls Vibed `POST /cards/{id}/wallet-code` for Apple Pay / Google Pay provisioning. |
| `/api/cards/[id]/sandbox/activate` | `POST` | Calls Vibed `POST /sandbox/cards/{id}/activate` to move card out of `activation_pending` during demos. |
| `/api/cards/[id]/sandbox/simulate-tx` | `POST` | Calls Vibed `POST /sandbox/cards/{id}/transactions` to simulate approved purchases or declines. |
| `/api/cards/[id]/control` | `POST` | Handles card freeze, unfreeze, and close actions via Vibed API. |
| `/api/sandbox/reset` | `POST` | Resets demo sandbox state cleanly for judges. |
| `/api/webhooks/vibed` | `POST` | **Critical:** Reads raw request text (`await req.text()`), computes hex HMAC-SHA256 using `VIBED_WEBHOOK_SECRET`, compares against `X-Vibed-Signature` using `crypto.timingSafeEqual`, rejects invalid signatures with `401`, deduplicates by `vibed_event_id`, logs into `webhook_events`, and updates `cards` / `funding_orders` / `card_transactions`. |
| `/api/metrics` | `GET` | Returns anonymized aggregate counts (total cards issued, funding orders processed, verified webhooks) for the landing page and judge verification. |

### 6.5 Environment Variables
```env
# Public (Safe for browser)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_APP_URL=[https://spendport.vercel.app](https://spendport.vercel.app)
NEXT_PUBLIC_SOLANA_DEVNET_RPC=[https://api.devnet.solana.com](https://api.devnet.solana.com)
NEXT_PUBLIC_BASE_SEPOLIA_RPC=[https://sepolia.base.org](https://sepolia.base.org)

# Server-Only (NEVER prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=
VIBED_API_KEY=vbd_test_...
VIBED_API_BASE_URL=[https://vibed.cards/api/v1](https://vibed.cards/api/v1)
VIBED_WEBHOOK_SECRET=
RELAY_API_KEY= # Optional if using Relay instead of keyless LI.FI quotes
```

---

## 7. Coding Standards

1. **Strict TypeScript:** Enable `"strict": true` in `tsconfig.json`. Zero `any` types on API payloads, database rows, or webhook handlers. Validate all incoming API route bodies with `zod`.
2. **Secret Isolation:** `VIBED_API_KEY`, `VIBED_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, and `RELAY_API_KEY` must ONLY be imported inside `src/lib/server/` or Route Handlers (`src/app/api/**`). Add `import 'server-only'` at the top of `src/lib/providers/vibed.ts`.
3. **Zero Sensitive Card Data Persistence:** Never save full card numbers (`number`), `cvv`, or `billing_address` to Supabase, browser `localStorage`, or `console.log`. Fetch via `?reveal=true` only when the authenticated cardholder explicitly clicks "Reveal Details" and hold in ephemeral React state only.
4. **Idempotency & Safe Retries:** Every `POST` request to the Vibed Cards API MUST include a deterministic or persisted `Idempotency-Key` header so double-clicks or network retries never trigger duplicate charges or duplicate cards.
5. **Webhook Security:** Always verify `X-Vibed-Signature` against the raw unparsed UTF-8 body string before calling `JSON.parse()`. Use `crypto.timingSafeEqual` on equal-length buffers. Always return `200 OK` quickly on valid verified events, including duplicate retries already recorded in `webhook_events`.
6. **CCTP V2 Only:** Never import deprecated Circle CCTP V1 contract addresses or `depositForBurn` V1 ABIs. Use `@circle-fin/bridge-kit` with `@circle-fin/adapter-viem-v2` and `@circle-fin/adapter-solana`.
7. **Error Handling:** Parse Vibed's standard error format (`{ error: { code, message } }`) and map known API errors (such as `400 PHONE_REQUIRED` or `409 CARD_NOT_ACTIVE` during `activation_pending`) into clear, actionable UI messages.

---

## 8. Implementation Roadmap

**Hard Deadlines:** Applications close **December 31, 2026**. Final submission and community voting close **January 7, 2027**.

### Phase 0: Application & Infra Setup (Dec 28 - Dec 29)
* Submit the SpendPort application on `vibed.cards/hackathon` under the **Bring Users to Solana** track to secure sandbox approval.
* Create developer account at `vibed.cards/developers`, obtain `VIBED_API_KEY` (`vbd_test_`) and `VIBED_WEBHOOK_SECRET`.
* Initialize Next.js + TypeScript + Tailwind repo inside Google Antigravity.
* Install Supabase Antigravity Plugin (`agy plugin install supabase@antigravity-plugins-partners`) and provision the Supabase project + Postgres schema + RLS policies.
* Connect GitHub repo to Vercel and register `https://[vercel-url]/api/webhooks/vibed` in the Vibed developer dashboard.

### Phase 1: Core Vibed Cards Engine & Webhooks (Dec 29 - Dec 30)
* Fetch `https://vibed.cards/llms.txt` and `https://vibed.cards/openapi.json` into Antigravity context.
* Build `src/lib/providers/vibed.ts` (`server-only`) covering pricing, `POST /payments`, card fetch/reveal, `wallet-code`, freeze/close, and sandbox simulation endpoints.
* Implement `/api/webhooks/vibed` with strict raw-body HMAC-SHA256 verification and Supabase Realtime broadcast.
* Build Auth, Onboarding (`@username` + `Online` vs. `Tap-to-Pay` card tier), and Dashboard with `VirtualCardDisplay`, `SandboxControlBar`, and `WebhookInspectorDrawer`.
* **Exit Gate:** End-to-end sandbox payment -> card activation -> verified webhook -> simulated purchase + decline works live on Vercel.

### Phase 2: Cross-Chain Pay Links & Dual Funding Modes (Dec 31 - Jan 1)
* Build `/pay/[username]` public checkout page (`CrossChainPaySheet`).
* Wire `/api/quotes` to fetch live cross-chain routing quotes (Tron USDT, Base USDC, Arbitrum USDC, Polygon USDC, plus Solana USDC/SOL/BONK) via LI.FI or server-side Relay `POST /quote/v3`.
* Wire **Instant Sandbox Deposit** tab to trigger `/api/pay/initiate` + `/api/pay/complete-sandbox`.
* Wire **Real On-Chain Testnet** tab using `@circle-fin/bridge-kit` (Base Sepolia USDC -> Solana Devnet USDC in FAST mode), capturing real BaseScan and Solana Devnet Explorer hashes before triggering the exact same `/api/pay/complete-sandbox` endpoint.
* **Exit Gate:** Both funding tabs work seamlessly on desktop and mobile, updating the recipient's dashboard in real time.

### Phase 3: Polish, Judge UX & QA (Jan 2)
* Add `JudgeWalkthroughBanner`, `Judge Reset` button, live anonymized `/api/metrics` counter, and crisp empty/loading/error states.
* Run Supabase database advisors via Antigravity plugin to verify zero RLS or security warnings.
* Audit mobile responsiveness (`375px` viewport) and confirm zero API keys leak in browser DevTools network/bundle tabs.
* Write a crisp `README.md` including the exact 60-second **Judge Test Script**.

### Phase 4: Early Launch, Real Users & Voting Push (Jan 3 - Jan 7)
* Deploy production-ready sandbox build and submit live URL + GitHub repo on `vibed.cards/hackathon` by **January 3** (editable until January 7).
* Record a 45-second walkthrough video showing: creating a pay link -> funding from Tron/Base -> card activation -> simulated purchase + verified HMAC webhook.
* Share on X and across student developer and Web3 communities so 50+ real users generate cards, run sandbox flows, and vote before the **January 7** cutoff.

---

## 9. UX and Conversion

### 9.1 First 10 Seconds (Landing Page Conversion)
* **Above-the-fold clarity:** Headline states the exact mechanism ("Get paid from any chain. Spend on a Solana virtual card."). Right next to it sits a live interactive quote widget where visitors can pick `Tron USDT` or `Base USDC`, type `$100`, and immediately see the Solana USDC arrival estimate before signing up.
* **Zero-friction entry:** Provide two clear buttons: **"Create My Pay Link"** (email sign-in) and **"Instant Judge / Voter Demo"** (1-click demo session so curious voters from X do not bounce on a signup wall).

### 9.2 Checkout Conversion (`/pay/[username]`)
* **No wallet forced on casual testers:** Default to `Instant Sandbox Deposit` so anyone clicking a shared link on their phone can test a cross-chain payment in 2 taps without installing MetaMask or hunting for Base Sepolia faucets.
* **Explicit credibility for technical reviewers:** Keep the `Real On-Chain Testnet (CCTP V2)` tab visible right beside it, with a subtle link to the Circle Testnet Faucet and direct explorer links after settlement so judges immediately see real cross-chain engineering.
* **Transparent fee math:** Show card issuance vs. repeat top-up fees upfront (`$10` min first top-up, `$9` repeat top-up; explain clearly that once issued, future payments reload the same card with `$0` issuance cost).

### 9.3 Judge & Voter Loop (Community Choice Lever)
* **Built-in 2-player share moment:** As soon as a user's sandbox card activates, prompt them with a clean banner: *"Test it like a real client: copy your `/pay/[username]` link, send it to a friend or open in an incognito tab, and watch your balance jump live."*
* **Visible proof of depth:** Keep the `Webhooks (N)` badge incrementing in real time with a subtle green pulse when Vibed delivers a signed event. Clicking it opens the `WebhookInspectorDrawer` proving real `X-Vibed-Signature` HMAC verification.
* **Submission description script:** Include the exact 4-step Judge Script directly in the Vibed hackathon submission form so judges can verify every criterion (card tier selection, cross-chain quote/bridge, signed webhook verification, and approved/declined simulated spend) in under 60 seconds.

---

## 10. Tight Security Hardening (Zero-Bloat)

Security in SpendPort must be strict by default without adding heavy enterprise infrastructure. Every rule below is mandatory before shipping.

### 10.1 Strict Server Boundary & Auth Verification
* **Compile-time secret protection:** Place `import 'server-only'` at the top of `src/lib/providers/vibed.ts`, `src/lib/supabase/admin.ts`, and any cross-chain quote helper that touches API keys. Next.js will fail the build immediately if a client component accidentally imports them.
* **Verify identity on the server, never the client:** On every authenticated API route (`/api/cards/**`, `/api/sandbox/reset`), call `supabase.auth.getUser()` on the server (never trust `getSession()` alone and never accept a `user_id` from the request body).
* **Strict ownership checks (IDOR protection):** Before calling Vibed for card details, reveal, `wallet-code`, freeze, close, or sandbox simulations, query Supabase to confirm `cards.user_id === user.id`. Return `403 Forbidden` on mismatch.
* **Zero client-side price or fee trust:** Never trust fee calculations, card tier prices, or minimum-amount checks sent from the browser. Re-validate minimums (`>= $10` first card load, `>= $9` repeat top-up, max `$5,000` cap) strictly on the server with `zod`.

### 10.2 Sensitive Card Data Lockdown (PAN / CVV)
* **Zero persistence:** Never write card PAN (`number`), `cvv`, or `billing_address` to Supabase, `localStorage`, `sessionStorage`, cookies, or `console.log` / error trackers.
* **Disable caching on reveal:** Any response from `GET /api/cards/[id]?reveal=true` MUST return `Cache-Control: no-store, no-cache, must-revalidate, private`.
* **Auto-mask in UI:** Automatically clear revealed PAN/CVV from React state after 30 seconds or when the component unmounts.

### 10.3 Webhook Verification & Replay Defense (`/api/webhooks/vibed`)
* **Raw body first:** Read the exact raw UTF-8 body string (`const rawBody = await req.text()`) before calling `JSON.parse()`. Never verify against re-serialized JSON.
* **Constant-time HMAC check:** Compute hex HMAC-SHA256 using `VIBED_WEBHOOK_SECRET`, verify equal byte lengths first, and compare against `X-Vibed-Signature` using `crypto.timingSafeEqual`. Reject missing or invalid signatures immediately with `401 Unauthorized`.
* **Atomic deduplication:** Insert `vibed_event_id` into `webhook_events` using a `UNIQUE` constraint (`ON CONFLICT (vibed_event_id) DO NOTHING`). If no row was inserted (duplicate delivery or replay), return `200 OK` immediately without re-running balance or transaction updates.
* **Fast acknowledgment:** Keep webhook processing lean (verify -> insert event -> upsert card/order/tx -> return `200 OK` in under 300ms) so Vibed does not time out and trigger retry storms.

### 10.4 Payment, Bridge & Public Link Integrity
* **Idempotent writes:** Generate a UUID `idempotency_key` per funding order, enforce `UNIQUE (idempotency_key)` in Postgres, and forward it in the `Idempotency-Key` header to Vibed `POST /payments` so double-clicks or retries never create duplicate payments or cards.
* **Verify on-chain hashes server-side (CCTP V2 Mode):** When a user finishes the `Real On-Chain Testnet` tab and sends `source_tx_hash` / `solana_tx_hash` to `/api/pay/complete-sandbox`, verify the transaction receipt exists and succeeded on Base Sepolia / Solana Devnet RPC before marking the order `testnet_cctp_v2` and triggering Vibed sandbox payment. Never blindly trust a hash posted from the browser.
* **Zero PII leaks on `/pay/[username]`:** The public checkout loader may ONLY return `{ username, card_type, has_active_card }`. Never expose the recipient's email, phone number, Supabase UUID, card balance, or `vibed_card_id` on public routes.
* **No secret tokens in URLs:** Never put API keys, webhook secrets, or session tokens in query strings.

### 10.5 Lightweight Abuse Protection & HTTP Headers
* **Simple rate limiting:** Protect public and state-mutating routes (`/api/quotes`, `/api/pay/initiate`, `/api/pay/complete-sandbox`, `/api/sandbox/reset`) with a minimal IP sliding-window check (e.g., max 15 requests per minute per IP) so bots cannot exhaust sandbox quotas or quote limits.
* **Standard security headers (`next.config.ts`):** Configure static response headers across all routes:
  * `X-Frame-Options: DENY`
  * `X-Content-Type-Options: nosniff`
  * `Referrer-Policy: strict-origin-when-cross-origin`
  * `Permissions-Policy: camera=(), microphone=(), geolocation=()`
* **No `dangerouslySetInnerHTML`:** Render all user inputs (`username`, card labels, merchant names) as standard escaped JSX text. Validate `username` strictly with `/^[a-z0-9_]{3,20}$/`.

---

## 11. Anti-Overengineering & Simplicity Mandate

This is a 10-day hackathon build meant to survive into production cleanly. Complexity kills shipping speed and creates bugs. Follow these hard simplicity rules strictly.

### 11.1 Core Rule: One Flat, Boring, Reliable Monolith
Build the entire application inside **one single Next.js App Router codebase** talking directly to Supabase and external REST APIs. Every file should be obvious to read in 30 seconds.

### 11.2 Explicit Ban List (AI Agents MUST NOT Add These)
1. **No separate backend or monorepo tooling:** Do NOT create an Express/Fastify server, Turborepo, Nx, Docker setup, GraphQL, or tRPC. Use standard Next.js Route Handlers (`src/app/api/**`) and typed `fetch`.
2. **No heavy client state managers:** Do NOT install Redux, Zustand, MobX, or complex React Query caching layers. Use Server Components for initial reads, plain `useState` for interactive widgets, and a single Supabase Realtime listener (with a clean manual refresh button) for live webhook updates.
3. **No queues, workers, or extra databases:** Do NOT add Redis, Upstash, BullMQ, Inngest, Kafka, Prisma, or Drizzle. Use the official `@supabase/supabase-js` client directly with SQL migrations managed through the Supabase Antigravity plugin.
4. **No heavy Web3 wallet-login suites:** Do NOT install Privy, Dynamic, RainbowKit, Web3Modal, or Solana Wallet Adapter for app login. Users sign in with Supabase Email Magic Link (or 1-click Demo User). Only connect an injected EVM wallet (`window.ethereum` via `viem`) inside the optional `Real On-Chain Testnet` tab when the user clicks that tab.
5. **No bloated UI or animation packages:** Do NOT install MUI, Chakra UI, Ant Design, Three.js, Lottie, or heavy Framer Motion page transitions. Use clean Tailwind CSS utilities and lightweight icons (`lucide-react`).
6. **No enterprise OOP boilerplate:** Keep ONLY one clean abstraction boundary (`src/lib/providers/vibed.ts`). Do NOT invent Repository classes, Dependency Injection containers, Factory patterns, or unnecessary service wrappers around simple one-line Supabase queries.
7. **No feature creep:** If a feature does not directly serve (a) creating one card + permanent pay link, (b) getting a live quote and funding via Instant Sandbox or CCTP V2, (c) revealing/managing the card and simulating spend, or (d) inspecting verified HMAC webhooks, **do not build it**.

### 11.3 Target Flat Folder Structure
Keep the repository compact and predictable:

```text
src/
├── app/
│   ├── page.tsx                              # Landing page + live quote preview
│   ├── auth/page.tsx                         # Email magic link + 1-click Demo User
│   ├── onboarding/page.tsx                   # Claim @username + Online vs Tap-to-Pay tier
│   ├── dashboard/page.tsx                    # Card, Pay Link, Controls, Activity, Webhooks
│   ├── pay/[username]/page.tsx               # Public cross-chain checkout page
│   └── api/
│       ├── pricing/route.ts                  # Cached Vibed pricing
│       ├── quotes/route.ts                   # Live LI.FI or server-side Relay quote
│       ├── metrics/route.ts                  # Public anonymized counts
│       ├── pay/
│       │   ├── initiate/route.ts             # Validate + Vibed POST /payments
│       │   └── complete-sandbox/route.ts     # Verify CCTP hash (if on-chain) + Sandbox pay
│       ├── cards/[id]/
│       │   ├── route.ts                      # GET card + optional ?reveal=true (no-store)
│       │   ├── wallet-code/route.ts          # Apple/Google Pay provisioning code
│       │   ├── control/route.ts              # Freeze, unfreeze, close
│       │   └── sandbox/
│       │       ├── activate/route.ts         # POST /sandbox/cards/{id}/activate
│       │       └── simulate-tx/route.ts      # POST /sandbox/cards/{id}/transactions
│       ├── sandbox/reset/route.ts            # Judge demo reset
│       └── webhooks/vibed/route.ts           # Raw-body HMAC verify + atomic dedupe
├── components/                               # 9 modular UI components from Section 4
└── lib/
    ├── providers/vibed.ts                    # server-only Vibed CardProvider module
    ├── quotes.ts                             # server-only LI.FI / Relay quote fetcher
    ├── bridge-cctp.ts                        # Client Circle Bridge Kit (CCTP V2 FAST mode)
    ├── rate-limit.ts                         # Simple in-memory IP limiter
    ├── validators.ts                         # Shared zod schemas
    └── supabase/
        ├── client.ts                         # Browser client (anon key)
        ├── server.ts                         # SSR auth client (cookies)
        └── admin.ts                          # server-only Service Role client
```

### 11.4 Pre-Ship Security & Simplicity Checklist (Run on Jan 2)
* [ ] Search entire `src/` folder for `VIBED_API_KEY`, `VIBED_WEBHOOK_SECRET`, and `SUPABASE_SERVICE_ROLE_KEY`: zero occurrences in any `'use client'` file.
* [ ] Open DevTools Network tab on `/dashboard` and `/pay/[username]`: confirm zero API secrets or raw card PANs appear in public payloads or static JS bundles.
* [ ] Send a forged `POST /api/webhooks/vibed` with a bad signature via `curl`: confirm `401 Unauthorized` and zero database writes.
* [ ] Replay the exact same valid signed webhook twice: confirm second call returns `200 OK` with zero duplicate transactions or double-counted balances.
* [ ] Run Supabase RLS & security advisors via the Antigravity Supabase plugin: zero critical warnings.
* [ ] Test full mobile flow on a `375px` viewport from landing page -> demo card -> pay link -> sandbox deposit -> activation -> simulated spend -> verified webhook in under 60 seconds.