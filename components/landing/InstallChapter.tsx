import { Chapter } from "./Chapter";
import { CHAPTERS, INSTALL } from "./content";
import { DrawOnView } from "./DrawOnView";
import { InstallArt } from "./InstallArt";
import { InstallCableArt } from "./art/InstallCableArt";

// Lebar ilustrasi per langkah: langkah 3 dan 4 paling besar karena di situ orang paling sering salah
// (link chat popout, kolom Custom CSS yang belum dikosongkan).
const ART_W = ["max-w-[160px]", "max-w-[220px]", "max-w-[460px]", "max-w-[520px]"] as const;

export function InstallChapter() {
  return (
    <Chapter {...CHAPTERS[2]}>
      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 md:pb-28">
        <div className="mt-6 flex flex-wrap items-end justify-between gap-8 md:mt-8">
          <p className="max-w-[48ch] text-lg text-pretty text-ink-2 md:text-xl">
            Sekali saja. Setelah itu cukup salin ulang CSS setiap kali desainnya kamu ubah.
          </p>
          <InstallCableArt className="max-w-[340px]" />
        </div>
        <ol className="mt-12 md:mt-16">
          {INSTALL.map((s, i) => (
            <li
              key={s.title}
              className="grid gap-x-8 gap-y-5 border-t border-line py-10 md:grid-cols-[minmax(0,7rem)_minmax(0,1fr)] md:py-14 lg:grid-cols-[9rem_minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-x-12"
            >
              {/* Daftar <ol> sudah membacakan nomornya; angka besar ini untuk mata saja. */}
              <span aria-hidden="true" className="font-head text-7xl font-semibold leading-[0.8] tracking-[-0.05em] text-ink-3 md:text-8xl lg:text-9xl">
                {i + 1}
              </span>
              <div className="grid content-start gap-3">
                <h3 className="font-head text-2xl font-semibold tracking-[-0.02em] text-ink md:text-4xl">{s.title}</h3>
                <p className="max-w-[40ch] text-lg leading-relaxed text-ink-2">{s.body}</p>
              </div>
              <DrawOnView className={`w-full text-ink-2 md:col-start-2 lg:col-start-3 ${ART_W[i]}`}>
                <InstallArt step={i as 0 | 1 | 2 | 3} />
              </DrawOnView>
            </li>
          ))}
        </ol>
      </div>
    </Chapter>
  );
}
