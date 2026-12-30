# Billing, Credits & Tiers

CodeHost uses a **prepaid compute credit model** with a **Zero-Overage Guarantee** — paid containers pause cleanly if a wallet reaches `0` credits instead of generating surprise bills.

Single source of truth: [`../packages/config/tiers.ts`](../packages/config/tiers.ts).

**Standard credit value:** `1 credit = ₹1.60 INR` (`$0.02 USD`).

---

## 1. Resource Tiers (`RESOURCE_TIERS`)

| Tier ID | Label | Credits / Mo | Approx. Price / Mo | RAM | vCPU | NVMe Storage | Max Projects | Uptime Policy | Custom Domains | Daily Builds |
|---|---|---|---|---|---|---|---|---|---|---|
| `free` | Free | `0` | `₹0` | `128 MB` | `0.5` | `1 GB` | `1` (+1 slot / 25 cr) | 7-day renewable cycle | `.code-host.online` only | `10 / day` |
| `basic` | Basic | `50` | `₹80` (`$1.00`) | `256 MB` | `1.0` | `2 GB` | `3` | 24/7 Always-On | Included (Free TLS) | Unlimited |
| `pro` | Pro | `150` | `₹240` (`$3.00`) | `512 MB` | `2.0` | `5 GB` | `5` | 24/7 Always-On | Included (Free TLS) | Unlimited |
| `business` | Business | `400` | `₹640` (`$8.00`) | `1024 MB` | `4.0` | `10 GB` | `10` | 24/7 Always-On | Included (Free TLS) | Unlimited |

---

## 2. Credit Top-Up Packages (`CREDIT_PACKAGES`)

| Pack Name | Credits | INR Price | USD Price | Savings |
|---|---|---|---|---|
| **Starter Pack** | `50` | `₹80` | `$1.00` | Standard (`₹1.60/cr`) |
| **Developer Pack** | `100` | `₹160` | `$2.00` | Standard (`₹1.60/cr`) |
| **Team Pack** | `300` | `₹400` | `$5.00` | **17% savings** |
| **Pro Scale Pack** | `600` | `₹720` | `$9.00` | **25% savings** |
| **Custom Top-Up** | `>= 10` | `credits × ₹1.60` | `credits × $0.02` | Billing UI nudges users toward Team (`>= 250 cr`) or Pro Scale (`>= 450 cr`) when a bundle is better value |

---

## 3. Weekend Hackathon Pass & Slot Unlocks

- **Weekend Hackathon Pass (`planType: "hackathon"`)**:
  - **₹49 one-time for 72 hours** (`User.tierExpiresAt`).
  - Unlocks **Pro** compute (`512 MB` RAM, `2.0` vCPU, `5 GB` NVMe, up to 5 projects, 24/7 always-on, priority build queue) plus **+50 bonus credits**.
  - Expires cleanly with zero recurring charge; `backend/src/routes/billing.ts` blocks repeated ₹49 farming while an active Pro/Business/Hackathon tier is in effect.
- **Self-Serve Slot Unlock (`POST /billing/unlock-slot`)**:
  - Permanently increases `User.serverLimit` by `+1` for **25 credits**.

---

## 4. Razorpay Checkout & Webhook Integrity

CodeHost accepts **INR** payments via Razorpay (UPI, Cards, NetBanking). Security checks verified in `backend/test/razorpay.test.ts` enforce:

- **Currency lock**: Only `INR` is accepted on order creation and webhook grants (non-INR rejected).
- **Ownership verification**: `notes.userId` is required and validated before crediting any wallet (`403` if missing).
- **Idempotency**: `Transaction.razorpayPaymentId` is `@unique` in Prisma, preventing double-crediting when both checkout verification and webhooks fire.
- **HMAC webhook verification**: `backend/src/index.ts` preserves `req.rawBody` for `/webhook` routes so Razorpay signatures are checked over exact raw bytes.

---

## 5. Wallet Ledger & Referrals

Each `User` has a one-to-one `Wallet` (`balance: Int`). Every credit change records a `Transaction` row with one of these `type` values:

- `purchase` — Paid credit pack, custom top-up, or Hackathon Pass bonus
- `tier_charge` — Monthly paid tier deduction (initial or recurring 30-day renewal)
- `slot_unlock` — `-25` credits for permanent `+1` `serverLimit`
- `referral_bonus` — Referral rewards (`+50 cr` referrer, `+25 cr` verified referee)
- `refund` — Manual/exceptional credit refunds
- `admin_grant` — Admin-issued credits

### Referrals (`backend/src/services/referral.ts`)
- Validated live on `/signup` via `/referrals/validate/:code`.
- Rewards unlock after the referred user verifies their email (or authenticates via OAuth).
- Protected by anti-alt/IP referral-farming checks (`signup-security.test.ts`).

---

## 6. Zero-Overage Guard & Billing Workspace

- `backend/src/services/billing-guard.ts` enforces credit checks before paid project creation, tier upgrades, and slot unlocks (returning `HTTP 402` when balance is insufficient).
- `billing/` (`@codehost/billing`) houses a standalone billing microservice workspace with its own `Dockerfile`, Razorpay service, and auth middleware alongside the integrated `backend/src/routes/billing.ts` router.

---

## 7. Related Docs

- [`api-reference.md`](api-reference.md) — Billing and referral endpoints
- [`security-and-operations.md`](security-and-operations.md) — Prisma `Wallet`/`Transaction`/`Referral` models and anti-abuse guards
