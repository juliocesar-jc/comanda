"use client";
import { Check, ChevronDown, ChevronUp, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { Field, TextArea, inputClass } from "@/components/ui/field";
import { sectionLabels } from "@/config/brand";
import { type Banner, type Category, type Product, type Section, type Store, type Theme, sectionKinds } from "@/domain/types";
import { cn } from "@/lib/cn";
import { contrast, readableOn } from "@/lib/theme";
import { saveStore } from "@/server/actions/store";
import { ImageUpload } from "../image-upload";
import { run, same } from "../run";
import { Page, Panel } from "../shared";
import { IconButton, SaveBar, Segmented, Toggle } from "../ui";
import { Banners } from "./banners";
import { type Look, Preview } from "./preview";

const presets = [
  { name: "Brasa", accent: "#D9401F", background: "#FBF7F0", ink: "#1F1712" },
  { name: "Carbono", accent: "#2836C4", background: "#FBFAF5", ink: "#171A3B" },
  { name: "Horta", accent: "#2F6B3A", background: "#F7F8F1", ink: "#17251A" },
  { name: "Açaí", accent: "#6B2A7A", background: "#FBF7FB", ink: "#24122B" },
  { name: "Balcão à noite", accent: "#FFB703", background: "#16151A", ink: "#F5F1E8" },
];

const lookOf = (s: Store): Look => ({
  theme: s.theme,
  logoUrl: s.logoUrl,
  coverUrl: s.coverUrl,
  tagline: s.tagline,
  about: s.about,
  // Every section appears in the list, even if an older store never saved it.
  sections: [...s.sections, ...sectionKinds.filter((k) => !s.sections.some((x) => x.kind === k)).map((kind) => ({ kind, enabled: false, title: "" }))],
});

export function AppearanceEditor({ store, categories, products, banners }: { store: Store; categories: Category[]; products: Product[]; banners: Banner[] }) {
  const saved = lookOf(store);
  const [look, setLook] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<Record<string, string>>({});
  const dirty = !same(look, saved);
  const set = (change: Partial<Look>) => setLook((l) => ({ ...l, ...change }));
  const theme = (change: Partial<Theme>) => setLook((l) => ({ ...l, theme: { ...l.theme, ...change } }));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = async () => {
    setSaving(true);
    const result = await run(() => saveStore(look), "Aparência salva");
    setError(result.ok ? {} : (result.fields ?? {}));
    setSaving(false);
  };
  const move = (i: number, by: number) => {
    const sections = [...look.sections];
    [sections[i], sections[i + by]] = [sections[i + by], sections[i]];
    set({ sections });
  };
  const section = (i: number, change: Partial<Section>) => set({ sections: look.sections.map((s, j) => (j === i ? { ...s, ...change } : s)) });

  const { ink, background, accent } = look.theme;
  const warnings = [
    contrast(ink, background) < 4.5 && `O texto quase não aparece nesse fundo. Na loja vamos usar ${readableOn(background) === "#ffffff" ? "branco" : "preto"} no lugar.`,
    contrast(accent, background) < 3 && "A cor de destaque quase some no fundo. Botões e preços podem passar despercebidos.",
  ].filter((w): w is string => !!w);

  return (
    <Page title="Aparência" lead="Deixe a loja com a cara do seu negócio." className="max-w-6xl">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Cores">
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => {
                const on = p.accent === accent && p.background === background && p.ink === ink;
                return (
                  <button key={p.name} type="button" aria-pressed={on} onClick={() => theme({ accent: p.accent, background: p.background, ink: p.ink })} className={cn("flex min-h-11 items-center gap-2 rounded-full border py-1 pr-3.5 pl-2 text-sm font-semibold", on ? "border-ink" : "border-line")}>
                    <span aria-hidden className="grid size-7 place-items-center rounded-full border border-line" style={{ background: p.background }}>
                      <span className="grid size-4 place-items-center rounded-full" style={{ background: p.accent }}>
                        {on && <Check className="size-3" style={{ color: readableOn(p.accent) }} />}
                      </span>
                    </span>
                    {p.name}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Color label="Destaque" value={accent} onChange={(v) => theme({ accent: v })} />
              <Color label="Fundo" value={background} onChange={(v) => theme({ background: v })} />
              <Color label="Texto" value={ink} onChange={(v) => theme({ ink: v })} />
            </div>
            <div aria-live="polite">
              {warnings.map((w) => (
                <p key={w} className="mt-3 flex gap-2 rounded-control bg-copy-yellow px-3 py-2.5 text-sm font-semibold text-[#171a3b]">
                  <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {w}
                </p>
              ))}
            </div>
          </Panel>

          <Panel title="Estilo">
            <div className="grid gap-4">
              <Choice label="Letra dos títulos" value={look.theme.font} onChange={(font) => theme({ font })} options={[{ value: "editorial", label: <span style={{ fontFamily: "var(--font-editorial)" }}>Editorial</span> }, { value: "moderna", label: <span style={{ fontFamily: "var(--font-brand)" }}>Moderna</span> }, { value: "classica", label: <span style={{ fontFamily: "var(--font-classica)" }}>Clássica</span> }]} />
              <Choice label="Cantos" value={look.theme.radius} onChange={(radius) => theme({ radius })} options={[{ value: "reto", label: "Retos" }, { value: "suave", label: "Suaves" }, { value: "redondo", label: "Redondos" }]} />
              <Choice label="Como o cardápio aparece" value={look.theme.menuLayout} onChange={(menuLayout) => theme({ menuLayout })} options={[{ value: "lista", label: "Lista" }, { value: "grade", label: "Grade" }, { value: "destaque", label: "Foto grande" }]} />
            </div>
          </Panel>

          <Panel title="Imagens e textos">
            <div className="grid gap-4">
              <ImageUpload label="Logo" shape="square" value={look.logoUrl} onChange={(logoUrl) => set({ logoUrl })} />
              <ImageUpload label="Capa" value={look.coverUrl} onChange={(coverUrl) => set({ coverUrl })} />
              <Field label="Frase de apresentação" maxLength={120} value={look.tagline} error={error.tagline} placeholder="Ex.: Hambúrguer na brasa desde 2015" onChange={(e) => set({ tagline: e.target.value })} />
              <TextArea label="Sobre a loja" maxLength={1000} rows={4} value={look.about} error={error.about} placeholder="Conte sua história em poucas linhas" onChange={(e) => set({ about: e.target.value })} />
            </div>
          </Panel>

          <Panel title="Partes da página" hint="Escolha o que aparece, em que ordem e com qual título.">
            <ul className="divide-y divide-line">
              {look.sections.map((s, i) => (
                <li key={s.kind} className="py-2.5">
                  <div className="flex items-center gap-1">
                    <span className={cn("min-w-0 flex-1 font-semibold", !s.enabled && "text-muted")}>{sectionLabels[s.kind]}</span>
                    <Toggle label={`Mostrar ${sectionLabels[s.kind]}`} checked={s.enabled} onChange={(enabled) => section(i, { enabled })} />
                    <IconButton label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp className="size-4" /></IconButton>
                    <IconButton label="Descer" disabled={i === look.sections.length - 1} onClick={() => move(i, 1)}><ChevronDown className="size-4" /></IconButton>
                  </div>
                  {s.enabled && <input aria-label={`Título de ${sectionLabels[s.kind]}`} placeholder="Sem título" maxLength={80} value={s.title} onChange={(e) => section(i, { title: e.target.value })} className={cn(inputClass, "mt-1 h-11 py-2 text-sm")} />}
                </li>
              ))}
            </ul>
          </Panel>
          <Banners banners={banners} />
        </div>

        <div className="min-w-0 lg:sticky lg:top-6">
          <p className="mb-2 text-sm font-semibold">Prévia da loja</p>
          <div className="mx-auto max-w-[23rem]">
            <Preview name={store.name} contact={store.contact} look={look} categories={categories} products={products} banners={banners} />
          </div>
        </div>
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onReset={() => setLook(saved)} />
    </Page>
  );
}

function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [typing, setTyping] = useState<string | null>(null);
  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex items-center gap-2">
        <input type="color" aria-label={`Escolher cor de ${label.toLowerCase()}`} value={value.toLowerCase()} onChange={(e) => onChange(e.target.value.toUpperCase())} className="size-11 shrink-0 cursor-pointer rounded-control border border-line bg-surface p-1" />
        <input
          aria-label={`Código da cor de ${label.toLowerCase()}`}
          value={typing ?? value}
          maxLength={7}
          spellCheck={false}
          onChange={(e) => {
            const text = e.target.value.trim();
            setTyping(text);
            const hex = text.startsWith("#") ? text : `#${text}`;
            if (/^#[0-9a-fA-F]{6}$/.test(hex)) onChange(hex.toUpperCase());
          }}
          onBlur={() => setTyping(null)}
          className={cn(inputClass, "min-w-0 font-ticket uppercase")}
        />
      </div>
    </div>
  );
}

function Choice<T extends string>(props: { label: string; value: T; options: { value: T; label: React.ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-1.5">
      <p aria-hidden className="text-sm font-semibold">{props.label}</p>
      <Segmented {...props} />
    </div>
  );
}
