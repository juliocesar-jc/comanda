"use client";
import { createContext, useContext, useEffect } from "react";
import { cn } from "@/lib/cn";

export type SavedAddress = { id: string; label: string; street: string; complement: string };

/** Lets the signed-in data, streamed from the server, fill the form the guest is already using. */
export const CheckoutFill = createContext<{
  delivery: boolean;
  street: string;
  fillName: (name: string) => void;
  fillAddress: (address: SavedAddress) => void;
}>({ delivery: false, street: "", fillName: () => {}, fillAddress: () => {} });

export function AccountFill({ name, addresses }: { name: string; addresses: SavedAddress[] }) {
  const { delivery, street, fillName, fillAddress } = useContext(CheckoutFill);
  const first = addresses[0];

  useEffect(() => fillName(name), [name, fillName]);
  useEffect(() => {
    if (first) fillAddress(first);
  }, [first, fillAddress]);

  if (!delivery || addresses.length === 0) return null;
  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-semibold">Seus endereços</p>
      <div className="flex flex-wrap gap-2">
        {addresses.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={street === a.street}
            onClick={() => fillAddress({ ...a, id: "" })}
            className={cn("min-h-11 rounded-control border-2 px-3 text-left text-sm", street === a.street ? "border-ink" : "border-line")}
          >
            <span className="block font-semibold">{a.label}</span>
            <span className="block text-muted">{a.street}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
