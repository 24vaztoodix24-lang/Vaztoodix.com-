/* Vaztoodix RE Studio — community-cards.js (v5.2.0)
 * Menu ☰ plein écran sombre inspiré d'AnkerGames + liens Communauté (itch.io)
 */
(function () {
  const MENU_MAIN_ITEMS = [
    { icon: "🏠", label: "Accueil", href: "index.html" },
    { icon: "🎮", label: "Communauté (itch.io)", href: "communaute.html" },
    { icon: "🔥", label: "Top & Tendances", href: "communaute.html?sort=popular" }
  ];

  const MENU_CATEGORIES = [
    { icon: "🟣", label: "Mods & APK", href: "mods.html" },
    { icon: "🔧", label: "Outils RE", href: "outils.html" },
    { icon: "🏴‍☠️", label: "Pirate", href: "switch.html" },
    { icon: "🔴", label: "Lua & Cheats", href: "lua-cheats.html" },
    { icon: "📱", label: "Termux", href: "termux.html" },
    { icon: "🐧", label: "Linux", href: "linux.html" },
    { icon: "🤖", label: "IA & MCP", href: "ia.html" },
    { icon: "💻", label: "IDEs", href: "ides.html" },
    { icon: "👤", label: "Mon Compte", href: "compte.html" }
  ];

  const MENU_FILTERS = [
    { icon: "🌐", label: "Play in browser", href: "communaute.html#web" },
    { icon: "🪟", label: "Windows", href: "communaute.html#windows" },
    { icon: "🐧", label: "Linux", href: "communaute.html#linux" },
    { icon: "🤖", label: "Android", href: "communaute.html#android" },
    { icon: "★", label: "Gratuits (Free)", href: "communaute.html#free" }
  ];

  function injectStyles() {
    if (document.getElementById("vaz-ankermenu-style")) return;
    const style = document.createElement("style");
    style.id = "vaz-ankermenu-style";
    style.textContent = `
      .vaz-drawer-overlay {
        position: fixed;
        inset: 0;
        background: #070914;
        z-index: 99999;
        display: none;
        flex-direction: column;
        padding: 16px 20px 32px;
        overflow-y: auto;
        color: #f0f2f8;
        font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .vaz-drawer-overlay.open {
        display: flex;
      }
      .vaz-drawer-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 18px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        margin-bottom: 14px;
      }
      .vaz-drawer-brand {
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 900;
        font-size: 18px;
        letter-spacing: 0.04em;
        color: #fff;
      }
      .vaz-drawer-brand span { color: #ffd700; }
      .vaz-drawer-close {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.06);
        color: #fff;
        font-size: 20px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .vaz-drawer-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .vaz-drawer-link {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 12px 10px;
        border-radius: 10px;
        color: #d6daea;
        text-decoration: none;
        font-size: 16px;
        font-weight: 600;
        transition: background 0.15s, color 0.15s;
      }
      .vaz-drawer-link:hover, .vaz-drawer-link:active {
        background: rgba(255, 215, 0, 0.1);
        color: #ffd700;
      }
      .vaz-drawer-ico {
        width: 24px;
        text-align: center;
        font-size: 17px;
      }
      .vaz-drawer-section {
        margin-top: 20px;
        padding-top: 16px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .vaz-drawer-section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        font-weight: 700;
        color: #fff;
        margin-bottom: 10px;
        padding-left: 6px;
      }
      .vaz-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #3b82f6;
        display: inline-block;
      }
      .vaz-dot.gold { background: #ffd700; }
      .vaz-floating-burger {
        position: fixed;
        top: 10px;
        left: 10px;
        z-index: 9000;
        width: 36px;
        height: 36px;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.4);
        background: rgba(12, 12, 20, 0.9);
        color: #ffd700;
        font-size: 18px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }
    `;
    document.head.appendChild(style);
  }

  function buildOverlay() {
    if (document.getElementById("vazDrawerOverlay")) return document.getElementById("vazDrawerOverlay");
    const overlay = document.createElement("div");
    overlay.id = "vazDrawerOverlay";
    overlay.className = "vaz-drawer-overlay";

    const renderItems = (arr) => arr.map(it =>
      `<a class="vaz-drawer-link" href="${it.href}"><span class="vaz-drawer-ico">${it.icon}</span><span>${it.label}</span></a>`
    ).join("");

    overlay.innerHTML = `
      <div class="vaz-drawer-top">
        <button type="button" class="vaz-drawer-close" id="vazDrawerClose" aria-label="Fermer le menu">✕</button>
        <div class="vaz-drawer-brand">VAZTOODIX <span>RE</span></div>
        <div style="width:40px;"></div>
      </div>
      <div class="vaz-drawer-list">${renderItems(MENU_MAIN_ITEMS)}</div>
      <div class="vaz-drawer-section">
        <div class="vaz-drawer-section-title"><span class="vaz-dot"></span> Rubriques</div>
        <div class="vaz-drawer-list">${renderItems(MENU_CATEGORIES)}</div>
      </div>
      <div class="vaz-drawer-section">
        <div class="vaz-drawer-section-title"><span class="vaz-dot gold"></span> Filtres rapides itch.io</div>
        <div class="vaz-drawer-list">${renderItems(MENU_FILTERS)}</div>
      </div>
    `;

    document.body.appendChild(overlay);
    overlay.querySelector("#vazDrawerClose").addEventListener("click", () => {
      overlay.classList.remove("open");
      document.body.style.overflow = "";
    });
    return overlay;
  }

  function openMenu() {
    const overlay = buildOverlay();
    overlay.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function bindTriggers() {
    const selectors = ["#vazMenuBtn", "#btnMenu", ".hamburger", ".menu-btn", "[data-vaz-menu]"];
    let found = false;
    selectors.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => {
        found = true;
        if (!el.dataset.vazMenuBound) {
          el.dataset.vazMenuBound = "1";
          el.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            openMenu();
          });
        }
      });
    });

    // Si aucun bouton ☰ n'est présent sur la page, on en ajoute un discret
    if (!found && !document.getElementById("vazFloatingBurger")) {
      const btn = document.createElement("button");
      btn.id = "vazFloatingBurger";
      btn.type = "button";
      btn.className = "vaz-floating-burger";
      btn.textContent = "☰";
      btn.setAttribute("aria-label", "Menu");
      btn.addEventListener("click", openMenu);
      document.body.appendChild(btn);
    }
  }

  function init() {
    injectStyles();
    buildOverlay();
    bindTriggers();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
