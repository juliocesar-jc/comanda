"use client";
import { LogOut } from "lucide-react";
import { useOptimistic, useTransition } from "react";
import type { Hours } from "@/domain/types";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { saveStore } from "@/server/actions/store";
import { run } from "./run";

export function PauseSwitch({ hours, compact }: { hours: Hours; compact?: boolean }) {
  const [paused, setPaused] = useOptimistic(hours.paused);
  const [busy, start] = useTransition();
  const toggle = () =>
    start(async () => {
      setPaused(!paused);
      await run(() => saveStore({ hours: { ...hours, paused: !paused } }), paused ? "Pedidos retomados" : "Pedidos pausados. A loja não recebe novos");
    });
  return (
    <button type="button" role="switch" aria-checked={!paused} aria-label="Receber pedidos" disabled={busy} onClick={toggle} className={cn("flex min-h-11 items-center gap-2.5 rounded-control border px-3 text-sm font-bold transition", paused ? "border-transparent bg-copy-pink text-[#171a3b]" : "border-line bg-surface", !compact && "w-full justify-between")}>
      <span className="flex items-center gap-2">
        <span aria-hidden className={cn("size-2.5 rounded-full", paused ? "bg-[#b3261e]" : "bg-good")} />
        {paused ? "Pausado" : "Recebendo"}
      </span>
      {!compact && <span className="text-xs font-semibold text-muted underline underline-offset-2">{paused ? "Retomar" : "Pausar"}</span>}
    </button>
  );
}

export function SignOut({ className }: { className?: string }) {
  const out = async () => {
    await authClient.signOut();
    // A full load drops every cached piece of the previous session.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/entrar");
  };
  return (
    <button type="button" onClick={out} className={cn("flex min-h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold text-muted hover:bg-wash hover:text-ink", className)}>
      <LogOut aria-hidden className="size-4" />
      Sair
    </button>
  );
}
