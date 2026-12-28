import { Bricolage_Grotesque, DM_Mono, Figtree, Newsreader, Young_Serif } from "next/font/google";

export const brandFont = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-brand", display: "swap" });
export const bodyFont = Figtree({ subsets: ["latin"], variable: "--font-body", display: "swap" });
export const ticketFont = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono-face",
  display: "swap",
  preload: false,
});
// Only stores that pick these fonts download them.
export const youngSerif = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-editorial", preload: false });
export const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-classica", preload: false });

export const fontVariables = [brandFont, bodyFont, ticketFont, youngSerif, newsreader].map((f) => f.variable).join(" ");
