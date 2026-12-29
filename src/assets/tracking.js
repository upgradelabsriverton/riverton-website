// Analytics and ad tags, loaded only for a center that adds its own IDs in the editor
// (My center → Tracking and ads), and only once the visitor agrees.
//
// consent "ask" (default): nothing loads until the visitor clicks Accept on the banner.
// consent "notice": tags load straight away; the banner tells visitors and lets them say no.
// A browser sending Global Privacy Control is always treated as "no" for these tags.
// The choice is remembered on this device; "Cookie settings" in the footer reopens the banner.
//
// Events sent to every tool that is on: a click on a booking or free-first-visit button,
// a tap on the phone number, and a contact-form message.
(function () {
  const el = document.getElementById("tracking-config");
  if (!el) return;
  let cfg;
  try { cfg = JSON.parse(el.textContent); } catch { return; }
  const ids = cfg.ids || {};
  const KEY = "site-tracking-consent";
  const gpc = navigator.globalPrivacyControl === true;
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const store = (v) => { try { localStorage.setItem(KEY, v); } catch { /* private mode: ask again next time */ } };
  let loaded = false;

  function script(src) {
    const s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function load() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    if (ids.google_analytics_id || ids.google_ads_id) {
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      script("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ids.google_analytics_id || ids.google_ads_id));
      if (ids.google_analytics_id) window.gtag("config", ids.google_analytics_id);
      if (ids.google_ads_id) window.gtag("config", ids.google_ads_id);
    }
    if (ids.google_tag_manager_id) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      script("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(ids.google_tag_manager_id));
    }
    if (ids.meta_pixel_id) {
      const f = (window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); });
      if (!window._fbq) window._fbq = f;
      f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
      script("https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", ids.meta_pixel_id);
      window.fbq("track", "PageView");
    }
    if (ids.tiktok_pixel_id) {
      // TikTok's standard loader, written out: events.js expects these queues (_i, _t, _o) to exist.
      const id = ids.tiktok_pixel_id;
      const src = "https://analytics.tiktok.com/i18n/pixel/events.js";
      window.TiktokAnalyticsObject = "ttq";
      const q = (window.ttq = window.ttq || []);
      q.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"];
      q.setAndDefer = function (t, m) { t[m] = function () { t.push([m].concat([].slice.call(arguments, 0))); }; };
      q.methods.forEach((m) => q.setAndDefer(q, m));
      q.instance = function (t) { const e = q._i[t] || []; q.methods.forEach((m) => q.setAndDefer(e, m)); return e; };
      q._i = q._i || {}; q._i[id] = []; q._i[id]._u = src;
      q._t = q._t || {}; q._t[id] = +new Date();
      q._o = q._o || {}; q._o[id] = {};
      script(src + "?sdkid=" + encodeURIComponent(id) + "&lib=ttq");
      q.page();
    }
    if (ids.microsoft_uet_id) {
      window.uetq = window.uetq || [];
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://bat.bing.com/bat.js";
      s.onload = function () {
        const u = new window.UET({ ti: ids.microsoft_uet_id, enableAutoSpaLoad: false, q: window.uetq });
        window.uetq = u;
        u.push("pageLoad");
      };
      document.head.appendChild(s);
    }
  }

  // ---- Events ----
  const EVENTS = {
    book: { ga: "book_click", meta: "Schedule", tiktok: "Schedule" },
    call: { ga: "call_click", meta: "Contact", tiktok: "Contact" },
    lead: { ga: "generate_lead", meta: "Lead", tiktok: "SubmitForm" },
  };
  function send(kind) {
    if (!loaded) return;
    const e = EVENTS[kind];
    window.dataLayer.push({ event: e.ga });
    if (window.gtag) {
      if (ids.google_analytics_id) window.gtag("event", e.ga, { send_to: ids.google_analytics_id, transport_type: "beacon" });
      if (ids.google_ads_id && ids.google_ads_conversion_label && kind !== "call")
        window.gtag("event", "conversion", { send_to: ids.google_ads_id + "/" + ids.google_ads_conversion_label, transport_type: "beacon" });
    }
    if (window.fbq) window.fbq("track", e.meta);
    if (window.ttq && window.ttq.track) window.ttq.track(e.tiktok);
    if (window.uetq && window.uetq.push) window.uetq.push("event", e.ga, {});
  }
  const bookingHosts = (cfg.booking || []).filter(Boolean).map((u) => { try { return new URL(u, location.href).href.split("#")[0]; } catch { return ""; } }).filter(Boolean);
  function isBooking(a) {
    const url = new URL(a.getAttribute("href"), location.href);
    if (url.origin === location.origin && /^\/(book|start|free-first-visit\/book)\/?$/.test(url.pathname)) return true;
    return bookingHosts.some((b) => url.href.split("#")[0] === b);
  }
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest && ev.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    if (href.startsWith("tel:")) send("call");
    else { try { if (isBooking(a)) send("book"); } catch { /* not a web link */ } }
  }, true);
  document.addEventListener("submit", (ev) => {
    if (ev.target.closest && ev.target.closest(".contact-form")) send("lead");
  }, true);

  // ---- Banner ----
  let banner;
  function decide(v) {
    store(v);
    if (banner) banner.hidden = true;
    if (v === "granted") load();
    else if (loaded) location.reload(); // stop tags that already started
  }
  function showBanner() {
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "consent-banner";
      banner.setAttribute("role", "region");
      banner.setAttribute("aria-label", "Cookie choices");
      const p = document.createElement("p");
      p.textContent = cfg.consent === "notice"
        ? "We use cookies to see how people use this site and to measure our ads. You can say no."
        : "Can we use cookies to see how people use this site and to measure our ads?";
      const more = document.createElement("a");
      more.href = "/privacy-policy/#cookies";
      more.textContent = "What we use";
      p.append(" ", more);
      const yes = document.createElement("button");
      yes.type = "button"; yes.className = "button"; yes.textContent = "Accept";
      yes.addEventListener("click", () => decide("granted"));
      const no = document.createElement("button");
      no.type = "button"; no.className = "button button-quiet"; no.textContent = "No thanks";
      no.addEventListener("click", () => decide("denied"));
      const row = document.createElement("div");
      row.className = "consent-actions";
      row.append(yes, no);
      banner.append(p, row);
      document.body.appendChild(banner);
    }
    banner.hidden = false;
  }
  document.querySelectorAll("[data-consent-open]").forEach((b) => {
    b.hidden = false;
    b.addEventListener("click", (ev) => { ev.preventDefault(); showBanner(); });
  });

  const choice = stored();
  if (gpc && choice !== "granted") return; // the browser already said no
  if (choice === "granted") load();
  else if (choice === "denied") return;
  else if (cfg.consent === "notice") { load(); showBanner(); }
  else showBanner();
})();
