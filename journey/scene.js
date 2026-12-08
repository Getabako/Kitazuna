// Kitazuna 3Dの旅「秋田を巡る」: こまちで秋田へ → 男鹿 → 湯沢 → 稲庭 → 大曲 → 竿燈 → 角館 → 田沢湖 → 八郎潟 → 大館 → 鹿角 → 太平山 → 未来杉
// スクロール位置から渡される旅程 t（0〜1）でカメラを一本道に沿って進める。場面ごとに秋田の名所を置き、その土地の守り神が立つ。
// 質感は journey/img/tex/（codex で作った継ぎ目なしの画像）、男鹿はゲームの男鹿の素材 journey/img/oga/ を使う。
// 守り神 10 体の立体は 緒方孝治さんの原画から作ったもの（作り方は ゲーム/Kitazuna/site3d/）。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// 場面の表: 空の色・地面の色・名所（kind）・足元の質感（patch）・立つ守り神（cast）
const ALL = [
  { id: 'title',    sky: 0x0b1438, ground: 0x18203a, road: 0x6a6f88, kind: 'komachi' },
  { id: 'prologue', sky: 0x1c1640, ground: 0x1c2a26, road: 0x6a6870, kind: 'hokora',    patch: ['earth_moss', 0x8a9a8a, 26] },
  { id: 'oga',      sky: 0xf0946a, ground: 0x1d4f78, road: 0xb8aa9a, kind: 'oga',       patch: ['sea', 0xd89a8a, 14], cast: [{ n: 'nagisa', act: ['wave', 'stomp', 'look'], x: -1 }] },
  { id: 'play',     sky: 0x5a3a78, ground: 0x263a34, road: 0xa8a498, kind: 'shrine',    patch: ['earth_moss', 0xa8a8b8, 26], cast: [{ n: 'nagisa', act: 'drum', x: 0.5, f: -4.5, sc: 6 }] },
  { id: 'screens',  sky: 0x58b4f0, ground: 0x1f6fa8, road: 0xe8dfc8, kind: 'toudai',    patch: ['sea', 0x9ad0ff, 14] },
  { id: 'yuzawa',   sky: 0x9fb6d6, ground: 0xe6eef8, road: 0xd8e2f0, kind: 'komachido', patch: ['snow', 0xffffff, 16], cast: [{ n: 'komachi', act: ['fan', 'bow', 'sway'], x: -1 }] },
  { id: 'inaniwa',  sky: 0xb8c8de, ground: 0xdfe8f4, road: 0xd8e2f0, kind: 'udon',      patch: ['snow', 0xffffff, 16], cast: [{ n: 'inaniwa', act: ['bow', 'point', 'nod'], x: 1 }] },
  { id: 'book',     sky: 0x241a36, ground: 0x2a2030, road: 0x8a3038, kind: 'library' },
  { id: 'news',     sky: 0x080b26, ground: 0x0e1a3a, road: 0x6a6f88, kind: 'hanabi',    patch: ['sea', 0x4a5a9a, 12] },
  { id: 'kanto',    sky: 0x1a1040, ground: 0x241c38, road: 0x8a7a7a, kind: 'kanto',     patch: ['stone', 0x6a6078, 22], cast: [{ n: 'kanto', act: ['cheer', 'sway', 'hop'], x: -1 }] },
  { id: 'party',    sky: 0xa8ccf2, ground: 0x6a9a58, road: 0xf2e8d4, kind: 'kakunodate', patch: ['grass', 0xd8f0c8, 22] },
  { id: 'tazawa',   sky: 0x4aa4ea, ground: 0x1560b0, road: 0xd8b888, kind: 'tazawako',  patch: ['sea', 0x8ac0ff, 14], cast: [{ n: 'tatsuko', act: ['sway', 'wave', 'spin'], x: 1 }] },
  { id: 'hachiro',  sky: 0x7cc6f2, ground: 0xb8c044, road: 0xf2ead6, kind: 'nanohana',  patch: ['nanohana', 0xffffff, 26], cast: [{ n: 'hachiro', act: ['roar', 'look', 'nod'], x: -1, sc: 5.2 }] },
  { id: 'odate',    sky: 0xf2c06a, ground: 0x5a9a4c, road: 0xf0e2c2, kind: 'odate',     patch: ['grass', 0xf0e0a8, 22], cast: [{ n: 'akita', act: ['hop', 'spin', 'look'], x: 1, sc: 4 }] },
  { id: 'kazuno',   sky: 0xe8744a, ground: 0x6a4a34, road: 0xd8b898, kind: 'irori',     patch: ['wooden_platform', 0xd8b8a0, 20], cast: [{ n: 'tanpo', act: 'wave', x: 1, f: -1.5 }, { n: 'torio', act: 'nod', x: 1.9, f: 3 }] },
  { id: 'taihei',   sky: 0x2a1840, ground: 0x1a1a2a, road: 0x7a7088, kind: 'taiheizan', patch: ['rock', 0x5a4a78, 18], cast: [{ n: 'suginoou', act: ['roar', 'look'], x: -2.8, f: 10, sc: 8.5 }] },
  { id: 'soon',     sky: 0x2a1840, ground: 0x1a1a2a, road: 0x7a7088, kind: 'taiheizan', patch: ['rock', 0x5a4a78, 18] },
  { id: 'author',   sky: 0x2a4a6e, ground: 0x1c3a30, road: 0xb8b2a2, kind: 'sando',     patch: ['earth_moss', 0x9ab0a8, 26] },
  { id: 'final',    sky: 0xffd9a0, ground: 0x4a8a50, road: 0xf2e6c4, kind: 'miraisugi', patch: ['grass', 0xfff0c0, 22], cast: [
    { n: 'nagisa', act: ['cheer', 'wave', 'stomp'], x: 0, f: -1.5, sc: 4.2, abs: 1 }, { n: 'komachi', act: ['fan', 'sway', 'bow'], x: -2.7, f: -0.6, sc: 4, abs: 1 }, { n: 'kanto', act: ['hop', 'cheer', 'spin'], x: 2.7, f: -0.6, sc: 4, abs: 1 },
    { n: 'tatsuko', act: ['wave', 'spin', 'sway'], x: -5.2, f: 0.6, sc: 4, abs: 1 }, { n: 'akita', act: ['spin', 'hop', 'cheer'], x: 5.2, f: 0.6, sc: 3.8, abs: 1 },
    { n: 'inaniwa', act: ['point', 'clap', 'cheer'], x: -3.6, f: 4.2, sc: 4.8, abs: 1 }, { n: 'tanpo', act: ['sway', 'clap', 'bow'], x: 3.6, f: 4.2, sc: 4.8, abs: 1 },
    { n: 'hachiro', act: ['roar', 'nod', 'look'], x: -7, f: 5, sc: 5.8, abs: 1 }, { n: 'torio', act: ['look', 'cheer', 'clap'], x: 7, f: 5, sc: 5, abs: 1 },
    { n: 'suginoou', act: ['roar', 'nod'], x: 0, f: 9, sc: 10.5, abs: 1 } ] },
];
// まだ公開していない土地。ゲームと本の公開に合わせて、ここから外していく（空にすると全部の土地を巡る）。
// 外してある間は、その土地の場面を飛ばし、かわりに「こうご期待」の場面（soon）を挟む。未登場の守り神は最後の集合で影絵になる
export const LATER = ['inaniwa', 'kanto', 'tazawa', 'hachiro', 'odate', 'kazuno', 'taihei'];
export const STAGES = ALL.filter((s) => (LATER.length ? !LATER.includes(s.id) : s.id !== 'soon'));
const SHOWN = new Set(); STAGES.forEach((s) => s.id !== 'final' && (s.cast || []).forEach((c) => SHOWN.add(c.n)));
export const CAST = ['nagisa', 'komachi', 'inaniwa', 'kanto', 'tatsuko', 'hachiro', 'akita', 'tanpo', 'torio', 'suginoou'];
const GAP = 70, LEN = GAP * (STAGES.length - 1);
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
// ---- 道すじ: 場面の前後はまっすぐ、場面と場面の間で大きく曲がる（HEAD = 場面ごとの進む向き・度）----
const HEAD = [0, 26, -24, 30, 4, -34, -6, 30, 40, 4, -32, -8, 26, -28, 12, 36, 8, 0];
const S0 = -140, STEP = 0.5, SN = Math.ceil((LEN + 260 - S0) / STEP) + 1;
const PX = new Float32Array(SN), PZ = new Float32Array(SN), PH = new Float32Array(SN);
{ const headAt = (s) => { const i = Math.min(HEAD.length - 1, Math.max(0, Math.floor((s + 12) / GAP))), u = s - i * GAP, a = HEAD[i], b = HEAD[Math.min(HEAD.length - 1, i + 1)];
    if (u < 34) return a * Math.PI / 180; const k = Math.min(1, (u - 34) / 24), e = k * k * (3 - 2 * k); return (a + (b - a) * e) * Math.PI / 180; };
  let x = 0, z = 0; const i0 = Math.round(-S0 / STEP); const hs = []; for (let i = 0; i < SN; i++) hs.push(headAt(S0 + i * STEP));
  for (let i = i0 + 1; i < SN; i++) { x += Math.sin(hs[i - 1]) * STEP; z -= Math.cos(hs[i - 1]) * STEP; PX[i] = x; PZ[i] = z; }
  x = 0; z = 0; for (let i = i0 - 1; i >= 0; i--) { x -= Math.sin(hs[i]) * STEP; z += Math.cos(hs[i]) * STEP; PX[i] = x; PZ[i] = z; }
  for (let i = 0; i < SN; i++) PH[i] = hs[i]; }
