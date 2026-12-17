(function () {
  const APP_VERSION = "5.1.6";
  const DEFAULT_THUMB = "https://i.ytimg.com/vi/Lfk-ytwkcKo/hqdefault.jpg";
  const SYNC_CHANNEL_NAME = "vaztoodix_site_sync_v516";

  const PAGE_CATEGORY_MAP = {
    "index.html": "Toutes",
    "": "Toutes",
    "mods.html": "Mods & APK",
    "switch.html": "Switch",
    "outils.html": "Outils RE",
    "lua-cheats.html": "Lua & Cheats",
    "termux.html": "Termux",
    "linux.html": "Linux",
    "ia.html": "IA & MCP",
    "ides.html": "IDEs",
    "communaute.html": "Communauté"
  };

  const CATEGORIES_LIST = [
    "Toutes",
    "Communauté",
    "Mods & APK",
    "Outils RE",
    "Pirate",
    "Lua & Cheats",
    "Termux",
    "Linux",
    "IA & MCP",
    "IDEs",
    "Switch"
  ];

  const LANGUAGES = [
    { code: "fr", label: "Français" },
    { code: "en", label: "English" },
    { code: "es", label: "Español" },
    { code: "de", label: "Deutsch" },
    { code: "pt", label: "Português" },
    { code: "ru", label: "Русский" },
    { code: "ar", label: "العربية" },
    { code: "zh", label: "中文" },
    { code: "ja", label: "日本語" },
    { code: "tr", label: "Türkçe" }
  ];

  const I18N = {
    fr: {
      categoriesTitle: "Catégories",
      languageTitle: "Langue",
      searchPlaceholder: "Rechercher dans toutes les cartes...",
      pageFilterAll: "Toutes les pages",
      pageFilterCurrent: "Page actuelle",
      communityTitle: "Catalogue Communauté",
      noCards: "Aucune carte trouvée pour ce filtre ou cette recherche.",
      memberSpace: "Espace membre / Guide",
      loginRegister: "Connexion / Créer un compte",
      connectedAs: "Connecté en tant que",
      favCat: "Catégorie favorite",
      guideDone: "Guide terminé",
      openLink: "Ouvrir / Télécharger"
    },
    en: {
      categoriesTitle: "Categories",
      languageTitle: "Language",
      searchPlaceholder: "Search across all cards...",
      pageFilterAll: "All pages",
      pageFilterCurrent: "Current page",
      communityTitle: "Community Catalog",
      noCards: "No cards found for this filter or search.",
      memberSpace: "Member area / Guide",
      loginRegister: "Sign in / Create account",
      connectedAs: "Signed in as",
      favCat: "Favorite category",
      guideDone: "Guide completed",
      openLink: "Open / Download"
    },
    es: {
      categoriesTitle: "Categorías",
      languageTitle: "Idioma",
      searchPlaceholder: "Buscar en todas las tarjetas...",
      pageFilterAll: "Todas las páginas",
      pageFilterCurrent: "Página actual",
      communityTitle: "Catálogo de la Comunidad",
      noCards: "No se encontraron tarjetas para este filtro o búsqueda.",
      memberSpace: "Cuenta / Guía",
      loginRegister: "Iniciar sesión / Crear cuenta",
      connectedAs: "Conectado como",
      favCat: "Categoría favorita",
      guideDone: "Guía completada",
      openLink: "Abrir / Descargar"
    }
  };

  const cookies = window.VazCookies || {
    setCookie: () => {},
    getCookie: () => null,
    deleteCookie: () => {}
  };

  function getLang() {
    const saved = cookies.getCookie("vaz_lang") || localStorage.getItem("vaz_lang") || "fr";
    return I18N[saved] ? saved : "fr";
  }

  function t(key) {
    const lang = getLang();
    return (I18N[lang] && I18N[lang][key]) || I18N.fr[key] || key;
  }

  function getCurrentPageFile() {
    const seg = window.location.pathname.split("/").pop();
    return seg || "index.html";
  }

  function readSharedSiteState() {
    let raw = {};
    try {
      raw = JSON.parse(localStorage.getItem("vaz_site_sync_state") || "{}") || {};
    } catch (_) {
      raw = {};
    }
    const pageFile = getCurrentPageFile();
    const defaultCat = PAGE_CATEGORY_MAP[pageFile] || raw.selectedCategory || "Toutes";
    return {
      version: APP_VERSION,
      selectedCategory: raw.selectedCategory || defaultCat,
      searchQuery: typeof raw.searchQuery === "string" ? raw.searchQuery : "",
      pageFilter: raw.pageFilter || "all",
      lang: raw.lang || getLang(),
      updatedAt: raw.updatedAt || Date.now()
    };
  }

  let state = {
    ...readSharedSiteState(),
    allCards: [],
    menuOpen: false,
    outsideBound: false,
    syncBound: false
  };

  let syncChannel = null;
  try {
    if ("BroadcastChannel" in window) {
      syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
    }
  } catch (_) {
    syncChannel = null;
  }

  function writeSharedSiteState(patch) {
    state = { ...state, ...patch, version: APP_VERSION, updatedAt: Date.now() };
    const payload = {
      version: APP_VERSION,
      selectedCategory: state.selectedCategory,
      searchQuery: state.searchQuery,
      pageFilter: state.pageFilter,
      lang: state.lang,
      updatedAt: state.updatedAt
    };
    try {
      localStorage.setItem("vaz_site_sync_state", JSON.stringify(payload));
      localStorage.setItem("vaz_preferred_category", state.selectedCategory);
      localStorage.setItem("vaz_lang", state.lang);
      cookies.setCookie("vaz_preferred_category", state.selectedCategory, 60);
      cookies.setCookie("vaz_lang", state.lang, 90);
    } catch (_) {}

    if (syncChannel) {
      try {
        syncChannel.postMessage(payload);
      } catch (_) {}
    }
  }

  function setLang(code) {
    const valid = LANGUAGES.some((l) => l.code === code) ? code : "fr";
    document.documentElement.lang = valid;
    writeSharedSiteState({ lang: valid });
    rerenderAll();
  }

  function normalizeImg(url) {
    const clean = (url || "").trim();
    if (!clean) return "";
    const blobMatch = clean.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
    if (blobMatch) {
      return `https://raw.githubusercontent.com/${blobMatch[1]}/${blobMatch[2]}/${blobMatch[3]}`;
    }
    return clean;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getCardLinks(row) {
    if (Array.isArray(row.links) && row.links.length) {
      return row.links.filter((l) => l && l.url).map((l) => ({
        label: l.label || t("openLink"),
        url: l.url
      }));
    }
    if (row.link) {
      return [{ label: t("openLink"), url: row.link }];
    }
    return [];
  }

  function inferPageForCard(row) {
    if (row.page_target) return String(row.page_target).trim();
    const cat = String(row.category || "").toLowerCase();
    if (cat.includes("switch")) return "switch.html";
    if (cat.includes("mod") || cat.includes("apk")) return "mods.html";
    if (cat.includes("outil") || cat.includes("re")) return "outils.html";
    if (cat.includes("lua") || cat.includes("cheat")) return "lua-cheats.html";
    if (cat.includes("termux")) return "termux.html";
    if (cat.includes("linux")) return "linux.html";
    if (cat.includes("ia") || cat.includes("mcp")) return "ia.html";
    if (cat.includes("ide")) return "ides.html";
    if (cat.includes("communaut")) return "communaute.html";
    return "index.html";
  }

  function collapseDetailsPanels() {
    document.querySelectorAll("details[open]").forEach((d) => {
      d.open = false;
    });
    document.querySelectorAll("*").forEach((el) => {
      if (el.closest("#vaz-menu-toolbar-wrap, #supabase-community-grid, #supabase-member-banner, #vazSlideDrawer")) return;
      const txt = (el.textContent || "").trim();
      if (txt === "Détails" && el.children.length === 0) {
        const host = el.closest(".box, .card, .panel, .details-box, section, div");
        if (host && host.offsetHeight > 80) {
          host.classList.add("vaz-collapsed-details");
        }
      }
    });
  }

  function hideHorizontalCategoryBars() {
    document.querySelectorAll("[data-vaz-categories], .categories-bar, .cat-nav, .category-tabs, nav.tabs, .nav-tabs, .icon-bar, .quick-icons").forEach((el) => {
      if (!el.closest("#vaz-menu-toolbar-wrap, #vazSlideDrawer")) {
        el.classList.add("vaz-hidden-cat-bar");
      }
    });

    document.querySelectorAll("div, nav, ul").forEach((el) => {
      if (el.closest("#vaz-menu-toolbar-wrap, #vazSlideDrawer, #supabase-community-grid, #supabase-member-banner")) return;
      const style = window.getComputedStyle(el);
      const isScrollRow = (style.overflowX === "auto" || style.overflowX === "scroll") && el.scrollWidth > el.clientWidth + 12;
      const hasCatLabels = /accueil|mods\s*&\s*apk|outils|pirate|lua|termux|linux|ia|ides/i.test(el.textContent || "");
      if (isScrollRow && hasCatLabels && el.offsetHeight < 120) {
        el.classList.add("vaz-hidden-cat-bar");
      }
    });
  }

  function ensureStyles() {
    if (document.getElementById("vaz-community-cards-style")) return;
    const style = document.createElement("style");
    style.id = "vaz-community-cards-style";
    style.textContent = `
      .vaz-hidden-cat-bar {
        display: none !important;
      }
      .vaz-collapsed-details {
        max-height: 40px !important;
        overflow: hidden !important;
      }
      #vaz-menu-toolbar-wrap {
        position: relative;
        z-index: 70;
        margin: 6px 0 10px;
      }
      .vaz-top-strip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .vaz-burger-btn {
        padding: 7px 13px;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.45);
        background: rgba(20, 20, 34, 0.96);
        color: #ffd700;
        font-weight: 900;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
      }
      .vaz-version-tag {
        font-size: 11px;
        color: #9da0b8;
        font-weight: 700;
      }
      /* Menu tiroir sortant de la gauche vers la droite */
      .vaz-slide-backdrop {
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.55);
        z-index: 110;
      }
      .vaz-slide-backdrop.open {
        display: block;
      }
      .vaz-slide-drawer {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        width: min(82vw, 310px);
        background: rgba(12, 12, 22, 0.99);
        border-right: 1px solid rgba(255, 215, 0, 0.38);
        padding: 16px 14px;
        overflow-y: auto;
        transform: translateX(-100%);
        transition: transform 0.22s ease;
        z-index: 120;
        box-shadow: 8px 0 28px rgba(0, 0, 0, 0.75);
      }
      .vaz-slide-drawer.open {
        transform: translateX(0);
      }
      .vaz-drawer-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 12px;
        padding-bottom: 8px;
        border-bottom: 1px solid rgba(255, 215, 0, 0.18);
      }
      .vaz-drawer-close {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 215, 0, 0.3);
        color: #ffd700;
        border-radius: 7px;
        padding: 4px 9px;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .vaz-drawer-section-title {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #ffd700;
        margin: 10px 0 7px;
      }
      .vaz-cat-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .vaz-cat-item {
        text-align: left;
        width: 100%;
        padding: 8px 11px;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.22);
        background: rgba(255, 255, 255, 0.04);
        color: #eceef8;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .vaz-cat-item:hover, .vaz-cat-item.active {
        background: rgba(255, 215, 0, 0.2);
        border-color: #ffd700;
        color: #ffd700;
      }
      .vaz-chip-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .vaz-chip {
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.25);
        background: rgba(255, 255, 255, 0.05);
        color: #e8eaf6;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .vaz-chip:hover, .vaz-chip.active {
        background: rgba(255, 215, 0, 0.2);
        border-color: #ffd700;
        color: #ffd700;
      }
      .vaz-toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        margin-top: 8px;
      }
      .vaz-search-input {
        flex: 1 1 200px;
        min-width: 150px;
        padding: 8px 11px;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.3);
        background: rgba(8, 8, 16, 0.92);
        color: #fff;
        font-size: 12px;
      }
      .vaz-search-input:focus {
        outline: none;
        border-color: #ffd700;
      }
      .vaz-select {
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.3);
        background: rgba(8, 8, 16, 0.94);
        color: #fff;
        font-size: 12px;
      }
      /* Grille de cartes : 1 place ou 2 places */
      .vaz-sb-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        margin-top: 10px;
      }
      .vaz-sb-card {
        grid-column: span 1;
        background: rgba(20, 20, 34, 0.9);
        border: 1px solid rgba(255, 215, 0, 0.25);
        border-radius: 12px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 7px;
        color: #e8e8f0;
      }
      .vaz-sb-card.span-2 {
        grid-column: span 2;
      }
      .vaz-sb-img {
        width: 100%;
        max-height: 155px;
        object-fit: cover;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.22);
      }
      .vaz-sb-title {
        font-size: 14px;
        font-weight: 800;
        color: #ffd700;
      }
      .vaz-sb-meta {
        font-size: 11px;
        color: #9da0b8;
      }
      .vaz-sb-desc {
        font-size: 12px;
        line-height: 1.45;
        color: #d0d2e4;
      }
      .vaz-sb-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .vaz-sb-tag {
        font-size: 10px;
        padding: 2px 7px;
        border-radius: 6px;
        background: rgba(255, 215, 0, 0.1);
        border: 1px solid rgba(255, 215, 0, 0.28);
        color: #ffd700;
      }
      .vaz-sb-links {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: auto;
        padding-top: 4px;
      }
      .vaz-sb-btn {
        display: block;
        text-align: center;
        padding: 7px 10px;
        border-radius: 7px;
        text-decoration: none;
        font-size: 12px;
        font-weight: 700;
        background: rgba(80, 220, 120, 0.14);
        border: 1px solid rgba(80, 220, 120, 0.5);
        color: #68ef8d;
      }
      .vaz-sb-banner {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 9px 12px;
        border-radius: 10px;
        background: rgba(255, 215, 0, 0.08);
        border: 1px solid rgba(255, 215, 0, 0.25);
        font-size: 12px;
      }
      .vaz-sb-banner a {
        color: #ffd700;
        font-weight: 700;
        text-decoration: none;
      }
    `;
    document.head.appendChild(style);
  }

  function placeToolbarAtTop(bar) {
    const header = document.querySelector("header, .header, .top-bar, .topbar");
    if (header && header.parentNode) {
      if (header.nextSibling !== bar) {
        header.parentNode.insertBefore(bar, header.nextSibling);
      }
      return;
    }
    const main = document.querySelector("main, .main, .container, .wrap") || document.body;
    if (main && main.firstChild !== bar) {
      main.insertBefore(bar, main.firstChild);
    }
  }

  function setMenuOpen(open) {
    state.menuOpen = Boolean(open);
    const drawer = document.getElementById("vazSlideDrawer");
    const backdrop = document.getElementById("vazSlideBackdrop");
    if (drawer) drawer.classList.toggle("open", state.menuOpen);
    if (backdrop) backdrop.classList.toggle("open", state.menuOpen);
  }

  function bindGlobalSyncListeners() {
    if (state.syncBound) return;
    state.syncBound = true;

    window.addEventListener("storage", (ev) => {
      if (ev.key === "vaz_site_sync_state" && ev.newValue) {
        try {
          const incoming = JSON.parse(ev.newValue);
          if (incoming && incoming.updatedAt !== state.updatedAt) {
            state = {
              ...state,
              selectedCategory: incoming.selectedCategory || state.selectedCategory,
              searchQuery: typeof incoming.searchQuery === "string" ? incoming.searchQuery : state.searchQuery,
              pageFilter: incoming.pageFilter || state.pageFilter,
              lang: incoming.lang || state.lang,
              updatedAt: incoming.updatedAt
            };
            rerenderAll();
          }
        } catch (_) {}
      }
    });

    if (syncChannel) {
      syncChannel.onmessage = (ev) => {
        const incoming = ev && ev.data;
        if (incoming && incoming.updatedAt !== state.updatedAt) {
          state = {
            ...state,
            selectedCategory: incoming.selectedCategory || state.selectedCategory,
            searchQuery: typeof incoming.searchQuery === "string" ? incoming.searchQuery : state.searchQuery,
            pageFilter: incoming.pageFilter || state.pageFilter,
            lang: incoming.lang || state.lang,
            updatedAt: incoming.updatedAt
          };
          rerenderAll();
        }
      };
    }

    document.addEventListener("pointerdown", (ev) => {
      if (!state.menuOpen) return;
      const drawer = document.getElementById("vazSlideDrawer");
      const burger = document.getElementById("vazBurgerToggle");
      if (drawer && !drawer.contains(ev.target) && burger && !burger.contains(ev.target)) {
        setMenuOpen(false);
      }
    });
  }

  function ensureSlideDrawerExists() {
    let backdrop = document.getElementById("vazSlideBackdrop");
    if (!backdrop) {
      backdrop = document.createElement("div");
      backdrop.id = "vazSlideBackdrop";
      backdrop.className = "vaz-slide-backdrop";
      backdrop.onclick = () => setMenuOpen(false);
      document.body.appendChild(backdrop);
    }

    let drawer = document.getElementById("vazSlideDrawer");
    if (!drawer) {
      drawer = document.createElement("aside");
      drawer.id = "vazSlideDrawer";
      drawer.className = "vaz-slide-drawer";
      drawer.onmouseleave = () => {
        if (state.menuOpen) setMenuOpen(false);
      };
      document.body.appendChild(drawer);
    }

    const currentLang = getLang();
    drawer.innerHTML = `
      <div class="vaz-drawer-header">
        <span style="font-size:13px;font-weight:800;color:#ffd700;">Vaztoodix · v${APP_VERSION}</span>
        <button type="button" class="vaz-drawer-close" id="vazDrawerCloseBtn">✕</button>
      </div>

      <div class="vaz-drawer-section-title">${t("categoriesTitle")}</div>
      <div class="vaz-cat-list">
        ${CATEGORIES_LIST.map((cat) => {
          const active = state.selectedCategory === cat ? " active" : "";
          return `<button type="button" class="vaz-cat-item${active}" data-vaz-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
        }).join("")}
      </div>

      <div class="vaz-drawer-section-title">${t("languageTitle")}</div>
      <div class="vaz-chip-grid">
        ${LANGUAGES.map((l) => {
          const active = currentLang === l.code ? " active" : "";
          return `<button type="button" class="vaz-chip${active}" data-vaz-lang="${escapeHtml(l.code)}">${escapeHtml(l.label)}</button>`;
        }).join("")}
      </div>
    `;

    drawer.classList.toggle("open", state.menuOpen);
    backdrop.classList.toggle("open", state.menuOpen);

    document.getElementById("vazDrawerCloseBtn").onclick = () => setMenuOpen(false);

    drawer.querySelectorAll("[data-vaz-cat]").forEach((btn) => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        const chosen = btn.getAttribute("data-vaz-cat") || "Toutes";
        writeSharedSiteState({ selectedCategory: chosen });
        setMenuOpen(false);
        collapseDetailsPanels();
        rerenderAll();
      };
    });

    drawer.querySelectorAll("[data-vaz-lang]").forEach((btn) => {
      btn.onclick = (ev) => {
        ev.stopPropagation();
        setLang(btn.getAttribute("data-vaz-lang") || "fr");
      };
    });
  }

  function renderBurgerAndToolbar() {
    const target = document.getElementById("supabase-community-grid");
    if (!target) return;

    let bar = document.getElementById("vaz-menu-toolbar-wrap");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "vaz-menu-toolbar-wrap";
    }
    placeToolbarAtTop(bar);
    ensureSlideDrawerExists();
    bindGlobalSyncListeners();

    const currentPage = getCurrentPageFile();
    const mappedCat = PAGE_CATEGORY_MAP[currentPage] || "";
    const uniquePages = Array.from(new Set([
      "index.html",
      "mods.html",
      "switch.html",
      "outils.html",
      "lua-cheats.html",
      "termux.html",
      "linux.html",
      "ia.html",
      "ides.html",
      "communaute.html",
      ...state.allCards.map(inferPageForCard)
    ]));

    bar.innerHTML = `
      <div class="vaz-top-strip">
        <button type="button" class="vaz-burger-btn" id="vazBurgerToggle" aria-label="Menu">☰</button>
        <span style="font-size:12px;color:#d6d8ea;">
          ${t("communityTitle")} · <strong>${escapeHtml(state.selectedCategory)}</strong>
          <span class="vaz-version-tag">· v${APP_VERSION}</span>
        </span>
      </div>

      <div class="vaz-toolbar">
        <input
          type="search"
          class="vaz-search-input"
          id="vazGlobalSearch"
          value="${escapeHtml(state.searchQuery)}"
          placeholder="${escapeHtml(t("searchPlaceholder"))}"
        />
        <select class="vaz-select" id="vazPageFilter">
          <option value="all"${state.pageFilter === "all" ? " selected" : ""}>${escapeHtml(t("pageFilterAll"))}</option>
          <option value="current"${state.pageFilter === "current" ? " selected" : ""}>${escapeHtml(t("pageFilterCurrent"))} (${escapeHtml(currentPage)}${mappedCat ? " · " + escapeHtml(mappedCat) : ""})</option>
          ${uniquePages.map((pg) => `<option value="${escapeHtml(pg)}"${state.pageFilter === pg ? " selected" : ""}>Page : ${escapeHtml(pg)}</option>`).join("")}
        </select>
      </div>
    `;

    document.getElementById("vazBurgerToggle").onclick = (ev) => {
      ev.stopPropagation();
      collapseDetailsPanels();
      setMenuOpen(!state.menuOpen);
    };

    const searchInput = document.getElementById("vazGlobalSearch");
    searchInput.oninput = (e) => {
      writeSharedSiteState({ searchQuery: e.target.value || "" });
      renderFilteredCards();
    };

    const pageSel = document.getElementById("vazPageFilter");
    pageSel.onchange = (e) => {
      writeSharedSiteState({ pageFilter: e.target.value || "all" });
      collapseDetailsPanels();
      renderFilteredCards();
    };
  }

  function isDoubleSpanCard(row) {
    const val = row.card_span ?? row.largeur_carte;
    return val === 2 || val === "2" || Boolean(row.double_carte);
  }

  function filterCards(rows) {
    const q = state.searchQuery.trim().toLowerCase();
    const currentPage = getCurrentPageFile();

    return (rows || []).filter((row) => {
      const cardCat = String(row.category || "Communauté");
      const cardPage = inferPageForCard(row);
      const tags = Array.isArray(row.tags) ? row.tags : [];

      if (state.selectedCategory !== "Toutes" && cardCat.toLowerCase() !== state.selectedCategory.toLowerCase()) {
        return false;
      }

      if (state.pageFilter === "current") {
        if (cardPage !== currentPage && cardCat.toLowerCase() !== (PAGE_CATEGORY_MAP[currentPage] || "").toLowerCase()) {
          return false;
        }
      } else if (state.pageFilter !== "all") {
        if (cardPage !== state.pageFilter) {
          return false;
        }
      }

      if (q) {
        const hay = [
          row.title,
          row.description,
          row.category,
          row.subcategory,
          row.target_game,
          row.author_username,
          cardPage,
          tags.join(" ")
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }

  function renderFilteredCards() {
    const container = document.getElementById("supabase-community-grid");
    if (!container) return;
    container.classList.add("vaz-sb-grid");

    const rows = filterCards(state.allCards);

    if (!rows.length) {
      container.innerHTML = `<div class="vaz-sb-card span-2"><div class="vaz-sb-desc">${escapeHtml(t("noCards"))}</div></div>`;
      return;
    }

    container.innerHTML = rows.map((row) => {
      const isDouble = isDoubleSpanCard(row);
      const imgUrl = normalizeImg(row.image);
      const author = row.author_username || "Membre";
      const dateStr = (row.created_at || "").slice(0, 10);
      const tags = Array.isArray(row.tags) ? row.tags : [];
      const links = getCardLinks(row);
      const pg = inferPageForCard(row);

      return `
        <article class="vaz-sb-card ${isDouble ? "span-2" : "span-1"}">
          ${imgUrl ? `<img class="vaz-sb-img" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(row.title)}" onerror="this.onerror=null;this.src='${DEFAULT_THUMB}';">` : ""}
          <div class="vaz-sb-title">${escapeHtml(row.title || "Publication")}</div>
          <div class="vaz-sb-meta">${escapeHtml(row.category || "Communauté")} · ${escapeHtml(pg)} · ${escapeHtml(author)}${dateStr ? ` · ${escapeHtml(dateStr)}` : ""}</div>
          <div class="vaz-sb-desc">${escapeHtml(row.description || "")}</div>
          ${tags.length ? `<div class="vaz-sb-tags">${tags.map((tag) => `<span class="vaz-sb-tag">${escapeHtml(tag)}</span>`).join("")}</div>` : ""}
          ${links.length ? `<div class="vaz-sb-links">${links.map((l) => `<a class="vaz-sb-btn" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} ↗</a>`).join("")}</div>` : ""}
        </article>
      `;
    }).join("");
  }

  async function renderBanner() {
    const bannerTarget = document.getElementById("supabase-member-banner");
    if (!bannerTarget) return;

    const sb = window.VazClient ? window.VazClient.getClient() : null;
    const params = new URLSearchParams(window.location.search);
    const welcome = params.get("welcome") === "1";
    const prefCat = params.get("cat") || state.selectedCategory || "";
    const currentFile = getCurrentPageFile();

    let sessionUser = null;
    if (sb) {
      const { data } = await sb.auth.getSession();
      sessionUser = data?.session?.user || null;
    }
    const pseudo = sessionUser?.user_metadata?.username || sessionUser?.email || "";
    const infoText = sessionUser
      ? `${escapeHtml(t("connectedAs"))} <strong>${escapeHtml(pseudo)}</strong>${prefCat ? ` · ${escapeHtml(t("favCat"))} : <strong>${escapeHtml(prefCat)}</strong>` : ""}${welcome ? ` · ${escapeHtml(t("guideDone"))}` : ""}`
      : `${escapeHtml(t("memberSpace"))}${prefCat ? ` · ${escapeHtml(t("favCat"))} : <strong>${escapeHtml(prefCat)}</strong>` : ""}`;

    bannerTarget.innerHTML = `
      <div class="vaz-sb-banner">
        <span>${infoText}</span>
        <span>
          <a href="compte.html?next=${encodeURIComponent(currentFile)}">${sessionUser ? escapeHtml(t("memberSpace")) : escapeHtml(t("loginRegister"))} →</a>
        </span>
      </div>
    `;
  }

  function rerenderAll() {
    ensureStyles();
    hideHorizontalCategoryBars();
    renderBurgerAndToolbar();
    renderFilteredCards();
    renderBanner();
  }

  async function initCommunitySection() {
    const target = document.getElementById("supabase-community-grid");
    if (!target) return;

    ensureStyles();
    hideHorizontalCategoryBars();
    collapseDetailsPanels();

    const cfg = window.VAZ_SUPABASE_CONFIG || {};
    const sb = window.VazClient ? window.VazClient.getClient() : null;

    if (!sb) {
      renderBurgerAndToolbar();
      target.innerHTML = `<div class="vaz-sb-card span-2"><div class="vaz-sb-desc">Connexion Supabase non configurée sur cette page.</div></div>`;
      return;
    }

    const { data, error } = await sb
      .from(cfg.tableCards || "community_cards")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (error) {
      renderBurgerAndToolbar();
      target.innerHTML = `<div class="vaz-sb-card span-2"><div class="vaz-sb-desc">Impossible de charger les cartes communautaires : ${escapeHtml(error.message)}</div></div>`;
      return;
    }

    state.allCards = data || [];
    rerenderAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCommunitySection);
  } else {
    initCommunitySection();
  }
})();