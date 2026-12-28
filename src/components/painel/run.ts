"use client";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/domain/types";

/** Runs a server action and always tells the merchant what happened. */
export async function run<T>(action: () => Promise<ActionResult<T>>, success?: string): Promise<ActionResult<T>> {
  try {
    const result = await action();
    if (!result.ok) toast(result.error, "bad");
    else if (success) toast(success);
    return result;
  } catch {
    const error = "Sem conexão. Confira a internet e tente de novo";
    toast(error, "bad");
    return { ok: false, error };
  }
}

export const moneyText = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

const stable = (value: unknown) =>
  JSON.stringify(value, (_, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v));
/** Deep equality that ignores key order, to know whether a form has changes. */
export const same = (a: unknown, b: unknown) => stable(a) === stable(b);
