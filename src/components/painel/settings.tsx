"use client";
import { Check, Circle, Copy, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Switch, inputClass } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { weekdayNames } from "@/domain/hours";
import type { Contact, Hours, Store } from "@/domain/types";
import { cn } from "@/lib/cn";
import { saveStore } from "@/server/actions/store";
import { run, same } from "./run";
import { Page, Panel } from "./shared";
import { IconButton, SaveBar } from "./ui";

export type LiveCheck = { ok: boolean; required: boolean; text: string; href: string };

const formOf = (s: Store) => ({ name: s.name, segment: s.segment, contact: s.contact, windows: s.hours.windows });
/** Monday first, as people read a week. */
const week = [1, 2, 3, 4, 5, 6, 0];

export function Settings({ store, checks, children }: { store: Store; checks: LiveCheck[]; children: React.ReactNode }) {
  const saved = formOf(store);
  const [form, setForm] = useState(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [live, setLive] = useOptimistic(store.live);
  const [publishing, start] = useTransition();
  const dirty = !same(form, saved);
  const contact = (change: Partial<Contact>) => setForm((f) => ({ ...f, contact: { ...f.contact, ...change } }));
  const missing = checks.filter((c) => c.required && !c.ok);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async () => {
    const found: Record<string, string> = {};
    if (form.name.trim().length < 2) found.name = "O nome precisa de pelo menos 2 letras";
    for (const key of ["phone", "whatsapp"] as const)
      if (form.contact[key] && !/^\d{10,11}$/.test(form.contact[key])) found[`contact.${key}`] = "Informe o número com DDD";
    if (form.windows.some((w) => !w.open || !w.close)) found.windows = "Preencha o início e o fim de todos os horários";
    setErrors(found);
    if (Object.keys(found).length) return toast(Object.values(found)[0], "bad");
    setSaving(true);
    const result = await run(
      () => saveStore({ name: form.name.trim(), segment: form.segment, contact: form.contact, hours: { ...store.hours, windows: form.windows } }),
      "Ajustes salvos",
    );
    if (!result.ok) setErrors(result.fields ?? {});
    else setForm((f) => ({ ...f, name: f.name.trim() }));
    setSaving(false);
  };

  const digits = (v: string) => v.replace(/\D/g, "").slice(0, 11);

  return (
    <Page title="Ajustes da loja">
      <div className="grid grid-cols-1 gap-5">
        <div id="publicar" className="scroll-mt-20">
          <Panel className={cn(live && "border-good")}>
            <Switch
              label={live ? "Loja publicada" : "Publicar a loja"}
              hint={live ? "Seus clientes já podem pedir pelo link." : missing.length ? "Resolva os itens abaixo para publicar." : "Tudo certo. Pode publicar."}
              checked={live}
              disabled={publishing || (!live && missing.length > 0)}
              onChange={(value) => start(async () => { setLive(value); await run(() => saveStore({ live: value }), value ? "Loja publicada" : "Loja fora do ar"); })}
            />
            <ul className="tear-line mt-4 grid gap-x-6 pt-2 sm:grid-cols-2">
              {checks.map((c) => (
                <li key={c.text} className="flex min-h-11 items-center gap-2.5 text-sm">
                  {c.ok ? <Check aria-label="Pronto" className="size-4 shrink-0 text-good" /> : <Circle aria-label="Falta" className={cn("size-4 shrink-0", c.required ? "text-warn" : "text-muted")} />}
                  {c.ok ? <span className="text-muted">{c.text}</span> : (
                    <Link href={c.href} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2">{c.text}{!c.required && " (recomendado)"}</Link>
                  )}
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div id="dados" className="scroll-mt-20">
          <Panel title="Dados da loja">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome da loja" maxLength={60} value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <Field label="Tipo de comida" maxLength={40} value={form.segment} placeholder="Ex.: Hamburgueria" onChange={(e) => setForm({ ...form, segment: e.target.value })} />
              <Field label="WhatsApp com DDD" type="tel" inputMode="numeric" value={form.contact.whatsapp} error={errors["contact.whatsapp"]} placeholder="11999998888" onChange={(e) => contact({ whatsapp: digits(e.target.value) })} />
              <Field label="Telefone com DDD" type="tel" inputMode="numeric" value={form.contact.phone} error={errors["contact.phone"]} placeholder="Opcional" onChange={(e) => contact({ phone: digits(e.target.value) })} />
              <Field label="Instagram" maxLength={60} autoCapitalize="none" value={form.contact.instagram} placeholder="suaLoja" hint="Sem o arroba" onChange={(e) => contact({ instagram: e.target.value.replace(/[@\s]/g, "") })} />
              <Field label="Rua e número" maxLength={160} value={form.contact.street} onChange={(e) => contact({ street: e.target.value })} />
              <Field label="Bairro" maxLength={80} value={form.contact.neighborhood} onChange={(e) => contact({ neighborhood: e.target.value })} />
              <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-3">
                <Field label="Cidade" maxLength={80} value={form.contact.city} onChange={(e) => contact({ city: e.target.value })} />
                <Field label="UF" maxLength={2} value={form.contact.state} onChange={(e) => contact({ state: e.target.value.toUpperCase().replace(/[^A-Z]/g, "") })} />
              </div>
            </div>
          </Panel>
        </div>

        <div id="horarios" className="scroll-mt-20">
          <Panel title="Horário de funcionamento" hint="Fora desses horários a loja não aceita pedidos. Se fecha depois da meia-noite, é só colocar, por exemplo, 18:00 até 02:00.">
            <HoursEditor windows={form.windows} onChange={(windows) => setForm({ ...form, windows })} />
            {errors.windows && <p role="alert" className="mt-2 text-sm font-medium text-bad">{errors.windows}</p>}
          </Panel>
        </div>
        {children}
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => { setForm(saved); setErrors({}); }} />
    </Page>
  );
}

function HoursEditor({ windows, onChange }: { windows: Hours["windows"]; onChange: (w: Hours["windows"]) => void }) {
  const full = windows.length >= 28;
  const copy = (day: number) => {
    const source = windows.filter((w) => w.weekday === day);
    onChange(week.flatMap((weekday) => source.map((w) => ({ ...w, weekday }))));
    toast(`Horário de ${weekdayNames[day].toLowerCase()} copiado para todos os dias. Falta salvar`);
  };
  return (
    <ul className="divide-y divide-line">
      {week.map((day) => {
        const mine = windows.map((w, index) => ({ ...w, index })).filter((w) => w.weekday === day);
        const set = (index: number, change: Partial<Hours["windows"][number]>) => onChange(windows.map((w, i) => (i === index ? { ...w, ...change } : w)));
        const name = weekdayNames[day];
        return (
          <li key={day} className="grid grid-cols-1 gap-2 py-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
            <p className="font-bold sm:pt-2.5">{name}{!mine.length && <span className="ml-2 text-sm font-semibold text-muted sm:hidden">Fechado</span>}</p>
            <div className="grid min-w-0 grid-cols-1 gap-2">
              {!mine.length && <p className="hidden pt-2.5 text-sm text-muted sm:block">Fechado</p>}
              {mine.map((w, n) => (
                <div key={w.index}>
                  <div className="flex items-center gap-1.5">
                    <input type="time" aria-label={`${name}, período ${n + 1}, abre às`} value={w.open} onChange={(e) => set(w.index, { open: e.target.value })} className={cn(inputClass, "tabular min-w-0 flex-1 px-1.5 max-sm:[&::-webkit-calendar-picker-indicator]:hidden sm:max-w-32")} />
                    <span className="shrink-0 text-sm text-muted">até</span>
                    <input type="time" aria-label={`${name}, período ${n + 1}, fecha às`} value={w.close} onChange={(e) => set(w.index, { close: e.target.value })} className={cn(inputClass, "tabular min-w-0 flex-1 px-1.5 max-sm:[&::-webkit-calendar-picker-indicator]:hidden sm:max-w-32")} />
                    <IconButton label={`Remover período de ${name.toLowerCase()}`} onClick={() => onChange(windows.filter((_, i) => i !== w.index))}><X className="size-4" /></IconButton>
                  </div>
                  {w.open && w.close && w.close <= w.open && (
                    <p className="mt-0.5 text-xs font-semibold text-muted">{w.close === w.open ? "Aberto por 24 horas" : `Fecha às ${w.close} do dia seguinte`}</p>
                  )}
                </div>
              ))}
              <div className="flex flex-wrap gap-x-2">
                <Button variant="ghost" size="sm" className="h-11 text-accent" disabled={full} onClick={() => onChange([...windows, { weekday: day, open: mine.length ? "11:00" : "18:00", close: mine.length ? "14:00" : "23:00" }])}>
                  <Plus aria-hidden className="size-4" /> {mine.length ? "Outro período" : "Abrir neste dia"}
                </Button>
                {mine.length > 0 && (
                  <Button variant="ghost" size="sm" className="h-11 text-muted" onClick={() => copy(day)}>
                    <Copy aria-hidden className="size-4" /> Copiar para os outros dias
                  </Button>
                )}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
