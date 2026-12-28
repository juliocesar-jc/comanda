"use client";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { authClient } from "@/lib/auth-client";

export function SignOut() {
  const [busy, setBusy] = useState(false);
  async function leave() {
    setBusy(true);
    const result = await authClient.signOut().catch(() => null);
    // Full load on purpose: drops every page rendered for the signed-in user.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (result && !result.error) window.location.assign("/");
    else {
      setBusy(false);
      toast("Não foi possível sair. Tente de novo", "bad");
    }
  }
  return (
    <Button variant="ghost" onClick={leave} loading={busy}>
      <LogOut aria-hidden className="size-4" /> Sair
    </Button>
  );
}
