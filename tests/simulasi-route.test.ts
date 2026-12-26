import { describe, expect, it } from "vitest";
import { GET } from "@/app/simulasi/route";

const get = (qs = "") => GET(new Request(`http://localhost/simulasi${qs}`));

describe("GET /simulasi", () => {
  it("mengirim halaman simulasi tanpa CSS export, dengan header yang benar", async () => {
    const res = await get();
    const body = await res.text();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(body).toContain("yt-live-chat-text-message-renderer");
    expect(body).not.toContain("lc-gzcss");
  });

  it("speed tak dikenal, termasuk nama prototype, jatuh ke normal", async () => {
    const normal = await (await get("?speed=normal")).text();
    expect(await (await get("?speed=bogus")).text()).toBe(normal);
    expect(await (await get("?speed=toString")).text()).toBe(normal);
    expect(await (await get()).text()).toBe(normal);
  });

  it("speed=fast berbeda dari normal", async () => {
    expect(await (await get("?speed=fast")).text()).not.toBe(await (await get("?speed=normal")).text());
  });
});
