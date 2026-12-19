/* ==========================================================================
   Scalefy — landing animada (estrutura inspirada em zuptos.com.br), JS puro
   • Lenis (scroll suave só na roda do mouse) + âncoras suaves
   • Fundo vivo (aurora) + véu preto por scroll
   • Header em pílula · push ao vivo no hero · parallax do hero
   • Picker: carrossel 3D por scroll com "portal" de saída
   • Showcase: nuvem de notificações → manifesto datilografado → passos
   • Reveals · marquee · taxas (celular com um dia simulado, tabela) · calculadora
   • Ribbon ondulado · FAQ · rastro luminoso no rodapé
   ========================================================================== */
(function () {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = window.matchMedia("(max-width: 900px)").matches;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (a, b, v) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const smooth = (k) => k * k * (3 - 2 * k);
  const easeOut2 = (k) => 1 - (1 - k) * (1 - k);
  const easeIn2 = (k) => k * k;
  const easeOut3 = (k) => 1 - Math.pow(1 - k, 3);
  const seg = (u, a, b) => clamp(0, 1, (u - a) / (b - a));
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  /* ---------- Sons (Web Audio, sintetizados — nada é baixado) ----------
     O navegador só libera áudio depois de um gesto (toque/clique/tecla); até lá ficam mudos.
     Botão no header silencia; a escolha fica salva. */
  const SFX = (() => {
    let ctx = null, master = null, muted = false, lastSale = 0;
    try { muted = localStorage.getItem("sc_muted") === "1"; } catch (e) {}
    const get = () => { if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); } return ctx; };
    const unlock = () => {
      const c = get(); if (!c) return;
      if (c.state === "suspended") c.resume();
      // iOS: um buffer mudo dentro do gesto destrava o áudio
      try { const b = c.createBuffer(1, 1, 22050), src = c.createBufferSource(); src.buffer = b; src.connect(c.destination); src.start(0); } catch (e) {}
    };
    ["touchstart", "touchend", "pointerdown", "mousedown", "keydown"].forEach((ev) => addEventListener(ev, unlock, { passive: true, capture: true }));
    const ready = () => { const c = get(); return c && c.state === "running" && !muted ? c : null; };
    const out = (c) => { if (!master) { master = c.createGain(); master.gain.value = 0.12; master.connect(c.destination); } return master; };
    function tone(c, o, dest) {
      const t0 = c.currentTime + (o.at || 0);
      const osc = c.createOscillator(); osc.type = o.type; osc.frequency.setValueAtTime(o.from, t0);
      osc.frequency.exponentialRampToValueAtTime(o.to, t0 + o.glide);
      const env = c.createGain(); env.gain.setValueAtTime(0, t0);
      env.gain.linearRampToValueAtTime(o.peak, t0 + (o.attack || 0.006)); env.gain.exponentialRampToValueAtTime(1e-4, t0 + o.decay);
      const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = o.cutoff;
      osc.connect(env); env.connect(lp); lp.connect(dest || out(c));
      osc.start(t0); osc.stop(t0 + o.decay + 0.05); osc.onended = () => lp.disconnect();
    }
    // letra digitada / apagada (manifesto)
    function tick() {
      const c = ready(); if (!c) return;
      const r = 0.92 + Math.random() * 0.16;
      tone(c, { type: "sine", from: 900 * r, to: 760 * r, glide: 0.02, peak: 0.22, decay: 0.04, cutoff: 2600 });
      tone(c, { type: "sine", from: 210 * r, to: 150 * r, glide: 0.03, peak: 0.5, decay: 0.07, cutoff: 750 });
    }
    function untick() {
      const c = ready(); if (!c) return;
      const r = 0.94 + Math.random() * 0.12;
      tone(c, { type: "sine", from: 620 * r, to: 420 * r, glide: 0.045, peak: 0.18, decay: 0.06, cutoff: 1800 });
      tone(c, { type: "sine", from: 170 * r, to: 110 * r, glide: 0.05, peak: 0.5, decay: 0.09, cutoff: 650 });
    }
    // venda: "cha-ching" de caixa registradora — gaveta (ruído curto) + dois sinos metálicos
    function chaching() {
      const c = ready(); if (!c) return;
      const now = c.currentTime; if (now - lastSale < 0.3) return; lastSale = now;
      const bus = c.createGain(); bus.gain.value = 0.3; bus.connect(c.destination);
      const n = c.createBuffer(1, Math.floor(c.sampleRate * 0.12), c.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const ns = c.createBufferSource(); ns.buffer = n;
      const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 3800;
      const ng = c.createGain(); ng.gain.value = 0.35;
      ns.connect(hp); hp.connect(ng); ng.connect(bus); ns.start(now);
      [[0.05, 2093], [0.16, 2794]].forEach(([at, f]) => {
        [[1, 0.5], [2.76, 0.16], [5.4, 0.06]].forEach(([k, g]) => tone(c, { at, type: "sine", from: f * k, to: f * k * 0.998, glide: 0.4, peak: g, attack: 0.003, decay: 0.75, cutoff: 12000 }, bus));
      });
      setTimeout(() => bus.disconnect(), 1400);
    }
    const btn = $("#sfxBtn");
    if (btn) {
      const paint = () => { btn.classList.toggle("is-muted", muted); btn.title = muted ? "Ativar som" : "Silenciar"; btn.setAttribute("aria-pressed", String(!muted)); };
      btn.addEventListener("click", () => { muted = !muted; try { localStorage.setItem("sc_muted", muted ? "1" : "0"); } catch (e) {} paint(); if (!muted) { unlock(); setTimeout(chaching, 80); } });
      paint();
    }
    return { tick, untick, chaching };
  })();

  /* ---------- Lenis ---------- */
  let lenis = null;
  if (!reduced && !isTouch && window.Lenis) {
    try {
      lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true, syncTouch: false });
      document.documentElement.classList.add("lenis");
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    } catch (e) { lenis = null; }
  }
  function scrollTo(target, opts) {
    const o = Object.assign({ offset: 0, duration: 1.3 }, opts || {});
    if (lenis) { lenis.scrollTo(target, o); return; }
    const y = typeof target === "number" ? target : target.getBoundingClientRect().top + window.scrollY + o.offset;
    window.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
  }
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (!id || id.length < 2) return;
      const el = document.getElementById(id.slice(1));
      if (!el) return;
      e.preventDefault();
      const off = parseFloat(getComputedStyle(el).paddingTop) < 60 ? -110 : -20;
      scrollTo(el, { offset: off, duration: 1.4 });
    });
  });

  /* ---------- Fundo vivo (aurora violeta) ---------- */
  let bgPaused = false;
  (function bg() {
    const cv = $("#bgCanvas"); if (!cv || reduced) return;
    const ctx = cv.getContext("2d");
    let w = 0, h = 0, t = 0, odd = false, dirty = true;
    const dpr = 0.4, N = isMobile ? 4 : 6, blobs = [];
    for (let i = 0; i < N; i++) blobs.push({ x: Math.random(), y: Math.random(), r: 0.25 + Math.random() * 0.3, vx: (Math.random() - 0.5) * 0.00035, vy: (Math.random() - 0.5) * 0.00035, hue: 212 + Math.random() * 14, a: 0.32 + Math.random() * 0.2, ph: Math.random() * Math.PI * 2 });
    const resize = () => { w = cv.width = Math.floor(innerWidth * dpr); h = cv.height = Math.floor(innerHeight * dpr); dirty = true; };
    resize(); addEventListener("resize", resize);
    function frame() {
      requestAnimationFrame(frame);
      odd = !odd; if ((bgPaused || odd || document.hidden) && !dirty) return;
      dirty = false; t += 0.032;
      ctx.globalCompositeOperation = "source-over"; ctx.fillStyle = "#080d18"; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (const b of blobs) {
        b.x += b.vx + Math.sin(t * 0.35 + b.ph) * 0.0006; b.y += b.vy + Math.cos(t * 0.28 + b.ph) * 0.0006;
        if (b.x < -0.2) b.x = 1.2; if (b.x > 1.2) b.x = -0.2; if (b.y < -0.2) b.y = 1.2; if (b.y > 1.2) b.y = -0.2;
        const R = b.r * Math.max(w, h) * (1 + Math.sin(t * 0.5 + b.ph) * 0.12);
        const g = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, R);
        // roxo profundo e discreto (sem brilho neon)
        g.addColorStop(0, `hsla(${b.hue},62%,30%,${b.a * 0.5})`); g.addColorStop(0.4, `hsla(${b.hue + 6},58%,20%,${b.a * 0.3})`); g.addColorStop(1, "hsla(216,60%,10%,0)");
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
    }
    frame();
  })();

  /* ---------- Header: pílula ao rolar ---------- */
  const header = $("#header");
  if (header) {
    let pill = null;
    const upd = () => { const s = (window.scrollY || 0) > 40; if (s !== pill) { header.classList.toggle("is-pill", s); pill = s; } };
    addEventListener("scroll", upd, { passive: true }); upd();
  }

  /* ---------- Notificações (hero + nuvem + celular) ---------- */
  const notifBody = (m) => `<div><b>${m[0]}</b><small>${m[1]}</small></div>`;
  const PUSHES = [
    ["R$ 1.842,00 vendidos de madrugada.", "E o dia nem começou.", "há 2m"],
    ["Venda aprovada!", "Valor: R$ 197,00", "agora", 1],
    ["Saque aprovado!", "Valor: R$ 12.500,00", "agora", 1],
    ["Bom dia. R$ 1.842,00 em vendas.", "Sua operação acordou antes de você.", "08:00"],
    ["Meio-dia. R$ 7.310,00 em vendas.", "Metade do dia, meta no caminho.", "12:00"],
    ["Cartão recuperado.", "Recusa revertida na 2ª tentativa.", "agora", 1],
    ["Status: R$ 11.480,00 acumulados.", "Tudo estável. Checkout rodando liso.", "16:00"],
    ["Adquirente B assumiu.", "Roteamento automático · 0 vendas perdidas.", "há 3m"],
    ["R$ 18.120,00 até agora.", "Venda caindo enquanto você janta.", "20:00"],
    ["Você vendeu R$ 24.980,00 hoje.", "Fechamento do dia. Bom descanso.", "23:00"],
    ["Venda aprovada!", "Valor: R$ 497,00", "agora", 1],
  ];
  (function push() {
    const el = $("#push"); if (!el || reduced) return;
    const t = $("#pushT"), s = $("#pushS"), tm = $("#pushTime");
    let i = 0, timer = 0;
    const show = () => {
      const m = PUSHES[i % PUSHES.length]; i++;
      t.textContent = m[0]; s.textContent = m[1]; tm.textContent = m[2];
      el.classList.toggle("tx", !!m[3]);
      el.classList.remove("is-out"); el.classList.add("is-in");
      timer = setTimeout(() => { el.classList.remove("is-in"); el.classList.add("is-out"); timer = setTimeout(show, 520); }, 3600);
    };
    timer = setTimeout(show, 1500);
    document.addEventListener("visibilitychange", () => { clearTimeout(timer); if (!document.hidden) timer = setTimeout(show, 400); });
  })();

  /* ---------- Picker: carrossel 3D + portal ---------- */
  const PK = { start: 0, end: 0, exitStart: 0, exitEnd: 0, portalPx: 0 };
  const picker = (function () {
    const sec = $("#picker"); if (!sec) return null;
    const pin = $(".picker__pin", sec), stage = $("#pickerStage", sec), cards = $$(".card3d", sec), N = cards.length;
    const dots = $("#pickerDots", sec), capT = $("#capTitle", sec), capS = $("#capSub", sec), next = $("#pickerNext", sec), ui = $(".picker__ui", sec), caption = $(".picker__caption", sec);
    const last = cards.find((c) => c.dataset.last), lastScreen = last && $(".screen", last);
    cards.forEach((_, k) => { const d = document.createElement("i"); if (!k) d.classList.add("on"); dots.appendChild(d); });
    const dotEls = $$("i", dots);
    const lights = cards.map((c) => $(".shot-light", c));
    let cur = -1, cardW = 760, lastP = 0;
    const measure = () => { cardW = cards[0].offsetWidth || cardW; };
    measure(); addEventListener("resize", measure, { passive: true });
    const spread = isMobile ? 1.12 : 1.2, rotMax = isMobile ? 30 : 42;
    const CAR = isMobile ? 0.88 : 0.9;
    const fade = { others: 1 }, zoom = { k: 0 };

    // geometria do card final dentro do pin (usada também pela nuvem)
    function geom() {
      let cy = stage.offsetHeight / 2, el = stage; while (el && el !== pin) { cy += el.offsetTop; el = el.offsetParent; }
      const vw = innerWidth, vh = innerHeight, cw = last.offsetWidth, ch = last.offsetHeight;
      const e = smooth(zoom.k), S = Math.max(vw / cw, vh / ch) * 1.04, s = 1 + (S - 1) * e;
      return { cw, ch, cy, vw, vh, e, s, cyk: cy + (vh / 2 - cy) * e };
    }
    function setCaption(idx) {
      const c = cards[idx], title = c.dataset.title || "";
      capT.innerHTML = Array.from(title).map((ch, k) => `<span style="--k:${k}">${ch === " " ? "&nbsp;" : ch}</span>`).join("");
      capS.textContent = c.dataset.sub || "";
      capS.classList.remove("swap"); void capS.offsetWidth; capS.classList.add("swap");
      dotEls.forEach((d, k) => d.classList.toggle("on", k === idx));
    }
    function place(p) {
      lastP = p;
      const g = geom();
      for (let k = 0; k < N; k++) {
        const d = k - p, ad = Math.abs(d), c = cards[k], isLast = !!c.dataset.last;
        let op = ad > 2.2 ? 0 : clamp(0, 1, 1.25 - ad * 0.4);
        op *= ad < 0.5 ? 1 : fade.others;
        const s = isLast ? g.s : 1, y = isLast ? (g.vh / 2 - g.cy) * g.e : 0;
        c.style.transform = `translate(-50%, -50%) translate3d(${(d * cardW * spread).toFixed(1)}px, ${y.toFixed(1)}px, ${(-ad * 200).toFixed(1)}px) rotateY(${clamp(-55, 55, -d * rotMax).toFixed(2)}deg) scale(${s.toFixed(4)})`;
        c.style.opacity = op.toFixed(3);
        c.style.zIndex = String(100 - Math.round(ad * 10));
        c.style.visibility = op <= 0.01 ? "hidden" : "visible";
      }
      const idx = Math.round(p);
      if (idx !== cur) { cur = idx; setCaption(idx); }
      // escuro → claro enquanto o card passa pelo centro (o 1º começa já no centro)
      lights.forEach((l, k) => { if (!l) return; const a = k ? k - 0.4 : 0.04, b = k ? k + 0.4 : 0.6; l.style.clipPath = `inset(0 0 0 ${((1 - clamp(0, 1, (p - a) / (b - a))) * 100).toFixed(2)}%)`; });
    }
    // saída (portal): cards laterais somem, legenda some, interior do card final escurece, card cresce até cobrir a tela
    function exit(t) {
      fade.others = 1 - easeIn2(seg(t, 0, 0.3));
      const c = 1 - seg(t, 0.1, 0.4);
      [caption, ui].forEach((el) => { el.style.opacity = c.toFixed(3); el.style.transform = `translateY(${(-16 * (1 - c)).toFixed(1)}px)`; });
      const inner = $(".mk-final__in", last); if (inner) inner.style.opacity = (1 - seg(t, 0.12, 0.37)).toFixed(3);
      lastScreen.style.setProperty("--dim", seg(t, 0.12, 0.42).toFixed(3));
      lastScreen.style.boxShadow = t > 0.12 ? "0 0 0 1px rgba(255,255,255,.14)" : "";
      zoom.k = seg(t, 0.15, 1);
      pin.style.opacity = t >= 0.96 ? "0" : "1";
      pin.style.visibility = t >= 0.99 ? "hidden" : "visible";
    }
    const range = () => { const r = sec.getBoundingClientRect(); const top = r.top + scrollY, len = sec.offsetHeight - innerHeight; return { top, len }; };
    function layout() {
      const { top, len } = range();
      PK.start = top; PK.end = top + len; PK.exitStart = top + len * CAR; PK.exitEnd = top + len; PK.portalPx = len * (1 - CAR);
    }

    if (reduced) {
      sec.classList.add("is-static"); place(0);
      next.addEventListener("click", () => place((cur + 1) % N));
      return { layout, place, geom, exit: () => {} };
    }
    let target = 0, shown = 0, raf = 0, entered = -1;
    const tick = () => {
      shown += (target - shown) * (isTouch ? 1 : 0.18);
      if (Math.abs(target - shown) < 0.0004) shown = target;
      const car = Math.min(1, shown / CAR);
      place(car * (N - 1));
      exit(seg(shown, CAR, 1));
      if (window.__renderPortal) window.__renderPortal();
      raf = Math.abs(target - shown) > 0 ? requestAnimationFrame(tick) : 0;
    };
    function onScroll() {
      const r = sec.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) return;
      target = clamp(0, 1, (scrollY - PK.start) / Math.max(1, PK.end - PK.start));
      const e = smooth(clamp(0, 1, (innerHeight * 0.9 - r.top) / (innerHeight * 0.8)));
      if (e !== entered) { entered = e; stage.style.setProperty("--e", e.toFixed(4)); }
      if (!raf) raf = requestAnimationFrame(tick);
    }
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", () => { layout(); onScroll(); }, { passive: true });
    layout(); place(0); onScroll();
    const goTo = (n) => scrollTo(PK.start + (PK.end - PK.start) * CAR * (n / (N - 1)), { duration: 1.2 });
    next.addEventListener("click", () => goTo(Math.min(N - 1, cur + 1)));
    dotEls.forEach((d, k) => d.addEventListener("click", () => goTo(k)));
    return { layout, place, geom, exit };
  })();

  /* ---------- Showcase: nuvem → manifesto → passos ---------- */
  (function showcase() {
    const sec = $("#showcase"); if (!sec || !picker) return;
    const cloud = $("#cloud"), veil = $("#veil"), m = $("#manifesto"), caret = $("#mCaret"), steps = $$(".step", sec);
    // manifesto quebrado em letras
    $$("span[data-text]", m).forEach((sp) => {
      sp.innerHTML = sp.dataset.text.split(" ").map((w) => '<span class="w">' + Array.from(w).map((ch) => `<span class="ch">${ch}</span>`).join("") + "</span>").join('<span class="ch sp">&nbsp;</span>');
    });
    const chars = $$(".ch", m);
    if (reduced) { chars.forEach((c) => (c.style.display = "inline-block")); return; }

    // nuvem: posições determinísticas (semente fixa)
    const CH = isMobile ? 34 : 70, chips = [];
    let seed = 42;
    const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const styles = ["", "", "chip--glass"];
    const ZI = '<span class="zicon"><svg><use href="#ssym"/></svg></span>';
    for (let i = 0; i < CH; i++) {
      const s = PUSHES[i % PUSHES.length];
      const el = document.createElement("div");
      el.className = "chip " + styles[Math.floor(rnd() * styles.length)] + (s[3] ? " tx" : "");
      el.innerHTML = `${ZI}${notifBody(s)}<span class="t">${s[2]}</span>`;
      el.style.zIndex = String(CH - i);
      cloud.appendChild(el);
      chips.push({ el, x: (rnd() - 0.5) * innerWidth * 2.4, y: (rnd() - 0.5) * innerHeight * 1.9, z0: -300 - (i / CH) * 3600 - rnd() * 80, r: (rnd() - 0.5) * 10, on: false });
    }
    const cam = { v: 0 };
    function renderCloud() {
      for (const c of chips) {
        const z = c.z0 + cam.v;
        let o = 0;
        if (z > -2600 && z < 480) o = z < -1600 ? (z + 2600) / 1000 : z > 260 ? 1 - (z - 260) / 220 : 1;
        o *= clamp(0, 1, cam.v / 120); o = clamp(0, 1, o);
        if (o <= 0.01) { if (c.on) { c.el.style.visibility = "hidden"; c.on = false; } continue; }
        if (!c.on) { c.el.style.visibility = "visible"; c.on = true; }
        c.el.style.transform = `translate(-50%, -50%) translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, ${z.toFixed(1)}px) rotate(${c.r.toFixed(2)}deg)`;
        c.el.style.opacity = o.toFixed(3);
      }
    }
    // datilografia
    let typedN = -1;
    function renderType(n) {
      n = Math.round(n); if (n === typedN) return;
      const prev = typedN; typedN = n;
      if (prev >= 0) { // som: letra nova ou apagada (rolando de volta)
        if (n > prev && chars[n - 1] && !chars[n - 1].classList.contains("sp")) SFX.tick();
        else if (n < prev && chars[n] && !chars[n].classList.contains("sp")) SFX.untick();
      }
      chars.forEach((c, i) => { c.style.display = i < n ? "inline-block" : "none"; });
      const line = (n > 0 ? chars[n - 1] : chars[0]).closest(".l1, .l2");
      if (caret.parentElement !== line) line.appendChild(caret);
    }
    // explosão: destino fixo por letra
    const burst = chars.map(() => ({ x: (rnd() - 0.5) * 1040, y: (rnd() - 0.5) * 760, r: (rnd() - 0.5) * 400, d: rnd() * 0.35 }));

    // linha do tempo em "unidades": 100px de scroll por letra na datilografia
    const PX_PER_CHAR = 100, pxPerUnit = (chars.length * PX_PER_CHAR) / 6;
    let PU = 0, total = 0, S = { start: 0, end: 0 };
    const portal = { k: 0 };
    function renderPortal() {
      const g = picker.geom();
      const halfW = g.cw * g.s / 2, halfH = g.ch * g.s / 2;
      const top = Math.max(0, g.vh / 2 - halfH), side = Math.max(0, g.vw / 2 - halfW), rad = Math.min(14 * g.s, 40) * (1 - g.e);
      cloud.style.transform = `translateY(${(g.cyk - g.vh / 2).toFixed(1)}px)`;
      cloud.style.clipPath = `inset(${top.toFixed(1)}px ${side.toFixed(1)}px ${top.toFixed(1)}px ${side.toFixed(1)}px round ${rad.toFixed(1)}px)`;
    }
    window.__renderPortal = renderPortal;

    function layout() {
      picker.layout();
      PU = PK.portalPx / pxPerUnit;
      total = PU + 14.7;
      sec.style.marginTop = -(innerHeight + PK.portalPx) + "px";
      sec.style.height = Math.round(total * pxPerUnit + innerHeight) + "px";
      const r = sec.getBoundingClientRect();
      S.start = r.top + scrollY; S.end = S.start + sec.offsetHeight - innerHeight;
    }
    const stepPlace = (el, y, rot, x) => { el.style.transform = `translate3d(${x.toFixed(1)}px, ${y}, 0) rotate(${rot.toFixed(2)}deg)`; };
    function render(u) {
      // portal: a nuvem nasce recortada dentro do card final
      cam.v = u < PU ? 700 * seg(u, 0, PU) : lerp(700, 4420, seg(u, PU + 0.05, PU + 3.15));
      renderCloud();
      cloud.style.opacity = (1 - seg(u, PU + 2.95, PU + 3.1)).toFixed(3);
      // cursor + datilografia
      const caretOn = u >= PU + 3.0 && u < PU + 9.6;
      caret.style.opacity = caretOn ? "1" : "0"; caret.style.visibility = caretOn ? "visible" : "hidden";
      renderType(chars.length * seg(u, PU + 3.1, PU + 9.1));
      // explosão das letras
      const ex = u - (PU + 9.7);
      chars.forEach((c, i) => {
        const b = burst[i], k = ex <= 0 ? 0 : easeIn2(seg(ex, b.d, b.d + 0.65));
        if (k <= 0) { c.style.transform = ""; c.style.opacity = ""; return; }
        c.style.transform = `translate(${(b.x * k).toFixed(1)}px, ${(b.y * k).toFixed(1)}px) rotate(${(b.r * k).toFixed(1)}deg)`;
        c.style.opacity = (1 - k).toFixed(3);
      });
      // passos
      const k0 = easeOut2(seg(u, PU + 10.0, PU + 11.0));
      const k1 = easeOut2(seg(u, PU + 10.9, PU + 11.9)), k1b = easeOut2(seg(u, PU + 12.0, PU + 12.8));
      const k2 = easeOut2(seg(u, PU + 11.9, PU + 12.9));
      const out = steps.map((_, i) => easeIn2(seg(u, PU + 13.5 + i * 0.05, PU + 14.5 + i * 0.05)));
      const yOf = (kin, kout) => (kin < 1 ? `${(120 * (1 - kin)).toFixed(2)}vh` : `${(-120 * kout).toFixed(2)}vh`);
      stepPlace(steps[0], yOf(k0, out[0]), -6 * k0, (isMobile ? 0 : -20) * k0);
      stepPlace(steps[1], yOf(k1, out[1]), 2 * k1b, (isMobile ? 0 : 10) * k1b);
      stepPlace(steps[2], yOf(k2, out[2]), 12 * k2, (isMobile ? 30 : 130) * k2);
      // recorte do portal acompanha o zoom do card
      portal.k = seg(u, PU * 0.15, PU); renderPortal();
    }
    // véu preto: calculado direto da posição de rolagem
    const REST = 0.6;
    function updateVeil(y) {
      const exitLen = PK.exitEnd - PK.exitStart;
      const inStart = PK.exitEnd - exitLen * 0.14, inEnd = PK.exitEnd - exitLen * 0.06;
      const outStart = S.start + (total - 0.8) * pxPerUnit, outEnd = S.start + total * pxPerUnit;
      let o;
      if (y <= inStart) o = 0;
      else if (y >= outEnd) o = REST;
      else if (y < inEnd) o = (y - inStart) / (inEnd - inStart);
      else if (y > outStart) o = 1 - (1 - REST) * (y - outStart) / (outEnd - outStart);
      else o = 1;
      veil.style.opacity = o.toFixed(3);
      bgPaused = o >= 0.98;
    }
    let target = 0, shown = 0, raf = 0;
    const tick = () => {
      shown += (target - shown) * (isTouch ? 1 : 0.3);
      if (Math.abs(target - shown) < 0.0005) shown = target;
      render(shown * total);
      raf = Math.abs(target - shown) > 0 ? requestAnimationFrame(tick) : 0;
    };
    function onScroll() {
      const y = scrollY;
      updateVeil(y);
      if (y < S.start - innerHeight * 2 || y > S.end + innerHeight * 2) return;
      target = clamp(0, 1, (y - S.start) / Math.max(1, S.end - S.start));
      if (!raf) raf = requestAnimationFrame(tick);
    }
    layout(); render(0); onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", () => { layout(); onScroll(); }, { passive: true });
    addEventListener("load", () => { layout(); onScroll(); });
  })();

  /* ---------- Reveals ---------- */
  (function reveals() {
    const els = $$(".rv");
    if (reduced || !("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
    const io = new IntersectionObserver((en) => { for (const e of en) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }, { threshold: 0, rootMargin: "0px 0px -12% 0px" });
    els.forEach((el) => io.observe(el));
  })();

  /* ---------- Marquee ---------- */
  $$("[data-marquee]").forEach((track) => {
    const items = Array.from(track.children); if (!items.length) return;
    let guard = 0;
    while (track.scrollWidth < innerWidth + 200 && guard++ < 8) items.forEach((it) => track.appendChild(it.cloneNode(true)));
    Array.from(track.children).forEach((it) => { const c = it.cloneNode(true); c.setAttribute("aria-hidden", "true"); track.appendChild(c); });
    track.style.setProperty("--dur", (track.scrollWidth / 2 / 55).toFixed(2) + "s");
    track.classList.add("is-ready");
  });

  /* ---------- Simulador de taxas: Scalefy x plataforma atual (por venda, por mês e em 12 meses) ---------- */
  (function sim() {
    const root = $("#calc"); if (!root || !$("#simPrice", root)) return;
    const Z = { pix: { pct: 5.99, fix: 1.99 }, card: { pct: 6.99, fix: 2.49 } }; // taxas Scalefy (provisórias)
    const price = $("#simPrice", root), sales = $("#simSales", root);
    const st = { m: "pix", plat: null };
    const fmt = (v) => { const s = brl(v), k = s.lastIndexOf(","); return `${s.slice(0, k)}<small>${s.slice(k)}</small>`; };
    const pctTxt = (r) => `${r.pct.toFixed(2).replace(".", ",")}% + ${brl(r.fix)}`;
    const shown = { zNet: 0, oNet: 0, diff: 0, m: 0, y: 0 };
    let raf = 0;
    const setRange = (el) => el.style.setProperty("--p", ((el.value - el.min) / (el.max - el.min) * 100).toFixed(2) + "%");
    function paint() {
      $("#zNet", root).innerHTML = fmt(shown.zNet); $("#oNet", root).innerHTML = fmt(shown.oNet);
      $("#perDiff", root).innerHTML = (shown.diff >= 0 ? "+ " : "− ") + fmt(Math.abs(shown.diff));
      $("#saveM", root).innerHTML = fmt(shown.m); $("#saveY", root).innerHTML = fmt(shown.y);
    }
    function run(animate) {
      const p = +price.value, n = +sales.value, z = Z[st.m], o = st.plat;
      const zf = p * z.pct / 100 + z.fix, of = p * o.pct / 100 + o.fix;
      const to = { zNet: p - zf, oNet: p - of, diff: of - zf, m: (of - zf) * n, y: (of - zf) * n * 12 };
      $("#simPriceV", root).innerHTML = fmt(p);
      $("#simSalesV", root).textContent = n.toLocaleString("pt-BR");
      setRange(price); setRange(sales);
      $$(".sim__presets", root).forEach((g) => { const v = $("#" + g.dataset.for, root).value; $$("button", g).forEach((b) => b.classList.toggle("is-on", b.dataset.v === v)); });
      $("#zFeeTag", root).textContent = pctTxt(z); $("#oFeeTag", root).textContent = pctTxt(o);
      $("#zFee", root).textContent = brl(zf); $("#oFee", root).textContent = brl(of);
      $("#zLess", root).textContent = of > zf ? `${Math.round((1 - zf / of) * 100)}% menor` : "—";
      $("#zLess", root).style.display = of > zf ? "" : "none";
      $("#zBar", root).style.setProperty("--w", Math.max(0, (p - zf) / p * 100).toFixed(2) + "%");
      $("#oBar", root).style.setProperty("--w", Math.max(0, (p - of) / p * 100).toFixed(2) + "%");
      $("#simMonthLbl", root).textContent = `Com ${n.toLocaleString("pt-BR")} vendas no mês`;
      $("#simGross", root).textContent = `${brl(p * n).replace(/,00$/, "")} em vendas no mês`;
      const from = Object.assign({}, shown), t0 = performance.now(), dur = animate && !reduced ? 600 : 0;
      cancelAnimationFrame(raf);
      const step = (now) => { const k = dur ? clamp(0, 1, (now - t0) / dur) : 1, e = easeOut3(k); for (const key in to) shown[key] = lerp(from[key], to[key], e); paint(); if (k < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }
    const plats = $$("#simPlats button", root);
    const pickPlat = (b) => {
      plats.forEach((x) => x.classList.toggle("is-on", x === b));
      st.plat = { pct: +b.dataset.pct, fix: +b.dataset.fix };
      $("#oBrand", root).innerHTML = b.querySelector("img").outerHTML + b.dataset.n;
    };
    plats.forEach((b) => b.addEventListener("click", () => { pickPlat(b); run(true); }));
    $$("#simPay button", root).forEach((b) => b.addEventListener("click", () => { st.m = b.dataset.m; $$("#simPay button", root).forEach((x) => x.classList.toggle("is-on", x === b)); run(true); }));
    $$(".sim__presets button", root).forEach((b) => b.addEventListener("click", () => { $("#" + b.parentNode.dataset.for, root).value = b.dataset.v; run(true); }));
    [price, sales].forEach((r) => r.addEventListener("input", () => run(false)));
    pickPlat(plats.find((b) => b.classList.contains("is-on")) || plats[0]);
    run(false);
    // números contam do zero quando o card aparece
    if (!reduced) new IntersectionObserver((en, io) => { if (!en[0].isIntersecting) return; io.disconnect(); Object.keys(shown).forEach((k) => (shown[k] = 0)); run(true); }, { threshold: 0.25 }).observe(root);
  })();

  /* ---------- Ribbon ondulado ---------- */
  (function ribbon() {
    const tp = $("#rbText"), wrap = $(".ribbonWrap"), rb = $("#ribbon"), gz = $("#rbZ"); if (!tp || !wrap) return;
    const label = "Feita por quem escala, pra quem escala", SEP = "          ", unit = label + SEP, REP = 12;
    tp.textContent = Array(REP).fill(unit).join("");
    const SZ = 48, zs = [];
    for (let k = 0; k < REP; k++) {
      const u = document.createElementNS("http://www.w3.org/2000/svg", "use");
      u.setAttribute("href", "#ssym"); u.setAttribute("class", "rb-z"); u.setAttribute("width", SZ); u.setAttribute("height", SZ); u.setAttribute("x", -SZ / 2); u.setAttribute("y", -SZ / 2);
      gz.appendChild(u); zs.push(u);
    }
    const placeZ = () => {
      for (let k = 0; k < REP; k++) {
        const i = k * unit.length + label.length + SEP.length / 2; // espaço do meio do separador
        try {
          const pt = tp.getStartPositionOfChar(i), pe = tp.getEndPositionOfChar(i), rot = tp.getRotationOfChar(i);
          zs[k].setAttribute("transform", `translate(${pt.x} ${pt.y - 18}) rotate(${rot})`); zs[k].style.display = "";
        } catch (e) { zs[k].style.display = "none"; }
      }
    };
    placeZ();
    if (reduced) return;
    // volta exatamente uma frase: o loop fica contínuo
    let span = 1500; try { span = tp.getComputedTextLength() / REP || span; } catch (e) {}
    if (document.fonts) document.fonts.ready.then(() => { try { span = tp.getComputedTextLength() / REP || span; } catch (e) {} placeZ(); });
    let off = 0, last = 0, visible = false;
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(wrap);
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (!visible) { last = now; return; }
      const dt = Math.min(64, now - (last || now)); last = now;
      off -= dt * 0.0536; if (off < -span) off += span;
      tp.setAttribute("startOffset", off.toFixed(1)); placeZ();
    };
    requestAnimationFrame(loop);
    const upd = () => {
      const r = wrap.getBoundingClientRect(), vh = innerHeight; if (r.bottom < 0 || r.top > vh) return;
      const k = clamp(0, 1, (vh - r.top) / (vh + r.height));
      rb.style.transform = `translate3d(${(80 - 160 * k).toFixed(1)}px, 0, 0) rotate(${(-2 + 3.5 * k).toFixed(2)}deg)`;
    };
    addEventListener("scroll", upd, { passive: true }); upd();
  })();

  /* ---------- Suporte: conversa com o gerente; as pílulas em volta acendem conforme o assunto ---------- */
  (function support() {
    const sec = $("#suporte"), body = $("#chatBody"); if (!sec || !body) return;
    const SCRIPT = [
      ["out", "Oi! Eu cuido da sua conta aqui na Scalefy. Precisou de qualquer coisa, fala direto comigo por aqui.", 0],
      ["in", "Show! Vou subir uma oferta nova na sexta e quero tudo redondo.", 0],
      ["out", "Já pedi pro time técnico revisar seu checkout, pixels e webhooks antes de ir pro ar.", 1],
      ["sys", "Checklist de lançamento criado · 12 itens", 3],
      ["out", "E no dia eu fico de olho na sua aprovação e no roteamento pra ajustar na hora.", 2],
      ["in", "Perfeito. Bora escalar!", 2],
    ];
    const pills = $$(".sv__pill", sec), status = $("#chatStatus");
    const stepTo = (k) => pills.forEach((p) => p.classList.toggle("is-on", +p.dataset.step === k));
    const typing = (on) => { status.textContent = on ? "digitando…" : "Scalefy · online agora"; status.classList.toggle("is-typing", on); };
    const add = (m) => {
      stepTo(m[2]);
      const el = document.createElement("div"); el.className = "msg msg--" + m[0]; el.textContent = m[1];
      body.appendChild(el);
      while (body.scrollHeight > body.clientHeight + 2 && body.children.length > 1) body.firstChild.remove();
      return el;
    };
    if (reduced) { SCRIPT.forEach(add); return; }
    let i = 0, timer = 0, running = false;
    const next = () => {
      if (!running) return;
      if (i >= SCRIPT.length) { timer = setTimeout(() => { body.innerHTML = ""; i = 0; next(); }, 4500); return; }
      const m = SCRIPT[i++];
      if (m[0] === "out") {
        const t = document.createElement("div"); t.className = "msg msg--out msg--typing"; t.innerHTML = "<i></i><i></i><i></i>"; body.appendChild(t); stepTo(m[2]); typing(true);
        timer = setTimeout(() => { t.remove(); typing(false); add(m); timer = setTimeout(next, 1600); }, 1300);
      } else { add(m); timer = setTimeout(next, m[0] === "sys" ? 1500 : 1900); }
    };
    new IntersectionObserver((en) => {
      if (en[0].isIntersecting && !running) { running = true; next(); }
      else if (!en[0].isIntersecting && running) { running = false; clearTimeout(timer); const tp = $$(".msg--typing", body); tp.forEach((t) => t.remove()); typing(false); if (tp.length) i--; }
    }, { threshold: 0.2 }).observe(body);
  })();

  /* ---------- Integrações: hub em órbita — cada venda dispara um feixe pra uma integração + log ao vivo ---------- */
  (function hub() {
    const root = $("#hub"); if (!root) return;
    const stage = $(".hub__stage", root), nodesEl = $("#hubNodes", root), svg = $("#hubBeams", root), core = $(".hub__core", root), list = $("#hubLog ul", root), saleEl = $("#hubSale", root);
    const EV = { "Meta Pixel": "Purchase enviado", "Google Ads": "Conversão registrada", "TikTok Pixel": "CompletePayment enviado", "ActiveCampaign": "Tag “comprador” aplicada", "LeadLovers": "Lead movido p/ clientes", "UTMify": "Venda atribuída à campanha", "MemberKit": "Acesso liberado", "Spedy": "Nota fiscal emitida", "Webhook": "POST /venda · 200 OK", "Voxuy": "Boas-vindas no WhatsApp", "Cademi": "Aluno matriculado" };
    // ícones reaproveitados das esteiras
    const seen = new Set(), items = [];
    $$(".marquee .lg").forEach((lg) => { const n = lg.textContent.trim(); if (seen.has(n) || !EV[n]) return; seen.add(n); items.push({ n, svg: lg.querySelector("img, svg").outerHTML }); });
    const NS = "http://www.w3.org/2000/svg";
    svg.innerHTML = '<defs><linearGradient id="hubGrad" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#8baefa" stop-opacity=".6"/><stop offset="1" stop-color="#8baefa" stop-opacity=".05"/></linearGradient></defs>';
    const N = items.map((it, i) => {
      const el = document.createElement("div"); el.className = "hub__node";
      el.innerHTML = `<div class="hub__tile">${it.svg}</div><span>${it.n}</span>`;
      nodesEl.appendChild(el);
      const line = document.createElementNS(NS, "line"); svg.appendChild(line);
      return { ...it, el, line, a0: (i / items.length) * Math.PI * 2, x: 0, y: 0 };
    });
    let W = 0, H = 0, cx = 0, cy = 0, rx = 0, ry = 0, ang = 0;
    const measure = () => { W = stage.clientWidth; H = stage.clientHeight; cx = W / 2; cy = H / 2; rx = W * 0.42; ry = H * 0.39; };
    measure(); addEventListener("resize", measure, { passive: true });
    function place() {
      N.forEach((p) => {
        const a = p.a0 + ang, d = (Math.sin(a) + 1) / 2; // 0 = fundo, 1 = frente
        p.x = cx + Math.cos(a) * rx; p.y = cy + Math.sin(a) * ry;
        const s = 0.72 + d * 0.38;
        p.el.style.transform = `translate(-50%, -50%) translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`;
        p.el.style.left = p.el.style.top = "0";
        p.el.style.zIndex = String(10 + Math.round(d * 30));
        p.el.style.opacity = (0.45 + d * 0.55).toFixed(3);
        p.line.setAttribute("x1", cx); p.line.setAttribute("y1", cy); p.line.setAttribute("x2", p.x.toFixed(1)); p.line.setAttribute("y2", p.y.toFixed(1));
        p.line.style.opacity = (0.25 + d * 0.75).toFixed(3);
      });
    }
    place();
    // venda → feixe até uma integração → ✓ + linha no log
    const VAL = [297, 97, 497, 197, 1497, 47, 997];
    let total = 0, count = 0, vi = 0, order = 0;
    const logEvent = (p, v) => {
      total += v; count++;
      saleEl.querySelector("b").textContent = brl(total);
      saleEl.querySelector("span").textContent = `${count} ${count === 1 ? "evento enviado" : "eventos enviados"} · 0 falhas`;
      const li = document.createElement("li");
      li.innerHTML = `<em>${p.svg}</em><div><b>${p.n}</b><small>${EV[p.n]}</small></div><time>${18 + Math.floor(Math.random() * 60)} ms</time>`;
      list.prepend(li);
      while (list.children.length > 5) list.lastChild.remove();
    };
    for (let k = 0; k < 5; k++) logEvent(N[(N.length - 5 + k) % N.length], VAL[(VAL.length - 5 + k) % VAL.length]);
    if (reduced) return;
    const shuffled = N.slice();
    const fire = () => {
      const p = shuffled[order++ % shuffled.length], v = VAL[vi++ % VAL.length];
      core.classList.remove("is-fire"); void core.offsetWidth; core.classList.add("is-fire");
      p.line.classList.add("is-on"); setTimeout(() => p.line.classList.remove("is-on"), 900);
      const dot = document.createElementNS(NS, "circle"); dot.setAttribute("r", "4"); svg.appendChild(dot);
      const t0 = performance.now(), D = 700;
      const run = (now) => {
        const k = Math.min(1, (now - t0) / D), e = easeOut3(k);
        dot.setAttribute("cx", (cx + (p.x - cx) * e).toFixed(1)); dot.setAttribute("cy", (cy + (p.y - cy) * e).toFixed(1));
        if (k < 1) return requestAnimationFrame(run);
        dot.remove();
        p.el.classList.add("is-hit"); setTimeout(() => p.el.classList.remove("is-hit"), 1400);
        logEvent(p, v);
      };
      requestAnimationFrame(run);
    };
    let visible = false, last = 0, nextFire = 0;
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0.15 }).observe(root);
    const loop = (now) => {
      requestAnimationFrame(loop);
      const dt = Math.min(64, now - (last || now)); last = now;
      if (!visible) return;
      ang += dt * 0.00012; place();
      if (now > nextFire) { fire(); nextFire = now + 1500; }
    };
    requestAnimationFrame(loop);
  })();

  /* ---------- Área de membros: destaque troca sozinho, fileiras em loop, "hover" automático e aviso de aluno novo ---------- */
  (function members() {
    const sec = $("#membros"), lap = sec && $(".lap", sec); if (!lap) return;
    $$(".nf__cards", sec).forEach((row) => { row.innerHTML += row.innerHTML; }); // duas voltas = loop contínuo
    if (reduced) return;
    const HERO = [
      ["Método Escala 7D", "Do primeiro produto ao checkout que vende no automático, em aulas curtas e diretas."],
      ["Copy que Vende", "Headlines, ofertas e páginas que convertem — com exemplos reais desmontados aula a aula."],
      ["Tráfego sem Mistério", "Campanhas do zero ao escalonamento, com métricas que importam e nada de achismo."],
    ];
    const bgs = $$(".nf__bg", sec), tEl = $("#nfTitle"), dEl = $("#nfDesc"), toast = $("#mbToast");
    let k = 0, timers = [];
    const swap = () => {
      k = (k + 1) % HERO.length;
      bgs.forEach((b, i) => b.classList.toggle("is-on", i === k));
      tEl.style.opacity = dEl.style.opacity = "0";
      setTimeout(() => { tEl.textContent = HERO[k][0]; dEl.textContent = HERO[k][1]; tEl.style.opacity = dEl.style.opacity = "1"; }, 500);
    };
    const hover = () => {
      const r = lap.getBoundingClientRect(), vis = $$(".nf__c, .nf__p", sec).filter((el) => { const q = el.getBoundingClientRect(); return q.left > r.left + r.width * 0.12 && q.right < r.right - r.width * 0.12; });
      if (!vis.length) return;
      const el = vis[Math.floor(Math.random() * vis.length)];
      el.classList.add("is-hover"); setTimeout(() => el.classList.remove("is-hover"), 1300);
    };
    const showToast = () => { toast.classList.add("is-on"); setTimeout(() => toast.classList.remove("is-on"), 2600); };
    new IntersectionObserver((en) => {
      timers.forEach(clearInterval); timers = [];
      if (!en[0].isIntersecting) return;
      timers.push(setInterval(swap, 5000), setInterval(hover, 2200), setInterval(showToast, 7000));
      setTimeout(showToast, 1500);
    }, { threshold: 0.3 }).observe(lap);
  })();

  /* ---------- Checkout otimizado: digita o cartão → aprova → Pix → boleto, em loop; itens da lista acompanham ---------- */
  (function checkout() {
    const sec = $("#checkout"); if (!sec) return;
    const vis = $(".cko__vis", sec), stage = $("#ckoStage"), ck = $("#ck"), feats = $$("#ckoFeats li", sec);
    const tabs = $$("#ckTabs span", sec), panes = $$(".ck__pane", sec), payT = $("#ckPayT"), pay = $("#ckPay");
    const num = $("#ckNum"), exp = $("#ckExp"), cvv = $("#ckCvv");
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    let alive = false, gen = 0;
    const feat = (k, d) => feats.forEach((f, i) => { f.classList.toggle("is-on", i === k); if (i === k) { f.style.setProperty("--d", d + "ms"); const b = $("b", f); b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; } });
    const tab = (t) => { tabs.forEach((s) => s.classList.toggle("is-on", s.dataset.t === t)); panes.forEach((p) => p.classList.toggle("is-on", p.dataset.p === t)); vis.dataset.s = t; payT.textContent = t === "card" ? "Pagar agora" : t === "pix" ? "Pagar com Pix" : "Gerar boleto"; };
    async function type(el, text, g) { el.parentNode.parentNode.classList.add("is-focus"); for (const ch of text) { if (g !== gen) return; el.textContent += ch; await wait(ch === " " ? 40 : 70); } el.parentNode.parentNode.classList.remove("is-focus"); }
    const reset = () => { [num, exp, cvv].forEach((e) => (e.textContent = "")); ck.classList.remove("is-ok"); vis.classList.remove("is-ok"); };
    async function loop() {
      const g = ++gen;
      while (alive && g === gen) {
        reset(); tab("card"); feat(1, 5200);
        await wait(700); await type(num, "•••• •••• •••• 1287", g); await type(exp, "12/28", g); await type(cvv, "•••", g);
        if (g !== gen) return;
        await wait(400); pay.classList.add("is-press"); await wait(160); pay.classList.remove("is-press");
        feat(0, 3200); ck.classList.add("is-ok"); vis.classList.add("is-ok"); await wait(3000);
        if (g !== gen) return;
        ck.classList.remove("is-ok"); vis.classList.remove("is-ok"); tab("pix"); feat(2, 6400); await wait(3200);
        if (g !== gen) return;
        tab("boleto"); await wait(3200);
      }
    }
    if (reduced) { tab("card"); num.textContent = "•••• •••• •••• 1287"; exp.textContent = "12/28"; cvv.textContent = "•••"; feat(2, 0); return; }
    new IntersectionObserver((en) => { const v = en[0].isIntersecting; if (v && !alive) { alive = true; loop(); } else if (!v && alive) { alive = false; gen++; } }, { threshold: 0.25 }).observe(vis);
    if (!isTouch) {
      sec.addEventListener("pointermove", (e) => { const r = vis.getBoundingClientRect(); stage.style.setProperty("--ry", (((e.clientX - r.left) / r.width - 0.5) * 14).toFixed(2) + "deg"); stage.style.setProperty("--rx", ((0.5 - (e.clientY - r.top) / r.height) * 10).toFixed(2) + "deg"); });
      sec.addEventListener("pointerleave", () => { stage.style.removeProperty("--ry"); stage.style.removeProperty("--rx"); });
    }
  })();

  /* ---------- FAQ ---------- */
  $$(".q").forEach((q) => {
    const btn = $(".q__btn", q), a = $(".q__a", q);
    const setH = (el, from, to, done) => {
      if (reduced) { el.style.height = to === "auto" ? "auto" : to + "px"; done && done(); return; }
      const toPx = to === "auto" ? el.scrollHeight : to;
      el.animate([{ height: from + "px" }, { height: toPx + "px" }], { duration: 500, easing: "cubic-bezier(.65,0,.35,1)" }).onfinish = () => { el.style.height = to === "auto" ? "auto" : to + "px"; done && done(); };
    };
    btn.addEventListener("click", () => {
      const open = q.classList.contains("open");
      $$(".q.open").forEach((o) => { if (o !== q) { o.classList.remove("open"); const oa = $(".q__a", o); setH(oa, oa.offsetHeight, 0); } });
      q.classList.toggle("open", !open);
      setH(a, a.offsetHeight, open ? 0 : "auto");
    });
  });

  /* ---------- Rodapé: rastro pixelado que segue o mouse ---------- */
  (function trail() {
    if (isMobile || isTouch || reduced) return;
    const foot = $("#footer"); if (!foot) return;
    foot.classList.add("has-trail");
    const cv = document.createElement("canvas"); cv.id = "trailCanvas"; foot.prepend(cv);
    const cur = document.createElement("div"); cur.id = "trailCursor"; foot.appendChild(cur);
    const ctx = cv.getContext("2d"), CELL = 26, pts = [];
    let w = 0, h = 0, mx = 0, my = 0, cx = 0, cy = 0, visible = false;
    const resize = () => { w = cv.width = foot.clientWidth; h = cv.height = foot.clientHeight; };
    resize(); addEventListener("resize", resize, { passive: true });
    foot.addEventListener("mouseenter", () => { cur.style.opacity = "1"; });
    foot.addEventListener("mouseleave", () => { cur.style.opacity = "0"; });
    foot.addEventListener("mousemove", (e) => {
      const r = foot.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
      const l = pts[pts.length - 1];
      if (!l || Math.hypot(l.x - mx, l.y - my) > 14) pts.push({ x: mx, y: my, t: performance.now() });
    });
    new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(foot);
    function frame() {
      requestAnimationFrame(frame);
      if (!visible) return;
      cx += (mx - cx) * 0.25; cy += (my - cy) * 0.25;
      cur.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      ctx.clearRect(0, 0, w, h);
      const now = performance.now();
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i], age = (now - p.t) / 1400;
        if (age > 1) { pts.splice(i, 1); continue; }
        const R = 90 * (1 - age * 0.35), a = (1 - age) * 0.55;
        ctx.fillStyle = `rgba(92, 146, 246,${(a * 0.75).toFixed(3)})`;
        const x0 = Math.floor((p.x - R) / CELL), x1 = Math.ceil((p.x + R) / CELL), y0 = Math.floor((p.y - R) / CELL), y1 = Math.ceil((p.y + R) / CELL);
        for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
          const qx = gx * CELL + CELL / 2, qy = gy * CELL + CELL / 2;
          if (Math.hypot(qx - p.x, qy - p.y) <= R) ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
        }
      }
    }
    frame();
  })();
})();
