import { useEffect, useRef, useState } from 'react';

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
}

type GardenEl = StemEl | LeafEl | RoseEl;

interface LetterNode {
  ch: string;
  id: number;
  birth: number;
  tb: number;
  ws: number;
  wi: number;
  prev: LetterNode | null;
  els: GardenEl[];
  endEls: GardenEl[] | null;
  tend?: StemEl[];
  cut?: number | null;
  dead?: number | null;
  tx?: number;
  ty?: number;
  tw?: number;
  line?: number;
  x?: number;
  y?: number;
  lean?: [number, number];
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
  open?: number;
  ex?: number;
  ey?: number;
}

const FONT = '"Playfair Display","Dancing Script",Georgia,serif';
const PALETTE = {
  bg: '#EFECE6',
  red: '#8A1B1E',     // archival rose
  blue: '#1E4631',    // botanical stem & leaf
  line: '#FFDAD7',    // rose petal highlight
  text: '#141413',    // carbon ink
  vein: '#EFECE6',
};

export function OpeningSplash({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let letters: LetterNode[] = [];
    let uid = 1;
    const cache: Record<string, number> = {};
    let Sd = 0;
    let St = 0;
    let wrapped = false;
    let cx = 0;
    let cy = 0;
    let ctx_ = 0;
    let cty = 0;
    const t0 = performance.now();
    let lastKey = 0;
    let lt = performance.now();
    let fl = performance.now();
    const fa: Record<number, [number, number]> = {};
    let mx: number | null = null;
    let my: number | null = null;
    let flies: Fly[] = [];
    let perch: { id: number; x: number; y: number; R: number }[] = [];
    let rafId = 0;

    const h = (n: number) => {
      const x = Math.sin(n) * 43758.5453;
      return x - Math.floor(x);
    };
    const spr = (t: number, k = 7, w = 16) => (t <= 0 ? 0 : 1 - Math.exp(-t * k) * Math.cos(t * w));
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

    const drawPath = (ctx: CanvasRenderingContext2D, p: [number, number][], closed: boolean) => {
      const n = p.length;
      if (n < 2) return;
      const mid = (a: [number, number], b: [number, number]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (closed) {
        const s = mid(p[n - 1], p[0]);
        ctx.moveTo(s[0], s[1]);
        for (let i = 0; i < n; i++) {
          const q = mid(p[i], p[(i + 1) % n]);
          ctx.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
        }
        ctx.closePath();
      } else {
        ctx.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < n - 1; i++) {
          const q = mid(p[i], p[i + 1]);
          ctx.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
        }
        ctx.lineTo(p[n - 1][0], p[n - 1][1]);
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
      rect: (x: number, y: number, w: number, hVal: number, col: string) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, hVal);
      },
      text: (ch: string, x: number, y: number, S: number, col: string) => {
        g.font = `700 ${S}px ${FONT}`;
        g.textAlign = 'center';
        g.textBaseline = 'alphabetic';
        g.fillStyle = col;
        g.fillText(ch, x, y);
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

    const mw = (ch: string) => {
      if (cache[ch] != null) return cache[ch];
      g.font = `700 100px ${FONT}`;
      let w = g.measureText(ch).width / 100;
      if (ch === ' ') w *= 1.4;
      cache[ch] = w;
      return w;
    };

    const layoutCore = (A: LetterNode[], wView: number, hView: number, prevWrapped: boolean) => {
      const maxW = wView * 0.88;
      const S0 = hView * 0.42;
      const LH = 2.1;
      const ws = A.map((l) => mw(l.ch));
      const words: { sp?: boolean; idx: number[] }[] = [];
      let cur: { idx: number[] } | null = null;
      A.forEach((l, i) => {
        if (l.ch === ' ') {
          if (cur) {
            words.push(cur);
            cur = null;
          }
          words.push({ sp: true, idx: [i] });
        } else {
          if (!cur) cur = { idx: [] };
          cur.idx.push(i);
        }
      });
      if (cur) words.push(cur);
      const lineW = (li: number[], S: number) => {
        let e = li.length;
        while (e > 0 && A[li[e - 1]].ch === ' ') e--;
        let w = 0;
        for (let k = 0; k < e; k++) w += ws[li[k]];
        return w * S;
      };
      const wrap = (S: number) => {
        const lines: number[][] = [[]];
        let lw = 0;
        for (const w of words) {
          const ww = w.idx.reduce((s, i) => s + ws[i], 0) * S;
          if (!w.sp && lw > 0 && lw + ww > maxW) {
            lines.push([]);
            lw = 0;
          }
          lines[lines.length - 1].push(...w.idx);
          lw += ww;
        }
        return lines;
      };
      let lines = [A.map((_, i) => i)];
      const unit = lineW(lines[0], 1);
      let S = unit > 0 ? Math.min(S0, maxW / unit) : S0;
      const multi = words.filter((w) => !w.sp).length > 1;
      let isWrapped = multi && (S < hView * 0.1 || (prevWrapped && S < hView * 0.14));
      if (isWrapped) {
        let lo = hView * 0.03;
        let hi = hView * 0.15;
        for (let k = 0; k < 22; k++) {
          const mid = (lo + hi) / 2;
          const ls = wrap(mid);
          const ok = ls.every((li) => lineW(li, mid) <= maxW) && ls.length * LH * mid <= hView * 0.82;
          if (ok) lo = mid;
          else hi = mid;
        }
        S = lo;
        lines = wrap(S);
        if (lines.length < 2) isWrapped = false;
      }
      const n = lines.length;
      const lh = LH * S;
      lines.forEach((li, k) => {
        let x = wView / 2 - lineW(li, S) / 2;
        const y = hView / 2 + (k - (n - 1) / 2) * lh + 0.33 * S;
        li.forEach((i) => {
          const l = A[i];
          const w = ws[i] * S;
          l.tx = x + w / 2;
          l.ty = y;
          l.tw = w;
          l.line = k;
          x += w;
        });
      });
      return { S, wrapped: isWrapped };
    };

    const layout = (snap = false) => {
      if (!W) return;
      const A = letters.filter((l) => !l.dead);
      const res = layoutCore(A, W, H, wrapped);
      wrapped = res.wrapped;
      A.forEach((l) => {
        if (l.x == null) {
          l.x = l.tx;
          l.y = l.ty;
        }
      });
      const S = res.S;
      const last = A[A.length - 1];
      St = S;
      ctx_ = last ? (last.tx ?? W / 2) + (last.tw ?? 0) / 2 + 0.07 * S : W / 2;
      cty = last ? (last.ty ?? H / 2) - 0.33 * S : H / 2;
      if (snap || !Sd) {
        Sd = S;
        cx = ctx_;
        cy = cty;
        A.forEach((l) => {
          l.x = l.tx;
          l.y = l.ty;
        });
      }
    };

    const wordParams = (ws: number) => {
      const r = rng(ws * 7 + 13);
      return {
        roseP: 0.35 + r() * 0.3,
        leafy: 0.7 + r() * 0.8,
        dens: 1,
        lean: (r() - 0.5) * 0.6,
        big: 0.85 + r() * 0.45,
        curvy: 0.8 + r() * 0.6,
        bridgeP: 0.5 + r() * 0.35,
        w: 0.5,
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
        const over = tp[1] > -0.78 && tp[1] < 0.05 && Math.abs(tp[0]) < p.w * 0.5;
        const layer = over ? (r() < 0.22 ? 1 : 0) : r() < 0.6 ? 1 : tl;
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

    const gen = (l: LetterNode) => {
      const r = rng((l.ws ^ Math.imul(l.wi + 1, 2654435761)) + Math.floor(Math.random() * 1e6));
      const p = wordParams(l.ws);
      const E: GardenEl[] = [];
      let k0 = 0;
      const nid = () => l.id * 100 + k0++;
      const w = mw(l.ch);
      const inX = () => (r() - 0.5) * w * 0.7;
      p.w = w;

      const nUp = 1 + (r() < 0.45 ? 1 : 0);
      for (let i = 0; i < nUp; i++) {
        grow(r, E, nid, p, {
          base: [inX(), -r() * 0.3],
          dir: -Math.PI / 2 + p.lean * 0.5 + (r() - 0.5) * 0.7,
          len: 0.6 + r() * 0.5,
          d0: 40 + i * 130,
          tip: l.wi === 0 && i === 0 ? 'rose' : null,
        });
      }
      if (r() < 0.4) {
        grow(r, E, nid, p, {
          base: [inX(), -0.1 - r() * 0.35],
          dir: Math.PI / 2 + (r() - 0.5) * 0.8,
          len: 0.35 + r() * 0.35,
          d0: 160,
        });
      }
      if (l.prev && r() < p.bridgeP) {
        const px = -(mw(l.prev.ch) + w) / 2;
        const a: [number, number] = [inX(), -0.05 - r() * 0.55];
        const b: [number, number] = [px + (r() - 0.5) * 0.25, -0.05 - r() * 0.55];
        const bulge = (r() < 0.55 ? -1 : 1) * (0.4 + r() * 0.4);
        const dx = b[0] - a[0];
        let P = bez(a, [a[0] + dx * 0.15, a[1] + bulge], [b[0] - dx * 0.15, b[1] + bulge * 0.9], b, 40);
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
      l.endEls = null;

      const T: GardenEl[] = [];
      const tr = rng(l.id * 977 + Math.floor(Math.random() * 1e6));
      grow(tr, T, () => l.id * 100 + 90 + T.length, p, {
        base: [w * 0.25, -0.1 - tr() * 0.45],
        dir: (tr() - 0.5) * 1.4,
        len: 0.45 + tr() * 0.25,
        d0: 0,
        tip: 'curl',
        depth: 1,
      });
      l.tend = T.filter((e): e is StemEl => e.t === 'stem').slice(0, 1);
    };

    const genEnd = (l: LetterNode, rel: number) => {
      const r = rng(l.ws + l.wi * 31 + Math.floor(Math.random() * 1e6));
      const p = wordParams(l.ws);
      const E: GardenEl[] = [];
      let k0 = 50;
      const nid = () => l.id * 100 + k0++;
      const w = mw(l.ch);
      const n = 1 + Math.floor(r() * 2.5);
      p.w = w;
      for (let i = 0; i < n; i++) {
        const dir = -Math.PI / 2 + 0.6 + (i - (n - 1) / 2) * 0.9 + (r() - 0.5) * 0.4;
        grow(r, E, nid, p, {
          base: [(r() - 0.2) * w * 0.6, -r() * 0.5],
          dir,
          len: 0.4 + r() * 0.45,
          d0: rel + 40 + i * 90,
          depth: 1,
          tip: i === 0 || r() < 0.5 ? 'rose' : 'fan',
        });
      }
      l.endEls = E;
    };

    const strokeRange = (
      P: [number, number][],
      a: number,
      b: number,
      col: string,
      w: number
    ) => {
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

    const drawLeaf = (bx: number, by: number, a: number, L: number, bend: number) => {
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
      B.fill([base, ...s1.slice(1, N), tip, tip, ...s2.slice(1, N).reverse(), base], PALETTE.blue);
      if (L > 6) {
        const v: [number, number][] = [];
        for (let i = 0; i <= 8; i++) v.push(ax(0.08 + (0.72 * i) / 8));
        B.stroke(v, PALETTE.vein, Math.max(0.8, L * 0.03));
      }
    };

    const drawRose = (
      cx0: number,
      cy0: number,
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
        return [cx0 + dx, cy0 + dy];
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
        B.fill(pts, PALETTE.red);
        if (q[6] && R >= 12 && s > 0.4) {
          const arc: [number, number][] = [];
          for (let k = 0; k <= 14; k++) arc.push(pt(Math.PI * (1.18 + (0.64 * k) / 14)));
          strokeRange(arc, 0, Math.min(1, (s - 0.4) / 0.5), PALETTE.line, lw * 0.8);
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
        strokeRange(sp, 0, fr, PALETTE.line, lw);
        if (R >= 14) {
          for (let i = 0; i <= 36; i++) {
            const u = i / 36;
            scl.push(T((-0.72 + 1.5 * u) * R, 0.36 * R + 0.16 * R * Math.abs(Math.sin(u * Math.PI * 3)), 0.18));
          }
          strokeRange(scl, 0, fr, PALETTE.line, lw);
        }
      }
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
      const c = fa[e.id] || [0, 0];
      c[0] += (wx - c[0]) * 0.09;
      c[1] += (wy - c[1]) * 0.09;
      fa[e.id] = c;
      return c;
    };

    const drawButterfly = (x: number, y: number, s: number, ang: number, o: number) => {
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const T = (px: number, py: number): [number, number] => [x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s];
      const wing = (cxW: number, cyW: number, rx: number, ry: number, a: number, side: number) => {
        const pts: [number, number][] = [];
        const c = Math.cos(a);
        const sn = Math.sin(a);
        for (let k = 0; k < 22; k++) {
          const th = (k / 22) * Math.PI * 2;
          const r = 1 + 0.08 * Math.sin(th * 3);
          const lx = Math.cos(th) * rx * r;
          const ly = Math.sin(th) * ry * r;
          pts.push(T(side * (cxW + lx * c - ly * sn) * (0.12 + 0.88 * o), cyW + lx * sn + ly * c));
        }
        return pts;
      };
      for (const sd of [-1, 1]) {
        B.fill(wing(0.46, 0.28, 0.36, 0.3, 0.5, sd), PALETTE.text);
        B.fill(wing(0.55, -0.32, 0.55, 0.36, -0.55, sd), PALETTE.text);
        if (o > 0.35) B.fill(wing(0.66, -0.4, 0.13, 0.11, 0, sd), PALETTE.red);
      }
      const body: [number, number][] = [];
      for (let k = 0; k < 18; k++) {
        const th = (k / 18) * Math.PI * 2;
        body.push(T(Math.cos(th) * 0.08, Math.sin(th) * 0.48));
      }
      B.fill(body, PALETTE.blue);
    };

    const addChar = (ch: string, now: number) => {
      const A = letters.filter((l) => !l.dead);
      const last = A[A.length - 1];
      if (ch === ' ') {
        if (last && last.ch !== ' ') {
          last.cut = now;
          genEnd(last, now - last.birth);
        }
        letters.push({ ch: ' ', id: uid++, birth: now, tb: now, ws: 0, wi: 0, prev: null, els: [], endEls: null });
        layout();
        return;
      }
      const same = last && last.ch !== ' ';
      const l: LetterNode = {
        ch,
        id: uid++,
        birth: now,
        tb: now,
        ws: same ? last.ws : Math.floor(Math.random() * 1e9),
        wi: same ? last.wi + 1 : 0,
        prev: same ? last : null,
        els: [],
        endEls: null,
      };
      gen(l);
      letters.push(l);
      layout();
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      if (!r.width) return;
      W = r.width;
      H = r.height;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      layout(true);
    };

    const frame = () => {
      rafId = requestAnimationFrame(frame);
      const now = performance.now();
      const dt = Math.min(64, now - lt);
      lt = now;

      const k = 1 - Math.exp(-dt / 80);
      Sd += (St - Sd) * k;
      cx += (ctx_ - cx) * k;
      cy += (cty - cy) * k;
      for (const l of letters) {
        if (!l.dead && l.tx != null && l.ty != null) {
          l.x = (l.x ?? l.tx) + (l.tx - (l.x ?? l.tx)) * k;
          l.y = (l.y ?? l.ty) + (l.ty - (l.y ?? l.ty)) * k;
        }
      }
      letters = letters.filter((l) => !(l.dead && now - l.dead > 300));

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = PALETTE.bg;
      g.fillRect(0, 0, W, H);

      const S = Sd;
      const act = letters.filter((l) => !l.dead);
      perch = [];
      for (const l of letters) {
        let tx = 0;
        let ty = 0;
        if (!l.dead && l.ch !== ' ' && mx != null && my != null && l.x != null && l.y != null) {
          const dx = mx - l.x;
          const dy = my - (l.y - S * 0.6);
          const d = Math.hypot(dx, dy);
          const reach = Math.max(260, S * 3.2);
          if (d < reach && d > 1) {
            const w = 1 - d / reach;
            const s = w * w * (3 - 2 * w);
            tx = (dx / d) * s;
            ty = (dy / d) * s;
          }
        }
        const c = l.lean || (l.lean = [0, 0]);
        c[0] += (tx - c[0]) * 0.07;
        c[1] += (ty - c[1]) * 0.07;
      }

      const f = Math.floor(now / 120);
      const amp = Math.max(0.8, S * 0.01);
      const kd = (l: LetterNode) => (l.dead ? 1 - eo((now - l.dead) / 260) : 1);

      const wpt = (l: LetterNode, x: number, y: number): [number, number] => {
        const t = (now - l.birth) / 1000;
        if (t > 0 && t < 2.5 && l.y != null) {
          const hh = Math.max(0, (l.y - y) / S);
          const dmp = Math.exp(-t * 3.2);
          const dir = l.id % 2 ? 1 : -1;
          x += S * 0.07 * hh * dmp * Math.sin(t * 11) * dir;
          y += S * 0.035 * hh * dmp * Math.sin(t * 11 + 1.2);
        }
        if (l.lean && l.y != null) {
          const hh = Math.min(2.5, Math.max(0, (l.y - y) / S));
          const factor = hh * hh * 0.5 + hh * 0.5;
          x += l.lean[0] * S * 0.1 * factor;
          y += l.lean[1] * S * 0.05 * factor;
        }
        return [x, y];
      };

      const drawStem = (e: StemEl, l: LetterNode, age: number, kk: number, layer: number, frO?: number) => {
        const fr = frO != null ? frO : eo((age - e.d0) / e.dur) * kk;
        if (fr <= 0 || l.x == null || l.y == null) return;
        const j = jit(e.id, f, amp);
        const P = e.pts.map((p) => wpt(l, l.x! + p[0] * S + j[0], l.y! + p[1] * S + j[1]));
        for (const sg of e.segs) {
          if (sg.layer !== layer) continue;
          const b = Math.min(sg.u1, fr);
          if (b <= sg.u0) continue;
          strokeRange(P, sg.u0, b, PALETTE.blue, S * 0.022 * e.w);
        }
        for (const th of e.thorns) {
          if (fr > th.u && layerAt(e.segs, th.u) === layer) {
            const [p, a] = at(P, th.u);
            const d = a + th.s * 2.3;
            const L = S * 0.045;
            B.stroke([p, [p[0] + Math.cos(d) * L, p[1] + Math.sin(d) * L]], PALETTE.blue, S * 0.022);
          }
        }
      };

      const drawEl = (e: GardenEl, l: LetterNode, age: number, kk: number) => {
        if (l.x == null || l.y == null) return;
        const j = jit(e.id, f, amp);
        const wx = (x: number, y: number) => wpt(l, l.x! + x * S + j[0], l.y! + y * S + j[1]);
        if (e.t === 'leaf') {
          const sc = spr((age - e.d0) / 1000, 7, 15) * kk;
          if (sc <= 0) return;
          const p = wx(e.x, e.y);
          drawLeaf(p[0], p[1], e.a + j[2], e.L * S * sc, e.bend);
        } else if (e.t === 'rose') {
          const a = age - e.d0;
          if (a < 0 || kk <= 0.001) return;
          const p = wx(e.x, e.y);
          const tl = faceTurn(e, p[0], p[1]);
          if (!l.dead && a > 700) perch.push({ id: e.id, x: p[0], y: p[1], R: e.R * S * kk });
          drawRose(p[0], p[1], e.R * S * kk, e.rot + j[2] + tl[0] * 0.22, e, a, tl);
        }
      };

      const drawLayer = (layer: number) => {
        for (const l of letters) {
          if (l.ch === ' ' || !l.els) continue;
          const age = now - l.birth;
          const kk = kd(l);
          const each = (e: GardenEl) => {
            if (e.t === 'stem') drawStem(e, l, age, kk, layer);
            else if (e.layer === layer) drawEl(e, l, age, kk);
          };
          l.els.forEach(each);
          if (l.endEls) l.endEls.forEach(each);
          const i = act.indexOf(l);
          const nx = i >= 0 ? act[i + 1] : null;
          if (l.tend && (l.dead || !nx || nx.ch === ' ')) {
            let fr = eo((now - l.tb - 150) / 450);
            if (l.cut != null) fr *= 1 - eo((now - l.cut) / 150) * Math.min(0.85, 20 / (0.6 * S));
            for (const e of l.tend) drawStem(e, l, age, kk, layer, fr * kk);
          }
        }
      };

      drawLayer(0);
      for (const l of letters) {
        if (l.ch !== ' ' && !l.dead && l.x != null && l.y != null) B.text(l.ch, l.x, l.y, S, PALETTE.text);
      }
      drawLayer(1);

      // Butterflies
      const dtFly = Math.min(48, now - fl);
      fl = now;
      const byId: Record<number, { id: number; x: number; y: number; R: number }> = {};
      for (const p of perch) byId[p.id] = p;
      flies = flies.filter((fly) => {
        const t = (now - fly.t0) / 1000;
        let tx = fly.hx;
        let ty = fly.hy;
        if (fly.st === 'sit' || fly.st === 'fly') {
          const p = fly.pid != null ? byId[fly.pid] : null;
          if (!p) {
            fly.st = 'leave';
            fly.pid = null;
            fly.ex = fly.x < W / 2 ? -80 : W + 80;
            fly.ey = fly.y - H * 0.3;
          } else {
            tx = p.x + p.R * 0.05;
            ty = p.y - p.R * 0.55;
          }
        }
        if (fly.st === 'wander') {
          tx = fly.hx + Math.sin(t * 1.3 + fly.seed) * 70;
          ty = fly.hy + Math.sin(t * 2.1 + fly.seed) * 40;
          if (t > 3.5) {
            fly.st = 'leave';
            fly.ex = fly.x < W / 2 ? -80 : W + 80;
            fly.ey = fly.y - H * 0.3;
          }
        }
        if (fly.st === 'leave') {
          tx = fly.ex ?? W + 80;
          ty = fly.ey ?? -80;
        }
        if (fly.st === 'sit') {
          fly.x += (tx - fly.x) * 0.35;
          fly.y += (ty - fly.y) * 0.35;
          fly.ang *= 0.85;
          fly.ph += dtFly * 0.004;
          fly.open = 0.25 + 0.15 * Math.sin(fly.ph);
        } else {
          const dx = tx - fly.x;
          const dy = ty - fly.y;
          const d = Math.hypot(dx, dy) || 1;
          const sp = fly.st === 'leave' ? 0.42 : Math.min(0.34, 0.06 + d * 0.0016);
          const ax = (dx / d) * sp + Math.cos(t * 4.3 + fly.seed) * 0.1 - fly.vx;
          const ay = (dy / d) * sp + Math.sin(t * 7 + fly.seed) * 0.12 - fly.vy;
          fly.vx += (ax * 0.06 * dtFly) / 16;
          fly.vy += (ay * 0.06 * dtFly) / 16;
          fly.x += fly.vx * dtFly;
          fly.y += fly.vy * dtFly + Math.sin(t * 13 + fly.seed) * 0.6;
          fly.ang += (Math.max(-0.5, Math.min(0.5, fly.vx * 1.4)) - fly.ang) * 0.1;
          fly.open = Math.abs(Math.cos(t * 17 + fly.seed));
          if (fly.st === 'fly' && d < 5) fly.st = 'sit';
          if (fly.st === 'leave' && (fly.x < -60 || fly.x > W + 60 || fly.y < -60)) return false;
        }
        drawButterfly(fly.x, fly.y, fly.sz, fly.ang, fly.open ?? 0.5);
        return true;
      });

      const on = now - lastKey < 500 || Math.floor(now / 530) % 2 === 0;
      const hf = eo((now - t0) / 600);
      if (on && hf > 0) {
        const chH = 0.8 * S * hf;
        const chW = Math.max(2, S * 0.03);
        B.rect(cx - chW / 2, cy - chH / 2, chW, chH, PALETTE.text);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const now = performance.now();
      const A = letters.filter((l) => !l.dead);
      const last = A[A.length - 1];
      if (e.key === 'Backspace') {
        e.preventDefault();
        lastKey = now;
        if (!last) return;
        last.dead = now;
        const pv = A[A.length - 2];
        if (pv && pv.ch !== ' ') {
          pv.cut = null;
          pv.endEls = null;
          pv.tb = now;
        }
        layout();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        lastKey = now;
        letters = [];
        layout();
        return;
      }
      if (e.key.length === 1) {
        e.preventDefault();
        lastKey = now;
        addChar(e.key, now);
      }
    };

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.target !== canvas) return;
      inputRef.current?.focus({ preventScroll: true });
      const taken = new Set(flies.filter((f) => f.st !== 'leave').map((f) => f.pid));
      let best: { id: number; x: number; y: number; R: number } | null = null;
      let bd = 1e9;
      for (const p of perch) {
        if (taken.has(p.id)) continue;
        const d = Math.hypot(p.x - e.clientX, p.y - e.clientY);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      flies.push({
        x: e.clientX < W / 2 ? -40 : W + 40,
        y: e.clientY + (Math.random() - 0.5) * H * 0.4,
        vx: 0,
        vy: 0,
        st: best ? 'fly' : 'wander',
        pid: best ? best.id : null,
        hx: e.clientX,
        hy: e.clientY,
        t0: performance.now(),
        ph: Math.random() * 6,
        sz: Math.max(9, Sd * 0.09),
        seed: Math.random() * 100,
        ang: 0,
      });
    };

    resize();
    if (document.fonts) {
      document.fonts.load(`700 100px ${FONT}`).then(() => resize()).catch(() => {});
    }

    // Auto-type "Welcome" so stems & roses bloom immediately on the welcome page
    const word = 'Welcome';
    const timers: number[] = [];
    word.split('').forEach((ch, idx) => {
      const tid = window.setTimeout(() => {
        const now = performance.now();
        lastKey = now;
        addChar(ch, now);
      }, 220 + idx * 140);
      timers.push(tid);
    });

    // Automatically transition to the FILMBOOTH page after 5 seconds
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 4700);
    const autoDoneTimer = window.setTimeout(() => {
      onDone();
    }, 5000);
    timers.push(fadeTimer, autoDoneTimer);

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', onPointerDown);
    rafId = requestAnimationFrame(frame);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#EFECE6] text-[#141413] transition-opacity duration-300 ease-out ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-text" />
      <input
        ref={inputRef}
        aria-label="Type to grow a garden"
        className="fixed left-0 top-0 w-px h-px opacity-0 pointer-events-none"
      />

      <div className="absolute top-6 left-6 right-6 flex items-center justify-between pointer-events-none">
        <span className="font-mono text-[11px] tracking-[0.5px] text-[#4A4641]">
          FILMBOOTH · TYPE GARDEN
        </span>
      </div>

      <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-center justify-between gap-4 font-mono text-[11px] tracking-[0.5px] text-[#4A4641] pointer-events-none">
        <div className="flex flex-wrap gap-5">
          <span>type to grow</span>
          <span>space cuts</span>
          <span>backspace withers</span>
          <span>enter clears</span>
        </div>
        <span>click anywhere for a butterfly</span>
      </div>
    </div>
  );
}
