import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

type AssetsBinding = { fetch(input: string): Promise<Response> };

/** The Workers static-assets binding, when this runs on Cloudflare (OpenNext); null anywhere else. */
async function assetsBinding(): Promise<AssetsBinding | null> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const env = getCloudflareContext().env as { ASSETS?: AssetsBinding };
    return env.ASSETS ?? null;
  } catch {
    return null;
  }
}

/**
 * A file from public/ (path starts with "/"). Read from disk where public/ sits beside the server (node, Vercel),
 * from the static-assets binding on Cloudflare Workers, and as a last resort fetched from the site's own origin.
 * Null when none of them has it.
 */
export async function publicFile(path: string, origin?: string): Promise<ArrayBuffer | null> {
  try {
    const b = await readFile(join(process.cwd(), "public", path));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  } catch {
    // not on disk: try the hosts below
  }
  const assets = await assetsBinding();
  if (assets) {
    try {
      const r = await assets.fetch(`https://assets.local${path}`);
      if (r.ok) return await r.arrayBuffer();
    } catch {
      // fall through to the origin
    }
  }
  if (!origin) return null;
  try {
    const r = await fetch(new URL(path, origin));
    return r.ok ? await r.arrayBuffer() : null;
  } catch {
    return null;
  }
}
