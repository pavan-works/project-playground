/**
 * One real object per project, acting out what the project does. Units are arbitrary; y = 0 is the table.
 * Each scene returns the box it needs (w × h, centred), the second at which a still picture says the most
 * (shown to people who prefer reduced motion), and an update for time t in seconds.
 */
import {
  BufferAttribute, CatmullRomCurve3, Color, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial,
  Object3D, PlaneGeometry, Quaternion, Shape, SphereGeometry, TubeGeometry, Vector3,
} from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { Face, LOOP as SPEECH, loudness, SENTENCES, WORDS } from "./mouth";
import type { VisualKind } from "../components/ProjectVisual";
import {
  AMBER, ball, box, clamp, cut, CYAN, enamel, glass, glow, GREEN, INK, lamp, lines, matte, mesh, metal, mix, painted, PAPER, print,
  ramp, ring, rod, roundRect, settle, words,
} from "./kit";

/** y: height the camera aims at; pitch and yaw: a different viewpoint, where the default hides the story. */
export type Built = { w: number; h: number; still: number; y?: number; pitch?: number; yaw?: number; update: (t: number) => void };
type Build = (world: Group) => Built;

const group = (parent: Object3D, x = 0, y = 0, z = 0) => {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
/** A smooth bump: 1 at x = 0, fading out over w. */
const bell = (x: number, w: number) => Math.exp(-(x / w) * (x / w));
/** Repeatable "random": the same picture on every visit. */
const noise = (i: number) => {
  const s = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Loudness of someone talking: bursts of syllables with pauses. */
const speech = (t: number) => {
  const phrase = clamp(1.6 * Math.sin(t * 1.15) + 1.35);
  return phrase * clamp(0.5 + 0.34 * Math.sin(t * 9.1) + 0.26 * Math.sin(t * 14.3 + 1) + 0.12 * Math.sin(t * 23));
};

/** A sheet of paper that bends: curl 0 is flat, higher values roll it along its height. */
const sheetOf = (w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) => {
  const g = new PlaneGeometry(w, h, 1, 18);
  const flat = Float32Array.from(g.attributes.position.array);
  const map = painted(Math.round(w * 256), Math.round(h * 256), (c, cw, ch) => {
    c.fillStyle = PAPER;
    c.fillRect(0, 0, cw, ch);
    paint(c, cw, ch);
  });
  const m = mesh(g, new MeshStandardMaterial({ map, roughness: 0.9, side: DoubleSide }));
  return {
    m,
    bend: (curl: number) => {
      const p = g.attributes.position as BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const y = flat[i * 3 + 1];
        const a = y * curl;
        p.setY(i, Math.abs(curl) < 0.01 ? y : Math.sin(a) / curl);
        p.setZ(i, Math.abs(curl) < 0.01 ? 0 : (1 - Math.cos(a)) / curl);
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    },
  };
};
const inset = (x: number, y: number, w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) => (c: CanvasRenderingContext2D, cw: number, ch: number) => {
  c.save();
  c.translate(x * cw, y * ch);
  paint(c, w * cw, h * ch);
  c.restore();
};

/* ── Ollama Document Assistant: a page breaks into pieces that become points; a question finds the nearest ones ── */
const rag: Build = (world) => {
  const paper = matte(PAPER, 0.9);
  const stack = group(world, -3.05, 0, 0.2);
  for (let i = 0; i < 9; i++) {
    const s = new Group();
    s.add(box(1.25, 1.62, 0.025, paper, undefined, 0.012), print(1, 1.3, lines(9), [0, 0, 0.016]));
    s.rotation.set(-Math.PI / 2, 0, (noise(i) - 0.5) * 0.24);
    s.position.set((noise(i + 20) - 0.5) * 0.12, 0.03 + i * 0.05, 0);
    stack.add(s);
  }
  const flyer = sheetOf(1.25, 1.62, inset(0.1, 0.1, 0.8, 0.8, lines(9)));
  world.add(flyer.m);

  const tank = group(world, 0, 0, 0);
  tank.add(box(2.5, 0.16, 1.9, metal("#5d6873", 0.4), [0, 0.08, 0], 0.06), box(2.3, 2.2, 1.7, glass(), [0, 1.28, 0], 0.08));
  const edge = metal("#8a96a3", 0.3);
  for (const x of [-1.15, 1.15]) for (const z of [-0.85, 0.85]) tank.add(rod(0.025, 2.2, edge, [x, 1.28, z]));

  const DOTS = 70;
  const PIECES = 15; // the page is cut 3 × 5; these dots are its pieces
  const spot = (i: number) => new Vector3((noise(i) - 0.5) * 1.95, 0.42 + noise(i + 90) * 1.72, (noise(i + 200) - 0.5) * 1.35);
  const homes = Array.from({ length: DOTS }, (_, i) => spot(i));
  const cloud = new InstancedMesh(new SphereGeometry(0.052, 16, 12), new MeshStandardMaterial({ color: "#ffffff", roughness: 0.45 }), DOTS);
  cloud.frustumCulled = false;
  tank.add(cloud);
  const scraps = Array.from({ length: PIECES }, (_, i) => {
    const m = box(0.36, 0.27, 0.02, paper, undefined, 0.008);
    m.add(print(0.28, 0.17, lines(2), [0, 0, 0.012]));
    world.add(m);
    return { m, cx: ((i % 3) - 1) * 0.4, cy: (Math.floor(i / 3) - 2) * 0.31 };
  });

  const q = new Vector3(0.1, 1.3, 0.25);
  const query = ball(0.115, lamp(GREEN));
  const wave = mesh(new SphereGeometry(1, 40, 28), new MeshStandardMaterial({ color: "#000", emissive: GREEN, emissiveIntensity: 0.9, transparent: true, opacity: 0, depthWrite: false }));
  wave.userData.shadow = false;
  wave.position.copy(q);
  tank.add(query, wave);
  const hits = [new Vector3(-0.55, 1.72, 0.35), new Vector3(0.72, 1.62, 0.3), new Vector3(0.3, 0.66, 0.45)].map((p) => {
    const l = lamp(CYAN);
    const dot = ball(0.09, l, p.toArray() as [number, number, number]);
    const curve = new CatmullRomCurve3([p, q.clone().lerp(p, 0.5).add(new Vector3(0, 0.05, 0.06)), q]);
    const wire = mesh(new TubeGeometry(curve, 40, 0.014, 8), lamp(CYAN));
    const bead = ball(0.05, lamp(CYAN));
    glow(bead.material as MeshStandardMaterial, 1.4);
    tank.add(dot, wire, bead);
    return { l, dot, wire, bead, curve, far: p.distanceTo(q) };
  });

  const printer = group(world, 3.05, 0, 0.1);
  printer.add(box(1.9, 0.62, 1.15, enamel("#232c37"), [0, 0.31, 0], 0.12), box(1.45, 0.05, 0.1, matte("#05080b"), [0, 0.61, 0], 0.02));
  const ready = lamp(GREEN);
  printer.add(ball(0.045, ready, [0.72, 0.36, 0.58]));
  const answer = group(printer);
  const reply = sheetOf(1.25, 1.75, (c, w, h) => {
    inset(0.1, 0.09, 0.8, 0.54, lines(6))(c, w, h);
    for (const i of [0, 1]) {
      c.fillStyle = "#0e9fb8";
      c.beginPath();
      c.roundRect(w * (0.1 + i * 0.35), h * 0.68, w * 0.29, h * 0.125, w * 0.04);
      c.fill();
      inset(0.1 + i * 0.35, 0.68, 0.29, 0.125, words(`[${i + 1}]`, "#fff", "700 1px Inter"))(c, w, h);
    }
  });
  answer.add(reply.m);
  const spark = ball(0.085, lamp(GREEN));
  glow(spark.material as MeshStandardMaterial, 1.5);
  world.add(spark);
  const toPrinter = new CatmullRomCurve3([q, new Vector3(0.9, 2.75, 0.3), new Vector3(2.3, 2.3, 0.2), new Vector3(3.05, 0.6, 0.1)]);

  const path = new CatmullRomCurve3([new Vector3(-3.05, 0.47, 0.2), new Vector3(-2.75, 1.7, 0.45), new Vector3(-1.5, 2.95, 0.4), new Vector3(-0.1, 3.0, 0.2)]);
  const m4 = new Matrix4();
  const v = new Vector3();
  const turn = new Quaternion();
  const size = new Vector3();
  const grey = new Color("#8fa2b8");
  const warm = new Color(PAPER);
  const tint = new Color();
  const CUT = 1.95; // the moment the page comes apart
  const ASK = 3.9;
  return {
    w: 8.1, h: 3.3, still: 8.3,
    update: (time) => {
      const t = time % 11;
      // the page peels off the pile, sails over and hangs above the box
      const fly = ramp(t, 0.2, CUT);
      const shown = t < CUT;
      flyer.m.visible = shown;
      if (shown) {
        flyer.m.position.copy(path.getPointAt(fly));
        flyer.m.rotation.set(mix(-Math.PI / 2, -0.12, ramp(t, 0.35, 1.5)), 0, Math.sin(fly * Math.PI) * -0.3);
        flyer.bend(1.15 * Math.sin(Math.PI * clamp((t - 0.2) / 1.5)) + 0.12 * Math.sin(t * 9) * Math.sin(fly * Math.PI));
      }
      // its pieces tumble into the box, one after another, each to its own place
      const end = path.getPointAt(1, size);
      const ex = end.x;
      const ey = end.y;
      const ez = end.z;
      scraps.forEach(({ m, cx, cy }, i) => {
        const go = (PIECES - i) * 0.05;
        const k = ramp(t, CUT + go, CUT + go + 1.05);
        m.visible = t >= CUT && k < 1;
        if (!m.visible) return;
        const h = homes[i];
        const swirl = Math.sin(k * Math.PI);
        const a = k * 4 + i;
        m.position.set(mix(ex + cx, h.x, k) + Math.cos(a) * 0.28 * swirl, mix(ey + cy, h.y, k * k) + 0.12 * swirl, mix(ez, h.z, k) + Math.sin(a) * 0.28 * swirl);
        m.rotation.set(-0.12 + k * (3 + noise(i) * 3), k * (2 + noise(i + 5) * 3), k * 2);
        m.scale.setScalar(mix(1, 0.16, ramp(k, 0.35, 1)));
      });
      // points drift like dust in water, and bob as the question's ripple passes
      const ripple = (t - ASK) * 1.5;
      for (let i = 0; i < DOTS; i++) {
        const h = homes[i];
        v.set(h.x + Math.sin(time * 0.7 + i * 1.7) * 0.035, h.y + Math.sin(time * 0.9 + i * 2.3) * 0.045, h.z + Math.cos(time * 0.6 + i) * 0.035);
        let big = 1;
        let fresh = 0;
        if (i < PIECES) {
          const land = CUT + (PIECES - i) * 0.05 + 1;
          big = t < land ? 1 - ramp(t, 0, 0.5) : settle(t, land, land + 0.5);
          fresh = t < land ? 0 : 1 - ramp(t, land + 0.2, land + 1.6);
        }
        const hit = t > ASK ? bell(h.distanceTo(q) - ripple, 0.16) : 0;
        cloud.setMatrixAt(i, m4.compose(v, turn, size.setScalar(Math.max(0.001, big * (1 + hit * 0.7)))));
        cloud.setColorAt(i, tint.copy(grey).lerp(warm, Math.max(fresh, hit)));
      }
      cloud.instanceMatrix.needsUpdate = true;
      if (cloud.instanceColor) cloud.instanceColor.needsUpdate = true;

      // the question drops in, bobs, and sends out its ripple
      const gone = ramp(t, 9.9, 10.5);
      const drop = clamp((t - ASK + 0.65) / 0.65);
      const bob = t > ASK ? Math.sin((t - ASK) * 7) * 0.14 * Math.exp(-(t - ASK) * 2.2) : 0;
      query.position.set(q.x, mix(3.1, q.y, drop * drop) - bob, q.z);
      query.scale.setScalar(Math.max(0.001, ramp(t, ASK - 0.65, ASK - 0.45) * (1 - gone)));
      glow(query.material as MeshStandardMaterial, 1 + 0.25 * Math.sin(t * 5));
      const spread = clamp(ripple / 1.05);
      wave.visible = t > ASK && spread < 1;
      wave.scale.setScalar(Math.max(0.001, spread * 0.84));
      (wave.material as MeshStandardMaterial).opacity = 0.2 * (1 - spread);

      // the nearest points answer when the ripple reaches them
      hits.forEach(({ l, dot, wire, bead, curve, far }) => {
        const found = ASK + far / 1.5;
        const k = ramp(t, found, found + 0.25) * (1 - gone);
        glow(l, k, 1.1);
        dot.scale.setScalar(t < found ? 0.62 : mix(0.62, 1.2, settle(t, found, found + 0.5) * (1 - gone)));
        const draw = ramp(t, found + 0.1, found + 0.75);
        wire.visible = draw > 0.02 && gone < 1;
        wire.geometry.setDrawRange(0, Math.floor((wire.geometry.index!.count * draw) / 48) * 48);
        glow(wire.material as MeshStandardMaterial, k);
        const run = ((t - found - 0.75) / 0.7) % 1;
        bead.visible = t > found + 0.75 && t < 6.3;
        if (bead.visible) {
          bead.position.copy(curve.getPointAt(clamp(run)));
          bead.scale.setScalar(Math.sin(run * Math.PI) + 0.01);
        }
      });

      // what was found leaps to the printer, and the answer comes out line by line
      const leap = ramp(t, 5.7, 6.55);
      spark.visible = leap > 0 && leap < 1;
      if (spark.visible) {
        spark.position.copy(toPrinter.getPointAt(leap));
        spark.scale.setScalar(0.35 + Math.sin(leap * Math.PI) * 0.9);
      }
      const feed = clamp((t - 6.5) / 1.5) * 9;
      const out = (Math.floor(feed) + ramp(feed % 1, 0, 0.7)) / 9;
      const lift = ramp(t, 9.7, 10.6);
      answer.visible = t > 6.5 && lift < 1;
      answer.position.set(0, mix(-0.34, 1.42, out) + lift * 0.9, -0.06 * out);
      answer.rotation.set(-0.08 - lift * 0.3, 0, lift * 0.25);
      answer.scale.setScalar(Math.max(0.001, 1 - ramp(lift, 0.35, 1)));
      if (answer.visible) reply.bend(-0.16 * out + 0.05 * Math.sin(t * 2.1) * out + 0.09 * Math.sin((t - 8) * 9) * Math.exp(-Math.max(0, t - 8) * 2.5) * ramp(t, 7.9, 8));
      printer.position.y = t > 6.5 && t < 8 ? Math.abs(Math.sin(feed * Math.PI)) * 0.012 : 0;
      glow(ready, t > 6.4 && t < 8 ? 0.55 + 0.45 * Math.sin(t * 16) : ramp(t, 8, 8.2) * (1 - gone));
    },
  };
};

/* ── AI Job Agent: vacancies ride a belt through a scanner; the best match leaps into the tray ── */
const agents: Build = (world) => {
  const steel = metal("#7d8995", 0.36);
  const belt = group(world, 0, 0, 0);
  belt.add(box(8.4, 0.16, 1.5, matte("#11161c", 0.7), [0, 0.72, 0], 0.07));
  for (const z of [-0.82, 0.82]) belt.add(box(8.6, 0.24, 0.1, steel, [0, 0.72, z], 0.04));
  for (const x of [-3.6, 0, 3.6]) for (const z of [-0.7, 0.7]) belt.add(rod(0.06, 0.62, steel, [x, 0.31, z]));
  const rollers = [-4.2, 4.2].map((x) => {
    const roll = rod(0.13, 1.5, steel, [x, 0.72, 0]);
    roll.rotation.x = Math.PI / 2;
    belt.add(roll);
    return roll;
  });
  const cleats = Array.from({ length: 17 }, () => {
    const c = box(0.04, 0.02, 1.42, matte("#2c3641", 0.6), [0, 0.81, 0], 0);
    belt.add(c);
    return c;
  });
  const arch = group(world, -0.4, 0.6, 0);
  const shell = enamel("#e7ebef");
  arch.add(box(1.1, 2.6, 0.24, shell, [0, 0.8, -1.02], 0.1), box(1.5, 0.36, 1.75, shell, [0, 1.98, -0.27], 0.14));
  const beam = lamp(CYAN);
  arch.add(box(1.2, 0.06, 0.1, beam, [0, 1.79, 0.25], 0.02));
  const sheetLight = mesh(new PlaneGeometry(1.3, 1.5), new MeshStandardMaterial({ color: "#000", emissive: CYAN, emissiveIntensity: 0.8, transparent: true, opacity: 0.12, side: DoubleSide, depthWrite: false }), [0, 1.02, 0.2]);
  sheetLight.userData.shadow = false;
  arch.add(sheetLight);

  const tray = group(world, 2.35, 0, 1.75);
  const green = enamel("#0c8f66");
  tray.add(box(1.8, 0.1, 1.1, green, [0, 0.05, 0], 0.04), box(1.8, 0.42, 0.08, green, [0, 0.24, 0.52], 0.03), box(0.08, 0.42, 1.1, green, [-0.87, 0.24, 0], 0.03), box(0.08, 0.42, 1.1, green, [0.87, 0.24, 0], 0.03));
  tray.add(print(1.2, 0.26, words("Applied", "#eafff6"), [0, 0.24, 0.57]));

  const jobs = [
    { name: "JSearch", score: "74%", good: false },
    { name: "Adzuna", score: "92%", good: true },
    { name: "LinkedIn", score: "86%", good: false },
  ];
  const GAP = 2.9;
  const LOOP = GAP * 3;
  const cards = jobs.map((j) => {
    // the pivot is the bottom edge, so a card leans the way a standing card does
    const g = group(world);
    const c = group(g, 0, 0.5, 0);
    c.add(box(1.32, 1, 0.07, matte(PAPER, 0.8), undefined, 0.05));
    c.add(print(0.95, 0.24, words(j.name, INK, "700 1px Inter", "left"), [-0.08, 0.29, 0.045]), print(1.05, 0.34, lines(3), [-0.04, 0, 0.045]));
    const tag = group(c, 0.28, -0.3, 0.05);
    tag.add(box(0.62, 0.28, 0.05, enamel(j.good ? "#0c9c6e" : "#64748b"), undefined, 0.12), print(0.52, 0.22, words(j.score, "#fff"), [0, 0, 0.03]));
    return { ...j, g, c, tag };
  });
  // the line of light that reads a card
  const laser = mesh(new PlaneGeometry(1.3, 0.035), new MeshStandardMaterial({ color: "#000", emissive: CYAN, emissiveIntensity: 2.2, transparent: true, depthWrite: false }));
  const wash = mesh(new PlaneGeometry(1.3, 0.3), new MeshStandardMaterial({ color: "#000", emissive: CYAN, emissiveIntensity: 0.9, transparent: true, depthWrite: false }));
  laser.userData.shadow = wash.userData.shadow = false;

  // the belt moves one card on, then waits while the card under the scanner is read
  const STEP = 2.7;
  const MOVE = 1.25;
  const GATE = -0.4;
  const travel = (t: number) => (Math.floor(t / STEP) + ramp(t % STEP, 0, MOVE)) * GAP;
  const TOP = 0.83;
  return {
    w: 8.9, h: 4.3, y: 1.12, yaw: 0.34, still: 2.45,
    update: (t) => {
      const gone = travel(t);
      const push = (travel(t + 0.05) - 2 * gone + travel(t - 0.05)) / 0.0025; // how hard the belt pulls away or brakes
      const wait = t % STEP;
      cleats.forEach((c, i) => (c.position.x = ((i * 0.5 + gone) % 8.4) - 4.2));
      rollers.forEach((o) => (o.rotation.y = gone / 0.13));
      const read = clamp((wait - MOVE) / 0.85);
      const reading = read > 0 && read < 1;
      let caught = 0;
      cards.forEach(({ g, c, tag, good }, i) => {
        // stations: -3.3, under the arch at -0.4, and 2.5 beside the tray
        const x = ((i * GAP + gone + GAP / 2) % LOOP) - GAP / 2 - 3.3;
        const station = Math.round((x - GATE) / GAP); // -1, 0, 1
        const here = Math.abs(x - GATE) < 0.02;
        if (here && reading) {
          c.add(laser, wash);
          const sweep = 0.5 - 0.5 * Math.cos(read * Math.PI * 2); // down the card and back up
          laser.position.set(0, mix(0.46, -0.46, sweep), 0.052);
          wash.position.set(0, laser.position.y + (read < 0.5 ? 0.16 : -0.16), 0.051);
          (wash.material as MeshStandardMaterial).opacity = 0.16;
        }
        // the score flips up once the card has been read
        const scored = here ? settle(wait, MOVE + 0.8, MOVE + 1.2) : x > GATE ? 1 : 0;
        tag.scale.setScalar(Math.max(0.001, here ? clamp((wait - MOVE - 0.8) / 0.12) : scored));
        tag.rotation.x = (1 - scored) * 1.5;

        const ends = ramp(x, -4.7, -3.95) * (1 - ramp(x, 3.1, 3.85));
        const lean = clamp(Math.abs(push) / 22) * Math.sign(push) * 0.2;
        const shake = wait > MOVE ? Math.sin((wait - MOVE) * 17) * 0.05 * Math.exp(-(wait - MOVE) * 5) : 0;
        g.position.set(x, TOP, 0);
        g.rotation.set(-0.16, 0, lean + shake);
        g.scale.set(1, 1, 1).multiplyScalar(Math.max(0.001, ends));
        if (good && station >= 1) {
          // crouch, leap with half a turn, land in the tray, and sink away while the belt moves on
          const onward = x > GATE + GAP + 0.01;
          const since = onward ? 9 : Math.max(0, wait - MOVE + (x < GATE + GAP - 0.01 ? -9 : 0));
          const crouch = ramp(since, 0.05, 0.22) * (1 - ramp(since, 0.22, 0.32));
          const hop = clamp((since - 0.25) / 0.65);
          const fly = Math.sin(hop * Math.PI);
          const land = since > 0.9 ? Math.exp(-(since - 0.9) * 6) * Math.cos((since - 0.9) * 20) : 0;
          if (since > 0) {
            g.position.set(mix(GATE + GAP, 2.35, hop), mix(TOP, 0.12, hop * hop) + fly * 1.25, mix(0, 1.78, ramp(hop, 0, 1)));
            g.rotation.set(mix(-0.16, -0.38, hop) - fly * 0.35, hop >= 1 ? 0 : ramp(hop, 0, 1) * Math.PI * 2, land * 0.06);
            const squash = 1 - crouch * 0.16 - (since > 0.9 ? land * 0.1 : -fly * 0.06);
            const sink = onward ? 1 - ramp(wait, 0, 0.45) : 1;
            g.scale.set((2 - squash) * sink, squash * sink, sink).clampScalar(0.001, 2);
            caught = since > 0.9 ? (onward ? 0 : land) : 0;
          }
        }
      });
      laser.visible = wash.visible = reading;
      tray.position.y = -Math.abs(caught) * 0.045;
      tray.rotation.z = caught * 0.02;
      glow(beam, 0.35 + (reading ? 0.9 + 0.3 * Math.sin(t * 20) : 0));
      (sheetLight.material as MeshStandardMaterial).opacity = 0.05 + 0.2 * Math.sin(read * Math.PI);
    },
  };
};

/* ── LaMaTEPP: a three-sided billboard. Every slat has one strip of English, Telugu and Tamil ── */
const mt: Build = (world) => {
  const W = 6.6;
  const H = 1.95;
  const N = 15;
  const sw = W / N;
  const faces: [string, string, string, string][] = [
    ["Good morning", PAPER, INK, "700 1px Syne"],
    ["శుభోదయం", "#0b7f95", "#f4fdff", "700 1px 'Nirmala UI','Noto Sans Telugu',sans-serif"],
    ["காலை வணக்கம்", "#0d7a58", "#f3fff9", "700 1px 'Nirmala UI','Noto Sans Tamil',sans-serif"],
  ];
  const skins = faces.map(([text, bg, ink, font]) =>
    new MeshStandardMaterial({
      roughness: 0.55,
      map: painted(1980, 585, (c, w, h) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
        words(text, ink, font)(c, w, h);
      }),
    }),
  );
  const board = group(world, 0, 1.0, 0);
  const slats = Array.from({ length: N }, (_, i) => {
    const slat = group(board, -W / 2 + sw * (i + 0.5), H / 2, 0);
    skins.forEach((skin, f) => {
      const g = new PlaneGeometry(sw * 0.985, H);
      const uv = g.attributes.uv as BufferAttribute;
      for (let v = 0; v < uv.count; v++) uv.setX(v, (i + uv.getX(v)) / N);
      g.translate(0, 0, sw / (2 * Math.sqrt(3)));
      g.rotateY((f * 2 * Math.PI) / 3);
      slat.add(mesh(g, skin));
    });
    return slat;
  });
  const frame = metal("#55606c", 0.42);
  board.add(box(W + 0.36, 0.17, 0.5, frame, [0, -0.1, 0]), box(W + 0.36, 0.17, 0.5, frame, [0, H + 0.1, 0]), box(0.17, H + 0.36, 0.5, frame, [-W / 2 - 0.12, H / 2, 0]), box(0.17, H + 0.36, 0.5, frame, [W / 2 + 0.12, H / 2, 0]));
  board.add(box(W, H, 0.04, matte("#07090c"), [0, H / 2, -0.24], 0));
  for (const x of [-2.1, 2.1]) {
    world.add(rod(0.11, 1, frame, [x, 0.45, -0.05]), rod(0.34, 0.08, frame, [x, 0.04, -0.05]));
    // reading lamps over the board
    const arm = group(board, x, H + 0.2, 0.1);
    const bar = rod(0.03, 0.7, frame, [0, 0.12, 0.3]);
    bar.rotation.x = Math.PI / 2 - 0.35;
    const bulb = lamp("#ffd9a0");
    glow(bulb, 1, 2.2);
    arm.add(bar, box(0.62, 0.09, 0.2, frame, [0, 0.24, 0.66], 0.04), box(0.5, 0.03, 0.12, bulb, [0, 0.19, 0.66], 0.01));
  }
  return {
    w: 7.4, h: 3.5, still: 3.8,
    update: (t) => {
      const HOLD = 3.4;
      const turn = Math.floor(t / HOLD);
      slats.forEach((s, i) => {
        const k = ramp((t % HOLD) - i * 0.055, HOLD - 1.75, HOLD - 0.95);
        s.rotation.y = -((turn + k) * 2 * Math.PI) / 3;
      });
    },
  };
};

/* ── SyncVerse: a voice leaves the speaker, travels along the pins and arrives as the right mouth shapes ── */
const lipsync: Build = (world) => {
  const PINS = 17;
  const LAG = 0.04;
  const sp = group(world, -3.2, 0, 0);
  sp.add(box(1.6, 2.35, 1.2, matte("#4a3426", 0.55), [0, 1.18, 0], 0.09), box(1.4, 2.15, 0.06, matte("#0b0f13", 0.8), [0, 1.18, 0.6], 0.05));
  const rubber = matte("#1b2127", 0.5);
  const cone = group(sp, 0, 0.82, 0.64);
  const dish = rod(0.2, 0.2, matte("#39434d", 0.65), [0, 0, 0.02], 0.5);
  dish.rotation.x = Math.PI / 2;
  cone.add(dish, ball(0.2, metal("#c3ccd4", 0.25), [0, 0, 0.06]));
  sp.add(ring(0.54, 0.07, rubber, [0, 0.82, 0.65]), ring(0.24, 0.04, rubber, [0, 1.84, 0.65]), ball(0.17, metal("#c3ccd4", 0.25), [0, 1.84, 0.58]));

  const rail = group(world, -0.5, 0, 0.3);
  rail.add(box(3.5, 0.5, 0.62, enamel("#1c242d"), [0, 0.25, 0], 0.08));
  const pin = cut(roundRect(0.1, 1, 0.05), 0.12, 0.015);
  pin.translate(0, 0.5, -0.06);
  const pins = Array.from({ length: PINS }, (_, i) => {
    const m = lamp(CYAN);
    m.color.set("#cfd8df");
    const p = mesh(pin, m, [-1.6 + i * 0.2, 0.5, 0]);
    rail.add(p);
    return { p, m };
  });
  // the sentence on the front of the rail; each word lights up while it is being said
  const pen = document.createElement("canvas").getContext("2d")!;
  pen.font = "600 100px Inter";
  const captions = SENTENCES.map((sentence) => {
    const line = group(rail, 0, 0.25, 0.32);
    const em = sentence.map(({ word }) => pen.measureText(word).width / 100);
    const total = em.reduce((a, b) => a + b, 0) + 0.3 * (em.length - 1);
    const size = Math.min(0.27, 3.15 / total);
    let x = (-total * size) / 2;
    return {
      line,
      words: sentence.map(({ word }, i) => {
        const m = print((em[i] * size) / 0.92, size / 0.72, words(word, "#fff", "600 1px Inter"), [x + (em[i] * size) / 2, 0, 0]);
        x += (em[i] + 0.3) * size;
        line.add(m);
        return m.material as MeshStandardMaterial;
      }),
    };
  });
  captions.forEach(({ words: list }) => list.forEach((m) => ((m.emissive = new Color(CYAN)), (m.emissiveMap = m.map))));
  const dim = new Color("#66727e");
  const lit = new Color("#ffffff");

  const face = group(world, 2.7, 1.85, -0.2);
  const head = new Face();
  head.group.scale.setScalar(1.27);
  face.add(head.group);
  return {
    w: 8.2, h: 3.15, y: 1.5, pitch: 0.16, still: WORDS[0][4].from + 0.3 + PINS * LAG,
    update: (t) => {
      const heard = t - PINS * LAG;
      // the cone pumps with the voice, with a fine tremble on top
      cone.position.z = 0.64 + loudness(t) * (0.075 + 0.02 * Math.sin(t * 46));
      pins.forEach(({ p, m }, i) => {
        const at = t - i * LAG;
        const k = loudness(at) * (0.74 + 0.26 * Math.sin(at * 31));
        p.scale.y = 0.1 + k * 1.55;
        glow(m, ramp(k, 0.25, 1), 0.75);
      });
      head.pose(heard);
      // people nod a little on the loud syllables, and never hold perfectly still
      const beat = (loudness(heard - 0.06) + loudness(heard + 0.02) + loudness(heard - 0.14)) / 3;
      head.group.rotation.set(beat * 0.055 + Math.sin(t * 0.9) * 0.012, -0.22 + Math.sin(t * 0.63) * 0.05, Math.sin(t * 0.47 + 1) * 0.018);
      const now = ((heard % SPEECH) + SPEECH) % SPEECH;
      const second = now > WORDS[1][0].from - 0.35 ? 1 : 0;
      captions.forEach(({ line, words: list }, n) => {
        line.visible = n === second;
        list.forEach((m, i) => {
          const { from, to } = WORDS[n][i];
          const on = ramp(now, from - 0.07, from + 0.03) * (1 - ramp(now, to - 0.02, to + 0.2));
          m.color.copy(dim).lerp(lit, Math.max(on, 0.55 * ramp(now, to, to + 0.2)));
          m.emissiveIntensity = on * 0.9;
        });
      });
    },
  };
};

/* ── DevTools Control Center: three platforms on one desk, seven policy switches, the repositories behind ── */
const GITHUB_MARK =
  "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.921.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";
const poly = (pts: [number, number][]) => {
  const s = new Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  return s;
};
const devtools: Build = (world) => {
  // 100+ repositories: a rack of small modules that fades into the dark
  const COLS = 61;
  const ROWS = 4;
  const wall = new InstancedMesh(box(0.42, 0.3, 0.3, matte("#fff")).geometry, new MeshStandardMaterial({ roughness: 0.5, metalness: 0.3 }), COLS * ROWS);
  const leds = new InstancedMesh(new SphereGeometry(0.03, 8, 6), new MeshStandardMaterial({ color: "#fff", emissive: "#fff", emissiveIntensity: 0.5 }), COLS * ROWS);
  const m4 = new Matrix4();
  const tone = new Color();
  const at = (i: number) => {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    return new Vector3((c - (COLS - 1) / 2) * 0.52, 0.2 + r * 0.4, -2.5);
  };
  for (let i = 0; i < COLS * ROWS; i++) {
    const p = at(i);
    wall.setMatrixAt(i, m4.setPosition(p));
    wall.setColorAt(i, tone.set("#46525f").multiplyScalar(0.55 + noise(i) * 0.6));
    leds.setMatrixAt(i, m4.setPosition(p.x + 0.14, p.y + 0.07, p.z + 0.16));
    leds.setColorAt(i, tone.set(GREEN));
  }
  world.add(wall, leds);

  const desk = group(world);
  const body = enamel("#1d2630");
  const slope = box(5.6, 0.22, 1.7, body, [0, 0.5, 0.95], 0.09);
  slope.rotation.x = 0.3;
  desk.add(slope, box(5.6, 0.55, 1.1, body, [0, 0.28, 0.35], 0.08));

  const white = enamel("#f3f5f7");
  const marks: Mesh[] = [];
  const vercel = mesh(cut(poly([[0, 0.42], [-0.48, -0.38], [0.48, -0.38]]), 0.12), white);
  const gh = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${GITHUB_MARK}"/></svg>`).paths.flatMap((p) => SVGLoader.createShapes(p));
  const ghGeo = cut(gh, 3, 0.25);
  ghGeo.translate(-12, -12, -1.5).rotateX(Math.PI).scale(0.041, 0.041, 0.041);
  const github = mesh(ghGeo, white);
  (github.material as MeshStandardMaterial).side = DoubleSide;
  const supabase = mesh(cut(poly([[0.1, 0.5], [-0.42, -0.1], [-0.04, -0.1], [-0.1, -0.5], [0.42, 0.1], [0.04, 0.1]]), 0.12), enamel("#1fb57f"));
  [vercel, github, supabase].forEach((m, i) => {
    const x = (i - 1) * 1.85;
    const post = group(desk, x, 0.55, 0.25);
    post.add(rod(0.52, 0.1, metal("#68737f", 0.35), [0, 0.05, 0]), rod(0.035, 0.36, metal("#68737f", 0.35), [0, 0.24, 0]));
    m.position.set(0, 0.95, -0.06);
    post.add(m);
    marks.push(m);
  });

  const panel = group(desk, 0, 0.635, 0.98);
  panel.rotation.x = 0.3;
  const switches = Array.from({ length: 7 }, (_, i) => {
    const x = (i - 3) * 0.7;
    const l = lamp(GREEN);
    const plate = box(0.4, 0.04, 0.95, metal("#4a545f", 0.45), [x, 0, 0], 0.02);
    const lever = group(panel, x, 0.03, 0.2);
    lever.add(rod(0.035, 0.34, metal("#d5dbe1", 0.2), [0, 0.17, 0], 0.055));
    panel.add(plate, ball(0.085, l, [x, 0.05, -0.25]));
    return { l, lever };
  });
  return {
    w: 6.2, h: 2.35, y: 1.02, still: 6,
    update: (time) => {
      const t = time % 10;
      switches.forEach(({ l, lever }, i) => {
        const k = settle(t, 0.8 + i * 0.42, 1.05 + i * 0.42) * (1 - ramp(t, 9, 9.5));
        lever.rotation.x = mix(0.55, -0.55, t < 0.8 + i * 0.42 ? 0 : k);
        glow(l, ramp(t, 0.95 + i * 0.42, 1.1 + i * 0.42) * (1 - ramp(t, 9, 9.5)));
      });
      marks.forEach((m, i) => (m.rotation.y = Math.sin(time * 0.7 + i * 0.9) * 0.42));
      // health check: a green sweep, and one repository that asks for attention until it is fixed
      const sweep = mix(-15, 15, ramp(t, 3.9, 6.2));
      for (let i = 0; i < COLS * ROWS; i++) {
        const near = Math.exp(-((at(i).x - sweep) ** 2) * 1.6) * (t > 3.9 && t < 6.2 ? 1 : 0);
        const ill = i === 61 + 38 && t < 5.1;
        tone.set(ill ? AMBER : GREEN).multiplyScalar(ill ? 1.2 + Math.sin(time * 7) : 0.35 + near * 3 + noise(i) * 0.3);
        leds.setColorAt(i, tone);
      }
      leds.instanceColor!.needsUpdate = true;
    },
  };
};

/* ── Job Galaxy: a planet ringed by vacancies; every day one of them comes to you ── */
const galaxy: Build = (world) => {
  const sky = group(world, 0, 1.75, 0);
  sky.rotation.z = -0.2;
  const planet = ball(1.12, new MeshStandardMaterial({
    roughness: 0.75,
    map: painted(1024, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      ["#0b3140", "#0f6c80", "#1593a8", "#e9dcc0", "#1b8ea3", "#0f5f73", "#0a2a38"].forEach((s, i, a) => g.addColorStop(i / (a.length - 1), s));
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) {
        c.fillStyle = `rgba(${noise(i) > 0.5 ? "255,240,215" : "6,34,46"},${0.05 + noise(i + 7) * 0.12})`;
        c.beginPath();
        c.ellipse(noise(i + 40) * w, noise(i + 80) * h, 40 + noise(i + 3) * 170, 2 + noise(i + 5) * 9, 0, 0, 7);
        c.fill();
      }
    }),
  }));
  sky.add(planet);
  const N = 84;
  const chips = new InstancedMesh(box(0.34, 0.035, 0.23, matte("#fff")).geometry, matte("#fff", 0.6), N);
  const tone = new Color();
  for (let i = 0; i < N; i++) chips.setColorAt(i, tone.set(i % 9 === 4 ? "#18b4cf" : i % 11 === 6 ? AMBER : "#d9dfe4").multiplyScalar(0.75 + noise(i) * 0.3));
  chips.frustumCulled = false;
  sky.add(chips);
  const pull = group(world);
  pull.add(box(1.75, 1.12, 0.07, matte(PAPER, 0.8), undefined, 0.07), print(1.3, 0.24, words("New job today", INK, "700 1px Inter", "left"), [-0.08, 0.3, 0.04]), print(1.35, 0.42, lines(3), [-0.05, -0.02, 0.04]));
  pull.add(box(0.56, 0.2, 0.04, enamel("#0e9fb8"), [-0.45, -0.38, 0.03], 0.09));
  const o = new Object3D();
  return {
    w: 8, h: 3.5, still: 4.2,
    update: (time) => {
      planet.rotation.y = time * 0.12;
      for (let i = 0; i < N; i++) {
        const lane = i % 3;
        const r = 1.85 + lane * 0.42 + noise(i) * 0.14;
        const a = (i / N) * Math.PI * 2 + time * (0.2 - lane * 0.035);
        o.position.set(Math.cos(a) * r, (noise(i + 30) - 0.5) * 0.12, Math.sin(a) * r);
        o.rotation.set((noise(i + 9) - 0.5) * 0.5, -a, (noise(i + 60) - 0.5) * 0.4);
        o.updateMatrix();
        chips.setMatrixAt(i, o.matrix);
      }
      chips.instanceMatrix.needsUpdate = true;
      const t = time % 8;
      const k = ramp(t, 0.8, 2.6) * (1 - ramp(t, 6.6, 7.8));
      pull.position.set(mix(1.9, 2.65, k), mix(1.4, 1.3, k) + Math.sin(k * Math.PI) * 0.45, mix(0.6, 3.1, k));
      pull.rotation.set(-0.05, mix(2.6, -0.2, k), mix(0.6, 0.03, k));
      pull.scale.setScalar(Math.max(0.001, mix(0.18, 1, k)));
      pull.visible = k > 0.002;
    },
  };
};

