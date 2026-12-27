(function () {
  var STORAGE_KEY = "bochum-aktuell-lang";
  var SUPPORTED = ["tr", "en", "de"];
  var DEFAULT_LANG = "de";

  var STRINGS = {
    de: {
      title: "Bochum Aktuell — Lokale Nachrichten gebündelt",
      description: "Automatisch gebündelte lokale Nachrichten aus Bochum.",
      statusPrefix: "STAND",
      heading: "Was in Bochum passiert.",
      intro:
        "Automatisch gebündelt aus städtischen Meldungen, Behörden und lokaler Presse. Aktualisiert bei jedem Durchlauf — keine Anmeldung, kein Rauschen.",
      sourceNote: "",
      empty: "Noch keine Daten. Der erste automatische Lauf füllt diese Seite.",
      footer:
        "Quellen: Stadt Bochum, Landgericht Bochum, lokale Presse via Google News. Erzeugt mit Python + GitHub Actions. Kein redaktioneller Eingriff — reine Bündelung öffentlicher Feeds.",
      langNav: "Sprache wählen",
      langTr: "Türkisch",
      langEn: "Englisch",
      langDe: "Deutsch",
      skip: "Zum Inhalt springen",
    },
    en: {
      title: "Bochum Aktuell — Local news, gathered",
      description: "Automatically gathered local news from Bochum.",
      statusPrefix: "UPDATED",
      heading: "What's happening in Bochum.",
      intro:
        "Automatically gathered from city notices, public authorities, and the local press. Refreshed on every run — no sign-in, no noise.",
      sourceNote: "Article headlines stay in the original German from the source.",
      empty: "No data yet. The first automatic run will fill this page.",
      footer:
        "Sources: Stadt Bochum, Landgericht Bochum, local press via Google News. Built with Python + GitHub Actions. No editorial intervention — a straight aggregation of public feeds.",
      langNav: "Choose language",
      langTr: "Turkish",
      langEn: "English",
      langDe: "German",
      skip: "Skip to content",
    },
    tr: {
      title: "Bochum Aktuell — Yerel haberler bir arada",
      description: "Bochum'dan otomatik derlenen yerel haberler.",
      statusPrefix: "GÜNCELLEME",
      heading: "Bochum'da neler oluyor.",
      intro:
        "Belediye duyuruları, resmi kurumlar ve yerel basından otomatik derlenir. Her çalıştırmada güncellenir — kayıt yok, gürültü yok.",
      sourceNote: "Haber başlıkları kaynak dilinde, Almanca olarak kalır.",
      empty: "Henüz veri yok. İlk otomatik çalıştırma bu sayfayı dolduracak.",
      footer:
        "Kaynaklar: Stadt Bochum, Landgericht Bochum, Google News üzerinden yerel basın. Python + GitHub Actions ile üretildi. Editöryel müdahale yok — kamuya açık akışların doğrudan derlemesi.",
      langNav: "Dil seçin",
      langTr: "Türkçe",
      langEn: "İngilizce",
      langDe: "Almanca",
      skip: "İçeriğe geç",
    },
  };

  var LOCALES = { tr: "tr-TR", en: "en-GB", de: "de-DE" };

  function isSupported(lang) {
    return SUPPORTED.indexOf(lang) !== -1;
  }

  function detectLanguage() {
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (isSupported(saved)) return saved;
    } catch (err) {}

    var candidates = [];
    if (navigator.languages && navigator.languages.length) {
      candidates = Array.prototype.slice.call(navigator.languages);
    } else if (navigator.language) {
      candidates = [navigator.language];
    }

    for (var i = 0; i < candidates.length; i++) {
      var code = String(candidates[i] || "")
        .toLowerCase()
        .split("-")[0];
      if (isSupported(code)) return code;
    }
    return DEFAULT_LANG;
  }

  function persist(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (err) {}
  }

  function formatDay(isoDate, lang) {
    var parts = String(isoDate || "").split("-");
    if (parts.length !== 3) return isoDate;
    var dt = new Date(Date.UTC(+parts[0], +parts[1] - 1, +parts[2]));
    return new Intl.DateTimeFormat(LOCALES[lang], {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  }

  function formatUpdated(iso, lang) {
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return iso;
    var formatted = new Intl.DateTimeFormat(LOCALES[lang], {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone: "UTC",
    }).format(dt);
    return formatted + " UTC";
  }

  function applyLanguage(lang) {
    if (!isSupported(lang)) lang = DEFAULT_LANG;
    var t = STRINGS[lang];
    var root = document.documentElement;

    root.lang = lang;
    root.setAttribute("data-lang", lang);

    document.title = t.title;

    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", t.description);

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (t[key] != null) el.textContent = t[key];
    });

    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (t[key] != null) el.setAttribute("aria-label", t[key]);
    });

    var note = document.querySelector("[data-source-note]");
    if (note) {
      if (t.sourceNote) {
        note.hidden = false;
        note.textContent = t.sourceNote;
      } else {
        note.hidden = true;
        note.textContent = "";
      }
    }

    var status = document.querySelector("[data-updated]");
    if (status) {
      status.textContent =
        t.statusPrefix + " — " + formatUpdated(status.getAttribute("data-updated"), lang);
    }

    document.querySelectorAll("[data-date]").forEach(function (el) {
      el.textContent = formatDay(el.getAttribute("data-date"), lang);
    });

    document.querySelectorAll(".lang-switch [data-lang]").forEach(function (btn) {
      var pressed = btn.getAttribute("data-lang") === lang;
      btn.setAttribute("aria-pressed", pressed ? "true" : "false");
    });
  }

  function setLanguage(lang) {
    if (!isSupported(lang)) return;
    persist(lang);
    applyLanguage(lang);
  }

  function bindSwitcher() {
    document.querySelectorAll(".lang-switch [data-lang]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setLanguage(btn.getAttribute("data-lang"));
      });
    });
  }

  window.BochumI18n = {
    detectLanguage: detectLanguage,
    applyLanguage: applyLanguage,
    setLanguage: setLanguage,
    strings: STRINGS,
  };

  applyLanguage(detectLanguage());
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindSwitcher);
  } else {
    bindSwitcher();
  }
})();
