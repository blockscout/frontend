// SPDX-License-Identifier: LicenseRef-Blockscout

// Snow on a single <canvas>. Ported 1:1 from the handoff (newyear-decor.js, class Snow):
// speeds, phases and order must stay as is. Added: destroy() that disconnects observers.

type Layer = {
  readonly n: number;
  readonly d: ReadonlyArray<number>;
  readonly v: readonly [ number, number ];
  readonly a: readonly [ number, number ];
  readonly sway: number;
  readonly glow?: number;
  readonly blur?: number;
};

type Flake = {
  li: number;
  x: number;
  y: number;
  r: number;
  vy: number;
  ph: number;
  a: number;
};

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

// depth layers: far = small, dim, slow; focus = crisp 8px with a halo; near = huge, blurred, fast
const LAYERS: ReadonlyArray<Layer> = [
  { n: 28, d: [ 4 ], v: [ 8, 16 ], a: [ 0.28, 0.48 ], sway: 4 },
  { n: 12, d: [ 8 ], v: [ 24, 36 ], a: [ 0.8, 0.96 ], sway: 8, glow: 1 },
  { n: 6, d: [ 32, 48, 64 ], v: [ 64, 104 ], a: [ 0.28, 0.5 ], sway: 16, blur: 1 },
];

export class Snow {
  private c: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private running = false;
  private visible = true;
  private flakes: Array<Flake> = [];
  private w = 0;
  private h = 0;
  private last = 0;
  private raf = 0;
  private rm: boolean;
  private mq: MediaQueryList;
  private ro: ResizeObserver;
  private io: IntersectionObserver;

  constructor(canvas: HTMLCanvasElement) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
    // reduced motion is read only from the system setting
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.rm = this.mq.matches;

    const parent = canvas.parentElement as HTMLElement;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(parent);
    this.io = new IntersectionObserver((es) => {
      this.visible = es[0].isIntersecting;
      this.sync();
    });
    this.io.observe(parent);

    this.mq.addEventListener('change', this.onMq);
    document.addEventListener('visibilitychange', this.onVisibility);

    this.sync();
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    this.mq.removeEventListener('change', this.onMq);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private onMq = () => {
    this.rm = this.mq.matches;
    this.sync();
  };

  private onVisibility = () => {
    this.sync();
  };

  private resize() {
    const r = this.c.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = r.width;
    this.h = r.height;
    this.c.width = Math.round(r.width * dpr);
    this.c.height = Math.round(r.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const k = this.w < 768 ? 0.5 : 1;
    this.flakes = [];
    LAYERS.forEach((L, li) => {
      for (let i = 0; i < Math.round(L.n * k); i++) this.flakes.push(this.make(li, true));
    });
    if (!this.running) this.draw();
  }

  private make(li: number, anywhere: boolean): Flake {
    const L = LAYERS[li];
    const d = L.d[(Math.random() * L.d.length) | 0];
    return {
      li,
      x: rnd(0, this.w),
      y: anywhere ? rnd(-d, this.h) : -d,
      r: d / 2,
      vy: rnd(L.v[0], L.v[1]),
      ph: rnd(0, Math.PI * 2),
      a: rnd(L.a[0], L.a[1]),
    };
  }

  private step(t: number) {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    for (const f of this.flakes) {
      f.y += f.vy * dt;
      f.x += Math.sin(t / 1600 + f.ph) * LAYERS[f.li].sway * dt;
      if (f.y - f.r > this.h) Object.assign(f, this.make(f.li, false));
      if (f.x < -f.r) f.x = this.w + f.r; else if (f.x > this.w + f.r) f.x = -f.r;
    }
    this.draw();
  }

  private draw() {
    const { ctx } = this;
    if (!this.w) return;
    ctx.clearRect(0, 0, this.w, this.h);
    const k = this.rm ? 0.64 : 1;
    for (const f of this.flakes) { // flakes are ordered far → focus → near
      const a = f.a * k;
      const L = LAYERS[f.li];
      if (L.blur) { // near: out of focus, a soft bokeh disc
        const g = ctx.createRadialGradient(f.x, f.y, f.r * 0.2, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(255,255,255,${ a })`);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (L.glow) { // in focus: a crisp flake with a faint halo
          const g = ctx.createRadialGradient(f.x, f.y, f.r, f.x, f.y, f.r * 2.5);
          g.addColorStop(0, `rgba(255,255,255,${ a * 0.32 })`);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = `rgba(255,255,255,${ a })`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private sync() {
    const run = !this.rm && this.visible && !document.hidden;
    if (run && !this.running) {
      this.running = true;
      this.last = performance.now();
      const loop = (t: number) => {
        if (!this.running) return;
        this.step(t);
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    } else if (!run && this.running) {
      this.running = false;
      cancelAnimationFrame(this.raf);
    }
    if (!this.running) this.draw(); // reduced motion = one static frame
  }
}
