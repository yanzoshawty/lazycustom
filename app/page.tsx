import { existsSync } from "node:fs";
import { join } from "node:path";
import localFont from "next/font/local";
import { INTRO_BOOT } from "@/components/landing/intro-boot";
import { Landing } from "@/components/landing/Landing";
import { PAINTED_CHARS, PAINTED_SLOTS, paintedPath } from "@/lib/painted";

// Link Share lama dibuat saat editor masih di "/": teruskan ke /editor sebelum halaman tampil, hash ikut terbawa.
const shareRedirect = `(function(){if(location.hash.indexOf('#d=')===0)location.replace('/editor'+location.search+location.hash)})()`;

// Fraunces (judul dan aksen miring) hanya dimuat di landing; editor memakai Hanken dari layout.
const fraunces = localFont({
  src: [
    { path: "../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2", style: "normal" },
    { path: "../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2", style: "italic" },
  ],
  weight: "100 900",
  variable: "--font-fraunces",
  display: "swap",
});

// Lukisan latar hanya dipasang bila berkasnya ada saat build; tanpa itu halaman memakai latar polos.
const painted = [...PAINTED_SLOTS, ...PAINTED_CHARS].filter((k) => existsSync(join(process.cwd(), "public", paintedPath(k))));

export default function Home() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: shareRedirect }} />
      <script dangerouslySetInnerHTML={{ __html: INTRO_BOOT }} />
      <div className={`${fraunces.variable} font-head`}>
        <Landing painted={painted} />
      </div>
    </>
  );
}
