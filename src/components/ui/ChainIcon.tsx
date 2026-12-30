interface ChainIconProps {
  id:
    | "base"
    | "base_sepolia"
    | "tron"
    | "arbitrum"
    | "polygon"
    | "solana"
    | "usdc"
    | "usdt"
    | "sol"
    | "bonk";
  size?: number;
  tokenOverlay?: "usdc" | "usdt";
}

const SRC_MAP: Record<ChainIconProps["id"], string> = {
  base: "/chains/base.png",
  base_sepolia: "/chains/base.png",
  tron: "/chains/tron.png",
  arbitrum: "/chains/arbitrum.png",
  polygon: "/chains/polygon.png",
  solana: "/chains/solana.png",
  sol: "/chains/solana.png",
  usdc: "/chains/usdc.png",
  usdt: "/chains/usdt.png",
  bonk: "/chains/bonk.png",
};

export function ChainIcon({ id, size = 24, tokenOverlay }: ChainIconProps) {
  const overlaySize = Math.max(12, Math.round(size * 0.52));

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      <img
        src={SRC_MAP[id]}
        alt=""
        width={size}
        height={size}
        className="h-full w-full rounded-full object-cover shadow-[0_2px_6px_rgba(10,10,20,0.16),inset_0_1px_1px_rgba(255,255,255,0.4)]"
      />
      {tokenOverlay ? (
        <img
          src={SRC_MAP[tokenOverlay]}
          alt=""
          width={overlaySize}
          height={overlaySize}
          style={{ width: `${overlaySize}px`, height: `${overlaySize}px` }}
          className="absolute -bottom-0.5 -right-0.5 rounded-full border-[1.5px] border-[#FFFFFF] bg-[#FFFFFF] object-cover shadow-xs"
        />
      ) : null}
    </span>
  );
}