/* ── NCPL chatbot: speak or type to it; the reply comes with its source ── */
const bubble = (parent: Object3D, w: number, h: number, color: string, left: boolean) => {
  const g = group(parent);
  const s = roundRect(w, h, 0.26);
  const tail = left ? poly([[-w / 2 + 0.25, -h / 2 + 0.1], [-w / 2 + 0.75, -h / 2 + 0.1], [-w / 2 + 0.12, -h / 2 - 0.34]]) : poly([[w / 2 - 0.25, -h / 2 + 0.1], [w / 2 - 0.12, -h / 2 - 0.34], [w / 2 - 0.75, -h / 2 + 0.1]]);
  g.add(mesh(cut([s, tail], 0.14, 0.04), enamel(color)));
  return g;
};
const chatbot: Build = (world) => {
  const chrome = metal("#c9d0d6", 0.2);
  const dark = metal("#3a444e", 0.45);
  const mic = group(world, -2.75, 0, 0.1);
  mic.add(rod(0.8, 0.14, dark, [0, 0.07, 0]), rod(0.07, 0.95, chrome, [0, 0.6, 0]));
  const head = group(mic, 0, 1.75, 0);
  head.rotation.set(-0.12, 0.3, 0);
  const shell = cut(roundRect(1.15, 1.65, 0.55), 0.5, 0.09);
  shell.translate(0, 0, -0.25);
  head.add(mesh(shell, chrome));
  for (let i = 0; i < 7; i++) if (i !== 3) head.add(box(0.95 - Math.abs(i - 3) * 0.09, 0.085, 0.1, dark, [0, (i - 3) * 0.2, 0.36], 0.04));
  const live = lamp(CYAN);
  head.add(box(1.24, 0.14, 0.72, dark, [0, 0, 0], 0.04), box(0.72, 0.05, 0.04, live, [0, 0, 0.38], 0.02));

  const ask = bubble(world, 3.1, 0.82, "#0f9fb8", true);
  ask.add(print(2.7, 0.42, words("Which course fits me?", "#fff", "600 1px Inter"), [0, 0, 0.19]));
  const reply = bubble(world, 3.7, 1.35, "#eef1f3", false);
  const rows = [3.1, 2.6, 1.7].map((w, i) => {
    const r = box(w, 0.1, 0.02, matte("#56626f"), undefined, 0.01);
    r.geometry.translate(w / 2, 0, 0);
    r.position.set(-1.55, 0.4 - i * 0.24, 0.19);
    reply.add(r);
    return r;
  });
  const source = group(reply, -0.72, -0.42, 0.19);
  source.add(box(1.66, 0.3, 0.04, enamel("#0c9c6e"), undefined, 0.13), print(1.5, 0.24, words("from the FAQs", "#fff", "600 1px Inter"), [0, 0, 0.025]));
  const dots = [0, 1, 2].map((i) => {
    const d = ball(0.09, matte("#56626f"), [-0.3 + i * 0.3, 0, 0.22]);
    reply.add(d);
    return d;
  });
  return {
    w: 8.2, h: 3.3, still: 6.2,
    update: (time) => {
      const t = time % 9;
      const out = 1 - ramp(t, 8.3, 8.8);
      glow(live, t < 1.8 ? speech(time * 1.3) * 1.2 : 0.15);
      const a = Math.max(0.001, (t < 0.9 ? 0 : settle(t, 0.9, 1.4)) * out);
      ask.scale.setScalar(a);
      ask.position.set(0.35, 2.55 + Math.sin(time * 1.3) * 0.03, 0.2);
      const b = Math.max(0.001, (t < 2.2 ? 0 : settle(t, 2.2, 2.7)) * out);
      reply.scale.setScalar(b);
      reply.position.set(1.75, 1.08 + Math.sin(time * 1.3 + 1) * 0.03, 0.75);
      const typed = t > 3.8;
      dots.forEach((d, i) => {
        d.visible = !typed;
        d.position.y = Math.max(0, Math.sin(time * 7 - i * 0.8)) * 0.13;
      });
      rows.forEach((r, i) => {
        r.visible = typed;
        r.scale.x = Math.max(0.001, ramp(t, 3.8 + i * 0.4, 4.4 + i * 0.4));
      });
      source.scale.setScalar(Math.max(0.001, t < 5.2 ? 0 : settle(t, 5.2, 5.6)));
    },
  };
};

