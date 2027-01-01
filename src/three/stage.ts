/**
 * The 3D stage behind the project cards.
 *
 * Browsers allow only a handful of WebGL contexts, and there are eleven projects, so one hidden renderer
 * draws every scene and copies the picture onto each card's own canvas. Only cards on screen are drawn.
 * This file is loaded on demand (see ProjectVisual.tsx), so it costs nothing at first page load.
 */
import {
  Color, DirectionalLight, Fog, Group, Material, Mesh, MeshStandardMaterial, NeutralToneMapping, PCFSoftShadowMap,
  PerspectiveCamera, PlaneGeometry, PMREMGenerator, PointLight, Scene, Texture, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { VisualKind } from "../components/ProjectVisual";
import { SCENES, type Built } from "./scenes";

const BG = "#070b10";
const FOV = 26;
const PITCH = 0.3; // how far the camera looks down, in radians, unless a scene asks for more

let renderer: WebGLRenderer | null = null;
let environment: Texture | null = null;
const views = new Set<View>();
let raf = 0;
let slow = 0; // consecutive heavy frames: when it climbs, resolution drops
let quality = 1;

function getRenderer(): WebGLRenderer {
  if (renderer) return renderer;
  // software WebGL would stutter: refuse it, and the card keeps its SVG drawing
  const r = new WebGLRenderer({ antialias: true, failIfMajorPerformanceCaveat: true });
  r.toneMapping = NeutralToneMapping; // keeps the brand cyan and green from washing out
  r.toneMappingExposure = 0.92;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFSoftShadowMap;
  r.setScissorTest(true);
  const pmrem = new PMREMGenerator(r);
  environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  r.domElement.addEventListener("webglcontextlost", () => {
    for (const v of [...views]) v.lost();
    renderer = null;
    environment = null;
  });
  renderer = r;
  return r;
}

class View {
  visible = false;
  private scene = new Scene();
  private world = new Group();
  private camera = new PerspectiveCamera(FOV, 2, 0.1, 80);
  private ctx: CanvasRenderingContext2D;
  private box: Built;
  private t = 0;
  private last = 0;
  private yaw = 0;
  private pitch = 0;
  private aim = { x: 0, y: 0 };
  private drawn = false;
  private size = { w: 0, h: 0, inset: 0 };
  private watchers: (() => void)[] = [];

  constructor(
    kind: VisualKind,
    private canvas: HTMLCanvasElement,
    private still: boolean,
    private onReady: () => void,
    private onLost: () => void,
  ) {
    this.ctx = canvas.getContext("2d")!;
    const { scene, world } = this;
    scene.background = new Color(BG);
    scene.fog = new Fog(BG, 16, 34);
    scene.environment = environment;
    scene.environmentIntensity = 0.42;

    // one soft window from the upper left, a cyan edge from behind: the same light in every card
    const key = new DirectionalLight("#fff1dd", 3.1);
    key.position.set(-4.5, 8, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.radius = 5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    Object.assign(key.shadow.camera, { left: -8, right: 8, top: 6, bottom: -4, near: 1, far: 24 });
    const rim = new PointLight("#22d3ee", 22, 16);
    rim.position.set(4.5, 4.4, -4.5);
    scene.add(key, rim);

    const floor = new Mesh(new PlaneGeometry(70, 50), new MeshStandardMaterial({ color: "#0b1219", roughness: 0.7, envMapIntensity: 0.6 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    world.add(floor);

    this.box = SCENES[kind](world);
    world.traverse((o) => {
      if (o instanceof Mesh && o !== floor) {
        o.castShadow = o.userData.shadow !== false;
        o.receiveShadow = true;
      }
    });
    scene.add(world);

    const host = canvas.parentElement!;
    const resize = new ResizeObserver(() => this.measure());
    resize.observe(host);
    const seen = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      this.last = 0;
      wake();
    });
    seen.observe(host);
    this.watchers.push(() => resize.disconnect(), () => seen.disconnect());

    // the object turns a little toward the cursor
    if (!still && window.matchMedia("(hover: hover)").matches) {
      const area = (host.closest("[data-project-card]") ?? host) as HTMLElement;
      const move = (e: PointerEvent) => {
        const r = area.getBoundingClientRect();
        this.aim = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 };
      };
      const leave = () => (this.aim = { x: 0, y: 0 });
      area.addEventListener("pointermove", move);
      area.addEventListener("pointerleave", leave);
      this.watchers.push(() => {
        area.removeEventListener("pointermove", move);
        area.removeEventListener("pointerleave", leave);
      });
    }
    this.measure();
  }

  private measure() {
    const host = this.canvas.parentElement!;
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    // the card's own padding marks the strip its label uses: keep the object out of it
    const inset = parseFloat(getComputedStyle(host).paddingTop) || 0;
    this.size = { w, h, inset };
    this.drawn = false;
    const cam = this.camera;
    cam.aspect = w / h;
    const free = (h - inset) / h;
    const half = Math.tan((FOV * Math.PI) / 360);
    const dist = Math.max(this.box.h / 2 / (half * free), this.box.w / 2 / (half * cam.aspect)) * 1.12 + 1;
    const cy = this.box.y ?? this.box.h * 0.46;
    const pitch = this.box.pitch ?? PITCH;
    cam.position.set(0, cy + Math.sin(pitch) * dist, Math.cos(pitch) * dist);
    cam.lookAt(0, cy, 0);
    cam.setViewOffset(w, h, 0, -inset / 2, w, h);
    const fog = this.scene.fog as Fog;
    fog.near = dist + 2;
    fog.far = dist + 15;
    wake();
  }

  /** Lets the graphics card build its programs in the background, so the page never freezes for the first frame. */
  async prepare(r: WebGLRenderer) {
    this.box.update(this.box.still); // the parts hidden at the start need their programs too
    await r.compileAsync(this.scene, this.camera);
  }

  /** Draws one frame; returns false when there was nothing to do. */
  draw(r: WebGLRenderer, now: number): boolean {
    if (!this.size.w || (this.still && this.drawn)) return false;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    this.t += dt;
    const t = this.still ? this.box.still : this.t + this.box.still * 0.35;
    this.yaw += (this.aim.x * 0.34 - this.yaw) * Math.min(1, dt * 5);
    this.pitch += (this.aim.y * 0.09 - this.pitch) * Math.min(1, dt * 5);
    this.world.rotation.set(this.pitch, this.yaw + (this.still ? -0.12 : Math.sin(this.t * 0.4) * 0.1 - 0.08) + (this.box.yaw ?? 0), 0);
    this.box.update(t);

    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.75 : 2) * quality;
    const w = Math.round(this.size.w * dpr);
    const h = Math.round(this.size.h * dpr);
    const gl = r.domElement;
    if (gl.width < w || gl.height < h) r.setSize(Math.max(gl.width, w), Math.max(gl.height, h), false);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    r.setViewport(0, 0, w, h);
    r.setScissor(0, 0, w, h);
    r.render(this.scene, this.camera);
    this.ctx.drawImage(gl, 0, gl.height - h, w, h, 0, 0, w, h);
    if (!this.drawn) {
      this.drawn = true;
      this.onReady();
    }
    return true;
  }

  /** Cards behind an open case study are covered by it, so they rest. */
  covered(modal: Element | null) {
    return !!modal && !this.canvas.closest("[data-detail-modal]");
  }

  lost() {
    this.dispose();
    this.onLost();
  }

  dispose() {
    views.delete(this);
    this.watchers.forEach((stop) => stop());
    this.watchers = [];
    this.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as Material[]) {
        for (const v of Object.values(m)) if (v instanceof Texture && v !== environment) v.dispose();
        m.dispose();
      }
    });
  }
}

