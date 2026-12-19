/* ==========================================================================
   Scalefy — Orbital arcs (Canvas 2D)
   Hundreds of micro points forming curved trajectories, concentrated at the
   bottom of a block (the Scalefy counterpart to a "ground"). Static geometry,
   points glide along the arcs almost imperceptibly. Pauses off-screen and
   with the tab hidden; reduced motion renders one frame.
   ========================================================================== */
(function () {
  "use strict";

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const isSmall = () => window.innerWidth < 768;

  function seeded(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  class Arcs {
    constructor(canvas, opts) {
      this.c = canvas;
      this.ctx = canvas.getContext("2d", { alpha: true });
      this.o = Object.assign({
        arcs: 5,            // number of trajectories
        density: 1,         // points multiplier
        seed: 3,
        speed: 1,           // drift speed multiplier (very slow)
        color: [181, 202, 253],
        accent: [70, 183, 239],
        band: [0.55, 1.05], // vertical band (fraction of height) where arcs live
        bow: 0.32,          // curvature
      }, opts || {});
      this.t = 0; this.last = 0; this.running = false; this.visible = true; this.raf = 0;
      this.frame = this.frame.bind(this);

      this.resize(); this.build(); this.draw();

      let rt = 0;
      window.addEventListener("resize", () => {
        clearTimeout(rt);
        rt = setTimeout(() => { this.resize(); this.build(); this.draw(); }, 180);
      }, { passive: true });

      if ("IntersectionObserver" in window) {
        new IntersectionObserver((en) => {
          this.visible = en[0].isIntersecting;
          this.visible ? this.start() : this.stop();
        }, { rootMargin: "40px" }).observe(this.c);
      } else this.start();
      document.addEventListener("visibilitychange", () => (document.hidden ? this.stop() : (this.visible && this.start())));
    }

    resize() {
      const r = this.c.getBoundingClientRect();
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.max(1, Math.round(r.width));
      this.h = Math.max(1, Math.round(r.height));
      this.c.width = Math.round(this.w * this.dpr);
      this.c.height = Math.round(this.h * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    // Each arc: quadratic curve across the width; points parameterised by u∈[0,1]
    build() {
      const rnd = seeded(this.o.seed * 9973);
      const w = this.w, h = this.h, o = this.o;
      const n = o.arcs;
      const perArc = Math.round((isSmall() ? 90 : 170) * o.density);
      this.arcs = [];
      for (let i = 0; i < n; i++) {
        const k = n === 1 ? 0.5 : i / (n - 1);
        const yBase = h * (o.band[0] + (o.band[1] - o.band[0]) * k);
        const bow = h * o.bow * (0.7 + 0.6 * k) * (1 + (rnd() - 0.5) * 0.2);
        const x0 = -w * 0.08, x1 = w * 1.08;
        const cx = w * (0.35 + rnd() * 0.3), cy = yBase - bow;
        const pts = [];
        for (let j = 0; j < perArc; j++) {
          // denser toward the centre of the arc, thinner at the ends
          const u = rnd();
          const weight = Math.sin(u * Math.PI);
          if (rnd() > 0.25 + 0.75 * weight) continue;
          pts.push({
            u, r: 0.5 + rnd() * 0.9,
            a: 0.18 + rnd() * 0.55 * weight,
            accent: rnd() < 0.14,
            sp: (0.004 + rnd() * 0.006) * o.speed * (rnd() < 0.5 ? 1 : -1),
            jitter: (rnd() - 0.5) * 6,
          });
        }
        this.arcs.push({ x0, x1, cx, cy, y0: yBase + 6, y1: yBase + 6, pts, alpha: 0.55 + 0.45 * (1 - k) });
      }
    }

    start() {
      if (this.running || prefersReduced.matches) return;
      this.running = true; this.last = performance.now();
      this.raf = requestAnimationFrame(this.frame);
    }
    stop() { this.running = false; cancelAnimationFrame(this.raf); }

    frame(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now; this.t += dt;
      this.draw();
      this.raf = requestAnimationFrame(this.frame);
    }

    bez(a, u) {
      const mt = 1 - u;
      return {
        x: mt * mt * a.x0 + 2 * mt * u * a.cx + u * u * a.x1,
        y: mt * mt * a.y0 + 2 * mt * u * a.cy + u * u * a.y1,
      };
    }

    draw() {
      const ctx = this.ctx, w = this.w, h = this.h, t = this.t, o = this.o;
      ctx.clearRect(0, 0, w, h);
      const [cr, cg, cb] = o.color, [ar, ag, ab] = o.accent;

      for (const a of this.arcs) {
        // faint guide line
        ctx.beginPath();
        ctx.moveTo(a.x0, a.y0);
        ctx.quadraticCurveTo(a.cx, a.cy, a.x1, a.y1);
        const g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
        g.addColorStop(0.5, `rgba(${cr},${cg},${cb},${0.16 * a.alpha})`);
        g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.stroke();

        for (const p of a.pts) {
          let u = (p.u + t * p.sp) % 1; if (u < 0) u += 1;
          const pos = this.bez(a, u);
          const edge = Math.sin(u * Math.PI); // fade at both ends
          const alpha = p.a * a.alpha * (0.35 + 0.65 * edge);
          ctx.beginPath();
          ctx.fillStyle = p.accent
            ? `rgba(${ar},${ag},${ab},${alpha})`
            : `rgba(${cr},${cg},${cb},${alpha})`;
          ctx.arc(pos.x, pos.y + p.jitter, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function init() {
    const n = document.getElementById("numbersArc");
    if (n) new Arcs(n, { arcs: 5, density: 1, seed: 3, band: [0.64, 1.04], bow: 0.3 });
    const c = document.getElementById("ctaArc");
    if (c) new Arcs(c, { arcs: 4, density: 0.8, seed: 11, band: [0.66, 1.08], bow: 0.28 });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
