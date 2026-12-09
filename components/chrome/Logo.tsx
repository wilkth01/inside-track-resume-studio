import Image from "next/image";

type Variant = "blue" | "white" | "whiteBlueShield" | "black";
const FILES: Record<"long" | "stacked", Partial<Record<Variant, { src: string; w: number; h: number }>>> = {
  long: {
    blue: { src: "/brand/logos/Widener_Logo_Royal_Blue.png", w: 2016, h: 243 },
    white: { src: "/brand/logos/Widener_Logo_White.png", w: 2016, h: 243 },
    whiteBlueShield: { src: "/brand/logos/Widener_Logo_White_Blue_Shield.png", w: 2016, h: 243 },
    black: { src: "/brand/logos/Widener_Logo_Black.png", w: 2016, h: 243 },
  },
  stacked: {
    blue: { src: "/brand/logos/Widener_Logo_Stacked_Royal_Blue.png", w: 1657, h: 569 },
    white: { src: "/brand/logos/Widener_Logo_Stacked_White.png", w: 1657, h: 569 },
    whiteBlueShield: { src: "/brand/logos/Widener_Logo_Stacked_White_Blue_Shield.png", w: 1657, h: 569 },
  },
};

/**
 * Places the official Widener lockup. Never recreates the wordmark in type.
 * Clear space equal to the shield height is the caller's job (the long lockup's shield is its full height).
 */
export function Logo({ lockup = "long", variant = "blue", height = 28, priority }: { lockup?: "long" | "stacked"; variant?: Variant; height?: number; priority?: boolean }) {
  const f = FILES[lockup][variant];
  if (!f) return <span className="text-xs text-danger-500">Logo artwork not supplied</span>;
  const width = Math.round((f.w / f.h) * height);
  return <Image src={f.src} alt="Widener University" width={width} height={height} priority={priority} style={{ height, width: "auto", maxWidth: "none" }} />;
}
