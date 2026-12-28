"use client";

import { BridgeKit } from "@circle-fin/bridge-kit";
import { createViemAdapterFromProvider } from "@circle-fin/adapter-viem-v2";
import { PublicKey } from "@solana/web3.js";
import type { EIP1193Provider } from "viem";
import { baseSepolia } from "viem/chains";

export interface CctpBridgeResult {
  sourceTxHash: string;
  solanaTxHash?: string;
  explorerBaseSepoliaUrl: string;
  explorerSolanaDevnetUrl?: string;
  steps: Array<{
    name: string;
    state: string;
    txHash?: string;
  }>;
}

// Vibed Sandbox returns "SANDBOX-no-real-address" instead of a real Solana pubkey.
// Fall back to a valid Solana Devnet treasury/demo pubkey for CCTP V2 minting.
const DEFAULT_SOLANA_DEVNET_TREASURY =
  process.env.NEXT_PUBLIC_SOLANA_DEVNET_TREASURY ||
  "5YNmS1R9nNSCDzb5a7mMJ1dwK9uHeAAF4CmPEwKgVWr8";

function resolveValidSolanaPubkey(rawAddress: string): string {
  const trimmed = rawAddress.trim();
  if (trimmed && !trimmed.startsWith("SANDBOX")) {
    try {
      const pk = new PublicKey(trimmed);
      return pk.toBase58();
    } catch {
      // Fall through to valid Devnet treasury pubkey
    }
  }
  return new PublicKey(DEFAULT_SOLANA_DEVNET_TREASURY).toBase58();
}

function getInjectedProvider(): EIP1193Provider {
  if (typeof window === "undefined") {
    throw new Error("CCTP bridge can only run in a browser");
  }
  const eth = (window as unknown as { ethereum?: EIP1193Provider }).ethereum;
  if (!eth) {
    throw new Error(
      "No EVM wallet detected. Install MetaMask or Coinbase Wallet to use Real On-Chain Testnet mode."
    );
  }
  return eth;
}

async function ensureBaseSepolia(ethereum: EIP1193Provider) {
  await ethereum.request({ method: "eth_requestAccounts" });
  const targetChainHex = `0x${baseSepolia.id.toString(16)}`;
  const rpcUrl =
    process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || "https://sepolia.base.org";

  try {
    await ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: targetChainHex }],
    });
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? (err as { code: number }).code
        : undefined;
    if (code === 4902) {
      await ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: targetChainHex,
            chainName: "Base Sepolia",
            nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
            rpcUrls: [rpcUrl],
            blockExplorerUrls: ["https://sepolia.basescan.org"],
          },
        ],
      });
    } else {
      throw err;
    }
  }
}

export async function bridgeBaseSepoliaToSolanaDevnet(params: {
  amountUsdc: string;
  solanaRecipientAddress: string;
  onStatus?: (message: string) => void;
}): Promise<CctpBridgeResult> {
  const { amountUsdc, solanaRecipientAddress, onStatus } = params;
  const ethereum = getInjectedProvider();
  const recipientAddress = resolveValidSolanaPubkey(solanaRecipientAddress);

  onStatus?.("Connecting EVM wallet and switching to Base Sepolia…");
  await ensureBaseSepolia(ethereum);

  onStatus?.("Initializing Circle Bridge Kit (CCTP V2 FAST mode)…");
  const adapter = await createViemAdapterFromProvider({
    provider: ethereum,
  });

  const kit = new BridgeKit();
  onStatus?.("Please approve USDC and sign the CCTP V2 burn on Base Sepolia…");

  const result = await kit.bridge({
    from: {
      adapter,
      chain: "Base_Sepolia",
    },
    to: {
      chain: "Solana_Devnet",
      recipientAddress,
      useForwarder: true,
    },
    amount: amountUsdc,
    config: {
      transferSpeed: "FAST",
    },
  });

  const steps = (result.steps ?? []).map((s) => ({
    name: s.name,
    state: s.state,
    txHash: s.txHash,
  }));

  const burnStep =
    steps.find((s) => s.name.toLowerCase().includes("burn") && s.txHash) ??
    steps.find((s) => s.txHash && s.txHash.startsWith("0x"));

  if (!burnStep?.txHash) {
    throw new Error("CCTP V2 bridge did not return a Base Sepolia burn tx hash");
  }

  const mintStep = steps.find(
    (s) =>
      (s.name.toLowerCase().includes("mint") ||
        s.name.toLowerCase().includes("forward")) &&
      s.txHash &&
      !s.txHash.startsWith("0x")
  );

  return {
    sourceTxHash: burnStep.txHash,
    solanaTxHash: mintStep?.txHash,
    explorerBaseSepoliaUrl: `https://sepolia.basescan.org/tx/${burnStep.txHash}`,
    explorerSolanaDevnetUrl: mintStep?.txHash
      ? `https://explorer.solana.com/tx/${mintStep.txHash}?cluster=devnet`
      : undefined,
    steps,
  };
}
