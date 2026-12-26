import { buildPreviewDoc, SPEEDS, type SpeedId } from "@/lib/design/preview-doc";

/** Halaman chat contoh untuk menguji CSS di Browser Source OBS. Tanpa CSS export: OBS memasang CSS-nya sendiri. */
export function GET(request: Request): Response {
  const q = new URL(request.url).searchParams.get("speed") ?? "";
  const speed: SpeedId = Object.hasOwn(SPEEDS, q) ? (q as SpeedId) : "normal";
  return new Response(buildPreviewDoc("", "sim", { speed }), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
