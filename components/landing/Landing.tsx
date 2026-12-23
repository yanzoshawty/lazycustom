"use client";

import { Closing } from "./Closing";
import { Footer } from "./Footer";
import { Hero } from "./Hero";
import { InstallChapter } from "./InstallChapter";
import { Intro } from "./Intro";
import { Nav } from "./Nav";
import { PaintedProvider } from "./Painted";
import type { PaintedSlot } from "@/lib/painted";
import { RolesChapter } from "./RolesChapter";
import { SmoothScroll } from "./SmoothScroll";
import { TemplatesChapter } from "./TemplatesChapter";
import { Why } from "./Why";

export function Landing({ painted = [] }: { painted?: readonly PaintedSlot[] }) {
  return (
    <PaintedProvider slots={painted}>
      <Intro />
      <SmoothScroll />
      <Nav />
      <main className="w-full max-w-full overflow-x-clip">
        <Hero />
        <RolesChapter />
        <Why />
        <TemplatesChapter />
        <InstallChapter />
        <Closing />
      </main>
      <Footer />
    </PaintedProvider>
  );
}
