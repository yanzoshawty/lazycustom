import Image from "next/image";
import { SHOTS, type ShotName } from "@/lib/landing-shots";

/** Gambar render produk dari `npm run shots`. Nama tak dikenal dilempar sebagai error, bukan dirender kosong. */
export function ProductShot({ name, alt, className, priority, sizes }: { name: ShotName; alt: string; className?: string; priority?: boolean; sizes?: string }) {
  const shot = SHOTS[name];
  if (!shot) throw new Error(`ProductShot: gambar "${name}" tidak ada di lib/landing-shots.ts (jalankan npm run shots)`);
  return <Image src={shot.src} width={shot.width} height={shot.height} alt={alt} className={className} priority={priority} sizes={sizes} />;
}
