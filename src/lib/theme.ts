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

/** Black or white, whichever reads better. One of the two always reaches 4.58:1; softer blacks do not. */
export const readableOn = (hex: string) => (contrast(hex, "#ffffff") >= contrast(hex, "#000000") ? "#ffffff" : "#000000");

function mix(a: string, b: string, share: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5]
    .map((i) => Math.round(channel(a, i) * share + channel(b, i) * (1 - share)).toString(16).padStart(2, "0"))
    .join("")}`;
}

/** The softest version of the text color that still reads at 4.5:1. */
function mutedInk(ink: string, background: string) {
  for (let share = 0.7; share < 1; share += 0.05) {
    const color = mix(ink, background, share);
    if (contrast(color, background) >= 4.5) return color;
  }
  return ink;
}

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
    "--muted": mutedInk(ink, theme.background),
    "--line": `color-mix(in oklab, ${ink} 14%, ${theme.background})`,
    "--wash": `color-mix(in oklab, ${ink} 5%, ${theme.background})`,
    "--display": { editorial: "var(--font-editorial)", moderna: "var(--font-brand)", classica: "var(--font-classica)" }[theme.font],
    "--radius": { reto: "2px", suave: "14px", redondo: "24px" }[theme.radius],
    colorScheme: dark ? "dark" : "light",
    background: "var(--paper)",
    color: "var(--ink)",
  } as CSSProperties;
}