function frame(now: number) {
  raf = 0;
  if (!renderer) return;
  const modal = document.querySelector("[data-detail-modal]");
  const start = performance.now();
  let busy = false;
  for (const v of views) if (v.visible && !v.covered(modal)) busy = v.draw(renderer, now) || busy;
  // a frame that takes long to prepare again and again means a weak device: draw fewer pixels
  slow = performance.now() - start > 18 ? slow + 1 : 0;
  if (slow > 20 && quality > 0.5) {
    quality *= 0.75;
    slow = 0;
  }
  if (busy || (modal && views.size)) wake();
}

function wake() {
  if (!raf && !document.hidden && [...views].some((v) => v.visible)) raf = requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange", wake);

/** Puts a project's 3D scene on a canvas. Throws when the device has no usable WebGL. */
export async function mountScene(
  kind: VisualKind,
  canvas: HTMLCanvasElement,
  opts: { still: boolean; onReady: () => void; onLost: () => void },
): Promise<() => void> {
  getRenderer();
  // the labels are painted into textures once, so their fonts must be there first
  await Promise.allSettled([document.fonts.load("700 40px Syne"), document.fonts.load("600 40px Inter")]);
  const r = getRenderer();
  const view = new View(kind, canvas, opts.still, opts.onReady, opts.onLost);
  await view.prepare(r);
  views.add(view);
  wake();
  return () => view.dispose();
}
