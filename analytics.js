/* Public-site analytics. Basic consent mode: no Google tag before opt-in. */
(() => {
  "use strict";

  const ID = "G-R63NLYKBR5";
  const STORAGE = "unit-analytics-consent-v1";
  const DISABLE = "ga-disable-" + ID;
  const CANONICAL = "https://sobaki-shukaki.army";
  const hosts = new Set(["sobaki-shukaki.army", "www.sobaki-shukaki.army"]);
  const routes = new Map([
    ["/", "/"], ["/index.html", "/"], ["/static-site.html", "/"],
    ["/donaty", "/donaty/"], ["/donaty/", "/donaty/"], ["/donaty/index.html", "/donaty/"]
  ]);
  const page = routes.get(location.pathname);
  if (!page) return; // Includes /grafik/ and every unknown path.
  const production = location.protocol === "https:" && hosts.has(location.hostname);
  let fromPrivateRoute = false;
  try {
    const previous = new URL(document.referrer);
    fromPrivateRoute = hosts.has(previous.hostname) && !routes.has(previous.pathname);
  } catch (_) { /* no referrer */ }
  const debug = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) &&
    new URLSearchParams(location.search).get("analytics_debug") === "1";
  if (!production && !debug) return; // No production data from staging or previews.

  const allowed = new Set([
    "page_view", "navigation_click", "donation_page_click", "payment_link_click",
    "copy_click", "social_click", "media_click", "gallery_open", "generate_lead"
  ]);
  const counts = Object.create(null);
  const stillPublic = () => routes.get(location.pathname) === page;
  const localRecord = name => {
    counts[name] = (counts[name] || 0) + 1;
    console.info("[analytics debug]", page, name, counts[name]);
  };

  // Never forward a raw referrer, path outside the public routes, query or fragment.
  const publicReferrers = new Set([
    "instagram.com", "www.instagram.com", "l.instagram.com",
    "facebook.com", "www.facebook.com", "m.facebook.com", "l.facebook.com", "lm.facebook.com",
    "t.me", "telegram.org", "tiktok.com", "www.tiktok.com",
    "google.com", "www.google.com", "google.com.ua", "www.google.com.ua"
  ]);
  function safeReferrer() {
    try {
      const url = new URL(document.referrer);
      if (url.protocol !== "https:") return "";
      if (hosts.has(url.hostname)) {
        const path = routes.get(url.pathname);
        return path ? CANONICAL + path : "";
      }
      return publicReferrers.has(url.hostname) ? "https://" + url.hostname + "/" : "";
    } catch (_) { return ""; }
  }

  const pageFields = {
    page_location: CANONICAL + page,
    page_referrer: safeReferrer(),
    page_title: page === "/" ? "Головна" : "Донати"
  };
  const denied = {
    analytics_storage: "denied",
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"
  };
  const granted = { ...denied, analytics_storage: "granted" };
  let choice = null;
  let tag = null;
  let loaded = false;
  let configured = false;
  let pageViewed = false;

  function gtag() { window.dataLayer.push(arguments); }
  function readChoice() {
    try {
      const value = localStorage.getItem(STORAGE);
      return value === "granted" || value === "denied" ? value : null;
    } catch (_) { return null; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(STORAGE, value); } catch (_) { /* current page only */ }
  }
  function clearAnalyticsCookies() {
    // Only GA cookies, not payment, preference or application cookies.
    for (const name of ["_ga", "_ga_" + ID.slice(2)]) {
      for (const domain of ["", "; Domain=" + location.hostname, "; Domain=sobaki-shukaki.army"]) {
        try { document.cookie = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax" + domain; } catch (_) { /* cookies blocked */ }
      }
    }
  }

  function record(name) {
    if (!allowed.has(name) || !stillPublic()) return;
    if (debug) { localRecord(name); return; }
    if (choice !== "granted" || !configured || !loaded || window[DISABLE]) return;
    // No element text, URLs, form fields, payment details, or arbitrary event parameters.
    gtag("event", name, { ...pageFields, send_to: ID });
  }

  function configure() {
    if (!loaded || choice !== "granted" || !stillPublic()) return;
    window[DISABLE] = false;
    gtag("consent", "update", granted);
    if (!configured) {
      gtag("js", new Date());
      gtag("set", { ...pageFields, ads_data_redaction: true, url_passthrough: false });
      gtag("config", ID, {
        ...pageFields, send_page_view: false,
        allow_google_signals: false, allow_ad_personalization_signals: false,
        cookie_expires: 2592000, cookie_update: false,
        cookie_path: "/", cookie_flags: "SameSite=Lax;Secure"
      });
      configured = true;
    }
    if (!pageViewed) { pageViewed = true; record("page_view"); }
  }

  function enable() {
    if (choice !== "granted" || !stillPublic() || fromPrivateRoute) return;
    if (loaded) { configure(); return; }
    if (tag) return;
    window.dataLayer = window.dataLayer || [];
    // Queue default-denied state before loading the external script.
    gtag("consent", "default", denied);
    tag = document.createElement("script");
    tag.async = true;
    tag.referrerPolicy = "no-referrer";
    tag.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
    tag.onload = () => { loaded = true; configure(); };
    tag.onerror = () => { tag.remove(); tag = null; };
    document.head.append(tag);
  }

  function disable() {
    // Google documents this property as the per-measurement-ID opt-out switch.
    window[DISABLE] = true;
    if (loaded && configured) gtag("consent", "update", denied);
    clearAnalyticsCookies();
    pageViewed = false;
  }

  // Count clicks by fixed categories. No link address or copied value enters the event.
  document.addEventListener("click", event => {
    const element = event.target instanceof Element ? event.target : null;
    if (!element) return;
    if (element.closest("button.copy[data-copy]")) { record("copy_click"); return; }
    const link = element.closest("a[href]");
    if (!link) return;
    let url;
    try { url = new URL(link.href); } catch (_) { return; }
    if (url.origin === location.origin) {
      if (routes.get(url.pathname) === "/donaty/" && page !== "/donaty/") {
        record("donation_page_click");
      } else if (routes.has(url.pathname) && link.closest(".nav")) {
        record("navigation_click");
      }
      return; // Never record links to non-public paths.
    }
    if (url.protocol !== "https:") return;
    if (url.hostname === "send.monobank.ua" && link.closest(".payCard, #donationsList")) {
      record("payment_link_click");
    } else if (link.closest(".socialRow")) {
      record("social_click");
    } else if (link.closest(".mediaRail")) {
      record("media_click");
    }
  });
  if (page === "/") {
    document.addEventListener("unit:contact-success", () => record("generate_lead"));
    document.addEventListener("unit:gallery-open", () => record("gallery_open"));
  }
  if (debug) { localRecord("page_view"); return; }

  // Consent controls are rendered only on the production public pages.
  window[DISABLE] = true;
  choice = readChoice();
  const footer = document.querySelector("footer");
  if (!footer) return; // Fail closed if consent controls cannot be displayed.
  const settings = document.createElement("button");
  settings.type = "button";
  settings.className = "unit-analytics-settings";
  settings.textContent = "Налаштування аналітики";
  settings.setAttribute("aria-controls", "unit-analytics-consent");
  footer.classList.add("unit-analytics-footer");
  footer.append(settings);

  const panel = document.createElement("section");
  panel.id = "unit-analytics-consent";
  panel.className = "unit-analytics-consent";
  panel.setAttribute("aria-labelledby", "unit-analytics-title");
  panel.innerHTML = `
    <h2 id="unit-analytics-title">Аналітика сайту</h2>
    <p>Дозволите Google Analytics використовувати аналітичні cookie для статистики відвідувань? Рекламне відстеження вимкнено. Ви можете змінити рішення внизу сторінки.</p>
    <p class="unit-analytics-status" role="status"></p>
    <div class="unit-analytics-actions">
      <button type="button" data-choice="denied">Відхилити</button>
      <button type="button" data-choice="granted">Дозволити</button>
    </div>
    <a class="unit-analytics-privacy" href="https://policies.google.com/privacy?hl=uk" target="_blank" rel="noopener noreferrer">Політика конфіденційності Google</a>`;
  document.body.append(panel);
  const status = panel.querySelector(".unit-analytics-status");
  let openedBySettings = false;

  function show(visible) {
    panel.hidden = !visible;
    settings.setAttribute("aria-expanded", String(visible));
    status.textContent = choice === "granted" ? "Поточний вибір: дозволено." :
      choice === "denied" ? "Поточний вибір: відхилено." : "";
  }
  function apply(value) {
    choice = value;
    if (choice === "granted") enable();
    else disable();
  }
  settings.addEventListener("click", () => {
    openedBySettings = panel.hidden;
    show(panel.hidden);
    if (openedBySettings) panel.querySelector("button").focus();
  });
  panel.querySelectorAll("[data-choice]").forEach(button => {
    button.addEventListener("click", () => {
      const value = button.dataset.choice;
      saveChoice(value);
      if (choice !== value) apply(value);
      else if (value === "granted" && !loaded) enable();
      show(false);
      if (openedBySettings) settings.focus();
      openedBySettings = false;
    });
  });
  window.addEventListener("storage", event => {
    if (event.key !== STORAGE && event.key !== null) return;
    const value = readChoice();
    if (value !== choice) { apply(value); show(value === null); }
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    const value = readChoice();
    if (value !== choice) { apply(value); show(value === null); }
  });
  show(choice === null);
  apply(choice);
})();
