"use client";
import { ArrowRight } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { slugify } from "@/domain/format";
import type { Theme } from "@/domain/types";
import { cn } from "@/lib/cn";
import { contrast, themeStyle } from "@/lib/theme";
import { createStore } from "@/server/actions/store";

const segments = ["Hamburgueria", "Pizzaria", "Lanchonete", "Marmitaria", "Japonesa", "Açaí e sorvetes", "Doceria", "Outro"];
const colors = [
  ["#c2341a", "Tomate"],
  ["#146c4a", "Folha"],
  ["#2836c4", "Carbono"],
  ["#8a1f4d", "Beterraba"],
  ["#a34a00", "Caramelo"],
  ["#171a3b", "Café"],
];

export function Onboarding({ host }: { host: string }) {
  const [name, setName] = useState("");
  const [typedSlug, setTypedSlug] = useState<string | null>(null);
  const [segment, setSegment] = useState(segments[0]);
  const [accent, setAccent] = useState(colors[0][0]);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const slug = typedSlug ?? slugify(name);

  const theme: Theme = { accent, background: "#fbf7f0", ink: "#1f1712", font: "editorial", radius: "suave", menuLayout: "lista" };
  const faint = contrast(accent, theme.background) < 3;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setFailure("");
    try {
      const result = await createStore({ name, slug, segment, accent });
      if (result.ok) {
        toast("Loja criada");
        // Full load on purpose: the action has already re-rendered this page for the new owner.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/painel/cardapio");
        return;
      }
      setErrors(result.fields ?? {});
      if (!result.fields) setFailure(result.error);
    } catch {
      setFailure("Sem conexão. Tente de novo.");
    }
    setBusy(false);
  }

  return (
    <div className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="lg:col-start-1">
        <h1 className="text-4xl font-extrabold sm:text-6xl">Vamos abrir a sua loja.</h1>
        <p className="mt-3 text-lg text-muted">Quatro escolhas. Dá para mudar quase tudo depois no painel.</p>
      </div>

      <aside aria-label="Prévia da loja" className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div aria-hidden className="overflow-hidden rounded-[1.75rem] border-[6px] border-ink shadow-xl" style={themeStyle(theme)}>
          <div className="bg-accent px-5 pt-6 pb-5 text-accent-ink">
            <p className="font-display text-3xl leading-tight break-words">{name.trim() || "Sua loja"}</p>
            <p className="text-sm">{segment}</p>
          </div>
          <div className="p-4">
            <p className="truncate font-ticket text-xs text-muted">{host}/loja/{slug || "sua-loja"}</p>
            <div className="mt-3 flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-3">
              <span>
                <span className="block font-bold">Seu primeiro prato</span>
                <span className="text-sm text-muted">R$ 28,00</span>
              </span>
              <span className="rounded-control bg-accent px-3 py-2 text-sm font-bold text-accent-ink">Adicionar</span>
            </div>
          </div>
        </div>
      </aside>

      <form method="post" onSubmit={submit} className="grid gap-7 lg:col-start-1">
        <Field label="Nome da loja" name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Lanches da Praça" autoComplete="organization" required minLength={2} maxLength={60} error={errors.name} />
        <Field
          label="Endereço da loja"
          name="slug"
          value={slug}
          onChange={(e) => setTypedSlug(e.target.value.toLowerCase().replace(/\s/g, "-").replace(/[^a-z0-9-]/g, ""))}
          onBlur={() => typedSlug !== null && setTypedSlug(slugify(typedSlug) || null)}
          autoCapitalize="none"
          spellCheck={false}
          required
          minLength={3}
          maxLength={40}
          error={errors.slug}
          hint={<span className="break-all font-ticket">{host}/loja/{slug || "sua-loja"}</span>}
        />
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">O que você vende</legend>
          <div className="flex flex-wrap gap-2">
            {segments.map((item) => (
              <label key={item} className="flex min-h-11 items-center rounded-full border border-line bg-surface px-4 text-[15px] font-medium has-checked:border-ink has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent">
                <input type="radio" name="segment" className="sr-only" checked={segment === item} onChange={() => setSegment(item)} />
                {item}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Cor principal</legend>
          <div className="flex flex-wrap items-center gap-3">
            {colors.map(([hex, label]) => (
              <label key={hex} className="relative grid size-11 place-items-center rounded-full ring-offset-2 ring-offset-paper has-checked:ring-2 has-checked:ring-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-accent" style={{ background: hex }}>
                <input type="radio" name="accent" aria-label={label} className="sr-only" checked={accent === hex} onChange={() => setAccent(hex)} />
              </label>
            ))}
            <label className={cn("flex min-h-11 items-center gap-2 rounded-full border border-line bg-surface pr-4 pl-1.5 text-[15px] font-medium", !colors.some(([hex]) => hex === accent) && "border-ink")}>
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="size-8 cursor-pointer rounded-full border-0 bg-transparent p-0" />
              Outra cor
            </label>
          </div>
          {faint && <p className="mt-2 text-sm font-medium text-warn">Essa cor é bem clara. Os botões podem sumir no fundo da loja.</p>}
        </fieldset>
        {failure && <p role="alert" className="rounded-control border border-bad/40 bg-bad/10 px-4 py-3 font-medium text-bad">{failure}</p>}
        <Button type="submit" size="lg" loading={busy} className="sm:justify-self-start">
          Criar loja e montar o cardápio <ArrowRight aria-hidden className="size-5 max-[24rem]:hidden" />
        </Button>
      </form>
    </div>
  );
}
