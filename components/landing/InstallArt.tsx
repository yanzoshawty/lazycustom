// Ilustrasi kecil per langkah pasang. Murni hiasan (teksnya sudah ada di langkah), jadi aria-hidden.
// Garis memakai currentColor, sorotan memakai --accent, isian hias memakai --crystal.

const TEXT = { fill: "currentColor", fontFamily: "inherit", fontWeight: 600 } as const;

function DesignArt() {
  return (
    <svg viewBox="0 0 160 112" aria-hidden="true" className="h-auto w-full">
      {/* Bubble bersudut ekor, seperti motif di tombol: yang diklik di preview editor. */}
      <path d="M4 14a10 10 0 0 1 10-10h108a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H4z" fill="var(--crystal)" fillOpacity="0.3" stroke="currentColor" strokeWidth="2" />
      <rect x="16" y="20" width="44" height="8" rx="4" fill="var(--accent)" />
      <rect x="16" y="38" width="96" height="6" rx="3" fill="currentColor" opacity="0.55" />
      <rect x="16" y="50" width="64" height="6" rx="3" fill="currentColor" opacity="0.55" />
      {/* Penunjuk tetikus. */}
      <path d="M106 52l0 46 11-11 9 20 8-4-9-19h16z" fill="var(--bg)" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function CopyArt() {
  return (
    <svg viewBox="0 0 220 128" aria-hidden="true" className="h-auto w-full">
      <rect x="1" y="1" width="218" height="126" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <text x="16" y="28" fontSize="13" {...TEXT}>.chat {"{"}</text>
      <rect x="30" y="40" width="96" height="6" rx="3" fill="currentColor" opacity="0.5" />
      <rect x="30" y="54" width="120" height="6" rx="3" fill="currentColor" opacity="0.5" />
      <rect x="30" y="68" width="70" height="6" rx="3" fill="currentColor" opacity="0.5" />
      <text x="16" y="94" fontSize="13" {...TEXT}>{"}"}</text>
      {/* Tombol salin. */}
      <path d="M118 88a6 6 0 0 1 6-6h82a6 6 0 0 1 6 6v28h-88a6 6 0 0 1-6-6z" fill="var(--accent)" />
      <rect x="129" y="94" width="11" height="13" rx="2" fill="none" stroke="var(--on-accent)" strokeWidth="1.8" />
      <rect x="133" y="90" width="11" height="13" rx="2" fill="var(--accent)" stroke="var(--on-accent)" strokeWidth="1.8" />
      <text x="152" y="104" fontSize="12" {...TEXT} fill="var(--on-accent)">Salin CSS</text>
    </svg>
  );
}

function BrowserSourceArt() {
  return (
    <svg viewBox="0 0 360 196" aria-hidden="true" className="h-auto w-full">
      <rect x="1" y="1" width="358" height="194" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M1 30h358" stroke="currentColor" strokeWidth="2" />
      <text x="14" y="20" fontSize="12" {...TEXT}>Sources</text>
      {/* Daftar sumber OBS: Browser baru saja ditambahkan. */}
      <text x="14" y="54" fontSize="12" {...TEXT} opacity="0.6">Game Capture</text>
      <rect x="8" y="64" width="108" height="24" rx="4" fill="var(--crystal)" fillOpacity="0.35" />
      <text x="14" y="80" fontSize="12" {...TEXT}>Browser</text>
      <path d="M126 30v165" stroke="currentColor" strokeWidth="2" />
      <text x="140" y="56" fontSize="12" {...TEXT}>URL</text>
      <rect x="140" y="64" width="206" height="30" rx="4" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      <text x="150" y="84" fontSize="11.5" {...TEXT} fontWeight={500}>youtube.com/live_chat?v=</text>
      <text x="140" y="122" fontSize="12" {...TEXT} opacity="0.6">Width 400</text>
      <text x="240" y="122" fontSize="12" {...TEXT} opacity="0.6">Height 600</text>
      <rect x="140" y="138" width="206" height="6" rx="3" fill="currentColor" opacity="0.3" />
      <rect x="140" y="154" width="150" height="6" rx="3" fill="currentColor" opacity="0.3" />
    </svg>
  );
}

function CustomCssArt() {
  return (
    <svg viewBox="0 0 360 224" aria-hidden="true" className="h-auto w-full">
      <rect x="1" y="1" width="358" height="222" rx="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <text x="16" y="28" fontSize="12" {...TEXT}>Custom CSS</text>
      <rect x="16" y="38" width="328" height="128" rx="4" fill="none" stroke="var(--accent)" strokeWidth="2.5" />
      {/* Isi bawaan OBS sudah dihapus; yang tersisa hanya CSS hasil salinan. */}
      <rect x="28" y="54" width="120" height="7" rx="3.5" fill="var(--accent)" />
      <rect x="44" y="70" width="200" height="7" rx="3.5" fill="var(--accent)" opacity="0.7" />
      <rect x="44" y="86" width="160" height="7" rx="3.5" fill="var(--accent)" opacity="0.7" />
      <rect x="44" y="102" width="230" height="7" rx="3.5" fill="var(--accent)" opacity="0.7" />
      <rect x="28" y="118" width="20" height="7" rx="3.5" fill="var(--accent)" />
      <path d="M58 113v16" stroke="currentColor" strokeWidth="2" />
      <rect x="198" y="180" width="70" height="30" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <text x="216" y="200" fontSize="12" {...TEXT}>Batal</text>
      <rect x="276" y="180" width="68" height="30" rx="4" fill="var(--accent)" />
      <text x="300" y="200" fontSize="12" {...TEXT} fill="var(--on-accent)">OK</text>
    </svg>
  );
}

const ARTS = [DesignArt, CopyArt, BrowserSourceArt, CustomCssArt];

export function InstallArt({ step }: { step: 0 | 1 | 2 | 3 }) {
  const Art = ARTS[step];
  return <Art />;
}
