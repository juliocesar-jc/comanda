"use client";
import { CircleAlert, CircleCheck } from "lucide-react";
import { useSyncExternalStore } from "react";

type Toast = { id: number; text: string; tone: "good" | "bad" };
let toasts: Toast[] = [];
const empty: Toast[] = [];
const listeners = new Set<() => void>();
const set = (next: Toast[]) => {
  toasts = next;
  listeners.forEach((l) => l());
};
let counter = 0;

export function toast(text: string, tone: Toast["tone"] = "good") {
  const id = ++counter;
  set([...toasts, { id, text, tone }].slice(-3));
  setTimeout(() => set(toasts.filter((t) => t.id !== id)), 4500);
}

export function Toaster() {
  const list = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => toasts,
    () => empty,
  );
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-[100] mx-auto grid max-w-sm gap-2">
      {list.map((t) => (
        <p key={t.id} className="flex animate-[rise_.25s] items-center gap-2.5 rounded-xl bg-[#171a3b] px-4 py-3 text-[15px] font-medium text-white shadow-xl">
          {t.tone === "good" ? <CircleCheck className="size-5 shrink-0 text-[#8fe3b8]" /> : <CircleAlert className="size-5 shrink-0 text-[#ffc4d0]" />}
          {t.text}
        </p>
      ))}
    </div>
  );
}
