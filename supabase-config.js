window.VAZ_SUPABASE_CONFIG = {
  url: "https://xoxxpxjhiqesxhwrudii.supabase.co",
  anonKey: "sb_publishable_iChK6_lLE7rB2gU6rUPiuQ_XxaeyZdo",
  siteOrigin: "https://24vaztoodix24-lang.github.io",
  basePath: "/Vaztoodix.com-/",
  tableProfiles: "profiles",
  tableCards: "community_cards",
  tablePrefs: "user_preferences",
  defaultRedirect: "index.html"
};

window.VazCookies = (function () {
  function setCookie(name, value, days = 30) {
    const maxAge = days * 86400;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}; Max-Age=${maxAge}; Path=/; SameSite=Lax${secure}`;
  }

  function getCookie(name) {
    const target = encodeURIComponent(name) + "=";
    const parts = document.cookie ? document.cookie.split("; ") : [];
    for (const part of parts) {
      if (part.indexOf(target) === 0) {
        return decodeURIComponent(part.slice(target.length));
      }
    }
    return null;
  }

  function deleteCookie(name) {
    document.cookie = `${encodeURIComponent(name)}=; Max-Age=0; Path=/; SameSite=Lax`;
  }

  return { setCookie, getCookie, deleteCookie };
})();

window.VazClient = (function () {
  let clientInstance = null;

  function getClient() {
    if (clientInstance) return clientInstance;
    const cfg = window.VAZ_SUPABASE_CONFIG || {};
    if (!window.supabase || !cfg.url || !cfg.anonKey || cfg.url.includes("VOTRE-PROJET")) {
      return null;
    }
    clientInstance = window.supabase.createClient(cfg.url, cfg.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    return clientInstance;
  }

  function getSiteBaseUrl() {
    const cfg = window.VAZ_SUPABASE_CONFIG || {};
    if (window.location.hostname && window.location.hostname.endsWith("github.io")) {
      const origin = window.location.origin;
      const parts = window.location.pathname.split("/").filter(Boolean);
      const repoFolder = parts.length > 0 ? `/${parts[0]}/` : "/";
      return `${origin}${repoFolder}`;
    }
    const origin = (cfg.siteOrigin || "https://24vaztoodix24-lang.github.io").replace(/\/+$/, "");
    let base = cfg.basePath || "/Vaztoodix.com-/";
    if (!base.startsWith("/")) base = "/" + base;
    if (!base.endsWith("/")) base = base + "/";
    return `${origin}${base}`;
  }

  function getSafeNextUrl() {
    const params = new URLSearchParams(window.location.search);
    const rawNext = (params.get("next") || "").trim();
    const fallback = (window.VAZ_SUPABASE_CONFIG && window.VAZ_SUPABASE_CONFIG.defaultRedirect) || "index.html";
    if (!rawNext || rawNext.startsWith("http") || rawNext.startsWith("//") || rawNext.includes(":")) {
      return fallback;
    }
    return rawNext;
  }

  return { getClient, getSiteBaseUrl, getSafeNextUrl };
})();
