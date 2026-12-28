"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Checks for a new status while the tab is visible, then reloads the server page. */
export function OrderPoller({ token, status }: { token: string; status: string }) {
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    async function check() {
      clearTimeout(timer);
      if (stopped || document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/pedido/${token}`, { cache: "no-store" });
        // In the hosted demo the API may not know this order, but the page does.
        if (response.status === 404 || (response.ok && (await response.json()).status !== status)) router.refresh();
      } catch {}
      clearTimeout(timer);
      if (!stopped) timer = setTimeout(check, 8000);
    }
    const onVisible = () => void check();
    timer = setTimeout(check, 8000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [token, status, router]);
  return null;
}
