"""
data/news.json dosyasini okuyup docs/index.html olarak statik bir sayfa uretir.
docs/ klasoru GitHub Pages tarafindan servis edilecek klasordur.
"""

import html
import json
from datetime import datetime, timezone
from pathlib import Path
from collections import defaultdict

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "news.json"
DOCS_DIR = ROOT / "docs"

GERMAN_DAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"]
GERMAN_MONTHS = [
    "", "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember",
]


def format_date_de(dt: datetime) -> str:
    return f"{GERMAN_DAYS[dt.weekday()]}, {dt.day}. {GERMAN_MONTHS[dt.month]} {dt.year}"


def format_time_de(dt: datetime) -> str:
    return dt.strftime("%H:%M")


def load_items() -> list:
    if not DATA_FILE.exists():
        return []
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def group_by_day(items: list) -> dict:
    groups = defaultdict(list)
    for item in items:
        dt = datetime.fromisoformat(item["published"])
        key = dt.date().isoformat()
        groups[key].append((dt, item))
    return dict(sorted(groups.items(), reverse=True))


CARD_TEMPLATE = """
<article class="card">
  <div class="card-meta">
    <span class="card-time">{time}</span>
    <span class="card-source">{source}</span>
  </div>
  <h3 class="card-title"><a href="{link}" target="_blank" rel="noopener">{title}</a></h3>
  <p class="card-summary">{summary}</p>
</article>
"""

DAY_TEMPLATE = """
<section class="day-group">
  <div class="day-divider">
    <span class="day-label" data-date="{day_iso}">{day_label}</span>
    <svg class="headframe" viewBox="0 0 60 40" aria-hidden="true">
      <path d="M10 38 L30 4 L50 38 M18 38 L30 16 L42 38 M6 38 H54" />
      <circle cx="30" cy="9" r="2.4" />
    </svg>
  </div>
  <div class="card-grid">
    {cards}
  </div>
</section>
"""

PAGE_TEMPLATE = """<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Bochum Aktuell — Lokale Nachrichten gebündelt</title>
<meta name="description" content="Automatisch gebündelte lokale Nachrichten aus Bochum.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
<script>
(function () {{
  try {{
    var key = "bochum-aktuell-lang";
    var supported = ["tr", "en", "de"];
    var lang = localStorage.getItem(key);
    if (supported.indexOf(lang) === -1) {{
      var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
      lang = "de";
      for (var i = 0; i < list.length; i++) {{
        var code = String(list[i] || "").toLowerCase().split("-")[0];
        if (supported.indexOf(code) !== -1) {{ lang = code; break; }}
      }}
    }}
    document.documentElement.lang = lang;
    document.documentElement.setAttribute("data-lang", lang);
  }} catch (err) {{}}
}})();
</script>
</head>
<body>
<a class="skip-link" href="#content" data-i18n="skip">Zum Inhalt springen</a>
<header class="shift-board">
  <div class="shift-board-inner">
    <span class="shift-label">BOCHUM AKTUELL</span>
    <div class="header-tools">
      <nav class="lang-switch" aria-label="Sprache wählen" data-i18n-aria="langNav">
        <button type="button" data-lang="tr" lang="tr" aria-pressed="false" aria-label="Türkisch" data-i18n-aria="langTr">TR</button>
        <button type="button" data-lang="en" lang="en" aria-pressed="false" aria-label="Englisch" data-i18n-aria="langEn">EN</button>
        <button type="button" data-lang="de" lang="de" aria-pressed="true" aria-label="Deutsch" data-i18n-aria="langDe">DE</button>
      </nav>
      <span class="shift-status" data-updated="{updated_iso}">STAND&nbsp;—&nbsp;{updated}</span>
    </div>
  </div>
</header>

<main id="content">
  <div class="intro">
    <h1 data-i18n="heading">Was in Bochum passiert.</h1>
    <p data-i18n="intro">Automatisch gebündelt aus städtischen Meldungen, Behörden und lokaler Presse. Aktualisiert bei jedem Durchlauf — keine Anmeldung, kein Rauschen.</p>
    <p class="source-note" data-source-note hidden></p>
  </div>

  {day_sections}

  {empty_state}
</main>

<footer>
  <p data-i18n="footer">Quellen: Stadt Bochum, Landgericht Bochum, lokale Presse via Google News. Erzeugt mit Python + GitHub Actions. Kein redaktioneller Eingriff — reine Bündelung öffentlicher Feeds.</p>
</footer>
<script src="i18n.js"></script>
</body>
</html>
"""

EMPTY_STATE = """
<div class="empty-state">
  <p data-i18n="empty">Noch keine Daten. Der erste automatische Lauf füllt diese Seite.</p>
</div>
"""


def build():
    items = load_items()
    groups = group_by_day(items)

    day_sections_html = []
    for day_key, entries in groups.items():
        day_dt = entries[0][0]
        cards_html = "".join(
            CARD_TEMPLATE.format(
                time=html.escape(format_time_de(dt)),
                source=html.escape(item["source"]),
                link=html.escape(item["link"], quote=True),
                title=html.escape(item["title"]),
                summary=item["summary"],
            )
            for dt, item in entries
        )
        day_sections_html.append(
            DAY_TEMPLATE.format(
                day_iso=html.escape(day_key, quote=True),
                day_label=html.escape(format_date_de(day_dt)),
                cards=cards_html,
            )
        )

    now = datetime.now(timezone.utc)
    page = PAGE_TEMPLATE.format(
        updated=now.strftime("%d.%m.%Y %H:%M UTC"),
        updated_iso=html.escape(now.replace(microsecond=0).isoformat(), quote=True),
        day_sections="".join(day_sections_html),
        empty_state=EMPTY_STATE if not items else "",
    )

    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    with open(DOCS_DIR / "index.html", "w", encoding="utf-8") as f:
        f.write(page)
    print(f"docs/index.html uretildi ({len(items)} haber, {len(groups)} gun).")


if __name__ == "__main__":
    build()
