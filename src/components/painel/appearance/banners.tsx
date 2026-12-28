"use client";
import { ChevronDown, ChevronUp, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field, Switch } from "@/components/ui/field";
import { Photo } from "@/components/ui/photo";
import { Sheet } from "@/components/ui/sheet";
import type { Banner } from "@/domain/types";
import { deleteBanner, saveBanner } from "@/server/actions/store";
import { ImageUpload } from "../image-upload";
import { run } from "../run";
import { Panel } from "../shared";
import { Confirm, IconButton, Toggle } from "../ui";

export function Banners({ banners }: { banners: Banner[] }) {
  const [editing, setEditing] = useState<Banner | "novo" | null>(null);
  const [removing, setRemoving] = useState<Banner | null>(null);
  const [busy, start] = useTransition();

  const move = (index: number, by: number) =>
    start(async () => {
      const list = [...banners];
      [list[index], list[index + by]] = [list[index + by], list[index]];
      for (const [position, b] of list.entries()) {
        if (b.position === position) continue;
        const result = await run(() => saveBanner(b.id, { ...b, position }));
        if (!result.ok) return;
      }
    });

  return (
    <Panel
      title="Banners"
      hint="Avisos e promoções no topo da loja. São salvos na hora."
      action={<Button variant="outline" disabled={banners.length >= 10} onClick={() => setEditing("novo")}><Plus aria-hidden className="size-4" /> Novo banner</Button>}
    >
      {!banners.length && <p className="text-sm text-muted">Nenhum banner ainda. Use um para avisar de uma promoção ou novidade.</p>}
      <ul className="divide-y divide-line">
        {banners.map((b, i) => (
          <li key={b.id} className="flex flex-wrap items-center gap-x-3 py-2">
            <span className="relative h-12 w-20 shrink-0 overflow-hidden rounded-control"><Photo src={b.imageUrl} alt="" sizes="80px" /></span>
            <span className="min-w-0 flex-1 basis-32">
              <span className="block truncate font-semibold">{b.title}</span>
              <span className="block truncate text-sm text-muted">{b.active ? b.subtitle : "Desligado"}</span>
            </span>
            <span className="ml-auto flex items-center">
              <Toggle label={`Mostrar ${b.title}`} checked={b.active} disabled={busy} onChange={(active) => start(async () => { await run(() => saveBanner(b.id, { ...b, active }), active ? "Banner ligado" : "Banner desligado"); })} />
              <IconButton label="Subir" disabled={i === 0 || busy} onClick={() => move(i, -1)}><ChevronUp className="size-4" /></IconButton>
              <IconButton label="Descer" disabled={i === banners.length - 1 || busy} onClick={() => move(i, 1)}><ChevronDown className="size-4" /></IconButton>
              <IconButton label="Editar banner" onClick={() => setEditing(b)}><Pencil className="size-4" /></IconButton>
              <IconButton label="Excluir banner" onClick={() => setRemoving(b)}><Trash2 className="size-4" /></IconButton>
            </span>
          </li>
        ))}
      </ul>
      {editing && <BannerForm banner={editing === "novo" ? null : editing} next={Math.max(-1, ...banners.map((b) => b.position)) + 1} onClose={() => setEditing(null)} />}
      <Confirm open={!!removing} title="Excluir este banner?" body={<>“{removing?.title}” sai da loja.</>} action="Excluir banner" onClose={() => setRemoving(null)} onConfirm={() => { const id = removing!.id; void run(() => deleteBanner(id), "Banner excluído"); }} />
    </Panel>
  );
}

function BannerForm({ banner, next, onClose }: { banner: Banner | null; next: number; onClose: () => void }) {
  const [draft, setDraft] = useState({ title: banner?.title ?? "", subtitle: banner?.subtitle ?? "", imageUrl: banner?.imageUrl ?? "", active: banner?.active ?? true });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"save" | "photo" | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return setError("Escreva um título");
    setBusy("save");
    const result = await run(() => saveBanner(banner?.id ?? null, { ...draft, position: banner?.position ?? next }), "Banner salvo");
    setBusy(null);
    if (result.ok) onClose();
  };
  return (
    <Sheet open onClose={onClose} title={banner ? "Editar banner" : "Novo banner"}>
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field label="Título" maxLength={80} value={draft.title} error={error} placeholder="Ex.: Terça tem combo" onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        <Field label="Complemento" maxLength={140} value={draft.subtitle} placeholder="Opcional" onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })} />
        <ImageUpload label="Imagem de fundo (opcional)" value={draft.imageUrl} onChange={(imageUrl) => setDraft((d) => ({ ...d, imageUrl }))} onBusy={(b) => setBusy(b ? "photo" : null)} />
        <Switch label="Mostrar na loja" checked={draft.active} onChange={(active) => setDraft({ ...draft, active })} />
        <Button type="submit" size="lg" loading={busy === "save"} disabled={busy === "photo"}>Salvar banner</Button>
      </form>
    </Sheet>
  );
}
