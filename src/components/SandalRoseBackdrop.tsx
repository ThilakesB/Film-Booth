import { useEffect, useRef } from 'react';

const CFG = {
  palette: {
    flower: '#E4002B', // rose petals
    stem: '#0F5132',   // stems, leaves, thorns, butterfly body
    line: '#FFC2C2',   // rose swirl lines
    wing: '#FFFFFF',   // butterfly wings
    vein: '#FFE9A8',   // leaf veins matching sandal background
  },
  opacity: 0.92,
  density: 0.95,
  size: 0.2,
  butterflies: 3,
  boil: true,
  interactive: true,
  clickSpawn: true,
};

interface StemEl {
  t: 'stem';
  id: number;
  pts: [number, number][];
  segs: { u0: number; u1: number; layer: number }[];
  d0: number;
  dur: number;
  w: number;
  thorns: { u: number; s: number }[];
}

interface LeafEl {
  t: 'leaf';
  id: number;
  x: number;
  y: number;
  a: number;
  L: number;
  bend: number;
  layer: number;
  d0: number;
}

interface RoseEl {
  t: 'rose';
  id: number;
  x: number;
  y: number;
  R: number;
  rot: number;
  ph1: number;
  ph2: number;
  turns: number;
  layer: number;
  d0: number;
  face?: [number, number];
}

type GardenEl = StemEl | LeafEl | RoseEl;

interface Plant {
  id: number;
  x: number;
  y: number;
  S: number;
  w: number;
  ws: number;
  wi: number;
  prev: Plant | null;
  lean: [number, number];
  birth: number;
  els: GardenEl[];
}

interface Fly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  st: 'fly' | 'sit' | 'wander' | 'leave';
  pid: number | null;
  hx: number;
  hy: number;
  t0: number;
  ph: number;
  sz: number;
  seed: number;
  ang: number;
  open: number;
  until?: number;
  ex?: number;
  ey?: number;
}

