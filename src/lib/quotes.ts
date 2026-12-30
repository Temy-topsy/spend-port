import "server-only";

export type QuoteSourceChain =
  | "tron"
  | "base"
  | "arbitrum"
  | "polygon"
  | "solana"
  | "base_sepolia";

export type QuoteSourceToken = "USDT" | "USDC" | "SOL" | "BONK";

export interface CrossChainQuote {
  provider: "lifi" | "relay" | "cctp_v2" | "direct";
  sourceChain: QuoteSourceChain;
  sourceToken: QuoteSourceToken;
  amountUsd: number;
  destinationAmountUsdc: number;
  bridgeFeeUsd: number;
  estimatedSeconds: number;
  routeLabel: string;
  rawQuote?: Record<string, unknown>;
}

const SOLANA_USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const SOLANA_NATIVE_SOL = "So11111111111111111111111111111111111111112";
const SOLANA_BONK_MINT = "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263";

const LIFI_CHAIN_IDS: Record<Exclude<QuoteSourceChain, "base_sepolia">, string> = {
  tron: "728126428",
  base: "8453",
  arbitrum: "42161",
  polygon: "137",
  solana: "1151111081099710",
};

const RELAY_CHAIN_IDS: Record<Exclude<QuoteSourceChain, "base_sepolia">, number> = {
  tron: 728126428,
  base: 8453,
  arbitrum: 42161,
  polygon: 137,
  solana: 792703809,
};

const TOKEN_ADDRESSES: Record<
  Exclude<QuoteSourceChain, "base_sepolia">,
  Partial<Record<QuoteSourceToken, { address: string; decimals: number }>>
> = {
  tron: {
    USDT: { address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", decimals: 6 },
  },
  base: {
    USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 },
  },
  arbitrum: {
    USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
  },
  polygon: {
    USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
  },
  solana: {
    USDC: { address: SOLANA_USDC_MINT, decimals: 6 },
    SOL: { address: SOLANA_NATIVE_SOL, decimals: 9 },
    BONK: { address: SOLANA_BONK_MINT, decimals: 5 },
  },
};

const DUMMY_EVM_ADDRESS = "0x1111111111111111111111111111111111111111";
const DUMMY_SOL_ADDRESS = "11111111111111111111111111111111";
const DUMMY_TRON_ADDRESS = "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb";

function getDummyFromAddress(chain: Exclude<QuoteSourceChain, "base_sepolia">) {
  if (chain === "solana") return DUMMY_SOL_ADDRESS;
  if (chain === "tron") return DUMMY_TRON_ADDRESS;
  return DUMMY_EVM_ADDRESS;
}

