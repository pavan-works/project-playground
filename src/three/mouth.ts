/**
 * SyncVerse's speaker: a sculpted lower face that says two real sentences.
 *
 * Every sound has a mouth shape (a viseme). Neighbouring sounds blend into each other, the way a real mouth is
 * already on its way to the next sound, and lips always close fully on b, m and p. The same track also gives the
 * loudness, so the speaker, the sound wave and the lips can never drift apart.
 */
import { BufferAttribute, BufferGeometry, Color, Group, Mesh, MeshPhysicalMaterial, SphereGeometry } from "three";
import { clamp, enamel, matte, mesh, mix, ramp } from "./kit";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/* ── What is said ─────────────────────────────────────────────────────────── */

/** jaw drop, lips parted, stretched wide, rounded forward, pressed shut, lower lip under the teeth, tongue up, smile, loudness */
const SHAPES: Record<string, number[]> = {
  rest: [0.0, 0.0, 0, 0, 0.1, 0, 0, 0, 0],
  smile: [0.03, 0.34, 0.15, 0, 0, 0, 0, 0.8, 0],
  AA: [0.82, 0.55, 0.12, 0, 0, 0, 0, 0, 1],
  AH: [0.46, 0.45, 0, 0, 0, 0, 0, 0, 0.8],
  EH: [0.48, 0.5, 0.4, 0, 0, 0, 0, 0, 0.9],
  EY: [0.34, 0.55, 0.7, 0, 0, 0, 0.1, 0.1, 0.95],
  IH: [0.25, 0.45, 0.5, 0, 0, 0, 0.2, 0, 0.65],
  IY: [0.15, 0.5, 0.95, 0, 0, 0, 0.3, 0.1, 0.7],
  ER: [0.28, 0.4, 0, 0.55, 0, 0, 0.4, 0, 0.75],
  UH: [0.24, 0.3, 0, 0.8, 0, 0, 0, 0, 0.7],
  W: [0.1, 0.16, 0, 1, 0, 0, 0, 0, 0.45],
  R: [0.18, 0.3, 0, 0.6, 0, 0, 0.3, 0, 0.5],
  SH: [0.1, 0.55, 0, 0.72, 0, 0, 0.3, 0, 0.35],
  S: [0.05, 0.5, 0.5, 0, 0, 0, 0.4, 0, 0.28],
  F: [0.1, 0.34, 0.15, 0, 0, 1, 0, 0, 0.22],
  N: [0.2, 0.4, 0.2, 0, 0, 0, 1, 0, 0.4],
  T: [0.14, 0.42, 0.25, 0, 0, 0, 1, 0, 0.14],
  L: [0.34, 0.45, 0.1, 0, 0, 0, 1, 0, 0.55],
  K: [0.28, 0.4, 0.15, 0, 0, 0, 0, 0, 0.1],
  B: [0.02, 0, 0, 0.05, 1, 0, 0, 0, 0.12],
};
const P = { jaw: 0, part: 1, wide: 2, round: 3, press: 4, tuck: 5, tongue: 6, smile: 7, loud: 8 } as const;
const COUNT = 9;
/** These sounds only exist if the mouth gets all the way there, so they win over their neighbours. */
const STRONG: Record<string, number> = { B: 3, F: 2.6, W: 1.5, SH: 1.3, rest: 1.2 };

/** Each word as sounds and their length in hundredths of a second. */
export const SENTENCES: { word: string; sounds: string }[][] = [
  [
    { word: "Every", sounds: "EH16 F10 R9 IY12" },
    { word: "word", sounds: "W12 ER20 T8" },
    { word: "finds", sounds: "F13 AA18 IY9 N10 S10" },
    { word: "its", sounds: "IH13 T7 S11" },
    { word: "shape", sounds: "SH16 EY25 B13" },
  ],
  [
    { word: "Sound", sounds: "S13 AA18 UH11 N9 T6" },
    { word: "becomes", sounds: "B11 IH9 K8 AH16 B12 S9" },
    { word: "a", sounds: "AH10" },
    { word: "smile", sounds: "S13 B12 AA20 IY12 L17" },
  ],
];

