import { VIDEO_EXERCICIO_MAX_BYTES } from "./exercicio-videos";

const CACHE_NAME = "sac-videos-exercicios-v1";
const MAX_VIDEOS_EM_CACHE = 12;

export async function buscarVideoEmCache(url: string): Promise<string | null> {
  if (!("caches" in globalThis)) return null;
  const response = await (await caches.open(CACHE_NAME)).match(url);
  return response ? URL.createObjectURL(await response.blob()) : null;
}

export async function guardarVideoEmCache(url: string): Promise<boolean> {
  if (!("caches" in globalThis)) return false;
  const cache = await caches.open(CACHE_NAME);
  if (await cache.match(url)) return true;

  const resposta = await fetch(url, { mode: "cors" });
  if (!resposta.ok || resposta.type === "opaque") return false;
  const video = await resposta.blob();
  if (video.size > VIDEO_EXERCICIO_MAX_BYTES) return false;

  await cache.put(url, new Response(video, {
    headers: { "Content-Type": resposta.headers.get("content-type") ?? "video/mp4" },
  }));
  const chaves = await cache.keys();
  for (const chave of chaves.slice(0, Math.max(0, chaves.length - MAX_VIDEOS_EM_CACHE))) {
    await cache.delete(chave);
  }
  return true;
}
