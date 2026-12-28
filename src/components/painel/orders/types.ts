import type { Order } from "@/server/db/schema";

/** An order as it arrives over JSON: dates are ISO strings. */
export type BoardOrder = Omit<Order, "createdAt" | "updatedAt"> & { createdAt: string; updatedAt: string };
