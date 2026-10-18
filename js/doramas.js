(function () {
  "use strict";

  const catalog = [
    {
      id: "queen-of-tears", title: "Rainha das Lágrimas", englishTitle: "Queen of Tears",
      genres: ["Romance", "Drama"], country: "Coreia do Sul", year: 2024, episodes: 16,
      synopsis: "Uma herdeira de um império de lojas de departamento e seu marido enfrentam uma crise no casamento. Entre diferenças, reencontros e novos desafios, eles descobrem o que ainda os une."
    },
    {
      id: "crash-landing", title: "Pousando no Amor", englishTitle: "Crash Landing on You",
      genres: ["Romance", "Drama"], country: "Coreia do Sul", year: 2019, episodes: 16,
      synopsis: "Um acidente de parapente leva uma empresária sul-coreana à Coreia do Norte, onde um oficial decide ajudá-la a voltar para casa. Um encontro inesperado transforma a vida dos dois."
    },
    {
      id: "true-beauty", title: "Beleza Verdadeira", englishTitle: "True Beauty",
      genres: ["Romance", "Comédia"], country: "Coreia do Sul", year: 2020, episodes: 16,
      synopsis: "Após aprender técnicas de maquiagem, uma estudante recomeça em uma nova escola. Entre amizades e sentimentos inesperados, ela procura a confiança para mostrar quem realmente é."
    },
    {
      id: "business-proposal", title: "Pretendente Surpresa", englishTitle: "Business Proposal",
      genres: ["Romance", "Comédia"], country: "Coreia do Sul", year: 2022, episodes: 12,
      synopsis: "Ha-ri aceita ir a um encontro às cegas no lugar de uma amiga. O plano de espantar o pretendente dá errado quando ela descobre que ele é o presidente da empresa onde trabalha."
    },
    {
      id: "king-the-land", title: "Sorriso Real", englishTitle: "King the Land",
      genres: ["Romance", "Comédia"], country: "Coreia do Sul", year: 2023, episodes: 16,
      synopsis: "Em meio a uma disputa pela herança de um grupo de hotéis, um herdeiro avesso a sorrisos falsos conhece uma funcionária cujo entusiasmo começa a mudar sua maneira de ver o mundo."
    },
    {
      id: "my-demon", title: "Meu Demônio Favorito", englishTitle: "My Demon",
      genres: ["Romance", "Fantasia", "Suspense"], country: "Coreia do Sul", year: 2023, episodes: 16,
      synopsis: "Um demônio perde seus poderes após um encontro com uma jovem herdeira. Para recuperá-los, ele precisa permanecer ao lado dela, dando início a uma aliança tão improvável quanto perigosa."
    },
    {
      id: "attorney-woo", title: "Uma Advogada Extraordinária", englishTitle: "Extraordinary Attorney Woo",
      genres: ["Drama", "Comédia"], country: "Coreia do Sul", year: 2022, episodes: 16,
      synopsis: "Woo Young-woo, uma jovem advogada autista, inicia sua carreira em um grande escritório. Sua memória e seu olhar singular ajudam a resolver casos enquanto ela constrói novas relações."
    },
    {
      id: "twenty-five", title: "Vinte e Cinco, Vinte e Um", englishTitle: "Twenty-Five Twenty-One",
      genres: ["Romance", "Drama"], country: "Coreia do Sul", year: 2022, episodes: 16,
      synopsis: "No fim dos anos 1990, uma jovem esgrimista e um rapaz que tenta reconstruir a vida se aproximam. Juntos, eles atravessam os sonhos, as amizades e as descobertas da juventude."
    }
  ];

  const byId = new Map(catalog.map((drama) => [drama.id, drama]));
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
  const normalize = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const poster = (drama) => `assets/dorami/${drama.id}.jpg`;
  const icon = (name) => {
    const paths = {
      plus: '<path d="M12 5v14M5 12h14"/>',
      check: '<path d="m5 12 4 4L19 6"/>',
      close: '<path d="m6 6 12 12M18 6 6 18"/>',
      play: '<path d="m9 5 11 7-11 7Z" fill="currentColor" stroke="none"/>',
      previous: '<path d="m14 6-6 6 6 6"/>',
      next: '<path d="m10 6 6 6-6 6"/>'
    };
    return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.plus}</svg>`;
  };

  function readStorage(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (_) {
      return fallback;
    }
  }

  function readFavorites() {
    const value = readStorage("dorami:list", []);
    return new Set(Array.isArray(value) ? value.filter((id) => typeof id === "string" && byId.has(id)) : []);
  }

  function readProgress() {
    const value = readStorage("dorami:progress", {});
    const result = {};
    if (!value || typeof value !== "object" || Array.isArray(value)) return result;
    catalog.forEach((drama) => {
      const saved = value[drama.id];
      if (!saved || typeof saved !== "object" || !saved.episodes || typeof saved.episodes !== "object") return;
      const episodes = {};
      for (let episode = 1; episode <= drama.episodes; episode += 1) {
        const item = saved.episodes[episode];
        if (!item || !Number.isFinite(item.seconds) || item.seconds <= 2 || item.seconds > 86400) continue;
        episodes[episode] = {
          seconds: item.seconds,
          duration: Number.isFinite(item.duration) && item.duration > 0 ? item.duration : 0,
          updatedAt: Number.isFinite(item.updatedAt) ? item.updatedAt : 0
        };
      }
      const available = Object.keys(episodes);
      if (available.length) {
        const lastEpisode = Number(saved.lastEpisode);
        result[drama.id] = {
          lastEpisode: episodes[lastEpisode] ? lastEpisode : Number(available[available.length - 1]),
          episodes
        };
      }
    });
    return result;
  }

  const state = { view: "home", genre: "all", country: "all", query: "", favorites: readFavorites(), progress: readProgress() };
  let toastTimer;
  let currentPlayer = null;
  let playerLoadToken = 0;
  let lastProgressWrite = 0;
  const dialogTriggers = new WeakMap();

  function toast(message) {
    const element = $("#toast");
    if (!element) return;
    clearTimeout(toastTimer);
    element.textContent = message;
    element.classList.add("is-visible");
    toastTimer = setTimeout(() => element.classList.remove("is-visible"), 3200);
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_) {
      return false;
    }
  }

  function cardMarkup(drama, options = {}) {
    const saved = state.favorites.has(drama.id);
    const progress = options.continueWatching && state.progress[drama.id];
    const episode = progress ? progress.lastEpisode : null;
    const watched = progress ? progress.episodes[episode] : null;
    const percentage = watched && watched.duration ? Math.min(100, Math.round(watched.seconds / watched.duration * 100)) : 0;
    const action = progress ? `data-play="${drama.id}" data-episode="${episode}"` : `data-details="${drama.id}"`;
    return `<article class="drama-card${progress ? " drama-card--continue" : ""}">
      <div class="card-artwork">
        <button class="poster-button" type="button" ${action} aria-label="${progress ? "Continuar a prévia de" : "Ver detalhes de"} ${escapeHtml(drama.title)}">
          <img class="poster" src="${poster(drama)}" alt="Pôster de ${escapeHtml(drama.title)}" loading="lazy" decoding="async" width="400" height="600">
          <span class="card-hover-play">${icon("play")}</span>
          <span class="card-badge">${progress ? `Episódio ${episode} · prévia` : `${drama.episodes} episódios`}</span>
          ${progress ? `<span class="card-progress" role="progressbar" aria-label="Progresso da prévia" aria-valuenow="${percentage}" aria-valuemin="0" aria-valuemax="100"><span style="width:${percentage}%"></span></span>` : ""}
        </button>
        <button class="card-save${saved ? " is-saved" : ""}" type="button" data-save="${drama.id}" aria-label="${saved ? "Remover" : "Adicionar"} ${escapeHtml(drama.title)} ${saved ? "da" : "à"} minha lista" aria-pressed="${saved}">${icon(saved ? "check" : "plus")}</button>
      </div>
      <div class="card-info"><h3>${escapeHtml(drama.title)}</h3><div class="card-meta"><span>${drama.year}</span><span>${drama.genres[0]}</span></div></div>
    </article>`;
  }

  function matchesFilters(drama) {
    const query = normalize(state.query);
    const searchText = normalize([drama.title, drama.englishTitle, drama.country, ...drama.genres].join(" "));
    return (!query || searchText.includes(query)) && (state.genre === "all" || drama.genres.includes(state.genre)) && (state.country === "all" || drama.country === state.country);
  }

  function renderContinue() {
    const section = $("#continueSection");
    const grid = $("#continueGrid");
    if (!section || !grid) return;
    const titles = catalog.filter((drama) => state.progress[drama.id]).sort((a, b) => {
      const left = state.progress[a.id];
      const right = state.progress[b.id];
      return right.episodes[right.lastEpisode].updatedAt - left.episodes[left.lastEpisode].updatedAt;
    });
    section.hidden = state.view !== "home" || titles.length === 0;
    grid.innerHTML = titles.map((drama) => cardMarkup(drama, { continueWatching: true })).join("");
  }

  function updateSaveButtons() {
    $$("[data-save]").forEach((button) => {
      const drama = byId.get(button.dataset.save);
      if (!drama) return;
      const saved = state.favorites.has(drama.id);
      button.classList.toggle("is-saved", saved);
      button.setAttribute("aria-pressed", String(saved));
      button.setAttribute("aria-label", `${saved ? "Remover" : "Adicionar"} ${drama.title} ${saved ? "da" : "à"} minha lista`);
      button.innerHTML = `${icon(saved ? "check" : "plus")}${button.classList.contains("card-save") ? "" : `<span>${saved ? "Na minha lista" : "Minha lista"}</span>`}`;
    });
  }

  function render() {
    const favoritesView = state.view === "favorites";
    const results = catalog.filter((drama) => (!favoritesView || state.favorites.has(drama.id)) && matchesFilters(drama));
    const filtered = Boolean(state.query.trim()) || state.genre !== "all" || state.country !== "all";
    const home = state.view === "home";
    const grid = $("#catalogGrid");
    if (grid) grid.innerHTML = results.map((drama) => cardMarkup(drama)).join("");
    const romanceGrid = $("#romanceGrid");
    if (romanceGrid) romanceGrid.innerHTML = catalog.filter((drama) => drama.genres.includes("Romance")).slice(2, 6).map((drama) => cardMarkup(drama)).join("");
    if ($("#hero")) $("#hero").hidden = !home || filtered;
    if ($("#romanceSection")) $("#romanceSection").hidden = !home || filtered;
    if ($("#catalogTitle")) $("#catalogTitle").innerHTML = favoritesView ? "Sua próxima história está aqui" : filtered ? "Resultados para você" : 'Seu próximo favorito <span class="title-spark" aria-hidden="true">✦</span>';
    if ($("#catalogSubtitle")) $("#catalogSubtitle").textContent = favoritesView ? "Os doramas que você guardou para ver depois." : "Histórias que prendem. Personagens que ficam.";
    if ($("#catalogCount")) $("#catalogCount").textContent = `${results.length} ${results.length === 1 ? "dorama" : "doramas"}`;
    const heading = $("#viewHeading");
    if (heading) {
      heading.hidden = home && !filtered;
      if ($("h1", heading)) $("h1", heading).textContent = favoritesView ? "Minha lista" : home && filtered ? "Encontre sua próxima história" : "Explore o catálogo";
      if ($("p", heading)) $("p", heading).textContent = favoritesView ? "Suas histórias favoritas, sempre por perto." : "Descubra a história que vai conquistar você.";
    }
    const empty = $("#emptyState");
    if (empty) {
      empty.hidden = results.length > 0;
      const emptyFavorites = favoritesView && state.favorites.size === 0;
      if ($("h3", empty)) $("h3", empty).textContent = emptyFavorites ? "Sua lista está esperando uma boa história" : "Nenhum dorama encontrado";
      if ($("p", empty)) $("p", empty).textContent = emptyFavorites ? "Toque no + de um dorama para guardar seus favoritos aqui." : "Tente outro título ou remova os filtros para descobrir novas histórias.";
      if ($("#resetFilters")) $("#resetFilters").textContent = emptyFavorites ? "Explorar catálogo" : "Limpar filtros";
    }
    $$("#mainNav [data-view]").forEach((link) => {
      const active = link.dataset.view === state.view;
      link.classList.toggle("active", active);
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    $$("#genreFilters [data-genre]").forEach((button) => {
      const active = button.dataset.genre === state.genre;
      button.classList.toggle("active", active);
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if ($("#clearSearch")) $("#clearSearch").hidden = state.query.length === 0;
    renderContinue();
    updateSaveButtons();
  }

  function resetFilters() {
    state.query = "";
    state.genre = "all";
    state.country = "all";
    if ($("#searchInput")) $("#searchInput").value = "";
    if ($("#countryFilter")) $("#countryFilter").value = "all";
  }

  function setMenu(open) {
    const toggle = $("#mobileMenuToggle");
    const nav = $("#mainNav");
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    nav.classList.toggle("is-open", open);
  }

  function setView(view) {
    if (!["home", "catalog", "favorites"].includes(view)) return;
    state.view = view;
    resetFilters();
    setMenu(false);
    render();
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function toggleFavorite(id) {
    const drama = byId.get(id);
    if (!drama) return;
    const focusedButton = document.activeElement;
    const catalogButtons = $$("#catalogGrid [data-save]");
    const focusedIndex = catalogButtons.indexOf(focusedButton);
    const previouslySaved = state.favorites.has(id);
    if (previouslySaved) state.favorites.delete(id);
    else state.favorites.add(id);
    const persisted = saveStorage("dorami:list", Array.from(state.favorites));
    if (state.view === "favorites") {
      render();
      if (focusedIndex !== -1) {
        const remainingButtons = $$("#catalogGrid [data-save]");
        const nextFocus = remainingButtons[Math.min(focusedIndex, remainingButtons.length - 1)] || $("#resetFilters");
        nextFocus?.focus({ preventScroll: true });
      }
    } else updateSaveButtons();
    toast(`${drama.title} ${previouslySaved ? "removido da" : "adicionado à"} sua lista.${persisted ? "" : " Salvo somente nesta sessão."}`);
  }

  function showDialog(dialog, trigger) {
    if (!dialog) return;
    dialogTriggers.set(dialog, trigger || document.activeElement);
    dialog.showModal();
    document.body.classList.add("has-modal");
  }

  function closeDialog(dialog, restoreFocus = true) {
    if (!dialog || !dialog.open) return;
    if (!restoreFocus) dialogTriggers.delete(dialog);
    dialog.close();
  }

  function openDetails(id, trigger) {
    const drama = byId.get(id);
    const dialog = $("#detailsDialog");
    if (!drama || !dialog) return;
    dialog.setAttribute("aria-labelledby", "detailsTitle");
    dialog.innerHTML = `<div class="details-content">
      <div class="details-artwork"><img src="${id === "queen-of-tears" ? "assets/dorami/hero.jpg" : poster(drama)}" alt="${escapeHtml(drama.title)}" class="details-image"><button class="dialog-close" type="button" data-close="detailsDialog" aria-label="Fechar detalhes" autofocus>${icon("close")}</button></div>
      <div class="details-body"><p class="details-eyebrow">SÉRIE · ${escapeHtml(drama.country)}</p><h2 id="detailsTitle">${escapeHtml(drama.title)}</h2><p class="details-original-title">${escapeHtml(drama.englishTitle)}</p>
        <div class="details-meta"><span>${drama.year}</span><span>1 temporada</span><span>${drama.episodes} episódios</span></div>
        <div class="details-genres">${drama.genres.map((genre) => `<span>${genre}</span>`).join("")}</div>
        <p class="details-synopsis">${escapeHtml(drama.synopsis)}</p>
        <div class="details-actions"><button class="button button-primary" type="button" data-play="${id}">${icon("play")}<span>Experimentar o player</span></button><button class="button button-secondary" type="button" data-save="${id}"></button></div>
        <p class="preview-notice">Demonstração com vídeo de exemplo. Episódios completos ainda não disponíveis.</p>
        <div class="episodes-heading"><h3>Episódios</h3><label class="season-label"><span>Temporada</span><select aria-label="Selecionar temporada"><option value="1">Temporada 1</option></select></label></div>
        <div class="episode-list">${Array.from({ length: drama.episodes }, (_, index) => `<button class="episode-row" type="button" data-play="${id}" data-episode="${index + 1}" aria-label="Abrir prévia demonstrativa do episódio ${index + 1}"><span class="episode-number">${String(index + 1).padStart(2, "0")}</span><span class="episode-copy"><strong>Episódio ${index + 1}</strong><span>Prévia demonstrativa</span></span><span class="episode-play">${icon("play")}</span></button>`).join("")}</div>
      </div></div>`;
    updateSaveButtons();
    showDialog(dialog, trigger);
  }

  function savePlayerProgress() {
    if (!currentPlayer || !currentPlayer.ready) return;
    const video = $("video", $("#playerDialog"));
    if (!video || !Number.isFinite(video.currentTime) || video.currentTime <= 2) return;
    const { id, episode } = currentPlayer;
    const record = state.progress[id] || { lastEpisode: episode, episodes: {} };
    record.lastEpisode = episode;
    record.episodes[episode] = {
      seconds: video.currentTime,
      duration: Number.isFinite(video.duration) ? video.duration : 0,
      updatedAt: Date.now()
    };
    state.progress[id] = record;
    saveStorage("dorami:progress", state.progress);
  }

  function stopPlayer() {
    playerLoadToken += 1;
    const dialog = $("#playerDialog");
    const video = dialog && $("video", dialog);
    if (video) {
      savePlayerProgress();
      video.pause();
      currentPlayer = null;
      video.removeAttribute("src");
      video.load();
    }
    renderContinue();
  }

  function loadEpisode(episode, autoplay) {
    if (!currentPlayer) return;
    const drama = byId.get(currentPlayer.id);
    if (!Number.isInteger(episode) || episode < 1 || episode > drama.episodes) return;
    const dialog = $("#playerDialog");
    const video = $("video", dialog);
    savePlayerProgress();
    video.pause();
    currentPlayer.episode = episode;
    currentPlayer.ready = false;
    const loadToken = ++playerLoadToken;
    $("#playerEpisode", dialog).textContent = `Temporada 1 · Episódio ${episode}`;
    $("[data-player-previous]", dialog).disabled = episode === 1;
    $("[data-player-next]", dialog).disabled = episode === drama.episodes;
    $(".player-error", dialog).hidden = true;
    $(".player-status", dialog).textContent = autoplay ? "Carregando a prévia…" : "Prévia pronta. Aperte play para assistir.";
    const saved = state.progress[drama.id]?.episodes[episode];
    video.onloadedmetadata = () => {
      if (!currentPlayer || loadToken !== playerLoadToken) return;
      if (saved && Number.isFinite(video.duration) && saved.seconds < video.duration - 2) {
        try { video.currentTime = saved.seconds; } catch (_) { /* A prévia pode iniciar do começo se o vídeo não aceitar a busca. */ }
      }
      currentPlayer.ready = true;
      $(".player-status", dialog).textContent = autoplay ? "Vídeo de exemplo: Sintel." : "Prévia pronta. Aperte play para assistir.";
    };
    video.src = "https://media.w3.org/2010/05/sintel/trailer.mp4";
    video.load();
    if (autoplay) {
      const playRequest = video.play();
      if (playRequest) playRequest.catch(() => {
        if (currentPlayer && loadToken === playerLoadToken && !video.error) $(".player-status", dialog).textContent = "Aperte play para começar a prévia.";
      });
    }
  }

  function openPlayer(id, requestedEpisode, trigger) {
    const drama = byId.get(id);
    const dialog = $("#playerDialog");
    if (!drama || !dialog) return;
    const details = $("#detailsDialog");
    const returnTarget = details && details.open ? dialogTriggers.get(details) : trigger;
    closeDialog(details, false);
    const episode = Number(requestedEpisode) || state.progress[id]?.lastEpisode || 1;
    currentPlayer = { id, episode: Math.max(1, Math.min(drama.episodes, episode)) };
    dialog.setAttribute("aria-labelledby", "playerTitle");
    dialog.innerHTML = `<div class="player-content"><div class="player-heading"><div><p class="player-eyebrow">Player de demonstração · vídeo de exemplo</p><h2 id="playerTitle">${escapeHtml(drama.title)}</h2><p id="playerEpisode"></p></div><button class="dialog-close" type="button" data-close="playerDialog" aria-label="Fechar player" autofocus>${icon("close")}</button></div>
      <video class="demo-video" controls playsinline preload="metadata" aria-label="Vídeo de exemplo Sintel, não é um episódio de ${escapeHtml(drama.title)}"></video>
      <div class="player-error" role="status" hidden><p>Não foi possível carregar o vídeo. Verifique sua conexão e tente novamente.</p><button class="button button-secondary" type="button" data-retry-video>Tentar novamente</button></div>
      <div class="player-navigation"><button class="button button-secondary" type="button" data-player-previous>${icon("previous")}<span>Episódio anterior</span></button><span class="player-status" role="status"></span><button class="button button-secondary" type="button" data-player-next><span>Próximo episódio</span>${icon("next")}</button></div>
      <p class="player-disclaimer">Os episódios completos serão disponibilizados após a integração do catálogo licenciado.</p><p class="player-attribution">Vídeo de exemplo: <a href="https://durian.blender.org/" target="_blank" rel="noopener noreferrer">Sintel, Blender Foundation (CC BY 3.0)</a>. A mesma demonstração é utilizada em todos os episódios.</p></div>`;
    const video = $("video", dialog);
    video.addEventListener("timeupdate", () => {
      if (Date.now() - lastProgressWrite < 4000) return;
      lastProgressWrite = Date.now();
      savePlayerProgress();
    });
    video.addEventListener("pause", savePlayerProgress);
    video.addEventListener("ended", () => {
      savePlayerProgress();
      $(".player-status", dialog).textContent = "Prévia finalizada. Explore outros doramas no catálogo.";
    });
    video.addEventListener("error", () => {
      if (!currentPlayer || !dialog.open) return;
      $(".player-error", dialog).hidden = false;
      $(".player-status", dialog).textContent = "Vídeo indisponível no momento.";
    });
    showDialog(dialog, returnTarget);
    loadEpisode(currentPlayer.episode, true);
  }

  function initialize() {
    if (!$("#catalogGrid")) return;
    [$("#detailsDialog"), $("#playerDialog")].filter(Boolean).forEach((dialog) => {
      dialog.addEventListener("cancel", (event) => { event.preventDefault(); closeDialog(dialog); });
      dialog.addEventListener("click", (event) => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog(dialog);
      });
      dialog.addEventListener("close", () => {
        if (dialog.id === "playerDialog") stopPlayer();
        if (!$("dialog[open]")) document.body.classList.remove("has-modal");
        const trigger = dialogTriggers.get(dialog);
        if (trigger && !$("dialog[open]")) {
          const resumedCard = trigger.dataset.play && byId.has(trigger.dataset.play) ? $(`#continueGrid [data-play="${trigger.dataset.play}"]`) : null;
          const nextFocus = trigger.isConnected ? trigger : resumedCard || $("#mainNav [aria-current='page']");
          nextFocus?.focus({ preventScroll: true });
        }
        dialogTriggers.delete(dialog);
      });
    });

    document.addEventListener("click", (event) => {
      const target = event.target.closest("button, a");
      if (!target) return;
      if (target.dataset.view) { event.preventDefault(); setView(target.dataset.view); }
      else if (target.dataset.save) toggleFavorite(target.dataset.save);
      else if (target.dataset.details) openDetails(target.dataset.details, target);
      else if (target.dataset.play) openPlayer(target.dataset.play, target.dataset.episode, target);
      else if (target.dataset.close) closeDialog(document.getElementById(target.dataset.close));
      else if (target.hasAttribute("data-player-previous") && currentPlayer) loadEpisode(currentPlayer.episode - 1, false);
      else if (target.hasAttribute("data-player-next") && currentPlayer) loadEpisode(currentPlayer.episode + 1, false);
      else if (target.hasAttribute("data-retry-video") && currentPlayer) loadEpisode(currentPlayer.episode, true);
      else if (target.dataset.genre) { state.genre = target.dataset.genre; render(); }
    });
    $("#searchInput")?.addEventListener("input", (event) => { state.query = event.target.value; render(); });
    $("#countryFilter")?.addEventListener("change", (event) => { state.country = event.target.value; render(); });
    $("#clearSearch")?.addEventListener("click", () => {
      state.query = "";
      $("#searchInput").value = "";
      render();
      $("#searchInput").focus();
    });
    $("#resetFilters")?.addEventListener("click", () => {
      if (state.view === "favorites" && state.favorites.size === 0) setView("catalog");
      else { resetFilters(); render(); }
    });
    $("#mobileMenuToggle")?.addEventListener("click", (event) => setMenu(event.currentTarget.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && $("#mobileMenuToggle")?.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        $("#mobileMenuToggle").focus();
      }
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 900) setMenu(false); }, { passive: true });
    window.addEventListener("pagehide", savePlayerProgress);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) savePlayerProgress();
    });
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize, { once: true });
  else initialize();
})();
