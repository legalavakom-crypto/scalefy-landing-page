/* ==========================================================================
   Scalefy — UI behaviour
   Header state, mobile menu, scroll reveal, subtle parallax, editorial quote
   carousel, footer year.
   ========================================================================== */
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- Header ---------- */
  const header = $("#header");
  let scrolled = null;
  function onScroll() {
    const s = (window.scrollY || 0) > 40;
    if (s !== scrolled) { header.classList.toggle("is-scrolled", s); scrolled = s; }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const toggle = $("#menuToggle");
  const menu = $("#mobileMenu");
  function setMenu(open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    menu.hidden = !open;
    header.classList.toggle("is-open", open);
  }
  toggle.addEventListener("click", () => setMenu(menu.hidden));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  window.addEventListener("resize", () => { if (window.innerWidth > 900 && !menu.hidden) setMenu(false); }, { passive: true });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { setMenu(false); toggle.focus(); } });

  /* ---------- Players marquee: duplicate the set for a seamless loop ---------- */
  const track = $("#playersTrack");
  if (track) {
    const originals = Array.from(track.children);
    originals.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.classList.add("in");
      track.appendChild(clone);
    });
    const marquee = $("#playersMarquee");
    marquee.addEventListener("pointerdown", () => marquee.classList.add("is-paused"));
    document.addEventListener("pointerup", () => marquee.classList.remove("is-paused"));
  }

  /* ---------- Scroll reveal ---------- */
  const reveals = $$(".reveal");
  reveals.forEach((el) => { const d = el.getAttribute("data-delay"); if (d) el.style.setProperty("--delay", d + "ms"); });
  if (reduced || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      }
    }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- Subtle parallax ---------- */
  const parallaxEls = $$("[data-parallax]");
  if (parallaxEls.length && !reduced) {
    let ticking = false;
    const apply = () => {
      const vh = window.innerHeight;
      for (const el of parallaxEls) {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const k = parseFloat(el.dataset.parallax) || 0.04;
        const center = r.top + r.height / 2 - vh / 2;
        el.style.transform = `translate3d(0, ${(-center * k).toFixed(1)}px, 0)`;
      }
      ticking = false;
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(apply); } }, { passive: true });
    apply();
  }

  /* ---------- Scroll engine → CSS variables (parallax layers) ----------
     --p  : hero progress (0 at top, 1 when the hero has scrolled past)
     --vp : per dark section, viewport-relative position (-1 below … 0 centred … 1 above) */
  const hero = $(".hero");
  const orbital = $(".orbital");
  const pendingReveal = $$(".reveal, [data-scene], .module");
  const depthSections = $$("[data-cosmos]").filter((s) => s !== hero);
  if (!reduced) {
    let tick = false;
    const run = () => {
      const y = window.scrollY || 0, vh = window.innerHeight;
      if (hero) {
        const p = Math.min(1.25, Math.max(0, y / Math.max(1, hero.offsetHeight)));
        hero.style.setProperty("--p", p.toFixed(4));
      }
      if (orbital && !orbital.dataset.opened) {
        // Abre como uma seção normal: ao entrar na tela, a montagem roda uma vez (--s 0 → 1) e fica montada.
        const r = orbital.getBoundingClientRect();
        if (r.top < vh * 0.72) {
          orbital.dataset.opened = "1";
          const t0 = performance.now(), dur = 2600;
          const ease = (x) => 1 - Math.pow(1 - x, 3);
          const step = (now) => {
            const k = Math.min(1, (now - t0) / dur);
            orbital.style.setProperty("--s", ease(k).toFixed(4));
            if (k < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }
      }
      for (const s of depthSections) {
        const r = s.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const vp = (r.top + r.height / 2 - vh / 2) / vh;
        s.style.setProperty("--vp", Math.max(-1.5, Math.min(1.5, vp)).toFixed(4));
      }
      // Fallback for reveals/scenes (in addition to IntersectionObserver): anything already
      // inside the viewport gets revealed, so a fast jump/anchor never leaves content hidden.
      for (let i = pendingReveal.length - 1; i >= 0; i--) {
        const el = pendingReveal[i];
        if (el.classList.contains("in")) { pendingReveal.splice(i, 1); continue; }
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.94 && r.bottom > 0) { el.classList.add("in"); pendingReveal.splice(i, 1); }
      }
      tick = false;
    };
    window.addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    window.addEventListener("resize", () => { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* ---------- Player cards: discreet 3D tilt + edge glow following the pointer ---------- */
  if (window.matchMedia("(pointer: fine)").matches && !reduced) {
    $$("[data-tilt]").forEach((card) => {
      let raf = 0, tx = 0, ty = 0, mx = 50, my = 0;
      const render = () => {
        card.style.setProperty("--tx", tx.toFixed(2) + "deg");
        card.style.setProperty("--ty", ty.toFixed(2) + "deg");
        card.style.setProperty("--mx", mx.toFixed(1) + "%");
        card.style.setProperty("--my", my.toFixed(1) + "%");
        raf = 0;
      };
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        tx = (0.5 - y) * 4; ty = (x - 0.5) * 5; mx = x * 100; my = y * 100;
        if (!raf) raf = requestAnimationFrame(render);
      }, { passive: true });
      card.addEventListener("pointerleave", () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(render); });
    });
  }

  /* ---------- Pillars: per-card scroll progress (--g) + pointer parallax (--px/--py) ---------- */
  const pillars = $$("[data-pillar]");
  if (pillars.length) {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const updatePillars = () => {
      const vh = window.innerHeight;
      for (const p of pillars) {
        const r = p.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        // 0 when the card top reaches 92% of the viewport, 1 when it reaches 22%
        const g = reduced ? 1 : Math.min(1, Math.max(0, (vh * 0.92 - r.top) / (vh * 0.7)));
        p.style.setProperty("--g", g.toFixed(4));
        if (g > 0.95 && !p.hasAttribute("data-live")) p.setAttribute("data-live", "");
      }
    };
    let pt = false;
    window.addEventListener("scroll", () => { if (!pt) { pt = true; requestAnimationFrame(() => { updatePillars(); pt = false; }); } }, { passive: true });
    window.addEventListener("resize", updatePillars, { passive: true });
    updatePillars();
    if (fine && !reduced) {
      pillars.forEach((p) => {
        let raf = 0, x = 0, y = 0;
        const render = () => { p.style.setProperty("--px", x.toFixed(3)); p.style.setProperty("--py", y.toFixed(3)); raf = 0; };
        p.addEventListener("pointermove", (e) => {
          const r = p.getBoundingClientRect();
          x = ((e.clientX - r.left) / r.width - 0.5) * 2; y = ((e.clientY - r.top) / r.height - 0.5) * 2;
          if (!raf) raf = requestAnimationFrame(render);
        }, { passive: true });
        p.addEventListener("pointerleave", () => { x = 0; y = 0; if (!raf) raf = requestAnimationFrame(render); });
      });
    }
  }

  /* ---------- 3D scenes: staged entrance ---------- */
  const scenes = $$("[data-scene]");
  if (scenes.length) {
    if (reduced || !("IntersectionObserver" in window)) scenes.forEach((s) => s.classList.add("in"));
    else {
      const io3 = new IntersectionObserver((entries) => {
        for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io3.unobserve(en.target); }
      }, { threshold: 0.3 });
      scenes.forEach((s) => io3.observe(s));
    }
  }

  /* ---------- Orbital modules on mobile: enter one by one ---------- */
  const modules = $$(".module");
  if (modules.length) {
    const mq = window.matchMedia("(max-width: 900px)");
    if (reduced || !("IntersectionObserver" in window)) modules.forEach((m) => m.classList.add("in"));
    else {
      const io2 = new IntersectionObserver((entries) => {
        for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io2.unobserve(en.target); }
      }, { threshold: 0.25 });
      const arm = () => { if (mq.matches) modules.forEach((m) => io2.observe(m)); };
      arm(); mq.addEventListener("change", arm);
    }
  }

  /* ---------- Editorial quote carousel (1 / 5) ---------- */
  (function quotes() {
    const root = $("#quote");
    if (!root) return;
    const slides = $$(".quote__slide", root);
    const prev = $("#quotePrev"), next = $("#quoteNext"), count = $("#quoteCount");
    const n = slides.length;
    let i = 0, timer = 0, paused = false;

    function go(idx, user) {
      i = (idx + n) % n;
      slides.forEach((s, k) => s.classList.toggle("is-active", k === i));
      count.textContent = `${i + 1} / ${n}`;
      root.classList.remove("swap"); void root.offsetWidth; root.classList.add("swap");
      if (user) restart();
    }
    function restart() {
      clearInterval(timer);
      if (reduced) return;
      timer = setInterval(() => { if (!paused) go(i + 1); }, 7000);
    }
    prev.addEventListener("click", () => go(i - 1, true));
    next.addEventListener("click", () => go(i + 1, true));
    root.addEventListener("pointerenter", () => (paused = true));
    root.addEventListener("pointerleave", () => (paused = false));
    root.addEventListener("focusin", () => (paused = true));
    root.addEventListener("focusout", () => (paused = false));
    root.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") go(i - 1, true);
      if (e.key === "ArrowRight") go(i + 1, true);
    });
    // swipe
    let sx = 0, sy = 0, drag = false;
    root.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; drag = true; }, { passive: true });
    root.addEventListener("pointerup", (e) => {
      if (!drag) return; drag = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? i + 1 : i - 1, true);
    });
    root.addEventListener("pointercancel", () => (drag = false));

    go(0); restart();
    document.addEventListener("visibilitychange", () => (document.hidden ? clearInterval(timer) : restart()));
  })();

  /* ---------- Misc ---------- */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  // Placeholder actions (login / signup / contact) — wire to real URLs later
  $$("[data-action]").forEach((a) => {
    if (a.getAttribute("href") === "#") a.addEventListener("click", (e) => e.preventDefault());
  });
})();
