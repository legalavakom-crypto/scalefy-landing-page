/* Scalefy — abertura da página (tela preta + marca + linha de progresso)
   Roda uma vez por sessão. Progresso baseado em tempo, com teto máximo,
   para nunca prender o usuário caso o evento load demore. */
(function () {
  "use strict";
  var intro = document.getElementById("intro");
  if (!intro) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var seen = false;
  try { seen = sessionStorage.getItem("scalefy-intro") === "1"; } catch (e) {}
  if (reduced || seen) { intro.remove(); return; }

  document.documentElement.classList.add("is-intro");
  var bar = intro.querySelector(".intro__line i");
  var MIN = 1800, CAP = 3000, loaded = false, finished = false;

  window.addEventListener("load", function () { loaded = true; });

  // 0 → 82% ao longo do tempo mínimo (transição CSS faz a suavização)
  requestAnimationFrame(function () { bar.style.transition = "width " + MIN + "ms cubic-bezier(.2,.7,.2,1)"; bar.style.setProperty("--w", "82%"); });

  function finish() {
    if (finished) return; finished = true;
    bar.style.transition = "width .35s ease-out";
    bar.style.setProperty("--w", "100%");
    setTimeout(function () {
      intro.classList.add("is-done");
      document.documentElement.classList.remove("is-intro");
      try { sessionStorage.setItem("scalefy-intro", "1"); } catch (e) {}
      setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 1000);
    }, 380);
  }
  var t0 = Date.now();
  var poll = setInterval(function () {
    var elapsed = Date.now() - t0;
    if ((loaded && elapsed >= MIN) || elapsed >= CAP) { clearInterval(poll); finish(); }
  }, 60);
})();