type Sound = { id: string; mid: number; len: number };
/** When each word starts and ends, in seconds of the loop. */
export const WORDS: { from: number; to: number }[][] = [];
const sounds: Sound[] = [];
let clock = 0;
const hold = (id: string, len: number) => {
  for (let left = len; left > 0.001; left -= 0.15) sounds.push({ id, mid: clock + len - left + Math.min(0.15, left) / 2, len: Math.min(0.15, left) });
  clock += len;
};
SENTENCES.forEach((sentence, i) => {
  hold("rest", 0.6);
  WORDS.push(
    sentence.map(({ sounds: list }) => {
      const from = clock;
      for (const [, id, n] of list.matchAll(/([A-Z]+)(\d+)/g)) {
        sounds.push({ id, mid: clock + +n / 200, len: +n / 100 });
        clock += +n / 100;
      }
      return { from, to: clock };
    }),
  );
  hold(i ? "smile" : "rest", i ? 1.2 : 0.3);
});
export const LOOP = clock;

// the blended track, worked out once at 120 steps a second
const RATE = 120;
const STEPS = Math.round(LOOP * RATE);
const track = new Float32Array(STEPS * COUNT);
for (let n = 0; n < STEPS; n++) {
  const t = (n / STEPS) * LOOP;
  let sum = 0;
  for (const s of sounds) {
    let d = Math.abs(t - s.mid);
    d = Math.min(d, LOOP - d);
    const k = d / (s.len * 0.52 + 0.022);
    if (k > 3) continue;
    const w = (STRONG[s.id] ?? 1) * Math.exp(-k * k);
    sum += w;
    for (let p = 0; p < COUNT; p++) track[n * COUNT + p] += SHAPES[s.id][p] * w;
  }
  for (let p = 0; p < COUNT; p++) track[n * COUNT + p] /= sum || 1;
}
const at = (t: number, p: number) => {
  const x = ((((t % LOOP) + LOOP) % LOOP) / LOOP) * STEPS;
  const a = Math.floor(x) % STEPS;
  return mix(track[a * COUNT + p], track[((a + 1) % STEPS) * COUNT + p], x - Math.floor(x));
};
/** How loud the voice is at second t. */
export const loudness = (t: number) => at(t, P.loud);

/* ── The face ─────────────────────────────────────────────────────────────── */

const bell = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
const MOUTH = 0.54; // half the width of the mouth at rest
const DROP = 0.4; // how far the lower lip travels when the jaw is fully open

/** The sculpted surface: height at a point, with the mouth in the middle. */
const relief = (x: number, y: number) => {
  const ax = Math.abs(x);
  let z = 0.62 * Math.sqrt(Math.max(0.02, 1 - (x / 1.3) ** 2 - ((y - 0.1) / 1.75) ** 2));
  z += 0.12 * bell(Math.hypot(x, y * 1.15), 0.62); // the teeth push the mouth forward
  z += 0.15 * bell(Math.hypot(x * 0.85, y + 0.74), 0.3); // chin
  z -= 0.075 * bell(y + 0.4, 0.1) * bell(x, 0.42); // fold between lower lip and chin
  const lip = bell(y - 0.34, 0.13);
  z += (0.014 * bell(ax - 0.09, 0.05) - 0.02 * bell(x, 0.055)) * lip; // philtrum
  const nose = ramp(y, 0.44, 0.64);
  z += 0.4 * nose * bell(x, 0.17 + 0.05 * bell(y - 0.66, 0.15)) * (1 - 0.5 * ramp(y, 0.72, 1.2));
  z += 0.2 * bell(Math.hypot(ax - 0.27, (y - 0.63) * 0.9), 0.115); // nostril wings
  z -= 0.05 * bell(Math.hypot((ax - 0.13) * 0.8, (y - 0.53) * 1.5), 0.05); // nostrils
  const fold = 0.43 + (0.58 - y) * 0.42; // from the nose to beside the mouth
  z -= 0.02 * bell(ax - fold, 0.1) * ramp(y, -0.2, 0.15) * (1 - ramp(y, 0.5, 0.68));
  z += 0.05 * bell(Math.hypot(ax - 0.85, y - 0.45), 0.35); // cheeks
  return z;
};

const AROUND = 104;
const INNER = 4;
const LIP = 9;
const SKIN = 22;
const RIM = 3;
const RINGS = INNER + LIP + SKIN + RIM;

export class Face {
  group = new Group();
  private pos: BufferAttribute;
  private geo = new BufferGeometry();
  private base = new Float32Array(RINGS * AROUND * 3);
  /** One set of offsets per control: jaw, part, wide, round, press, tuck, smile. */
  private moves = Array.from({ length: 7 }, () => new Float32Array(RINGS * AROUND * 3));
  private jaw = new Group();
  private tongue: Mesh;

