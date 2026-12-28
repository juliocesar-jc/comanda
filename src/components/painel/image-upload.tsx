"use client";
import { ImagePlus, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Photo } from "@/components/ui/photo";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";
import { uploadImage } from "@/server/actions/store";
import { run } from "./run";

/** Shrinks a phone photo before upload: at most 1600px, WebP (JPEG where WebP is not supported). */
async function shrink(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const toBlob = (type: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, 0.84));
  const webp = await toBlob("image/webp");
  if (webp?.type === "image/webp") return webp;
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  return (await toBlob("image/jpeg"))!;
}

export function ImageUpload({ label, value, onChange, shape = "wide", onBusy }: { label: string; value: string; onChange: (url: string) => void; shape?: "wide" | "square"; onBusy?: (busy: boolean) => void }) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    onBusy?.(true);
    try {
      const form = new FormData();
      form.set("file", await shrink(file), "foto");
      const result = await run(() => uploadImage(form), "Imagem enviada");
      if (result.ok) onChange(result.data.url);
    } catch {
      toast("Não deu para ler essa imagem. Tente uma foto JPG ou PNG", "bad");
    }
    setBusy(false);
    onBusy?.(false);
  };
  return (
    <div className="grid content-start gap-1.5">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className={cn("relative shrink-0 overflow-hidden rounded-control border border-line", shape === "square" ? "size-24" : "h-24 w-40")}>
          <Photo src={value} alt="" sizes="200px" />
          {busy && (
            <span role="status" className="absolute inset-0 grid place-items-center bg-paper/80">
              <span className="size-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              <span className="sr-only">Enviando imagem</span>
            </span>
          )}
        </div>
        <div className="grid gap-1">
          <input id={id} type="file" accept="image/*" aria-label={label} className="peer sr-only" disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
          <label htmlFor={id} className="flex min-h-11 items-center gap-2 rounded-control border border-line bg-surface px-3 text-sm font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-accent hover:border-ink/40">
            <ImagePlus aria-hidden className="size-4" /> {value ? "Trocar imagem" : "Escolher imagem"}
          </label>
          {value && (
            <button type="button" onClick={() => onChange("")} className="flex min-h-11 items-center gap-2 px-3 text-sm font-semibold text-muted hover:text-bad">
              <Trash2 aria-hidden className="size-4" /> Remover
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
