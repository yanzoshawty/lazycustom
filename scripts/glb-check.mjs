// Checks the cast GLBs (herald, moderator, owner) with the real three.js loader: file size, triangles, skins, bones,
// clip names, loop seams, one-shot joins (start = idle frame 0, end = the "next" clip's frame 0), the manifest against
// the GLB, and a palette audit of every vertex colour against the site tokens. Exits 1 on any failure.
// Run: node scripts/glb-check.mjs [herald|moderator|owner ...]   (no argument = all three)
import { readFileSync, statSync } from "node:fs";
import assert from "node:assert/strict";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const MAX_BYTES = 350 * 1024;
const MAX_TRIS = 10000;
// The brief's allow-list only: site tokens (BIBLE.md), skin, and the grey-blue metal. A colour passes when it is within TOL of one of them.
const TOKENS = {
  crystal: "57c1f0", accent: "0a6ea8", ink: "292919", paper: "f7f7ee", dark: "14140d",
  skin: "e4e2d6", metal: "8fa3b3", "metal-shade": "5e7180",
};
const TOL = 6;
const CORE = ["idle", "present", "present_hold", "look_left", "look_right", "wave"];
const CORE_BONES = ["hips", "spine_01", "spine_02", "neck", "head",
  ...["shoulder", "upper_arm", "forearm", "hand", "thigh", "shin", "foot"].flatMap((b) => [`${b}_L`, `${b}_R`])];
const CAST = {
  herald: { clips: [...CORE, "trumpet_raise", "trumpet_hold", "scroll_read", "scroll_hold"], extra: {} },
  moderator: { clips: [...CORE, "guard"], extra: {} },
  // ochre is lib/design/art.ts OCHRE, the owner's crown colour in the editor; only the owner may use it
  owner: { clips: [...CORE, "bless"], extra: { ochre: "b08a36" } },
};

const toSrgb = (c) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055));
assert.equal(toSrgb(0.0998), 89); // 0x59: sanity check of the linear to sRGB step
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => a.map((v) => v.toString(16).padStart(2, "0")).join("");
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// largest difference between two keyframes (first/last) of same-named tracks in two clips
const keyDiff = (a, ai, b, bi) => {
  let d = 0;
  for (const t of a.tracks) {
    const u = b.tracks.find((x) => x.name === t.name);
    if (!u) continue;
    const n = t.getValueSize();
    const ia = ai < 0 ? t.values.length - n : 0, ib = bi < 0 ? u.values.length - n : 0;
    // quaternions q and -q are the same rotation
    const sign = t.name.endsWith(".quaternion") && [0, 1, 2, 3].reduce((s, i) => s + t.values[ia + i] * u.values[ib + i], 0) < 0 ? -1 : 1;
    for (let i = 0; i < n; i++) d = Math.max(d, Math.abs(t.values[ia + i] - sign * u.values[ib + i]));
  }
  return d;
};

async function check(name) {
  const cfg = CAST[name];
  if (!cfg) throw new Error(`unknown character ${name} (known: ${Object.keys(CAST).join(", ")})`);
  const file = `public/landing/3d/${name}.glb`;
  const manifest = JSON.parse(readFileSync(`public/landing/3d/${name}.manifest.json`, "utf8"));
  const buf = readFileSync(file);
  const bytes = statSync(file).size;
  const json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString("utf8"));
  const tokens = { ...TOKENS, ...cfg.extra };
  const fails = [];

  const gltf = await new Promise((res, rej) => {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), "", res, rej);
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

  console.log(`\n=== ${name}`);
  console.log(`file      ${file}`);
  console.log(`size      ${(bytes / 1024).toFixed(1)} KB (max ${MAX_BYTES / 1024})`);
  console.log(`triangles ${tris} (max ${MAX_TRIS})`);
  console.log(`meshes    ${meshes} (skinned ${skinned}), skins ${json.skins?.length ?? 0}, bones ${bones.size}`);
  console.log(`materials ${(json.materials ?? []).map((m) => m.name).join(", ")}`);
  console.log(`extensions ${(json.extensionsUsed ?? []).join(", ") || "none"}`);
  console.log("clips");
  const byName = Object.fromEntries(gltf.animations.map((a) => [a.name, a]));
  const mclips = Object.fromEntries(manifest.clips.map((c) => [c.name, c]));
  for (const c of gltf.animations) {
    const m = mclips[c.name];
    if (!m) fails.push(`clip ${c.name} not in the manifest`);
    else if (Math.abs(m.duration - c.duration) > 0.02) fails.push(`clip ${c.name} lasts ${c.duration.toFixed(3)} s, manifest says ${m.duration}`);
    let note = "";
    if (m?.loop) {
      const seam = keyDiff(c, 0, c, -1);
      if (seam > 1e-3) fails.push(`loop seam ${c.name} ${seam.toFixed(4)}`);
      note = `  seam ${seam.toFixed(5)}`;
    } else if (m?.next && byName.idle && byName[m.next]) {
      const a = keyDiff(c, 0, byName.idle, 0), b = keyDiff(c, -1, byName[m.next], 0);
      if (a > 1e-3) fails.push(`${c.name} does not start on idle frame 0 (${a.toFixed(4)})`);
      if (b > 1e-3) fails.push(`${c.name} does not end on ${m.next} frame 0 (${b.toFixed(4)})`);
      note = `  joins idle ${a.toFixed(5)} -> ${m.next} ${b.toFixed(5)}`;
    }
    console.log(`  ${c.name.padEnd(14)} ${c.duration.toFixed(2)} s  ${String(c.tracks.length).padStart(2)} tracks${note}`);
  }
  for (const c of manifest.clips) if (!byName[c.name]) fails.push(`manifest clip ${c.name} missing from the GLB`);

  console.log("palette audit (vertex colour x material colour, sRGB)");
  console.log("material            colour   verts  nearest        dist  ok");
  for (const [k, n] of [...colours].sort((a, b) => b[1] - a[1])) {
    const [mat, c] = k.split("|");
    const [tname, d] = Object.entries(tokens).map(([t, h]) => [t, dist(rgb(c), rgb(h))]).sort((a, b) => a[1] - b[1])[0];
    const ok = d <= TOL;
    if (!ok) fails.push(`colour #${c} on ${mat} is ${d.toFixed(1)} from ${tname}`);
    console.log(`${mat.padEnd(19)} #${c}  ${String(n).padStart(5)}  ${tname.padEnd(13)} ${d.toFixed(1).padStart(5)}  ${ok ? "yes" : "NO"}`);
  }

  if (bytes > MAX_BYTES) fails.push(`size ${bytes} > ${MAX_BYTES}`);
  if (tris > MAX_TRIS) fails.push(`triangles ${tris} > ${MAX_TRIS}`);
  if (skinned < 1) fails.push("no skinned mesh");
  for (const c of cfg.clips) if (!byName[c]) fails.push(`missing clip ${c}`);
  for (const b of CORE_BONES) if (!bones.has(b)) fails.push(`missing bone ${b}`);
  for (const b of manifest.lookBones) if (!bones.has(b)) fails.push(`manifest look bone ${b} missing`);
  if (manifest.model !== `/landing/3d/${name}.glb`) fails.push(`manifest model is ${manifest.model}`);

  if (fails.length) console.error(`FAIL ${name}\n  ` + fails.join("\n  "));
  else console.log(`OK ${name}`);
  return fails.length === 0;
}

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CAST);
let ok = true;
for (const n of names) ok = (await check(n)) && ok;
if (!ok) process.exit(1);
