import { describe, expect, it } from "vitest";
import { contrast, readableOn, themeStyle } from "@/lib/theme";
import type { Theme } from "@/domain/types";

const theme = (over: Partial<Theme>): Theme => ({
  accent: "#D9401F",
  background: "#FBF7F0",
  ink: "#1F1712",
  font: "editorial",
  radius: "suave",
  menuLayout: "lista",
  ...over,
});

describe("readableOn", () => {
  it("picks black on light colors and white on dark colors", () => {
    expect(readableOn("#FFFF00")).toBe("#000000");
    expect(readableOn("#000000")).toBe("#ffffff");
  });

  it.each(["#00FF00", "#0000FF", "#888888", "#FFFFFF", "#000000"])("keeps 4.5:1 or more on %s", (hex) => {
    expect(contrast(readableOn(hex), hex)).toBeGreaterThanOrEqual(4.5);
  });

  it("reaches 4.5:1 on mid-luminance colors such as #777777", () => {
    expect(contrast(readableOn("#777777"), "#777777")).toBeGreaterThanOrEqual(4.5);
  });

  it("reaches 4.5:1 on the saturated accent #D9401F", () => {
    expect(contrast(readableOn("#D9401F"), "#D9401F")).toBeGreaterThanOrEqual(4.5);
  });
});

describe("themeStyle", () => {
  const badPairs = [
    { ink: "#777777", background: "#888888" },
    { ink: "#FFFFFF", background: "#FFFFFF" },
    { ink: "#FFFF00", background: "#FFFFFF" },
    { ink: "#111111", background: "#101010" },
    { ink: "#333333", background: "#1A1A1A" },
    { ink: "#CCCCCC", background: "#EEEEEE" },
  ];

  it.each(badPairs)("keeps --ink at 4.5:1 for ink $ink on $background", ({ ink, background }) => {
    const style = themeStyle(theme({ ink, background })) as Record<string, string>;
    expect(contrast(style["--ink"], background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["#FF0000", "#00FF00", "#FFFF00", "#1F6FEB"])("keeps --accent-ink at 4.5:1 on accent %s", (accent) => {
    const style = themeStyle(theme({ accent })) as Record<string, string>;
    expect(contrast(style["--accent-ink"], accent)).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps --accent-ink at 4.5:1 on the saturated accent #D9401F", () => {
    const style = themeStyle(theme({ accent: "#D9401F" })) as Record<string, string>;
    expect(contrast(style["--accent-ink"], "#D9401F")).toBeGreaterThanOrEqual(4.5);
  });

  it("keeps --muted text at 4.5:1 when the ink barely passes", () => {
    const background = "#FFFFFF";
    const ink = "#767676";
    expect(contrast(ink, background)).toBeGreaterThanOrEqual(4.5);
    const style = themeStyle(theme({ ink, background })) as Record<string, string>;
    expect(contrast(style["--muted"], background)).toBeGreaterThanOrEqual(4.5);
  });
});
