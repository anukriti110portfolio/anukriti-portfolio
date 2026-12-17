"use client";

import { useEffect, useRef } from "react";
import { SKETCH_SCENE } from "@/components/sketchScene";
import styles from "./SketchScene.module.css";

/*
  Hand-sketched evening scene: a woman on a park bench sipping from a mug under a
  hurricane lantern. The SVG is static markup; this effect
  1. adds the bench shadow hatching,
  2. runs the 10 s loop (sip → lower → glance into the breeze),
  3. "draws" the sketch once on load,
  4. boils the line and flickers the lantern,
  5. pauses off-screen and respects reduced motion.
*/

type Pt = [number, number];

export default function SketchScene() {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const NS = "http://www.w3.org/2000/svg";
    const defs = svg.querySelector("defs")!;
    const $ = (id: string) => svg.querySelector<SVGElement>(`#${id}`)!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ---------- helpers ---------- */
    const el = (tag: string, attrs: Record<string, string> = {}) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      return n;
    };
    let s = 11;
    const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const f = (n: number) => n.toFixed(1);
    const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const ease = (t: number) => t * t * (3 - 2 * t);
    const seg = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a)));

    function smooth(pts: Pt[]) {
      let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
        d +=
          ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)}` +
          ` ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
      }
      return d;
    }

    function hatch(
      parent: Element,
      poly: Pt[],
      { gap = 4.2, angle = 62, skip = 0.15, op = [0.4, 0.35] } = {}
    ) {
      const id = "clip" + Math.round(rand() * 1e7);
      const cp = el("clipPath", { id });
      cp.appendChild(el("polygon", { points: poly.map((p) => p.join(",")).join(" ") }));
      defs.appendChild(cp);
      const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const R = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 4;
      const a = (angle * Math.PI) / 180, dx = Math.cos(a), dy = -Math.sin(a), nx = -dy, ny = dx;
      const g = el("g", { "clip-path": `url(#${id})` });
      for (let o = -R; o <= R; o += gap) {
        if (rand() < skip) continue;
        const t0 = -R * (0.55 + rand() * 0.45), t1 = R * (0.55 + rand() * 0.45);
        const x0 = cx + nx * o + dx * t0, y0 = cy + ny * o + dy * t0;
        const x1 = cx + nx * o + dx * t1, y1 = cy + ny * o + dy * t1;
        g.appendChild(
          el("path", {
            class: "ink thin",
            opacity: (op[0] + rand() * op[1]).toFixed(2),
            d: `M${f(x0)},${f(y0)} Q${f((x0 + x1) / 2 + (rand() - 0.5) * 1.4)},${f((y0 + y1) / 2 + (rand() - 0.5) * 1.4)} ${f(x1)},${f(y1)}`,
          })
        );
      }
      parent.appendChild(g);
    }

    /* ---------- bench shadow ---------- */
    const bh = $("benchHatch");
    bh.replaceChildren();
    hatch(bh, [[300, 555], [580, 555], [580, 563], [300, 563]], { gap: 3, angle: 30, skip: 0.25, op: [0.3, 0.3] });
    hatch(bh, [[312, 406], [566, 406], [566, 436], [312, 436]], { gap: 5, angle: 70, skip: 0.55, op: [0.15, 0.2] });

    /* ---------- the character ---------- */
    const tail = (d: string) => d.slice(d.indexOf(" C"));

    // one continuous, puffy sleeve from shoulder to wrist, gathered cuff at the end
    function sleeve(sh: Pt, elb: Pt, wr: Pt) {
      const P: Pt = [2 * elb[0] - (sh[0] + wr[0]) / 2, 2 * elb[1] - (sh[1] + wr[1]) / 2];
      const N = 26, L: Pt[] = [], R: Pt[] = [], C: Pt[] = [];
      const u1 = [elb[0] - sh[0], elb[1] - sh[1]], u2 = [wr[0] - elb[0], wr[1] - elb[1]];
      const cosB = (u1[0] * u2[0] + u1[1] * u2[1]) / (Math.hypot(u1[0], u1[1]) * Math.hypot(u2[0], u2[1]) || 1);
      const slim = 1 - 0.12 * clamp((1 - cosB) / 1.6);
      for (let i = 0; i <= N; i++) {
        const t = i / N, it = 1 - t;
        const x = it * it * sh[0] + 2 * it * t * P[0] + t * t * wr[0];
        const y = it * it * sh[1] + 2 * it * t * P[1] + t * t * wr[1];
        const dx = 2 * it * (P[0] - sh[0]) + 2 * t * (wr[0] - P[0]);
        const dy = 2 * it * (P[1] - sh[1]) + 2 * t * (wr[1] - P[1]);
        const m = Math.hypot(dx, dy) || 1, nx = -dy / m, ny = dx / m;
        const w = t <= 0.84 ? 13 + 6 * Math.sin((Math.PI * t) / 0.84) * slim : t <= 0.9 ? 13 - ((t - 0.84) / 0.06) * 4 : 9;
        const ax = 2 * (sh[0] - 2 * P[0] + wr[0]), ay = 2 * (sh[1] - 2 * P[1] + wr[1]);
        const cross = dx * ay - dy * ax, radius = Math.pow(m, 3) / (Math.abs(cross) || 1e-6);
        const hin = Math.min(w / 2, radius * 0.8), hl = cross > 0 ? hin : w / 2, hr = cross > 0 ? w / 2 : hin;
        C.push([x, y]);
        L.push([x + nx * hl, y + ny * hl]);
        R.push([x - nx * hr, y - ny * hr]);
      }
      const P2 = (p: Pt) => `${f(p[0])},${f(p[1])}`;
      const outline = (Lp: Pt[], Rp: Pt[]) =>
        `${smooth(Lp)} L${P2(Rp[Rp.length - 1])}${tail(smooth([...Rp].reverse()))} Z`;
      const stripes = (from: number) => {
        let d = "";
        for (let i = from; i <= 22; i += 3) d += `M${P2(L[i])} Q${P2(C[Math.min(i + 1, N)])} ${P2(R[i])} `;
        return d;
      };
      const k0 = 16, c0 = 23;
      let cuffD = `M${P2(L[c0])} L${P2(R[c0])} M${P2(L[N])} L${P2(R[N])}`;
      [0.25, 0.5, 0.75].forEach((a) => {
        const a0: Pt = [L[c0][0] + (R[c0][0] - L[c0][0]) * a, L[c0][1] + (R[c0][1] - L[c0][1]) * a];
        const a1: Pt = [L[N][0] + (R[N][0] - L[N][0]) * a, L[N][1] + (R[N][1] - L[N][1]) * a];
        cuffD += ` M${P2(a0)} L${P2(a1)}`;
      });
      return {
        full: outline(L, R),
        fullStripes: stripes(2),
        over: outline(L.slice(k0), R.slice(k0)),
        sides: `${smooth(L.slice(k0))} ${smooth(R.slice(k0))}`,
        overStripes: stripes(k0 + 1),
        cuff: cuffD,
      };
    }

    const SHR: Pt = [378, 353], SHL: Pt = [428, 355];
    const CUP_REST: Pt = [380, 430], CUP_MOUTH: Pt = [384.5, 331.5], CTRL: Pt = [366, 384];

    const HAIR: Pt[] = [
      [398, 257], [418, 259], [432, 268], [437, 284], [438, 300], [440, 318], [444, 332], [451, 343],
      [442, 352], [429, 353], [419, 346], [413, 331], [398, 331], [383, 331], [377, 346], [367, 353],
      [354, 352], [345, 343], [352, 332], [356, 318], [358, 300], [359, 284], [364, 268], [378, 259],
    ];
    function hairMove([x, y]: Pt, t: number, wind: number): Pt {
      const k = clamp((y - 288) / 62), side = x < 398 ? 0 : 1.4;
      return [
        x - wind * 11 * Math.pow(k, 1.3) + 2.6 * k * Math.sin(y / 11 + side - t * 3.1),
        y - wind * 2.5 * k * k + 1.4 * k * Math.sin(x / 9 - t * 2.6),
      ];
    }
    function hairShape(t: number, wind: number) {
      const pts = HAIR.map((p) => hairMove(p, t, wind));
      const n = pts.length;
      let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
      for (let i = 0; i < n; i++) {
        const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
        d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`;
      }
      return d + " Z";
    }
    function wisps(t: number, wind: number) {
      return [[352, 340, 0], [360, 348, 1.1], [444, 343, 2.2]]
        .map(([x, y, ph]) => {
          const pts: Pt[] = [];
          for (let d = 0; d <= 13; d += 1.5) {
            const k = d / 13;
            pts.push([
              x - d * (0.55 + 0.6 * wind) + 2.2 * k * Math.sin(d / 5 + ph - t * 4),
              y + d * 0.45 - wind * 3 * k + 1.5 * k * Math.sin(ph - t * 3),
            ]);
          }
          return smooth(pts);
        })
        .join(" ");
    }

    const T = 10;
    const head = $("head"), faceParts = $("faceParts"), hairBack = $("hairBack"), hairWisps = $("hairWisps");
    const lids = $("lids"), lashes = $("lashes"), mouth = $("mouth");
    const pupL = $("pupL"), pupR = $("pupR"), glintL = $("glintL"), glintR = $("glintR");
    const cup = $("cup"), steam = $("steam");
    lids.setAttribute("d", "M384.8,299.6 q4.2,2.8 8.4,0 M403,299.2 q4.1,2.6 8.2,0");

    function pose(t: number) {
      const p = (t / T) % 1;
      const raise = seg(p, 0.12, 0.38) - seg(p, 0.6, 0.84);
      const look = seg(p, 0.8, 0.87) - seg(p, 0.94, 0.995);
      const blink = Math.max(1 - Math.abs(p - 0.06) / 0.016, 1 - Math.abs(p - 0.905) / 0.016, 0);
      const eyes = Math.max(clamp((raise - 0.7) * 3.3), blink);
      const wind = 0.45 + 0.15 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 3.7);

      const nod = seg(p, 0.3, 0.44) - seg(p, 0.58, 0.72);
      head.setAttribute("transform", `translate(0 ${f(1.6 * nod - 1.2 * raise)}) rotate(${f(-2.5 * nod - 3.5 * look)} 398 334)`);
      faceParts.setAttribute("transform", `translate(${f(-0.6 * nod - 3.2 * look)} ${f(1.4 * nod - 0.6 * look)})`);
      hairBack.setAttribute("d", hairShape(t, wind));
      hairWisps.setAttribute("d", wisps(t, wind));
      const open = 1 - eyes;
      pupL.setAttribute("ry", f(3.3 * open + 0.05));
      pupR.setAttribute("ry", f(3.1 * open + 0.05));
      pupL.setAttribute("cx", f(389 - 1.3 * look));
      pupR.setAttribute("cx", f(407.2 - 1.3 * look));
      glintL.setAttribute("cx", f(389.9 - 1.3 * look));
      glintR.setAttribute("cx", f(408 - 1.3 * look));
      glintL.style.opacity = glintR.style.opacity = open > 0.5 ? "1" : "0";
      lashes.style.opacity = open.toFixed(2);
      lids.style.opacity = eyes.toFixed(2);
      const half = 5 - 2 * raise + 1.6 * look;
      mouth.setAttribute("d", `M${f(398.5 - half)},315.4 q${f(half)},${f(3.8 - 1.4 * raise + 1.8 * look)} ${f(2 * half)},-.5`);

      const q = raise, iq = 1 - q;
      const c: Pt = [
        iq * iq * CUP_REST[0] + 2 * iq * q * CTRL[0] + q * q * CUP_MOUTH[0],
        iq * iq * CUP_REST[1] + 2 * iq * q * CTRL[1] + q * q * CUP_MOUTH[1],
      ];
      const shR: Pt = [SHR[0], SHR[1] - 3 * q], shL: Pt = [SHL[0], SHL[1] - 1.5 * q];
      const wR: Pt = [c[0] - 10, c[1] + 4], wL: Pt = [418, 436];
      const bow = Math.sin(Math.PI * q);
      const eR: Pt = [368 - 2 * q - 2 * bow, 400 + 3 * q - 2 * bow];
      const eL: Pt = [438, 402 - 1.5 * q];
      ([["R", shR, eR, wR], ["L", shL, eL, wL]] as [string, Pt, Pt, Pt][]).forEach(([k, sh, e, w]) => {
        const sv = sleeve(sh, e, w);
        $("slv" + k).setAttribute("d", sv.full);
        $("slv" + k + "st").setAttribute("d", sv.fullStripes);
        $("slv" + k + "o").setAttribute("d", sv.over);
        $("slv" + k + "side").setAttribute("d", sv.sides);
        $("slv" + k + "ost").setAttribute("d", sv.overStripes);
        $("slv" + k + "cuff").setAttribute("d", sv.cuff);
      });
      cup.setAttribute("transform", `translate(${f(c[0])} ${f(c[1])}) rotate(${f(-6 * q * q)})`);
      steam.style.opacity = clamp(1 - raise * 1.6).toFixed(2);
    }

    /* ---------- draw itself once ---------- */
    pose(0);
    const timers: number[] = [];
    if (reduce) {
      svg.classList.add(styles.drawn);
    } else {
      const strokes = [...svg.querySelectorAll<SVGGeometryElement>("#sketch .ink")].filter(
        (n) => !n.closest(".no-reveal") && n.tagName !== "use" && n.tagName !== "g" && "getTotalLength" in n
      );
      strokes.forEach((n) => {
        const L = n.getTotalLength() + 1;
        n.style.strokeDasharray = String(L);
        n.style.strokeDashoffset = String(L);
      });
      svg.getBoundingClientRect();
      requestAnimationFrame(() =>
        strokes.forEach((n, i) => {
          n.style.transition = `stroke-dashoffset 1.1s cubic-bezier(.45,0,.25,1) ${(i / strokes.length) * 0.9}s`;
          n.style.strokeDashoffset = "0";
        })
      );
      timers.push(window.setTimeout(() => svg.classList.add(styles.drawn), 1300));
      timers.push(
        window.setTimeout(
          () => strokes.forEach((n) => (n.style.transition = n.style.strokeDasharray = n.style.strokeDashoffset = "")),
          2400
        )
      );
    }

    /* ---------- line boil + lantern ---------- */
    const noise = $("boilNoise");
    let seed = 1;
    let boilTimer: number | null = null;
    const startBoil = () => {
      if (boilTimer === null) boilTimer = window.setInterval(() => noise.setAttribute("seed", String((seed = (seed % 6) + 1))), 150);
    };
    const stopBoil = () => {
      if (boilTimer !== null) window.clearInterval(boilTimer);
      boilTimer = null;
    };

    const halo = $("halo"), flame = $("flame");
    flame.style.transformBox = "fill-box";
    flame.style.transformOrigin = "50% 100%";
    let raf: number | null = null, clock = 0, prev: number | null = null, jitter = 0, target = 0, lastPick = 0;
    function frame(now: number) {
      if (prev !== null) clock += Math.min(0.05, (now - prev) / 1000);
      prev = now;
      pose(clock);
      if (clock - lastPick > 0.3) {
        target = (Math.random() - 0.5) * 0.04;
        lastPick = clock;
      }
      jitter += (target - jitter) * 0.08;
      const breathe = Math.sin(clock * 0.8) * 0.04;
      halo.style.opacity = (0.86 + breathe + jitter).toFixed(3);
      halo.style.transform = `scale(${(1 + breathe * 0.35 + jitter * 0.2).toFixed(4)})`;
      flame.style.transform = `scale(${(1 + jitter * 0.6).toFixed(3)}, ${(1 + breathe * 0.6 + jitter).toFixed(3)})`;
      raf = requestAnimationFrame(frame);
    }

    if (reduce) {
      svg.pauseAnimations();
      halo.style.opacity = "0.9";
      return () => timers.forEach(clearTimeout);
    }

    const play = () => {
      svg.unpauseAnimations();
      startBoil();
      if (raf === null) {
        prev = null;
        raf = requestAnimationFrame(frame);
      }
    };
    const pause = () => {
      svg.pauseAnimations();
      stopBoil();
      if (raf !== null) cancelAnimationFrame(raf);
      raf = null;
    };
    play();
    const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? play() : pause()));
    io.observe(svg);
    const onVis = () => (document.hidden ? pause() : play());
    document.addEventListener("visibilitychange", onVis);

    return () => {
      pause();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className={styles.scene}
      viewBox="0 0 640 640"
      role="img"
      aria-label="Hand-sketched evening scene: a woman with a black bob, in a striped sweater and a Kalamkari shawl, sits on a park bench sipping from a terracotta mug, with a backpack full of books beside her, under a hurricane lantern on a lamp post, with birds in a soft blue evening sky."
      dangerouslySetInnerHTML={{ __html: SKETCH_SCENE }}
    />
  );
}