export function SandalRoseBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const g = cv.getContext('2d');
    if (!g) return;

    const reduce =
      typeof window !== 'undefined' &&
      Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const boil = CFG.boil && !reduce;
    const cc = CFG.palette;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let gW = 0;
    let gH = 0;
    let S = 100;
    let plants: Plant[] = [];
    let flies: Fly[] = [];
    let perch: { id: number; x: number; y: number; R: number }[] = [];
    let uid = 1;
    let mx: number | null = null;
    let my: number | null = null;
    let raf = 0;
    let spawnT = 0;
    let lastFlyT = 0;
    let rt = 0;

    const h = (n: number) => {
      const x = Math.sin(n) * 43758.5453;
      return x - Math.floor(x);
    };
    const spr = (t: number, k = 7, w = 16) =>
      t <= 0 ? 0 : 1 - Math.exp(-t * k) * Math.cos(t * w);
    const eo = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
    const rng = (seed: number) => {
      let s = seed | 0;
      return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const bez = (a: number[], b: number[], c: number[], d: number[], n: number): [number, number][] => {
      const P: [number, number][] = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const u = 1 - t;
        P.push([
          u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
          u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1],
        ]);
      }
      return P;
    };
    const at = (P: [number, number][], u: number): [[number, number], number] => {
      const n = P.length;
      const i = Math.min(n - 2, Math.max(1, Math.round(u * (n - 1))));
      return [P[i], Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0])];
    };
    const jit = (id: number, f: number, amp: number): [number, number, number] =>
      amp
        ? [
            (h(id * 1.37 + f * 7.13) * 2 - 1) * amp,
            (h(id * 2.71 + f * 3.11) * 2 - 1) * amp,
            (h(id * 5.3 + f * 1.7) * 2 - 1) * 0.035,
          ]
        : [0, 0, 0];

    const drawPath = (c: CanvasRenderingContext2D, p: [number, number][], closed: boolean) => {
      const n = p.length;
      if (n < 2) return;
      const m = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (closed) {
        const s = m(p[n - 1], p[0]);
        c.moveTo(s[0], s[1]);
        for (let i = 0; i < n; i++) {
          const q = m(p[i], p[(i + 1) % n]);
          c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
        }
        c.closePath();
      } else {
        c.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < n - 1; i++) {
          const q = m(p[i], p[i + 1]);
          c.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
        }
        c.lineTo(p[n - 1][0], p[n - 1][1]);
      }
    };

    const B = {
      fill: (p: [number, number][], col: string) => {
        g.beginPath();
        drawPath(g, p, true);
        g.fillStyle = col;
        g.fill();
      },
      stroke: (p: [number, number][], col: string, w: number) => {
        g.beginPath();
        drawPath(g, p, false);
        g.strokeStyle = col;
        g.lineWidth = w;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.stroke();
      },
    };

    const vine = (
      base: [number, number],
      dir: number,
      len: number,
      amp: number,
      waves: number,
      ph: number,
      bend: number,
      n = 40
    ): [number, number][] => {
      const P: [number, number][] = [[base[0], base[1]]];
      const step = len / n;
      let x = base[0];
      let y = base[1];
      for (let i = 1; i <= n; i++) {
        const u = i / n;
        const a = dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, u * 3);
        x += Math.cos(a) * step;
        y += Math.sin(a) * step;
        P.push([x, y]);
      }
      return P;
    };

    const curl = (P: [number, number][], sign: number, rad: number) => {
      const n = P.length;
      const e = P[n - 1];
      const a = Math.atan2(e[1] - P[n - 2][1], e[0] - P[n - 2][0]);
      const c = [e[0] - Math.sin(a) * sign * rad, e[1] + Math.cos(a) * sign * rad];
      const a0 = Math.atan2(e[1] - c[1], e[0] - c[0]);
      for (let i = 1; i <= 14; i++) {
        const u = i / 14;
        const t = a0 + sign * u * Math.PI * 1.6;
        const rr = rad * (1 - 0.5 * u);
        P.push([c[0] + Math.cos(t) * rr, c[1] + Math.sin(t) * rr]);
      }
      return P;
    };

    const weave = (r: () => number, startLayer: number) => {
      const cuts: number[] = [];
      const nc = 1 + Math.floor(r() * 3);
      for (let i = 0; i < nc; i++) cuts.push(0.15 + r() * 0.7);
      cuts.sort((a, b) => a - b);
      const segs: { u0: number; u1: number; layer: number }[] = [];
      let u0 = 0;
      let layer = startLayer;
      for (const c of cuts) {
        if (c <= u0) continue;
        segs.push({ u0, u1: c, layer });
        if (r() < 0.3) u0 = Math.min(0.98, c + 0.02 + r() * 0.03);
        else u0 = c;
        layer = 1 - layer;
      }
      segs.push({ u0, u1: 1, layer });
      return segs;
    };

    const layerAt = (segs: { u0: number; u1: number; layer: number }[], u: number) => {
      for (const s of segs) if (u >= s.u0 && u <= s.u1) return s.layer;
      return segs[segs.length - 1].layer;
    };

    const wordParams = (ws: number) => {
      const r = rng(ws * 7 + 13);
      const dens = CFG.density;
      return {
        roseP: 0.3 + r() * 0.3,
        leafy: (0.6 + r() * 0.8) * dens,
        dens,
        lean: (r() - 0.5) * 0.6,
        big: 0.85 + r() * 0.45,
        curvy: 0.8 + r() * 0.6,
        bridgeP: Math.min(0.95, (0.45 + r() * 0.35) * dens),
        w: 0.62,
      };
    };

    const grow = (
      r: () => number,
      E: GardenEl[],
      nid: () => number,
      p: ReturnType<typeof wordParams>,
      o: {
        base?: [number, number];
        dir?: number;
        len?: number;
        pts?: [number, number][];
        d0: number;
        depth?: number;
        layer0?: number;
        tip?: string | null;
      }
    ) => {
      const tip = o.tip || (r() < p.roseP ? 'rose' : r() < 0.45 ? 'fan' : r() < 0.6 ? 'leaf' : 'curl');
      let P =
        o.pts ||
        vine(
          o.base!,
          o.dir!,
          o.len!,
          (0.35 + r() * 0.45) * p.curvy,
          1 + r() * 1.6,
          r() * 6.28,
          (r() - 0.5) * 1.2,
          40
        );
      if (tip === 'curl') P = curl(P, r() < 0.5 ? -1 : 1, 0.05 + r() * 0.05);
      const segs = weave(r, o.layer0 != null ? o.layer0 : r() < 0.5 ? 0 : 1);
      const dur = Math.max(320, (o.len || 0.8) * 620);
      const thorns: { u: number; s: number }[] = [];
      const nt = Math.floor(r() * 2.5);
      for (let i = 0; i < nt; i++) thorns.push({ u: 0.15 + r() * 0.65, s: r() < 0.5 ? -1 : 1 });
      E.push({ t: 'stem', id: nid(), pts: P, segs, d0: o.d0, dur, w: o.depth ? 0.82 : 1, thorns });
      const nl = Math.floor(r() * 2.8 * p.leafy);
      let sd = r() < 0.5 ? -1 : 1;
      for (let i = 0; i < nl; i++) {
        const u = 0.25 + r() * 0.6;
        const [q, a] = at(P, u);
        sd = -sd;
        E.push({
          t: 'leaf',
          id: nid(),
          x: q[0],
          y: q[1],
          a: a + sd * (0.55 + r() * 0.5),
          L: (0.14 + r() * 0.2) * (o.depth ? 0.8 : 1),
          bend: (r() - 0.5) * 1.2,
          layer: layerAt(segs, u),
          d0: o.d0 + dur * u,
        });
      }
      const [tp, ta] = at(P, 1);
      const td = o.d0 + dur * 0.8;
      const tl = layerAt(segs, 1);
      if (tip === 'rose') {
        const R = (0.13 + r() * 0.15) * p.big * (o.depth ? 0.75 : 1);
        const layer = r() < 0.6 ? 1 : tl;
        E.push({
          t: 'rose',
          id: nid(),
          x: tp[0],
          y: tp[1],
          R,
          rot: (r() - 0.5) * 1.0,
          ph1: r() * 6.28,
          ph2: r() * 6.28,
          turns: 1.8 + r() * 1,
          layer,
          d0: td,
        });
        if (r() < 0.2) {
          const oo = ta + (r() < 0.5 ? 1 : -1) * 1.3;
          E.push({
            t: 'rose',
            id: nid(),
            x: tp[0] + Math.cos(oo) * R * 1.4,
            y: tp[1] + Math.sin(oo) * R * 1.4,
            R: R * (0.6 + r() * 0.3),
            rot: (r() - 0.5) * 1.2,
            ph1: r() * 6.28,
            ph2: r() * 6.28,
            turns: 1.8 + r(),
            layer,
            d0: td + 120,
          });
        }
      } else if (tip === 'fan') {
        const spread = 0.6 + r() * 0.3;
        for (let j = 0; j < 2; j++) {
          E.push({
            t: 'leaf',
            id: nid(),
            x: tp[0],
            y: tp[1],
            a: ta + (j - 0.5) * spread,
            L: 0.2 + r() * 0.2,
            bend: (j - 0.5) * 0.8,
            layer: tl,
            d0: td + j * 60,
          });
        }
      } else if (tip === 'leaf') {
        E.push({
          t: 'leaf',
          id: nid(),
          x: tp[0],
          y: tp[1],
          a: ta + (r() - 0.5) * 0.3,
          L: 0.16 + r() * 0.16,
          bend: r() - 0.5,
          layer: tl,
          d0: td,
        });
      }
      if (!o.depth && r() < 0.3) {
        const u = 0.35 + r() * 0.35;
        const [q, a] = at(P, u);
        grow(r, E, nid, p, {
          base: q,
          dir: a + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.4),
          len: (o.len || 0.8) * (0.35 + r() * 0.2),
          d0: o.d0 + dur * u,
          depth: 1,
          layer0: layerAt(segs, u),
        });
      }
    };

    const gen = (l: Plant) => {
      const r = rng((l.ws ^ Math.imul(l.wi + 1, 2654435761)) + Math.floor(Math.random() * 1e6));
      const p = wordParams(l.ws);
      const E: GardenEl[] = [];
      let k0 = 0;
      const nid = () => l.id * 100 + k0++;
      const w = l.w;
      const inX = () => (r() - 0.5) * w * 0.7;
      p.w = w;
      const nUp = 1 + (r() < 0.45 * p.dens ? 1 : 0);
      for (let i = 0; i < nUp; i++) {
        grow(r, E, nid, p, {
          base: [inX(), 0],
          dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * 0.7,
          len: 0.7 + r() * 0.55,
          d0: 40 + i * 130,
          tip: i === 0 ? 'rose' : null,
        });
      }
      if (r() < 0.4 * p.dens) {
        grow(r, E, nid, p, {
          base: [inX(), -0.1 - r() * 0.3],
          dir: -Math.PI / 2 + (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.5),
          len: 0.35 + r() * 0.35,
          d0: 160,
        });
      }
      if (l.prev && r() < p.bridgeP) {
        const px = -l.w;
        const a: [number, number] = [inX(), -0.05 - r() * 0.55];
        const b: [number, number] = [px + (r() - 0.5) * 0.25, -0.05 - r() * 0.55];
        const bulge = (r() < 0.55 ? -1 : 1) * (0.4 + r() * 0.4);
        const dx = b[0] - a[0];
        let P = bez(
          a,
          [a[0] + dx * 0.15, a[1] + bulge],
          [b[0] - dx * 0.15, b[1] + bulge * 0.9],
          b,
          40
        );
        if (r() < 0.45) P = P.slice(0, Math.floor(P.length * (0.7 + r() * 0.2)));
        grow(r, E, nid, p, {
          pts: P,
          len: Math.abs(dx) + Math.abs(bulge),
          d0: 90,
          tip: r() < 0.5 ? 'curl' : r() < 0.5 ? 'leaf' : 'rose',
        });
      }
      if (l.wi === 0) {
        grow(r, E, nid, p, {
          base: [-w * 0.3, -0.15 - r() * 0.4],
          dir: Math.PI + (r() - 0.5) * 1.2,
          len: 0.45 + r() * 0.3,
          d0: 120,
          tip: 'curl',
        });
      }
      l.els = E;
    };

    const strokeRange = (P: [number, number][], a: number, b: number, col: string, w: number) => {
      const n = P.length - 1;
      const ia = a * n;
      const ib = b * n;
      const lerp = (t: number): [number, number] => {
        const i = Math.min(n - 1, Math.floor(t));
        const f = t - i;
        return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f];
      };
      const pts: [number, number][] = [lerp(ia)];
      for (let i = Math.floor(ia) + 1; i < ib; i++) pts.push(P[i]);
      pts.push(lerp(ib));
      if (pts.length >= 2) B.stroke(pts, col, w);
    };

    const thorn = (P: [number, number][], u: number, s: number, Sz: number) => {
      const [p, a] = at(P, u);
      const d = a + s * 2.3;
      const L = Sz * 0.045;
      B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], cc.stem, Sz * 0.022);
    };

    const leaf = (bx: number, by: number, a: number, L: number, bend: number) => {
      if (L < 0.5) return;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const px = -sa;
      const py = ca;
      const ax = (u: number): [number, number] => {
        const b = Math.sin(Math.PI * u) * bend * 0.15 * L;
        return [bx + ca * u * L + px * b, by + sa * u * L + py * b];
      };
      const hw = (u: number) => L * 0.18 * Math.sin(Math.PI * Math.pow(u, 0.8));
      const N = 12;
      const s1: [number, number][] = [];
      const s2: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const c = ax(u);
        const w = hw(u);
        s1.push([c[0] + px * w, c[1] + py * w]);
        s2.push([c[0] - px * w, c[1] - py * w]);
      }
      const tip = ax(1);
      const base = ax(0);
      B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], cc.stem);
      if (L > 6) {
        const v: [number, number][] = [];
        for (let i = 0; i <= 8; i++) v.push(ax(0.08 + (0.72 * i) / 8));
        B.stroke(v, cc.vein, Math.max(0.8, L * 0.03));
      }
    };

    const rose = (
      cx: number,
      cy: number,
      R: number,
      rot: number,
      e: RoseEl,
      a: number,
      tl: [number, number] | null
    ) => {
      const cr = Math.cos(rot);
      const sr = Math.sin(rot);
      const tm = tl ? Math.hypot(tl[0], tl[1]) : 0;
      const ux = tm ? tl![0] / tm : 0;
      const uy = tm ? tl![1] / tm : 0;
      const sq = -0.28 * tm;
      const T = (x: number, y: number, z = 0): [number, number] => {
        let dx = x * cr - y * sr;
        let dy = x * sr + y * cr;
        if (tm && tl) {
          const k = (dx * ux + dy * uy) * sq;
          dx += k * ux + tl[0] * R * z;
          dy += k * uy + tl[1] * R * z;
        }
        return [cx + dx, cy + dy];
      };
      const P = [
        [0, -0.36, 0.56, 0.54, 0, 0, 0],
        [-0.5, -0.06, 0.6, 0.6, -0.35, 0, 0],
        [0.52, -0.06, 0.6, 0.6, 0.35, 0, 0],
        [-0.42, 0.3, 0.62, 0.48, 0.2, 0.12, 1],
        [0.47, 0.3, 0.62, 0.48, -0.2, 0.12, 1],
        [0.05, 0.42, 0.56, 0.38, 0, 0.14, 0],
      ];
      const lw = Math.max(0.8, R * 0.045);
      const st = 85;
      P.forEach((q, i) => {
        const s = spr((a - i * st) / 1000, 8, 14);
        if (s <= 0.001) return;
        const open = (1 - Math.min(1, s)) * (q[0] < 0 ? 0.5 : -0.5);
        const ang = q[4] + open;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const pt = (th: number) => {
          const rr = 1 + 0.08 * Math.sin(3 * th + e.ph1 + i) + 0.04 * Math.sin(5 * th + e.ph2);
          const lx = Math.cos(th) * q[2] * rr;
          const ly = Math.sin(th) * q[3] * rr;
          const px = q[0] + lx * ca - ly * sa;
          const py = q[1] + lx * sa + ly * ca;
          return T(px * s * R, (0.5 + (py - 0.5) * s) * R, q[5]);
        };
        const pts: [number, number][] = [];
        for (let k = 0; k < 26; k++) pts.push(pt((k / 26) * Math.PI * 2));
        B.fill(pts, cc.flower);
        if (q[6] && R >= 12 && s > 0.4) {
          const arc: [number, number][] = [];
          for (let k = 0; k <= 14; k++) arc.push(pt(Math.PI * (1.18 + (0.64 * k) / 14)));
          strokeRange(arc, 0, Math.min(1, (s - 0.4) / 0.5), cc.line, lw * 0.8);
        }
      });
      const fr = eo((a - P.length * st - 80) / 520);
      if (fr > 0 && R > 3) {
        const sp: [number, number][] = [];
        const scl: [number, number][] = [];
        const turns = R < 20 ? Math.min(e.turns, 1.3) : R < 32 ? e.turns * 0.8 : e.turns;
        for (let i = 0; i <= 70; i++) {
          const u = i / 70;
          const th = e.ph1 + u * turns * Math.PI * 2;
          const rr = R * (0.08 + 0.57 * u);
          sp.push(T(Math.cos(th) * rr * 1.05, Math.sin(th) * rr * 0.72 - 0.12 * R, 0.34 - 0.24 * u));
        }
        strokeRange(sp, 0, fr, cc.line, lw);
        if (R >= 14) {
          for (let i = 0; i <= 36; i++) {
            const u = i / 36;
            scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3)), 0.18));
          }
          strokeRange(scl, 0, fr, cc.line, lw);
        }
      }
    };

    const butterfly = (x: number, y: number, s: number, ang: number, o: number) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const T = (px: number, py: number): [number, number] => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s];
      const wing = (cx: number, cy: number, rx: number, ry: number, a: number, side: number) => {
        const pts: [number, number][] = [];
        const c = Math.cos(a);
        const sn = Math.sin(a);
        for (let k = 0; k < 22; k++) {
          const th = (k / 22) * Math.PI * 2;
          const r = 1 + 0.08 * Math.sin(th * 3);
          const lx = Math.cos(th) * rx * r;
          const ly = Math.sin(th) * ry * r;
          pts.push(T(side * (cx + lx * c - ly * sn) * (0.12 + 0.88 * o), cy + lx * sn + ly * c));
        }
        return pts;
      };
      for (const sd of [-1, 1]) {
        B.fill(wing(0.46, 0.28, 0.36, 0.3, 0.5, sd), cc.wing);
        B.fill(wing(0.55, -0.32, 0.55, 0.36, -0.55, sd), cc.wing);
        if (o > 0.35) B.fill(wing(0.66, -0.4, 0.13, 0.11, 0, sd), cc.flower);
      }
      const body: [number, number][] = [];
      for (let k = 0; k < 18; k++) {
        const th = (k / 18) * Math.PI * 2;
        body.push(T(Math.cos(th) * 0.08, Math.sin(th) * 0.48));
      }
      B.fill(body, cc.stem);
      const lw = Math.max(0.8, s * 0.05);
      B.stroke([T(0, -0.42), T(-0.14, -0.72), T(-0.24, -0.86)], cc.stem, lw);
      B.stroke([T(0, -0.42), T(0.14, -0.72), T(0.24, -0.86)], cc.stem, lw);
    };

    const flyOff = (f: Fly) => {
      f.st = 'leave';
      f.pid = null;
      f.ex = f.x < W / 2 ? -80 : W + 80;
      f.ey = f.y - H * 0.3;
    };

    const spawnFly = (cx: number, cy: number) => {
      if (flies.length >= 6) {
        const o = flies.find((f) => f.st !== 'leave');
        if (o) flyOff(o);
      }
      const taken = new Set(flies.filter((f) => f.st !== 'leave').map((f) => f.pid));
      let best: { id: number; x: number; y: number; R: number } | null = null;
      let bd = 1e9;
      for (const p of perch) {
        if (taken.has(p.id)) continue;
        const d = Math.hypot(p.x - cx, p.y - cy);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      const left = cx < W / 2;
      const sz = Math.max(9, S * 0.09);
      flies.push({
        x: left ? -40 : W + 40,
        y: cy + (Math.random() - 0.5) * H * 0.4,
        vx: 0,
        vy: 0,
        st: best ? 'fly' : 'wander',
        pid: best ? best.id : null,
        hx: cx,
        hy: cy,
        t0: performance.now(),
        ph: Math.random() * 6,
        sz,
        seed: Math.random() * 100,
        ang: 0,
        open: 1,
      });
    };

    const drawFlies = (now: number) => {
      const dt = Math.min(48, now - (lastFlyT || now));
      lastFlyT = now;
      const byId: Record<number, { id: number; x: number; y: number; R: number }> = {};
      for (const p of perch) byId[p.id] = p;
      flies = flies.filter((f) => {
        const t = (now - f.t0) / 1000;
        let tx = f.hx;
        let ty = f.hy;
        if (f.st === 'sit' || f.st === 'fly') {
          const p = f.pid != null ? byId[f.pid] : null;
          if (!p) flyOff(f);
          else {
            tx = p.x + p.R * 0.05;
            ty = p.y - p.R * 0.55;
          }
        }
        if (f.st === 'wander') {
          tx = f.hx + Math.sin(t * 1.3 + f.seed) * 70;
          ty = f.hy + Math.sin(t * 2.1 + f.seed) * 40;
          if (t > 3.5) flyOff(f);
        }
        if (f.st === 'leave') {
          tx = f.ex ?? W + 80;
          ty = f.ey ?? -80;
        }
        if (f.st === 'sit') {
          if (f.until && now > f.until) flyOff(f);
          f.x += (tx - f.x) * 0.35;
          f.y += (ty - f.y) * 0.35;
          f.ang *= 0.85;
          f.ph += dt * 0.004;
          const burst = Math.sin((now / 1000) * 0.9 + f.seed) > 0.75;
          f.open = burst
            ? 0.2 + 0.8 * Math.abs(Math.cos((now / 1000) * 9 + f.seed))
            : 0.25 + 0.15 * Math.sin(f.ph);
        } else {
          const dx = tx - f.x;
          const dy = ty - f.y;
          const d = Math.hypot(dx, dy) || 1;
          const sp = f.st === 'leave' ? 0.42 : Math.min(0.34, 0.06 + d * 0.0016);
          const flut = Math.sin(t * 7 + f.seed) * 0.12;
          const wob = Math.cos(t * 4.3 + f.seed) * 0.1;
          const ax = (dx / d) * sp + wob - f.vx;
          const ay = (dy / d) * sp + flut - f.vy;
          f.vx += (ax * 0.06 * dt) / 16;
          f.vy += (ay * 0.06 * dt) / 16;
          f.x += f.vx * dt;
          f.y += f.vy * dt + Math.sin(t * 13 + f.seed) * 0.6;
          f.ang += (Math.max(-0.5, Math.min(0.5, f.vx * 1.4)) - f.ang) * 0.1;
          f.open = Math.abs(Math.cos(t * 17 + f.seed));
          if (f.st === 'fly' && d < 5) {
            f.st = 'sit';
            f.ph = 0;
            f.until = now + 5000 + Math.random() * 7000;
          }
          if (f.st === 'leave' && (f.x < -60 || f.x > W + 60 || f.y < -60)) return false;
        }
        butterfly(f.x, f.y, f.sz, f.ang, f.open);
        return true;
      });
    };

    const scheduleFly = () => {
      window.clearTimeout(spawnT);
      spawnT = window.setTimeout(() => {
        if (!document.hidden && flies.filter((f) => f.st !== 'leave').length < CFG.butterflies) {
          spawnFly(W * (0.1 + Math.random() * 0.8), H * (0.76 + Math.random() * 0.16));
        }
        scheduleFly();
      }, 2500 + Math.random() * 5000);
    };

    const wpt = (l: Plant, x: number, y: number, now: number): [number, number] => {
      const t = (now - l.birth) / 1000;
      if (t > 0 && t < 2.5) {
        const hh = Math.max(0, (l.y - y) / l.S);
        const dmp = Math.exp(-t * 3.2);
        const dir = l.id % 2 ? 1 : -1;
        x += l.S * 0.07 * hh * dmp * Math.sin(t * 11) * dir;
        y += l.S * 0.035 * hh * dmp * Math.sin(t * 11 + 1.2);
      }
      if (CFG.interactive && l.lean) {
        const hh = Math.min(2.5, Math.max(0, (l.y - y) / l.S));
        const f = hh * hh * 0.5 + hh * 0.5;
        x += l.lean[0] * l.S * 0.1 * f;
        y += l.lean[1] * l.S * 0.05 * f;
      }
      return [x, y];
    };

    const faceTurn = (e: RoseEl, x: number, y: number): [number, number] => {
      let wx = 0;
      let wy = 0;
      if (mx != null && my != null) {
        const dx = mx - x;
        const dy = my - y;
        const d = Math.hypot(dx, dy);
        if (d < 300 && d > 0.001) {
          const w = 1 - d / 300;
          const s = w * w * (3 - 2 * w) * Math.min(1, d / 40);
          wx = (dx / d) * s;
          wy = (dy / d) * s;
        }
      }
      const c = e.face || (e.face = [0, 0]);
      c[0] += (wx - c[0]) * 0.09;
      c[1] += (wy - c[1]) * 0.09;
      return c;
    };

    const drawStem = (e: StemEl, l: Plant, age: number, f: number, amp: number, layer: number, now: number) => {
      const Sz = l.S;
      const fr = eo((age - e.d0) / e.dur);
      if (fr <= 0) return;
      const j = jit(e.id, f, amp);
      const P = e.pts.map((p) => wpt(l, l.x + p[0] * Sz + j[0], l.y + p[1] * Sz + j[1], now));
      for (const sg of e.segs) {
        if (sg.layer !== layer) continue;
        const b = Math.min(sg.u1, fr);
        if (b <= sg.u0) continue;
        strokeRange(P, sg.u0, b, cc.stem, Sz * 0.022 * (e.w || 1));
      }
      for (const th of e.thorns) {
        if (fr > th.u && layerAt(e.segs, th.u) === layer) thorn(P, th.u, th.s, Sz);
      }
    };

    const drawEl = (e: GardenEl, l: Plant, age: number, f: number, amp: number, now: number) => {
      const Sz = l.S;
      const j = jit(e.id, f, amp);
      const wx = (x: number, y: number) => wpt(l, l.x + x * Sz + j[0], l.y + y * Sz + j[1], now);
      if (e.t === 'leaf') {
        const sc = spr((age - e.d0) / 1000, 7, 15);
        if (sc <= 0) return;
        const p = wx(e.x, e.y);
        leaf(p[0], p[1], e.a + j[2], e.L * Sz * sc, e.bend);
      } else if (e.t === 'rose') {
        const a = age - e.d0;
        if (a < 0) return;
        const p = wx(e.x, e.y);
        const tl = CFG.interactive ? faceTurn(e, p[0], p[1]) : null;
        if (a > 700) perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * Sz });
        rose(p[0], p[1], e.R * Sz, e.rot + j[2] + (tl ? tl[0] * 0.22 : 0), e, a, tl);
      }
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      perch = [];
      const f = boil ? Math.floor(now / 120) : 0;
      if (CFG.interactive && mx != null && my != null) {
        for (const l of plants) {
          const dx = mx - l.x;
          const dy = my - (l.y - l.S * 0.6);
          const d = Math.hypot(dx, dy);
          const reach = Math.max(260, l.S * 3.2);
          let tx = 0;
          let ty = 0;
          if (d < reach && d > 1) {
            const w = 1 - d / reach;
            const s = w * w * (3 - 2 * w);
            tx = (dx / d) * s;
            ty = (dy / d) * s;
          }
          l.lean[0] += (tx - l.lean[0]) * 0.07;
          l.lean[1] += (ty - l.lean[1]) * 0.07;
        }
      } else {
        for (const l of plants) {
          l.lean[0] *= 0.93;
          l.lean[1] *= 0.93;
        }
      }
      for (const layer of [0, 1]) {
        for (const l of plants) {
          const age = now - l.birth;
          const amp = boil ? Math.max(0.8, l.S * 0.01) : 0;
          for (const e of l.els) {
            if (e.t === 'stem') drawStem(e, l, age, f, amp, layer, now);
            else if (e.layer === layer) drawEl(e, l, age, f, amp, now);
          }
        }
      }
      drawFlies(now);
    };

    const plant = () => {
      S = Math.min(H * CFG.size, 220);
      const step = S * 0.62;
      const n = Math.ceil(W / step) + 1;
      const now = performance.now();
      plants = [];
      let ws = 0;
      let prev: Plant | null = null;
      for (let i = 0; i < n; i++) {
        if (i % 3 === 0) ws = Math.floor(Math.random() * 1e9);
        const same = i % 3 !== 0 && prev;
        const l: Plant = {
          id: uid++,
          x: -step * 0.2 + i * step + (Math.random() - 0.5) * step * 0.25,
          y: H + S * 0.02,
          S: S * (0.75 + Math.random() * 0.45),
          w: 0.62,
          ws,
          wi: same && prev ? prev.wi + 1 : 0,
          prev: same ? prev : null,
          lean: [0, 0],
          birth: reduce ? now - 1e5 : now + 150 + Math.abs(i - n / 2) * 140 + Math.random() * 250,
          els: [],
        };
        gen(l);
        plants.push(l);
        prev = l;
      }
      flies = [];
    };

    const size = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      if (!plants.length || Math.abs(W - gW) > 1 || Math.abs(H - gH) > 140) {
        gW = W;
        gH = H;
        plant();
      }
    };

    const onResize = () => {
      window.clearTimeout(rt);
      rt = window.setTimeout(size, 120);
    };
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') mx = null;
    };
    const onLeave = () => {
      mx = null;
    };
    const onDown = (e: PointerEvent) => {
      if (CFG.clickSpawn && CFG.butterflies > 0) spawnFly(e.clientX, e.clientY);
    };
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    };

    size();
    window.addEventListener('resize', onResize);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVis);
    raf = requestAnimationFrame(frame);

    let firstFly = 0;
    if (CFG.butterflies > 0) {
      scheduleFly();
      firstFly = window.setTimeout(() => spawnFly(W * 0.2, H * 0.84), 3500);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(spawnT);
      window.clearTimeout(firstFly);
      window.clearTimeout(rt);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return (
    <div
      className="no-print fixed inset-0 -z-10 bg-[#FFE9A8] pointer-events-none"
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
        style={{ opacity: CFG.opacity }}
      />
    </div>
  );
}
