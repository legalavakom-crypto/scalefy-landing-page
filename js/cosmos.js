/* ==========================================================================
   Scalefy — Cosmos layer (fixed canvas, particles + shooting stars)

   • Depth particles: three depth bands, each reacting to scroll with a
     different factor (near moves more), plus a barely-there idle drift.
   • Shooting stars: rare while idle, a little more likely while scrolling;
     max 2 at a time; different sizes/speeds; diagonal; short light trail;
     natural fade; white / lilac / faint magenta.
   • Visibility follows the page: the canvas fades in over sections marked
     data-cosmos="dark" (weighted by data-cosmos-strength) and fades out over
     light sections, so the universe "continues" without covering everything.
   • Paused when hidden/not visible; reduced motion → static particles only.
   ========================================================================== */
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = () => window.innerWidth < 768;
  const rand = (a, b) => a + Math.random() * (b - a);

  const canvas = document.getElementById("cosmos");
  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });

  let w = 0, h = 0, dpr = 1;
  let particles = [], stars = [];
  let scrollY = window.scrollY || 0, lastScrollY = scrollY, vel = 0;
  let visibility = 1, targetVis = 1;
  let t = 0, last = 0, raf = 0, running = false;
  let nextStar = 3;
  const darkSections = Array.from(document.querySelectorAll("[data-cosmos='dark']"));

  const TINTS = [
    [243, 239, 233], [243, 239, 233], [181, 202, 253], [181, 202, 253], [213, 232, 255], [121, 206, 249],
  ];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, small() ? 1.5 : 2);
    w = window.innerWidth; h = window.innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function populate() {
    const n = small() ? 14 : 34;
    particles = [];
    for (let i = 0; i < n; i++) {
      const z = Math.random();                    // 0 far … 1 near
      const tint = TINTS[Math.floor(Math.random() * TINTS.length)];
      particles.push({
        x: Math.random() * w, y: Math.random() * h, z,
        r: 0.45 + z * 0.9,
        a: 0.18 + z * 0.42,
        tint,
        vx: rand(-0.6, 0.6) * (0.3 + z), vy: rand(-0.4, 0.4) * (0.3 + z), // idle drift px/s
        ph: Math.random() * Math.PI * 2,
      });
    }
  }

  function spawnStar(strength) {
    if (stars.length >= 2) return;
    const fromLeft = Math.random() < 0.5;
    const size = Math.random();                   // drives length/width/speed
    const len = 50 + size * 130;
    const speed = 380 + size * 520;
    const ang = rand(0.42, 0.72);                 // radians, diagonal downward
    const dirx = Math.cos(ang) * (fromLeft ? 1 : -1), diry = Math.sin(ang);
    const tint = TINTS[Math.floor(Math.random() * TINTS.length)];
    stars.push({
      x: fromLeft ? rand(-0.1, 0.5) * w : rand(0.5, 1.1) * w,
      y: (clipRects[0] ? clipRects[0].top : 0) + rand(-0.08, 0.45) * (clipRects[0] ? clipRects[0].height : h),
      dirx, diry, speed, len,
      wdt: 0.6 + size * 1.0,
      life: 0, maxLife: rand(0.7, 1.35),
      tint, strength,
    });
  }

  // How much of the viewport is covered by dark sections (weighted)
  let clipRects = [];
  function computeVisibility() {
    let acc = 0; clipRects = [];
    for (const s of darkSections) {
      const r = s.getBoundingClientRect();
      const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, h);
      const overlap = bottom - top;
      if (overlap > 0) {
        const k = parseFloat(s.dataset.cosmosStrength) || 1;
        acc += (overlap / h) * k;
        clipRects.push({ top, height: overlap, k });
      }
    }
    return Math.min(1, acc);
  }

  function onScroll() {
    scrollY = window.scrollY || 0;
    targetVis = computeVisibility();
    start();
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now; t += dt;

    // scroll velocity (px/s), smoothed
    const dy = scrollY - lastScrollY; lastScrollY = scrollY;
    vel += ((dy / dt) - vel) * 0.25;
    visibility += (targetVis - visibility) * 0.08;

    // shooting stars: rare when idle, more likely while scrolling
    if (!reduced) {
      const moving = Math.abs(vel) > 60;
      nextStar -= dt * (moving ? 2.6 : 1);
      if (nextStar <= 0 && visibility > 0.15) {
        spawnStar(visibility);
        nextStar = moving ? rand(1.6, 3.2) : rand(6, 13);
      }
    }
    update(dt);
    draw();

    const idle = Math.abs(vel) < 2 && Math.abs(targetVis - visibility) < 0.01;
    if (idle && (reduced || visibility < 0.02)) { running = false; return; } // nothing to show
    raf = requestAnimationFrame(frame);
  }

  function update(dt) {
    if (!reduced) {
      for (const p of particles) {
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i];
      s.life += dt;
      s.x += s.dirx * s.speed * dt;
      s.y += s.diry * s.speed * dt;
      if (s.life > s.maxLife || s.y > h + 200 || s.x < -300 || s.x > w + 300) stars.splice(i, 1);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    if (visibility <= 0.01 || !clipRects.length) return;
    // never draw over light sections: clip to the visible dark areas
    ctx.save();
    ctx.beginPath();
    for (const c of clipRects) ctx.rect(0, c.top, w, c.height);
    ctx.clip();
    ctx.globalCompositeOperation = "screen";

    // particles with scroll parallax (near = larger factor), wrapped to viewport
    for (const p of particles) {
      const par = 0.12 + p.z * 0.42;
      let y = (p.y - scrollY * par) % h; if (y < 0) y += h;
      let x = p.x % w; if (x < 0) x += w;
      const tw = 0.85 + 0.15 * Math.sin(t * 0.6 + p.ph);
      const a = p.a * tw * visibility;
      const [r, g, b] = p.tint;
      ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
      ctx.beginPath(); ctx.arc(x, y, p.r, 0, Math.PI * 2); ctx.fill();
      if (p.z > 0.8) {
        ctx.fillStyle = `rgba(${r},${g},${b},${a * 0.16})`;
        ctx.beginPath(); ctx.arc(x, y, p.r * 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // shooting stars: gradient trail + soft head
    for (const s of stars) {
      const k = s.life / s.maxLife;
      const fade = Math.sin(k * Math.PI);           // in → out
      const a = fade * 0.9 * visibility;
      const x2 = s.x - s.dirx * s.len, y2 = s.y - s.diry * s.len;
      const [r, g, b] = s.tint;
      const grad = ctx.createLinearGradient(s.x, s.y, x2, y2);
      grad.addColorStop(0, `rgba(${r},${g},${b},${a})`);
      grad.addColorStop(0.3, `rgba(${r},${g},${b},${a * 0.45})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.strokeStyle = grad; ctx.lineWidth = s.wdt; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${a * 0.9})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.wdt * 0.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();
  }

  function start() {
    if (running || document.hidden) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize(); populate();
  targetVis = visibility = computeVisibility();
  draw();

  let rt = 0;
  window.addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(() => { resize(); populate(); targetVis = computeVisibility(); draw(); }, 200);
  }, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  if (!reduced) start();
})();
