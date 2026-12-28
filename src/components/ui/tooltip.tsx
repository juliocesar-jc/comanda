"use client";
import { type ReactNode, useId } from "react";

/** Styled tooltip for icon buttons. The trigger still needs its own aria-label. Never use the title attribute. */
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const id = useId();
  return (
    <span className="group/tip relative inline-flex" aria-describedby={id}>
      {children}
      <span id={id} role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden w-max max-w-56 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-center text-xs font-medium text-paper group-focus-within/tip:block group-hover/tip:block group-hover/tip:animate-[fade_.15s]">
        {text}
      </span>
    </span>
  );
}
