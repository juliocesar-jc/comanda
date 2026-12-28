import type { Hours } from "./types";

export const weekdayNames = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"] as const;

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const DAY = 1440;
const WEEK = 7 * DAY;

function localMinuteOfWeek(now: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return day * DAY + Number(get("hour")) * 60 + Number(get("minute"));
}

export type OpenState = { open: boolean; label: string };

/** Handles windows that cross midnight, including Saturday into Sunday. */
export function openState(hours: Hours, now: Date): OpenState {
  if (hours.paused) return { open: false, label: "Pedidos pausados" };
  if (hours.windows.length === 0) return { open: false, label: "Fechado" };

  const at = localMinuteOfWeek(now, hours.timezone);
  let next: { wait: number; weekday: number; open: string } | null = null;
  for (const w of hours.windows) {
    const start = w.weekday * DAY + minutes(w.open);
    const length = (minutes(w.close) - minutes(w.open) + DAY) % DAY || DAY;
    const since = (at - start + WEEK) % WEEK;
    if (since < length) return { open: true, label: length === DAY ? "Aberto 24 horas" : `Aberto até ${w.close}` };
    const wait = WEEK - since;
    if (!next || wait < next.wait) next = { wait, weekday: w.weekday, open: w.open };
  }
  const today = Math.floor(at / DAY);
  const when = next!.weekday === today && next!.wait < DAY ? "hoje" : weekdayNames[next!.weekday].toLowerCase();
  return { open: false, label: `Abre ${when} às ${next!.open}` };
}
