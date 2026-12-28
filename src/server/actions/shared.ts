import "server-only";
import type { ZodError } from "zod";
import type { ActionResult } from "@/domain/types";

export const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

export function invalid(error: ZodError): Extract<ActionResult, { ok: false }> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[issue.path.join(".")] ??= issue.message;
  return { ok: false, error: error.issues[0]?.message ?? "Revise os campos", fields };
}
