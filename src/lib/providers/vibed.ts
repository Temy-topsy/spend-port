import "server-only";
import crypto from "node:crypto";

export class VibedApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryAfter?: number;

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfter?: number
  ) {
    super(message);
    this.name = "VibedApiError";
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export interface VibedPricing {
  card_issue_usd: number;
  topup_fee_percent: number;
  topup_fixed_fee_usd: number;
  first_topup_min_usd?: number;
  topup_min_usd?: number;
  topup_max_usd?: number | null;
  online_card?: {
    card_issue_usd: number;
    topup_fee_percent: number;
    topup_fixed_fee_usd: number;
    topup_min_usd?: number;
  };
}

export interface CreatePaymentInput {
  type: "card" | "topup";
  card_id?: string;
  amount_usd: number;
  client_ref?: string;
  email?: string;
  name?: string;
  card_type?: "standard" | "online";
  phone?: string;
}

export interface VibedPaymentResponse {
  id: string;
  object: string;
  status: string;
  purpose: string;
  card_type: string | null;
  card_id: string | null;
  amount_usd: number;
  price_usd: number;
  fee_usd: number;
  pay_amount: number;
  pay_currency: string;
  pay_network: string;
  pay_address: string;
  checkout_url: string;
  solana_pay_url?: string;
  expires_at: string;
  livemode?: boolean;
}

export interface VibedCardResponse {
  id: string;
  status: string;
  type?: "standard" | "online";
  wallet_method?: "link" | "none";
  last4?: string;
  expiry?: string;
  balance_usd?: number;
  balance_as_of?: string | null;
  frozen?: boolean;
  activation_pending?: boolean;
  first_topup_min_usd?: number;
  client_ref?: string;
  name?: string;
  email?: string;
  number?: string;
  cvv?: string;
  billing_address?: string;
  details_url?: string;
  created_at?: string;
  livemode?: boolean;
}

export interface VibedTransactionItem {
  id: string;
  description: string;
  amount_usd: number;
  status: string;
  decline_reason: string | null;
  date: string;
}

export interface VibedTransactionsResponse {
  data: VibedTransactionItem[];
  stale?: boolean;
  as_of?: string | null;
}

export interface VibedCodeItem {
  code: string;
  kind: string;
  received_at: string;
}

export interface VibedCodesResponse {
  codes: VibedCodeItem[];
  wallet_code_status: string;
}

export interface VibedWalletCodeResponse {
  id: string;
  status: "link" | "manual";
  wallet_link?: string;
}

export interface VibedControlResponse {
  id: string;
  status: string;
}

export interface SimulateTransactionInput {
  amount_usd: number;
  merchant: string;
  outcome: "approved" | "declined";
}

function getVibedConfig() {
  const apiKey = process.env.VIBED_API_KEY;
  if (!apiKey) {
    throw new VibedApiError(
      500,
      "MISSING_VIBED_API_KEY",
      "VIBED_API_KEY is not configured on the server"
    );
  }
  const baseUrl = (
    process.env.VIBED_API_BASE_URL || "https://vibed.cards/api/v1"
  ).replace(/\/+$/, "");

  return { apiKey, baseUrl };
}

async function vibedFetch<T>(
  path: string,
  options: {
    method?: "GET" | "POST";
    body?: unknown;
    idempotencyKey?: string;
    requireAuth?: boolean;
  } = {}
): Promise<T> {
  const { method = "GET", body, idempotencyKey, requireAuth = true } = options;
  const baseUrl = (
    process.env.VIBED_API_BASE_URL || "https://vibed.cards/api/v1"
  ).replace(/\/+$/, "");

  const headers: Record<string, string> = {
    Accept: "application/json",
  };

  if (requireAuth) {
    const { apiKey } = getVibedConfig();
    headers.Authorization = `Bearer ${apiKey}`;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (method === "POST") {
    headers["Idempotency-Key"] = idempotencyKey || crypto.randomUUID();
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const errObj =
      parsed &&
      typeof parsed === "object" &&
      "error" in parsed &&
      parsed.error &&
      typeof parsed.error === "object"
        ? (parsed.error as { code?: unknown; message?: unknown })
        : null;

    const code =
      errObj && typeof errObj.code === "string"
        ? errObj.code
        : `HTTP_${res.status}`;
    const message =
      errObj && typeof errObj.message === "string"
        ? errObj.message
        : `Vibed API request failed with status ${res.status}`;
    const retryHeader = res.headers.get("retry-after");
    const retryAfter = retryHeader ? Number(retryHeader) : undefined;

    throw new VibedApiError(
      res.status,
      code,
      message,
      Number.isFinite(retryAfter) ? retryAfter : undefined
    );
  }

  return parsed as T;
}

export async function getPricing(): Promise<VibedPricing> {
  return vibedFetch<VibedPricing>("/pricing", {
    method: "GET",
    requireAuth: false,
  });
}

export async function createPayment(
  input: CreatePaymentInput,
  idempotencyKey: string
): Promise<VibedPaymentResponse> {
  return vibedFetch<VibedPaymentResponse>("/payments", {
    method: "POST",
    body: input,
    idempotencyKey,
  });
}

export async function getPayment(
  paymentId: string
): Promise<VibedPaymentResponse> {
  return vibedFetch<VibedPaymentResponse>(
    `/payments/${encodeURIComponent(paymentId)}`,
    { method: "GET" }
  );
}

export async function getCard(
  cardId: string,
  reveal = false
): Promise<VibedCardResponse> {
  const query = reveal ? "?reveal=true" : "";
  return vibedFetch<VibedCardResponse>(
    `/cards/${encodeURIComponent(cardId)}${query}`,
    { method: "GET" }
  );
}

export async function revealCard(cardId: string): Promise<VibedCardResponse> {
  return getCard(cardId, true);
}

export async function getTransactions(
  cardId: string
): Promise<VibedTransactionsResponse> {
  return vibedFetch<VibedTransactionsResponse>(
    `/cards/${encodeURIComponent(cardId)}/transactions`,
    { method: "GET" }
  );
}

export async function getCodes(cardId: string): Promise<VibedCodesResponse> {
  return vibedFetch<VibedCodesResponse>(
    `/cards/${encodeURIComponent(cardId)}/codes`,
    { method: "GET" }
  );
}

export async function getWalletCode(
  cardId: string,
  idempotencyKey?: string
): Promise<VibedWalletCodeResponse> {
  return vibedFetch<VibedWalletCodeResponse>(
    `/cards/${encodeURIComponent(cardId)}/wallet-code`,
    {
      method: "POST",
      idempotencyKey,
    }
  );
}

export async function freezeCard(
  cardId: string,
  idempotencyKey?: string
): Promise<VibedControlResponse> {
  return vibedFetch<VibedControlResponse>(
    `/cards/${encodeURIComponent(cardId)}/freeze`,
    {
      method: "POST",
      idempotencyKey,
    }
  );
}

export async function unfreezeCard(
  cardId: string,
  idempotencyKey?: string
): Promise<VibedControlResponse> {
  return vibedFetch<VibedControlResponse>(
    `/cards/${encodeURIComponent(cardId)}/unfreeze`,
    {
      method: "POST",
      idempotencyKey,
    }
  );
}

export async function closeCard(
  cardId: string,
  idempotencyKey?: string
): Promise<VibedControlResponse> {
  return vibedFetch<VibedControlResponse>(
    `/cards/${encodeURIComponent(cardId)}/close`,
    {
      method: "POST",
      idempotencyKey,
    }
  );
}

export async function simulatePayment(
  paymentId: string,
  idempotencyKey?: string
): Promise<Record<string, unknown>> {
  return vibedFetch<Record<string, unknown>>(
    `/sandbox/payments/${encodeURIComponent(paymentId)}/pay`,
    {
      method: "POST",
      idempotencyKey,
    }
  );
}

export async function simulateActivation(
  cardId: string,
  idempotencyKey?: string
): Promise<Record<string, unknown>> {
  return vibedFetch<Record<string, unknown>>(
    `/sandbox/cards/${encodeURIComponent(cardId)}/activate`,
    {
      method: "POST",
      idempotencyKey,
    }
  );
}

export async function simulateTransaction(
  cardId: string,
  input: SimulateTransactionInput,
  idempotencyKey?: string
): Promise<Record<string, unknown>> {
  return vibedFetch<Record<string, unknown>>(
    `/sandbox/cards/${encodeURIComponent(cardId)}/transactions`,
    {
      method: "POST",
      body: input,
      idempotencyKey,
    }
  );
}

export async function resetSandbox(
  idempotencyKey?: string
): Promise<Record<string, unknown>> {
  return vibedFetch<Record<string, unknown>>("/sandbox/reset", {
    method: "POST",
    idempotencyKey,
  });
}

export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.VIBED_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) {
    return false;
  }

  const normalizedSig = signatureHeader.trim().toLowerCase();
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(rawBody, "utf8")
    .digest("hex");

  const sigBuf = Buffer.from(normalizedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");

  if (sigBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}
