/** Small building blocks shared by the project scenes: shapes, materials, painted labels, timing. */
import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, ExtrudeGeometry, Mesh, MeshPhysicalMaterial,
  MeshStandardMaterial, PlaneGeometry, Shape, SphereGeometry, SRGBColorSpace, TorusGeometry, type Material,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const CYAN = "#22d3ee";
export const GREEN = "#10b981";
export const AMBER = "#f5b63a";
export const PAPER = "#f1ece0";
export const INK = "#1b2430";

export const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** 0 → 1 between seconds a and b, eased at both ends. */
export const ramp = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
/** Like ramp, but lands with a small overshoot, the way a set-down object settles. */
export const settle = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a)) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const matte = (color: string, roughness = 0.85) => new MeshStandardMaterial({ color, roughness });
export const metal = (color = "#aab4bf", roughness = 0.32) => new MeshStandardMaterial({ color, roughness, metalness: 0.92 });
export const enamel = (color: string) => new MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.25 });
export const glass = (color = "#cfefff", opacity = 0.13) =>
  new MeshPhysicalMaterial({ color, roughness: 0.06, transparent: true, opacity, clearcoat: 1, depthWrite: false, envMapIntensity: 2.4 });
/** A lamp: `glow(lamp, 0..1)` turns it on. */
export const lamp = (color: string) => new MeshStandardMaterial({ color: new Color(color).multiplyScalar(0.25), emissive: color, emissiveIntensity: 0, roughness: 0.35 });
export const glow = (m: MeshStandardMaterial, k: number, power = 1) => (m.emissiveIntensity = k * power);

const place = (m: Mesh, p?: [number, number, number]) => (p ? (m.position.set(...p), m) : m);
export const mesh = (g: BufferGeometry, m: Material | Material[], p?: [number, number, number]) => place(new Mesh(g, m), p);
export const box = (w: number, h: number, d: number, m: Material, p?: [number, number, number], r = 0.05) =>
  mesh(r ? new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new BoxGeometry(w, h, d), m, p);
export const rod = (r: number, h: number, m: Material, p?: [number, number, number], top = r) => mesh(new CylinderGeometry(top, r, h, 40), m, p);
export const ball = (r: number, m: Material, p?: [number, number, number]) => mesh(new SphereGeometry(r, 32, 24), m, p);
export const ring = (r: number, tube: number, m: Material, p?: [number, number, number]) => mesh(new TorusGeometry(r, tube, 14, 56), m, p);

export const roundRect = (w: number, h: number, r: number) => {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r).lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h).lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return s;
};
export const cut = (s: Shape | Shape[], depth: number, bevel = 0.03) =>
  new ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 });

type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;
/** A picture painted once with canvas 2D and used as a surface. */
export const painted = (w: number, h: number, paint: Paint) => {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  // kept on the CPU: copying from a GPU canvas drops the top left corner on some Intel graphics
  paint(el.getContext("2d", { willReadFrequently: true })!, w, h);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
export const print = (w: number, h: number, paint: Paint, p?: [number, number, number], px = 256) => {
  const m = mesh(
    new PlaneGeometry(w, h),
    new MeshStandardMaterial({ map: painted(Math.round(w * px), Math.round(h * px), paint), transparent: true, roughness: 0.8, depthWrite: false }),
    p,
  );
  m.userData.shadow = false;
  return m;
};
/** One line of text, as large as fits. */
export const words = (text: string, color = INK, font = "700 1px Syne", align: CanvasTextAlign = "center"): Paint => (c, w, h) => {
  const set = (px: number) => (c.font = font.replace("1px", `${px}px`));
  let size = h * 0.72;
  set(size);
  size *= Math.min(1, (w * 0.94) / c.measureText(text).width);
  set(size);
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(text, align === "center" ? w / 2 : w * 0.02, h * 0.53);
};
/** Lines of printed text, seen from too far to read. */
export const lines = (n: number, color = "rgba(27,36,48,.62)", widths = [0.92, 0.78, 0.86, 0.55, 0.9, 0.7]): Paint => (c, w, h) => {
  c.fillStyle = color;
  const step = h / n;
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.roundRect(0, i * step + step * 0.28, w * widths[i % widths.length], step * 0.36, step * 0.18);
    c.fill();
  }
};
