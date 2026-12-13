import os
import re

TARGET_PAGES = [
    "index.html",
    "ia.html",
    "ides.html",
    "linux.html",
    "lua-cheats.html",
    "mods.html",
    "404.html",
]

CAT_LABELS = {
    "index.html": "Communauté",
    "ia.html": "IA",
    "ides.html": "IDEs",
    "linux.html": "Linux",
    "lua-cheats.html": "Lua & Cheats",
    "mods.html": "Mods & APK",
    "404.html": "404",
}

SNIPPET_TEMPLATE = r"""
<!-- VAZ_STUDIO_STRICT_1SLOT_START -->
<script src="js/vaz-studio.js"></script>
<script>
(function () {
  function isExplicitWide(item) {
    if (!item || typeof item !== "object") return false;
    const w = item.largeur_carte;
    return w === 2 || w === "2" || item.double_carte === true;
  }

  if (!document.getElementById("vaz-strict-slot-fix")) {
    const style = document.createElement("style");
    style.id = "vaz-strict-slot-fix";
    style.textContent = `
      .cards-grid, [data-cards-grid] {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        grid-auto-flow: dense !important;
        gap: 10px !important;
      }
      .cards-grid > .card, [data-cards-grid] > .card {
        grid-column: span 1 !important;
        width: 100% !important;
        min-width: 0 !important;
        max-width: 100% !important;
      }
      .cards-grid > .card.card-wide, [data-cards-grid] > .card.card-wide {
        grid-column: span 2 !important;
      }
      @media (max-width: 640px) {
        .cards-grid, [data-cards-grid] { grid-template-columns: 1fr !important; }
        .cards-grid > .card, .cards-grid > .card.card-wide,
        [data-cards-grid] > .card, [data-cards-grid] > .card.card-wide {
          grid-column: span 1 !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  if (window.VazStudio) {
    window.VazStudio.resolveCardSpan = function (item) {
      return isExplicitWide(item) ? 2 : 1;
    };
    if (typeof window.VazStudio.mountCommunityUI === "function") {
      window.VazStudio.mountCommunityUI("__CAT_LABEL__");
    }
  }

  // Masque l'affichage automatique/brut de data/mods.json sur les pages HTML
  document.addEventListener("DOMContentLoaded", () => {
    const dyn = document.getElementById("dynamicModsContainer");
    if (dyn) {
      dyn.innerHTML = "";
      dyn.style.display = "none";
    }
  });
})();
</script>
<!-- VAZ_STUDIO_STRICT_1SLOT_END -->
"""


def get_selected_files() -> list[str]:
    env_files = os.environ.get("TARGET_FILES", "").strip()
    issue_text = f"{os.environ.get('ISSUE_TITLE', '')}\n{os.environ.get('ISSUE_BODY', '')}"
    combined = f"{env_files}\n{issue_text}"

    if re.search(r"\b(tous|all)\s+les\s+\.html\b", combined, re.I):
        return [f for f in sorted(os.listdir(".")) if f.lower().endswith(".html") and os.path.isfile(f)]

    found = []
    for name in TARGET_PAGES:
        if os.path.exists(name) and (not combined.strip() or re.search(rf"\b{re.escape(name)}\b", combined, re.I)):
            found.append(name)

    if found:
        return found
    return [f for f in TARGET_PAGES if os.path.exists(f)]


def patch_html(path: str) -> bool:
    with open(path, "r", encoding="utf-8", errors="replace") as fp:
        content = fp.read()

    original = content

    content = re.sub(
        r"\s*<!-- VAZ_STUDIO_STRICT_1SLOT_START -->.*?<!-- VAZ_STUDIO_STRICT_1SLOT_END -->\s*",
        "\n",
        content,
        flags=re.DOTALL,
    )

    content = re.sub(
        r"const\s+wide\s*=\s*[^;\n]+;",
        'const wide = (typeof item === "object" && item !== null && (item.largeur_carte === 2 || item.largeur_carte === "2" || item.double_carte === true));',
        content,
    )

    content = content.replace(
        'card.className = "card" + (hasGithubImg ? " card-wide" : "");',
        'const isW = (item?.largeur_carte === 2 || item?.largeur_carte === "2" || item?.double_carte === true); card.className = "card" + (isW ? " card-wide" : "");',
    )

    # Neutralise l'appel automatique à loadRemoteMods() / renderDynamicMods() dans le HTML
    content = re.sub(r"\bloadRemoteMods\s*\(\s*\)\s*;?", "/* loadRemoteMods désactivé */", content)
    content = re.sub(r"\brenderDynamicMods\s*\(\s*\)\s*;?", "/* renderDynamicMods désactivé */", content)

    cat_label = CAT_LABELS.get(path, os.path.splitext(path)[0].capitalize())
    snippet = SNIPPET_TEMPLATE.replace("__CAT_LABEL__", cat_label)

    if "</body>" in content:
        content = content.replace("</body>", snippet + "\n</body>", 1)
    elif "</head>" in content:
        content = content.replace("</head>", snippet + "\n</head>", 1)
    else:
        content = content + "\n" + snippet

    if content != original:
        with open(path, "w", encoding="utf-8") as fp:
            fp.write(content)
        return True
    return False


def main():
    files = get_selected_files()
    changed = [f for f in files if patch_html(f)]
    print("Fichiers analysés :", files)
    print("Fichiers modifiés :", changed)


if __name__ == "__main__":
    main()