async function fetchRelayQuote(
  sourceChain: Exclude<QuoteSourceChain, "base_sepolia">,
  sourceToken: QuoteSourceToken,
  amountUsd: number,
  apiKey: string
): Promise<CrossChainQuote> {
  const tokenInfo = TOKEN_ADDRESSES[sourceChain][sourceToken];
  if (!tokenInfo) {
    throw new Error(`${sourceToken} is not supported on ${sourceChain}`);
  }

  // Approximate base units for USD-pegged stablecoins; for SOL/BONK use a reasonable input units estimate
  const amountBaseUnits = BigInt(
    Math.round(amountUsd * 10 ** tokenInfo.decimals)
  ).toString();

  const res = await fetch("https://api.relay.link/quote/v3", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      user: getDummyFromAddress(sourceChain),
      recipient: DUMMY_SOL_ADDRESS,
      originChainId: RELAY_CHAIN_IDS[sourceChain],
      destinationChainId: RELAY_CHAIN_IDS.solana,
      originCurrency: tokenInfo.address,
      destinationCurrency: SOLANA_USDC_MINT,
      amount: amountBaseUnits,
      tradeType: "EXACT_INPUT",
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Relay quote failed (${res.status}): ${errText.slice(0, 160)}`);
  }

  const data = (await res.json()) as Record<string, unknown>;
  const details = (data.details as Record<string, unknown> | undefined) ?? {};
  const currencyOut =
    (details.currencyOut as Record<string, unknown> | undefined) ?? {};
  const outUsd = Number(currencyOut.amountUsd ?? amountUsd);
  const feeUsd = Math.max(0, Number((amountUsd - outUsd).toFixed(2)));
  const timeEstimate = Number(details.timeEstimate ?? 15);

  return {
    provider: "relay",
    sourceChain,
    sourceToken,
    amountUsd,
    destinationAmountUsdc: Number(outUsd.toFixed(2)),
    bridgeFeeUsd: feeUsd,
    estimatedSeconds: Number.isFinite(timeEstimate) ? timeEstimate : 15,
    routeLabel: `Relay (${sourceChain} ${sourceToken} -> Solana USDC)`,
    rawQuote: data,
  };
}

async function fetchLifiQuote(
  sourceChain: Exclude<QuoteSourceChain, "base_sepolia">,
  sourceToken: QuoteSourceToken,
  amountUsd: number
): Promise<CrossChainQuote> {
  const tokenInfo = TOKEN_ADDRESSES[sourceChain][sourceToken];
  if (!tokenInfo) {
    throw new Error(`${sourceToken} is not supported on ${sourceChain}`);
  }

  let fromAmount = Math.round(amountUsd * 10 ** tokenInfo.decimals);
  if (sourceToken === "SOL") {
    // Estimate ~150 USD/SOL if quoting in SOL
    fromAmount = Math.round((amountUsd / 150) * 10 ** tokenInfo.decimals);
  } else if (sourceToken === "BONK") {
    // Estimate ~0.000025 USD/BONK
    fromAmount = Math.round((amountUsd / 0.000025) * 10 ** tokenInfo.decimals);
  }

  const params = new URLSearchParams({
    fromChain: LIFI_CHAIN_IDS[sourceChain],
    toChain: LIFI_CHAIN_IDS.solana,
    fromToken: tokenInfo.address,
    toToken: SOLANA_USDC_MINT,
    fromAmount: String(Math.max(1, fromAmount)),
    fromAddress: getDummyFromAddress(sourceChain),
    toAddress: DUMMY_SOL_ADDRESS,
    skipSimulation: "true",
  });

  const res = await fetch(`https://li.quest/v1/quote?${params.toString()}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LI.FI quote failed (${res.status}): ${errText.slice(0, 160)}`);
  }

  const data = (await res.json()) as Record<string, unknown>;
  const estimate = (data.estimate as Record<string, unknown> | undefined) ?? {};
  const toAmountRaw = Number(estimate.toAmount ?? 0);
  const destinationAmountUsdc =
    toAmountRaw > 0
      ? Number((toAmountRaw / 1e6).toFixed(2))
      : Number(amountUsd.toFixed(2));
  const fromUsd = Number(estimate.fromAmountUsd ?? amountUsd);
  const toUsd = Number(estimate.toAmountUsd ?? destinationAmountUsdc);
  const bridgeFeeUsd = Math.max(0, Number((fromUsd - toUsd).toFixed(2)));
  const executionDuration = Number(estimate.executionDuration ?? 20);

  return {
    provider: "lifi",
    sourceChain,
    sourceToken,
    amountUsd,
    destinationAmountUsdc,
    bridgeFeeUsd,
    estimatedSeconds: Number.isFinite(executionDuration) ? executionDuration : 20,
    routeLabel: `LI.FI (${sourceChain} ${sourceToken} -> Solana USDC)`,
    rawQuote: {
      id: data.id,
      tool: data.tool,
      type: data.type,
      estimate,
    },
  };
}

const QUOTE_CACHE_TTL_MS = 15_000;
const quoteCache = new Map<
  string,
  { quote: CrossChainQuote; expiresAt: number }
>();

export async function fetchCrossChainQuote(
  sourceChain: QuoteSourceChain,
  sourceToken: QuoteSourceToken,
  amountUsd: number
): Promise<CrossChainQuote> {
  if (sourceChain === "base_sepolia") {
    return {
      provider: "cctp_v2",
      sourceChain: "base_sepolia",
      sourceToken: "USDC",
      amountUsd,
      destinationAmountUsdc: Number(amountUsd.toFixed(2)),
      bridgeFeeUsd: 0,
      estimatedSeconds: 15,
      routeLabel: "Circle CCTP V2 FAST (Base Sepolia -> Solana Devnet)",
    };
  }

  if (sourceChain === "solana" && sourceToken === "USDC") {
    return {
      provider: "direct",
      sourceChain: "solana",
      sourceToken: "USDC",
      amountUsd,
      destinationAmountUsdc: Number(amountUsd.toFixed(2)),
      bridgeFeeUsd: 0,
      estimatedSeconds: 2,
      routeLabel: "Direct Solana USDC Settlement",
    };
  }

  const cacheKey = `${sourceChain}:${sourceToken}:${amountUsd.toFixed(2)}`;
  const cached = quoteCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.quote;
  }

  const relayKey = process.env.RELAY_API_KEY;
  const quote = relayKey
    ? await fetchRelayQuote(sourceChain, sourceToken, amountUsd, relayKey)
    : await fetchLifiQuote(sourceChain, sourceToken, amountUsd);

  quoteCache.set(cacheKey, {
    quote,
    expiresAt: Date.now() + QUOTE_CACHE_TTL_MS,
  });

  return quote;
}
