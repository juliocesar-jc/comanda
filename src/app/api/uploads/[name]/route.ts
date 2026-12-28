import { readFile } from "node:fs/promises";
import path from "node:path";
import { uploadsDir } from "@/server/content/local";

const types: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

/** Serves images saved by the local content provider. Hygraph hosts its own. */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = /^[0-9a-f-]{36}\.(jpg|png|webp)$/.exec(name);
  if (!match) return new Response(null, { status: 404 });
  try {
    const bytes = new Uint8Array(await readFile(path.join(uploadsDir, name)));
    return new Response(bytes, {
      headers: { "content-type": types[match[1]], "cache-control": "public, max-age=31536000, immutable" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
