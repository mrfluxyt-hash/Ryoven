import React, { useEffect, useRef } from 'react';

interface ParticleLogoHeroBgProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  onDragChange?: (dragging: boolean) => void;
  backgroundColor?: string;
  centerXRatio?: number;
  logoScaleFactor?: number;
}

interface Arc {
  p: Float32Array;
  m: number;
  born: number;
  life: number;
  w: number;
}

interface Spark {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  born: number;
  life: number;
}

interface Ember {
  x: number;
  y: number;
  z: number;
  born: number;
  life: number;
  sw: number;
  s: number;
}

interface Glint {
  x: number;
  y: number;
  z: number;
  born: number;
  life: number;
  s: number;
}

interface Wave {
  x: number;
  y: number;
  born: number;
  r: number;
  a: number;
  bw: number;
}

const BX = 212;
const BY = 308;
const BW = 488;
const BH = 347;
const NB = 14;

export const ParticleLogoHeroBg: React.FC<ParticleLogoHeroBgProps> = ({
  sectionRef,
  onDragChange,
  backgroundColor = '#050505',
  centerXRatio,
  logoScaleFactor = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    const host = sectionRef.current;
    if (!cv || !host) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let resizeTimer: number | undefined;
    let destroyed = false;

    let W = 1;
    let H = 1;
    let dpr = 1;
    let N = 0;
    let logoW = 1;
    const zoom = 1;
    let t0 = performance.now();

    let hx = new Float32Array(0);
    let hy = new Float32Array(0);
    let hz = new Float32Array(0);
    let px = new Float32Array(0);
    let py = new Float32Array(0);
    let pz = new Float32Array(0);
    let vx = new Float32Array(0);
    let vy = new Float32Array(0);
    let vz = new Float32Array(0);
    let sx = new Float32Array(0);
    let sy = new Float32Array(0);
    let sz = new Float32Array(0);
    let ss = new Float32Array(0);
    let isO = new Uint8Array(0);

    let hole = 0;
    const hm = { x: 0, y: 0 };
    let arcs: Arc[] = [];
    let sparks: Spark[] = [];
    let nextArc = 0;
    let glints: Glint[] = [];
    let nextGlint = 0;
    let waves: Wave[] = [];
    let dX = 0;
    let dY = 0;
    let dT = 0;
    let embers: Ember[] = [];
    let nextEmber = 0;

    let PX = 0;
    let PY = 0;
    let cY = 1;
    let sY = 0;
    let cP = 1;
    let sP = 0;
    let FOV = 1;
    let CX = 0;
    let CYY = 0;
    let ZM = 1;

    let yaw = 0;
    let pitch = 0;
    let yawV = 0;
    let pitchV = 0;
    let interacted = false;
    let down = false;
    let lx = 0;
    let ly = 0;
    const mouse = { x: -9999, y: -9999 };

    const buckets: number[][] = [];
    for (let i = 0; i < NB * 2; i++) buckets.push([]);

    const colW: string[] = [];
    const colO: string[] = [];
    for (let i = 0; i < NB; i++) {
      const k = 0.35 + (0.65 * i) / (NB - 1);
      colW.push(`rgb(${(242 * k) | 0},${(242 * k) | 0},${(242 * k) | 0})`);
      colO.push(`rgb(${(255 * k) | 0},${(122 * k) | 0},${(26 * k) | 0})`);
    }

    const img = new Image();
    img.src = '/assets/particle-logo-r.png';

    const build = () => {
      if (destroyed || !img.complete || img.naturalWidth === 0) return;
      const rect = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);

      const s =
        (W >= 1024
          ? Math.min((W * 0.48) / BW, (H * 0.64) / BH)
          : Math.min((W * 0.72) / BW, (H * 0.56) / BH)) * logoScaleFactor;
      logoW = BW * s;

      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const o = off.getContext('2d');
      if (!o) return;

      o.drawImage(
        img,
        W / 2 - (BX + BW / 2 - 192) * s,
        H / 2 - (BY + BH / 2 - 288) * s,
        528 * s,
        387 * s
      );

      const d = o.getImageData(0, 0, W, H).data;
      const step = Math.max(W < 700 ? 5 : 4, Math.round(logoW / (W < 700 ? 80 : 110)));
      const layers = 5;
      const T = logoW * 0.12;
      const pts: number[] = [];

      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          const q = (y * W + x) * 4;
          const r = d[q];
          const g = d[q + 1];
          const b = d[q + 2];
          const w = r > 150 && g > 150 && b > 150;
          const or = r > 170 && r - b > 100;
          if (w || or) pts.push(x - W / 2, y - H / 2, or && !w ? 1 : 0);
        }
      }

      const cnt = pts.length / 3;
      N = cnt * layers;
      hx = new Float32Array(N);
      hy = new Float32Array(N);
      hz = new Float32Array(N);
      px = new Float32Array(N);
      py = new Float32Array(N);
      pz = new Float32Array(N);
      vx = new Float32Array(N);
      vy = new Float32Array(N);
      vz = new Float32Array(N);
      sx = new Float32Array(N);
      sy = new Float32Array(N);
      sz = new Float32Array(N);
      ss = new Float32Array(N).fill(1);
      arcs = [];
      sparks = [];
      embers = [];
      waves = [];
      glints = [];
      isO = new Uint8Array(N);

      let n = 0;
      const R = Math.max(W, H);
      for (let l = 0; l < layers; l++) {
        for (let j = 0; j < cnt; j++) {
          hx[n] = pts[j * 3] + (Math.random() - 0.5) * step * 0.6;
          hy[n] = pts[j * 3 + 1] + (Math.random() - 0.5) * step * 0.6;
          hz[n] = (l / (layers - 1) - 0.5) * T + ((Math.random() - 0.5) * T) / layers;
          isO[n] = pts[j * 3 + 2];
          const a = Math.random() * 6.283;
          const b2 = Math.random() * 3.14;
          const rr = R * (0.4 + Math.random() * 0.6);
          px[n] = Math.cos(a) * Math.sin(b2) * rr;
          py[n] = Math.sin(a) * Math.sin(b2) * rr;
          pz[n] = Math.cos(b2) * rr;
          n++;
        }
      }
      sz.fill(step * 0.55);
      t0 = performance.now();
    };

    const burst = () => {
      const f = logoW * 0.05;
      for (let n = 0; n < N; n++) {
        const a = Math.random() * 6.283;
        const b = Math.random() * 3.14;
        const m = f * (0.3 + Math.random());
        vx[n] += Math.cos(a) * Math.sin(b) * m;
        vy[n] += Math.sin(a) * Math.sin(b) * m;
        vz[n] += Math.cos(b) * m;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest('a, button')) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      down = true;
      interacted = true;
      lx = e.clientX;
      ly = e.clientY;
      dX = e.clientX;
      dY = e.clientY;
      dT = performance.now();
      onDragChange?.(true);

      if (e.pointerType === 'mouse' && e.detail > 1) {
        burst();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      const rx = e.clientX - r.left;
      const ry = e.clientY - r.top;

      if (down) {
        mouse.x = rx;
        mouse.y = ry;
        const dx = e.clientX - lx;
        const dy = e.clientY - ly;
        lx = e.clientX;
        ly = e.clientY;
        yawV = dx * 0.006;
        pitchV = dy * 0.006;
        yaw += yawV;
        pitch += pitchV;
      } else if (rx >= 0 && rx <= r.width && ry >= 0 && ry <= r.height) {
        mouse.x = rx;
        mouse.y = ry;
      } else {
        mouse.x = -9999;
        mouse.y = -9999;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (
        down &&
        e.type === 'pointerup' &&
        Math.hypot(e.clientX - dX, e.clientY - dY) < 6 &&
        performance.now() - dT < 300
      ) {
        const rc = cv.getBoundingClientRect();
        waves.push({
          x: e.clientX - rc.left,
          y: e.clientY - rc.top,
          born: performance.now(),
          r: 0,
          a: 1,
          bw: 10,
        });
        if (waves.length > 3) waves.shift();
      }
      if (down) {
        down = false;
        onDragChange?.(false);
      }
      if (e.pointerType !== 'mouse') {
        mouse.x = -9999;
        mouse.y = -9999;
      }
    };

    const onPointerLeave = () => {
      if (!down) {
        mouse.x = -9999;
        mouse.y = -9999;
      }
    };

    const onDoubleClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement | null)?.closest('a, button')) return;
      burst();
    };

    host.addEventListener('pointerdown', onPointerDown);
    host.addEventListener('pointerleave', onPointerLeave);
    host.addEventListener('dblclick', onDoubleClick);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const pj = (x: number, y: number, z: number) => {
      const x1 = x * cY + z * sY;
      const z1 = -x * sY + z * cY;
      const y2 = y * cP - z1 * sP;
      const z2 = y * sP + z1 * cP;
      const sc = (FOV / (FOV + z2)) * ZM;
      PX = CX + x1 * sc;
      PY = CYY + y2 * sc;
    };

    const mkArc = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      m: number,
      amp: number,
      life: number,
      w: number
    ) => {
      const p = new Float32Array((m + 1) * 3);
      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      for (let i = 0; i <= m; i++) {
        const t = i / m;
        const e = Math.sin(Math.PI * t) * amp;
        p[i * 3] = ax + dx * t + (Math.random() - 0.5) * 2 * e;
        p[i * 3 + 1] = ay + dy * t + (Math.random() - 0.5) * 2 * e;
        p[i * 3 + 2] = az + dz * t + (Math.random() - 0.5) * 2 * e;
      }
      arcs.push({ p, m, born: performance.now(), life, w });
      if (arcs.length > 30) arcs.shift();
      return p;
    };

    const sparkAt = (x: number, y: number, z: number, count: number) => {
      const f = logoW * 0.012;
      for (let i = 0; i < count; i++) {
        sparks.push({
          x,
          y,
          z,
          vx: (Math.random() - 0.5) * f,
          vy: (Math.random() - 0.5) * f,
          vz: (Math.random() - 0.5) * f,
          born: performance.now(),
          life: 250 + Math.random() * 350,
        });
      }
      if (sparks.length > 260) sparks.splice(0, sparks.length - 260);
    };

    const frame = (now: number) => {
      if (destroyed) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, W, H);

      if (!interacted) {
        const hv = mouse.x > -999;
        const tyw = hv ? (mouse.x / W - 0.5) * 0.65 : 0;
        const tpw = hv ? (mouse.y / H - 0.5) * 0.35 : 0;
        yaw += (tyw - yaw) * 0.05;
        pitch += (tpw - pitch) * 0.05;
      }

      if (!down) {
        yaw += yawV;
        pitch += pitchV;
        yawV *= 0.95;
        pitchV *= 0.95;
      }
      if (pitch > 1.5) pitch = 1.5;
      if (pitch < -1.5) pitch = -1.5;

      const sway = interacted
        ? 0
        : Math.sin((now - t0) / 1500) * 0.45 + 0.2 * Math.sin((now - t0) / 2300);
      const Y = yaw + sway;
      const P = pitch + (interacted ? 0 : Math.sin((now - t0) / 1900) * 0.1);
      const cy = Math.cos(Y);
      const sy_ = Math.sin(Y);
      const cp = Math.cos(P);
      const sp = Math.sin(P);
      const fov = logoW * 2.2;
      const cx = centerXRatio !== undefined ? W * centerXRatio : (W >= 1024 ? W * 0.68 : W * 0.5);
      const cyy = W >= 1024 ? H * 0.5 : H * 0.52;

      cY = cy;
      sY = sy_;
      cP = cp;
      sP = sp;
      FOV = fov;
      CX = cx;
      CYY = cyy;
      ZM = zoom;

      const k0 = now - t0 < 1000 ? 0.012 : 0.055;
      const hovering = !down && mouse.x > -999;
      if (hovering) {
        hm.x = mouse.x;
        hm.y = mouse.y;
      }
      hole += ((hovering ? 1 : 0) - hole) * 0.07;

      const act = hole > 0.01;
      const Rg = logoW * 0.22;
      const rh = logoW * 0.024 * zoom;
      const exx = cy;
      const exz = sy_;
      const eyx = sp * sy_;
      const eyy = cp;
      const eyz = -sp * cy;
      const zr = logoW * 0.6;

      if (act) {
        const R7 = rh * 8;
        const gr = ctx.createRadialGradient(hm.x, hm.y, rh, hm.x, hm.y, R7);
        gr.addColorStop(0, `rgba(255,150,50,${0.16 * hole})`);
        gr.addColorStop(0.3, `rgba(255,90,20,${0.07 * hole})`);
        gr.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.fillStyle = gr;
        ctx.fillRect(hm.x - R7, hm.y - R7, R7 * 2, R7 * 2);
      }

      for (let wj = waves.length - 1; wj >= 0; wj--) {
        const Wv = waves[wj];
        const ag = now - Wv.born;
        if (ag > 1100) {
          waves.splice(wj, 1);
          continue;
        }
        Wv.r = ag * logoW * 0.0013;
        Wv.a = 1 - ag / 1100;
        Wv.bw = logoW * 0.05;
      }

      const ph = (now % 3600) / 1500;
      const shineOn = ph < 1 && N > 0;
      const bandPos = -logoW * 0.62 + ph * logoW * 1.24;
      const bw = logoW * 0.045;

      for (let bi = 0; bi < buckets.length; bi++) buckets[bi].length = 0;
      const hotA: number[] = [];
      const hotB: number[] = [];

      for (let n = 0; n < N; n++) {
        const x = px[n];
        const y = py[n];
        const z = pz[n];
        const x1 = x * cy + z * sy_;
        const z1 = -x * sy_ + z * cy;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const sc = (fov / (fov + z2)) * zoom;
        const scx = cx + x1 * sc;
        const scy = cyy + y2 * sc;
        let kk = k0;
        let hot = 0;
        let sm = 1;

        if (act) {
          const dx = hm.x - scx;
          const dy = hm.y - scy;
          const d2 = dx * dx + dy * dy;
          const R = Rg * sc;
          if (d2 < R * R) {
            const dd = Math.sqrt(d2) || 1;
            const infl = hole * (1 - dd / R);
            const ux = dx / dd;
            const uy = dy / dd;
            const pull = infl * logoW * 0.0018 * (dd < rh * 5 ? 2 : 1);
            const sw = infl * logoW * 0.003;
            const svx = pull * ux - sw * uy;
            const svy = pull * uy + sw * ux;
            vx[n] += exx * svx + eyx * svy;
            vy[n] += eyy * svy;
            vz[n] += exz * svx + eyz * svy;
            kk = k0 * (1 - 0.92 * infl);
            if (infl > 0.5) hot = 2;
            else if (infl > 0.2) hot = 1;
            if (dd < rh * 1.4) sm = Math.max(0.15, dd / (rh * 1.4));
          }
        }

        for (let wi = 0; wi < waves.length; wi++) {
          const Wq = waves[wi];
          const wd = Math.hypot(scx - Wq.x, scy - Wq.y) || 1;
          const df = Math.abs(wd - Wq.r);
          if (df < Wq.bw) {
            const wf = (1 - df / Wq.bw) * Wq.a * logoW * 0.008;
            const wux = (scx - Wq.x) / wd;
            const wuy = (scy - Wq.y) / wd;
            vx[n] += (exx * wux + eyx * wuy) * wf;
            vy[n] += eyy * wuy * wf;
            vz[n] += (exz * wux + eyz * wuy) * wf;
          }
        }

        if (shineOn && !hot && Math.abs(hx[n] * 0.866 - hy[n] * 0.5 - bandPos) < bw) {
          hot = 2;
        }

        vx[n] += (hx[n] - x) * kk;
        vy[n] += (hy[n] - y) * kk;
        vz[n] += (hz[n] - z) * kk;
        vx[n] *= 0.88;
        vy[n] *= 0.88;
        vz[n] *= 0.88;
        px[n] = x + vx[n];
        py[n] = y + vy[n];
        pz[n] = z + vz[n];
        sx[n] = scx;
        sy[n] = scy;
        ss[n] = sm;

        if (hot === 2) hotB.push(n);
        else if (hot === 1) hotA.push(n);
        else {
          const dn = (z2 / zr) * -0.5 + 0.5;
          const b = dn < 0 ? 0 : dn >= 1 ? NB - 1 : (dn * NB) | 0;
          buckets[b * 2 + isO[n]].push(n);
        }
      }

      for (let bi = 0; bi < NB; bi++) {
        for (let c = 0; c < 2; c++) {
          const list = buckets[bi * 2 + c];
          if (!list.length) continue;
          ctx.fillStyle = c ? colO[bi] : colW[bi];
          for (let m = 0; m < list.length; m++) {
            const id = list[m];
            const s2 = sz[id] * (0.7 + (0.5 * bi) / NB) * zoom;
            ctx.fillRect(sx[id] - s2 / 2, sy[id] - s2 / 2, s2, s2);
          }
        }
      }

      const hl = [hotA, hotB];
      const hc = ['#ff9a3c', '#fff0d0'];
      for (let hi = 0; hi < 2; hi++) {
        ctx.fillStyle = hc[hi];
        for (let q = 0; q < hl[hi].length; q++) {
          const id2 = hl[hi][q];
          const s3 = sz[id2] * 1.05 * zoom * ss[id2];
          ctx.fillRect(sx[id2] - s3 / 2, sy[id2] - s3 / 2, s3, s3);
        }
      }

      if (act) {
        const rr = rh * hole;
        const rot = now * 0.0004;
        ctx.strokeStyle = `rgba(255,120,40,${0.16 * hole})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(hm.x, hm.y, rr * 2.6, rr * 0.8, rot, 0, 6.2832);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255,200,140,${0.35 * hole})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(hm.x, hm.y, rr * 2.6, rr * 0.8, rot, 0, 6.2832);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(hm.x, hm.y, rr, 0, 6.2832);
        ctx.fillStyle = '#000';
        ctx.fill();

        ctx.strokeStyle = `rgba(255,215,160,${0.55 * hole})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(hm.x, hm.y, rr * 1.06, 0, 6.2832);
        ctx.stroke();
      }

      for (let wr = 0; wr < waves.length; wr++) {
        const Wd = waves[wr];
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(255,170,90,${Wd.a * 0.35})`;
        ctx.beginPath();
        ctx.arc(Wd.x, Wd.y, Wd.r, 0, 6.2832);
        ctx.stroke();
      }

      if (now > nextArc && N > 0) {
        nextArc = now + 220 + Math.random() * 420;
        const reps = 1 + (Math.random() < 0.15 ? 1 : 0);
        for (let r2 = 0; r2 < reps; r2++) {
          let a = (Math.random() * N) | 0;
          let done = false;
          if (act && hole > 0.35 && Math.random() < 0.3) {
            for (let tr = 0; tr < 30; tr++) {
              const cc = (Math.random() * N) | 0;
              const ex = sx[cc] - hm.x;
              const ey = sy[cc] - hm.y;
              if (ex * ex + ey * ey < Rg * Rg * 0.6) {
                a = cc;
                done = true;
                break;
              }
            }
            if (done) {
              const u = (hm.x - cx) / zoom;
              const v = (hm.y - cyy) / zoom;
              const twx = exx * u + eyx * v;
              const twy = eyy * v;
              const twz = exz * u + eyz * v;
              const L = Math.hypot(twx - px[a], twy - py[a], twz - pz[a]);
              mkArc(
                px[a],
                py[a],
                pz[a],
                twx,
                twy,
                twz,
                9,
                L * 0.14,
                140 + Math.random() * 120,
                0.7 + Math.random() * 0.7
              );
              sparkAt(px[a], py[a], pz[a], 2);
            }
          }
          if (!done) {
            for (let tr2 = 0; tr2 < 10; tr2++) {
              const c2 = (Math.random() * N) | 0;
              const L2 = Math.hypot(px[c2] - px[a], py[c2] - py[a], pz[c2] - pz[a]);
              if (L2 > logoW * 0.04 && L2 < logoW * 0.24) {
                const pts = mkArc(
                  px[a],
                  py[a],
                  pz[a],
                  px[c2],
                  py[c2],
                  pz[c2],
                  8,
                  L2 * 0.18,
                  120 + Math.random() * 150,
                  0.7 + Math.random() * 0.8
                );
                if (Math.random() < 0.5) {
                  const f2 = L2 * 0.35;
                  mkArc(
                    pts[12],
                    pts[13],
                    pts[14],
                    pts[12] + (Math.random() - 0.5) * f2,
                    pts[13] + (Math.random() - 0.5) * f2,
                    pts[14] + (Math.random() - 0.5) * f2,
                    4,
                    f2 * 0.2,
                    100 + Math.random() * 100,
                    0.7
                  );
                }
                sparkAt(px[c2], py[c2], pz[c2], 2);
                break;
              }
            }
          }
        }
      }

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      for (let ai = arcs.length - 1; ai >= 0; ai--) {
        const A = arcs[ai];
        const age = (now - A.born) / A.life;
        if (age >= 1) {
          arcs.splice(ai, 1);
          continue;
        }
        const al = (1 - age) * (0.55 + 0.45 * Math.random());
        ctx.beginPath();
        for (let j = 0; j <= A.m; j++) {
          pj(A.p[j * 3], A.p[j * 3 + 1], A.p[j * 3 + 2]);
          if (j) ctx.lineTo(PX, PY);
          else ctx.moveTo(PX, PY);
        }
        ctx.strokeStyle = `rgba(70,160,255,${al * 0.2})`;
        ctx.lineWidth = A.w * 3;
        ctx.stroke();
        ctx.strokeStyle = `rgba(225,245,255,${al * 0.75})`;
        ctx.lineWidth = A.w * 1.2;
        ctx.stroke();
      }

      ctx.fillStyle = '#cfeaff';
      for (let si = sparks.length - 1; si >= 0; si--) {
        const S = sparks[si];
        const sa = 1 - (now - S.born) / S.life;
        if (sa <= 0) {
          sparks.splice(si, 1);
          continue;
        }
        S.x += S.vx;
        S.y += S.vy;
        S.z += S.vz;
        S.vx *= 0.95;
        S.vy *= 0.95;
        S.vz *= 0.95;
        pj(S.x, S.y, S.z);
        ctx.globalAlpha = sa;
        ctx.fillRect(PX - 1, PY - 1, 2.2, 2.2);
      }

      if (now > nextEmber && embers.length < 70) {
        nextEmber = now + 110 + Math.random() * 120;
        for (let te = 0; te < 20; te++) {
          const e2 = (Math.random() * N) | 0;
          if (isO[e2]) {
            embers.push({
              x: px[e2],
              y: py[e2],
              z: pz[e2],
              born: now,
              life: 1600 + Math.random() * 1600,
              sw: Math.random() * 6.28,
              s: 0.6 + Math.random() * 0.8,
            });
            break;
          }
        }
      }

      const ru = logoW * 0.0016;
      ctx.fillStyle = '#ff8a2a';
      for (let ei = embers.length - 1; ei >= 0; ei--) {
        const E = embers[ei];
        const ea = 1 - (now - E.born) / E.life;
        if (ea <= 0) {
          embers.splice(ei, 1);
          continue;
        }
        E.sw += 0.05;
        const sp2 = ru * E.s;
        E.x += -eyx * sp2 + Math.cos(E.sw) * ru * 0.35;
        E.y += -eyy * sp2;
        E.z += -eyz * sp2 + Math.sin(E.sw) * ru * 0.35;
        pj(E.x, E.y, E.z);
        ctx.globalAlpha = ea * 0.8;
        ctx.fillRect(PX - 1.2, PY - 1.2, 2.4, 2.4);
      }

      if (now > nextGlint && N > 0) {
        nextGlint = now + 130 + Math.random() * 220;
        for (let tg = 0; tg < 20; tg++) {
          const g2 = (Math.random() * N) | 0;
          if (!isO[g2] || Math.random() < 0.4) {
            glints.push({
              x: px[g2],
              y: py[g2],
              z: pz[g2],
              born: now,
              life: 500 + Math.random() * 500,
              s: 0.7 + Math.random() * 0.8,
            });
            break;
          }
        }
        if (glints.length > 16) glints.shift();
      }

      ctx.lineWidth = 1.1;
      for (let gi = glints.length - 1; gi >= 0; gi--) {
        const G = glints[gi];
        const ga = (now - G.born) / G.life;
        if (ga >= 1) {
          glints.splice(gi, 1);
          continue;
        }
        const gA = Math.sin(ga * Math.PI);
        pj(G.x, G.y, G.z);
        const GL = logoW * 0.022 * G.s * gA * zoom;
        ctx.globalAlpha = 1;
        ctx.strokeStyle = `rgba(255,255,255,${gA * 0.9})`;
        ctx.beginPath();
        ctx.moveTo(PX - GL, PY);
        ctx.lineTo(PX + GL, PY);
        ctx.moveTo(PX, PY - GL);
        ctx.lineTo(PX, PY + GL);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255,230,200,${gA * 0.45})`;
        const g3 = GL * 0.45;
        ctx.beginPath();
        ctx.moveTo(PX - g3, PY - g3);
        ctx.lineTo(PX + g3, PY + g3);
        ctx.moveTo(PX - g3, PY + g3);
        ctx.lineTo(PX + g3, PY - g3);
        ctx.stroke();

        ctx.fillStyle = `rgba(255,255,255,${gA})`;
        ctx.fillRect(PX - 1.2, PY - 1.2, 2.4, 2.4);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = requestAnimationFrame(frame);
    };

    const start = () => {
      if (destroyed) return;
      build();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(frame);
    };

    const observer = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(build, 150);
    });
    observer.observe(host);

    if (img.complete && img.naturalWidth) {
      start();
    } else {
      img.onload = start;
    }

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      observer.disconnect();
      host.removeEventListener('pointerdown', onPointerDown);
      host.removeEventListener('pointerleave', onPointerLeave);
      host.removeEventListener('dblclick', onDoubleClick);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [sectionRef, onDragChange, backgroundColor, centerXRatio, logoScaleFactor]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive 3D particle R logo"
      className="absolute inset-0 w-full h-full block pointer-events-none"
    />
  );
};
