"use client";
import { useEffect, useRef, useState } from "react";

export type Bar = { key: string; tick: string; label: string; value: number; text: string };

/** Rounds the top of the scale to 1, 2, 2.5 or 5 times a power of ten, split in four. */
function scale(max: number, whole: boolean) {
  if (max <= 0) return { top: whole ? 4 : 10_000, step: whole ? 1 : 2_500 };
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  let step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw)!;
  if (whole) step = Math.max(1, Math.ceil(step));
  return { top: step * 4, step };
}

/** Single-series column chart. Hover, touch or the arrow keys read each value. */
export function Columns({ bars, title, summary, axis }: { bars: Bar[]; title: string; summary: string; axis: "money" | "count" }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const height = 220;
  // Money ticks are in reais; the figure title says so.
  const left = axis === "money" ? 52 : 30;
  const bottom = 24;
  const plot = { w: Math.max(0, width - left - 4), h: height - bottom - 10 };
  const { top, step } = scale(Math.max(...bars.map((b) => b.value)), axis === "count");
  const slot = plot.w / bars.length;
  const bar = Math.max(2, Math.min(24, slot - 2));
  const y = (v: number) => 10 + plot.h - (v / top) * plot.h;
  const every = Math.max(1, Math.ceil(bars.length / Math.max(2, Math.floor(plot.w / 52))));
  const axisText = (v: number) =>
    axis === "count" ? String(v) : new Intl.NumberFormat("pt-BR", { notation: v >= 100_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(v / 100);
  const current = active === null ? null : bars[active];

  const keys = (e: React.KeyboardEvent) => {
    const from = active ?? -1;
    const to = e.key === "ArrowRight" ? from + 1 : e.key === "ArrowLeft" ? from - 1 : e.key === "Home" ? 0 : e.key === "End" ? bars.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    setActive(Math.min(bars.length - 1, Math.max(0, to)));
  };

  return (
    <figure className="min-w-0">
      <figcaption className="mb-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-sm text-muted">{summary}</p>
      </figcaption>
      <div ref={box} className="relative" style={{ height }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            tabIndex={0}
            role="group"
            aria-label={`${title}. ${summary} Use as setas para ler cada valor.`}
            onKeyDown={keys}
            onFocus={() => setActive((a) => a ?? bars.length - 1)}
            onBlur={() => setActive(null)}
            onPointerLeave={() => setActive(null)}
            onPointerMove={(e) => {
              const x = e.clientX - e.currentTarget.getBoundingClientRect().left - left;
              setActive(Math.min(bars.length - 1, Math.max(0, Math.floor(x / slot))));
            }}
            onPointerDown={(e) => {
              const x = e.clientX - e.currentTarget.getBoundingClientRect().left - left;
              setActive(Math.min(bars.length - 1, Math.max(0, Math.floor(x / slot))));
            }}
            className="block touch-pan-y select-none"
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i}>
                <line x1={left} x2={width - 4} y1={y(step * i)} y2={y(step * i)} stroke="var(--line)" />
                <text x={left - 6} y={y(step * i) + 4} textAnchor="end" fontSize="11" fill="var(--muted)" className="tabular">{axisText(step * i)}</text>
              </g>
            ))}
            {bars.map((b, i) => {
              const x = left + i * slot + (slot - bar) / 2;
              const h = (b.value / top) * plot.h;
              const r = Math.min(4, bar / 2, h);
              const base = y(0);
              return (
                <g key={b.key}>
                  {active === i && <rect x={left + i * slot} y={10} width={slot} height={plot.h} fill="var(--wash)" />}
                  {h > 0 && <path d={`M${x} ${base}v${-(h - r)}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} fill="var(--accent)" opacity={active === null || active === i ? 1 : 0.55} />}
                  {(bars.length - 1 - i) % every === 0 && (
                    <text x={Math.min(width - 16, left + i * slot + slot / 2)} y={height - 6} textAnchor="middle" fontSize="11" fill="var(--muted)">{b.tick}</text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        {current && (
          <div aria-hidden className="pointer-events-none absolute top-0 z-10 w-max -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-center text-xs text-paper shadow-lg" style={{ left: Math.min(width - 70, Math.max(70, left + (active! + 0.5) * slot)) }}>
            <span className="tabular block text-sm font-bold">{current.text}</span>
            {current.label}
          </div>
        )}
      </div>
      <p aria-live="polite" className="sr-only">{current ? `${current.label}: ${current.text}` : ""}</p>
      <details className="mt-2 text-sm">
        <summary className="flex min-h-11 items-center font-semibold text-accent">Ver em tabela</summary>
        <div className="max-h-56 overflow-y-auto">
          <table className="w-full">
            <caption className="sr-only">{title}</caption>
            <tbody>
              {bars.map((b) => (
                <tr key={b.key} className="border-t border-line">
                  <th scope="row" className="py-1 text-left font-normal">{b.label}</th>
                  <td className="tabular py-1 text-right font-semibold">{b.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
