import type { CSSProperties } from "react";
import type { Theme } from "@/domain/types";

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Black or white, whichever reads better on the given color. */
export const readableOn = (hex: string) => (contrast(hex, "#ffffff") >= contrast(hex, "#111111") ? "#ffffff" : "#111111");

/** Merchants pick any colors; this keeps text legible when their pair is too close. */
export function themeStyle(theme: Theme): CSSProperties {
  const ink = contrast(theme.ink, theme.background) >= 4.5 ? theme.ink : readableOn(theme.background);
  const dark = luminance(theme.background) < 0.18;
  return {
    "--paper": theme.background,
    "--surface": dark ? `color-mix(in oklab, #ffffff 7%, ${theme.background})` : "#ffffff",
    "--ink": ink,
    "--accent": theme.accent,
    "--accent-ink": readableOn(theme.accent),
    "--muted": `color-mix(in oklab, ${ink} 70%, ${theme.background})`,
    "--line": `color-mix(in oklab, ${ink} 14%, ${theme.background})`,
    "--wash": `color-mix(in oklab, ${ink} 5%, ${theme.background})`,
    "--display": { editorial: "var(--font-editorial)", moderna: "var(--font-brand)", classica: "var(--font-classica)" }[theme.font],
    "--radius": { reto: "2px", suave: "14px", redondo: "24px" }[theme.radius],
    colorScheme: dark ? "dark" : "light",
    background: "var(--paper)",
    color: "var(--ink)",
  } as CSSProperties;
}
