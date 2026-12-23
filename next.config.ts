import type { NextConfig } from "next";

/**
 * Header keamanan.
 *
 * CSP memakai 'unsafe-inline' untuk script dan style karena Next.js menyisipkan skrip bootstrap dan
 * gaya inline, dan iframe preview (srcdoc) mewarisi kebijakan halaman induknya. Nonce per permintaan
 * akan mengharuskan semua halaman dirender dinamis. Yang tetap dibatasi ketat: host script, objek,
 * form, base URI, embed oleh situs lain, dan koneksi jaringan. Gambar boleh dari https mana pun karena
 * user memasukkan link gambar sendiri. CSP hanya dipasang di produksi karena mode dev butuh eval.
 */
const policy = (script: string) => [
  "default-src 'self'",
  script,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "worker-src 'none'",
  "upgrade-insecure-requests",
].join("; ");
const csp = policy("script-src 'self' 'unsafe-inline'");
// Hanya landing "/": dekoder meshopt herald 3D adalah WebAssembly. eval JavaScript tetap diblokir.
const landingCsp = policy("script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    const headers = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      // Tidak mengirim alamat halaman ke host gambar milik user.
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
    ];
    if (process.env.NODE_ENV !== "production") return [{ source: "/(.*)", headers }];
    // Aturan yang cocok belakangan menimpa kunci yang sama, jadi "/" mendapat CSP landing.
    return [
      { source: "/(.*)", headers: [...headers, { key: "Content-Security-Policy", value: csp }] },
      { source: "/", headers: [{ key: "Content-Security-Policy", value: landingCsp }] },
    ];
  },
};

export default nextConfig;