  constructor() {
    const color = new Float32Array(RINGS * AROUND * 4);
    const skin = new Color("#8a6454");
    const flush = new Color("#87544a");
    const rose = new Color("#86494a");
    const wet = new Color("#4f1d22");
    const dark = new Color("#2a0f0c");
    const c3 = new Color();
    for (let r = 0; r < RINGS; r++) {
      for (let a = 0; a < AROUND; a++) {
        const i = (r * AROUND + a) * 3;
        const th = (a / AROUND) * Math.PI * 2;
        const c = Math.cos(th);
        const sn = Math.sin(th);
        const up = sn >= 0;
        const S = Math.abs(sn) < 1e-6 ? 0 : Math.abs(sn);
        const ac = Math.abs(c);
        // where the lips meet, and where lip turns into skin
        const meet = 0.012 - 0.022 * S * S - 0.014 * bell(c, 0.22);
        const bx = MOUTH * 1.06 * c;
        const by = up ? 0.155 * S ** 0.95 + 0.032 * bell(ac - 0.2, 0.12) - 0.016 * bell(c, 0.075) : -0.215 * S ** 1.15;
        const full = (up ? 0.085 : 0.125) * S ** 0.8 + (up ? 0.018 * bell(c, 0.16) : 0.016 * bell(ac - 0.26, 0.2));
        const z0 = relief(MOUTH * c, meet) + full * 0.707;
        let x: number;
        let y: number;
        let z: number;
        let s = 0; // 0 on the lips, 1 at the edge of the sculpture
        let q = 0; // 0 where the lips meet, 1 at their outer border
        if (r < INNER) {
          const k = INNER - r;
          x = MOUTH * c * (1 - 0.014 * k);
          y = meet + (up ? 1 : -1) * S * [0, 0.012, 0.04, 0.085, 0.14][k];
          z = z0 - [0, 0.045, 0.11, 0.2, 0.32][k];
          c3.copy(rose).lerp(wet, clamp(k / 2.2));
        } else if (r < INNER + LIP) {
          q = (r - INNER) / (LIP - 1);
          x = mix(MOUTH * c, bx, q);
          y = mix(meet, by, q);
          z = mix(relief(MOUTH * c, meet), relief(bx, by), q) + full * Math.sin(Math.PI * (0.25 + 0.75 * q));
          c3.copy(wet).lerp(rose, clamp(0.45 + q * 2.2)).lerp(skin, ramp(q, 0.84, 1) * 0.65);
        } else {
          q = 1;
          const n = Math.min(SKIN, r - INNER - LIP + 1);
          s = (n / SKIN) ** 1.3;
          x = mix(bx, 1.1 * c, s);
          y = mix(by, 0.04 + (up ? 1.0 : 1.1) * sn, s);
          z = relief(x, y) + 0.012 * bell(s - 0.03, 0.025) * S;
          c3.copy(skin).lerp(flush, 0.6 * bell(Math.hypot(Math.abs(x) - 0.2, y - 0.62), 0.3) + 0.45 * bell(y + 0.3, 0.1) * bell(x, 0.35));
          c3.lerp(dark, 0.7 * bell(Math.hypot((Math.abs(x) - 0.135) * 0.9, (y - 0.515) * 1.6), 0.05));
          const k = r - INNER - LIP - SKIN + 1;
          if (k > 0) {
            x *= [1, 1.012, 1, 0.96][k];
            y *= [1, 1.012, 1, 0.96][k];
            z -= [0, 0.05, 0.2, 0.42][k];
          }
        }
        this.base.set([x, y, z], i);
        // the face comes out of the dark: forehead and cheeks dissolve, mouth and chin stay solid
        const show = (1 - ramp(y, 0.56, 0.98)) * (1 - ramp(Math.abs(x), 0.74, 1.1) * ramp(y, -0.95, -0.2));
        color.set([c3.r, c3.g, c3.b, show], (i / 3) * 4);

        const near = 1 - ramp(s, 0, 0.42);
        const mid = 1 - ramp(s, 0, 0.85);
        const low = up ? 0 : mix(S ** 0.85, ramp(S, 0, 0.75), s);
        const inner = 1 - q; // how close to the opening
        const [jaw, part, wide, round, press, tuck, smile] = this.moves;
        jaw.set([-0.05 * c * mid, -DROP * low - 0.02 * (up ? 0 : 1 - S) * mid, -0.1 * low], i);
        part.set([0, (up ? 0.085 : -0.075) * S ** 0.8 * near, 0.015 * S * near], i);
        wide.set([0.1 * c * mid, 0.018 * ac ** 4 * mid - (y - meet) * 0.16 * near, -0.05 * c * c * mid], i);
        round.set([-x * 0.4 * mix(1, 0, ramp(s, 0, 0.6)), (y - meet) * 0.14 * near, (0.17 - 0.07 * c * c + 0.05 * inner) * (1 - ramp(s, 0, 0.55))], i);
        press.set([0.01 * c * near, -(y - meet) * 0.42 * near, -0.055 * S * near], i);
        tuck.set(up ? [0, 0.02 * S * near, 0] : [0, (0.085 + 0.03 * inner) * S * near, -0.13 * S * near], i);
        smile.set([0.14 * c * mid, 0.13 * ac ** 3 * mid - 0.025 * S * near, 0.07 * bell(Math.hypot(Math.abs(x) - 0.82, y - 0.32), 0.3) - 0.04 * c * c * near], i);
      }
    }
    const idx: number[] = [];
    for (let r = 0; r < RINGS - 1; r++)
      for (let a = 0; a < AROUND; a++) {
        const b = (a + 1) % AROUND;
        const [p0, p1, p2, p3] = [r * AROUND + a, (r + 1) * AROUND + a, r * AROUND + b, (r + 1) * AROUND + b];
        idx.push(p0, p1, p2, p2, p1, p3);
      }
    this.pos = new BufferAttribute(new Float32Array(this.base), 3);
    this.geo.setAttribute("position", this.pos);
    this.geo.setAttribute("color", new BufferAttribute(color, 4));
    this.geo.setIndex(idx);
    const split = (INNER + LIP - 1) * AROUND * 6; // the lips are moist, the skin is not
    this.geo.addGroup(0, split, 0);
    this.geo.addGroup(split, idx.length - split, 1);
    const shell = new Mesh(this.geo, [
      new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, clearcoat: 0.22, clearcoatRoughness: 0.4 }),
      new MeshPhysicalMaterial({ vertexColors: true, transparent: true, roughness: 0.6 }),
    ]);
    shell.frustumCulled = false;
    shell.userData.shadow = false;

    const cave = mesh(new SphereGeometry(1, 32, 20), matte("#160406", 1), [0, -0.16, 0.16]);
    cave.scale.set(0.62, 0.52, 0.2);
    const ivory = enamel("#eee5d3");
    const gum = matte("#8c3a3c", 0.5);
    const arch = (parent: Group, widths: number[], h: number, y: number, depth: number, upper: boolean) => {
      let x = 0;
      widths.forEach((w, n) => {
        x += w / 2;
        for (const side of [-1, 1]) {
          const tooth = mesh(new RoundedBoxGeometry(w * 0.97, h - n * 0.012, 0.07, 3, 0.026), ivory, [side * x, y + (upper ? n * 0.006 : -n * 0.006), depth - 0.95 * x * x]);
          tooth.rotation.y = side * 1.5 * x;
          parent.add(tooth);
        }
        x += w / 2;
      });
      const ridge = mesh(new SphereGeometry(1, 24, 12), gum, [0, y + (upper ? 0.14 : -0.14), depth - 0.13]);
      ridge.scale.set(0.42, 0.1, 0.13);
      parent.add(ridge);
    };
    arch(this.group, [0.125, 0.1, 0.105, 0.09], 0.2, 0.05, 0.6, true);
    arch(this.jaw, [0.085, 0.088, 0.095, 0.09], 0.15, -0.155, 0.53, false);
    this.tongue = mesh(new SphereGeometry(1, 28, 18), new MeshPhysicalMaterial({ color: "#a2494c", roughness: 0.45, clearcoat: 0.3 }));
    this.jaw.add(this.tongue);
    this.group.add(shell, cave, this.jaw);
    this.group.traverse((o) => (o.userData.shadow = false));
  }

  /** The face as it is at second t of the loop. */
  pose(t: number) {
    const v = [P.jaw, P.part, P.wide, P.round, P.press, P.tuck, P.smile].map((p) => at(t, p));
    const out = this.pos.array as Float32Array;
    out.set(this.base);
    this.moves.forEach((m, k) => {
      const w = v[k];
      if (w > 0.002) for (let i = 0; i < out.length; i++) out[i] += m[i] * w;
    });
    this.pos.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.jaw.position.set(0, -DROP * 0.92 * v[0] - 0.012, -0.08 * v[0]);
    const lift = at(t, P.tongue);
    this.tongue.position.set(0, mix(-0.17, -0.02 + DROP * 0.55 * v[0], lift), mix(0.3, 0.36, lift));
    this.tongue.scale.set(mix(0.3, 0.25, lift), mix(0.09, 0.075, lift), 0.2);
  }
}