/* ── Career Advisor: the gate checks who you are, then the steps lead up to the flag ── */
const career: Build = (world) => {
  const wood = matte("#b98b5a", 0.6);
  const gate = group(world, -2.1, 0, 0);
  const post = enamel("#e7ebef");
  gate.add(box(0.22, 1.9, 0.3, post, [0, 0.95, -0.72], 0.08), box(0.22, 1.9, 0.3, post, [0, 0.95, 0.72], 0.08), box(0.26, 0.3, 1.76, post, [0, 1.92, 0], 0.1));
  const ok = lamp(GREEN);
  gate.add(box(0.28, 0.1, 1.3, ok, [0, 1.92, 0], 0.04));
  const steps = [0, 1, 2, 3].map((i) => {
    const h = 0.4 + i * 0.42;
    const g = group(world, -0.5 + i * 1.12, 0, 0);
    g.add(box(1.06, h, 1.5, wood, [0, h / 2, 0], 0.05));
    const l = lamp(CYAN);
    g.add(box(0.7, 0.03, 0.09, l, [0, h + 0.005, 0.58], 0.01), print(0.3, 0.3, words(String(i + 1), "#3d2a17"), [0, h - 0.21, 0.756]));
    return { h, l, x: -0.5 + i * 1.12 };
  });
  const last = steps[3];
  world.add(rod(0.03, 1.35, metal("#d5dbe1", 0.2), [last.x + 0.36, last.h + 0.67, -0.35]));
  const cloth = new PlaneGeometry(0.85, 0.5, 14, 4);
  cloth.translate(0.425, 0, 0);
  const flagMat = matte("#12a37a", 0.7);
  flagMat.side = DoubleSide;
  const flag = mesh(cloth, flagMat, [last.x + 0.38, last.h + 1.08, -0.35]);
  world.add(flag);
  const rest = (cloth.attributes.position as BufferAttribute).clone();

  const pawn = group(world);
  const red = enamel("#e25b3c");
  pawn.add(rod(0.3, 0.12, red, [0, 0.06, 0], 0.26), rod(0.22, 0.5, red, [0, 0.36, 0], 0.09), ball(0.2, red, [0, 0.72, 0]));
  const stops: [number, number][] = [[-3.6, 0], [-2.65, 0], [-1.5, 0], ...steps.map((s): [number, number] => [s.x, s.h])];
  const times = [0.6, 2.2, 3.1, 3.9, 4.7, 5.5];
  return {
    w: 8.6, h: 3.7, y: 1.35, yaw: 0.42, still: 4.6,
    update: (time) => {
      const t = time % 9;
      let x = stops[0][0];
      let y = 0;
      let hop = 0;
      times.forEach((s, i) => {
        const k = ramp(t, s, s + 0.55);
        if (k > 0) {
          x = mix(stops[i][0], stops[i + 1][0], k);
          y = mix(stops[i][1], stops[i + 1][1], k);
          hop = Math.sin(k * Math.PI);
        }
      });
      const reset = ramp(t, 8.2, 8.6);
      pawn.position.set(x, y + hop * 0.34, 0);
      pawn.scale.set(1 + hop * -0.05, 1 + hop * 0.1, 1).multiplyScalar(Math.max(0.001, Math.min(1 - reset, ramp(t, 0, 0.4))));
      glow(ok, ramp(t, 1.5, 1.8) * (1 - reset));
      steps.forEach(({ l }, i) => glow(l, ramp(t, times[i + 2] + 0.45, times[i + 2] + 0.6) * (1 - reset)));
      const p = cloth.attributes.position as BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(rest.getX(i) * 6 - time * 5) * 0.09 * rest.getX(i));
      p.needsUpdate = true;
      cloth.computeVertexNormals();
    },
  };
};

