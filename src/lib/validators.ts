import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,20}$/,
    "Username must be 3-20 lowercase letters, numbers, or underscores"
  );

export const cardTypeSchema = z.enum(["online", "standard"]);

export const phoneSchema = z
  .string()
  .trim()
  .regex(
    /^\+[1-9]\d{6,14}$/,
    "Phone must be in international E.164 format (e.g. +14155550123)"
  );

export const onboardingSchema = z
  .object({
    username: usernameSchema,
    cardType: cardTypeSchema,
    phone: z.string().trim().optional(),
    label: z.string().trim().min(1).max(50).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.cardType === "standard") {
      const parsed = phoneSchema.safeParse(val.phone ?? "");
      if (!parsed.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone"],
          message:
            parsed.error.issues[0]?.message ??
            "International phone number is required for Tap-to-Pay cards",
        });
      }
    }
  });

export const sourceChainSchema = z.enum([
  "tron",
  "base",
  "arbitrum",
  "polygon",
  "solana",
  "base_sepolia",
]);

export const sourceTokenSchema = z.enum(["USDT", "USDC", "SOL", "BONK"]);

export const quoteRequestSchema = z.object({
  sourceChain: sourceChainSchema,
  sourceToken: sourceTokenSchema,
  amountUsd: z
    .number()
    .finite()
    .min(5, "Minimum quote amount is $5.00")
    .max(5000, "Maximum quote amount is $5,000.00"),
});

export const initiatePaymentSchema = z.object({
  cardId: z.string().uuid().optional(),
  recipientUsername: usernameSchema.optional(),
  amountUsd: z
    .number()
    .finite()
    .min(9, "Minimum amount is $9.00")
    .max(5000, "Maximum amount is $5,000.00"),
  sourceChain: sourceChainSchema.default("solana"),
  sourceToken: sourceTokenSchema.default("USDC"),
  mode: z
    .enum(["sandbox_instant", "testnet_cctp_v2"])
    .default("sandbox_instant"),
  quotePayload: z.record(z.string(), z.unknown()).optional(),
});

export const completeSandboxSchema = z.object({
  orderId: z.string().uuid(),
  sourceTxHash: z.string().trim().min(1).optional(),
  solanaTxHash: z.string().trim().min(1).optional(),
});

export const cardControlSchema = z.object({
  action: z.enum(["freeze", "unfreeze", "close"]),
});

export const simulateTxSchema = z.object({
  amount_usd: z.number().finite().positive().max(10000),
  merchant: z.string().trim().min(1).max(80),
  outcome: z.enum(["approved", "declined"]),
});
