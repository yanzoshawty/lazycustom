// Checks the herald GLB with the real three.js loader: file size, triangles, meshes, skins, bones, clip names and
// durations, and a palette audit of every vertex colour against the site tokens. Exits 1 on any failure.
// Run: node scripts/glb-check.mjs [path.glb]
import { readFileSync, statSync } from "node:fs";
import assert from "node:assert/strict";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const file = process.argv[2] ?? "public/landing/3d/herald.glb";
const MAX_BYTES = 350 * 1024;
const MAX_TRIS = 10000;
const CLIPS = ["idle", "trumpet_raise", "trumpet_hold", "scroll_read", "scroll_hold", "present", "present_hold", "look_left", "look_right", "wave"];
// Site tokens (BIBLE.md) plus the brief's skin and grey-blue metal. A colour passes when it is within TOL of one of them.
const TOKENS = {
  crystal: "57c1f0", accent: "0a6ea8", "accent-dark": "7fd6ff", ink: "292919", paper: "f7f7ee", dark: "14140d",
  skin: "e4e2d6", metal: "8fa3b3", "metal-shade": "5e7180", white: "ffffff",
};
const TOL = 6;

const toSrgb = (c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
assert.equal(toSrgb(0.0998), 89); // 0x59: sanity check of the linear to sRGB step
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => a.map((v) => v.toString(16).padStart(2, "0")).join("");
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const buf = readFileSync(file);
const bytes = statSync(file).size;
const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString("utf8"));
const fails = [];

const gltf = await new Promise((res, rej) => {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  loader.parse(ab, "", res, rej);
});

let tris = 0, meshes = 0, skinned = 0;
const bones = new Set();
const colours = new Map();
gltf.scene.traverse((o) => {
  if (!o.isMesh) return;
  meshes++;
  if (o.isSkinnedMesh) {
    skinned++;
    o.skeleton.bones.forEach((b) => bones.add(b.name));
  }
  const g = o.geometry;
  tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
  const base = o.material.color;
  const col = g.attributes.color;
  for (let i = 0; i < g.attributes.position.count; i++) {
    const c = [col ? col.getX(i) : 1, col ? col.getY(i) : 1, col ? col.getZ(i) : 1];
    const s = hex([toSrgb(c[0] * base.r), toSrgb(c[1] * base.g), toSrgb(c[2] * base.b)]);
    const k = `${o.material.name}|${s}`;
    colours.set(k, (colours.get(k) ?? 0) + 1);
  }
});

console.log(`file      ${file}`);
console.log(`size      ${(bytes / 1024).toFixed(1)} KB (max ${MAX_BYTES / 1024})`);
console.log(`triangles ${tris} (max ${MAX_TRIS})`);
console.log(`meshes    ${meshes} (skinned ${skinned}), skins ${json.skins?.length ?? 0}, bones ${bones.size}`);
console.log(`materials ${(json.materials ?? []).map((m) => m.name).join(", ")}`);
console.log(`extensions ${(json.extensionsUsed ?? []).join(", ") || "none"}`);
console.log("clips");
const LOOPS = ["idle", "trumpet_hold", "scroll_hold", "present_hold"];
for (const c of gltf.animations) {
  // loop seam: last key must equal the first key on every track
  let seam = 0;
  for (const t of c.tracks) {
    const n = t.getValueSize(), v = t.values, last = v.length - n;
    for (let i = 0; i < n; i++) seam = Math.max(seam, Math.abs(v[i] - v[last + i]));
  }
  const loop = LOOPS.includes(c.name);
  if (loop && seam > 1e-3) fails.push(`loop seam ${c.name} ${seam.toFixed(4)}`);
  console.log(`  ${c.name.padEnd(14)} ${c.duration.toFixed(2)} s  ${String(c.tracks.length).padStart(2)} tracks${loop ? `  seam ${seam.toFixed(5)}` : ""}`);
}

console.log("\npalette audit (vertex colour x material colour, sRGB)");
console.log("material            colour   verts  nearest        dist  ok");
for (const [k, n] of [...colours].sort((a, b) => b[1] - a[1])) {
  const [mat, c] = k.split("|");
  const [name, d] = Object.entries(TOKENS).map(([t, h]) => [t, dist(rgb(c), rgb(h))]).sort((a, b) => a[1] - b[1])[0];
  const ok = d <= TOL;
  if (!ok) fails.push(`colour #${c} on ${mat} is ${d.toFixed(1)} from ${name}`);
  console.log(`${mat.padEnd(19)} #${c}  ${String(n).padStart(5)}  ${name.padEnd(13)} ${d.toFixed(1).padStart(5)}  ${ok ? "yes" : "NO"}`);
}

if (bytes > MAX_BYTES) fails.push(`size ${bytes} > ${MAX_BYTES}`);
if (tris > MAX_TRIS) fails.push(`triangles ${tris} > ${MAX_TRIS}`);
if (skinned < 1) fails.push("no skinned mesh");
const names = gltf.animations.map((a) => a.name);
for (const c of CLIPS) if (!names.includes(c)) fails.push(`missing clip ${c}`);
for (const b of ["head", "neck"]) if (!bones.has(b)) fails.push(`missing bone ${b}`);

if (fails.length) {
  console.error("\nFAIL\n  " + fails.join("\n  "));
  process.exit(1);
}
console.log("\nOK");
