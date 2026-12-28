"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const KEY = "comanda:som";
const listeners = new Set<() => void>();
const read = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** A short counter bell, made on the spot so there is no audio file to load. */
function ring(ctx: AudioContext) {
  [0, 0.18, 0.5, 0.68].forEach((at, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + at;
    osc.type = "triangle";
    osc.frequency.value = i % 2 ? 1318.5 : 988;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  });
}

export function useNewOrderSound() {
  const enabled = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    read,
    () => false,
  );
  const [ready, setReady] = useState(false);
  const context = useRef<AudioContext | null>(null);

  const unlock = async () => {
    context.current ??= new AudioContext();
    await context.current.resume();
    setReady(context.current.state === "running");
  };

  // Browsers only allow audio after a tap, so a remembered choice waits for the first one.
  useEffect(() => {
    if (!enabled || ready) return;
    const wake = () => void unlock();
    window.addEventListener("pointerdown", wake, { once: true });
    return () => window.removeEventListener("pointerdown", wake);
  }, [enabled, ready]);

  const toggle = async () => {
    const next = !(enabled && ready);
    try {
      localStorage.setItem(KEY, next ? "1" : "0");
    } catch {}
    listeners.forEach((l) => l());
    if (next) {
      await unlock();
      ring(context.current!);
    }
  };
  const play = () => {
    if (read() && context.current?.state === "running") ring(context.current);
  };
  return { enabled, ready, toggle, play };
}