const samp = (A, s) => { const f = Math.min(SN - 1.001, Math.max(0, (s - S0) / STEP)), i = Math.floor(f), k = f - i; return A[i] + (A[i + 1] - A[i]) * k; };
const onPath = (s, side, out) => { const h = samp(PH, s); out.x = samp(PX, s) + Math.cos(h) * side; out.z = samp(PZ, s) + Math.sin(h) * side; return h; };
let seed = 20261205; const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function createJourney(canvas, { onProgress } = {}) {
  const mobile = innerWidth < 820;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(STAGES[0].sky, 46, 210);
  const camera = new THREE.PerspectiveCamera(mobile ? 78 : 56, innerWidth / innerHeight, 0.1, 460);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x303050, 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.3); sun.position.set(18, 40, 14); scene.add(sun);
  const IMG = (p) => new URL(`../images/${p}`, import.meta.url).href, JIMG = (p) => new URL(`./img/${p}`, import.meta.url).href;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  // ---- 質感（画像）----
  const tl = new THREE.TextureLoader(), texBase = new Map(), texRep = new Map();
  const GAME_TEX = { earth_moss: 1, stone_path: 1, rocky_cliff: 1, wooden_platform: 1 };
  const T = (name, rx = 1, ry = rx) => { const k = `${name}|${rx}|${ry}`; if (texRep.has(k)) return texRep.get(k);
    if (!texBase.has(name)) { const t = tl.load(GAME_TEX[name] ? JIMG(`oga/${name}.png`) : JIMG(`tex/${name}.webp`), () => { for (const [kk, c] of texRep) if (kk.startsWith(name + '|')) c.needsUpdate = true; }); texBase.set(name, t); }
    const c = texBase.get(name).clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); c.anisotropy = aniso; c.colorSpace = THREE.SRGBColorSpace; texRep.set(k, c); return c; };
  const mats = new Map();
  const M = (c, o) => { const k = c + JSON.stringify(o || 0); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o })); return mats.get(k); };
  // 質感つきの材質: TM('bark', 横のくり返し, 縦のくり返し, 色, {…})
  const TM = (name, rx = 1, ry = rx, c = 0xffffff, o) => { const k = `T${name}|${rx}|${ry}|${c}|${JSON.stringify(o || 0)}`; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ map: T(name, rx, ry), color: c, roughness: 0.9, ...o })); return mats.get(k); };
  const Gl = (c, o) => new THREE.MeshBasicMaterial({ color: c, ...o });
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const live = [], doors = [];   // doors: 近づくと開く戸（道のりの位置で開け閉めする）
  const put = (g, geo, mat, x = 0, y = 0, z = 0, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (r) m.rotation.set(r[0], r[1], r[2]); g.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, s = 16, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open), cone = (r, h, s = 8) => new THREE.ConeGeometry(r, h, s), ball = (r, s = 16) => new THREE.SphereGeometry(r, s, Math.max(8, s - 4));
  const anim = (o, a) => { live.push({ o, y: o.position.y, x: o.position.x, sc: o.scale.x, op: o.material ? o.material.opacity : 1, ph: rnd() * 6, ...a }); return o; };
  const glowTex = canvasTex(128, 128, (x) => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.15, 'rgba(255,255,255,.7)'); r.addColorStop(0.45, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); });
  const puffTex = canvasTex(128, 128, (x) => { for (let i = 0; i < 9; i++) { const cx = 64 + (rnd() - 0.5) * 50, cy = 64 + (rnd() - 0.5) * 50, r = 22 + rnd() * 22, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); } });
  const fadeTex = canvasTex(256, 256, (x) => { const r = x.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, '#fff'); r.addColorStop(0.72, '#fff'); r.addColorStop(1, '#000'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); });
  const glow = (g, x, y, z, s, c = 0xffc070, op = 0.9) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); sp.scale.setScalar(s); sp.position.set(x, y, z); g.add(sp); return sp; };
  // もや・煙・炎・黒い念（やわらかい雲のかたまり）
  const puff = (g, x, y, z, s, c, op = 0.5, add = false) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: c, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: rnd() * 6 })); sp.scale.setScalar(s); sp.position.set(x, y, z); g.add(sp); return sp; };
  // 足元の影（物が地面に置かれて見える）
  const shadowMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false });
  const shade = (g, x, z, r, y = 0.34) => { const m = put(g, new THREE.PlaneGeometry(r * 2, r * 2), shadowMat, x, y, z, [-Math.PI / 2, 0, 0]); m.renderOrder = 2; return m; };
  // ゲームの絵を立て札のように立てる（いつもカメラを向く）／決まった向きの面として立てる
  const texs = new Map();
  const pix = (url, soft) => { if (!texs.has(url)) { const t = tl.load(url); t.colorSpace = THREE.SRGBColorSpace; if (!soft) t.magFilter = THREE.NearestFilter; t.anisotropy = aniso; texs.set(url, t); } return texs.get(url); };
  const board = (g, p, x, y, z, h, w = h, url) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: pix(url || IMG(p)), transparent: true, alphaTest: 0.3 })); sp.scale.set(w, h, 1); sp.center.set(0.5, 0); sp.position.set(x, y, z); g.add(sp); return sp; };
  const wall = (g, url, x, y, z, w, h, ry = 0, o) => put(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: pix(url, 1), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, ...o }), x, y + h / 2, z, [0, ry, 0]);

  // 立体にした物（ゲームの絵 → 三面図 → 立体。作り方は ゲーム/Kitazuna/site3d/prop/）。高さ h にそろえて置く
  const propLoader = new GLTFLoader(); propLoader.setMeshoptDecoder(MeshoptDecoder); const propCache = new Map();
  const prop = (g, name, x, y, z, h, ry = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(h); g.add(o);
    if (!propCache.has(name)) propCache.set(name, new Promise((ok) => propLoader.load(new URL(`./prop/${name}.glb`, import.meta.url).href, (gl) => { gl.scene.traverse((m) => { if (m.isMesh) { const map = m.material.map; if (map) map.anisotropy = aniso; m.material = new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x565656, roughness: 0.9, side: THREE.DoubleSide }); } }); ok(gl.scene); }, undefined, () => ok(null))));
    propCache.get(name).then((src) => { if (src) o.add(src.clone()); }); return o; };

  // ---- 形の部品 ----
  const merge = (list) => { const P = [], Nn = [], U = []; for (const [geo, m] of list) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) Nn.push(v); for (const v of g.attributes.uv.array) U.push(v); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return o; };
  const mat4 = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  // 同じ材質の部品を 1 つにまとめる（細かく作り込んでも描画の回数が増えないように）
  const bake = (G) => { const by = new Map(); for (const m of [...G.children]) { if (!m.isMesh || m.isInstancedMesh || !m.geometry.attributes.uv || !m.geometry.attributes.normal) continue; m.updateMatrix(); if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push([m.geometry, m.matrix.clone()]); G.remove(m); } for (const [mt, l] of by) G.add(new THREE.Mesh(merge(l), mt)); return G; };
  const mkR = (sd) => () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
  const bough = (d) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)); n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); } return g; };
  const tri = (w, h) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2)); g.computeVertexNormals(); return g; };
  // でこぼこの塊（岩・桜のかたまり・雪）
  const lump = (detail, amp) => { const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = new Map(); for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; if (!seen.has(k)) seen.set(k, 1 + (rnd() - 0.5) * amp); const f = seen.get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } g.computeVertexNormals(); return g; };
  const rockGeo = [lump(1, 0.5), lump(1, 0.6), lump(2, 0.35)], blobGeo = lump(2, 0.28);
  function rock(g, x, z, r, h, c = 0x9a949e, tex = 'rock') { const m = put(g, rockGeo[Math.floor(rnd() * 3)], TM(tex, 2, 2, c), x, h * 0.36, z, [rnd() * 0.3, rnd() * 6, rnd() * 0.3]); m.scale.set(r, h * 0.62, r * (0.8 + rnd() * 0.4)); return m; }
  // 秋田杉: 幹と、段になった枝葉。場面ごとにまとめて 2 回の描画で出す
  const fronds = (R, out, { N, y0, y1, rf, nf, seg = 5, thick = 0.5, pick }) => { const cg = new THREE.ConeGeometry(1, 1, seg, 1, true);
    for (let i = 0; i < N; i++) { const t = i / (N - 1), y = y0 + t * (y1 - y0), r = rf(t) * (0.86 + R() * 0.28), n = nf(t);
      for (let k = 0; k < n * 2; k++) { const up = k >= n, a = ((k % n) + (i % 2) * 0.5 + (up ? 0.5 : 0) + R() * 0.4) / n * 6.283, len = r * (up ? 0.6 : 1) * (0.82 + R() * 0.3), dr = up ? 0.28 + R() * 0.2 : -0.3 - R() * 0.3, c = len * 0.46 * Math.cos(dr);
        (pick ? pick(t, i, k) : out).push([cg, mat4(Math.cos(a) * c, y + len * 0.46 * Math.sin(dr) + (up ? 0.12 * r : 0), -Math.sin(a) * c, a, thick * (0.16 * r + 0.14), len, 0.3 * r + 0.16, (R() - 0.5) * 0.4, -Math.PI / 2 + dr)]); } } };
  const sugiTrunk = (() => { const l = [[cyl(0.5, 0.66, 0.5, 9), mat4(0, 0.25, 0)], [cyl(0.42, 0.5, 0.9, 9), mat4(0, 0.95, 0)], [cyl(0.34, 0.42, 3, 9), mat4(0, 2.9, 0)], [cyl(0.2, 0.34, 6, 8), mat4(0, 7.4, 0)], [cyl(0.06, 0.2, 6, 6), mat4(0, 13.4, 0)]];
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; l.push([cyl(0.06, 0.2, 1.1, 5), mat4(Math.cos(a) * 0.5, 0.32, Math.sin(a) * 0.5, 0, 1, 1, 1, Math.sin(a) * -0.9, Math.cos(a) * 0.9)]); }
    for (let i = 0; i < 4; i++) { const a = i * 1.9 + 1; l.push([cyl(0.03, 0.07, 1.1, 4), mat4(Math.cos(a) * 0.7, 2.2 + i * 0.5, Math.sin(a) * 0.7, 0, 1, 1, 1, Math.sin(a) * -1.2, Math.cos(a) * 1.2)]); }   // 枯れ枝
    return merge(l); })();
  const sugiLeaf = (() => { const R = mkR(7), l = []; for (let i = 0; i < 16; i++) rnd();
    fronds(R, l, { N: 15, y0: 3.4, y1: 16, rf: (t) => 3.3 * Math.pow(1 - t, 0.9) + 0.5, nf: (t) => Math.max(5, 9 - Math.floor(t * 5)) });
    l.push([new THREE.ConeGeometry(0.4, 2.8, 6), mat4(0, 17, 0)]); l.push([new THREE.ConeGeometry(1.5, 13, 7, 1, true), mat4(0, 9.8, 0)]); return merge(l); })();
  const sakuraTrunk = merge([[cyl(0.22, 0.42, 3.6, 7), mat4(0, 1.8, 0)], [cyl(0.12, 0.2, 2.6, 6), mat4(0.9, 4, 0.2, 0, 1, 1, 1, 0, -0.7)], [cyl(0.12, 0.2, 2.6, 6), mat4(-0.9, 4, -0.2, 0, 1, 1, 1, 0, 0.7)], [cyl(0.1, 0.18, 2.4, 6), mat4(0.1, 4.2, 0.9, 0, 1, 1, 1, 0.7, 0)]]);
  // しだれ桜: ひとつながりの花の傘。すそへ向かってひだになり、房の長さをそろえずに垂らす
  const sakuraLeaf = (() => { const R = mkR(31), l = [], big = bough(2), NU = 120, NV = 18, P = [], U = [], I = [], RAD = 2.7, TOP = 7.5, DOME = 1.5;
    const fold = (u) => 0.5 + 0.5 * Math.sin(11 * u + 1.3 * Math.sin(3 * u)) * 0.75 + 0.125 * Math.sin(23 * u + 0.7), sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let iu = 0; iu <= NU; iu++) { const u = iu / NU * 6.2832, f = fold(u), L = 1.5 + 1.7 * Math.pow(Math.max(0, f), 1.4) + 0.45 * Math.sin(2 * u + 1);
      for (let iv = 0; iv <= NV; iv++) { const v = iv / NV; let r, y;
        if (v < 0.4) { const ph = v / 0.4 * Math.PI / 2; r = RAD * Math.sin(ph); y = TOP - DOME * (1 - Math.cos(ph)); } else { const w = (v - 0.4) / 0.6; r = RAD * (1 + 0.1 * w - 0.2 * w * w); y = TOP - DOME - L * w; }
        r *= 1 + 0.26 * (f - 0.5) * sm(0.12, 0.5, v);
        P.push(Math.cos(u) * r, y, Math.sin(u) * r); U.push(iu / NU * 5, v * 2); } }
    for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) { const a = iu * (NV + 1) + iv, b = a + NV + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    { const n = g.attributes.normal; for (let iv = 0; iv <= NV; iv++) { const a = iv, b = NU * (NV + 1) + iv, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), d = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / d, y / d, z / d); n.setXYZ(b, x / d, y / d, z / d); } }
    l.push([g, null]);
    for (let i = 0; i < 9; i++) { const a = i * 2.39996, t = (i + 0.5) / 9, r = Math.sqrt(t) * 1.7, sz = 1.15 - t * 0.25 + R() * 0.15; l.push([big, mat4(Math.cos(a) * r, TOP - 0.25 - t * 0.55, Math.sin(a) * r, R() * 6, sz, sz * 0.7, sz)]); }   // てっぺんのふくらみ
    return merge(l); })();
  const tmpM = new THREE.Matrix4(), tmpC = new THREE.Color();
  function plant(g, list, trunkGeo, trunkMat, leafGeo, leafMat) { if (!list || !list.length) return; const a = new THREE.InstancedMesh(trunkGeo, trunkMat, list.length), b = new THREE.InstancedMesh(leafGeo, leafMat, list.length);
    list.forEach(([x, z, s, c], i) => { tmpM.copy(mat4(x, 0, z, rnd() * 6, s * (0.9 + rnd() * 0.2), s, s * (0.9 + rnd() * 0.2))); a.setMatrixAt(i, tmpM); b.setMatrixAt(i, tmpM); tmpC.set(c ?? 0xffffff).multiplyScalar(0.8 + rnd() * 0.4); b.setColorAt(i, tmpC); });
    a.frustumCulled = b.frustumCulled = false; g.add(a, b); }
  const sugi = (g, x, z, s = 1, c) => { if (Math.abs(x) < 11.5) x = Math.sign(x || 1) * (11.5 + Math.abs(x) * 0.4); if (Math.abs(x) < 18) s = Math.min(s, 1.9); if (z > 10 && Math.abs(x) < 18) x *= 1.7; if (z < -30 && g.userData.i !== undefined) x = Math.sign(x) * Math.max(Math.abs(x), 14 + (-30 - z) * 1.1); (g.userData.sugi ||= []).push([x, z, s, c]); };
  const sakura = (g, x, z, s = 1, c) => { if (z < -30) x = Math.sign(x) * Math.max(Math.abs(x), 12 + (-30 - z) * 1.1); (g.userData.sakura ||= []).push([x, z, s, c]); };
  // 切妻屋根（両側に流れる屋根。妻の三角も付く）
  const gable = (w, h, d, open) => { const g = new THREE.BufferGeometry(), a = w / 2, b = d / 2, sl = Math.hypot(a, h) / 3;
    const P = [-a, 0, b, 0, h, b, 0, h, -b, -a, 0, b, 0, h, -b, -a, 0, -b, a, 0, -b, 0, h, -b, 0, h, b, a, 0, -b, 0, h, b, a, 0, b, -a, 0, b, a, 0, b, 0, h, b, a, 0, -b, -a, 0, -b, 0, h, -b];
    const U = [0, 0, 0, sl, d / 3, sl, 0, 0, d / 3, sl, d / 3, 0, 0, 0, 0, sl, d / 3, sl, 0, 0, d / 3, sl, d / 3, 0, 0, 0, 1, 0, 0.5, 0.5, 0, 0, 1, 0, 0.5, 0.5];
    if (open) { P.length = 36; U.length = 24; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return g; };
  const litTex = canvasTex(128, 128, (x) => { x.fillStyle = '#3a2a1c'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#ffd890'; x.fillRect(6, 6, 116, 116); x.fillStyle = '#fff3d0'; x.fillRect(6, 6, 116, 50); x.strokeStyle = '#4a3220'; x.lineWidth = 5; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 128); x.stroke(); x.beginPath(); x.moveTo(0, i * 32); x.lineTo(128, i * 32); x.stroke(); } x.strokeRect(3, 3, 122, 122); });
  const shoji = new THREE.MeshBasicMaterial({ map: litTex });
  // 家: 石の土台・板壁・柱・障子のあかり・切妻屋根（雪をのせられる）
  function house(g, x, z, { w = 10, h = 5, d = 7, rh = 3.2, ry = 0, wallT = 'wood', roofT = 'kawara', roofC = 0xffffff, wallC = 0xffffff, snow = 0, lit = 1 } = {}) {
    const H = new THREE.Group(); H.position.set(x, 0, z); H.rotation.y = ry;
    const dk = M(0x2a1c14), y0 = 0.7, yT = y0 + h, yR = 0.85 + h, a = w / 2 + 1, ang = Math.atan2(rh, a), roofM = TM(roofT, 1, 1, roofC, { side: THREE.DoubleSide }), wood = TM('wood', 2, 1, 0x9a7a5a), stone = TM('stone', w / 4, 0.3, 0xb8b8b8), snowM = TM('snow', 3, 2, 0xffffff, { side: THREE.DoubleSide });
    put(H, box(w + 0.6, 0.7, d + 0.6), stone, 0, 0.35, 0);
    put(H, box(w, h, d), TM(wallT, w / 3, h / 3, wallC), 0, y0 + h / 2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(H, box(0.34, h, 0.34), dk, sx * (w / 2), y0 + h / 2, sz * (d / 2));
    for (const f of [0.3, 0.74]) put(H, box(w + 0.12, 0.18, d + 0.12), dk, 0, y0 + h * f, 0);   // 貫
    put(H, box(w + 0.3, 0.3, d + 0.3), dk, 0, yT, 0);
    // 屋根: 瓦の面・軒の垂木・破風板・棟・鬼瓦・煙出し
    put(H, gable(w + 2, rh, d + 1.8, true), roofM, 0, yR, 0); put(H, gable(w + 1.9, rh - 0.05, d + 1.7, true), M(0x3a2a20, { side: THREE.DoubleSide }), 0, yR - 0.12, 0);
    put(H, box(0.5, 0.4, d + 2.2), M(0x1c1c22), 0, yR + rh, 0); put(H, box(0.3, 0.24, d + 2), M(0x2c2c34), 0, yR + rh + 0.3, 0);
    for (const sz of [-1, 1]) { put(H, box(0.74, 0.74, 0.3), M(0x1c1c22), 0, yR + rh + 0.12, sz * (d / 2 + 1.1)); put(H, box(0.3, 0.7, 0.14), dk, 0, yR + rh - 0.6, sz * (d / 2 + 0.92));
      for (const sx of [-1, 1]) put(H, box(Math.hypot(a, rh) + 0.2, 0.36, 0.16), dk, sx * a / 2, yR + rh / 2 - 0.04, sz * (d / 2 + 0.9), [0, 0, -sx * ang]);
      const th = rh * w / (w + 2), zz = sz * (d / 2); put(H, tri(w, th), TM('plaster', 1, 1, 0xf0e8d8, { side: THREE.DoubleSide }), 0, yT + 0.15, zz);
      put(H, box(0.2, th * 0.92, 0.14), dk, 0, yT + 0.15 + th * 0.46, zz); put(H, box(w * 0.52, 0.16, 0.14), dk, 0, yT + 0.15 + th * 0.42, zz); for (const sx of [-1, 1]) put(H, box(0.16, th * 0.5, 0.14), dk, sx * w * 0.2, yT + 0.15 + th * 0.25, zz);
      if (lit) put(H, new THREE.PlaneGeometry(0.8, 0.7), shoji, w * 0.1, yT + 0.2 + th * 0.2, zz + sz * 0.09, [0, sz < 0 ? Math.PI : 0, 0]); }
    for (const sx of [-1, 1]) { put(H, box(0.16, 0.28, d + 1.8), dk, sx * a, yR - 0.06, 0); for (let rz = -(d / 2 + 0.7); rz <= d / 2 + 0.71; rz += 0.7) put(H, box(1.2, 0.13, 0.15), dk, sx * (a - 0.55), yR + rh * (0.55 / a) - 0.2, rz, [0, 0, -sx * ang]); }
    if (w >= 7) { put(H, box(1.5, 0.5, 1.7), dk, 0, yR + rh + 0.5, 0); put(H, gable(2.2, 0.7, 2.4), roofM, 0, yR + rh + 0.75, 0); }
    if (snow) { put(H, gable(w + 2.3, rh + 0.1, d + 2.1, true), snowM, 0, 1.25 + h, 0); put(H, box(0.9, 0.5, d + 2.3), snowM, 0, yR + rh + 0.5, 0); }
    // 正面: 縁側・ひさし・柱・踏み石、障子の枠
    const fz = d / 2; put(H, box(w * 0.92, 0.22, 1.5), wood, 0, y0 + 0.05, fz + 0.8); put(H, box(1.7, 0.3, 0.8), stone, 0, 0.2, fz + 1.9);
    put(H, box(w * 0.94, 0.14, 1.9), TM(roofT, w / 4, 0.5, roofC), 0, y0 + h * 0.9, fz + 0.85, [0.3, 0, 0]); if (snow) put(H, box(w * 0.96, 0.2, 1.95), snowM, 0, y0 + h * 0.9 + 0.17, fz + 0.85, [0.3, 0, 0]);
    for (const px of [-0.44, 0, 0.44]) put(H, box(0.18, h * 0.8, 0.18), dk, px * w, y0 + h * 0.4, fz + 1.5);
    const n = Math.max(1, Math.floor(w / 3.4)), wy = y0 + h * 0.5;
    for (let i = 0; i < n; i++) { const wx = (i - (n - 1) / 2) * (w / n); if (lit) put(H, new THREE.PlaneGeometry(1.9, 2.3), shoji, wx, wy, fz + 0.03); else put(H, box(1.9, 2.3, 0.05), M(0x1c1814), wx, wy, fz + 0.03);
      for (const sy of [-1, 1]) put(H, box(2.16, 0.14, 0.14), dk, wx, wy + sy * 1.2, fz + 0.07); for (const sx of [-1, 1]) put(H, box(0.14, 2.4, 0.14), dk, wx + sx * 1.02, wy, fz + 0.07); put(H, box(2.3, 0.1, 0.3), wood, wx, wy - 1.3, fz + 0.14); }
    for (const sx of [-1, 1]) { if (lit) put(H, new THREE.PlaneGeometry(1.5, 1.5), shoji, sx * (w / 2 + 0.03), y0 + h * 0.56, -d * 0.12, [0, sx * Math.PI / 2, 0]); for (const sy of [-1, 1]) put(H, box(0.14, 0.13, 1.74), dk, sx * (w / 2 + 0.06), y0 + h * 0.56 + sy * 0.8, -d * 0.12); for (const sz of [-1, 1]) put(H, box(0.14, 1.6, 0.13), dk, sx * (w / 2 + 0.06), y0 + h * 0.56, -d * 0.12 + sz * 0.8); }
    // わきに積んだ薪
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6 - r; c++) put(H, cyl(0.16, 0.16, 1.1, 6), TM('bark', 1, 1, 0xc8a888), -(w / 2 + 0.75), y0 + 0.17 + r * 0.29, d * 0.1 + c * 0.33 + r * 0.16, [0, 0, Math.PI / 2]);
    bake(H); if (lit) glow(H, 0, y0 + h * 0.5, fz + 1, w * 1.1, 0xffb45a, 0.28);
    g.add(H); const sh = shade(g, x, z, Math.max(w, d) * 0.85); return H; }
  // 石灯籠
  function toro(g, x, z, s = 1) { const st = TM('stone', 1, 1, 0xb0b0b0); put(g, cyl(0.55 * s, 0.7 * s, 0.4 * s, 6), st, x, 0.5 * s, z); put(g, cyl(0.2 * s, 0.26 * s, 1.7 * s, 6), st, x, 1.5 * s, z); put(g, cyl(0.5 * s, 0.3 * s, 0.3 * s, 6), st, x, 2.5 * s, z); put(g, box(0.62 * s, 0.6 * s, 0.62 * s), Gl(0xffd890), x, 2.95 * s, z); for (const a of [0, 1, 2, 3]) put(g, box(0.1 * s, 0.62 * s, 0.1 * s), st, x + Math.cos(a * 1.571 + 0.785) * 0.42 * s, 2.95 * s, z + Math.sin(a * 1.571 + 0.785) * 0.42 * s);
    put(g, cone(0.85 * s, 0.6 * s, 6), st, x, 3.55 * s, z); put(g, ball(0.16 * s, 8), st, x, 3.95 * s, z); glow(g, x, 2.95 * s, z, 4.6 * s, 0xffb45a, 0.8); shade(g, x, z, 1.1 * s); }
  // 提灯（和紙の骨が見える）
  const chochinTex = canvasTex(64, 128, (x) => { const gr = x.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#e8a850'); gr.addColorStop(0.5, '#fff0c0'); gr.addColorStop(1, '#e8a850'); x.fillStyle = gr; x.fillRect(0, 0, 64, 128); x.strokeStyle = 'rgba(120,60,20,.35)'; for (let i = 8; i < 128; i += 9) { x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } x.fillStyle = '#c8281c'; x.beginPath(); x.arc(32, 64, 13, 0, 7); x.fill(); });
  const chochinMat = new THREE.MeshBasicMaterial({ map: chochinTex });
  function chochin(g, x, y, z, s = 1) { const b = put(g, ball(0.5 * s, 12), chochinMat, x, y, z); b.scale.y = 1.25; put(g, cyl(0.26 * s, 0.26 * s, 0.14 * s, 10), M(0x1c1414), x, y + 0.62 * s, z); put(g, cyl(0.26 * s, 0.26 * s, 0.14 * s, 10), M(0x1c1414), x, y - 0.62 * s, z); glow(g, x, y, z, 4.2 * s, 0xffb45a, 0.7); }
  // 鳥居（朱塗り・笠木の反り・しめ縄と紙垂）
  function torii(g, x, z, w = 13, h = 10, c = 0xd8362a) { const red = M(c, { roughness: 0.45 }), blk = M(0x1c1418);
    for (const s of [-1, 1]) { put(g, cyl(w * 0.034, w * 0.044, h, 14), red, x + s * w * 0.4, h / 2, z); put(g, cyl(w * 0.06, w * 0.064, h * 0.07, 14), blk, x + s * w * 0.4, h * 0.035, z); }
    put(g, box(w * 1.0, h * 0.055, w * 0.045), red, x, h * 0.78, z); put(g, box(w * 0.07, h * 0.17, w * 0.03), red, x, h * 0.87, z);
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, yy = h * (0.97 + u * u * 0.035); put(g, box(w * 0.142, h * 0.065, w * 0.07), red, x + u * w * 0.57, yy, z, [0, 0, -u * 0.09]); put(g, box(w * 0.15, h * 0.045, w * 0.09), blk, x + u * w * 0.6, yy + h * 0.055, z, [0, 0, -u * 0.09]); }
    const rope = put(g, new THREE.TorusGeometry(w * 0.4, w * 0.02, 6, 20, Math.PI), TM('straw', 6, 1), x, h * 0.75, z + w * 0.03, [Math.PI, 0, 0]); rope.scale.y = 0.16;
    for (let i = -2; i <= 2; i++) put(g, box(w * 0.035, h * 0.09, 0.03), M(0xffffff), x + i * w * 0.12, h * 0.66 - (2 - Math.abs(i)) * h * 0.012, z + w * 0.03, [0, 0, 0.15]);
    shade(g, x, z, w * 0.6); }
  function snowhill(g, x, z, r) { const m = put(g, blobGeo, TM('snow', 3, 3), x, 0, z, [0, rnd() * 6, 0]); m.scale.set(r, r * 0.38, r); }
  // たき火（柴灯）: 組んだ薪と、ゆらめく炎
  function bonfire(g, x, z, s = 1) { for (let i = 0; i < 7; i++) { const a = i * 0.9; put(g, cyl(0.16 * s, 0.2 * s, 3.2 * s, 6), TM('bark', 1, 2, 0x8a6a5a), x + Math.cos(a) * 0.7 * s, 1.2 * s, z + Math.sin(a) * 0.7 * s, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]); }
    for (let i = 0; i < 7; i++) anim(puff(g, x + (rnd() - 0.5) * s, (1.4 + i * 0.55) * s, z + (rnd() - 0.5) * s, (3.4 - i * 0.34) * s, i < 3 ? 0xffe27a : i < 5 ? 0xff8a2a : 0xff4a1a, 0.85, true), { flame: 5 + rnd() * 4 });
    for (let i = 0; i < 5; i++) anim(puff(g, x, (5 + i * 2) * s, z, (2 + i) * s, 0x3a3038, 0.3), { rise: 0.8 + rnd() * 0.5 });
    glow(g, x, 2.6 * s, z, 18 * s, 0xff7a2a, 0.7); shade(g, x, z, 2.4 * s); }

  // ---- 空 ----
  const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ float k = smoothstep(-0.05, 0.62, h); gl_FragColor = vec4(mix(bot, top, k), 1.0); }' }));
  sky.renderOrder = -10; scene.add(sky);
  // 遠くの山なみ（尾根がでこぼこした帯を二重に）
  const hillMat = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, side: THREE.DoubleSide }), hillMat2 = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false, side: THREE.DoubleSide });
  const hills = new THREE.Group();
  for (const [R, base, amp, m] of [[300, 26, 30, hillMat], [250, 12, 22, hillMat2]]) { const n = 96, P = [], I = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, hh = i === n ? P[1 + 3] : base + amp * (0.5 + 0.5 * Math.sin(i * 0.7 + R)) * (0.6 + 0.4 * Math.sin(i * 0.23)) + (i % 2) * amp * 0.16 + rnd() * amp * 0.2; P.push(Math.cos(a) * R, -3, Math.sin(a) * R, Math.cos(a) * R, hh, Math.sin(a) * R); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const me = new THREE.Mesh(g, m); me.renderOrder = -9; hills.add(me); }
  scene.add(hills);
  // 雲
  const clouds = new THREE.Group(); const cloudMat = []; for (let i = 0; i < 14; i++) { const a = rnd() * 6.283, r = 150 + rnd() * 90, m = new THREE.SpriteMaterial({ map: puffTex, color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, fog: false }); const sp = new THREE.Sprite(m); sp.position.set(Math.cos(a) * r, 46 + rnd() * 50, Math.sin(a) * r); sp.scale.set(70 + rnd() * 60, 22 + rnd() * 16, 1); clouds.add(sp); cloudMat.push(m); } scene.add(clouds);

  // ---- 地面と道 ----
  const groundTex = canvasTex(256, 256, (x) => { x.fillStyle = '#c8c8c8'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 5200; i++) { const v = 150 + Math.floor(rnd() * 105); x.fillStyle = `rgba(${v},${v},${v},.5)`; x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3); } }); groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(260, 260);
  const groundMat = new THREE.MeshStandardMaterial({ color: STAGES[0].ground, roughness: 1, map: groundTex });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, 0); scene.add(ground);
  const roadTex = T('gravel', 1, 1);
  const roadMat = new THREE.MeshStandardMaterial({ color: 0xf4e6c8, map: roadTex, roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const tp = { x: 0, z: 0 };
  { const pos = [], uv = [], idx = []; let n = 0;
    for (let s = -120; s <= LEN + 240; s += 1.5, n++) { onPath(s, -3, tp); pos.push(tp.x, 0.3, tp.z); onPath(s, 3, tp); pos.push(tp.x, 0.3, tp.z); uv.push(0, s / 6, 1, s / 6); if (n) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, roadMat)); }
  // 道ばたの小さなあかり（一本道がずっと続いていると分かる。旅の主題「魂の提灯」）
  let wayPts; { const n = Math.floor((LEN + 200) / 7), p = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { onPath(i * 7 - 60, -3.5, tp); p.set([tp.x, 0.7, tp.z], i * 6); onPath(i * 7 - 60, 3.5, tp); p.set([tp.x, 0.7, tp.z], i * 6 + 3); }
    wayPts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), new THREE.PointsMaterial({ map: glowTex, color: 0xffc070, size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); wayPts.frustumCulled = false; scene.add(wayPts); }

  // ---- 星・月・降るもの ----
  const starN = mobile ? 600 : 1300, sp = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) { const a = rnd() * Math.PI * 2, r = 160 + rnd() * 70; sp.set([Math.cos(a) * r, 16 + rnd() * 140, Math.sin(a) * r * 0.9 - 40], i * 3); }
  const starMat = new THREE.PointsMaterial({ map: glowTex, color: 0xffffff, size: 2.2, transparent: true, fog: false, sizeAttenuation: true, depthWrite: false });
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), starMat); scene.add(stars);
  const moon = glow(stars, 60, 120, -190, 34, 0xfff6d8, 1), moon2 = glow(stars, 60, 120, -190, 110, 0x8aa0ff, 0.25);
  const FALL = { yuzawa: 0xffffff, inaniwa: 0xffffff, party: 0xffb6d2, hachiro: 0xffd0e0, oga: 0xffd9a8, final: 0xfff0a8, taihei: 0xb48cff };
  const dustN = mobile ? 700 : 1500, dp = new Float32Array(dustN * 6), dc = new Float32Array(dustN * 6), cc = new THREE.Color();
  for (let i = 0; i < dustN; i++) { const s = rnd() * (LEN + 160) - 40; onPath(s, (rnd() - 0.5) * 60, tp); const y = rnd() * 24, st = STAGES[Math.max(0, Math.min(STAGES.length - 1, Math.round((s - 8) / GAP)))];
    dp.set([tp.x, y, tp.z, tp.x, y + 24, tp.z], i * 6); cc.set(FALL[st.id] || 0xffe2a0); dc.set([cc.r, cc.g, cc.b, cc.r, cc.g, cc.b], i * 6); }
  const dustG = new THREE.BufferGeometry(); dustG.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dustG.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ map: glowTex, size: 0.7, transparent: true, opacity: 0.95, vertexColors: true, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);

  // ---- 秋田新幹線こまち（E6 系）: 茜色の屋根・白い車体・銀の帯・長い鼻。走っている所から旅が始まる ----
  const TRX = mobile ? -5.4 : -7.5; // 線路の位置（道の左）
  const train = new THREE.Group(), passing = new THREE.Group(), sleepers = new THREE.Group(), poles = new THREE.Group(); let bedTex;
  { // 車体の形と絵は、codex で描いた真横の立面図（journey/img/train/）から。屋根の線に合わせて鼻を絞り、同じ絵を両側面に貼る
    const W = 3.1, TH = 4.1, steel = M(0x8a8f9a, { roughness: 0.35, metalness: 0.7 }), dark = M(0x1c1e24, { roughness: 0.7 });
    const HEAD = { asp: 5.595, sill: 0.27, top: [0.9033, 0.9219, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9665, 0.9628, 0.9628, 0.9628, 0.9628, 0.9628, 0.9628, 0.9628, 0.9591, 0.9554, 0.9517, 0.9405, 0.9294, 0.9108, 0.8885, 0.855, 0.8141, 0.7658, 0.7323, 0.684, 0.6245, 0.6022, 0.5874, 0.5725, 0.5576, 0.539, 0.5167, 0.487, 0.4387, 0.3532] }, MID = { asp: 4.321, sill: 0.24, top: null };
    const ttex = (n, srgb = true) => { const t = tl.load(JIMG(`train/${n}.webp`)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
    const mk = (n) => { const map = ttex(n), e = ttex(n + '_e'); return [new THREE.MeshStandardMaterial({ map, emissiveMap: e, emissive: 0xffffff, emissiveIntensity: 1.3, roughness: 0.28, metalness: 0.3, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide })]; };
    // 先頭車の鼻: 立面図のままだと細長く突き出すので、鼻の部分だけ長さを 7 割に詰め、幅を太らせ、先を丸く閉じる
    const NU = 0.57, NK = 0.7, gz = (u) => u < NU ? u : NU + (u - NU) * NK, CAP = [[0.86, 0.26], [0.62, 0.46], [0.32, 0.58], [0.02, 0.62]];
    const rings = (P, len) => { const NS = P.top ? P.top.length : 6, out = [];
      for (let j = 0; j < NS; j++) { const u = j / (NS - 1), top = (P.top ? P.top[j] : 0.97) * TH, bot = Math.min(P.sill * TH, top - 0.25), q = clamp((top - bot) / ((0.97 - P.sill) * TH)); out.push({ u, z: (P.top ? gz(u) : u) * len, top, bot, wf: P.top ? Math.max(0.56, Math.pow(q, 0.38)) : 1, sc: 1 }); }
      if (P.top) { const l = out[out.length - 1]; for (const [sc, dz] of CAP) out.push({ ...l, z: l.z + dz, sc }); } return out; };
    const ringXY = (r, th) => { const cx = Math.cos(th), sy = Math.sin(th), mid = (r.top + r.bot) / 2; return [W / 2 * r.wf * r.sc * Math.sign(cx) * Math.pow(Math.abs(cx), 0.4), mid + (r.top - r.bot) / 2 * r.sc * Math.sign(sy) * Math.pow(Math.abs(sy), 0.42)]; };
    const loft = (P, len) => { const R = rings(P, len), RS = 30, pos = [], uv = [], idx = [];
      for (const r of R) for (let k = 0; k <= RS; k++) { const [x, y] = ringXY(r, -Math.PI / 2 + (k / RS) * Math.PI * 2); pos.push(x, y, r.z); uv.push(r.u, y / TH); }
      for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < RS; k++) { const a = j * (RS + 1) + k, b = a + RS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    // 先頭車の上面（茜色の屋根〜鼻、黒い運転席の窓）: 横からの絵を上面に貼ると流れて崩れるので、上から見た絵を別に描いてかぶせる
    const topTex = canvasTex(1024, 256, (x) => { const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#8a0f20'); gr.addColorStop(0.5, '#c21a30'); gr.addColorStop(1, '#8a0f20'); x.fillStyle = gr; x.fillRect(0, 0, 1024, 256);
      x.fillStyle = '#d4d8de'; x.fillRect(0, 0, 1024, 7); x.fillRect(0, 249, 1024, 7); x.fillStyle = '#6a0c18'; x.fillRect(0, 7, 1024, 3); x.fillRect(0, 246, 1024, 3);
      x.fillStyle = '#0b0c11'; x.beginPath(); x.moveTo(628, 128); x.bezierCurveTo(628, 40, 690, 34, 760, 58); x.bezierCurveTo(820, 80, 850, 108, 856, 128); x.bezierCurveTo(850, 148, 820, 176, 760, 198); x.bezierCurveTo(690, 222, 628, 216, 628, 128); x.fill();
      x.strokeStyle = '#3a3d48'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(690, 44); x.lineTo(690, 212); x.moveTo(628, 128); x.lineTo(856, 128); x.stroke();
      const hl = x.createLinearGradient(640, 50, 800, 120); hl.addColorStop(0, 'rgba(255,255,255,.34)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = hl; x.beginPath(); x.moveTo(650, 70); x.bezierCurveTo(700, 46, 770, 66, 820, 104); x.bezierCurveTo(760, 84, 700, 76, 650, 100); x.fill();
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(860, 122, 150, 4); });
    const topM = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.25, metalness: 0.35, side: THREE.DoubleSide });
    const topShell = (P, len) => { const R = rings(P, len), KS = 14, A = 1.1, pos = [], uv = [], idx = [];
      for (const r of R) for (let k = 0; k <= KS; k++) { const [x, y] = ringXY(r, Math.PI / 2 - A + (k / KS) * A * 2); pos.push(x * 1.012, y + 0.014, r.z + (r.sc < 1 ? 0.012 : 0)); uv.push(r.u, k / KS); }
      for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < KS; k++) { const a = j * (KS + 1) + k, b = a + KS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
    // 床下（台車・機器）は、同じ絵の下の帯を左右の面に貼る
    const skirt = (P, len) => { const g = new THREE.PlaneGeometry(len, P.sill * TH + 0.2, P.top ? 40 : 1, 1); const u = g.attributes.uv; if (P.top) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, gz(p.getX(i) / len + 0.5) * len - len / 2); } for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * (P.sill + 0.2 / TH)); return g; };
    const HL = HEAD.asp * TH, ML = MID.asp * TH, [headM, headS] = mk('head'), [midM, midS] = mk('mid'), headG = loft(HEAD, HL), midG = loft(MID, ML), headK = skirt(HEAD, HL), midK = skirt(MID, ML), headT = topShell(HEAD, HL);
    // 屋根の上: 空調の箱（網と羽根板）・つなぎのダクト・両肩の覆い・屋根板の継ぎ目・通風器・アンテナ
    const roofR = M(0xa81428, { roughness: 0.32, metalness: 0.35 }), roofD = M(0x6e0e1c, { roughness: 0.55 }), grille = M(0x15161a, { roughness: 0.9 }), white = M(0xf2f2ee, { roughness: 0.5 });
    const roofKit = (c, len, nose) => { const y = TH * 0.962, z0 = len * (nose ? 0.05 : 0.04), z1 = len * (nose ? 0.56 : 0.96), acs = nose ? [len * 0.17, len * 0.41] : [len * 0.25, len * 0.73];
      for (let z = z0 + 0.5; z < z1; z += 1.3) put(c, box(2.36, 0.04, 0.08), roofD, 0, y + 0.012, z);
      for (const sx of [-1, 1]) { put(c, box(0.14, 0.2, z1 - z0), roofR, sx * 1.1, y - 0.03, (z0 + z1) / 2); put(c, box(0.05, 0.05, z1 - z0), roofD, sx * 1.02, y + 0.03, (z0 + z1) / 2); }
      for (const az of acs) { put(c, box(1.86, 0.26, 3.8), roofR, 0, y + 0.13, az); put(c, box(1.6, 0.12, 3.5), roofR, 0, y + 0.3, az); put(c, box(1.9, 0.06, 0.1), roofD, 0, y + 0.2, az - 1.92); put(c, box(1.9, 0.06, 0.1), roofD, 0, y + 0.2, az + 1.92);
        for (const dz of [-0.92, 0.92]) { put(c, box(1.3, 0.03, 1.36), grille, 0, y + 0.362, az + dz); for (let k = 0; k < 8; k++) put(c, box(1.34, 0.055, 0.05), roofD, 0, y + 0.39, az + dz - 0.6 + k * 0.171); put(c, box(0.06, 0.06, 1.36), roofD, 0, y + 0.395, az + dz); }
        for (const sx of [-1, 1]) { put(c, box(0.04, 0.13, 3.1), grille, sx * 0.94, y + 0.14, az); for (const bz of [-1.7, 1.7]) put(c, box(0.22, 0.1, 0.3), roofD, sx * 0.98, y + 0.05, az + bz); } }
      put(c, box(0.72, 0.14, Math.abs(acs[1] - acs[0]) - 3.9), roofR, 0, y + 0.07, (acs[0] + acs[1]) / 2); put(c, box(0.3, 0.05, Math.abs(acs[1] - acs[0]) - 3.9), roofD, 0, y + 0.15, (acs[0] + acs[1]) / 2);
      for (const vz of [z0 + 0.8, z1 - 0.8]) for (const sx of [-1, 1]) { put(c, cyl(0.2, 0.25, 0.14, 10), roofD, sx * 0.56, y + 0.07, vz); put(c, cyl(0.12, 0.12, 0.05, 10), grille, sx * 0.56, y + 0.15, vz); }
      if (nose) { put(c, box(0.07, 0.46, 0.9), white, 0, y + 0.2, len * 0.535); put(c, box(0.5, 0.05, 1.3), roofR, 0, y + 0.02, len * 0.535); put(c, cyl(0.02, 0.02, 0.9, 5), grille, 0.5, y + 0.45, len * 0.3); }
      else for (const sx of [-1, 1]) put(c, box(0.4, 0.12, 1.1), roofR, sx * 0.6, y + 0.05, len * 0.49); };
    const car = (nose, z0) => { const c = new THREE.Group(), len = nose ? HL : ML, P = nose ? HEAD : MID; c.position.z = z0; put(c, nose ? headG : midG, nose ? headM : midM); if (nose) put(c, headT, topM);
      for (const sx of [-1, 1]) put(c, nose ? headK : midK, nose ? headS : midS, sx * (W / 2 - 0.14), (P.sill * TH + 0.2) / 2, len / 2, [0, -Math.PI / 2, 0]);
      put(c, box(W - 0.7, P.sill * TH - 0.3, len * (nose ? 0.72 : 0.96)), dark, 0, P.sill * TH / 2 + 0.2, len * (nose ? 0.38 : 0.5));
      for (const bz of nose ? [len * 0.09, len * 0.69] : [len * 0.1, len * 0.9]) for (const dz of [-1.25, 1.25]) { put(c, cyl(0.07, 0.07, 1.7, 6), steel, 0, 0.5, bz + dz, [0, 0, Math.PI / 2]); for (const sx of [-1, 1]) put(c, cyl(0.48, 0.48, 0.14, 16), steel, sx * 0.76, 0.5, bz + dz, [0, 0, Math.PI / 2]); }
      put(c, new THREE.PlaneGeometry(W * 0.86, TH * 0.66), dark, 0, TH * 0.6, 0.03); if (!nose) put(c, new THREE.PlaneGeometry(W * 0.86, TH * 0.66), dark, 0, TH * 0.6, len - 0.03);
      put(c, box(W * 0.74, TH * 0.6, 0.8), M(0x2a2c34, { roughness: 0.9 }), 0, TH * 0.58, -0.35);   // 連結部のほろ
      roofKit(c, len, nose); bake(c); return c; };
    train.add(car(true, -HL)); for (let i = 1; i <= 5; i++) train.add(car(false, -HL - 0.7 - i * (ML + 0.7) + 0.7 - 0.7)); { const tail = car(true, 0); tail.rotation.y = Math.PI; tail.position.z = -HL - 5 * (ML + 0.7) - 1.4; train.add(tail); }
    for (const pz of [-HL - ML * 1.5, -HL - ML * 3.5 - 1.4]) { const pg = new THREE.Group(); pg.position.set(0, TH * 0.97, pz); for (const sx of [-1, 1]) for (const dz of [-1, 1]) { put(pg, cyl(0.1, 0.14, 0.42, 8), white, sx * 0.5, 0.42, dz * 1.2); put(pg, cyl(0.17, 0.17, 0.05, 8), white, sx * 0.5, 0.36, dz * 1.2); put(pg, cyl(0.17, 0.17, 0.05, 8), white, sx * 0.5, 0.5, dz * 1.2); } put(pg, box(1.3, 0.1, 2.7), steel, 0, 0.66, 0); for (const sx of [-1, 1]) put(pg, cyl(0.05, 0.05, 0.5, 6), steel, sx * 0.85, 2.2, -0.2); put(pg, box(1.5, 0.3, 3.4), M(0xb8162a, { roughness: 0.4 }), 0, 0.1, 0); for (const sx of [-1, 1]) put(pg, box(0.12, 0.9, 5.2), M(0xb8162a, { roughness: 0.4 }), sx * 1.1, 0.35, 0); put(pg, box(0.08, 1.5, 0.08), steel, 0, 0.8, 0.3, [0.6, 0, 0]); put(pg, box(0.08, 1.4, 0.08), steel, 0, 1.6, 0.25, [-0.7, 0, 0]); put(pg, box(1.9, 0.07, 0.3), steel, 0, 2.15, -0.2); bake(pg); train.add(pg); }
    { const tip = -HL * (1 - gz(1)) + 0.3; glow(train, 0.62, 1.5, tip - 0.9, 3.4, 0xfff6d0, 1); glow(train, -0.62, 1.5, tip - 0.9, 3.4, 0xfff6d0, 1); glow(train, 0, 1.6, tip + 5, 20, 0xfff0c0, 0.3); }
    train.rotation.y = Math.PI; train.position.x = TRX; scene.add(train);
    // 線路: 砂利の道床・レール・まくら木・架線の柱
    bedTex = T('gravel', 2, 500); put(scene, box(5, 0.5, 1500), new THREE.MeshStandardMaterial({ map: bedTex, color: 0x8a8480, roughness: 1 }), TRX, 0.05, -500);
    for (const sx of [-0.78, 0.78]) put(scene, box(0.12, 0.2, 1500), steel, TRX + sx, 0.42, -500);
    put(scene, box(0.05, 0.05, 1500), M(0x202228), TRX, 7.6, -500); put(scene, box(0.04, 0.04, 1500), M(0x202228), TRX, 8.5, -500);
    { const n = 260, im = new THREE.InstancedMesh(box(2.7, 0.16, 0.34), M(0x5a5048), n); for (let i = 0; i < n; i++) { tmpM.makeTranslation(TRX, 0.34, 60 - i * 1.3); im.setMatrixAt(i, tmpM); } im.frustumCulled = false; sleepers.add(im); scene.add(sleepers); }
    for (let i = 0; i < 9; i++) { const p = new THREE.Group(); p.position.set(TRX - 3, 0, 80 - i * 44); put(p, cyl(0.16, 0.2, 10, 8), M(0x9a9ca4, { metalness: 0.5, roughness: 0.5 }), 0, 5, 0); put(p, box(3.4, 0.14, 0.14), steel, 1.6, 8.6, 0); put(p, box(3.2, 0.1, 0.1), steel, 1.5, 7.9, 0, [0, 0, 0.2]); put(p, cyl(0.1, 0.1, 0.5, 6), M(0xf4f4f0), 3, 8.1, 0); poles.add(p); } scene.add(poles);
    // 車窓を流れていくもの: 杉の木立・あかりのついた農家・雪の田んぼのあぜ（162 ごとに同じ並びがくり返す）
    for (let r = 0; r < 3; r++) { let sd = seed; seed = 777; for (let i = 0; i < 12; i++) { const left = i % 3 !== 0, x = left ? TRX - 9 - rnd() * 30 : 9 + rnd() * 34; sugi(passing, x, 120 - r * 162 - i * 13.5 + rnd() * 6, 1.3 + rnd() * 1.3, 0x4a8a6a); }
      for (let i = 0; i < 3; i++) house(passing, (i % 2 ? 1 : -1) * (24 + rnd() * 14) + (i % 2 ? 0 : TRX), 110 - r * 162 - i * 54, { w: 8 + rnd() * 3, h: 3.6, d: 6, rh: 2.6, ry: rnd() * 0.6 - 0.3, snow: 1 });
      for (let i = 0; i < 6; i++) put(passing, box(60, 0.3, 0.8), TM('snow', 12, 0.3, 0xb8c4e0), (i % 2 ? 40 : -44 + TRX), 0.1, 120 - r * 162 - i * 27); seed = sd; }
    plant(passing, passing.userData.sugi, sugiTrunk, TM('bark', 2, 3), sugiLeaf, TM('foliage', 3, 1, 0xffffff, { side: THREE.DoubleSide })); scene.add(passing); }

  // ---- 場面ごとの名所 ----
  const O = (p) => JIMG(`oga/${p}`);
  const build = {
    komachi(g) { // 秋田へ: 夜の雪の田んぼを、こまちが走る。魂の提灯が空へ昇っていく
      for (let i = 0; i < 12; i++) { const l = prop(g, 'soul_lantern', 7 + rnd() * 18, 6 + rnd() * 18, -14 - rnd() * 50, 2.6); glow(g, l.position.x, l.position.y + 1.3, l.position.z, 6, 0xffb45a, 0.5); anim(l, { rise: 0.5 + rnd() * 0.6, spinY: 0.4 }); }
    },
    hokora(G) { const g = new THREE.Group(); g.position.set(-2.5, 0, 0); g.rotation.y = 0.42; G.add(g); // 真面目の国: 杉山の奥の祠。しめ縄が切れ、黒い念が立ちのぼる
      for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1; sugi(G, s * (6.5 + rnd() * 26), 24 - i * 1.5, 1.6 + rnd() * 1.6, 0x3a6a56); }
      for (let i = 0; i < 4; i++) put(g, box(8.4 - i * 0.5, 0.5, 1.6), TM('stone_path', 4, 0.6), 0, 0.25 + i * 0.5, -8.6 - i * 1.5);
      put(g, box(7.4, 2, 6.4), TM('stone_path', 3, 1), 0, 1, -14.4);
      const H = house(g, 0, -14.6, { w: 4.6, h: 3.6, d: 3.8, rh: 2.6, roofT: 'thatch', roofC: 0x9a8a7a, wallC: 0x9a8a80, lit: 0 }); H.position.y = 1.5;
      put(H, new THREE.PlaneGeometry(2.4, 2.8), Gl(0x0a0612), 0, 2.2, 1.93); for (let i = 0; i < 5; i++) put(H, box(0.1, 2.8, 0.08), M(0x2a1c14), -1 + i * 0.5, 2.2, 1.96);
      put(H, new THREE.TorusGeometry(2.2, 0.16, 6, 14, Math.PI * 0.62), TM('straw', 5, 1), -0.9, 4.1, 2.3, [0, 0, 3.5]); put(H, cyl(0.15, 0.1, 2.6, 6), TM('straw', 1, 2), 1.9, 2.5, 2.3, [0, 0, 0.3]);
      for (let i = 0; i < 3; i++) put(H, box(0.34, 0.8, 0.03), M(0xffffff), -1.9 + i * 0.7, 2.6 - i * 0.2, 2.34, [0, 0, 0.2]);
      for (const s of [-1, 1]) toro(g, s * 4.6, -7.4, 1.25); rock(g, -6, -11, 1.6, 2.4, 0x7a8a7a, 'rocky_cliff'); rock(g, 6.4, -13, 2, 3, 0x7a8a7a, 'rocky_cliff');
      for (let i = 0; i < 16; i++) anim(puff(g, (rnd() - 0.5) * 9, 4 + rnd() * 18, -14 + (rnd() - 0.5) * 5, 5 + rnd() * 6, 0x1a0a2a, 0.7), { rise: 0.6 + rnd() * 0.7 });
      for (let i = 0; i < 6; i++) anim(puff(g, (rnd() - 0.5) * 7, 5 + rnd() * 14, -14, 7 + rnd() * 5, 0x8a3cff, 0.3, true), { rise: 0.7 + rnd() * 0.6 });
      glow(g, 0, 4.6, -12.4, 9, 0x8a3cff, 0.6);
    },
    oga(g) { // 男鹿: ゲームの男鹿の町。夕日に浮かぶゴジラ岩、旅館と商店、寒風山、入道崎の灯台、柴灯の火
      const ld = put(g, cyl(30, 34, 1, 28), TM('earth_moss', 10, 10, 0xb8a898), 12, -0.2, -22); ld.scale.z = 1.9; // 海ぞいの陸
      for (let i = 0; i < 22; i++) rock(g, -5.5 - rnd() * 5, 16 - i * 3.6, 1.2 + rnd() * 1.6, 1.6 + rnd() * 2.6, 0x9a8a84, 'rocky_cliff');
      // ゴジラ岩（海の中の岩の影絵。うしろに夕日）
      prop(g, 'goziraiwa2', -17, -0.4, -40, 15, 1.9); for (let i = 0; i < 6; i++) rock(g, -12 - rnd() * 14, -34 - rnd() * 8, 2 + rnd() * 2, 2 + rnd() * 2, 0x3a3038);
      glow(g, -10, 7, -150, 110, 0xffb060, 0.9); glow(g, -10, 7, -150, 34, 0xfff0c0, 1);
      for (let i = 0; i < 9; i++) { const sx = -26 - rnd() * 40, sz = -20 - rnd() * 70; put(g, box(0.9, 0.5, 3.2), M(0x2a2a30), sx, 0.3, sz, [0, rnd() * 3, 0]); put(g, ball(0.3, 8), Gl(0xffc060), sx, 1.2, sz); glow(g, sx, 1.2, sz, 5, 0xffa040, 0.6); } // 漁火
      // 道の右: 男鹿の町なみ（ゲームの建物）
      const row = [['MorichoRyokan', 13.5, 7, 8.6], ['Ichirikiya', 13.5, -6.5, 7.8], ['PZ', 15, -21, 6.2]]; prop(g, 'kayabuki', 32, 0.2, -34, 11, -0.9); shade(g, 32, -34, 12);
      for (const [n, x, z, h] of row) { prop(g, n, x, 0.25, z, h, -Math.PI / 2); shade(g, x, z, h * 0.9); }
      for (let i = 0; i < 4; i++) { const z = 10 - i * 9; put(g, cyl(0.1, 0.12, 5.4, 6), M(0x3a3a40), 6.4, 2.7, z); chochin(g, 6.4, 5, z + 0.5, 0.8); }
      // 寒風山（回転展望台）と入道崎の灯台は遠くに
      prop(g, 'kanpuzan', -50, -1, -80, 30, 0.6);
      // なまはげ立像と、なまはげ柴灯まつりの火
      prop(g, 'namahage_statue', -7, 2.2, -24, 12, 0.5); put(g, cyl(3, 3.4, 2.2, 8), TM('stone_path', 4, 0.6), -7, 1.1, -24); shade(g, -7, -24, 5);
      bonfire(g, 4.6, -11, 1.2);
      for (let i = 0; i < 8; i++) sugi(g, 26 + rnd() * 16, 14 - i * 6, 1.4 + rnd(), 0x4a7a5a);
    },
    shrine(G) { const g = new THREE.Group(); g.position.set(-2.5, 0, 0); g.rotation.y = 0.5; G.add(g); // 真山神社: 杉木立の石段、鳥居、茅葺きの社、祠の試練の大太鼓
      for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; sugi(G, s * (7.5 + rnd() * 22), 22 - i * 1.6, 1.8 + rnd() * 1.4, 0x3f7058); }
            for (let i = 0; i < 9; i++) put(g, box(9, 0.62, 2), TM('stone_path', 4, 0.8), 0, 0.31 + i * 0.6, -7 - i * 1.9);
      put(g, box(22, 0.6, 16), TM('stone_path', 8, 6), 0, 5.2, -32);
      torii(g, 0, -4.5, 11, 9); for (const s of [-1, 1]) { toro(g, s * 6, -6, 1.3); toro(g, s * 6, -16, 1.3); prop(g, 'obstacle_boulder', s * 9, 0, -10 - rnd() * 3, 6.4, rnd() * 0.6); }
      prop(g, 'kayabuki', 0, 5.4, -37, 10);
      // 大太鼓（胴の鋲・皮・台）
      const d = new THREE.Group(); d.position.set(0, 8.6, -27.5); put(d, cyl(2.5, 2.5, 3.2, 28, true), TM('wood', 6, 1, 0xb84a32, { roughness: 0.4 }), 0, 0, 0, [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) { put(d, new THREE.CircleGeometry(2.42, 28), M(0xf2e2c0, { roughness: 0.7 }), 0, 0, s * 1.6, [0, s > 0 ? 0 : Math.PI, 0]); put(d, new THREE.TorusGeometry(2.46, 0.09, 6, 28), M(0x2a1c14), 0, 0, s * 1.52); for (let i = 0; i < 22; i++) put(d, ball(0.09, 6), M(0x1c1410, { metalness: 0.6, roughness: 0.4 }), Math.cos(i * 0.2856) * 2.52, Math.sin(i * 0.2856) * 2.52, s * 1.25); }
      put(d, new THREE.CircleGeometry(0.9, 20), Gl(0x8a2a1c, { transparent: true, opacity: 0.5 }), 0, 0, 1.62);
      g.add(d); anim(d, { pulse: 4 }); for (const s of [-1, 1]) { put(g, box(0.4, 3.2, 0.4), TM('wood', 1, 2, 0x8a6a5a), s * 2.1, 6.9, -27.5); put(g, box(0.5, 0.4, 3.6), TM('wood', 1, 1, 0x8a6a5a), s * 2.1, 5.6, -27.5); }
      glow(g, 0, 8.6, -25.5, 13, 0xffb45a, 0.35);
    },
    toudai(g) { // 入道崎: 白黒しまの灯台、芝の岬、北緯 40 度の石
      const ld = put(g, cyl(32, 36, 1.4, 30), TM('grass', 10, 10, 0xc8e8a8), 4, -0.3, -18); ld.scale.z = 1.5;
      const L = new THREE.Group(); L.position.set(6, 0.2, -20); const stripe = canvasTex(64, 256, (x) => { for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#f6f6f2' : '#18181c'; x.fillRect(0, i * 43, 64, 44); } });
      put(L, cyl(1.5, 2.5, 19, 24), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.6 }), 0, 9.5, 0); put(L, cyl(2.5, 2.7, 0.5, 24), M(0xdcdcdc), 0, 19.2, 0);
      for (let i = 0; i < 14; i++) put(L, box(0.07, 1, 0.07), M(0x30364f), Math.cos(i * 0.449) * 2.4, 19.9, Math.sin(i * 0.449) * 2.4); put(L, new THREE.TorusGeometry(2.4, 0.05, 5, 24), M(0x30364f), 0, 20.4, 0, [Math.PI / 2, 0, 0]);
      put(L, cyl(1.4, 1.4, 2.2, 12, true), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.45, roughness: 0.1, side: THREE.DoubleSide }), 0, 20.6, 0); put(L, ball(0.7, 12), Gl(0xfff0a0), 0, 20.6, 0); put(L, cone(1.8, 1.6, 12), M(0x18181c), 0, 22.5, 0); put(L, cyl(0.05, 0.05, 1.6, 4), M(0x18181c), 0, 24, 0);
      const beam = new THREE.Group(); beam.position.y = 20.6; put(beam, new THREE.ConeGeometry(5, 54, 14, 1, true), Gl(0xfff3b0, { transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 27, [-Math.PI / 2, 0, 0]); L.add(beam); anim(beam, { spinY: 0.5 }); glow(L, 0, 20.6, 0, 12, 0xfff0a0, 0.8);
      house(L, -5.4, 1.5, { w: 6, h: 3, d: 4.4, rh: 1.8, wallT: 'plaster', roofC: 0x8ab0c8, lit: 0 }); g.add(L); shade(g, 6, -20, 5);
      for (let i = 0; i < 5; i++) put(g, box(0.9, 2.4 + i * 0.3, 0.9), TM('rock', 1, 2, 0xb8b8c0), -6 - i * 1.6, 1.4 + i * 0.15, -10 - i * 2.4, [0, i, 0.08]);
      prop(g, 'hatahata', -8, 0.5, -6, 1.1); for (let i = 0; i < 14; i++) rock(g, -16 - rnd() * 8, 4 - i * 4.6, 2 + rnd() * 2.4, 3 + rnd() * 4, 0x8a8490);
    },
    komachido(g) { // 湯沢: 雪の町の骨董品店「コマチ堂」
      for (let i = 0; i < 10; i++) snowhill(g, (i % 2 ? 1 : -1) * (9 + rnd() * 10), 16 - i * 5.4, 4 + rnd() * 3);
      const H = new THREE.Group(); H.position.set(9.5, 0, -15); H.rotation.y = -0.5; g.add(H); prop(H, 'komachido', 0, 0.2, 0, 12); shade(g, 9.5, -15, 8);
      put(H, gable(10.4, 0.5, 11.4), TM('snow', 3, 2, 0xffffff, { side: THREE.DoubleSide }), 0, 12.1, 0).visible = false;
      for (const s of [-1, 1]) { chochin(H, s * 3.6, 4.6, 5.6, 1.1); put(H, box(1.4, 1, 1.2), TM('wood', 1, 1, 0x9a7a5a), s * 5.6, 0.8, 5.4); put(H, ball(0.5, 10), M(0x3a5a8a, { roughness: 0.3 }), s * 5.6, 1.8, 5.4); } glow(H, 0, 3, 6, 12, 0xffb45a, 0.35);
      for (let i = 0; i < 3; i++) house(g, (i % 2 ? -1 : 1) * (19 + i * 3), -8 - i * 14, { w: 8, h: 4, d: 6, rh: 3, ry: (i % 2 ? 1 : -1) * 0.5, snow: 1 });
      for (let i = 0; i < 12; i++) sugi(g, (i % 2 ? 1 : -1) * (14 + rnd() * 12), -26 - i * 3, 1.8 + rnd(), 0xe8f2f8);
    },
    udon(g) { // 稲庭: 手延べうどんを干す竿が、のれんのように道にかかる
      const ut = canvasTex(256, 256, (x) => { for (let i = 0; i < 86; i++) { x.fillStyle = `rgba(255,${246 - (i % 3) * 6},${214 - (i % 4) * 10},${0.8 + (i % 2) * 0.2})`; x.fillRect(i * 3, 0, 1.9, 256); } });
      const um = new THREE.MeshBasicMaterial({ map: ut, transparent: true, side: THREE.DoubleSide, depthWrite: false }), wd = TM('wood', 1, 3, 0xc8a078);
      for (let i = 0; i < 5; i++) { const z = 8 - i * 7; for (const s of [-1, 1]) { put(g, cyl(0.2, 0.26, 11, 8), wd, s * 8, 5.5, z); put(g, box(1.4, 0.3, 1.4), TM('stone', 1, 1), s * 8, 0.3, z); } put(g, cyl(0.16, 0.16, 17, 8), wd, 0, 10.6, z, [0, 0, Math.PI / 2]); put(g, cyl(0.1, 0.1, 17, 6), wd, 0, 9.9, z + 0.4, [0, 0, Math.PI / 2]);
        for (const s of [-1, 1]) anim(put(g, new THREE.PlaneGeometry(4.2, 7.4, 6, 1), um, s * 5.6, 6.8, z), { sway: 0.06 }); }
      house(g, -18, -12, { w: 12, h: 4.6, d: 8, rh: 3.4, ry: 0.5, snow: 1 }); house(g, 19, -24, { w: 10, h: 4.4, d: 7, rh: 3.2, ry: -0.5, snow: 1, wallT: 'plaster' });
      prop(g, 'inaniwaudon', -9, 0.3, -24, 3.4); for (let i = 0; i < 8; i++) snowhill(g, (i % 2 ? 1 : -1) * (13 + rnd() * 6), 12 - i * 7, 4 + rnd() * 2);
      for (let i = 0; i < 10; i++) sugi(g, (i % 2 ? 1 : -1) * (26 + rnd() * 10), 4 - i * 5, 1.8 + rnd(), 0xe8f2f8);
    },
    kamakura(g) { // 横手のかまくら: 雪の室の中に水神様とあかり
      [[-7, -6, 4.2], [7.5, -12, 5], [-9, -22, 5.6], [6, -27, 4.4], [-13, -36, 7]].forEach(([x, z, r]) => {
        const dome = put(g, new THREE.SphereGeometry(r, 24, 14, 0.42, Math.PI * 2 - 0.84, 0, Math.PI / 2), TM('snow', 4, 2, 0xffffff, { side: THREE.DoubleSide }), x, 0, z, [0, -Math.PI / 2, 0]); dome.scale.y = 0.92;
        put(g, new THREE.SphereGeometry(r * 0.9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), Gl(0xffb050, { side: THREE.BackSide }), x, 0, z).scale.y = 0.9;
        put(g, box(r * 0.5, r * 0.34, r * 0.3), TM('snow', 1, 1), x, r * 0.17, z - r * 0.5); put(g, box(r * 0.16, r * 0.2, 0.06), M(0xd8362a), x, r * 0.46, z - r * 0.44); glow(g, x, r * 0.4, z + r * 0.5, r * 3.6, 0xff9a3a, 0.75); shade(g, x, z, r * 1.25); });
      for (let i = 0; i < 46; i++) { const x = (rnd() - 0.5) * 44, z = 12 - rnd() * 56; if (Math.abs(x) < 3.6) continue; put(g, cyl(0.4, 0.5, 0.55, 8), TM('snow', 1, 1), x, 0.3, z); glow(g, x, 0.7, z, 2.4, 0xffb45a, 0.9); }
      for (let i = 0; i < 12; i++) sugi(g, (i % 2 ? 1 : -1) * (18 + rnd() * 12), 6 - i * 5, 1.8 + rnd(), 0xdfeaf2);
      prop(g, 'kamakura', 8, 0.3, -3, 3.6);
    },
    library(g) { // 知恵の源の大図書館: 本棚の壁が天までつづく広間。中央の台で、本がひとりでにめくれている
      const HW = 13.5, HT = 30, Z0 = 26, Z1 = -48, LEN = Z0 - Z1, zc = (Z0 + Z1) / 2, gold = M(0xe8b84a, { roughness: 0.3, metalness: 0.7 }), wd = TM('wood', 2, 8, 0x8a5a3a), mar = TM('plaster', 1, 6, 0xf0e6d0);
      const wall = TM('plaster', 6, 3, 0xe6d8b8), shelf = TM('bookshelf', 1, 1), frame = TM('wood', 1, 1, 0x4a2c18);
      const bookcase = (x, y0, z, w, h, ry) => { const c = new THREE.Group(); c.position.set(x, y0, z); c.rotation.y = ry; put(c, box(w, h, 1.2), shelf, 0, h / 2, 0); put(c, box(w + 0.9, 0.55, 1.7), frame, 0, h + 0.2, 0); put(c, box(w + 0.7, 0.5, 1.6), frame, 0, 0.25, 0); for (const e of [-1, 1]) put(c, box(0.45, h, 1.5), frame, e * (w / 2 + 0.1), h / 2, 0); g.add(c); };
      for (const s of [-1, 1]) { put(g, box(1, HT, LEN), wall, s * HW, HT / 2, zc); put(g, box(1.2, 1.4, LEN), frame, s * HW, HT - 0.7, zc);
        for (let i = 0; i < 6; i++) for (const [y0, h] of [[0.34, 8.8], [10.2, 8.8], [20.2, 7.6]]) bookcase(s * (HW - 1), y0, Z0 - 8 - i * 12, 8.6, h, s * Math.PI / 2);
        for (const y of [10, 20]) { put(g, box(2.6, 0.4, LEN), wd, s * (HW - 1.6), y, zc); put(g, box(0.12, 0.12, LEN), gold, s * (HW - 2.9), y + 1.3, zc); for (let i = 0; i < 30; i++) put(g, box(0.1, 1.2, 0.1), gold, s * (HW - 2.9), y + 0.7, Z0 - 1 - i * (LEN / 30)); }
        for (let i = 0; i < 7; i++) { const z = Z0 - 2 - i * 12; put(g, cyl(0.85, 0.95, HT, 14), mar, s * (HW - 3.2), HT / 2, z); put(g, cyl(1.15, 1.15, 0.7, 14), gold, s * (HW - 3.2), 0.6, z); put(g, cyl(1.15, 0.9, 0.9, 14), gold, s * (HW - 3.2), HT - 0.6, z); chochin(g, s * (HW - 4.6), 7.4, z, 0.9); }
        put(g, box(HW - 4.4, HT, 1.6), wall, s * (HW / 2 + 2.2), HT / 2, Z0); bookcase(s * 9.2, 0.34, Z0 - 1.2, 6.4, 9, 0); }   // 入口の壁
      put(g, box(9, HT - 13, 1.6), wall, 0, 13 + (HT - 13) / 2, Z0); put(g, new THREE.TorusGeometry(4.6, 0.4, 8, 24, Math.PI), gold, 0, 12.6, Z0 + 2); for (const s of [-1, 1]) put(g, box(0.7, 12.6, 0.7), gold, s * 4.6, 6.3, Z0 + 2);
      // 外観は明治の洋館: 赤れんがの壁、白い石の帯と柱、アーチ窓、玄関の柱廊、緑青の丸屋根（外から本棚が見えないように包む）
      { const F = new THREE.Group(), FW = 46, fz = Z0 + 1.3, wh = M(0xf2ead8), win = Gl(0xffd890, { fog: false }), slate = M(0x39404e), cu = M(0x5a9a88, { roughness: 0.5, metalness: 0.3 });
        const brick = (rx, ry) => { const t = canvasTex(256, 256, (x) => { x.fillStyle = '#d9cdb8'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) { const v = 0.84 + ((r * 7 + c * 13 + 26) % 5) * 0.04; x.fillStyle = `rgb(${150 * v | 0},${62 * v | 0},${46 * v | 0})`; x.fillRect(c * 64 + (r % 2 ? 32 : 0) + 2, r * 32 + 2, 60, 28); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); };
        const bFront = brick(5, 9), bSide = brick(20, 9);
        for (const s of [-1, 1]) { put(F, box((FW - 9) / 2, HT, 1), bFront, s * (4.5 + (FW - 9) / 4), HT / 2, fz); put(F, box(0.8, HT, LEN), bSide, s * (HW + 0.9), HT / 2, zc); put(F, box((FW - 9) / 2, 1.8, 1.5), wh, s * (4.5 + (FW - 9) / 4), 0.9, fz + 0.1);
          for (const px of [5.4, FW / 2 - 0.7]) put(F, box(1.5, HT, 1.5), wh, s * px, HT / 2, fz + 0.1);
          for (const wx of [9.6, 13.8, 18]) for (const wy of [3.8, 18.4]) { const fx = s * wx, zz = fz + 0.56; put(F, new THREE.PlaneGeometry(2.4, 6), win, fx, wy + 3, zz); put(F, new THREE.CircleGeometry(1.2, 16, 0, Math.PI), win, fx, wy + 6, zz); put(F, new THREE.TorusGeometry(1.3, 0.16, 6, 16, Math.PI), wh, fx, wy + 6, zz); for (const dx of [-1.3, 0, 1.3]) put(F, box(dx ? 0.2 : 0.1, 6, 0.16), wh, fx + dx, wy + 3, zz); for (const dy of [0, 3, 6]) put(F, box(2.8, dy ? 0.1 : 0.36, dy ? 0.16 : 0.6), wh, fx, wy + dy, zz); }
          put(F, cyl(0.6, 0.7, 17.6, 14), wh, s * 6.2, 8.8, fz + 3.6); put(F, box(1.8, 0.7, 1.8), wh, s * 6.2, 0.35, fz + 3.6); }
        put(F, box(9, HT - 13, 1), brick(1.4, 5), 0, 13 + (HT - 13) / 2, fz);
        put(F, box(FW, 0.6, 1.5), wh, 0, 16, fz + 0.1); put(F, box(FW + 1.6, 1.3, 2.4), wh, 0, HT + 0.2, fz); put(F, box(FW, 2.6, 3), slate, 0, HT + 2, Z0 - 0.4);
        put(F, box(14.6, 1.2, 4.6), wh, 0, 18.2, fz + 2.4); const tri = new THREE.Shape(); tri.moveTo(-7.6, 0); tri.lineTo(7.6, 0); tri.lineTo(0, 3.6); put(F, new THREE.ExtrudeGeometry(tri, { depth: 4.4, bevelEnabled: false }), wh, 0, 18.8, fz + 0.3);
        put(F, box(9, 8, 2.6), brick(1.4, 2.4), 0, HT + 4.6, Z0 + 0.4); put(F, new THREE.CircleGeometry(2.1, 24), win, 0, HT + 5, Z0 + 1.75); put(F, new THREE.TorusGeometry(2.2, 0.22, 6, 24), wh, 0, HT + 5, Z0 + 1.75); put(F, box(10, 0.8, 3.2), wh, 0, HT + 8.8, Z0 + 0.4);
        const dome = put(F, new THREE.SphereGeometry(4.6, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cu, 0, HT + 9.2, Z0 + 0.4); dome.scale.z = 0.36; put(F, cyl(0.06, 0.26, 4, 6), gold, 0, HT + 15.4, Z0 + 0.4);
        bake(F); g.add(F); glow(g, 0, HT + 5, Z0 + 3, 12, 0xffd890, 0.4); }
      for (const s of [-1, 1]) { put(g, box(HW - 4.5, HT, 1), wall, s * (4.5 + (HW - 4.5) / 2), HT / 2, Z1); bookcase(s * 9.2, 0.34, Z1 + 1.2, 6.4, 9, 0); put(g, box(0.7, 12.6, 0.7), gold, s * 4.6, 6.3, Z1 + 0.9); chochin(g, s * 3.4, 9.4, Z1 + 1.6, 0.8); }
      put(g, box(9, HT - 13, 1), wall, 0, 13 + (HT - 13) / 2, Z1); put(g, new THREE.TorusGeometry(4.6, 0.4, 8, 24, Math.PI), gold, 0, 12.6, Z1 + 0.9); glow(g, 0, 6, Z1 - 3, 18, 0xffd890, 0.5);
      put(g, new THREE.CircleGeometry(6.4, 40), Gl(0xffe2a0, { fog: false }), 0, 20, Z1 + 0.6); for (let i = 0; i < 8; i++) put(g, box(0.22, 12.8, 0.2), gold, 0, 20, Z1 + 0.7, [0, 0, i * Math.PI / 8]); put(g, new THREE.TorusGeometry(6.4, 0.4, 8, 40), gold, 0, 20, Z1 + 0.7); glow(g, 0, 20, Z1 + 2, 44, 0xffd890, 0.6);
      put(g, new THREE.PlaneGeometry(HW * 2, LEN), TM('carpet', 5, 14), 0, 0.34, zc, [-Math.PI / 2, 0, 0]);
      put(g, new THREE.CylinderGeometry(HW, HW, LEN, 28, 1, true, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x1c1430, side: THREE.BackSide }), 0, HT, zc, [Math.PI / 2, Math.PI / 2, 0]);
      for (let i = 0; i < 7; i++) { put(g, new THREE.TorusGeometry(HW - 0.2, 0.3, 6, 28, Math.PI), gold, 0, HT, Z0 - 2 - i * 12); const cz = Z0 - 8 - i * 12; put(g, cyl(0.05, 0.05, 6, 5), gold, 0, HT + 9, cz); put(g, new THREE.TorusGeometry(1.8, 0.12, 6, 20), gold, 0, HT + 5.6, cz, [Math.PI / 2, 0, 0]); for (let k = 0; k < 6; k++) put(g, ball(0.26, 8), Gl(0xffe2a0), Math.cos(k * 1.047) * 1.8, HT + 5.9, cz + Math.sin(k * 1.047) * 1.8); glow(g, 0, HT + 5.6, cz, 16, 0xffc070, 0.55); }
      // 中央の台と、ひとりでにめくれる本
      const B = new THREE.Group(); B.position.set(3.4, 0, -6); g.add(B); shade(g, 3.4, -6, 5);
      put(B, cyl(3, 3.4, 0.7, 8), mar, 0, 0.7, 0); put(B, cyl(2.3, 2.6, 0.6, 8), mar, 0, 1.3, 0); put(B, cyl(1, 1.5, 2.6, 8), TM('plaster', 2, 1, 0xe0d4b8), 0, 2.9, 0); put(B, cyl(2, 1.1, 0.5, 8), gold, 0, 4.4, 0);
      const bk = new THREE.Group(); bk.position.set(0, 5.5, 0); bk.rotation.set(0.62, -0.25, 0); B.add(bk); anim(bk, { bob: 0.5 });
      const cover = TM('wood', 1, 1, 0x8a1c2a, { roughness: 0.5 }), paper = M(0xfbf3dc, { roughness: 1 }), PW = 2.6, PH = 3.6;
      for (const s of [-1, 1]) { put(bk, box(PW + 0.2, 0.14, PH + 0.3), cover, s * (PW / 2 + 0.05), -0.2, 0, [0, 0, s * 0.1]); put(bk, box(PW, 0.26, PH), paper, s * (PW / 2), -0.02, 0, [0, 0, s * 0.1]); }
      put(bk, box(0.3, 0.3, PH + 0.3), gold, 0, -0.26, 0);
      const pageGeo = (() => { const pg = new THREE.PlaneGeometry(PW, PH, 6, 1); pg.rotateX(-Math.PI / 2); pg.translate(PW / 2, 0, 0); const p = pg.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / PW; p.setY(i, Math.sin(u * Math.PI) * 0.22); } pg.computeVertexNormals(); return pg; })();
      const pics = ['book_vol1.jpg', 'story1.png', 'story0.png', 'story2.png', 'site/kenta-op.jpg', 'story1.png'].map((p) => new THREE.MeshBasicMaterial({ map: pix(IMG(p), 1), side: THREE.DoubleSide }));
      for (const [i, m] of pics.entries()) { const pv = new THREE.Group(); pv.position.y = 0.16; put(pv, pageGeo, m); bk.add(pv); anim(pv, { flip: 0.3, off: i / pics.length }); }
      put(B, new THREE.ConeGeometry(4.4, 26, 20, 1, true), Gl(0xfff0c0, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), 0, 18, 0); glow(B, 0, 6.6, 0, 16, 0xffe2a0, 0.75);
      for (let i = 0; i < 16; i++) anim(glow(B, (rnd() - 0.5) * 6, 5 + rnd() * 10, (rnd() - 0.5) * 6, 0.9, 0xfff0a0, 0.9), { rise: 0.6 + rnd() * 0.7 });
      for (let i = 0; i < 9; i++) { const fb = put(g, box(1.5, 0.34, 2), TM('wood', 1, 1, [0x8a1c2a, 0x1c3a6a, 0x1c5a3a][i % 3]), (i % 2 ? 1 : -1) * (4 + rnd() * 5), 8 + rnd() * 12, 14 - i * 6, [rnd(), rnd() * 3, rnd() * 0.6]); anim(fb, { bob: 1.6, spinY: 0.3 }); }
    },
    hanabi(g) { // 大曲の花火: 川面に映る大輪と、屋台のあかり
      const cols = [0xff5a7a, 0xffd24a, 0x6ae0ff, 0xb48cff, 0x7aff9a, 0xff9a4a, 0xffffff];
      for (let k = 0; k < 10; k++) { const n = 220, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - u * u), q = i < 150 ? 0.9 + rnd() * 0.1 : 0.45 + rnd() * 0.1; p.set([Math.cos(a) * r * q, u * q, Math.sin(a) * r * q], i * 3); }
        const m = new THREE.PointsMaterial({ map: glowTex, color: cols[k % cols.length], size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
        const f = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(p, 3)), m); f.position.set((rnd() - 0.5) * 32, 17 + rnd() * 18, -26 - rnd() * 30); g.add(f); anim(f, { fire: 7 + rnd() * 5, per: 2.6 + rnd() * 1.6 }); }
      const tent = canvasTex(128, 64, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f4f0e6' : '#d8364a'; x.fillRect(i * 16, 0, 16, 64); } }); const tentM = new THREE.MeshStandardMaterial({ map: tent, side: THREE.DoubleSide });
      for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = s * (6.4 + (i % 3) * 3.6), z = 12 - i * 3.8; put(g, box(3, 1.2, 2.2), TM('wood', 1, 0.5, 0xb89a7a), x, 0.9, z); for (const a of [-1.4, 1.4]) put(g, cyl(0.06, 0.06, 3.4, 5), M(0x3a3a40), x + a, 1.9, z + 1); put(g, gable(3.6, 0.9, 3), tentM, x, 3.5, z); put(g, new THREE.PlaneGeometry(2.8, 1.5), shoji, x, 2.4, z - 0.9); chochin(g, x - 1.2, 3.1, z + 1.3, 0.55); chochin(g, x + 1.2, 3.1, z + 1.3, 0.55); shade(g, x, z, 2.6); }
      
    },
    kanto(g) { // 竿燈まつり: 稲穂のように提灯をつらねた竿が、夜の大通りにゆれる
      const lg = (() => { const b = ball(0.36, 8); b.scale(1, 1.3, 1); return b; })();
      [[-7, 4, 1], [6.5, -2, 1.1], [-5, -12, 1.25], [8, -16, 1], [-6, -24, 1.5], [-12, -30, 1.1], [11, -28, 1.2]].forEach(([x, z, s], k) => { const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s);
        put(p, cyl(0.07, 0.11, 15.6, 8), TM('wood', 1, 4, 0xd8c070), 0, 7.8, 0); const rows = [2, 4, 6, 6, 6, 6, 6, 6, 4], L = [];
        rows.forEach((n, r) => { const y = 14.2 - r * 1.12; put(p, cyl(0.035, 0.035, n * 0.86, 5), TM('wood', 1, 1, 0xd8c070), 0, y + 0.56, 0, [0, 0, Math.PI / 2]); for (let i = 0; i < n; i++) L.push([(i - (n - 1) / 2) * 0.86, y]); if (r % 2 === 0) glow(p, 0, y, 0.2, 7, 0xffb45a, 0.45); });
        const im = new THREE.InstancedMesh(lg, chochinMat, L.length); L.forEach(([lx, ly], i) => { tmpM.makeTranslation(lx, ly, 0); im.setMatrixAt(i, tmpM); }); im.frustumCulled = false; p.add(im); put(p, box(0.5, 0.9, 0.04), M(0xffffff), 0, 15.9, 0);
        g.add(p); anim(p, { lean: 0.07 + (k % 3) * 0.03 }); shade(g, x, z, 1.6); });
      const win = canvasTex(128, 256, (x) => { x.fillStyle = '#1c1a2c'; x.fillRect(0, 0, 128, 256); for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) { x.fillStyle = rnd() < 0.55 ? '#ffd890' : rnd() < 0.5 ? '#3a3a58' : '#8ab0e0'; x.fillRect(10 + c * 30, 10 + r * 27, 20, 17); } }); const winM = new THREE.MeshStandardMaterial({ map: win, emissiveMap: win, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.8 });
      for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, hh = 12 + (i % 3) * 6; put(g, box(8, hh, 8), winM, s * 17, hh / 2, 14 - i * 5); }
      for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = 14 - i * 4; chochin(g, s * 11.6, 4.2, z, 0.7); put(g, cyl(0.07, 0.07, 4.4, 5), M(0x3a3a40), s * 11.6, 2.2, z - 0.4); }
      prop(g, 'kantou', 3.6, 0.3, -6, 10);
    },
    kakunodate(g) { // 角館: 武家屋敷の黒塀と薬医門、しだれ桜
      for (const s of [-1, 1]) { put(g, box(0.5, 3.2, 64), TM('wood', 16, 1, 0x3a3238), s * 6.6, 1.9, -14); put(g, box(1.1, 0.7, 64), TM('stone', 16, 0.3), s * 6.6, 0.35, -14); put(g, gable(1.9, 0.6, 64), TM('kawara', 1, 1, 0x9a9aa8, { side: THREE.DoubleSide }), s * 6.6, 3.5, -14); }
      for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; sakura(g, s * (10 + rnd() * 4), 14 - i * 4.4, 1.6 + rnd() * 0.8); }
      const gate = new THREE.Group(); gate.position.set(-6.6, 0, -8); for (const dz of [-2, 2]) put(gate, box(0.5, 5, 0.5), TM('wood', 1, 2, 0x4a3a34), 0, 2.5, dz); put(gate, box(0.5, 0.5, 5), TM('wood', 2, 1, 0x4a3a34), 0, 4.6, 0); put(gate, gable(3.4, 1.2, 6.4), TM('kawara', 1, 1, 0x9a9aa8, { side: THREE.DoubleSide }), 0, 5, 0); g.add(gate);
      house(g, -18, -12, { w: 12, h: 4.4, d: 9, rh: 4.4, ry: Math.PI / 2, roofT: 'thatch', roofC: 0xb8a890, wallT: 'plaster' }); house(g, 18, -30, { w: 11, h: 4.2, d: 8, rh: 4, ry: -Math.PI / 2, roofT: 'thatch', roofC: 0xb8a890, wallT: 'plaster' });
      prop(g, 'bukeyashiki', 24, 0.3, -50, 7); shade(g, 24, -50, 8);
      // 道の上に建つ武家屋敷。近づくと障子戸が左右に開き、土間をくぐって裏の戸から次の土地へ抜ける
      { const k = g.scale.x, sH = g.userData.s + 30 * k, W = 22, D = 13, HT = 11.4, DW = 10.4, DH = 9.8, wp = new THREE.Vector3(), H = new THREE.Group();
        const hh = onPath(sH, 0, wp); wp.y = 0; g.updateMatrixWorld(true); H.position.copy(g.worldToLocal(wp)); H.position.y = 0; H.rotation.y = -hh - g.rotation.y; g.add(H);
        const dark = TM('wood', 1, 2, 0x2e2622), board = TM('wood', 3, 1, 0x3a302c), wall = TM('plaster', 2, 2, 0xf0e8d8), floor = TM('wood', 4, 4, 0x8a6a48), sw = (W - DW) / 2, S = new THREE.Group();
        put(S, new THREE.PlaneGeometry(W, D), floor, 0, 0.38, 0, [-Math.PI / 2, 0, 0]); put(S, new THREE.PlaneGeometry(DW - 1.6, D), TM('carpet', 1, 3, 0xb89a8a), 0, 0.4, 0, [-Math.PI / 2, 0, 0]);
        for (const e of [-1, 1]) { put(S, box(0.5, HT, D), wall, e * W / 2, HT / 2, 0); put(S, box(0.7, 3.4, D + 0.2), board, e * W / 2, 1.7, 0);
          for (const z of [-1, 1]) { const zz = z * D / 2; put(S, box(sw, HT, 0.5), wall, e * (DW / 2 + sw / 2), HT / 2, zz); put(S, box(sw + 0.2, 3.4, 0.7), board, e * (DW / 2 + sw / 2), 1.7, zz); put(S, box(0.7, HT, 0.8), dark, e * (DW / 2 + 0.2), HT / 2, zz); put(S, box(0.7, HT, 0.8), dark, e * (W / 2 - 0.1), HT / 2, zz); put(S, box(sw - 1.4, 3, 0.2), shoji, e * (DW / 2 + sw / 2), 6.4, zz + z * 0.2); } }
        for (const z of [-1, 1]) { put(S, box(W + 0.6, 0.9, 0.9), dark, 0, DH + 0.45, z * D / 2); put(S, box(W, HT - DH - 0.9, 0.5), wall, 0, DH + 0.9 + (HT - DH - 0.9) / 2, z * D / 2); }
        for (let i = -2; i <= 2; i++) put(S, box(W, 0.7, 0.7), dark, 0, HT - 0.6, i * 3.2); put(S, box(0.8, 0.8, D), dark, 0, HT - 1.2, 0);
        put(S, gable(D + 5, 6.4, W + 4), TM('thatch', 4, 2, 0xb8a890, { side: THREE.DoubleSide }), 0, HT, 0, [0, Math.PI / 2, 0]); put(S, box(W + 4.4, 0.5, 1.2), dark, 0, HT + 6.3, 0);
        bake(S); H.add(S);
        for (const e of [-1, 1]) { chochin(H, e * (DW / 2 + 1.4), 7.6, D / 2 + 1, 0.8); chochin(H, e * 5.6, 8.6, 0, 0.9); chochin(H, e * (DW / 2 + 1.4), 7.6, -D / 2 - 1, 0.8); }
        glow(H, 0, 6, 0, 16, 0xffc070, 0.5);
        for (const z of [1, -1]) for (const e of [-1, 1]) { const dr = new THREE.Group(); dr.position.set(e * DW / 4, 0.4, z * (D / 2 + 0.05)); put(dr, box(DW / 2, DH, 0.16), shoji, 0, DH / 2, 0); for (const fx of [-1, 1]) put(dr, box(0.3, DH, 0.3), dark, fx * (DW / 4 - 0.15), DH / 2, 0); for (const fy of [0.2, 3.2, DH - 0.2]) put(dr, box(DW / 2, 0.3, 0.3), dark, 0, fy, 0); put(dr, box(DW / 2 - 0.3, 2.9, 0.22), board, 0, 1.7, 0);
          H.add(dr); doors.push({ o: dr, x: dr.position.x, slide: e * (DW / 2 - 0.2), s: sH - z * (D / 2) * k }); } }
    },
    tazawako(g) { // 田沢湖: 瑠璃色の湖に金色のたつこ像、御座石の朱い鳥居
      const sand = put(g, cyl(9, 12, 0.8, 20), TM('gravel', 4, 4, 0xf0d8a8), 0, -0.1, -4); sand.scale.z = 3;
      for (let i = 0; i < 5; i++) rock(g, 5 + (rnd() - 0.5) * 3, -16 + (rnd() - 0.5) * 3, 1.6 + rnd(), 1.6 + rnd() * 1.4, 0x8a8690);
      put(g, cyl(1.5, 1.9, 2.6, 10), TM('rock', 2, 1, 0x9a9aa2), 5, 1.9, -16);
      prop(g, 'tatsukozou', 5, 3.1, -16, 10); glow(g, 5, 8.6, -16.4, 20, 0xffd24a, 0.5); for (let i = 0; i < 8; i++) anim(glow(g, 5 + (rnd() - 0.5) * 5, 4 + rnd() * 8, -16, 1.2, 0xfff0a0, 0.9), { bob: 1.5 });
      torii(g, -9, -24, 8, 7); rock(g, -9, -27, 4, 3, 0x8a8690);
      for (let i = 0; i < 11; i++) { const a = -1.3 + i * 0.26, m = put(g, rockGeo[2], TM('rock', 4, 4, i % 2 ? 0x4a8aa0 : 0x5a9a88), Math.sin(a) * 120, 4, -74 - Math.cos(a) * 54, [0, i, 0]); m.scale.set(26 + rnd() * 14, 20 + rnd() * 16, 22); }
      for (let i = 0; i < 30; i++) anim(put(g, new THREE.PlaneGeometry(2 + rnd() * 3, 0.2), Gl(0xdff4ff, { transparent: true, opacity: 0.55, depthWrite: false }), (rnd() - 0.5) * 60, 0.12, 4 - rnd() * 60, [-Math.PI / 2, 0, 0]), { drift: 0.6 + rnd() });
      for (let i = 0; i < 10; i++) sugi(g, (i % 2 ? 1 : -1) * (30 + rnd() * 14), -30 - i * 5, 1.5 + rnd(), 0x4a9a6a);
    },
    nanohana(g) { // 八郎潟: 菜の花と桜の道がどこまでもまっすぐ続く
      for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1; sakura(g, s * 7.4, 20 - i * 4.4, 1.2 + rnd() * 0.3); }
      for (const s of [-1, 1]) { put(g, box(26, 1.3, 96), TM('nanohana', 8, 30, 0xffffff), s * 21, 0.3, -18); put(g, box(1.2, 0.5, 96), TM('grass', 1, 30, 0xb8e098), s * 4.6, 0.3, -18); }
      prop(g, 'junsai', -5, 0.6, -12, 4);
      for (let i = 0; i < 3; i++) { const w = new THREE.Group(); w.position.set(16 + i * 9, 0, -34 - i * 14); put(w, cyl(0.28, 0.55, 17, 12), M(0xf4f4f4, { roughness: 0.4 }), 0, 8.5, 0); put(w, box(0.9, 0.9, 2.2), M(0xf4f4f4), 0, 17, 0); const b = new THREE.Group(); b.position.set(0, 17, 1.2); put(b, ball(0.5, 10), M(0xf4f4f4), 0, 0, 0); for (let k = 0; k < 3; k++) { const bl = put(b, cone(0.42, 8, 6), M(0xf8f8f8, { roughness: 0.4 }), Math.sin(k * 2.094) * 4, Math.cos(k * 2.094) * 4, 0, [0, 0, -k * 2.094]); bl.scale.z = 0.25; } w.add(b); anim(b, { spinZ: 0.9 }); g.add(w); }
    },
    odate(g) { // 大館: 秋田犬のふるさと。ハチ公の像、曲げわっぱ、秋田犬会館
      put(g, box(4.4, 1, 4.4), TM('stone', 2, 0.5), -5.4, 0.5, -14); put(g, box(3.4, 2.6, 3.4), TM('stone', 1, 1, 0xd0d0d0), -5.4, 2.3, -14); prop(g, 'akitainu', -5.4, 3.6, -14, 7.4); shade(g, -5.4, -14, 4);
      const ring = canvasTex(256, 64, (x) => { const gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#f0d0a0'); gr.addColorStop(1, '#d8a868'); x.fillStyle = gr; x.fillRect(0, 0, 256, 64); x.strokeStyle = 'rgba(150,100,50,.35)'; for (let i = 0; i < 40; i++) { x.beginPath(); x.moveTo(0, rnd() * 64); x.bezierCurveTo(80, rnd() * 64, 170, rnd() * 64, 256, rnd() * 64); x.stroke(); } x.fillStyle = '#5a3a2a'; for (let i = 0; i < 5; i++) x.fillRect(120, 8 + i * 11, 14, 5); });
      const wm = new THREE.MeshStandardMaterial({ map: ring, roughness: 0.5 }); for (let i = 0; i < 3; i++) { put(g, cyl(2.5 - i * 0.5, 2.5 - i * 0.5, 1.5, 32), wm, 7, 1.05 + i * 1.5, -18); put(g, cyl(2.56 - i * 0.5, 2.56 - i * 0.5, 0.14, 32), M(0xf0d0a0), 7, 1.84 + i * 1.5, -18); } shade(g, 7, -18, 3.6);
      house(g, 9, -36, { w: 13, h: 6, d: 8, rh: 3, wallT: 'plaster', ry: -0.3 }); prop(g, 'akitainukaikan', -8, 0.3, -32, 9);
      for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; sugi(g, s * (13 + rnd() * 14), 16 - i * 2.6, 1.5 + rnd(), 0x5aa070); }
    },
    irori(g) { // 鹿角: 囲炉裏を囲むきりたんぽと、自在鉤にかかった比内地鶏の鍋
      const h = new THREE.Group(); h.position.set(0, 0.3, -12); h.scale.setScalar(0.62); const wd = TM('wood', 3, 0.4, 0x7a5a48);
      for (let i = 0; i < 4; i++) put(h, box(i % 2 ? 1.1 : 12.2, 1, i % 2 ? 12.2 : 1.1), wd, i % 2 ? (i - 2) * 5.55 : 0, 0.5, i % 2 ? 0 : (i - 1) * 5.55);
      put(h, box(10, 0.5, 10), M(0x8a8680, { roughness: 1 }), 0, 0.4, 0); for (let i = 0; i < 9; i++) { const cx = (rnd() - 0.5) * 3, cz = (rnd() - 0.5) * 3; put(h, cyl(0.3, 0.34, 2.6, 6), M(0x2a2222), cx, 0.9, cz, [Math.PI / 2, rnd() * 3, 0]); anim(glow(h, cx, 1, cz, 3, 0xff5a1c, 0.9), { pulse: 2 }); }
      for (let i = 0; i < 4; i++) anim(puff(h, (rnd() - 0.5) * 2, 1.8 + i * 0.5, (rnd() - 0.5) * 2, 3 - i * 0.4, i < 2 ? 0xffd070 : 0xff7a2a, 0.8, true), { flame: 5 + rnd() * 3 }); glow(h, 0, 1.6, 0, 20, 0xff6a2a, 0.7);
      const kt = canvasTex(64, 128, (x) => { x.fillStyle = '#f4e6c0'; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(${150 + rnd() * 60},${80 + rnd() * 50},30,${0.25 + rnd() * 0.4})`; x.beginPath(); x.ellipse(rnd() * 64, 20 + rnd() * 70, 3 + rnd() * 7, 2 + rnd() * 5, 0, 0, 7); x.fill(); } }); const ktM = new THREE.MeshStandardMaterial({ map: kt, roughness: 0.9 });
      for (let i = 0; i < 12; i++) { const a = i * 0.5236, k = new THREE.Group(); k.position.set(Math.cos(a) * 4.1, 0.7, Math.sin(a) * 4.1); k.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); put(k, cyl(0.06, 0.07, 6.4, 6), TM('wood', 1, 2, 0xe8d0a0), 0, 3.2, 0); put(k, cyl(0.5, 0.5, 3.6, 14), ktM, 0, 4, 0); put(k, ball(0.5, 10), M(0xf4e6c0), 0, 5.8, 0).scale.y = 0.4; h.add(k); }
      put(h, new THREE.SphereGeometry(2.3, 20, 12, 0, Math.PI * 2, Math.PI * 0.32, Math.PI * 0.68), M(0x18181c, { roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide }), 0, 5.6, 0); put(h, cyl(2.1, 2.1, 0.1, 20), M(0xd8b070), 0, 6.3, 0); put(h, new THREE.TorusGeometry(1.9, 0.07, 5, 16, Math.PI), M(0x18181c), 0, 6.4, 0);
      put(h, cyl(0.07, 0.07, 12, 5), M(0x18181c), 0, 14.2, 0); put(h, cyl(0.2, 0.2, 5, 6), TM('wood', 1, 2, 0x5a4a3a), 0, 11.5, 0);
      for (let i = 0; i < 9; i++) anim(puff(h, (rnd() - 0.5) * 3, 7 + rnd() * 10, (rnd() - 0.5) * 3, 3 + rnd() * 3, 0xffffff, 0.22), { rise: 1 + rnd() });
      h.position.x = -7.5; g.add(h); house(g, -19, -18, { w: 14, h: 5, d: 9, rh: 5, ry: 0.6, roofT: 'thatch', roofC: 0xc8b090 }); house(g, 20, -30, { w: 12, h: 4.6, d: 8, rh: 4.6, ry: -0.6, roofT: 'thatch', roofC: 0xc8b090 });
      prop(g, 'kiritanpo', 8, 0.3, -14, 4.4); prop(g, 'hinaididori', 11, 0.3, -9, 4.4);
      for (let i = 0; i < 12; i++) sugi(g, (i % 2 ? 1 : -1) * (26 + rnd() * 10), 10 - i * 5, 1.6 + rnd(), 0x8a7a4a);
    },
    taiheizan(g) { // 太平山: 封印が解け、岩山に念がうずまく
      const mt = put(g, rockGeo[2], TM('rock', 8, 8, 0x4a3a68), -105, 10, -70, [0, 1, 0]); mt.scale.set(60, 74, 45); const pk = put(g, rockGeo[1], TM('rock', 4, 4, 0x6a5a98), -101, 62, -68); pk.scale.set(20, 24, 18);
      for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, x = s * (8 + rnd() * 16), z = 14 - i * 3.6, hh = 8 + rnd() * 9; put(g, cyl(0.16, 0.5, hh, 6), TM('bark', 1, 3, 0x5a4a5a), x, hh / 2, z, [0, 0, (rnd() - 0.5) * 0.16]); for (let k = 0; k < 4; k++) put(g, cyl(0.04, 0.15, 3.6, 5), TM('bark', 1, 1, 0x5a4a5a), x + (k % 2 ? 1 : -1) * 1.1, hh * (0.5 + k * 0.12), z, [rnd() - 0.5, 0, (k % 2 ? -1 : 1) * (0.8 + rnd() * 0.4)]); }
      for (let i = 0; i < 12; i++) rock(g, (i % 2 ? 1 : -1) * (6 + rnd() * 12), 8 - i * 4, 1.5 + rnd() * 2, 2 + rnd() * 3, 0x6a5a88);
      for (let i = 0; i < 3; i++) { const r = put(g, new THREE.TorusGeometry(9 + i * 5, 0.26, 6, 48), Gl(0x9a4cff, { transparent: true, opacity: 0.5 - i * 0.12 }), -7, 12 + i * 5, -8, [Math.PI / 2 - 0.2, 0, 0]); anim(r, { spinZ: 0.5 - i * 0.2 }); }
      glow(g, 0, 14, -24, 44, 0x7a2cff, 0.5); for (let i = 0; i < 18; i++) anim(puff(g, (rnd() - 0.5) * 30, 2 + rnd() * 20, -4 - rnd() * 30, 5 + rnd() * 6, i % 3 ? 0x1a0a2a : 0x6a2cc8, i % 3 ? 0.7 : 0.3, !(i % 3)), { rise: 0.8 + rnd() });
    },
    sando(g) { // 杉並木の参道: 石灯籠のあかりが、夜明けの光へ続く
      for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1; sugi(g, s * (8.6 + (i % 4) * 3.2 + rnd() * 2), 22 - i * 1.7, 2.2 + rnd() * 1.1, 0x3f7058); }
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) toro(g, s * 4.5, 18 - i * 7, 1.15);
      for (let i = 0; i < 8; i++) rock(g, (i % 2 ? 1 : -1) * (6.4 + rnd() * 2), 14 - i * 8 + rnd() * 3, 0.9 + rnd(), 1 + rnd(), 0x7a8a7a, 'rocky_cliff');
      for (let i = 0; i < 7; i++) put(g, new THREE.PlaneGeometry(3 + rnd() * 3, 70), Gl(0xfff0c0, { transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, fog: false }), (rnd() - 0.5) * 16, 20, -30 - i * 6, [0, 0, 0.3 + rnd() * 0.2]);
      glow(g, 0, 12, -90, 80, 0xffe2a0, 0.8);
    },
    miraisugi(g) { // 未来杉: 天をつく千年の大杉。板根が地をつかみ、枝葉は雲の上まで。大しめ縄・石の壇・灯籠・十の魂の提灯
      const R = mkR(99), Tg = new THREE.Group(); Tg.position.set(0, 0, -30); const TH2 = 70, rT = (y) => 3.3 + 4.6 * Math.exp(-y / 5.5) - y * 0.022;
      { const tg = new THREE.CylinderGeometry(1, 1, TH2, 56, 34, true), p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + TH2 / 2, th = Math.atan2(p.getZ(i), p.getX(i));
          const r = rT(y) * (1 + 0.12 * Math.sin(9 * th + y * 0.13) * Math.exp(-y / 22) + 0.05 * Math.sin(5 * th + 1.3 + y * 0.05) + 0.03 * Math.sin(23 * th + y * 0.4)) + 2.6 * Math.exp(-y / 2.4) * Math.pow(Math.max(0, Math.sin(4.5 * th + 0.4)), 2);
          p.setXYZ(i, Math.cos(th) * r, y, Math.sin(th) * r); } tg.computeVertexNormals(); put(Tg, tg, TM('bark', 9, 14, 0xd0b09c)); }
      const barkM = TM('bark', 2, 5, 0xb89888), tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), 10, r, 7);
      for (let i = 0; i < 11; i++) { const a = i * 0.571 + R() * 0.3, w = (R() - 0.5) * 0.5, c = Math.cos, s = Math.sin; put(Tg, tube([[c(a) * 4.6, 3.6, s(a) * 4.6], [c(a + w * 0.4) * 8.4, 1.5, s(a + w * 0.4) * 8.4], [c(a + w) * 12.5, 0.5, s(a + w) * 12.5], [c(a + w * 1.5) * 16 , -0.9, s(a + w * 1.5) * 16]], 1.15 - (i % 3) * 0.2), barkM);
        const mo = put(Tg, blobGeo, TM('grass', 2, 2, 0x8ad08a), c(a + w) * 11, 0.7, s(a + w) * 11); mo.scale.set(2.2, 0.5, 1.5); mo.rotation.y = -a; }
      for (let i = 0; i < 14; i++) { const a = i * 2.4 + 0.5, y = 21 + i * 2.5, L = 15 - i * 0.6, c = Math.cos(a), s = Math.sin(a); put(Tg, tube([[c * 2, y, s * 2], [c * L * 0.45, y + 2.4, s * L * 0.45], [c * L * 0.8, y + 1.6 + R() * 2, s * L * 0.8], [c * L, y - 0.6, s * L]], 0.95 - i * 0.035), barkM); }
      // 枝葉: 先のとがった枝を何百本も、段ごとに張り出す（明るい葉・影の葉・梢の光る葉）
      { const A = [], B = [], C = []; fronds(R, null, { N: 30, y0: 31, y1: 90, seg: 6, thick: 0.34, rf: (t) => 25 * Math.pow(1 - t, 0.7) + 2.6, nf: (t) => Math.max(8, 20 - Math.floor(t * 12)), pick: (t, i, k) => t > 0.74 ? C : (i + k) % 3 ? A : B });
        const cg = new THREE.ConeGeometry(1, 1, 6, 1, true); for (let i = 0; i < 14; i++) { const a = i * 2.4 + 0.5, y = 21 + i * 2.5, L = 15 - i * 0.6; for (let k = 0; k < 7; k++) { const b = a + (k - 3) * 0.5; A.push([cg, mat4(Math.cos(a) * L + Math.cos(b) * 2.2, y - 0.4 - (k % 2) * 0.8, Math.sin(a) * L + Math.sin(b) * 2.2, -b, 0.8, 5.5, 1.9, 0, -Math.PI / 2 - 0.3 - (k % 3) * 0.15)]); } }
        const dbl = { side: THREE.DoubleSide }; put(Tg, merge(A), TM('foliage', 1, 2, 0x9ad89a, dbl)); put(Tg, merge(B), TM('foliage', 1, 2, 0x3f7f54, dbl)); put(Tg, merge(C), TM('foliage', 1, 2, 0xe8f8b0, { ...dbl, emissive: 0x4a4a18 }));
        put(Tg, new THREE.ConeGeometry(9, 62, 12, 1, true), TM('foliage', 6, 4, 0x2a5a3c, dbl), 0, 60, 0); put(Tg, cone(1.2, 9, 8), TM('foliage', 2, 2, 0xe8f8b0), 0, 93, 0); }
      // 大しめ縄（二重）と紙垂・房
      { const sr = rT(10) * 1.1 + 0.8, st = TM('straw', 26, 1); put(Tg, new THREE.TorusGeometry(sr, 0.8, 12, 48), st, 0, 10, 0, [Math.PI / 2, 0, 0]); put(Tg, new THREE.TorusGeometry(sr - 0.1, 0.45, 10, 48), st, 0, 11.1, 0, [Math.PI / 2, 0, 0]);
        for (let i = 0; i < 16; i++) { const a = i * 0.3927, x = Math.cos(a) * (sr + 0.75), z = Math.sin(a) * (sr + 0.75); if (i % 4 === 2) { put(Tg, cone(0.62, 2.4, 9), st, x, 8.4, z, [Math.PI, 0, 0]); put(Tg, cyl(0.2, 0.62, 0.5, 9), st, x, 9.6, z); }
          else for (let k = 0; k < 4; k++) put(Tg, box(0.62, 0.62, 0.05), M(0xffffff, { side: THREE.DoubleSide }), x + Math.cos(a + 1.571) * (k % 2 ? 0.2 : -0.2), 9 - k * 0.56, z + Math.sin(a + 1.571) * (k % 2 ? 0.2 : -0.2), [0, -a + Math.PI / 2, 0]); } }
      // 石の壇と、根もとの祠
      put(Tg, cyl(17, 17.6, 0.5, 44), TM('stone', 14, 14, 0xc8c4b8), 0, 0.3, 0); put(Tg, cyl(13.6, 14, 0.5, 44), TM('stone', 11, 11, 0xd8d4c8), 0, 0.75, 0);
      bake(Tg); g.add(Tg); shade(g, 0, -30, 22);
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, x = Math.cos(a) * 19.5, z = -30 + Math.sin(a) * 19.5; if (Math.abs(x) > 7 || z < -30) toro(g, x, z, 1.7); }
      // 光: 梢からの後光・木もれ日の柱・昇っていく光の粒
      const rays = new THREE.Group(); rays.position.set(0, 52, -36); for (let i = 0; i < 18; i++) put(rays, new THREE.PlaneGeometry(2 + (i % 3) * 1.6, 190), Gl(0xfff3c0, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, fog: false }), 0, 0, -i * 0.02, [0, 0, i * Math.PI / 18]); g.add(rays); anim(rays, { spinZ: 0.05 });
      glow(g, 0, 52, -38, 170, 0xffe9a8, 0.75); glow(g, 0, 16, -30, 60, 0xc8ffd0, 0.3);
      for (let i = 0; i < 44; i++) { const a = R() * 6.283, d = 6 + R() * 22; anim(glow(g, Math.cos(a) * d, 1 + R() * 34, -30 + Math.sin(a) * d, 0.8 + R() * 0.9, i % 3 ? 0xfff0a0 : 0xb8ffc8, 0.9), { rise: 0.5 + R() * 0.8 }); }
      const ring = new THREE.Group(); ring.position.set(0, 17, -30); for (let i = 0; i < 10; i++) { const a = i * 0.6283; const l = prop(ring, 'soul_lantern', Math.cos(a) * 13, Math.sin(i * 1.7) * 2.4, Math.sin(a) * 13, 3.6); glow(ring, l.position.x, l.position.y + 1.8, l.position.z, 9, 0xffb45a, 0.75); } g.add(ring); anim(ring, { spinY: 0.22 });
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1; sugi(g, s * (22 + rnd() * 22), 14 - i * 2.6, 1.8 + rnd() * 1.2, 0x7ac88a); }
    },
  };
  const waters = [];
  const groups = STAGES.map((s, i) => { const g = new THREE.Group(); const h = onPath(i * GAP + (mobile ? 12 : 20), 0, g.position); g.rotation.y = -h; g.userData.s = i * GAP + (mobile ? 12 : 20); if (mobile) g.scale.setScalar(0.78); g.userData.i = i;
    if (s.patch) { const [name, c, rep] = s.patch, water = name === 'sea'; const tx = T(name, rep, rep);
      const m = new THREE.MeshStandardMaterial({ map: tx, color: c, alphaMap: fadeTex, transparent: true, depthWrite: false, roughness: water ? 0.18 : 1, metalness: water ? 0.35 : 0 });
      const p = put(g, new THREE.CircleGeometry(125, 40), m, 0, 0.06, -12, [-Math.PI / 2, 0, 0]); p.renderOrder = 1; if (water) waters.push(tx); }
    build[s.kind](g);
    plant(g, g.userData.sugi, sugiTrunk, TM('bark', 2, 3), sugiLeaf, TM('foliage', 3, 1, 0xffffff, { side: THREE.DoubleSide }));
    plant(g, g.userData.sakura, sakuraTrunk, TM('bark', 1, 2, 0x8a7a78), sakuraLeaf, TM('sakura', 2, 2, 0xffffff, { side: THREE.DoubleSide }));
    scene.add(g); return g; });
  live.forEach((l) => { let p = l.o; while (p && p.userData.i === undefined) p = p.parent; l.g = p; });

  // ---- 守り神: 骨を少しだけ動かす（手を振る・うなずく・跳ねる）----
  const charas = {}; let loaded = 0;
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const qT = new THREE.Quaternion(), qR = new THREE.Quaternion(), eul = new THREE.Euler();
  CAST.forEach((n) => loader.load(new URL(`./${n}.glb`, import.meta.url).href, (gltf) => {
    const root = new THREE.Group(), model = gltf.scene; root.add(model); root.visible = false;
    const bones = {};
    model.traverse((o) => {
      if (o.isMesh) { const map = o.material.map; if (map) map.anisotropy = 4; o.material = SHOWN.has(n) ? new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0x9a9a9a, roughness: 0.82 }) : new THREE.MeshBasicMaterial({ map, color: 0x080a18 }); o.frustumCulled = false; }
      if (o.isBone) bones[o.name] = { b: o, rest: o.quaternion.clone() };
    });
    model.updateMatrixWorld(true);
    const inv = model.getWorldQuaternion(new THREE.Quaternion()).invert();
    Object.values(bones).forEach((e) => { e.pm = e.b.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv); e.pmi = e.pm.clone().invert(); });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; sh.renderOrder = 2; model.add(sh);
    const cc = { root, model, bones };
    if (!SHOWN.has(n)) { cc.q = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true, depthWrite: false, fog: false })); root.add(cc.q); }   // まだ出ていない守り神は影絵に「？」
    if (n === 'nagisa') { // ばち（前腕の先に持たせる）と、叩く太鼓
      cc.sticks = ['armR', 'armL'].map((a) => { const up = bones[a + '_upper'], fo = bones[a + '_fore']; if (!up || !fo) return null; const A = fo.b.worldToLocal(up.b.getWorldPosition(new THREE.Vector3())), d = A.length(), dir = A.clone().multiplyScalar(-1 / d);
        const st = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.09, d * 0.11, d * 1.5, 8), new THREE.MeshBasicMaterial({ color: 0xe8c890 })); st.position.copy(dir).multiplyScalar(d * 1.55); st.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); st.frustumCulled = false; fo.b.add(st); return st; }).filter(Boolean);
      const dr = new THREE.Group(); put(dr, cyl(0.2, 0.2, 0.26, 28, true), TM('wood', 6, 1, 0xb84a32, { roughness: 0.4, side: THREE.DoubleSide }), 0, 0, 0, [Math.PI / 2, 0, 0]);
      for (const s of [-1, 1]) { put(dr, new THREE.CircleGeometry(0.195, 28), M(0xf2e2c0, { roughness: 0.7, side: THREE.DoubleSide }), 0, 0, s * 0.13); put(dr, new THREE.TorusGeometry(0.2, 0.012, 6, 28), M(0x2a1c14), 0, 0, s * 0.12); for (let i = 0; i < 18; i++) put(dr, ball(0.009, 6), M(0x1c1410), Math.cos(i * 0.349) * 0.205, Math.sin(i * 0.349) * 0.205, s * 0.1); }
      for (const s of [-1, 1]) { put(dr, box(0.03, 0.03, 0.5), TM('wood', 1, 2, 0x6a4a38), s * 0.19, -0.1, -0.36, [0.5, 0, 0]); put(dr, box(0.03, 0.03, 0.34), TM('wood', 1, 2, 0x6a4a38), s * 0.19, 0.12, -0.28, [-0.6, 0, 0]); }
      dr.position.set(0, 0.34, 0.3); dr.rotation.x = -0.9; dr.scale.setScalar(0.72); model.add(dr); cc.drum = dr; }
    scene.add(root); charas[n] = cc;
    loaded++; onProgress && onProgress(loaded / CAST.length);
  }, undefined, () => { loaded++; onProgress && onProgress(loaded / CAST.length); }));
  function turn(c, name, rx, ry, rz) { const e = c.bones[name]; if (!e) return; qR.setFromEuler(eul.set(rx, ry, rz)); qT.copy(e.pmi).multiply(qR).multiply(e.pm).multiply(e.rest); e.b.quaternion.copy(qT); }
  const STIFF = { komachi: 0.45, suginoou: 0.5 };
  // 動きの型。型ごとに骨の向き（[x,y,z] の回転）と、体の上下 y・その場の回転 yaw を返す。場面ごとに 2〜3 個の型を順ぐりに、なめらかにつないで見せる
  const MOVES = {
    wave: (s, k) => ({ armR_upper: [0, 0, (1.7 + Math.sin(s * 5) * 0.16) * k], armR_fore: [0, 0, (0.7 + Math.sin(s * 5 + 0.6) * 0.5) * k], head: [0, 0, Math.sin(s * 2.5) * 0.09], spine: [0, 0, Math.sin(s * 2.5) * 0.05] }),
    nod: (s) => ({ head: [Math.max(0, Math.sin(s * 2.6)) * 0.3, Math.sin(s * 0.8) * 0.2, 0], spine: [Math.max(0, Math.sin(s * 2.6)) * 0.08, 0, 0] }),
    hop: (s, k) => { const h = Math.abs(Math.sin(s * 3.1)); return { y: h * 0.26, armR_upper: [0, 0, (0.1 + h * 1.1) * k], armL_upper: [0, 0, (-0.1 - h * 1.1) * k], armR_fore: [0, 0, 0.3 * k], armL_fore: [0, 0, -0.3 * k], head: [-h * 0.12, 0, 0], legL: [h * 0.4, 0, 0], legR: [h * 0.15, 0, 0] }; },
    cheer: (s, k) => { const h = Math.abs(Math.sin(s * 3.6)); return { y: h * 0.2, armR_upper: [0, 0, (2.05 + Math.sin(s * 7.2) * 0.22) * k], armL_upper: [0, 0, (-2.05 - Math.sin(s * 7.2 + 1) * 0.22) * k], armR_fore: [0, 0, 0.25 * k], armL_fore: [0, 0, -0.25 * k], head: [-0.16, 0, Math.sin(s * 3.6) * 0.08], spine: [-0.06, 0, Math.sin(s * 3.6) * 0.05] }; },
    bow: (s) => { const b = Math.pow(Math.max(0, Math.sin(s * 1.5)), 2); return { spine: [0.7 * b, 0, 0], head: [0.3 * b, 0, 0], armR_upper: [-0.2 * b, 0, -0.1], armL_upper: [-0.2 * b, 0, 0.1] }; },
    sway: (s, k) => { const a = Math.sin(s * 2.6); return { y: Math.abs(a) * 0.07, spine: [0, a * 0.15, a * 0.2], head: [0, 0, -a * 0.15], armR_upper: [a * 0.3, 0, (0.6 + a * 0.5) * k], armL_upper: [-a * 0.3, 0, (-0.6 + a * 0.5) * k], armR_fore: [-0.4, 0, 0], armL_fore: [-0.4, 0, 0], legL: [Math.max(0, a) * 0.3, 0, 0], legR: [Math.max(0, -a) * 0.3, 0, 0] }; },
    stomp: (s, k) => { const a = Math.sin(s * 4.2), sh = Math.sin(s * 13) * 0.07; return { y: Math.pow(Math.abs(a), 3) * 0.06, spine: [0.14, a * 0.25, 0], head: [0.05, -a * 0.12, a * 0.06], armR_upper: [-0.3, 0, (1.5 + sh) * k], armL_upper: [-0.3, 0, (-1.5 + sh) * k], armR_fore: [0, 0, 1.0 * k], armL_fore: [0, 0, -1.0 * k], legL: [Math.max(0, a) * 0.7, 0, 0], legR: [Math.max(0, -a) * 0.7, 0, 0] }; },
    look: (s, k) => { const a = Math.sin(s * 1.2); return { head: [-0.06, a * 0.45, 0], spine: [0, a * 0.22, 0], armR_upper: [0, 0, 1.5 * k], armR_fore: [0, 0, 1.7 * k] }; },
    point: (s, k) => { const p = Math.sin(s * 4) * 0.09; return { armR_upper: [-1.3 + p, 0, 0.6 * k], armR_fore: [-0.12, 0, 0], spine: [0.08, -0.16, 0], head: [Math.max(0, Math.sin(s * 2)) * 0.14, -0.1, 0], armL_upper: [0, 0, -0.5 * k], armL_fore: [0, 0, -1.2 * k] }; },
    fan: (s, k) => ({ armR_upper: [-0.9 + Math.sin(s * 1.9) * 0.12, 0, 0.7 * k], armR_fore: [-1.2 + Math.sin(s * 3.8) * 0.4, 0, 0], head: [0, Math.sin(s * 0.95) * 0.18, Math.sin(s * 1.9) * 0.1], spine: [0, Math.sin(s * 0.95) * 0.1, Math.sin(s * 1.9) * 0.06] }),
    clap: (s, k) => { const c = Math.pow(Math.abs(Math.sin(s * 5)), 0.5), h = Math.abs(Math.sin(s * 2.5)); return { y: h * 0.06, armR_upper: [-0.5, 0, 0.3 * k], armL_upper: [-0.5, 0, -0.3 * k], armR_fore: [-1.3, 0, (0.1 - c * 0.7)], armL_fore: [-1.3, 0, (-0.1 + c * 0.7)], head: [0, 0, Math.sin(s * 2.5) * 0.1] }; },
    roar: (s, k) => { const u = 0.5 + 0.5 * Math.sin(s * 1.3), sh = Math.sin(s * 11) * 0.04 * u; return { spine: [-0.14 * u, 0, sh], head: [-0.24 * u, 0, sh], armR_upper: [-0.2 * u, 0, (0.2 + 1.7 * u) * k], armL_upper: [-0.2 * u, 0, (-0.2 - 1.7 * u) * k], armR_fore: [0, 0, 0.8 * u * k], armL_fore: [0, 0, -0.8 * u * k] }; },
    spin: (s, k) => { const t = (s * 0.42) % 1, q = clamp(t / 0.45), e = q * q * (3 - 2 * q), o = Math.sin(q * Math.PI); return { yaw: e * Math.PI * 2, y: o * 0.22, armR_upper: [0, 0, (0.3 + o * 1.2) * k], armL_upper: [0, 0, (-0.3 - o * 1.2) * k], head: [-0.08, 0, 0] }; },
    drum: (s, k) => { const a = Math.sin(s * 8), R = Math.pow(Math.max(0, a), 0.6), L = Math.pow(Math.max(0, -a), 0.6); return { beat: a, y: Math.abs(Math.cos(s * 8)) * 0.015, armR_upper: [-0.55 - R, 0, -0.3 * k], armR_fore: [-0.75 + R * 0.5, 0, 0], armL_upper: [-0.55 - L, 0, 0.3 * k], armL_fore: [-0.75 + L * 0.5, 0, 0], spine: [0.14, a * 0.1, 0], head: [0.1, -a * 0.06, 0] }; },
  };
  const BONES = ['spine', 'head', 'armR_upper', 'armR_fore', 'armL_upper', 'armL_fore', 'legL', 'legR'], SPAN = 3.4, FADE = 0.6, Z3 = [0, 0, 0];
  function act(c, n, kinds, now, ph) {
    const list = [].concat(kinds), s = now / 1000 + ph, br = Math.sin(s * 1.7) * 0.03, k = STIFF[n] ?? 1;
    const base = { spine: [br, 0, Math.sin(s * 0.9) * 0.03], armL_upper: [0, 0, (-0.05 + br) * k], armR_upper: [0, 0, (0.05 - br) * k] };
    const u = s / SPAN, ia = Math.floor(u) % list.length, ib = (ia + 1) % list.length, f = (u % 1) * SPAN, q = list.length > 1 ? clamp((f - (SPAN - FADE)) / FADE) : 0, w = q * q * (3 - 2 * q);
    const dbg = window.__pose, A = dbg || { ...base, ...MOVES[list[ia]](s, k) }, B = !dbg && w > 0 ? { ...base, ...MOVES[list[ib]](s, k) } : A;
    for (const b of BONES) { const p = A[b] || Z3, r = B[b] || Z3; turn(c, b, p[0] + (r[0] - p[0]) * w, p[1] + (r[1] - p[1]) * w, p[2] + (r[2] - p[2]) * w); }
    c.model.position.y = (A.y || 0) * (1 - w) + (B.y || 0) * w + 0.3;
    c.root.rotation.y += (A.yaw || 0) * (1 - w);
    if (c.drum && A.beat !== undefined) c.drum.scale.setScalar(0.72 * (1 + Math.pow(1 - Math.abs(A.beat), 8) * 0.06));
  }
  const qTex = canvasTex(128, 128, (x) => { x.font = '900 112px "Noto Sans JP", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#1a0f08'; x.strokeText('?', 64, 70); x.fillStyle = '#ffc86a'; x.fillText('?', 64, 70); });
  const spots = {}; STAGES.forEach((s, i) => (s.cast || []).forEach((c) => (spots[c.n] ||= []).push({ i, ...c })));
  function placeCharas(camS, now) {
    for (const n in charas) {
      const c = charas[n], list = spots[n] || []; let best = null, bd = 1e9;
      for (const sp of list) { const d = Math.abs(sp.i * GAP + 4 - camS); if (d < bd) { bd = d; best = sp; } }
      if (!best || bd > 150) { c.root.visible = false; continue; }
      c.root.visible = true;
      const k = mobile ? 0.72 : 1, side = best.abs ? best.x * k : best.x * (mobile ? 2.5 : 4.4);
      const h = onPath(best.i * GAP + (mobile ? 7.5 : 8.5) + (best.f || 0), side, c.root.position);
      c.root.rotation.y = -h - Math.sign(side) * (best.act === 'drum' ? 0.55 : best.abs ? 0.12 : 0.36);
      if (c.drum) { const on = best.act === 'drum'; c.drum.visible = on; for (const st of c.sticks) st.visible = on; }
      const sc = (best.sc || 4.3) * (best.abs && mobile ? 0.86 : 1); if (c.model.scale.x !== sc) c.model.scale.setScalar(sc);
      if (c.q) { c.q.position.y = sc * 1.14 + 0.3; c.q.scale.setScalar(sc * 0.3); }
      if (!reduce) act(c, n, best.act, now, best.i + n.length); else c.model.position.y = 0.3;
    }
  }

  // ---- 進行 ----
  let target = 0, cur = 0, raf = 0, running = true, last = performance.now(), runOff = 0;
  const look = { x: 0, z: 0 }, baseFov = mobile ? 78 : 56;
  const cA = new THREE.Color(), cB = new THREE.Color(), gA = new THREE.Color(), gB = new THREE.Color(), rA = new THREE.Color(), rB = new THREE.Color();
  function place(t, now, dt) {
    const s = t * LEN - 8, w = t * (STAGES.length - 1);
    const i = Math.min(STAGES.length - 2, Math.floor(w)), k = clamp(w - i), e = k * k * (3 - 2 * k);
    const b = reduce ? 0 : Math.pow(Math.sin(Math.PI * Math.pow(k, 1.25)), 2), kind = i === STAGES.length - 2 ? 0 : i % 6;
    let up = 0, side = 0, lookY = 0, ahead = 30, dfov = 0, bank = 9;
    if (kind === 0) { up = 11; lookY = -8; }
    else if (kind === 1) { up = -2.5; dfov = 15; lookY = -2; }
    else if (kind === 2) { side = 9; up = 3; ahead = 24; }
    else if (kind === 3) { bank = 20; dfov = 9; up = -1; }
    else if (kind === 4) { up = 26; lookY = -13; ahead = 40; dfov = -6; }
    else { side = -9; up = 2; dfov = -12; ahead = 26; }
    if (STAGES[i].kind === 'library' || STAGES[i + 1].kind === 'library' || STAGES[i].kind === 'kakunodate') { side = 0; up = 0.6; lookY = -1.5; ahead = 30; dfov = 4; bank = 4; }
    const fin = clamp((w - (STAGES.length - 1.25)) / 0.25), fe = fin * fin * (3 - 2 * fin);
    // はじまりは、こまちと並んで走る（左を走るこまちへ目をやる）
    const run = 1 - smooth(0.04, 0.62, w);
    onPath(s, side * b + Math.sin(w * 1.3) * 1.1 * (1 - fe) * (1 - run) + run * 1.6, camera.position); camera.position.y = 5.2 + up * b + Math.sin(w * 2.1) * 0.5 - fe * 1.2 - run * 1.3;
    onPath(s + ahead - run * 12, Math.sin(w * 1.3 + 0.6) * 0.8 * (1 - fe) + run * TRX * 1.25, look); camera.lookAt(look.x, (mobile ? 8.4 : 7) + lookY * b + fe * 3.2 - run * 3.6, look.z);
    if (!reduce && run > 0) { camera.position.y += Math.sin(now / 90) * 0.03 * run; camera.rotateZ(Math.sin(now / 700) * 0.006 * run); }
    const curv = (samp(PH, s + 7) - samp(PH, s - 7)) / 14; if (!reduce) camera.rotateZ(-curv * bank);
    const fov = baseFov + dfov * b; if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const x = camera.position.x, z = camera.position.z;
    cA.set(STAGES[i].sky); cB.set(STAGES[i + 1].sky); cA.lerp(cB, e);
    skyU.top.value.copy(cA).multiplyScalar(0.62); skyU.bot.value.copy(cA).lerp(cB.set(0xffffff), 0.3); scene.fog.color.copy(skyU.bot.value);
    sky.position.set(x, 0, z); hills.position.set(x, 0, z); clouds.position.set(x, 0, z); hillMat.color.copy(cA).multiplyScalar(0.42); hillMat2.color.copy(cA).multiplyScalar(0.3);
    gA.set(STAGES[i].ground); gB.set(STAGES[i + 1].ground); groundMat.color.copy(gA.lerp(gB, e));
    rA.set(STAGES[i].road); rB.set(STAGES[i + 1].road); roadMat.color.copy(rA.lerp(rB, e));
    const lum = cA.r * 0.3 + cA.g * 0.5 + cA.b * 0.2;
    starMat.opacity = clamp(1.15 - lum * 2.4); stars.position.set(x, 0, z); stars.visible = starMat.opacity > 0.02; moon.material.opacity = starMat.opacity; moon2.material.opacity = starMat.opacity * 0.25;
    for (const m of cloudMat) { m.opacity = 0.12 + lum * 0.6; m.color.copy(skyU.bot.value).lerp(cB.set(0xffffff), 0.5); }
    hemi.intensity = 0.95 + lum * 0.75; sun.intensity = 0.5 + lum * 1.3;
    for (const g of groups) g.visible = Math.abs(g.userData.s - s - 20) < 215;
    // こまち: 走っている間は、まくら木・柱・木立・道が後ろへ流れる。旅が進むと、こまちは先へ走り去る
    const near = w < 1.4; train.visible = sleepers.visible = poles.visible = near; passing.visible = w < 0.8;
    if (near) { runOff += dt * (reduce ? 0 : 62 * run);
      train.position.z = -(s + (mobile ? 21 : 28) + Math.pow(Math.max(0, w - 0.04), 2) * 900); train.position.y = Math.sin(now / 130) * 0.012;
      sleepers.position.z = runOff % 1.3; poles.position.z = runOff % 44; passing.position.z = runOff % 162;
      roadTex.offset.y = -(runOff / 6) % 1; groundTex.offset.y = -(runOff / 10) % 1; bedTex.offset.y = -(runOff / 3) % 1; wayPts.position.z = runOff % 7; }
    placeCharas(s, now);
  }
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    cur += (target - cur) * (1 - Math.exp(-dt * 3.4));
    place(cur, now, dt);
    { const cs = cur * LEN - 8; for (const d of doors) { const q = smooth(d.s - 30, d.s - 12, cs); d.o.position.x = d.x + d.slide * q * q * (3 - 2 * q); } }
    if (!reduce) {
      const s = now / 1000;
      for (const l of live) {
        if (l.g && !l.g.visible) continue; const o = l.o, u = s + l.ph;
        if (l.bob) o.position.y = l.y + Math.sin(u * 0.9) * l.bob * 0.5;
        if (l.rise) { const q = (u * l.rise) % 14; o.position.y = l.y + q - 4; if (o.isSprite && o.material.map === puffTex) o.material.opacity = l.op * Math.min(1, q / 2, (14 - q) / 4); }
        if (l.spinY) o.rotation.y += dt * l.spinY;
        if (l.spinZ) o.rotation.z += dt * l.spinZ;
        if (l.sway) o.rotation.y = Math.sin(u * 0.8) * l.sway * 3;
        if (l.lean) { o.rotation.z = Math.sin(u * 0.9) * l.lean; o.rotation.x = Math.cos(u * 0.7) * l.lean * 0.6; }
        if (l.pulse) o.scale.setScalar(l.sc * (1 + Math.sin(u * l.pulse * 2) * 0.06));
        if (l.flame) { const f = 1 + Math.sin(u * l.flame) * 0.18 + Math.sin(u * l.flame * 2.3) * 0.1; o.scale.set(l.sc * (0.85 + (f - 1) * 0.5), l.sc * f * 1.25, 1); o.position.x = l.x + Math.sin(u * 3.1) * 0.08; o.material.rotation += dt * 0.6; }
        if (l.flip) { const q = (u * l.flip + l.off) % 1, e = smooth(0, 0.42, q); o.rotation.z = Math.PI * e - 0.06 * (1 - e) + 0.06 * e; o.visible = q < 0.97; }
        if (l.drift) { o.position.x += dt * l.drift; if (o.position.x > 30) o.position.x = -30; }
        if (l.fire) { const p = ((u / l.per) % 1), q = 1 - Math.pow(1 - p, 3); o.scale.setScalar(0.2 + q * l.fire); o.material.opacity = p < 0.08 ? p / 0.08 : Math.pow(1 - p, 1.4); }
      }
      dust.position.y = -((s * 1.6) % 24);
      for (const tx of waters) { tx.offset.x = (s * 0.012) % 1; tx.offset.y = (s * 0.02) % 1; }
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.75 : 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  resize(); place(0, last, 0); raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); });
  return { setTarget(t) { target = clamp(t); }, jump(t) { target = cur = clamp(t); }, resize, stageT: (i) => i / (STAGES.length - 1) };
}