/* ── NTRview Log: a tape recorder. The needle follows the voice, silence trips the amber lamp, the transcript prints ── */
const interview: Build = (world) => {
  const deck = group(world, -0.7, 0, 0);
  const lean = group(deck, 0, 0.1, 0);
  lean.rotation.x = -0.32;
  lean.add(box(4.9, 2.7, 0.75, matte("#6a4630", 0.5), [0, 1.42, -0.12], 0.12), box(4.55, 2.38, 0.08, metal("#aab2ba", 0.38), [0, 1.42, 0.27], 0.05));
  const reels = [-1.18, 1.18].map((x, n) => {
    const r = group(lean, x, 1.75, 0.38);
    const tape = rod(n ? 0.5 : 0.62, 0.1, matte("#3a2016", 0.45), [0, 0, 0]);
    tape.rotation.x = Math.PI / 2;
    const plate = rod(0.74, 0.03, glass("#e8f4f8", 0.3), [0, 0, 0.075]);
    plate.rotation.x = Math.PI / 2;
    r.add(tape, plate, ring(0.74, 0.025, metal("#dfe5ea", 0.18), [0, 0, 0.08]));
    const hub = rod(0.17, 0.12, metal("#e5eaee", 0.15), [0, 0, 0.06]);
    hub.rotation.x = Math.PI / 2;
    r.add(hub);
    for (let i = 0; i < 3; i++) {
      const s = box(0.13, 0.5, 0.03, metal("#dfe5ea", 0.18), undefined, 0.01);
      const a = (i / 3) * Math.PI * 2;
      s.position.set(Math.sin(a) * 0.42, Math.cos(a) * 0.42, 0.095);
      s.rotation.z = -a;
      r.add(s);
    }
    return r;
  });
  lean.add(box(0.5, 0.3, 0.18, enamel("#20272f"), [0, 1.0, 0.38], 0.05));
  const meter = group(lean, 1.18, 0.62, 0.33);
  meter.add(box(1.25, 0.6, 0.06, matte("#f2dfae", 0.6), undefined, 0.05), print(1.15, 0.52, (c, w, h) => {
    c.lineWidth = h * 0.035;
    c.strokeStyle = INK;
    c.beginPath();
    c.arc(w / 2, h * 1.25, h * 0.98, -2.35, -1.25);
    c.stroke();
    c.strokeStyle = "#c8321f";
    c.lineWidth = h * 0.07;
    c.beginPath();
    c.arc(w / 2, h * 1.25, h * 0.98, -1.25, -0.8);
    c.stroke();
  }, [0, 0, 0.032]));
  const needle = group(meter, 0, -0.27, 0.05);
  needle.add(box(0.02, 0.46, 0.012, matte("#111"), [0, 0.23, 0], 0));
  const rec = lamp("#ff3b30");
  const quiet = lamp(AMBER);
  lean.add(ball(0.09, rec, [-1.9, 0.62, 0.33]), ball(0.09, quiet, [-1.5, 0.62, 0.33]));
  for (let i = 0; i < 3; i++) lean.add(box(0.3, 0.3, 0.16, enamel(i ? "#20272f" : "#b83227"), [-1 + i * 0.38, 0.6, 0.36], 0.05));

  const slip = group(world, 3.1, 0, 0.35);
  slip.add(box(1.75, 0.5, 0.95, enamel("#232c37"), [0, 0.25, 0], 0.1));
  const strip = group(slip);
  strip.add(box(1.25, 2.1, 0.02, matte(PAPER, 0.9), undefined, 0.008), print(1, 1.15, lines(8), [0, 0.32, 0.012]));
  const checks = [0, 1, 2].map((i) => {
    const b = box(0.94, 0.09, 0.02, enamel("#0c9c6e"), undefined, 0.02);
    b.geometry.translate(0.47, 0, 0);
    b.position.set(-0.47, -0.4 - i * 0.16, 0.02);
    strip.add(b);
    return b;
  });
  let spin = 0;
  let before = 0;
  return {
    w: 7.9, h: 3.3, still: 7.4,
    update: (time) => {
      const t = time % 10;
      const silent = ramp(t, 3, 3.2) * (1 - ramp(t, 4.6, 4.8));
      const on = 1 - silent;
      const dt = Math.max(0, Math.min(0.1, time - before));
      before = time;
      spin += dt * on * 1.7;
      reels.forEach((r, i) => (r.rotation.z = -spin * (i ? 1.15 : 1)));
      needle.rotation.z = mix(0.78, -0.62, clamp(speech(time * 1.1) * on));
      glow(rec, on * (0.75 + 0.25 * Math.sin(time * 4)));
      glow(quiet, silent * (0.6 + 0.4 * Math.sin(time * 12)));
      const out = ramp(t, 0.6, 3) * 0.45 + ramp(t, 4.9, 6.6) * 0.55;
      strip.position.set(0, mix(-0.75, 1.32, out) - ramp(t, 9.2, 9.8) * 2.1, -0.02);
      strip.rotation.x = -0.1;
      strip.visible = t > 0.5 && t < 9.7;
      checks.forEach((c, i) => (c.scale.x = Math.max(0.001, [0.95, 0.7, 0.85][i] * ramp(t, 6.4 + i * 0.25, 7 + i * 0.25))));
    },
  };
};

