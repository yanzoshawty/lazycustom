import type { ReactNode } from "react";
import { INK } from "./useArtMotion";
import { Joint, Rig } from "./Rig";

/**
 * Tokoh bergaya ukiran kayu / naskah iluminasi, dibangun dari bentuk geometris sendiri. Satu proporsi untuk
 * semua: tinggi 100 satuan (kaki di y 0, menghadap +x), kepala 1/6 tinggi, badan trapesium, tungkai tinta
 * pejal, sepatu runcing. Wajah hanya profil hidung dan satu titik mata: generik, tanpa ciri kelompok mana pun.
 * Peran dibaca dari tutup kepala dan pakaian, bukan dari wajah.
 */
export type Hat = "hood" | "cap" | "helm" | "crown" | "beret" | "coif";
export type Arm = { d: string; hand: readonly [number, number] };

export function limb(d: string, fill: string, key?: string) {
  // Dua goresan: tepi tinta 10 lalu isian 5, jadi tepi lengan sama tebal dengan garis lain (2.5).
  return (
    <g key={key}>
      <path d={d} fill="none" stroke="var(--text)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={fill} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function hand([x, y]: readonly [number, number]) {
  return <circle cx={x} cy={y} r="3.4" fill="var(--surface)" stroke="var(--text)" strokeWidth="2" />;
}

const shoe = (x: number) => `M${x - 4} -1Q${x - 4} -6 ${x + 1} -6L${x + 11} -1Z`;

function headwear(hat: Hat, coat: string, cap: string) {
  switch (hat) {
    case "cap":
      return <path d="M-6 -93L-5 -106H9L11 -93ZM-11 -94H14v4H-11Z" fill={cap} {...INK} />;
    case "helm":
      return <path d="M-8 -91A9.5 9.5 0 0 1 11 -91ZM-15 -91H18" fill={cap} {...INK} />;
    case "crown":
      return <path d="M-8 -92V-104L-3 -98L1.5 -106L6 -98L11 -104V-92Z" fill={cap} {...INK} />;
    case "beret":
      return <path d="M-9 -91C-11 -101 11 -104 16 -94C11 -90 -3 -89 -9 -91Z" fill={cap} {...INK} />;
    case "coif":
      return <path d="M-7.5 -88A8.6 8.6 0 0 1 9.6 -88Z" fill="var(--text)" />;
    case "hood":
      return <path d="M-14 -70Q1 -82 16 -70L13 -63Q1 -58 -11 -63Z" fill={coat} {...INK} />;
  }
}

export function Figure({
  name,
  x,
  y,
  s = 1,
  flip = false,
  coat,
  cap = coat,
  long = false,
  hat,
  near,
  far,
  back,
  farHeld,
  held,
  children,
}: {
  /** Nama rig: animasi memanggil sendi tokoh ini lewat nama ini. */
  name: string;
  x: number;
  y: number;
  s?: number;
  flip?: boolean;
  coat: string;
  cap?: string;
  long?: boolean;
  hat: Hat;
  near?: Arm;
  far?: Arm;
  /** Di belakang badan, tidak ikut lengan (sandaran singgasana). */
  back?: ReactNode;
  /** Dipegang tangan jauh, ikut sendi lengan itu (gulungan). */
  farHeld?: ReactNode;
  /** Di depan badan, di bawah tangan dekat (terompet, pena). */
  held?: ReactNode;
  /** Di depan semuanya (lencana, lambang). */
  children?: ReactNode;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <Rig name={name}>
        {/* Sendi: badan berputar di kaki, torso bernapas dari pinggul (atau ujung jubah), kepala di leher, lengan di bahu. */}
        <Joint name="body" pivot={[0, 0]}>
          {back}
          {far ? (
            <Joint name="upperArmL" pivot={[-6, -71]}>
              {farHeld}
              {limb(far.d, coat)}
              {hand(far.hand)}
            </Joint>
          ) : null}
          {long ? null : (
            <>
              <Joint name="legL" pivot={[-5, -31]}>
                <path d="M-5 -31L-7 -5" fill="none" stroke="var(--text)" strokeWidth="6" strokeLinecap="round" />
                <path d={shoe(-8)} fill="var(--text)" />
              </Joint>
              <Joint name="legR" pivot={[5, -31]}>
                <path d="M5 -31L8 -5" fill="none" stroke="var(--text)" strokeWidth="6" strokeLinecap="round" />
                <path d={shoe(5)} fill="var(--text)" />
              </Joint>
            </>
          )}
          {long ? <path d={`${shoe(-8)}${shoe(5)}`} fill="var(--text)" /> : null}
          <Joint name="torso" pivot={long ? [0, -4] : [0, -30]}>
            <path
              d={long ? "M-10 -76C-13 -56 -20 -24 -22 -4H22C20 -24 13 -56 10 -76Z" : "M-10 -76C-12 -60 -17 -44 -19 -30H19C17 -44 12 -60 10 -76Z"}
              fill={coat}
              {...INK}
            />
            <path d="M-13.5 -52H13.5" fill="none" {...INK} />
            {/* Lipatan kain: garis tipis seperti goresan ukiran, bukan bayangan. */}
            <path d={long ? "M-5 -48L-9 -8M5 -48L9 -8" : "M-5 -48L-8 -33M5 -48L8 -33"} fill="none" stroke="var(--text)" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
            {children}
          </Joint>
          <Joint name="head" pivot={[2, -77]}>
            {/* Tudung (chaperon): kerudung bulat dengan ekor menjuntai ke punggung, wajah di sisi depan. */}
            {hat === "hood" ? limb("M-9 -84Q-19 -78 -18 -62", coat) : null}
            {hat === "hood" ? <circle cx="-1" cy="-87" r="11.5" fill={coat} {...INK} /> : null}
            <circle cx={hat === "hood" ? 4 : 2} cy="-86" r={hat === "hood" ? 7.5 : 8.5} fill="var(--surface)" {...INK} />
            <path d="M10 -88l3.5 4.2-3.6.7" fill="none" {...INK} strokeWidth="2" />
            <Joint name="eye" pivot={[6.2, -88]}>
              <circle cx="6.2" cy="-88" r="1.5" fill="var(--text)" />
            </Joint>
            {headwear(hat, coat, cap)}
          </Joint>
          {near ? (
            <Joint name="upperArmR" pivot={[6, -71]}>
              {held}
              {limb(near.d, coat)}
              {hand(near.hand)}
            </Joint>
          ) : (
            held
          )}
        </Joint>
      </Rig>
    </g>
  );
}
