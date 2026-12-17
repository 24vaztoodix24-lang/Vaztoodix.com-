(function () {
  const DEFAULT_THUMB = "https://i.ytimg.com/vi/Lfk-ytwkcKo/hqdefault.jpg";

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
        label: l.label || "Ouvrir / Télécharger",
        url: l.url
      }));
    }
    if (row.link) {
      return [{ label: "Ouvrir / Télécharger", url: row.link }];
    }
    return [];
  }

  function ensureStyles() {
    if (document.getElementById("vaz-community-cards-style")) return;
    const style = document.createElement("style");
    style.id = "vaz-community-cards-style";
    style.textContent = `
      .vaz-sb-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 12px;
        margin-top: 10px;
      }
      .vaz-sb-card {
        background: rgba(20, 20, 34, 0.88);
        border: 1px solid rgba(255, 215, 0, 0.25);
        border-radius: 12px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        color: #e8e8f0;
      }
      .vaz-sb-card.span-2 {
        grid-column: span 2;
      }
      @media (max-width: 700px) {
        .vaz-sb-card.span-2 {
          grid-column: span 1;
        }
      }
      .vaz-sb-img {
        width: 100%;
        max-height: 165px;
        object-fit: cover;
        border-radius: 8px;
        border: 1px solid rgba(255, 215, 0, 0.22);
      }
      .vaz-sb-title {
        font-size: 15px;
        font-weight: 800;
        color: #ffd700;
      }
      .vaz-sb-meta {
        font-size: 11px;
        color: #9da0b8;
      }
      .vaz-sb-desc {
        font-size: 12px;
        line-height: 1.5;
        color: #d0d2e4;
      }
      .vaz-sb-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .vaz-sb-tag {
        font-size: 10px;
        padding: 2px 8px;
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
        padding-top: 6px;
      }
      .vaz-sb-btn {
        display: block;
        text-align: center;
        padding: 8px 10px;
        border-radius: 7px;
        text-decoration: none;
        font-size: 12px;
        font-weight: 700;
        background: rgba(80, 220, 120, 0.14);
        border: 1px solid rgba(80, 220, 120, 0.5);
        color: #68ef8d;
      }
      .vaz-sb-btn:hover {
        background: rgba(80, 220, 120, 0.24);
      }
      .vaz-sb-banner {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 10px 14px;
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

  function renderCards(container, rows) {
    ensureStyles();
    if (!rows || !rows.length) {
      container.innerHTML = `<div class="vaz-sb-card"><div class="vaz-sb-desc">Aucune carte communautaire approuvée pour le moment.</div></div>`;
      return;
    }

    container.innerHTML = rows.map((row) => {
      const isDouble = row.card_span === 2 || row.card_span === "2";
      const imgUrl = normalizeImg(row.image);
      const author = row.author_username || "Membre";
      const dateStr = (row.created_at || "").slice(0, 10);
      const tags = Array.isArray(row.tags) ? row.tags : [];
      const links = getCardLinks(row);

      return `
        <article class="vaz-sb-card${isDouble ? " span-2" : ""}">
          ${imgUrl ? `<img class="vaz-sb-img" src="${escapeHtml(imgUrl)}" alt="${escapeHtml(row.title)}" onerror="this.onerror=null;this.src='${DEFAULT_THUMB}';">` : ""}
          <div class="vaz-sb-title">${escapeHtml(row.title || "Publication")}</div>
          <div class="vaz-sb-meta">Par ${escapeHtml(author)}${dateStr ? ` · ${escapeHtml(dateStr)}` : ""}</div>
          <div class="vaz-sb-desc">${escapeHtml(row.description || "")}</div>
          ${tags.length ? `<div class="vaz-sb-tags">${tags.map((t) => `<span class="vaz-sb-tag">${escapeHtml(t)}</span>`).join("")}</div>` : ""}
          ${links.length ? `<div class="vaz-sb-links">${links.map((l) => `<a class="vaz-sb-btn" href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label)} ↗</a>`).join("")}</div>` : ""}
        </article>
      `;
    }).join("");
  }

  async function initCommunitySection() {
    const target = document.getElementById("supabase-community-grid");
    if (!target) return;

    const cfg = window.VAZ_SUPABASE_CONFIG || {};
    const sb = window.VazClient ? window.VazClient.getClient() : null;
    const cookies = window.VazCookies || { getCookie: () => null };

    const params = new URLSearchParams(window.location.search);
    const welcome = params.get("welcome") === "1";
    const prefCat = params.get("cat") || localStorage.getItem("vaz_preferred_category") || cookies.getCookie("vaz_preferred_category") || "";
    const currentFile = (window.location.pathname.split("/").pop() || "index.html");

    const bannerTarget = document.getElementById("supabase-member-banner");
    if (bannerTarget) {
      ensureStyles();
      let sessionUser = null;
      if (sb) {
        const { data } = await sb.auth.getSession();
        sessionUser = data?.session?.user || null;
      }
      const pseudo = sessionUser?.user_metadata?.username || sessionUser?.email || "";
      const infoText = sessionUser
        ? `Connecté en tant que <strong>${escapeHtml(pseudo)}</strong>${prefCat ? ` · Catégorie favorite : <strong>${escapeHtml(prefCat)}</strong>` : ""}${welcome ? " · Guide terminé" : ""}`
        : `Espace membre & préférences${prefCat ? ` · Préférence : <strong>${escapeHtml(prefCat)}</strong>` : ""}`;

      bannerTarget.innerHTML = `
        <div class="vaz-sb-banner">
          <span>${infoText}</span>
          <span>
            <a href="compte.html?next=${encodeURIComponent(currentFile)}">${sessionUser ? "Mon compte / Guide" : "Connexion / Créer un compte"} →</a>
          </span>
        </div>
      `;
    }

    if (!sb) {
      target.innerHTML = `<div class="vaz-sb-card"><div class="vaz-sb-desc">Connexion Supabase non configurée sur cette page.</div></div>`;
      return;
    }

    const { data, error } = await sb
      .from(cfg.tableCards || "community_cards")
      .select("*")
      .eq("status", "approved")
      .order("created_at", { ascending: false });

    if (error) {
      target.innerHTML = `<div class="vaz-sb-card"><div class="vaz-sb-desc">Impossible de charger les cartes communautaires : ${escapeHtml(error.message)}</div></div>`;
      return;
    }

    renderCards(target, data || []);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCommunitySection);
  } else {
    initCommunitySection();
  }
})();