/* ── Pulse Celebrations v2: the new screen comes together over its new database, then the party starts ── */
const pulse: Build = (world) => {
  const old = group(world, -3.05, 0, 0.35);
  const card = matte("#9aa3ac", 0.9);
  const v1 = group(old, 0, 1.05, 0);
  v1.rotation.set(-0.2, 0.32, 0);
  v1.add(box(1.15, 2.05, 0.1, card, undefined, 0.12), box(0.95, 1.7, 0.02, matte("#c6ccd2"), [0, 0, 0.055], 0.01));
  for (let i = 0; i < 4; i++) v1.add(box(0.75, 0.24, 0.02, matte("#a7afb7"), [0, 0.45 - i * 0.36, 0.07], 0.01));
  v1.add(print(0.4, 0.2, words("v1", "#5b6670"), [0, 0.7, 0.07]));

  const phone = group(world, 0.1, 1.62, 0.3);
  phone.rotation.set(-0.1, 0.42, 0);
  phone.add(box(1.6, 2.95, 0.16, metal("#2b343d", 0.35), undefined, 0.2), box(1.46, 2.8, 0.03, matte("#0b1a22", 0.4), [0, 0, 0.075], 0.02));
  const part = (w: number, h: number, color: string, x: number, y: number) => {
    const m = box(w, h, 0.07, enamel(color), [x, y, 0], 0.07);
    phone.add(m);
    return { m, x, y };
  };
  const parts = [part(1.22, 0.78, "#12a9c4", 0, 0.82), part(0.56, 0.56, "#f0b23a", -0.33, 0.04), part(0.56, 0.56, "#e2674a", 0.33, 0.04), part(1.22, 0.3, "#eef1f3", 0, -0.55), part(1.22, 0.3, "#0fa277", 0, -1)];
  // a cake on the hero tile
  const cake = group(parts[0].m, 0, -0.12, 0.05);
  const cream = enamel("#fdf3e3");
  const flame = lamp("#ffb347");
  cake.add(box(0.56, 0.22, 0.1, cream, [0, 0, 0], 0.05), box(0.38, 0.16, 0.1, enamel("#e2674a"), [0, 0.18, 0], 0.04), box(0.03, 0.14, 0.03, cream, [0, 0.32, 0], 0.01), ball(0.035, flame, [0, 0.42, 0]));

  const db = group(world, 2.95, 0, 0.1);
  const discs = [0, 1, 2].map((i) => {
    const l = lamp(GREEN);
    const g = group(db, 0, 0.36 + i * 0.66, 0);
    g.add(rod(0.86, 0.5, metal("#56616c", 0.38), [0, 0, 0]), rod(0.87, 0.06, l, [0, 0.08, 0]));
    return { g, l };
  });
  const cable = new CatmullRomCurve3([new Vector3(2.2, 0.35, 0.4), new Vector3(1.6, 0.06, 0.9), new Vector3(0.8, 0.06, 0.7), new Vector3(0.15, 0.2, 0.3)]);
  world.add(mesh(new TubeGeometry(cable, 40, 0.045, 10), matte("#1a2129", 0.5)));
  const bits = [0, 1, 2].map(() => {
    const b = ball(0.075, lamp(GREEN));
    glow(b.material as MeshStandardMaterial, 1);
    world.add(b);
    return b;
  });
  const N = 90;
  const paper = new InstancedMesh(new PlaneGeometry(0.1, 0.06), new MeshStandardMaterial({ roughness: 0.6, side: DoubleSide }), N);
  const tone = new Color();
  for (let i = 0; i < N; i++) paper.setColorAt(i, tone.set([CYAN, "#ffcf5c", "#ff7a59", "#f4f4f4", GREEN][i % 5]));
  paper.frustumCulled = false;
  world.add(paper);
  const m4 = new Matrix4();
  const q = new Quaternion();
  const one = new Vector3(1, 1, 1);
  return {
    w: 8.2, h: 3.5, still: 5.35,
    update: (time) => {
      const t = time % 10;
      const away = ramp(t, 9.2, 9.9);
      parts.forEach(({ m, x, y }, i) => {
        const k = clamp((t < 1 + i * 0.4 ? 0 : settle(t, 1 + i * 0.4, 1.8 + i * 0.4)) - away);
        m.position.set(x * mix(1.7, 1, k), y * mix(1.15, 1, k), mix(1.5 + i * 0.1, 0.12, k));
        m.scale.setScalar(Math.max(0.001, ramp(t, 0.5 + i * 0.4, 1.1 + i * 0.4) * (1 - away)));
      });
      glow(flame, 0.8 + 0.4 * Math.sin(time * 17), 2.5);
      discs.forEach(({ l }, i) => glow(l, 0.25 + 0.75 * clamp(Math.sin(time * 2.4 - i * 0.9))));
      bits.forEach((b, i) => b.position.copy(cable.getPoint((time * 0.4 + i / 3) % 1)).add(new Vector3(0, 0.05, 0)));
      const s = t - 4;
      for (let i = 0; i < N; i++) {
        const life = clamp(s / 0.1) * (1 - ramp(s, 3.4, 4.6));
        const a = noise(i) * Math.PI * 2;
        const v = 0.9 + noise(i + 50) * 1.7;
        const d = 1 - Math.exp(-Math.max(0, s) * 1.6);
        const y = 2.7 + d * (1.1 + noise(i + 9) * 1.1) - Math.max(0, s - 0.35) * (0.62 + noise(i + 4) * 0.35);
        q.setFromAxisAngle(new Vector3(noise(i + 1) - 0.5, noise(i + 2) - 0.5, noise(i + 3) - 0.5).normalize(), time * (2 + noise(i) * 5) + i);
        m4.compose(new Vector3(0.1 + Math.cos(a) * d * v, Math.max(0.03, y), 0.7 + Math.sin(a) * d * v * 0.6), q, one.clone().multiplyScalar(Math.max(0.0001, life)));
        paper.setMatrixAt(i, m4);
      }
      paper.instanceMatrix.needsUpdate = true;
    },
  };
};

