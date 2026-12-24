"use client";

import { useSyncExternalStore } from "react";

/** Semua gerak landing hanya jalan di media ini; gerak minimal mendapat versi diam yang utuh. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
/** Reaksi kursor hanya untuk pointer halus (mouse, trackpad), bukan layar sentuh. */
export const FINE_POINTER = `${MOTION_OK} and (pointer: fine) and (hover: hover)`;

/** Intro masih menutupi halaman selama <html> bertanda intro-pending (dipasang dan dilepas oleh Intro). */
function subscribeIntro(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const introDoneSnapshot = () => !document.documentElement.classList.contains("intro-pending");
const introDoneServer = () => true;

/** true setelah intro selesai, supaya animasi masuk di layar pertama benar-benar terlihat. */
export function useIntroDone(): boolean {
  return useSyncExternalStore(subscribeIntro, introDoneSnapshot, introDoneServer);
}
