import { describe, expect, it } from "vitest";
import { type Hours } from "@/domain/types";
import { openState } from "@/domain/hours";

// Sao Paulo is UTC-3 all year (no DST since 2019). 2026-06-10 is a Wednesday.
const SP = "America/Sao_Paulo";
const hours = (windows: Hours["windows"], over: Partial<Hours> = {}): Hours => ({
  timezone: SP,
  paused: false,
  windows,
  ...over,
});
const win = (weekday: number, open: string, close: string) => ({ weekday, open, close });

describe("openState", () => {
  it("is open inside a normal window", () => {
    // Wed 12:00 in Sao Paulo
    expect(openState(hours([win(3, "11:00", "14:00")]), new Date("2026-06-10T15:00:00Z"))).toEqual({
      open: true,
      label: "Aberto até 14:00",
    });
  });

  it("is closed at the exact close minute", () => {
    // Wed 14:00 in Sao Paulo
    expect(openState(hours([win(3, "11:00", "14:00")]), new Date("2026-06-10T17:00:00Z")).open).toBe(false);
  });

  it("stays open across midnight", () => {
    const h = hours([win(3, "18:00", "02:00")]);
    // Thu 01:00 in Sao Paulo
    expect(openState(h, new Date("2026-06-11T04:00:00Z"))).toEqual({ open: true, label: "Aberto até 02:00" });
    // Thu 02:00 in Sao Paulo: closed
    expect(openState(h, new Date("2026-06-11T05:00:00Z")).open).toBe(false);
  });

  it("handles a Saturday window that runs into Sunday", () => {
    const h = hours([win(6, "22:00", "02:00")]);
    // Sun 2026-06-14 01:00 in Sao Paulo
    expect(openState(h, new Date("2026-06-14T04:00:00Z"))).toEqual({ open: true, label: "Aberto até 02:00" });
    // Sun 2026-06-14 03:00 in Sao Paulo: closed
    expect(openState(h, new Date("2026-06-14T06:00:00Z")).open).toBe(false);
  });

  it("treats 00:00 to 00:00 as 24 hours", () => {
    const h = hours([win(3, "00:00", "00:00")]);
    // Wed 23:59 in Sao Paulo
    expect(openState(h, new Date("2026-06-11T02:59:00Z")).open).toBe(true);
    // Thu 00:00 in Sao Paulo: the Wednesday window ends exactly here
    expect(openState(h, new Date("2026-06-11T03:00:00Z")).open).toBe(false);
    // Tue 23:00 in Sao Paulo
    expect(openState(h, new Date("2026-06-10T02:00:00Z")).open).toBe(false);
  });

  it("reports paused before anything else", () => {
    expect(openState(hours([win(3, "00:00", "00:00")], { paused: true }), new Date("2026-06-10T15:00:00Z"))).toEqual({
      open: false,
      label: "Pedidos pausados",
    });
  });

  it("reports closed when there are no windows", () => {
    expect(openState(hours([]), new Date("2026-06-10T15:00:00Z"))).toEqual({ open: false, label: "Fechado" });
  });

  it("names today's next opening", () => {
    // Wed 10:00 in Sao Paulo, opens 11:00 today
    expect(openState(hours([win(3, "11:00", "14:00")]), new Date("2026-06-10T13:00:00Z"))).toEqual({
      open: false,
      label: "Abre hoje às 11:00",
    });
  });

  it("names another day's next opening", () => {
    // Wed 10:00 in Sao Paulo, only Friday opens
    expect(openState(hours([win(5, "09:00", "18:00")]), new Date("2026-06-10T13:00:00Z"))).toEqual({
      open: false,
      label: "Abre sexta às 09:00",
    });
  });

  it("uses the store timezone, not the machine's", () => {
    // 2026-06-10 02:00 UTC is Wed 11:00 in Tokyo but Tue 23:00 in Sao Paulo
    const instant = new Date("2026-06-10T02:00:00Z");
    expect(openState(hours([win(3, "10:00", "12:00")], { timezone: "Asia/Tokyo" }), instant).open).toBe(true);
    expect(openState(hours([win(3, "10:00", "12:00")], { timezone: SP }), instant).open).toBe(false);
  });
});

describe("loja 24 horas", () => {
  it("does not announce midnight as the closing time", () => {
    const windows = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: "00:00", close: "00:00" }));
    const state = openState({ timezone: "America/Sao_Paulo", paused: false, windows }, new Date("2026-06-10T15:00:00Z"));
    expect(state).toEqual({ open: true, label: "Aberto 24 horas" });
  });
});