/* ── Xencomedical: the work goes in the box, the box is closed on day two, the client stamps it ── */
const delivery: Build = (world) => {
  const kraft = matte("#b88a57", 0.9);
  const inside = matte("#8f6a41", 0.95);
  const g = group(world, -0.2, 0, 0);
  const [W, H, D, T] = [2.7, 1.45, 1.9, 0.06];
  g.add(box(W, T, D, inside, [0, T / 2, 0], 0), box(W, H, T, kraft, [0, H / 2, D / 2], 0.01), box(W, H, T, kraft, [0, H / 2, -D / 2], 0.01), box(T, H, D, kraft, [W / 2, H / 2, 0], 0.01), box(T, H, D, kraft, [-W / 2, H / 2, 0], 0.01));
  const flap = (z: number) => {
    const hinge = group(g, 0, H, (z * D) / 2);
    hinge.add(box(W, 0.04, D / 2, kraft, [0, 0, (-z * D) / 4], 0.01));
    return hinge;
  };
  const front = flap(1);
  const rear = flap(-1);
  const tape = box(W * 0.99, 0.012, 0.34, matte("#d9c39a", 0.4), undefined, 0);
  tape.geometry.translate((W * 0.99) / 2, 0, 0);
  tape.position.set((-W * 0.99) / 2, H + 0.045, 0);
  g.add(tape, print(1.5, 0.34, words("Xencomedical", "#4a3115"), [0, 0.6, D / 2 + 0.04]));

  // the delivered site: a browser window with a medical cross
  const site = group(g);
  site.add(box(1.9, 1.25, 0.1, enamel("#eef1f3"), undefined, 0.09), box(1.9, 0.2, 0.11, enamel("#2b3641"), [0, 0.54, 0], 0.07), print(1, 0.55, lines(4), [0.33, -0.12, 0.055]));
  const red = enamel("#17a58a");
  site.add(box(0.42, 0.14, 0.05, red, [-0.55, -0.1, 0.06], 0.03), box(0.14, 0.42, 0.05, red, [-0.55, -0.1, 0.06], 0.03));

  const cal = group(world, -3.15, 0, 0.35);
  cal.rotation.y = 0.35;
  cal.add(box(1.45, 1.55, 0.12, matte("#e9ecef"), [0, 0.86, 0], 0.06), box(1.45, 0.34, 0.14, enamel("#c9422f"), [0, 1.48, 0], 0.05), box(1.5, 0.1, 0.7, matte("#2a333c"), [0, 0.05, 0], 0.03));
  const day = (n: number) => {
    const leaf = group(cal, 0, 1.3, 0.075);
    leaf.add(box(1.34, 1.1, 0.012, matte("#fbfbf8"), [0, -0.56, 0], 0), print(1.1, 0.95, words(String(n)), [0, -0.56, 0.01]));
    return leaf;
  };
  const two = day(2);
  two.position.z = 0.062;
  const one = day(1);
  cal.add(print(0.8, 0.24, words("Day", "#fff"), [0, 1.48, 0.075]));

  const stamp = group(world);
  const handle = matte("#5a3420", 0.4);
  stamp.add(box(1.75, 0.14, 0.8, matte("#15191d"), [0, 0.07, 0], 0.03), rod(0.12, 0.6, handle, [0, 0.42, 0], 0.09), ball(0.2, handle, [0, 0.8, 0]));
  const mark = print(1.75, 0.8, (c, w, h) => {
    c.strokeStyle = "#0a8a5f";
    c.lineWidth = h * 0.07;
    c.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
    words("APPROVED", "#0a8a5f")(c, w, h);
  }, [0, 0, 0]);
  const spot = group(g, 0.35, H + 0.065, 0.12);
  spot.rotation.y = 0.14;
  mark.rotation.x = -Math.PI / 2;
  spot.add(mark);
  return {
    w: 7.4, h: 3.3, y: 0.95, pitch: 0.62, still: 7.6,
    update: (time) => {
      const t = time % 10;
      const open = ramp(t, 9.2, 9.8);
      const drop = ramp(t, 0.5, 1.9);
      site.position.set(0, mix(3.1, 0.78, drop * drop), 0);
      site.rotation.set(-0.12, Math.sin(time) * 0.12 * (1 - drop), 0);
      site.scale.setScalar(Math.max(0.001, ramp(t, 0, 0.4)));
      const shut = (a: number) => Math.min(ramp(t, a, a + 0.7), 1 - open);
      rear.rotation.x = mix(-2.2, 0, shut(3.4));
      front.rotation.x = mix(2.2, 0, shut(3.8));
      front.position.y = H + 0.02;
      tape.scale.x = Math.max(0.001, ramp(t, 4.6, 5.3) * (1 - open));
      one.rotation.x = -ramp(t, 2.3, 3) * 2.9 * (1 - open);
      one.visible = one.rotation.x > -2.75;
      const hit = ramp(t, 5.6, 6.1);
      const up = ramp(t, 6.25, 6.9);
      stamp.position.set(mix(3.1, 0.35, hit) + up * 2.75, mix(0.02, H + 0.08, hit) + Math.sin(hit * Math.PI) * 1.2 - up * (H + 0.06) + Math.sin(up * Math.PI) * 1.2, mix(0.6, 0.02, hit) + up * 0.58);
      mark.visible = t > 6.15 && t < 9.2;
    },
  };
};

export const SCENES: Record<VisualKind, Build> = { rag, agents, mt, lipsync, galaxy, devtools, chatbot, career, interview, pulse, delivery };
