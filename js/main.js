/* Builds the menu, footer and every page from js/data.js and js/i18n.js.
   Hindi is the default language; the visitor can switch to English.
   You normally never need to edit this file. */
(function () {
  "use strict";

  var S = window.SITE || {};
  var UIX = window.UI || {};
  var page = document.body.getAttribute("data-page") || "";
  var tz = S.timezone || "Asia/Kolkata";
  var lang = initLang();
  var timer = null;
  var globalBound = false;
  var firstRender = true;

  /* ---------- language ---------- */
  function initLang() {
    var q = null;
    try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
    if (q === "hi" || q === "en") { saveLang(q); return q; }
    try { var v = localStorage.getItem("nj-lang"); if (v === "hi" || v === "en") return v; } catch (e) {}
    return "hi";
  }
  function saveLang(l) { try { localStorage.setItem("nj-lang", l); } catch (e) {} }

  /* UI word: t("key", {name: "x"}) */
  function t(key, vars) {
    var s = (UIX[lang] || {})[key];
    if (s == null) s = (UIX.en || {})[key];
    if (s == null) s = key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  }
  /* Content text: a plain string, or { hi: "...", en: "..." } */
  function L(v) {
    if (v && typeof v === "object" && !Array.isArray(v) && ("hi" in v || "en" in v)) {
      var x = v[lang];
      if (x == null || x === "") x = v.en || v.hi || "";
      return x;
    }
    return v == null ? "" : v;
  }
  function loc() { return lang === "hi" ? "hi-IN" : "en-IN"; }

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function put(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; return el; }
  /* A Home-page block that shows only PINNED items: when there is nothing to show, the whole
     section (heading and "see all" link too) is left out instead of showing an empty box. */
  function putHome(id, html) {
    var el = put(id, html), sec = el && el.closest ? el.closest("section") : null;
    if (sec) sec.hidden = !html;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function todayISO() {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }
  function nowMinutes() {
    var parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    var get = function (ty) { return parseInt(parts.filter(function (p) { return p.type === ty; })[0].value, 10); };
    return get("hour") * 60 + get("minute");
  }
  function toMin(hhmm) { var p = String(hhmm).split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  function fmtTime(hhmm) {
    var m = toMin(hhmm), h = Math.floor(m / 60), mm = m % 60;
    var h12 = h % 12; if (h12 === 0) h12 = 12;
    var clock = h12 + ":" + pad2(mm);
    if (lang === "hi") {
      var part = h < 4 ? "रात" : h < 12 ? "सुबह" : h < 16 ? "दोपहर" : h < 20 ? "शाम" : "रात";
      return part + " " + clock;
    }
    return clock + " " + (h >= 12 ? "PM" : "AM");
  }
  function parseDate(iso) { return new Date(iso + "T00:00:00"); }
  function longDate(iso) { var d = iso ? parseDate(iso) : null; return d && !isNaN(d) ? d.toLocaleDateString(loc(), { day: "numeric", month: "long", year: "numeric" }) : ""; }   /* no / wrong date: nothing (not "Invalid Date") */
  function fullDate(iso) { return parseDate(iso).toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long", year: "numeric" }); }
  function rangeText(a, b) {
    try {
      return new Intl.DateTimeFormat(loc(), { day: "numeric", month: "long", year: "numeric" }).formatRange(parseDate(a), parseDate(b));
    } catch (e) { return longDate(a) + " – " + longDate(b); }
  }
  function dateBadge(iso) {
    var d = parseDate(iso);
    return '<div class="date" aria-hidden="true"><b>' + d.getDate() + "</b><span>" + esc(d.toLocaleDateString(loc(), { month: "short" })) + "</span></div>";
  }
  function initials(name) {
    var n = String(name).replace(/^(sample|shri|smt|dr|श्री|श्रीमती|डॉ)\.?\s+/i, "");
    return n.split(/\s+/).slice(0, 2).map(function (w) { return Array.from(w)[0] || ""; }).join("").toUpperCase();
  }
  function telHref(p) { return "tel:" + String(p).replace(/[^\d+]/g, ""); }
  function vis(list) { return (list || []).filter(function (x) { return !x.hidden; }); }
  function showTimings() { return S.showTimings !== false && S.timings; }

  var SOCIAL = [
    ["whatsappGroup", "social.whatsapp", "wa"],
    ["facebook", "social.facebook", "fb"],
    ["instagram", "social.instagram", "ig"],
    ["youtube", "social.youtube", "yt"]
  ];
  /* Always lists all four platforms. url is "" when not filled in yet; the caller
     should then show the icon greyed out and not clickable. */
  function socialList() {
    var s = S.social || {};
    return SOCIAL.map(function (x) { return { url: s[x[0]] || "", label: t(x[1]), icon: x[2] }; });
  }
  var ICON_SVG = {
    phone: '<path fill-rule="evenodd" d="M1.885.511a1.745 1.745 0 0 1 2.61.163L6.29 2.98c.329.423.445.974.315 1.494l-.547 2.19a.678.678 0 0 0 .178.643l2.457 2.457a.678.678 0 0 0 .644.178l2.189-.547a1.745 1.745 0 0 1 1.494.315l2.306 1.794c.829.645.905 1.87.163 2.611l-1.034 1.034c-.74.74-1.846 1.065-2.877.702a18.634 18.634 0 0 1-7.01-4.42 18.634 18.634 0 0 1-4.42-7.009c-.362-1.03-.037-2.137.703-2.877L1.885.511z"/>',
    mail: '<path d="M.05 3.555A2 2 0 0 1 2 2h12a2 2 0 0 1 1.95 1.555L8 8.414.05 3.555ZM0 4.697v7.104l5.803-3.558L0 4.697ZM6.761 8.83l-6.57 4.027A2 2 0 0 0 2 14h12a2 2 0 0 0 1.808-1.144l-6.57-4.027L8 9.586l-1.239-.757Zm3.436-.586L16 11.801V4.697l-5.803 3.546Z"/>',
    wa: '<path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.355-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.593 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.339-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z"/>',
    fb: '<path d="M16 8.049c0-4.446-3.582-8.05-8-8.05C3.58 0-.002 3.603-.002 8.05c0 4.017 2.926 7.347 6.75 7.951v-5.625h-2.03V8.05H6.75V6.275c0-2.017 1.195-3.131 3.022-3.131.876 0 1.791.157 1.791.157v1.98h-1.009c-.993 0-1.303.621-1.303 1.258v1.51h2.218l-.354 2.326H9.25V16c3.824-.604 6.75-3.934 6.75-7.951z"/>',
    ig: '<path d="M8 0C5.829 0 5.556.01 4.703.048 3.85.088 3.269.222 2.76.42a3.917 3.917 0 0 0-1.417.923A3.927 3.927 0 0 0 .42 2.76C.222 3.268.087 3.85.048 4.7.01 5.555 0 5.827 0 8.001c0 2.172.01 2.444.048 3.297.04.852.174 1.433.372 1.942.205.526.478.972.923 1.417.444.445.89.719 1.416.923.51.198 1.09.333 1.942.372C5.555 15.99 5.827 16 8 16s2.444-.01 3.298-.048c.851-.04 1.434-.174 1.943-.372a3.916 3.916 0 0 0 1.416-.923c.445-.445.718-.891.923-1.417.197-.509.332-1.09.372-1.942C15.99 10.445 16 10.173 16 8s-.01-2.445-.048-3.299c-.04-.851-.175-1.433-.372-1.941a3.926 3.926 0 0 0-.923-1.417A3.911 3.911 0 0 0 13.24.42c-.51-.198-1.092-.333-1.943-.372C10.443.01 10.172 0 7.998 0h.003zm-.717 1.442h.718c2.136 0 2.389.007 3.232.046.78.035 1.203.166 1.485.275.374.145.64.319.92.599.28.28.453.546.598.92.11.281.24.705.275 1.485.039.843.047 1.096.047 3.231s-.008 2.389-.047 3.232c-.035.78-.166 1.203-.275 1.485a2.47 2.47 0 0 1-.599.919c-.28.28-.546.453-.92.598-.28.11-.704.24-1.485.276-.843.038-1.096.047-3.232.047s-2.39-.009-3.233-.047c-.78-.036-1.203-.166-1.485-.276a2.478 2.478 0 0 1-.92-.598 2.48 2.48 0 0 1-.6-.92c-.109-.281-.24-.705-.275-1.485-.038-.843-.046-1.096-.046-3.233 0-2.136.008-2.388.046-3.231.036-.78.166-1.204.276-1.486.145-.373.319-.64.599-.92.28-.28.546-.453.92-.598.282-.11.705-.24 1.485-.276.738-.034 1.024-.044 2.515-.045v.002zm4.988 1.328a.96.96 0 1 0 0 1.92.96.96 0 0 0 0-1.92zm-4.27 1.122a4.109 4.109 0 1 0 0 8.217 4.109 4.109 0 0 0 0-8.217zm0 1.441a2.667 2.667 0 1 1 0 5.334 2.667 2.667 0 0 1 0-5.334z"/>',
    yt: '<path d="M8.051 1.999h.089c.822.003 4.987.033 6.11.335a2.01 2.01 0 0 1 1.415 1.42c.101.38.172.883.22 1.402l.01.104.022.26.008.104c.065.914.073 1.77.074 1.957v.075c-.001.194-.01 1.108-.082 2.06l-.008.105-.009.104c-.05.572-.124 1.14-.235 1.558a2.007 2.007 0 0 1-1.415 1.42c-1.16.312-5.569.334-6.18.335h-.142c-.309 0-1.587-.006-2.927-.052l-.17-.006-.087-.004-.171-.007-.171-.007c-1.11-.049-2.167-.128-2.654-.26a2.007 2.007 0 0 1-1.415-1.419c-.111-.417-.185-.986-.235-1.558L.09 9.82l-.008-.104A31.4 31.4 0 0 1 0 7.68v-.123c.002-.215.01-.958.064-1.778l.007-.103.003-.052.008-.104.022-.26.01-.104c.048-.519.119-1.023.22-1.402a2.007 2.007 0 0 1 1.415-1.42c.487-.13 1.544-.21 2.654-.26l.17-.007.172-.006.086-.003.171-.007A99.788 99.788 0 0 1 7.858 2h.193zM6.4 5.209v4.818l4.157-2.408L6.4 5.209z"/>'
  };
  /* phone / email as a line with a small round icon (footer and the Visit page's contact card) */
  function contactLines(tag) {
    var out = [];
    function ln(icon, href, text, cls) {
      return "<" + tag + ' class="c-line"><a href="' + href + '"><span class="c-ic" aria-hidden="true"><svg viewBox="0 0 16 16">' + ICON_SVG[icon] + "</svg></span><span" + (cls ? ' class="' + cls + '"' : "") + ">" + esc(text).replace("@", "@<wbr>") + "</span></a></" + tag + ">";
    }
    if (S.phone) out.push(ln("phone", telHref(S.phone), S.phone));
    if (S.email) out.push(ln("mail", "mailto:" + esc(S.email), S.email, "c-mail"));
    return out.join("");
  }
  function socialIconsHtml(cls) {
    return socialList().map(function (s) {
      var svg = '<svg viewBox="0 0 16 16" aria-hidden="true">' + (ICON_SVG[s.icon] || "") + "</svg>";
      return s.url
        ? '<a class="' + cls + " " + cls + "-" + s.icon + '" href="' + esc(s.url) + '" target="_blank" rel="noopener" aria-label="' + esc(s.label) + '">' + svg + "</a>"
        : '<span class="' + cls + " " + cls + "-" + s.icon + ' off" aria-hidden="true" title="' + esc(s.label) + '">' + svg + "</span>";
    }).join("");
  }

  /* ---------- menu ---------- */
  var NAV = [
    { k: "nav.home", href: "index.html", p: "home" },
    { k: "nav.yojana", href: "yojana.html", p: "yojana" },
    { k: "nav.karyakram", id: "kar", kids: [
      { k: "nav.daily", href: "daily.html", p: "daily" },
      { k: "nav.special", href: "karyakram.html", p: "karyakram" },
      { k: "nav.calendar", href: "calendar.html", p: "calendar" },
      { k: "nav.announcements", href: "announcements.html", p: "announcements" }
    ] },
    { k: "nav.gallery", id: "gal", href: "gallery.html", p: "gallery", kids: [
      { k: "nav.photos", href: "gallery.html?type=photos" },
      { k: "nav.videos", href: "gallery.html?type=videos" }
    ] },
    { k: "nav.about", id: "abt", kids: [
      { k: "nav.about_mandir", href: "about.html", p: "about" },
      { k: "nav.timeline", href: "timeline.html", p: "timeline" },
      { k: "nav.team", href: "team.html", p: "team" },
      { k: "nav.dharmshala", soon: true }
    ] },
    { k: "nav.visit", id: "vis", href: "visit.html", p: "visit", kids: [
      { k: "v.tab_timings", href: "visit.html#timings" },
      { k: "v.tab_reach", href: "visit.html#reach" },
      { k: "v.tab_fac", href: "visit.html#facilities" },
      { k: "v.tab_dress", href: "visit.html#rules" },
      { k: "nav.nearby", href: "nearby.html", p: "nearby" }
    ] },
    { k: "nav.daan", href: "daan.html", p: "daan" }
  ];


  /* The "Activities" menu is built from window.ACTIVITIES in data.js (so new items can be added there
     without touching code). If that list is empty or missing, the whole menu item is left out. */
  function activityId() {
    var b = document.body && document.body.getAttribute("data-activity");
    if (b) return b;
    try { return new URLSearchParams(location.search).get("id") || ""; } catch (e) { return ""; }
  }
  /* data.js can hide menu items:  SITE.hideMenu: ["timeline", "daily", ...]  (page ids), and the grey "soon" Dharmshala line with SITE.dharmshalaSoon: false */
  function menuBase() {
    var hide = S.hideMenu || [];
    function keep(n) { return !(n.p && hide.indexOf(n.p) >= 0) && !(n.soon && S.dharmshalaSoon === false); }
    return NAV.filter(keep).map(function (n) {
      if (!n.kids) return n;
      var kids = n.kids.filter(keep);
      return kids.length ? Object.assign({}, n, { kids: kids }) : null;
    }).filter(Boolean);
  }
  function navList() {
    var acts = vis(window.ACTIVITIES), base = menuBase();
    if (!acts.length) return base;
    var kids = acts.map(function (a) {
      return { label: L(a.title), href: a.page || ("activity.html?id=" + encodeURIComponent(a.id)), p: "activity", q: a.id, tag: a.comingSoon !== false };
    });
    var out = base.slice(), at = 0;
    out.forEach(function (n, i) { if (n.p === "gallery") at = i + 1; });
    out.splice(at, 0, { k: "nav.activities", id: "act", kids: kids });
    return out;
  }
  function navLink(n) {
    var cur = n.p === page && (!n.q || n.q === activityId());
    return '<a href="' + n.href + '"' + (cur ? ' aria-current="page"' : "") + (n.cls ? ' class="' + n.cls + '"' : "") + ">" +
      esc(n.label || t(n.k)) + (n.tag ? "<small>" + esc(t("act.soon")) + "</small>" : "") + "</a>";
  }
  function navItem(n) {
    if (!n.kids) return "<li>" + navLink(n) + "</li>";
    var current = n.p === page || n.kids.some(function (c) { return c.p === page; });
    return '<li class="has-sub' + (current ? " current" : "") + '"><button type="button" class="sub-toggle"' + (n.href ? ' data-href="' + esc(n.href) + '"' : "") + ' aria-expanded="false" aria-controls="sub-' + n.id + '">' +
      esc(n.label || t(n.k)) + '<span class="caret" aria-hidden="true"></span></button><ul class="sub" id="sub-' + n.id + '">' +
      n.kids.map(function (c) {
        return c.soon
          ? '<li><span class="soon-item">' + esc(t(c.k)) + "<small>" + esc(t("soon")) + "</small></span></li>"
          : "<li>" + navLink(c) + "</li>";
      }).join("") + "</ul></li>";
  }

  function closeSubs() {
    $$(".has-sub.open").forEach(function (li) {
      li.classList.remove("open");
      var b = $(".sub-toggle", li); if (b) b.setAttribute("aria-expanded", "false");
    });
  }

  /* ---------- appearance: light/dark theme + high contrast ---------- */
  function isDark() { return document.documentElement.getAttribute("data-theme") === "dark"; }
  function isHiCon() { return document.documentElement.getAttribute("data-contrast") === "high"; }
  function applyTheme(mode) {
    if (mode === "dark") document.documentElement.setAttribute("data-theme", "dark");
    else document.documentElement.removeAttribute("data-theme");
    try { localStorage.setItem("nj-theme", mode); } catch (e) {}
  }
  function applyContrast(hi) {
    if (hi) document.documentElement.setAttribute("data-contrast", "high");
    else document.documentElement.removeAttribute("data-contrast");
    try { localStorage.setItem("nj-contrast", hi ? "high" : "normal"); } catch (e) {}
  }
  /* A "sliders" icon (three bars, each crossed by one small toggle knob) rather than a gear —
     closer to GitHub's own accessibility/appearance icon and clearer at this small size. */
  var APPEARANCE_ICON =
    '<svg viewBox="0 0 20 20" aria-hidden="true" stroke-width="1.6" stroke-linecap="round">' +
    '<line x1="3" y1="5" x2="17" y2="5"></line><circle cx="8" cy="5" r="2.1" style="fill:var(--surface)"></circle>' +
    '<line x1="3" y1="10" x2="17" y2="10"></line><circle cx="13" cy="10" r="2.1" style="fill:var(--surface)"></circle>' +
    '<line x1="3" y1="15" x2="17" y2="15"></line><circle cx="7" cy="15" r="2.1" style="fill:var(--surface)"></circle>' +
    "</svg>";
  var LANG_ICON = '<svg class="lang-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"></circle><ellipse cx="10" cy="10" rx="3.6" ry="8"></ellipse><line x1="2" y1="10" x2="18" y2="10"></line></svg>';
  function appearanceHtml() {
    return '<div class="appearance">' +
      '<button class="appearance-btn" type="button" title="' + esc(t("theme.appearance")) + '" aria-label="' + esc(t("theme.appearance")) + '" aria-haspopup="true" aria-expanded="false">' + APPEARANCE_ICON + "</button>" +
      '<div class="appearance-menu" hidden>' +
      '<p class="am-h">' + esc(t("theme.theme")) + '</p>' +
      '<div class="am-row">' +
      '<button class="am-opt" type="button" data-set="theme-light" aria-pressed="' + (!isDark()) + '">' + esc(t("theme.light")) + "</button>" +
      '<button class="am-opt" type="button" data-set="theme-dark" aria-pressed="' + isDark() + '">' + esc(t("theme.dark")) + "</button>" +
      "</div>" +
      '<p class="am-h">' + esc(t("theme.contrast")) + '</p>' +
      '<div class="am-row">' +
      '<button class="am-opt" type="button" data-set="contrast-normal" aria-pressed="' + (!isHiCon()) + '">' + esc(t("theme.normal")) + "</button>" +
      '<button class="am-opt" type="button" data-set="contrast-high" aria-pressed="' + isHiCon() + '">' + esc(t("theme.high")) + "</button>" +
      "</div></div></div>";
  }

  function isHomePage() { return (document.body.getAttribute("data-page") || "") === "home"; }
  function buildHeader() {
    put("site-header",
      '<header class="site"><div class="wrap bar">' +
      '<a class="brand" href="index.html">' + (S.logo ? '<img class="mark" src="' + esc(S.logo) + '" alt="">' : '<span class="mark" aria-hidden="true">ने</span>') + '' +
      ('<span class="brand-text"><strong>' + esc(L(S.name)) + "</strong><small>" + esc(L(S.place)) + "</small></span>") + "</a>" +
      '<nav id="nav" aria-label="' + esc(t("menu")) + '"><ul>' + navList().map(navItem).join("") + "</ul></nav>" +
      '<div class="bar-right"><button class="lang" type="button" lang="' + esc(t("lang.code")) + '" aria-label="' + esc(t("lang.aria")) + '">' + LANG_ICON + '<span class="lang-full">' + esc(t("lang.btn")) + '</span><span class="lang-short" aria-hidden="true">' + esc(t("lang.short")) + "</span></button>" + appearanceHtml() +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav"><span class="sr">' + esc(t("menu")) + "</span><i></i></button></div>" +
      "</div></header>");

    var hdr = $("header.site"), btn = $(".nav-toggle", hdr);
    var apWrap = $(".appearance", hdr), apBtn = $(".appearance-btn", hdr), apMenu = $(".appearance-menu", hdr);
    apBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = apMenu.hasAttribute("hidden");
      if (open) { apMenu.removeAttribute("hidden"); apBtn.setAttribute("aria-expanded", "true"); }
      else { apMenu.setAttribute("hidden", ""); apBtn.setAttribute("aria-expanded", "false"); }
    });
    $$(".am-opt", apMenu).forEach(function (b) {
      b.addEventListener("click", function () {
        var set = b.getAttribute("data-set");
        if (set === "theme-light") applyTheme("light");
        else if (set === "theme-dark") applyTheme("dark");
        else if (set === "contrast-normal") applyContrast(false);
        else if (set === "contrast-high") applyContrast(true);
        $$(".am-opt", apMenu).forEach(function (x) {
          var k = x.getAttribute("data-set");
          if (k.indexOf("theme-") === 0) x.setAttribute("aria-pressed", String(k === "theme-" + (isDark() ? "dark" : "light")));
          else x.setAttribute("aria-pressed", String(k === "contrast-" + (isHiCon() ? "high" : "normal")));
        });
      });
    });
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = hdr.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".sub-toggle", hdr).forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        var go = b.getAttribute("data-href");
        if (go && !hdr.classList.contains("compact") && window.matchMedia("(min-width: 1180px) and (hover: hover)").matches) { location.href = go; return; }
        var li = b.parentNode, willOpen = !li.classList.contains("open");
        closeSubs();
        if (willOpen) { li.classList.add("open"); b.setAttribute("aria-expanded", "true"); }
      });
    });
    $(".lang", hdr).addEventListener("click", function () {
      lang = t("lang.code");
      saveLang(lang);
      render();
      var nb = $(".lang"); if (nb) nb.focus();
    });

    fitHeader();
    scrolledOn = false; scrollTick = false;
    markScrolled();
    if (!globalBound) {
      globalBound = true;
      window.addEventListener("scroll", markScrolled, { passive: true });
      var fitT; window.addEventListener("resize", function () { clearTimeout(fitT); fitT = setTimeout(fitHeader, 120); });
      if (document.fonts) {
        if (document.fonts.ready) document.fonts.ready.then(fitHeader);
        if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", fitHeader);
      }
      window.addEventListener("load", function () { fitHeader(); setTimeout(fitHeader, 700); setTimeout(fitHeader, 2500); markScrolled(); setTimeout(markScrolled, 400); setTimeout(markScrolled, 1500); });
      /* Re-check the bar state whenever the layout settles (fonts, images, phone address bar hiding/showing, rotating): otherwise,
         without any scroll, it could stay in a wrong "scrolled" state from an early measurement. */
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(markScrolled);
      ["resize", "orientationchange", "pageshow", "touchend"].forEach(function (ev) { window.addEventListener(ev, function () { setTimeout(markScrolled, 60); }, { passive: true }); });
      document.addEventListener("visibilitychange", function () { if (!document.hidden) markScrolled(); });
      if ("ResizeObserver" in window) { var ro = new ResizeObserver(function () { markScrolled(); }); var hr = document.getElementById("hero"); if (hr) ro.observe(hr); }
      document.addEventListener("click", function (e) {
        if (!e.target.closest || !e.target.closest(".has-sub")) closeSubs();
        if (!e.target.closest || !e.target.closest(".appearance")) {
          var m = $(".appearance-menu"); if (m) m.setAttribute("hidden", "");
          var ab = $(".appearance-btn"); if (ab) ab.setAttribute("aria-expanded", "false");
        }
      });
      document.addEventListener("keydown", function (e) {
        if (e.key !== "Escape") return;
        closeSubs();
        var m = $(".appearance-menu"); if (m) m.setAttribute("hidden", "");
        var ab = $(".appearance-btn"); if (ab) ab.setAttribute("aria-expanded", "false");
        var h = $("header.site");
        if (h && h.classList.contains("open")) { h.classList.remove("open"); var b = $(".nav-toggle", h); b.setAttribute("aria-expanded", "false"); b.focus(); }
      });
    }
  }

  /* On a wide screen the full menu is shown in one row. If the mandir name would get too squeezed
     (long English name, big browser zoom, wide fonts), switch to the hamburger menu instead of overlapping. */
  var scrolledOn = false, scrollTick = false;
  /* Header states:
     - inner pages: turns ivory a little after you start scrolling.
     - Home: stays fully transparent (and without the mandir name, because the big banner already shows it)
       until the name in the banner has scrolled away (then the name appears in the bar) and
       until the WHOLE banner has scrolled past (only then the bar turns solid). */
  function markScrolled() {
    if (scrollTick) return;
    scrollTick = true;
    window.requestAnimationFrame(function () {
      scrollTick = false;
      var h = $("header.site"); if (!h) return;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var want;
      if (isHomePage() && y < 60) {
        /* at the very top of Home the bar is always see-through and nameless */
        document.body.classList.remove("name-in-bar");
        want = false;
      } else if (isHomePage()) {
        var top = document.getElementById("site-top"), hero = document.getElementById("hero");
        var hb = top ? top.getBoundingClientRect().bottom : 120;
        var place = document.getElementById("hero-place");
        var nameGone = place ? place.getBoundingClientRect().bottom < hb - 6 : y > 300;
        document.body.classList.toggle("name-in-bar", nameGone);
        var heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
        want = scrolledOn ? heroBottom < hb + 30 : heroBottom < hb + 2;
      } else {
        want = scrolledOn ? y > 12 : y > 70;
      }
      if (want !== scrolledOn) { scrolledOn = want; h.classList.toggle("scrolled", want); }
      /* Home: the "Today: tithi" chip shows only at the very top, so it never floats over the murti while scrolling */
      document.body.classList.toggle("jt-up", isHomePage() && y > 8);
    });
  }
  /* The same decision on every page. Full menu if it fits in one row; if not, first a "tight" version
     (smaller menu letters, short name), and only if even that does not fit, the hamburger menu. */
  function fitHeader() {
    var hdr = $("header.site"); if (!hdr) return;
    hdr.classList.remove("compact", "tight");
    if (!window.matchMedia("(min-width: 1180px)").matches) return;
    var bar = $(".bar", hdr), ul = $("nav#nav > ul", hdr), right = $(".bar-right", hdr), mark = $(".mark", hdr);
    if (!bar || !ul) return;
    var cs = getComputedStyle(bar);
    function fits(reserve) {
      var avail = bar.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      var need = (mark ? mark.getBoundingClientRect().width : 0) + reserve + ul.scrollWidth + (right ? right.getBoundingClientRect().width : 0) + 3 * (parseFloat(cs.columnGap) || 14);
      return need <= avail;
    }
    if (fits(200)) return;
    hdr.classList.add("tight");
    if (fits(150)) return;
    hdr.classList.remove("tight");
    hdr.classList.add("compact");
  }

  function ensureTop() {
    if (document.getElementById("site-top")) return;
    var b = document.getElementById("site-banner"), h = document.getElementById("site-header");
    if (!b || !h) return;
    var top = document.createElement("div");
    top.id = "site-top";
    b.parentNode.insertBefore(top, b);
    top.appendChild(b);
    top.appendChild(h);
  }

  function buildBanner() {
    var host = document.getElementById("site-banner");
    if (!host) return;
    var B = window.BANNER || {}, dismissed = false;
    try { dismissed = sessionStorage.getItem("nj-banner") === "1"; } catch (e) {}
    if (!B.enabled || dismissed || !L(B.text)) { host.innerHTML = ""; return; }
    host.innerHTML = '<div class="topbar"><div class="wrap topbar-in"><p><span class="tb-text">' + esc(L(B.text)) + "</span>" +
      (B.link ? '<a href="' + esc(B.link) + '">' + esc(L(B.linkText) || t("banner.more")) + "</a>" : "") +
      '</p><button type="button" class="topbar-x" aria-label="' + esc(t("lb.close")) + '">&times;</button></div></div>';
    $(".topbar-x", host).addEventListener("click", function () {
      try { sessionStorage.setItem("nj-banner", "1"); } catch (e) {}
      host.innerHTML = "";
    });
  }

  /* ---------- footer ---------- */
  var ANALYTICS_LOADED = false;
  function loadAnalytics() {
    if (ANALYTICS_LOADED) return;
    var id = String((S.analyticsId || "")).trim();
    if (!/^G-[A-Z0-9]+$/i.test(id)) return;
    ANALYTICS_LOADED = true;
    var s1 = document.createElement("script");
    s1.async = true; s1.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s1);
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag("js", new Date()); gtag("config", id);
    window.gtag = gtag;
  }
  var GC_LOADED = false;
  function gcCode() { return String(S.goatcounter || "").trim().replace(/[^a-z0-9-]/gi, ""); }
  /* GoatCounter (goatcounter.com) tracks the visit; this is what makes the count in the footer go up.
     It only loads if SITE.goatcounter has a code in js/data.js. */
  function loadGoatCounter() {
    if (GC_LOADED) return;
    var code = gcCode();
    if (!code) return;
    GC_LOADED = true;
    var s = document.createElement("script");
    s.async = true; s.src = "https://gc.zgo.at/count.js";
    s.setAttribute("data-goatcounter", "https://" + code + ".goatcounter.com/count");
    document.head.appendChild(s);
  }
  /* The little public number shown in the footer. It reads the count GoatCounter already has;
     it can take up to a few hours after a visit for the number to update. We fetch the plain
     number ourselves (instead of GoatCounter's own picture-badge) so it reads clearly against
     the dark footer, in the site's own text style. */
  function counterHtml() {
    var code = gcCode();
    if (!code) return "";
    return '<p class="foot-count" id="foot-count">' + esc(t("f.visitors")) + ': <strong id="gc-count">…</strong></p>';
  }
  function fetchVisitorCount() {
    var code = gcCode(), el = document.getElementById("gc-count");
    if (!code || !el) return;
    fetch("https://" + code + ".goatcounter.com/counter/TOTAL.json")
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (d) { if (d && d.count) el.textContent = d.count; else throw 0; })
      .catch(function () { var p = document.getElementById("foot-count"); if (p) p.remove(); });
  }
  function buildFooter() {
    loadAnalytics();
    loadGoatCounter();
    var nameNow = String(L(S.name));
    var addr = (L(S.addressLines) || []).filter(function (a) { return String(L(a)).indexOf(nameNow) !== 0; }).map(function (a) { return esc(L(a)); }).join("<br>");
    var links = contactLines("li");   /* phone / email go under the address, each with its icon */
    var cred = S.credit && S.credit.name ? '<a class="foot-credit" href="' + esc(S.credit.url || "#") + '" target="_blank" rel="noopener">' + esc(t("f.by", { name: S.credit.name })) + "</a>" : "";
    put("site-footer",
      '<footer class="site"><div class="wrap"><div class="foot-grid">' +
      '<div><p class="foot-name">' + esc(L(S.name)) + "</p><p class=\"foot-addr\">" + addr + "</p>" + (links ? '<ul class="foot-contact">' + links + "</ul>" : "") + "</div>" +
      '<div class="foot-right"><span class="foot-follow"><span class="foot-follow-h">' + esc(t("v.follow")) + '</span><span class="foot-social">' + socialIconsHtml("ficon") + "</span></span>" +
      '<div class="foot-acts"><button type="button" class="btn install-btn install-foot" hidden>' + esc(t("app.btn")) + '</button><button type="button" class="btn install-btn notify-foot" hidden></button></div></div></div>' +
      '<div class="foot-bottom"><p class="legal">' + esc(t("f.legal", { year: new Date().getFullYear(), name: L(S.name), place: L(S.place) })) + "</p>" +
      '<div class="foot-meta"><div class="foot-sub">' + counterHtml() + cred + "</div></div></div></div></footer>");
    fetchVisitorCount();
    syncFollowWidth();
    refreshInstall();
    refreshNotify();
  }

  /* "Follow us" row gets exactly the width of the visitor/credit row below, so left and right edges line up. */
  function syncFollowWidth() {
    var sub = document.querySelector(".foot-sub"), fol = document.querySelector(".foot-follow");
    if (!sub || !fol) return;
    function sync() {
      fol.style.width = window.matchMedia("(max-width: 680px)").matches ? "" : sub.getBoundingClientRect().width + "px";
    }
    sync();
    if (window.ResizeObserver) new ResizeObserver(sync).observe(sub);
    window.addEventListener("resize", sync);
  }

  /* ---------- static texts ---------- */
  function applyStatic() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    var nm = L(S.name) + ", " + L(S.place);
    document.title = page === "home" ? nm : t("p." + page + ".h1") + " · " + nm;
  }

  /* ---------- home: hero ---------- */
  function renderHero() {
    var h1 = document.getElementById("hero-name"); if (!h1) return;
    h1.textContent = L(S.name);
    var pl = document.getElementById("hero-place"); if (pl) pl.textContent = L(S.place);
    var sub = document.getElementById("hero-sub");
    if (sub) { var inv = S.heroInvocation ? L(S.heroInvocation) : (lang === "hi" ? "॥ जय जिनेन्द्र ॥" : "|| Jai Jinendra ||"); sub.textContent = inv; sub.hidden = !inv; }
    var lead = document.getElementById("hero-lead"); if (lead) lead.textContent = L(S.heroLine || S.tagline);
    var cta = document.getElementById("hero-ctas");
    if (cta) {
      var btns = (S.heroButtons && S.heroButtons.length) ? S.heroButtons : [
        { href: "daan.html", label: { hi: t("nav.daan"), en: t("nav.daan") }, style: "gold" },
        { href: "daily.html", label: { hi: t("hero.cta_time"), en: t("hero.cta_time") }, style: "ghost" }];
      cta.innerHTML = btns.filter(function (b) { return b && b.href; }).map(function (b) {
        return '<a class="btn ' + (b.style === "ghost" ? "btn-ghost" : "btn-gold") + '" href="' + esc(b.href) + '">' + esc(L(b.label)) + ' <span class="arrow">&rarr;</span></a>';
      }).join("");
    }
    var sc = document.getElementById("hero-scroll-t"); if (sc) sc.textContent = t("hero.scroll");
    /* Bhagwan ki murti: the photo from SITE.murti. The golden placeholder stays until the picture really loads. */
    var fig = document.getElementById("hero-murti"), img = document.getElementById("hero-murti-img");
    if (fig && img && S.murti) {
      img.onload = function () { fig.classList.add("ok"); };
      img.onerror = function () { fig.classList.remove("ok"); fig.classList.add("fail"); img.removeAttribute("src"); };
      /* the built-in smaller copy (murti-520.webp) is used only for the default photo; a different photo in SITE.murti is shown as it is */
      if (img.getAttribute("src") !== S.murti) { img.removeAttribute("srcset"); img.src = S.murti; }
      if (img.complete && img.naturalWidth) fig.classList.add("ok");
    }
    /* Namokar mantra marquee: the line is written twice so the loop never shows a gap. */
    var tr = document.getElementById("mantra-track");
    if (tr) {
      var lines = (S.mantraLines && S.mantraLines.length ? S.mantraLines : ["णमो अरिहंताणं"]);
      var once = lines.map(function (x) { return "<span>" + esc(x) + '</span><i aria-hidden="true">❁</i>'; }).join("");
      tr.innerHTML = once + once + once + once;
    }
    startPetals();
    setupMantraAudio();
  }

  /* Namokar mantra audio on the Home page. ON by default; a small button lets a visitor switch it off (remembered on that device).
     Browsers do not allow sound before the visitor touches the page, so it starts at the first tap / click / key press. */
  var audioState = null;
  function setupMantraAudio() {
    var A = S.audio;
    if (audioState && (!A || !A.enabled)) { audioState.stop = true; audioState.au.pause(); audioState.btn.hidden = true; return; }   /* switched off in the Sheet after it had started */
    if (!A || !A.enabled || !A.file || audioState) return;
    var off = false; try { off = localStorage.getItem("nemi-audio") === "off"; } catch (e) {}
    var au = new Audio(); au.loop = true; au.preload = "none"; au.volume = A.volume > 0 && A.volume <= 1 ? A.volume : 0.6;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "audio-btn"; btn.hidden = true;
    audioState = { au: au, btn: btn };
    function label() {
      var playing = !au.paused;
      btn.setAttribute("aria-pressed", playing ? "true" : "false");
      btn.innerHTML = '<span aria-hidden="true">' + (playing ? "🔊" : "🔇") + "</span><b>" + esc(t(playing ? "audio.stop" : "audio.play")) + "</b>";
    }
    function start() { if (audioState.stop) return; var p = au.play(); if (p && p.then) p.then(label, function () { label(); armFirstTouch(); }); }
    var armed = false;
    function armFirstTouch() {
      if (armed || off) return; armed = true;
      var evs = ["pointerdown", "click", "keydown", "touchend"];
      function go() { evs.forEach(function (e) { document.removeEventListener(e, go, true); }); armed = false; if (!off && au.paused) start(); }
      evs.forEach(function (e) { document.addEventListener(e, go, true); });
    }
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      audioState.held = false;   /* the visitor chose play / stop: the AI chat must not resume it later */
      if (au.paused) { off = false; try { localStorage.removeItem("nemi-audio"); } catch (e) {} start(); }
      else { off = true; au.pause(); try { localStorage.setItem("nemi-audio", "off"); } catch (e) {} label(); }
    });
    au.addEventListener("pause", label); au.addEventListener("play", label);
    /* the button shows only if the audio file really exists */
    fetch(A.file, { method: "HEAD", cache: "no-store" }).then(function (r) {
      if (!r.ok || audioState.stop) throw 0;
      au.src = A.file; document.body.appendChild(btn); btn.hidden = false; label();
      if (!off) { start(); armFirstTouch(); }
    }).catch(function () {});
  }

  /* Floating petals and small lotus flowers in the Home hero (drawn on a canvas). They drift down slowly,
     sway and turn. Stops when the hero is off-screen or the tab is hidden, and is skipped for people who
     asked their device for less motion. */
  var petalState = null;
  function startPetals() {
    var cv = document.getElementById("hero-petals"); if (!cv || !cv.getContext) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (petalState || S.heroPetals === false) return;
    var ctx = cv.getContext("2d"), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), items = [], visible = true, raf = 0;
    var COLS = ["#E07A3C", "#F2B48A", "#E8D5A0", "#E8A0B4", "#FFD9A0", "#C9A961"];
    function size() {
      var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = W < 700 ? 14 : 28; items = [];
      for (var i = 0; i < n; i++) items.push(mk(true, i));
    }
    function mk(initial, i) {
      return { x: Math.random() * W, y: initial ? Math.random() * H : -20, s: 7 + Math.random() * 11, vy: .22 + Math.random() * .5,
        a: Math.random() * 6.28, va: (Math.random() - .5) * .02, ph: Math.random() * 6.28, sw: 14 + Math.random() * 30,
        c: COLS[Math.floor(Math.random() * COLS.length)], al: .45 + Math.random() * .4, flower: i % 7 === 0 };
    }
    function petal(s) {
      ctx.beginPath(); ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * .75, -s * .5, s * .6, s * .6, 0, s);
      ctx.bezierCurveTo(-s * .6, s * .6, -s * .75, -s * .5, 0, -s); ctx.fill();
    }
    function draw(p) {
      ctx.save(); ctx.translate(p.x + Math.sin(p.ph) * p.sw, p.y); ctx.rotate(p.a); ctx.globalAlpha = p.al; ctx.fillStyle = p.c;
      if (p.flower) { for (var k = 0; k < 6; k++) { ctx.save(); ctx.rotate(k * 1.047); ctx.translate(0, -p.s * .6); petal(p.s * .62); ctx.restore(); } ctx.fillStyle = "#FFF4D0"; ctx.beginPath(); ctx.arc(0, 0, p.s * .22, 0, 6.28); ctx.fill(); }
      else { ctx.scale(.62, 1); petal(p.s); }
      ctx.restore();
    }
    /* on phones the petals are drawn 30 times a second (moving twice as far each time), which looks the same but needs half the work */
    var odd = false;
    function tick() {
      raf = 0; if (!visible || document.hidden) return;
      var k = W < 700 ? 2 : 1;
      if (k === 2) { odd = !odd; if (odd) { raf = requestAnimationFrame(tick); return; } }
      ctx.clearRect(0, 0, W, H);
      items.forEach(function (p, i) {
        p.y += p.vy * k; p.ph += .012 * k; p.a += p.va * k;
        if (p.y > H + 24) items[i] = mk(false, i);
        draw(p);
      });
      raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(tick); }
    size(); kick();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(size, 200); });
    document.addEventListener("visibilitychange", kick);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; kick(); }).observe(cv);
    petalState = { ok: true };
  }

  function statusModel() {
    var T = S.timings, now = nowMinutes();
    var items = [["tm.open", T.open], ["tm.abhishek", T.abhishek], ["tm.aarti", T.aarti], ["tm.close", T.close]];
    var isOpen = now >= toMin(T.open) && now < toMin(T.close);
    var nextIdx = -1, i;
    for (i = 0; i < items.length; i++) { if (toMin(items[i][1]) > now) { nextIdx = i; break; } }
    var title, sub;
    if (isOpen) {
      title = t("status.open");
      sub = nextIdx === items.length - 1 ? t("status.closesAt", { time: fmtTime(T.close) }) : t("status.next", { what: t(items[nextIdx][0]), time: fmtTime(items[nextIdx][1]) });
    } else if (now < toMin(T.open)) {
      title = t("status.closed"); sub = t("status.opensAt", { time: fmtTime(T.open) });
    } else {
      title = t("status.closedToday"); sub = t("status.opensTomorrow", { time: fmtTime(T.open) });
    }
    return { items: items, nextIdx: nextIdx, isOpen: isOpen, title: title, sub: sub, now: now };
  }
  function renderPanel() {
    if (!showTimings()) { put("hero-panel", ""); return; }
    var m = statusModel();
    var rows = m.items.map(function (it, idx) {
      var cls = idx === m.nextIdx ? "next" : (toMin(it[1]) <= m.now ? "done" : "");
      return '<li class="' + cls + '">' + (cls === "next" ? '<span data-nx="' + esc(t("tm.nextlabel")) + '">' : "<span>") + esc(t(it[0])) + "</span><time>" + esc(fmtTime(it[1])) + "</time></li>";
    }).join("");
    put("hero-panel",
      '<div class="panel"><p class="status ' + (m.isOpen ? "is-open" : "") + '"><span class="dot" aria-hidden="true"></span><strong>' + esc(m.title) + "</strong></p>" +
      '<p class="status-sub">' + esc(m.sub) + '</p><ol class="timeline">' + rows + "</ol>" +
      '<p class="panel-note">' + esc(L(S.timingsNote) || t("tm.note")) + "</p></div>");
  }

  /* ---------- announcements ---------- */
  function sortedAnnouncements() {
    return vis(window.ANNOUNCEMENTS).slice().sort(function (a, b) {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      return (a.date || "") < (b.date || "") ? 1 : -1;
    });
  }
  function noticeCard(a) {
    return '<article class="notice' + (a.pinned ? " pinned" : "") + '"><h3>' + esc(L(a.title)) + '</h3>' + (a.date ? '<p class="when">' + esc(longDate(a.date)) + "</p>" : "") + "<p>" + esc(L(a.text)) + "</p></article>";
  }
  /* Home shows only the pinned ("highlighted") announcements, so day-to-day notices don't
     clutter the home page. Everything (pinned or not) is always on the full Announcements page.
     If nothing is pinned, the announcements section is left out of Home. */
  function renderAnnouncements() {
    var list = sortedAnnouncements().filter(function (a) { return a.pinned; });
    putHome("announcements", list.length ? '<div class="notices">' + list.map(noticeCard).join("") + "</div>" : "");
  }
  function renderAnnouncementsPage() {
    var host = document.getElementById("announcements-list"); if (!host) return;
    var all = sortedAnnouncements();
    host.innerHTML = all.length ? '<div class="notices">' + all.map(noticeCard).join("") + "</div>" : '<p class="empty">' + esc(t("empty.notices")) + "</p>";
  }

  /* ---------- yojana ---------- */
  /* Photos on yojanayen and timeline entries: write  photo: "images/x.jpg"  or  photos: ["images/a.jpg", "images/b.jpg"]
     (or objects  { src: "...", caption: { hi: "", en: "" } } ). Clicking a picture opens it big (with next/previous). */
  var picGroups = [];
  function photoList(x) {
    var out = [];
    function add(p) { if (!p) return; if (typeof p === "string") { if (p.trim()) out.push({ src: p.trim(), caption: "" }); } else if (p.src) out.push({ src: p.src, caption: p.caption || "" }); }
    add(x.photo); (x.photos || []).forEach(add);
    return out;
  }
  function picsHtml(list, cls, alt) {
    if (!list.length) return "";
    var g = picGroups.push(list) - 1;
    return '<div class="pics ' + (cls || "") + ' n' + Math.min(list.length, 4) + '">' + list.map(function (p, i) {
      return '<button class="pic-btn" type="button" data-g="' + g + '" data-i="' + i + '" aria-label="' + esc(t("g.open", { n: i + 1 })) + '"><img loading="lazy" alt="' + esc(L(p.caption) || alt || "") + '" src="' + esc(p.src) + '" onerror="var b=this.parentNode;b.remove()"></button>';
    }).join("") + "</div>";
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".pic-btn"); if (!b) return;
    var list = picGroups[parseInt(b.getAttribute("data-g"), 10)]; if (!list) return;
    openLightbox(list, parseInt(b.getAttribute("data-i"), 10));
  });

  function yojanaCard(y, compact) {
    var st = y.status || "active";
    var chip = '<span class="chip chip-' + esc(st) + '">' + esc(t("st." + st)) + "</span>";
    if (compact) {
      var cp = photoList(y)[0];
      return '<article class="yojana compact">' + (cp ? '<a class="ycover" href="yojana.html#' + esc(y.id) + '" tabindex="-1" aria-hidden="true"><img loading="lazy" alt="" src="' + esc(cp.src) + '" onerror="this.parentNode.remove()"></a>' : "") + '<div class="yhead"><h3><a href="yojana.html#' + esc(y.id) + '">' + esc(L(y.title)) + "</a></h3>" + chip + "</div><p>" + esc(L(y.short)) + "</p></article>";
    }
    var det = (y.details || []).filter(function (d) { return L(d); }).map(function (d) { return "<li>" + esc(L(d)) + "</li>"; }).join("");
    var money = "";
    if (y.target) money += "<div><dt>" + esc(t("y.target")) + "</dt><dd>" + esc(y.target) + "</dd></div>";
    if (y.raised) money += "<div><dt>" + esc(t("y.raised")) + "</dt><dd>" + esc(y.raised) + "</dd></div>";
    /* No per-card "give daan / contact" buttons any more: those are common, at the top of the page.
       A card only gets a form button when it has formUrl (a Google Form link) in data.js. */
    var btn = /^https?:\/\//i.test(String(y.formUrl || "").trim())
      ? '<a class="btn btn-primary" href="' + esc(String(y.formUrl).trim()) + '" target="_blank" rel="noopener">' + esc(L(y.formText) || yojanaText("formText", "y.form")) + "</a>" : "";
    var link2 = "";   // the old per-card "link" button is gone: contact and daan buttons are common, at the top of the page
    return '<article class="yojana" id="' + esc(y.id) + '"><div class="yhead"><h3>' + esc(L(y.title)) + "</h3>" + chip + "</div>" + picsHtml(photoList(y), "ypics", L(y.title)) + "<p>" + esc(L(y.summary || y.short)) + "</p>" +
      (det ? "<ul>" + det + "</ul>" : "") + (money ? '<dl class="rows">' + money + "</dl>" : "") + (btn || link2 ? '<div class="btn-row">' + btn + link2 + "</div>" : "") + "</article>";
  }
  /* Common wording on the Yojana page: window.YOJANA_PAGE in data.js can override it; otherwise i18n.js has the default. */
  function yojanaText(key, i18nKey) { return L((window.YOJANA_PAGE || {})[key]) || t(i18nKey); }
  function renderYojanaPage() {
    var host = document.getElementById("yojana-list"); if (!host) return;
    var all = vis(window.YOJANA);
    var now = all.filter(function (y) { return y.status !== "soon"; });
    var later = all.filter(function (y) { return y.status === "soon"; });
    host.innerHTML = '<p class="measure">' + esc(t("y.intro")) + "</p>" +
      '<div class="btn-row y-common"><a class="btn btn-line" href="team.html">' + esc(yojanaText("contactText", "y.common_contact")) + '</a>' +
      '<a class="btn btn-primary" href="daan.html">' + esc(yojanaText("daanText", "y.common_daan")) + "</a></div>" +
      (now.length ? '<section><h2>' + esc(t("y.now")) + '</h2><div class="ylist">' + now.map(function (y) { return yojanaCard(y); }).join("") + "</div></section>" : "") +
      (later.length ? '<section><h2>' + esc(t("y.later")) + '</h2><div class="ylist">' + later.map(function (y) { return yojanaCard(y); }).join("") + "</div></section>" : "");
  }
  function renderHomeYojana() {
    var all = vis(window.YOJANA).filter(function (y) { return y.pinned; });
    putHome("home-yojana", all.length ? '<p class="home-hint"><span aria-hidden="true">ℹ</span> ' + esc(t("home.yojana_hint")) + '</p><div class="cards three">' + all.map(function (y) { return yojanaCard(y, true); }).join("") + "</div>" : "");
  }

  /* ---------- activities (menu: Nemidham Cricket Club, Trekking, ...) ----------
     Each activity has its own page (kids-club.html, trekking.html, ...). The page reads its block in
     window.ACTIVITIES (data.js): poster picture, quick facts, text, sections, contact people, form link. */
  var ACT_COLORS = { orange: 1, blue: 1, purple: 1, green: 1, pink: 1, gold: 1, teal: 1 };
  function actList(items) {
    var li = vis(items).filter(function (x) { return L(x); }).map(function (x) {
      var ic = x.icon ? '<span class="li-ic" aria-hidden="true">' + esc(x.icon) + "</span>" : "";
      var tm = L(x.time) ? '<span class="li-tm">' + esc(L(x.time)) + "</span>" : "";
      return '<li class="' + (x.icon ? "has-ic" : "") + (tm ? " has-tm" : "") + '">' + ic + tm + "<span>" + esc(L(x)) + "</span></li>";
    }).join("");
    return li ? "<ul>" + li + "</ul>" : "";
  }
  function actParas(items) {
    return vis(items).filter(function (x) { return L(x); }).map(function (x) { return "<p>" + esc(L(x)) + "</p>"; }).join("");
  }
  function renderActivityPage() {
    var host = document.getElementById("activity"); if (!host) return;
    var id = activityId();
    var a = vis(window.ACTIVITIES).filter(function (x) { return x.id === id; })[0];
    if (!a) { host.innerHTML = '<p class="empty">' + esc(t("act.none")) + "</p>"; return; }
    setHead(L(a.title), L(a.short));
    var soon = a.comingSoon !== false;
    var paras = actParas(a.paragraphs), list = actList(a.list);
    var decor = String(a.decor || "").split(/\s+/).filter(Boolean).map(function (e, k) {
      return '<span style="animation-delay:' + (k * 0.25) + 's">' + esc(e) + "</span>";
    }).join("");
    var facts = vis(a.info).filter(function (i) { return L(i.value); }).map(function (i) {
      return '<div class="act-fact"><span class="ic" aria-hidden="true">' + esc(i.icon || "✨") + "</span><div><dt>" + esc(L(i.label)) + "</dt><dd>" + esc(L(i.value)) + "</dd></div></div>";
    }).join("");
    function secHtml(sc) {
      var body = actParas(sc.paragraphs) + actList(sc.list);
      if (!body && !L(sc.title)) return "";
      var c = ACT_COLORS[sc.color] ? sc.color : "gold";
      return '<section class="card act-sec c-' + c + (sc.wide ? " wide" : "") + '">' +
        (L(sc.title) ? "<h2>" + (sc.icon ? '<span class="ic" aria-hidden="true">' + esc(sc.icon) + "</span>" : "") + "<span>" + esc(L(sc.title)) + "</span></h2>" : "") +
        (L(sc.sub) ? '<p class="sub-line">' + esc(L(sc.sub)) + "</p>" : "") + body + "</section>";
    }
    var allSecs = vis(a.sections);
    var secs = allSecs.map(secHtml).join("");
    var people = vis(a.contacts).filter(function (c) { return L(c.name) || c.phone; }).map(function (c) {
      return "<li><span class=\"act-pn\">" + esc(L(c.name)) + (L(c.role) ? "<small>" + esc(L(c.role)) + "</small>" : "") + "</span>" +
        (c.phone ? '<a class="call-btn" href="' + telHref(c.phone) + '"><span aria-hidden="true">📞</span> ' + esc(c.phone) + "</a>" : "") + "</li>";
    }).join("");
    /* Photos / videos of this activity: the Gallery album (photos and / or videos) whose id is the activity's id
       (or the id written in  album: "..."  in data.js). A button appears only for an album that is there and not hidden. */
    var albId = a.album || a.id, galBtns = ["photos", "videos"].filter(function (k) {
      return galleryList(k).some(function (x) { return x.id === albId; });
    }).map(function (k, i) {
      return '<a class="btn btn-primary" href="gallery.html?type=' + k + "&album=" + encodeURIComponent(albId) + '"><span aria-hidden="true">' + (k === "photos" ? "📸" : "🎬") + "</span>" + esc(t("act.gal_" + k)) + "</a>";
    }).join("");
    /* a small row of buttons near the top (under the slogan line), so it takes little room */
    var gallery = galBtns ? '<div class="act-gal" role="group" aria-label="' + esc(t("act.gal_h")) + '">' + galBtns + "</div>" : "";
    var formOk = /^https?:\/\//i.test(a.formUrl || "");
    var contact = '<section class="card act-sec act-contact c-green"><h2><span class="ic" aria-hidden="true">🎉</span><span>' + esc(L(a.contactTitle) || t("act.contact_h")) + "</span></h2>" +
      (L(a.contactNote) ? "<p>" + esc(L(a.contactNote)) + "</p>" : "") +
      (people ? '<ul class="act-people">' + people + "</ul>" : "") +
      '<div class="btn-row">' +
      (formOk ? '<a class="btn btn-primary" target="_blank" rel="noopener" href="' + esc(a.formUrl) + '">' + esc(L(a.formText) || yojanaText("formText", "y.form")) + "</a>" : "") +
      (people ? "" : '<a class="btn btn-line" href="team.html">' + esc(L(a.contactText) || t("y.common_contact")) + "</a>") +
      "</div></section>";
    var poster = a.poster ? '<figure class="act-poster"><a href="' + esc(a.poster) + '" target="_blank" rel="noopener"><img src="' + esc(a.poster) + '" alt="' + esc(L(a.title)) + '"></a>' +
      "<figcaption>" + esc(t("act.poster_hint")) + "</figcaption></figure>" : "";
    var empty = !paras && !list && !facts && !secs;
    var head = (soon ? '<span class="chip chip-soon">' + esc(t("act.soon")) + "</span>" : "") +
      (decor ? '<div class="act-decor" aria-hidden="true">' + decor + "</div>" : "") +
      (L(a.banner) ? '<p class="act-ribbon">' + esc(L(a.banner)) + "</p>" : "") + gallery +
      (soon && empty ? '<p class="act-soon-text">' + esc(t("act.soon_text")) + "</p>" : "") +
      (facts ? '<dl class="act-facts">' + facts + "</dl>" : "") +
      (paras || list ? '<div class="card act-sec c-gold act-intro">' + paras + list + "</div>" : "");
    host.innerHTML = '<div class="act-page-wrap">' +
      (poster ? '<div class="act-top has-poster">' + poster + '<div class="act-head">' + head + "</div></div>" : '<div class="act-head">' + head + "</div>") +
      (secs ? '<div class="act-secs">' + secs + "</div>" : "") + contact + "</div>";
  }

  /* ---------- karyakram + calendar ---------- */
  /* Bhaktamar month card: month name badge, then each date with its punyarjak families */
  /* punyarjak families: one family -> one line; more than one -> a numbered list so they never look like one family */
  function famHtml(names) {
    var list = (names && L(names) || []).filter(Boolean);
    if (list.length < 2) return "<p>" + esc(t("bh.fam")) + ": " + esc(list[0] || "") + "</p>";
    return '<div class="bh-fl">' + esc(t("bh.fams")) + ':</div><ol class="bh-flist">' + list.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ol>";
  }
  function bhCard(e, past) {
    var today = todayISO();
    if (e.groups.length === 1) {   /* only one date in the month: a normal-looking karyakram card */
      var g = e.groups[0], meta = [fullDate(g.date), L(e.time), L(e.place)].filter(Boolean).map(esc).join(", ");
      return '<article class="event' + (past ? " past" : "") + '">' + dateBadge(g.date) + "<div>" + '<span class="tag">' + esc(L(e.type)) + "</span><h3>" + esc(L(e.title)) + '</h3><p class="meta">' + meta + "</p>" +
        famHtml(g.names) + "</div></article>";
    }
    /* more than one date: month-name badge, then every date with its families */
    var ymd = new Date(e.ym + "-01T00:00:00");
    var days = e.groups.map(function (g) {
      return '<div class="bh-dline' + (g.date < today ? " done" : "") + '"><b>' + esc(fullDate(g.date)) + "</b>" + (L(e.time) ? ", " + esc(L(e.time)) : "") + famHtml(g.names) + "</div>";
    }).join("");
    return '<article class="event event-bh' + (past ? " past" : "") + '"><div class="date mo" aria-hidden="true"><b>' + esc(ymd.toLocaleDateString(loc(), { month: "short" })) + "</b></div><div>" +
      '<span class="tag">' + esc(L(e.type)) + "</span><h3>" + esc(L(e.title)) + '</h3><p class="meta">' + esc(L(e.place)) + "</p>" + days + "</div></article>";
  }
  function eventCard(e, past) {
    if (e.bh) return bhCard(e, past);
    var when = e.endDate && e.endDate !== e.date ? rangeText(e.date, e.endDate) : fullDate(e.date);
    var meta = [when, L(e.time), L(e.place)].filter(Boolean).map(esc).join(", ");
    return '<article class="event' + (past ? " past" : "") + '">' + dateBadge(e.date) + "<div>" +
      (L(e.type) ? '<span class="tag">' + esc(L(e.type)) + "</span>" : "") +
      "<h3>" + esc(L(e.title)) + '</h3><p class="meta">' + meta + "</p>" + (e.fams ? famHtml(e.fams) : L(e.text) ? "<p>" + esc(L(e.text)) + "</p>" : "") + "</div></article>";
  }
  function splitByDate(list, endKey) {
    var today = todayISO();
    var up = list.filter(function (e) { return (e[endKey] || e.date) >= today; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var past = list.filter(function (e) { return (e[endKey] || e.date) < today; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return { up: up, past: past };
  }
  function tabsHtml() {
    return '<div class="tabs" role="group" aria-label="' + esc(t("tabs.aria")) + '"><button class="tab" type="button" data-tab="upcoming" aria-pressed="true">' + esc(t("tab.upcoming")) +
      '</button><button class="tab" type="button" data-tab="past" aria-pressed="false">' + esc(t("tab.past")) + "</button></div>";
  }
  function wireTabs(host, show) {
    $$(".tab", host).forEach(function (b) {
      b.addEventListener("click", function () {
        var which = b.getAttribute("data-tab");
        $$(".tab", host).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        show(which);
      });
    });
    show("upcoming");
  }
  function renderHomeEvents() {
    var evs = vis(window.EVENTS).filter(function (e) { return e.pinned; });
    var up = splitByDate(evs, "endDate").up.slice(0, 3);
    putHome("home-events", up.length ? '<div class="events">' + up.map(function (e) { return eventCard(e, false); }).join("") + "</div>" : "");
  }
  /* Karyakram older than this many days quietly drop off the "past" list too, so it doesn't
     keep growing forever. Change the number if you'd rather keep them longer. */
  function recentEnough(e, key) {
    var yy = +todayISO().slice(0, 4), yearDays = (yy % 4 === 0 && yy % 100 !== 0) || yy % 400 === 0 ? 366 : 365;
    var days = (S.karyakramPastDays == null || S.karyakramPastDays === "year") ? yearDays : Number(S.karyakramPastDays);
    if (!(days >= 0)) return true;
    var cutoff = new Date(); cutoff.setDate(cutoff.getDate() - days);
    return new Date((e[key] || e.date) + "T00:00:00") >= cutoff;
  }
  function renderKaryakram() {
    var host = document.getElementById("events"); if (!host) return;
    host.innerHTML = '<p><a class="more" href="calendar.html">' + esc(t("nav.calendar")) + '</a></p>' + tabsHtml() + '<div id="events-list" aria-live="polite"></div>';
    var list = $("#events-list", host), auto = [], which0 = "upcoming";
    function paint(which) {
      which0 = which;
      var sp = splitByDate(vis(window.EVENTS).concat(auto).filter(function (e) { return recentEnough(e, "endDate"); }), "endDate");
      var items = which === "past" ? sp.past : sp.up;
      list.innerHTML = items.length ? '<div class="events">' + items.map(function (e) { return eventCard(e, which === "past"); }).join("") + "</div>"
        : '<p class="empty">' + esc(t(which === "past" ? "empty.past" : "empty.events")) + "</p>";
    }
    wireTabs(host, paint);
    /* Bhaktamar path months from the Daan Sheet also appear here as karyakram (see README) */
    bhaktamarEvents().then(function (evs) { if (evs.length) { auto = evs; paint(which0); } });
  }
  /* ---------- Jain calendar: calculated panchang (js/jain-calendar.js = last / this / next year, made every month by GitHub;
     other years 2026-2099 are read when needed from data/jain-calendar/YYYY.json) + the Sheet tab ---------- */
  var jpYears = {}, jpWant = {};
  function jpConv(e) { return { id: e[2], date: e[0], type: e[1], title: { hi: e[3], en: e[4] }, note: { hi: e[5], en: e[6] }, calc: true }; }
  function jpEvents() { var J = window.JAIN_PANCHANG; return J && J.events ? J.events.map(jpConv) : []; }
  function jpSrc(iso) {   /* the data (main file or a loaded year file) that holds this date */
    var J = window.JAIN_PANCHANG;
    if (J && J.days && iso >= J.from && iso <= J.to) return J;
    var Y = jpYears[iso.slice(0, 4)]; return Y && Y.days ? Y : null;
  }
  function jpLoadYear(y, done) {   /* calendar page: a year outside the main file */
    y = String(y); if (jpYears[y] || jpWant[y] || +y < 2026 || +y > 2099) return;
    var J = window.JAIN_PANCHANG; if (J && J.from <= y + "-06-30" && J.to >= y + "-06-30") return;
    jpWant[y] = 1;
    fetch("data/jain-calendar/" + y + ".json").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d && d.days) { jpYears[y] = d; if (done) done(); } }).catch(function () {});
  }
  function jpNames() { return window.JAIN_PANCHANG || window.JAIN_TODAY || null; }
  function jpTithiName(n, l) {   /* n = 1..30 */
    if (n === 15) return l === "en" ? "Purnima" : "पूर्णिमा";
    if (n === 30) return l === "en" ? "Amavasya" : "अमावस्या";
    return jpNames().tithi[l === "en" ? "en" : "hi"][(n - 1) % 15];
  }
  function jpMonthName(code, l) { var mi = code % 12, pre = Math.floor(code / 12); return (pre ? (l === "en" ? (pre === 1 ? "Pratham " : "Dwitiya ") : (pre === 1 ? "प्रथम " : "द्वितीय ")) : "") + jpNames().months[l][mi]; }
  function jpDay(iso) {
    var J = jpSrc(iso); if (!J) return null;
    var r = J.days[Math.round((parseDate(iso) - parseDate(J.from)) / 864e5)]; if (!r) return null;
    var N = jpNames(), l = lang === "en" ? "en" : "hi", k = r[1] === 1, n = r[2] + (k ? 15 : 0);
    var month = jpMonthName(r[0], l), paksha = l === "en" ? (k ? "Krishna" : "Shukla") : (k ? "कृष्ण" : "शुक्ल");
    var name = jpTithiName(n, l), endTxt = "";
    if (r[3]) { var nx = r[3].charAt(0) === "+", tm = fmtTime(r[3].replace("+", "")); endTxt = l === "en" ? "till " + tm + (nx ? " (next day)" : "") : (nx ? "अगले दिन " : "") + tm + " तक"; }
    return { iso: iso, n: n, k: k, tn: r[2], month: month, paksha: paksha, name: name, full: month + " " + paksha + " " + name,
      end: endTxt, nak: N.nak ? N.nak[l][r[4]] : "", sr: r[5], ss: r[6], vr: r[7] === 1, ks: (r[8] || []).map(function (x) { return jpTithiName(x, l); }) };
  }
  /* the "today" line (every page): tithi + the day's kalyanak / parv, from the small js/jain-today.js (or the full file) */
  function jtToday() {
    var iso = todayISO(), l = lang === "en" ? "en" : "hi", T = window.JAIN_TODAY, txt = "", ev = [];
    if (T && T.rows) {
      var r = T.rows[Math.round((parseDate(iso) - parseDate(T.d0)) / 864e5)];
      if (r) { var k = r[1] === 1, n = r[2] + (k ? 15 : 0); txt = jpMonthName(r[0], l) + " " + (l === "en" ? (k ? "Krishna" : "Shukla") : (k ? "कृष्ण" : "शुक्ल")) + " " + jpTithiName(n, l);
        ((T.ev || {})[iso] || []).forEach(function (e) { ev.push(l === "en" ? e[2] : e[1]); }); }
    }
    if (!txt) { var d = jpDay(iso); if (d) txt = d.full; }
    return txt ? { tithi: txt, ev: ev } : null;
  }
  function injectToday() {
    var td = jtToday(); if (!td) return;
    var href = "calendar.html?date=" + todayISO(), full = t("cal.today_is") + " " + td.tithi + (td.ev.length ? " · " + td.ev.join(" · ") : "");
    var html = '<a href="' + href + '" title="' + esc(full) + '"><span class="jt-k">' + esc(t("cal.today_is")) + "</span> " + esc(td.tithi) + (td.ev.length ? '<span class="jt-ev"> · ' + esc(td.ev.slice(0, 2).join(" · ")) + "</span>" : "") + "</a>";
    /* under the language / appearance buttons of the menu bar (hidden once the bar turns solid on scrolling, or the menu is open) */
    var hdr = document.querySelector("header.site");
    if (hdr && !hdr.querySelector(".jt-bar")) { var bar = document.createElement("div"); bar.className = "jt-bar"; bar.innerHTML = '<p class="jt-chip">' + html + "</p>"; hdr.appendChild(bar); }
    var lg = document.querySelector("footer.site .legal");
    var fb = lg && lg.closest(".foot-bottom");
    if (fb && !document.querySelector("footer.site .jt-foot")) { var f = document.createElement("p"); f.className = "jt-foot"; f.innerHTML = html; fb.parentNode.insertBefore(f, fb); }
  }
  function jpSamvat(iso) {   /* Vir Nirvan Samvat changes on Kartik Shukla 1, Vikram Samvat on Chaitra Shukla 1 */
    var y = +iso.slice(0, 4), J = jpSrc(iso) || window.JAIN_PANCHANG, ev = (J && J.events) || [];
    function startOn(id, yy) { for (var i = 0; i < ev.length; i++) if (ev[i][2] === id + "-" + yy) return ev[i][0]; return id === "vikram-samvat" ? yy + "-03-25" : yy + "-11-05"; }
    return { vns: y + (iso >= startOn("vir-nirvan-samvat", y) ? 527 : 526), vs: y + (iso >= startOn("vikram-samvat", y) ? 57 : 56) };
  }
  function jpPanchak() { var out = [], J = window.JAIN_PANCHANG; if (J && J.panchak) out = out.concat(J.panchak); Object.keys(jpYears).forEach(function (y) { out = out.concat(jpYears[y].panchak || []); }); return out; }
  function jpPanchakOn(iso) { var P = jpPanchak(); for (var i = 0; i < P.length; i++) if (P[i][0].slice(0, 10) <= iso && P[i][1].slice(0, 10) >= iso) return P[i]; return null; }
  function jpWhen(dtStr) { var d = parseDate(dtStr.slice(0, 10)); return d.toLocaleDateString(loc(), { day: "numeric", month: "short" }) + ", " + fmtTime(dtStr.slice(11, 16)); }
  /* all items for the calendar: window.CALENDAR (main file + Sheet) + items of a loaded extra year (with the Sheet's changes) */
  function calAll() {
    var all = vis(window.CALENDAR), J = window.JAIN_PANCHANG, extra = [];
    Object.keys(jpYears).forEach(function (y) { if (!J || !(J.from <= y + "-06-30" && J.to >= y + "-06-30")) extra = extra.concat(jpYears[y].events.map(jpConv)); });
    if (!extra.length) return all;
    var sheet = csRows.calendar ? CS_MAP.calendar(csRows.calendar) : [];
    var merged = csCalMerge(extra, sheet).filter(function (c) { return c.calc && !c.hidden; });
    return all.concat(merged);
  }
  function calShort(c, abbr) {   /* words inside a calendar box: kalyanak keeps its type ("... जन्म कल्याणक", or "... जन्म क." when short) */
    var x = L(c.title).replace(/^(भगवान|Bhagwan)\s+/, function (w) { return abbr ? "" : /^भ/.test(w) ? "भ. " : "Bh. "; }).replace(/\s*\((कार्तिक|फाल्गुन|आषाढ़|माघ|चैत्र|भाद्रपद|Kartik|Phalgun|Ashadh|Magh|Chaitra|Bhadrapad)\)/, "").replace(/\s+\((मोक्ष कल्याणक|Moksh Kalyanak)\)$/, "").replace(/\s+(स्वामी|Swami)\b/, "").replace(/\s*\((आदिनाथ|Adinath)\)/, "");
    if (abbr) x = x.replace(/\s*कल्याणक$/, " क.").replace(/\s*Kalyanak$/, " K.").replace(/\s*(प्रारंभ)$/, "").replace(/\s*begins$/, "");
    return x;
  }
  var calDay = "", calMonth = "", calDrawn = false;
  function calItemHtml(c, withDate) {
    var type = c.type || "other";
    return '<li class="jc-item jc-' + esc(type) + '">' + (withDate ? '<div class="jc-d">' + dateBadge(c.date) + "</div>" : "") +
      '<div class="jc-b"><span class="tag tag-' + esc(type) + '">' + esc(t("cal." + type)) + '</span><b>' + esc(L(c.title)) + "</b>" +
      (withDate ? '<span class="jc-sub">' + esc(fullDate(c.date)) + "</span>" : "") + (L(c.note) ? '<span class="jc-sub">' + esc(L(c.note)) + "</span>" : "") + "</div></li>";
  }
  function renderCalendar() {
    var host = document.getElementById("calendar"); if (!host) return;
    var today = todayISO();
    if (!calDay) { var q = ""; try { q = new URLSearchParams(location.search).get("date") || ""; } catch (e) {} calDay = /^\d{4}-\d{2}-\d{2}$/.test(q) && !isNaN(parseDate(q)) ? q : today; }
    if (!calMonth) calMonth = calDay.slice(0, 7);
    var y = +calMonth.slice(0, 4), m = +calMonth.slice(5, 7) - 1;
    jpLoadYear(y, renderCalendar); if (calDay.slice(0, 4) !== String(y)) jpLoadYear(calDay.slice(0, 4), renderCalendar);
    var all = calAll();
    var first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
    var byDate = {}; all.forEach(function (c) { (byDate[c.date] = byDate[c.date] || []).push(c); });
    var wd = []; for (var w = 0; w < 7; w++) wd.push(new Date(2023, 0, 1 + w).toLocaleDateString(loc(), { weekday: "short" }));
    var cells = "", jm = [], ORDER = { kalyanak: 0, parv: 1, vrat: 2, other: 3, tithi: 4 };
    for (var b = 0; b < first; b++) cells += '<span class="jc-c jc-empty" aria-hidden="true"></span>';
    for (var d = 1; d <= dim; d++) {
      var iso = isoOf(y, m, d), pd = jpDay(iso), list = (byDate[iso] || []).slice().sort(function (a, c2) { return (a.type in ORDER ? ORDER[a.type] : 3) - (c2.type in ORDER ? ORDER[c2.type] : 3); }), kinds = {};
      list.forEach(function (c) { kinds[c.type || "other"] = 1; });
      if (pd && jm.indexOf(pd.month) < 0) jm.push(pd.month);
      var parvT = pd && (((pd.n === 8 || pd.n === 14 || pd.n === 23 || pd.n === 29) && !pd.vr) || kinds.tithi);   /* a tithi that is at sunrise on two days is coloured on the first day only (the second day has it for a short time) */
      var short = "", long = "";
      if (pd) {
        if (pd.n === 15 || pd.n === 30) { short = lang === "en" ? (pd.n === 15 ? "Purnima" : "Amavas") : (pd.n === 15 ? "पूनम" : "अमावस"); long = pd.name; }
        else { short = (lang === "en" ? (pd.k ? "K " : "S ") : (pd.k ? "कृ " : "शु ")) + pd.tn; long = (lang === "en" ? (pd.k ? "K " : "S ") : (pd.k ? "कृ. " : "शु. ")) + pd.name; }
      }
      var chips = list.filter(function (c) { return c.type !== "tithi"; }), shown = chips.length > 3 ? chips.slice(0, 2) : chips;
      var chipHtml = shown.map(function (c) { return '<span class="jc-chipx jx-' + esc(c.type || "other") + '" title="' + esc(L(c.title)) + '"><span class="cx-l">' + esc(calShort(c)) + '</span><span class="cx-s">' + esc(calShort(c, true)) + "</span></span>"; }).join("") + (chips.length > 3 ? '<span class="jc-more">+' + (chips.length - 2) + "</span>" : "");
      var dots = ["kalyanak", "parv", "vrat", "other"].filter(function (k) { return kinds[k]; }).map(function (k) { return '<i class="jd jd-' + k + '"></i>'; }).join("");
      var lab = fullDate(iso) + (pd ? ", " + pd.full : "") + (list.length ? ", " + list.map(function (c) { return L(c.title); }).join(", ") : "");
      cells += '<button type="button" class="jc-c' + (iso === today ? " is-today" : "") + (iso === calDay ? " is-sel" : "") + (parvT ? " is-pt" : "") + (pd && pd.n === 15 ? " is-pur" : "") + (pd && pd.n === 30 ? " is-ama" : "") +
        '" data-d="' + iso + '" aria-label="' + esc(lab) + '" aria-pressed="' + (iso === calDay ? "true" : "false") + '"><span class="jc-top"><span class="jc-n">' + d + "</span>" +
        (pd ? '<span class="jc-t" title="' + esc(pd.full) + '"><span class="jt-s">' + esc(short) + '</span><span class="jt-l">' + esc(long) + "</span></span>" : "") + "</span>" +
        (chipHtml ? '<span class="jc-chips2">' + chipHtml + "</span>" : "") + (dots ? '<span class="jc-dots" aria-hidden="true">' + dots + "</span>" : "") + "</button>";
    }
    var title = new Date(y, m, 1).toLocaleDateString(loc(), { month: "long", year: "numeric" });
    var sv = jpSamvat(isoOf(y, m, 15));
    var sub = (jm.length ? jm.join(" – ") + " · " : "") + (lang === "en" ? "Vir Nirvan Samvat " + sv.vns + " · Vikram Samvat " + sv.vs : "वीर निर्वाण संवत " + sv.vns + " · विक्रम संवत " + sv.vs);
    var pd0 = jpDay(calDay), sel = (byDate[calDay] || []).slice().sort(function (a, c2) { return (a.type in ORDER ? ORDER[a.type] : 3) - (c2.type in ORDER ? ORDER[c2.type] : 3); }), pk = jpPanchakOn(calDay);
    var dayCard = '<div class="card jc-card jc-day"><p class="jc-kick">' + esc(calDay === today ? t("daily.today") : t("cal.sel")) + "</p><h2>" + esc(fullDate(calDay)) + "</h2>" +
      (pd0 ? '<p class="jc-tithi">' + esc(pd0.full) + "</p>" + (pd0.end ? '<p class="jc-sub">' + esc(t("cal.tithi_end", { t: pd0.name, when: pd0.end })) + "</p>" : "") +
        (pd0.ks.length ? '<p class="jc-flag">' + esc(t("cal.kshaya", { t: pd0.ks.join(", ") })) + "</p>" : "") + (pd0.vr ? '<p class="jc-flag">' + esc(t("cal.vriddhi")) + "</p>" : "") +
        '<dl class="jc-facts"><div><dt>' + esc(t("cal.nak")) + "</dt><dd>" + esc(pd0.nak) + "</dd></div><div><dt>" + esc(t("cal.sunrise")) + "</dt><dd>" + esc(fmtTime(pd0.sr)) + "</dd></div><div><dt>" + esc(t("cal.sunset")) + "</dt><dd>" + esc(fmtTime(pd0.ss)) + "</dd></div></dl>"
        : '<p class="jc-sub">' + esc(t("cal.no_tithi")) + "</p>") +
      (pk ? '<p class="jc-flag jc-pk">' + esc(t("cal.panchak_on", { a: jpWhen(pk[0]), b: jpWhen(pk[1]) })) + "</p>" : "") +
      (sel.length ? '<ul class="jc-list">' + sel.map(function (c) { return calItemHtml(c, false); }).join("") + "</ul>" : '<p class="jc-sub">' + esc(t("cal.none_day")) + "</p>") + "</div>";
    var from = calMonth + "-01" > today ? calMonth + "-01" : today;
    var up = all.filter(function (c) { return c.date >= from && c.type !== "tithi"; }).sort(function (a, b2) { return a.date < b2.date ? -1 : a.date > b2.date ? 1 : 0; }).slice(0, 6);
    var upCard = '<div class="card jc-card"><h3>' + esc(t("cal.coming")) + "</h3>" + (up.length ? '<ul class="jc-list jc-up">' + up.map(function (c) { return calItemHtml(c, true); }).join("") + "</ul>" : '<p class="empty">' + esc(t("empty.cal.up")) + "</p>") + "</div>";
    var pts = all.filter(function (c) { return c.type === "tithi" && c.date.slice(0, 7) === calMonth; });
    var ptCard = '<div class="card jc-card"><h3>' + esc(t("cal.parvtithi")) + "</h3>" + (pts.length ? '<div class="jc-chips">' + pts.map(function (c) {
      return '<button type="button" class="jc-chip" data-d="' + c.date + '"><b>' + +c.date.slice(8) + "</b> " + esc(L(c.title)) + "</button>"; }).join("") + "</div>" : '<p class="jc-sub">' + esc(t("cal.no_tithi")) + "</p>");
    var pks = jpPanchak().filter(function (p) { return p[0].slice(0, 7) === calMonth || p[1].slice(0, 7) === calMonth; });
    ptCard += pks.length ? '<h3 class="jc-h3b">' + esc(t("cal.panchak")) + '</h3><ul class="jc-pk-list">' + pks.map(function (p) { return "<li>" + esc(jpWhen(p[0])) + " – " + esc(jpWhen(p[1])) + "</li>"; }).join("") + '</ul><p class="jc-sub">' + esc(t("cal.panchak_what")) + "</p>" : "";
    ptCard += "</div>";
    var J = window.JAIN_PANCHANG, place = J && J.place ? L(J.place) : "", tplace = J && J.tithiPlace ? L(J.tithiPlace) : place;
    var legend = '<ul class="jc-legend"><li><span class="jl jx-kalyanak"></span>' + esc(t("cal.kalyanak")) + '</li><li><span class="jl jx-parv"></span>' + esc(t("cal.parv")) + '</li><li><span class="jl jx-vrat"></span>' + esc(t("cal.vrat")) + '</li><li><span class="jl-pt">' + esc(lang === "en" ? "Ashtami" : "अष्टमी") + "</span>" + esc(t("cal.lg_pt")) + "</li></ul>";
    var mopts = "", yopts = "";
    for (var mm = 0; mm < 12; mm++) mopts += '<option value="' + mm + '"' + (mm === m ? " selected" : "") + ">" + esc(new Date(2026, mm, 1).toLocaleDateString(loc(), { month: "long" })) + "</option>";
    for (var yy = 2026; yy <= 2099; yy++) yopts += '<option value="' + yy + '"' + (yy === y ? " selected" : "") + ">" + yy + "</option>";
    var about = J ? '<details class="card jc-about"><summary>' + esc(t("cal.about_h")) + '</summary><div class="jc-about-b">' +
      ["cal.about1", "cal.about2", "cal.about3", "cal.about4", "cal.about5", "cal.about6"].map(function (k) { return "<p>" + esc(t(k, { tplace: tplace, place: place })) + "</p>"; }).join("") + "</div></details>" : "";
    host.innerHTML = '<div class="card jc-cal"><div class="jc-h"><button type="button" class="dnav" data-mv="-1" aria-label="' + esc(t("daily.prev")) + '">&#8249;</button><div class="jc-ht"><strong>' + esc(title) + "</strong><span>" + esc(sub) + '</span></div><button type="button" class="dnav" data-mv="1" aria-label="' + esc(t("daily.next")) + '">&#8250;</button></div>' +
      legend + '<div class="jc-wd" aria-hidden="true">' + wd.map(function (x) { return "<span>" + esc(x) + "</span>"; }).join("") + '</div><div class="jc-days">' + cells + "</div>" +
      '<div class="jc-foot"><div class="jc-ctl"><label class="sr" for="jc-m">' + esc(t("cal.month")) + '</label><select id="jc-m" class="jc-sel">' + mopts + '</select><label class="sr" for="jc-y">' + esc(t("cal.year")) + '</label><select id="jc-y" class="jc-sel">' + yopts + '</select><button type="button" class="btn btn-line" id="jc-today">' + esc(t("daily.today")) + "</button></div></div></div>" +
      '<div class="jc-side">' + dayCard + upCard + ptCard + "</div>" + about +
      (J ? "" : '<p class="fine jc-note">' + esc(t("cal.note")) + "</p>");
    if (calDrawn) $$(".card", host).forEach(function (c) { c.classList.add("in"); });   /* redrawn after a tap: no fade-in again */
    calDrawn = true;
    function go(iso, scroll) { calDay = iso; calMonth = iso.slice(0, 7); renderCalendar(); if (scroll) { var el = $(".jc-day", host); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); } }
    $$(".jc-c[data-d]", host).forEach(function (bt) { bt.addEventListener("click", function () { go(bt.getAttribute("data-d"), window.matchMedia("(max-width: 979px)").matches); }); });
    $$(".jc-chip", host).forEach(function (bt) { bt.addEventListener("click", function () { go(bt.getAttribute("data-d"), true); }); });
    $$(".jc-cal .dnav", host).forEach(function (bt) { bt.addEventListener("click", function () { var mv = +bt.getAttribute("data-mv"), nd = new Date(y, m + mv, 1); if (nd.getFullYear() < 2026 || nd.getFullYear() > 2099) return; calMonth = nd.getFullYear() + "-" + pad2(nd.getMonth() + 1); calDay = calMonth === today.slice(0, 7) ? today : calMonth + "-01"; renderCalendar(); var nb = $('.jc-cal .dnav[data-mv="' + mv + '"]'); if (nb) nb.focus(); }); });
    var tb = $("#jc-today", host); if (tb) tb.addEventListener("click", function () { go(today, false); });
    /* month / year chooser: shows that month (the page does not move) */
    ["#jc-m", "#jc-y"].forEach(function (sel) { var el = $(sel, host); if (el) el.addEventListener("change", function () {
      var nm = +$("#jc-m", host).value, ny = +$("#jc-y", host).value; calMonth = ny + "-" + pad2(nm + 1); calDay = calMonth === today.slice(0, 7) ? today : calMonth + "-01";
      renderCalendar(); var e2 = $(sel, host); if (e2) e2.focus(); }); });
  }

  /* ---------- gallery ---------- */
  var IMG_RE = /\.(jpe?g|png|gif|webp|avif|svg)$/i, VID_RE = /\.(mp4|webm|ogv|m4v|mov)$/i;

  /* An album can sit inside another album: its "parent" is the other album's id (same kind).
     An album whose parent (or grand-parent) is hidden is hidden too. */
  function galleryList(kind) {
    var G = window.GALLERY || {};
    var oldestFirst = S.albumOrder === "oldest";
    var all = G[kind] || [], byId = {};
    all.forEach(function (a) { if (a && a.id) byId[a.id] = a; });
    function shown(a) {
      for (var k = 0, x = a; x && k < 8; k++) { if (x.hidden) return false; x = x.parent && x.parent !== x.id ? byId[x.parent] : null; }
      return true;
    }
    return vis(all).filter(shown).sort(function (a, b) {
      if ((a.date || "") === (b.date || "")) return 0;
      if (!a.date) return 1;
      if (!b.date) return -1;
      return ((a.date || "") < (b.date || "")) === oldestFirst ? -1 : 1;
    });
  }
  function fileUrl(folder, name) {
    var base = String(folder || "").replace(/^\/+|\/+$/g, "");
    var f = String(name).split("/").map(encodeURIComponent).join("/");
    return (base ? base.split("/").map(encodeURIComponent).join("/") + "/" : "") + f;
  }
  function ghInfo() {
    var g = S.github || {};
    if (g.user && g.repo) return g;
    var mt = location.hostname.match(/^([^.]+)\.github\.io$/i);
    if (!mt) return null;
    var seg = location.pathname.split("/").filter(Boolean)[0];
    return { user: mt[1], repo: seg && !/\.html?$/i.test(seg) ? seg : mt[1] + ".github.io" };
  }
  /* The site cannot see inside a folder by itself. First it reads images/index.json (the list of files in every folder
     of images/, kept up to date by the Google Sheet's timer); a folder that is not in it yet is asked from GitHub. */
  var photoIndex = null;
  function loadPhotoIndex() {
    if (!photoIndex) photoIndex = window.fetch ? fetch("images/index.json", { cache: "no-cache" }).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return j && j.folders && typeof j.folders === "object" ? j.folders : null; }).catch(function () { return null; }) : Promise.resolve(null);
    return photoIndex;
  }
  function byNum(a, b) { return a.localeCompare(b, undefined, { numeric: true }); }
  function listFolder(folder, cb) {
    var dir = String(folder || "").replace(/^\.?\/+|\/+$/g, "");
    loadPhotoIndex().then(function (idx) {
      var names = idx && Object.prototype.hasOwnProperty.call(idx, dir) && Array.isArray(idx[dir]) ? idx[dir] : null;
      if (names) cb(null, names.map(String).sort(byNum)); else listFolderGh(folder, cb);
    });
  }
  function listFolderGh(folder, cb) {
    var key = "nj-gh:" + folder;
    try { var c = sessionStorage.getItem(key); if (c) { var o = JSON.parse(c); if (o.err && Date.now() - o.t < 120000) { cb(o.err); return; } if (!o.err && Date.now() - o.t < 600000) { cb(null, o.names); return; } } } catch (e) {}   /* a failed lookup is not repeated for 2 minutes (GitHub's hourly limit) */
    var g = ghInfo();
    if (!g || !window.fetch) { cb("nogithub"); return; }
    var url = "https://api.github.com/repos/" + encodeURIComponent(g.user) + "/" + encodeURIComponent(g.repo) + "/contents/" +
      String(folder).replace(/^\/+|\/+$/g, "").split("/").map(encodeURIComponent).join("/");
    fetch(url, { headers: { Accept: "application/vnd.github+json" } }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).then(function (list) {
      var names = list.filter(function (x) { return x.type === "file"; }).map(function (x) { return x.name; })
        .sort(byNum);
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), names: names })); } catch (e) {}
      cb(null, names);
    }).catch(function (e) { try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), err: String(e) || "error" })); } catch (x) {} cb(String(e)); });
  }
  function norm(f) { return typeof f === "string" ? { file: f } : f; }
  function usesAuto(a, hasExplicit) { return a.auto === true || (!hasExplicit && a.auto !== false && !!a.folder); }

  /* cb(err, [{src, caption}]) */
  function albumPhotos(a, cb) {
    var explicit = (a.files || []).map(norm).filter(function (f) { return f.file; });
    var out = explicit.map(function (f) { return { src: fileUrl(a.folder, f.file), caption: f.caption, _n: f.file }; });
    if (!usesAuto(a, explicit.length)) { cb(null, out); return; }
    listFolder(a.folder, function (err, names) {
      if (err) { cb(out.length ? null : err, out); return; }
      var have = {}; explicit.forEach(function (f) { have[f.file] = true; });
      names.filter(function (n) { return IMG_RE.test(n) && !have[n]; }).forEach(function (n) { out.push({ src: fileUrl(a.folder, n), caption: "" }); });
      cb(null, out);
    });
  }
  /* cb(err, [{youtube|src, title}]) */
  function albumVideos(a, cb) {
    var items = (a.items || []).map(function (v) {
      if (v.file) return { src: fileUrl(a.folder, v.file), title: v.title, _n: v.file };
      return v;
    });
    if (!a.folder || !usesAuto(a, items.length)) { cb(null, items); return; }
    listFolder(a.folder, function (err, names) {
      if (err) { cb(items.length ? null : err, items); return; }
      var have = {}; items.forEach(function (v) { if (v._n) have[v._n] = true; });
      names.filter(function (n) { return VID_RE.test(n) && !have[n]; }).forEach(function (n) { items.push({ src: fileUrl(a.folder, n), title: "" }); });
      cb(null, items);
    });
  }

  function ytEmbed(v) {
    v = String(v || "").trim();
    var list = (v.match(/[?&]list=([\w-]+)/) || [])[1];
    var id = (v.match(/(?:[?&]v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1];
    if (!id && /^[\w-]{11}$/.test(v)) id = v;
    var base = "https://www.youtube-nocookie.com/embed/";
    if (id) return base + id + (list ? "?list=" + list : "");
    if (list) return base + "videoseries?list=" + list;
    if (/^UC[\w-]{22}$/.test(v)) return base + "videoseries?list=UU" + v.slice(2);
    if (/^(PL|UU|OL|FL|RD)[\w-]+$/.test(v)) return base + "videoseries?list=" + v;
    return "";
  }
  function ytId(v) {
    var id = (String(v || "").match(/(?:[?&]v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/) || [])[1];
    return id || (/^[\w-]{11}$/.test(String(v || "").trim()) ? String(v).trim() : "");
  }
  function videoBlock(v) {
    var ttl = L(v.title) || t("g.videos_main");
    var emb = v.youtube ? ytEmbed(v.youtube) : "";
    var inner = emb
      ? '<iframe src="' + esc(emb) + '" title="' + esc(ttl) + '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>'
      : (v.src ? '<video controls preload="metadata" playsinline src="' + esc(v.src) + '"></video>' : "");
    return '<div><div class="video">' + inner + "</div>" + (L(v.title) ? '<p class="vcap">' + esc(L(v.title)) + "</p>" : "") + "</div>";
  }

  function openLightbox(photos, start) {
    var idx = start, dlg = document.createElement("dialog");
    dlg.className = "lightbox";
    dlg.setAttribute("aria-label", t("lb.label"));
    dlg.innerHTML = '<div class="lb"><button class="x" type="button" aria-label="' + esc(t("lb.close")) + '">&times;</button>' +
      '<button class="prev" type="button" aria-label="' + esc(t("lb.prev")) + '">&#8249;</button>' +
      '<button class="next" type="button" aria-label="' + esc(t("lb.next")) + '">&#8250;</button>' +
      '<div style="text-align:center"><img alt=""><p></p></div></div>';
    document.body.appendChild(dlg);
    var img = $("img", dlg), cap = $("p", dlg);
    function draw() {
      var p = photos[idx], c = L(p.caption);
      img.src = p.src; img.alt = c;
      cap.textContent = (c ? c + " (" : "(") + (idx + 1) + " / " + photos.length + ")";
    }
    function step(n) { idx = (idx + n + photos.length) % photos.length; draw(); }
    $(".x", dlg).addEventListener("click", function () { dlg.close(); });
    $(".prev", dlg).addEventListener("click", function () { step(-1); });
    $(".next", dlg).addEventListener("click", function () { step(1); });
    dlg.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", function () { dlg.remove(); });
    draw();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }

  function albumCover(a, kind) {
    if (a.cover) return a.cover;
    if (kind === "photos") {
      var f = (a.files || []).map(norm)[0];
      return f && f.file ? fileUrl(a.folder, f.file) : "";
    }
    var y = (a.items || []).filter(function (v) { return v.youtube && ytId(v.youtube); })[0];
    return y ? "https://i.ytimg.com/vi/" + ytId(y.youtube) + "/hqdefault.jpg" : "";
  }
  function countText(a, kind) {
    if (kind === "photos") { var n = (a.files || []).length; return n ? t("g.photos", { n: n }) : ""; }
    var v = (a.items || []).length; return v ? t("g.videos", { n: v }) : "";
  }
  /* albums inside one album (parent = its id); top level = albums with no parent, or whose parent is not in the list */
  function subAlbums(list, id) { return list.filter(function (a) { return a.parent === id && a.id !== id; }); }
  function topAlbums(list) {
    var byId = {}; list.forEach(function (a) { byId[a.id] = a; });
    return list.filter(function (a) {
      /* walk up the parents. A loop by mistake (A inside B, B inside A) puts its albums at the top level, so they are not lost */
      for (var x = a, seen = {}; ; ) {
        if (!x.parent || x.parent === x.id || !byId[x.parent]) return x === a;
        seen[x.id] = 1; x = byId[x.parent];
        if (x === a) return true;
        if (seen[x.id]) return false;
      }
    });
  }
  /* an album with no picture of its own takes the cover of its newest inner album; src = the album whose folder to read */
  function coverSource(a, list, kind, depth) {
    if (albumCover(a, kind) || (kind === "photos" && a.folder) || (depth || 0) > 6) return a;
    var subs = subAlbums(list, a.id).sort(function (x, y) { return (y.date || "") < (x.date || "") ? -1 : (y.date || "") > (x.date || "") ? 1 : 0; });   /* newest first */
    for (var i = 0; i < subs.length; i++) { var c = coverSource(subs[i], list, kind, (depth || 0) + 1); if (albumCover(c, kind) || (kind === "photos" && c.folder)) return c; }
    return a;
  }
  function albumCard(a, list, kind) {
    var subs = subAlbums(list, a.id), src = coverSource(a, list, kind);
    var meta = [longDate(a.date), subs.length ? t("g.n_albums", { n: subs.length }) : countText(a, kind)].filter(Boolean).join(" · ");
    return '<a class="album" data-aid="' + esc(a.id) + '"' + (src !== a ? ' data-src="' + esc(src.id) + '"' : "") + (subs.length ? ' data-group="1"' : "") +
      ' href="gallery.html?type=' + kind + "&album=" + encodeURIComponent(a.id) + '">' + thumbHtml(albumCover(src, kind)) +
      '<div class="info"><h3>' + esc(L(a.title)) + '</h3><p class="meta">' + esc(meta) + "</p></div></a>";
  }
  function thumbHtml(src) { return src ? '<img class="thumb" loading="lazy" alt="" src="' + esc(src) + '" onerror="this.removeAttribute(\'src\')">' : '<span class="thumb"></span>'; }
  /* Albums that only name a folder (no files: line) have no cover or photo count in the data file.
     Read the folder once (cached) and fill the cover picture and the count in afterwards. */
  function fillAutoAlbums(list, host, all) {
    all = all || list;
    list.forEach(function (card0) {
      var a = coverSource(card0, all, "photos");
      if ((a.files && a.files.length) || !a.folder || (a !== card0 && albumCover(a, "photos"))) return;
      albumPhotos(a, function (err, photos) {
        if (!photos || !photos.length) return;
        var card = null, els = host.querySelectorAll("a.album[data-aid]");
        for (var i = 0; i < els.length; i++) if (els[i].getAttribute("data-aid") === card0.id) card = els[i];
        if (!card) return;
        var th = card.querySelector(".thumb");
        if (th && th.tagName !== "IMG") {
          var img = document.createElement("img");
          img.className = "thumb"; img.alt = ""; img.loading = "lazy";
          img.src = a.cover || photos[0].src;
          th.parentNode.replaceChild(img, th);
        }
        var meta = card.querySelector(".meta");
        if (meta && a === card0 && !card.getAttribute("data-group")) {
          meta.textContent = [longDate(a.date), t("g.photos", { n: photos.length })].filter(Boolean).join(" · ");
        }
      });
    });
  }
  function setHead(title, lead) {
    var h1 = $(".page-head h1"), p = $(".page-head p");
    if (h1) h1.textContent = title;
    if (p) p.textContent = lead;
    document.title = title + " · " + L(S.name) + ", " + L(S.place);
  }

  function channelBlock() {
    var cid = String(S.youtubeChannelId || "").trim();
    if (!/^UC[\w-]{22}$/.test(cid)) return "";
    return '<section class="chan"><h2>' + esc(t("g.channel")) + '</h2><div class="video"><iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=UU' + esc(cid.slice(2)) +
      '" title="' + esc(t("g.channel")) + '" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div></section>';
  }

  function renderGallery() {
    var host = document.getElementById("gallery"); if (!host) return;
    var type = null, id = null;
    try { var qs = new URLSearchParams(location.search); type = qs.get("type"); id = qs.get("album"); } catch (e) {}
    if (type !== "photos" && type !== "videos") {
      type = null;
      if (id) { type = galleryList("photos").some(function (a) { return a.id === id; }) ? "photos" : (galleryList("videos").some(function (a) { return a.id === id; }) ? "videos" : null); }
    }

    /* level 1: the two main albums */
    if (!type) {
      var ph = galleryList("photos"), vd = galleryList("videos");
      function kindCard(kind, list) {
        var first = list.filter(function (a) { return albumCover(a, kind); })[0];
        return '<a class="album kind" href="gallery.html?type=' + kind + '">' + thumbHtml(first ? albumCover(first, kind) : "") +
          '<div class="info"><h3>' + esc(t("g." + kind + "_main")) + '</h3><p class="meta">' + esc(t("g." + kind + "_sub")) + " &middot; " + esc(t("g.n_albums", { n: topAlbums(list).length })) + "</p></div></a>";
      }
      host.innerHTML = '<div class="albums two">' + kindCard("photos", ph) + kindCard("videos", vd) + "</div>" + channelBlock();
      var firstAuto = ph.filter(function (a) { return a.folder && !albumCover(a, "photos"); })[0];
      if (firstAuto && !ph.some(function (a) { return albumCover(a, "photos"); })) {
        albumPhotos(firstAuto, function (err, photos) {
          var th = host.querySelector('a.kind[href$="photos"] .thumb');
          if (!photos || !photos.length || !th || th.tagName === "IMG") return;
          var img = document.createElement("img");
          img.className = "thumb"; img.alt = ""; img.loading = "lazy"; img.src = firstAuto.cover || photos[0].src;
          th.parentNode.replaceChild(img, th);
        });
      }
      return;
    }

    var list = galleryList(type);
    var album = id ? list.filter(function (a) { return a.id === id; })[0] : null;

    /* level 2: occasion albums of one kind (albums inside another album are shown inside it) */
    if (!album) {
      setHead(t("g." + type + "_main"), t("g." + type + "_sub"));
      var tops = topAlbums(list);
      host.innerHTML = '<a class="back" href="gallery.html">' + esc(t("g.back_gallery")) + "</a>" + (tops.length
        ? '<div class="albums">' + tops.map(function (a) { return albumCard(a, list, type); }).join("") + "</div>"
        : '<p class="empty">' + esc(t(type === "photos" ? "empty.albums" : "g.none_videos")) + "</p>") + (type === "videos" ? channelBlock() : "");
      if (type === "photos") fillAutoAlbums(tops, host, list);
      return;
    }

    /* level 3: one album. If other albums sit inside it, they come first, then its own photos / videos (if any). */
    setHead(L(album.title), [longDate(album.date), L(album.description)].filter(Boolean).join(". "));
    var up = album.parent ? list.filter(function (a) { return a.id === album.parent && a.id !== album.id; })[0] : null;
    var back = up ? '<a class="back" href="gallery.html?type=' + type + "&album=" + encodeURIComponent(up.id) + '">← ' + esc(L(up.title)) + "</a>"
      : '<a class="back" href="gallery.html?type=' + type + '">' + esc(t("g.back_" + type)) + "</a>";
    var kids = subAlbums(list, album.id);
    var kidsHtml = kids.length ? '<div class="albums">' + kids.map(function (a) { return albumCard(a, list, type); }).join("") + "</div>" : "";
    function done(inner) {
      host.innerHTML = back + kidsHtml + (inner || (kids.length ? "" : '<p class="empty">' + esc(t("empty.album")) + "</p>"));
      if (kids.length && type === "photos") fillAutoAlbums(kids, host, list);
    }
    var ownPhotos = type === "photos" && (album.folder || (album.files || []).length);
    var ownVideos = type === "videos" && (album.folder || (album.items || []).length);
    if (kids.length && !ownPhotos && !ownVideos) { done(""); return; }
    host.innerHTML = back + kidsHtml + '<p class="fine">' + esc(t("g.loading")) + "</p>";
    if (type === "photos") {
      albumPhotos(album, function (err, photos) {
        if (!photos.length) { done(kids.length ? "" : '<p class="empty">' + esc(t(err ? "g.loadfail" : "empty.album")) + "</p>"); return; }
        done('<div class="photos">' + photos.map(function (p, i) {
          return '<button class="photo" type="button" data-i="' + i + '" aria-label="' + esc(t("g.open", { n: i + 1 })) + '"><img loading="lazy" alt="' + esc(L(p.caption) || L(album.title)) + '" src="' + esc(p.src) + '"></button>';
        }).join("") + "</div>");
        $$(".photo", host).forEach(function (b) {
          b.addEventListener("click", function () { openLightbox(photos, parseInt(b.getAttribute("data-i"), 10)); });
        });
      });
    } else {
      albumVideos(album, function (err, items) {
        done(items.length ? '<div class="videos">' + items.map(videoBlock).join("") + "</div>" : (kids.length ? "" : '<p class="empty">' + esc(t(err ? "g.loadfail" : "empty.album")) + "</p>"));
      });
    }
  }

  function shuffle(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* Collects photos for the Home slideshow: every visible photo album, or just one
     (SITE.slideshow.source set to an album id) if you want the strip to only ever
     pull from that album. cb(photos) */
  function allPhotos(cb) {
    var SS = S.slideshow || {};
    var albums = galleryList("photos").filter(function (x) { return (x.files || []).length || x.folder; });
    if (SS.source && SS.source !== "all") {
      var all = galleryList("photos"), want = {}; want[SS.source] = 1;
      for (var k = 0; k < 6; k++) all.forEach(function (a) { if (a.parent && want[a.parent]) want[a.id] = 1; });   /* plus the albums inside it */
      albums = albums.filter(function (a) { return want[a.id]; });
    }
    if (!albums.length) { cb([]); return; }
    var out = [], left = albums.length;
    albums.forEach(function (a) {
      albumPhotos(a, function (err, photos) {
        (photos || []).forEach(function (p) { out.push({ src: p.src, caption: p.caption, albumId: a.id, albumTitle: a.title }); });
        if (--left === 0) cb(out);
      });
    });
  }
  var slideTimer = null;
  /* A horizontal strip that shows several photos at once, scrolls itself slowly, and can
     also be dragged/scrolled or stepped with the two arrow buttons. */
  function renderHomeGallery() {
    var sec = document.getElementById("home-gallery-section");
    var SS = S.slideshow || {};
    if (slideTimer) { clearInterval(slideTimer); slideTimer = null; }
    if (SS.enabled === false) { if (sec) sec.hidden = true; return; }
    allPhotos(function (photos) {
      if (!photos.length) { if (sec) sec.hidden = true; return; }
      if (sec) sec.hidden = false;
      var cap = document.getElementById("home-gallery-title");
      var pick = (SS.shuffle === true ? shuffle(photos) : photos).slice(0, (SS.count === 0 || SS.count === "all") ? undefined : (SS.count || 14));
      if (cap) cap.textContent = pick.length === 1 ? ": " + L(pick[0].albumTitle) : "";

      put("home-gallery",
        '<div class="ss-wrap">' +
        '<button class="ss-nav ss-prev" type="button" aria-label="' + esc(t("lb.prev")) + '">&#8249;</button>' +
        '<div class="ss-track-outer"><div class="ss-track" id="ss-track">' +
        pick.map(function (p, i) {
          return '<a class="ss-card" href="gallery.html?type=photos&album=' + encodeURIComponent(p.albumId) + '">' +
            '<img decoding="async" ' + (i < 4 ? 'loading="eager"' : 'loading="lazy"') + ' alt="' + esc(L(p.caption) || L(p.albumTitle)) + '" src="' + esc(p.src) + '">' +
            '<span class="ss-cap">' + esc(L(p.albumTitle)) + "</span></a>";
        }).join("") +
        "</div></div>" +
        '<button class="ss-nav ss-next" type="button" aria-label="' + esc(t("lb.next")) + '">&#8250;</button>' +
        "</div>");

      var track = document.getElementById("ss-track");
      if (!track) return;
      function cardStep() {
        var card = track.querySelector(".ss-card");
        if (!card) return 240;
        var style = getComputedStyle(track);
        return card.getBoundingClientRect().width + parseFloat(style.columnGap || style.gap || 14);
      }
      function atEnd() { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; }
      function step(dir) {
        if (atEnd() && dir > 0) { track.scrollTo({ left: 0, behavior: "smooth" }); return; }
        if (track.scrollLeft <= 0 && dir < 0) { track.scrollTo({ left: track.scrollWidth, behavior: "smooth" }); return; }
        track.scrollBy({ left: dir * cardStep(), behavior: "smooth" });
      }
      var hov = false;
      function restartAuto() {
        if (slideTimer) clearInterval(slideTimer);
        slideTimer = null;
        if (hov) return;
        if (pick.length > 1) slideTimer = setInterval(function () { step(1); }, Math.max(2, SS.seconds || 4) * 1000);
      }
      var prevBtn = $(".ss-prev", sec), nextBtn = $(".ss-next", sec);
      if (prevBtn) prevBtn.addEventListener("click", function () { step(-1); restartAuto(); });
      if (nextBtn) nextBtn.addEventListener("click", function () { step(1); restartAuto(); });
      restartAuto();
      /* Theme 2: the strip stops while the mouse is on it (or a finger is touching it) and starts again afterwards. */
      var wrapEl = $(".ss-wrap", sec);
      if (wrapEl) {
        var pauseT;
        wrapEl.addEventListener("mouseenter", function () { hov = true; if (slideTimer) { clearInterval(slideTimer); slideTimer = null; } });
        wrapEl.addEventListener("mouseleave", function () { hov = false; restartAuto(); });
        wrapEl.addEventListener("focusin", function () { hov = true; if (slideTimer) { clearInterval(slideTimer); slideTimer = null; } });
        wrapEl.addEventListener("focusout", function () { hov = false; restartAuto(); });
        wrapEl.addEventListener("touchstart", function () { clearTimeout(pauseT); if (slideTimer) { clearInterval(slideTimer); slideTimer = null; } }, { passive: true });
        wrapEl.addEventListener("touchend", function () { clearTimeout(pauseT); pauseT = setTimeout(restartAuto, 4000); }, { passive: true });
      }
    });
  }

  /* ---------- team + about ---------- */
  function renderTeam() {
    var groups = vis(window.TEAM);
    put("team", groups.length ? groups.map(function (g) {
      return '<section class="team-group"><h2>' + esc(L(g.group)) + '</h2><div class="people">' + (g.members || []).map(function (m) {
        var nm = L(m.name);
        return '<div class="person">' + (m.photo ? '<img class="avatar" loading="lazy" alt="" src="' + esc(m.photo) + '">' : '<div class="avatar" aria-hidden="true">' + esc(initials(nm)) + "</div>") +
          "<h3>" + esc(nm) + '</h3><p class="role">' + esc(L(m.role)) + "</p>" +
          (m.phone ? '<a class="call" href="' + telHref(m.phone) + '">' + esc(m.phone) + "</a>" : "") + "</div>";
      }).join("") + "</div></section>";
    }).join("") : '<p class="empty">' + esc(t("empty.team")) + "</p>");
  }
  function renderAbout() {
    var secs = vis(window.ABOUT);
    put("about-toc", '<p class="sr">' + esc(t("about.toc")) + "</p>" + secs.map(function (s) { return '<a href="#' + esc(s.id) + '">' + esc(L(s.title)) + "</a>"; }).join(""));
    put("about", secs.map(function (s) {
      return '<section id="' + esc(s.id) + '"><h2>' + esc(L(s.title)) + "</h2>" +
        (s.paragraphs || []).map(function (p) { return "<p>" + esc(L(p)) + "</p>"; }).join("") +
        (s.list ? "<ul>" + s.list.map(function (li) { return "<li>" + esc(L(li)) + "</li>"; }).join("") + "</ul>" : "") + "</section>";
    }).join(""));
  }

  /* ---------- daan ---------- */
  function copyBtn(text) { return '<button class="copy" type="button" data-copy="' + esc(text) + '">' + esc(t("copy")) + "</button>"; }
  function codeRow(label, value) {
    return '<div class="coderow"><dt>' + esc(label) + '</dt><dd><code>' + esc(value) + "</code>" + copyBtn(value) + "</dd></div>";
  }
  /* a person's name + call button under a daan card; shown only once a phone number is written */
  function recContacts(r) {
    var c = vis(r.contacts).filter(function (x) { return x.phone; }).map(function (x) {
      return '<a class="call-btn call-sm" href="' + telHref(x.phone) + '"><span aria-hidden="true">📞</span> ' + (L(x.name) ? esc(L(x.name)) + " · " : "") + esc(x.phone) + "</a>";
    }).join("");
    return c ? '<div class="r-contacts">' + c + "</div>" : "";
  }
  function secondSunday(y, m) { return 1 + ((7 - new Date(y, m, 1).getDay()) % 7) + 7; }
  /* ---------- Daan page lists: Shantidhara, Dravya daan, Bhaktamar (from a Google Sheet, or from data.js) ---------- */
  function parseCSV(text) {
    var rows = [], row = [], cur = "", q = false, i, c;
    text = String(text || "").replace(/^﻿/, "");
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i);
      if (q) {
        if (c === '"') { if (text.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text.charAt(i + 1) === "\n") i++; row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  var sheetCache = {};
  function sheetRows(url) {
    if (sheetCache[url]) return sheetCache[url];
    var pr = sheetRows0(url); sheetCache[url] = pr; pr.catch(function () { delete sheetCache[url]; }); return pr;
  }
  var daanSel = { dravya: "0", punya: "0", kind: "all", bh: "" };   /* what the visitor chose; kept when only the language changes */
  function sheetRows0(url) {
    var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 10000) : 0;
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) { if (!r.ok) throw new Error("bad"); return r.text(); }).then(function (txt) {
      clearTimeout(timer);
      if (/^\s*<(!doctype|html)/i.test(txt)) throw new Error("not csv");
      var all = parseCSV(txt).filter(function (r) { return r.some(function (x) { return String(x).trim() !== ""; }); });
      if (!all.length) return [];
      var head = all[0].map(function (h) { return String(h).trim().toLowerCase().replace(/\s+/g, "_"); });
      return all.slice(1).map(function (r) {
        var o = {}, any = false; head.forEach(function (h, i) { if (h && !/^notification/.test(h)) { o[h] = csSafe(r[i]).replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").trim(); if (o[h]) any = true; } });   /* also removes hidden marks copied from WhatsApp */
        return any && !csYes(o.hidden) ? o : null;   /* hidden = yes: not shown (same as every other list) */   /* the Sheet's "notification" tick box columns are not content; a row with only a tick box is skipped */
      }).filter(Boolean);
    });
  }
  function normDate(v) {
    v = String(v == null ? "" : v).trim(); var y, m, d, mt;
    if ((mt = v.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) { y = +mt[1]; m = +mt[2]; d = +mt[3]; }
    else if ((mt = v.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/))) { d = +mt[1]; m = +mt[2]; y = +mt[3]; }
    else return "";
    var t = new Date(y, m - 1, d);
    if (t.getFullYear() !== y || t.getMonth() !== m - 1 || t.getDate() !== d) return "";
    return y + "-" + pad2(m) + "-" + pad2(d);
  }
  function sheetText(r, base) {
    var hi = r[base + "_hi"] || "", en = r[base + "_en"] || "", one = r[base] || "";
    if (!hi && !en && one) { hi = one; en = one; }
    return { hi: hi, en: en };
  }
  function fmtAmt(v) {
    if (v == null || v === "") return "";
    var s = String(v).trim(), n = s.replace(/₹|rs\.?|inr|,|\s/gi, "");
    return /^\d+(\.\d+)?$/.test(n) ? "₹" + Number(n).toLocaleString(loc()) : s;
  }
  function addMonths(ym, n) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + n;
    y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
    return y + "-" + pad2(m + 1);
  }
  function mName(ym, style) { return new Date(ym + "-01T00:00:00").toLocaleDateString(loc(), { month: style || "long" }); }
  /* month written in a Sheet cell: a number (1-12), English (jan, Jan, january, janu...), Hindi (जनवरी...), or with the year ("Nov 2026", "2026-11", "11/2026") */
  var MON_EN = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  var MON_HI = [["जनवरी"], ["फरवरी"], ["मार्च"], ["अप्रैल", "अप्रेल"], ["मई"], ["जून"], ["जुलाई"], ["अगस्त"], ["सितंबर", "सितम्बर"], ["अक्टूबर", "अक्तूबर"], ["नवंबर", "नवम्बर"], ["दिसंबर", "दिसम्बर"]];
  function hiNorm(s) { return String(s).replace(/[़]/g, "").replace(/ं/g, "ं"); }
  function monthNum(v) {
    v = String(v == null ? "" : v).trim().toLowerCase().replace(/[.,]/g, ""); var i, n;
    if (!v) return 0;
    if (/^\d{1,2}$/.test(v)) { n = +v; return n >= 1 && n <= 12 ? n : 0; }
    if (/^[a-z]+$/.test(v) && v.length >= 3) {
      for (i = 0; i < 12; i++) if (MON_EN[i].slice(0, 3) === v.slice(0, 3)) return i + 1;
      return 0;
    }
    var h = hiNorm(v);
    for (i = 0; i < 12; i++) for (var k = 0; k < MON_HI[i].length; k++) {
      var w = hiNorm(MON_HI[i][k]);
      if (h === w || (h.length >= 3 && w.indexOf(h) === 0)) return i + 1;
    }
    return 0;
  }
  /* year-month ("YYYY-MM") of a Sheet row from its month / year columns (or its date). No year written: the year that fits the window, else this year. */
  function rowYM(r, windowYMs) {
    var mc = String(r.month || r.mahina || "").trim(), yc = String(r.year || r.saal || "").trim(), mt, y = 0, m = 0;
    if ((mt = mc.match(/(\d{4})/))) { y = +mt[1]; mc = mc.replace(mt[1], " ").replace(/[-\/]/g, " ").trim(); }
    m = monthNum(mc.split(/\s+/)[0]) || monthNum(mc);
    if (!m && (mt = String(r.month || "").match(/^\d{1,2}[-\/](\d{4})$/))) { m = +String(r.month).split(/[-\/]/)[0]; y = +mt[1]; }
    if (!y && /^\d{4}$/.test(yc)) y = +yc;
    if (m && y) return y + "-" + pad2(m);
    if (m) {
      var cy = +todayISO().slice(0, 4), c;
      if (windowYMs) for (c = cy - 1; c <= cy + 1; c++) if (windowYMs.indexOf(c + "-" + pad2(m)) >= 0) return c + "-" + pad2(m);
      return cy + "-" + pad2(m);
    }
    var d = normDate(r.date);
    return d ? d.slice(0, 7) : "";
  }
  function pickLang(n, lang) { n = n || {}; return typeof n === "string" ? n : (n[lang] || n[lang === "hi" ? "en" : "hi"] || ""); }
  /* weekday written in a Sheet cell: Tue / tuesday / mangal / मंगलवार ... gives 0 (Sunday) to 6 (Saturday), or -1 */
  function weekdayNum(v) {
    v = String(v == null ? "" : v).trim().toLowerCase().replace(/[.,]/g, ""); var i;
    if (!v) return -1;
    if (/^[a-z]+$/.test(v) && v.length >= 3) {
      var en = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
      for (i = 0; i < 7; i++) if (en[i] === v.slice(0, 3)) return i;
      var tr = { rav: 0, som: 1, man: 2, mang: 2, bud: 3, gur: 4, bri: 4, shu: 5, sha: 6 };
      for (var k in tr) if (v.indexOf(k) === 0) return tr[k];
      return -1;
    }
    var hi = [["रवि", "इतवार"], ["सोम"], ["मंग"], ["बुध"], ["गुरु", "बृह", "वीर"], ["शुक"], ["शनि"]];
    for (i = 0; i < 7; i++) for (var j = 0; j < hi[i].length; j++) if (v.indexOf(hi[i][j]) === 0) return i;
    return -1;
  }
  /* one list: kind = "saptahik" | "masik" | "dravya". Sheet link (SHEETS) if given, else the list written in data.js.
     Dravya daan: year + month only.  Masik: year + month + date (the day number).
     Saptahik: year + month + din (weekday): the name is repeated by the website on every such weekday of that month. */
  function loadDaanList(kind) {
    var url = (window.SHEETS || {})[kind];
    var cur = todayISO().slice(0, 7), win = [addMonths(cur, -1), cur, addMonths(cur, 1)];
    if (url) {
      return sheetRows(url).then(function (rows) {
        var out = [];
        rows.forEach(function (r) {
          var name = sheetText(r, "name"), date, ym;
          if (!name.hi && !name.en) return;
          var base = { kind: kind, name: name, note: sheetText(r, "note"), rashi: r.rashi || r.amount || "" };
          function add(ym2, date2) { var o = {}; for (var k in base) o[k] = base[k]; o.ym = ym2; o.date = date2; out.push(o); }
          if (kind === "dravya") { ym = rowYM(r, win); if (ym) add(ym, ""); return; }
          var wdv = r.din || r.day || r.weekday || r.vaar || r.var || "";
          if (kind === "saptahik" && wdv) {
            var wn = weekdayNum(wdv); if (wn < 0) return;
            var mc = String(r.month || r.mahina || "").trim(), yc = String(r.year || r.saal || "").trim();
            var yms = mc ? [rowYM(r, win)] : win.filter(function (x) { return !/^\d{4}$/.test(yc) || x.slice(0, 4) === yc; });
            yms.forEach(function (m) {
              if (win.indexOf(m) < 0) return;
              var dim = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
              for (var d = 1; d <= dim; d++) if (new Date(+m.slice(0, 4), +m.slice(5, 7) - 1, d).getDay() === wn) add(m, m + "-" + pad2(d));
            });
            return;
          }
          ym = rowYM(r, win); if (!ym) return;
          date = bhEntryDate(r.date, ym); if (!date) return;
          add(date.slice(0, 7), date);
        });
        return { ok: true, rows: out };
      }).catch(function () { return { ok: false, rows: [] }; });
    }
    var src = kind === "dravya" ? vis(window.DRAVYA) : vis(window.PUNYARJAK).filter(function (p) { return p.kind === kind; });
    return Promise.resolve({ ok: true, rows: src.map(function (p) {
      var date = normDate(p.date), ym = kind === "dravya" ? (rowYM(p, win) || (p.month ? String(p.month).slice(0, 7) : "")) : (date ? date.slice(0, 7) : "");
      return ym ? { ym: ym, date: date, kind: kind, name: p.name, note: p.note, rashi: p.rashi != null ? p.rashi : p.amount } : null;
    }).filter(Boolean) });
  }
  /* Bhaktamar "date" cell: a full date (2026-10-15, 15/10/2026) or just the day number (15) of the row's month. Empty = default (2nd Sunday). */
  function bhEntryDate(v, ym) {
    v = String(v == null ? "" : v).trim();
    if (!v) return "";
    if (/^\d{1,2}$/.test(v)) {
      var d = +v, y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1;
      return d >= 1 && new Date(y, m, d).getMonth() === m ? ym + "-" + pad2(d) : "";
    }
    return normDate(v);
  }
  function loadBhaktamar() {
    var url = (window.SHEETS || {}).bhaktamar;
    var yr = todayISO().slice(0, 4), win = [];
    for (var i = 1; i <= 12; i++) win.push(yr + "-" + pad2(i));
    function mk(r, name, note, rashi) {
      var ym = rowYM(r, win); if (!ym) return null;
      var date = bhEntryDate(r.date, ym);
      if (date) ym = date.slice(0, 7);
      return { ym: ym, date: date, name: name, note: note, rashi: rashi };
    }
    if (url) {
      return sheetRows(url).then(function (rows) {
        return { ok: true, rows: rows.map(function (r) {
          var name = sheetText(r, "name");
          if (!name.hi && !name.en) return null;
          return mk(r, name, sheetText(r, "note"), r.rashi || r.amount || "");
        }).filter(Boolean) };
      }).catch(function () { return { ok: false, rows: [] }; });
    }
    return Promise.resolve({ ok: true, rows: vis(window.BHAKTAMBAR).map(function (b) {
      return mk({ month: b.month, year: b.year, date: b.date }, b.name, b.note, b.rashi != null ? b.rashi : b.amount);
    }).filter(Boolean) });
  }
  /* date of one Bhaktamar entry: its own date if written, else the 2nd Sunday of its month */
  function bhEff(e) {
    return e.date || e.ym + "-" + pad2(secondSunday(+e.ym.slice(0, 4), +e.ym.slice(5, 7) - 1));
  }
  /* the entries of one month, grouped by date: [{ date, es: [entries] }] sorted by date */
  function bhGroups(rows, ym) {
    var map = {};
    rows.filter(function (e) { return e.ym === ym; }).forEach(function (e) { var d = bhEff(e); (map[d] = map[d] || []).push(e); });
    return Object.keys(map).sort().map(function (d) { return { date: d, es: map[d] }; });
  }
  /* Karyakram made from the Bhaktamar list: ONE card per month (listing every date of that month with its punyarjak families).
     In the daily calendar each date gets its own entry. */
  var autoEvCache = null;
  function bhaktamarEvents() {
    if (S.bhaktamarKaryakram === false) return Promise.resolve([]);
    if (!autoEvCache) autoEvCache = loadBhaktamar().then(function (res) {
      if (!res.ok) return [];
      var yr = todayISO().slice(0, 4), yms = {};
      res.rows.forEach(function (e) { if (e.ym.slice(0, 4) === yr) yms[e.ym] = 1; });
      return Object.keys(yms).sort().map(function (ym) {
        var g = bhGroups(res.rows, ym).map(function (x) {
          return { date: x.date, names: { hi: x.es.map(function (e) { return pickLang(e.name, "hi"); }), en: x.es.map(function (e) { return pickLang(e.name, "en"); }) } };
        });
        return { auto: true, bh: true, ym: ym, date: g[0].date, endDate: g[g.length - 1].date, groups: g, time: S.bhaktamarTime || "", place: { hi: "मंदिर जी", en: "Mandir ji" },
          type: { hi: "भक्तामर पाठ", en: "Bhaktamar path" }, title: { hi: "मासिक भक्तामर पाठ", en: "Monthly Bhaktamar Path" } };
      });
    });
    return autoEvCache;
  }
  /* one single-day entry for each date (used by the daily karyakram page and its calendar) */
  function bhDayEvents(monthEvs) {
    var out = [];
    monthEvs.forEach(function (m) {
      m.groups.forEach(function (g) {
        out.push({ auto: true, date: g.date, time: m.time, place: m.place, type: m.type, title: m.title,
          fams: g.names });
      });
    });
    return out;
  }
  function noteHtml(n) { var x = L(n); return x ? '<small class="dnote">' + esc(x) + "</small>" : ""; }
  /* ONE month chooser: previous / this / next month, in a single dropdown */
  function monthSelect(cls) {
    return '<label class="msel ' + (cls || "") + '"><span class="msel-l">' + esc(t("d.month")) + '</span><select class="mselect"></select></label>';
  }
  function fillMonthSelect(sel, keep) {
    var cur = todayISO().slice(0, 7), prev = keep == null ? "0" : String(keep);
    sel.innerHTML = [[-1, "d.prev"], [0, "d.cur"], [1, "d.next"]].map(function (x) {
      var ym = addMonths(cur, x[0]);
      return '<option value="' + x[0] + '"' + (String(x[0]) === prev ? " selected" : "") + ">" + esc(mName(ym) + " " + ym.slice(0, 4) + " - " + t(x[1])) + "</option>";
    }).join("");
  }
  /* Dravya daan table: names + amount only */
  function daanTable(rows) {
    if (!rows.length) return '<p class="empty">' + esc(t("empty.month")) + "</p>";
    return '<div class="tbl-wrap"><table class="tbl dtbl nodt"><thead><tr><th scope="col">' + esc(t("d.bh_name")) + '</th><th scope="col">' + esc(t("d.col_amount")) + "</th></tr></thead><tbody>" +
      rows.map(function (p) {
        return '<tr class="drow"><td class="dn">' + esc(L(p.name)) + noteHtml(p.note) + '</td><td class="dm">' + esc(fmtAmt(p.rashi) || "-") + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  /* Shantidhara table (one month). Saptahik names are written once: the same name on every such weekday is ONE row showing the weekday
     and all its dates of the month. Masik rows have one date each. Rows are in order of their first date. */
  function shantiTable(rows) {
    if (!rows.length) return '<p class="empty">' + esc(t("empty.month")) + "</p>";
    var blocks = {}, items = [];
    rows.forEach(function (p) {
      if (p.kind === "masik") { items.push({ first: p.date, order: 1, masik: p }); return; }
      var wd = parseDate(p.date).getDay(), b = blocks[wd] || (blocks[wd] = { wd: wd, groups: {}, list: [] });
      var key = [pickLang(p.name, "hi"), pickLang(p.name, "en"), p.rashi, pickLang(p.note, "hi"), pickLang(p.note, "en")].join("|");
      var g = b.groups[key] || (b.groups[key] = { p: p, dates: [] });
      if (!b.list.length || b.list.indexOf(g) < 0) b.list.push(g);
      if (g.dates.indexOf(p.date) < 0) g.dates.push(p.date);
    });
    Object.keys(blocks).forEach(function (k) {
      var b = blocks[k];
      b.list.forEach(function (g) { g.dates.sort(); });
      b.list.sort(function (x, y) { return x.dates[0] < y.dates[0] ? -1 : x.dates[0] > y.dates[0] ? 1 : 0; });
      items.push({ first: b.list[0].dates[0], order: 0, block: b });
    });
    items.sort(function (x, y) { return x.first < y.first ? -1 : x.first > y.first ? 1 : x.order - y.order; });
    function datesText(ds) {
      var ym = ds[0].slice(0, 7);
      return ds.map(function (d) { return +d.slice(8, 10); }).join(", ") + " " + mName(ym) + " " + ym.slice(0, 4);
    }
    function kindCell(k) { return '<td class="dk"><span class="pd-in"><i class="dot dot-' + k + '"></i>' + esc(t("kind." + k)) + "</span></td>"; }
    var body = "";
    items.forEach(function (it) {
      if (it.masik) {
        var p = it.masik, d = parseDate(p.date);
        body += '<tr class="drow k-masik first"><td class="dd">' + esc(longDate(p.date)) + '</td><td class="dy">' + esc(d.toLocaleDateString(loc(), { weekday: "long" })) + "</td>" + kindCell("masik") +
          '<td class="dn">' + esc(L(p.name)) + noteHtml(p.note) + '</td><td class="dm">' + esc(fmtAmt(p.rashi) || "-") + "</td></tr>";
        return;
      }
      var prevTxt = "";
      it.block.list.forEach(function (g, i) {
        var txt = datesText(g.dates), p = g.p, same = i > 0 && txt === prevTxt;
        prevTxt = txt;
        body += '<tr class="drow k-saptahik ' + (i === 0 ? "first" : "") + (same ? " same" : "") + '"><td class="dd">' + (same ? "" : esc(txt)) + '</td><td class="dy">' + (i === 0 ? esc(new Date(2023, 0, 1 + it.block.wd).toLocaleDateString(loc(), { weekday: "long" })) : "") + "</td>" +
          (i === 0 ? kindCell("saptahik") : '<td class="dk"></td>') + '<td class="dn">' + esc(L(p.name)) + noteHtml(p.note) + '</td><td class="dm">' + esc(fmtAmt(p.rashi) || "-") + "</td></tr>";
      });
    });
    return '<div class="tbl-wrap"><table class="tbl dtbl shtbl"><thead><tr><th scope="col">' + esc(t("d.col_date")) + '</th><th scope="col">' + esc(t("d.col_day")) + '</th><th scope="col">' + esc(t("d.col_kind")) +
      '</th><th scope="col">' + esc(t("d.bh_name")) + '</th><th scope="col">' + esc(t("d.col_amount")) + "</th></tr></thead><tbody>" + body + "</tbody></table></div>";
  }
  function daanListsHtml() {
    var loading = '<p class="empty">' + esc(t("d.list_loading")) + "</p>";
    var h = '<section id="dravya"><h2>' + esc(t("d.dravya")) + '</h2><div class="dctl">' + monthSelect() + '</div><div class="dbody">' + loading + "</div></section>" +
      '<section id="punyarjak"><h2>' + esc(t("d.punya")) + '</h2><div class="dctl"><div class="pfilter kfilter" role="group" aria-label="' + esc(t("d.punya")) + '">' +
      '<button class="pf" type="button" data-k="all" aria-pressed="true">' + esc(t("d.col_kind_all")) + "</button>" +
      '<button class="pf" type="button" data-k="saptahik" aria-pressed="false"><i class="dot dot-saptahik"></i>' + esc(t("kind.saptahik")) + "</button>" +
      '<button class="pf" type="button" data-k="masik" aria-pressed="false"><i class="dot dot-masik"></i>' + esc(t("kind.masik")) + "</button></div>" +
      monthSelect() + '</div><div class="dbody">' + loading + "</div></section>";
    if (window.BHAKTAMBAR !== undefined || (window.SHEETS || {}).bhaktamar) {
      h += '<section id="bhaktamber"><h2>' + esc(t("d.bhaktamber", { year: todayISO().slice(0, 4) })) + '</h2><div class="dctl">' + monthSelect("bh-sel") + '<button class="btn btn-line bh-toggle" type="button"></button></div>' +
        '<div class="bh-one">' + loading + '</div><div class="bh-all" hidden></div></section>';
    }
    return h;
  }
  function drawDaanLists(host) {
    var cur = todayISO().slice(0, 7);
    function setupMonthList(section, getRows, withKind, key) {
      var box = $(".dbody", section), sel = $(".mselect", section), state = { o: +daanSel[key] || 0 };
      fillMonthSelect(sel, state.o);
      function draw() {
        var res = getRows();
        if (!res.ok) { box.innerHTML = '<p class="empty">' + esc(t("cs.fail")) + "</p>"; return; }
        var ym = addMonths(cur, state.o);
        var rows = res.rows.filter(function (p) { return p.ym === ym; });
        box.innerHTML = (res.warn ? '<p class="note">' + esc(t("d.list_part", { name: res.warn })) + "</p>" : "") + (withKind ? shantiTable(rows) : daanTable(rows));
      }
      sel.addEventListener("change", function () { state.o = +sel.value; daanSel[key] = sel.value; draw(); });
      return { draw: draw, state: state };
    }
    /* Dravya daan */
    var dres = null, dsec = $("#dravya", host);
    var dctl = setupMonthList(dsec, function () { return dres || { ok: true, rows: [] }; }, false, "dravya");
    loadDaanList("dravya").then(function (r) { dres = r; dctl.draw(); });
    /* Shantidhara: Saptahik + Masik in one table, with the All / Saptahik / Masik filter */
    var psec = $("#punyarjak", host), pres = null, kind = daanSel.kind;
    $$(".kfilter .pf", psec).forEach(function (x) { x.setAttribute("aria-pressed", x.getAttribute("data-k") === kind ? "true" : "false"); });
    var pctl = setupMonthList(psec, function () {
      if (!pres) return { ok: true, rows: [] };
      if (!pres.sap.ok && !pres.mas.ok) return { ok: false, rows: [] };
      var rows = [], miss = [];
      if (kind !== "masik") { rows = rows.concat(pres.sap.rows); if (!pres.sap.ok) miss.push(t("kind.saptahik")); }
      if (kind !== "saptahik") { rows = rows.concat(pres.mas.rows); if (!pres.mas.ok) miss.push(t("kind.masik")); }
      return { ok: true, rows: rows, warn: miss.join(", ") };
    }, true, "punya");
    $$(".kfilter .pf", psec).forEach(function (b) {
      b.addEventListener("click", function () {
        kind = daanSel.kind = b.getAttribute("data-k");
        $$(".kfilter .pf", psec).forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        pctl.draw();
      });
    });
    Promise.all([loadDaanList("saptahik"), loadDaanList("masik")]).then(function (a) { pres = { sap: a[0], mas: a[1] }; pctl.draw(); });

    /* Bhaktamar: ONE dropdown: any month of the current year, or the whole year */
    var bsec = $("#bhaktamber", host);
    if (bsec) {
      var yr = parseInt(cur.slice(0, 4), 10), bres = null;
      var sel = $(".mselect", bsec), one = $(".bh-one", bsec), allBox = $(".bh-all", bsec), ctl = $(".dctl", bsec), tog = $(".bh-toggle", bsec), all = !!daanSel.bhAll;
      sel.innerHTML = Array.apply(null, Array(12)).map(function (x, m) {
        var ym = yr + "-" + pad2(m + 1);
        return '<option value="' + ym + '">' + esc(mName(ym) + " " + yr) + "</option>";
      }).join("");
      sel.value = daanSel.bh && $('option[value="' + daanSel.bh + '"]', sel) ? daanSel.bh : cur;
      function fam(es) {
        return es.map(function (e) {
          return '<div class="bfam"><span class="bfn">' + esc(L(e.name)) + noteHtml(e.note) + '</span><span class="bfa">' + esc(fmtAmt(e.rashi)) + "</span></div>";
        }).join("");
      }
      function dLabel(iso) { return parseDate(iso).toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" }); }
      function drawBh() {
        if (!bres.ok) { one.innerHTML = '<p class="empty">' + esc(t("cs.fail")) + "</p>"; allBox.hidden = true; ctl.hidden = true; return; }
        var ymSel = sel.value;
        one.hidden = all; allBox.hidden = !all; sel.disabled = all; ctl.classList.toggle("is-all", all);
        tog.textContent = t(all ? "d.bh_one" : "d.bh_all"); tog.setAttribute("aria-pressed", all ? "true" : "false");
        if (!all) {
          var gs = bhGroups(bres.rows, ymSel), trs = "";
          if (!gs.length) {
            trs = '<tr><td class="bd">' + esc(dLabel(bhEff({ ym: ymSel, date: "" }))) + '</td><td class="open" colspan="2">' + esc(ymSel < cur ? "-" : t("d.bh_open")) + "</td></tr>";
          } else {
            gs.forEach(function (g) {
              g.es.forEach(function (e, i) {
                trs += '<tr class="' + (i ? "same" : "first") + '"><td class="bd">' + (i ? "" : esc(dLabel(g.date))) + '</td><td class="bn">' + esc(L(e.name)) + noteHtml(e.note) + '</td><td class="dm">' + esc(fmtAmt(e.rashi) || "-") + "</td></tr>";
              });
            });
          }
          one.innerHTML = '<div class="bh-month"><h3>' + esc(mName(ymSel) + " " + yr) + '</h3><div class="tbl-wrap"><table class="tbl dtbl bmtbl"><thead><tr><th scope="col">' + esc(t("d.bh_date")) + '</th><th scope="col">' + esc(t("d.bh_name")) + '</th><th scope="col">' + esc(t("d.col_amount")) + "</th></tr></thead><tbody>" + trs + "</tbody></table></div></div>";
        } else {
          var rows = "";
          for (var m = 0; m < 12; m++) {
            var ym = yr + "-" + pad2(m + 1), g2 = bhGroups(bres.rows, ym);
            if (!g2.length) g2 = [{ date: bhEff({ ym: ym, date: "" }), es: [] }];
            g2.forEach(function (g, gi) {
              rows += '<tr class="brow' + (ym === cur ? " now" : "") + '"><td class="bm">' + (gi ? "" : esc(mName(ym))) + '</td><td class="bd">' + esc(dLabel(g.date)) +
                '</td><td class="bn' + (g.es.length ? "" : " open") + '">' + (g.es.length ? fam(g.es) : esc(ym < cur ? "-" : t("d.bh_open"))) + "</td></tr>";
            });
          }
          allBox.innerHTML = '<div class="tbl-wrap"><table class="tbl btbl"><thead><tr><th scope="col">' + esc(t("d.bh_month")) + '</th><th scope="col">' + esc(t("d.bh_date")) + '</th><th scope="col">' + esc(t("d.bh_name")) + " / " + esc(t("d.col_amount")) + "</th></tr></thead><tbody>" + rows + "</tbody></table></div>";
        }
      }
      sel.addEventListener("change", function () { daanSel.bh = sel.value; if (bres) drawBh(); });
      tog.addEventListener("click", function () { all = daanSel.bhAll = !all; if (bres) drawBh(); });
      tog.textContent = t(all ? "d.bh_one" : "d.bh_all");
      loadBhaktamar().then(function (r) { bres = r; drawBh(); });
    }
  }
  function renderDaan() {
    var D = window.DAAN || {};
    var host = document.getElementById("daan"); if (!host) return;
    if (!D.enabled) { host.innerHTML = '<p class="empty">' + esc(t("d.soon")) + "</p>"; return; }
    var html = L(D.intro) ? '<p class="measure">' + esc(L(D.intro)) + "</p>" : "";

    var cards = "";
    if (D.upiId || D.qrImage) {
      cards += '<div class="card card-upi"><h3>' + esc(t("d.upi")) + "</h3>" +
        (D.qrImage ? '<img class="qr" alt="' + esc(t("d.upi") + " QR, " + L(S.name)) + '" src="' + esc(D.qrImage) + '">' : "") +
        (D.upiId ? '<dl class="rows">' + codeRow(t("d.upiid"), D.upiId) + "</dl>" : "") + "</div>";
    }
    var bank = (D.bank || []).filter(function (b) { return b.value; });
    if (bank.length) {
      cards += '<div class="card"><h3>' + esc(t("d.bank")) + '</h3><dl class="rows">' + bank.map(function (b) {
        return b.copy ? codeRow(L(b.label), L(b.value)) : "<div><dt>" + esc(L(b.label)) + "</dt><dd>" + esc(L(b.value)) + "</dd></div>";
      }).join("") + "</dl></div>";
    }
    if (L(D.inPerson)) cards += '<div class="card"><h3>' + esc(t("d.person")) + "</h3><p>" + esc(L(D.inPerson)) + "</p></div>";
    html += '<section id="how"><h2>' + esc(t("d.how")) + '</h2><div class="cards three">' + cards + "</div>" +
      "</section>";

    /* one box of points: any extra note, the caution (with a warning sign), and the screenshot request */
    var pts = [];
    if (L(D.note)) pts.push(["•", L(D.note)]);
    if (L(D.disclaimer)) pts.push(["⚠️", L(D.disclaimer)]);
    pts.push(["•", t("d.screenshot")]);
    html += '<div class="note disclaimer" role="note"><ul class="notepts">' + pts.map(function (x) {
      return '<li><span class="ni" aria-hidden="true">' + x[0] + "</span><span>" + esc(x[1]) + "</span></li>";
    }).join("") + "</ul></div>";

    var R = vis(window.RECURRING);
    if (R.length) {
      html += '<section id="regular"><h2>' + esc(t("d.regular")) + '</h2><p class="measure">' + esc(t("d.regular_p")) + '</p><div class="cards three">' + R.map(function (r) {
        return '<div class="card"><span class="tag">' + esc(L(r.when)) + "</span><h3>" + esc(L(r.title)) + "</h3><p>" + esc(L(r.text)) + "</p>" +
          (fmtAmt(r.amount) ? '<p class="amt">' + esc(t("d.amount_line", { amt: fmtAmt(r.amount) })) + "</p>" : "") +
          (L(r.how) ? '<p class="fine">' + esc(L(r.how)) + "</p>" : "") + recContacts(r) + "</div>";
      }).join("") + "</div></section>";
    }

    html += '<section id="yojana"><h2>' + esc(t("d.yojana")) + '</h2><p class="measure">' + esc(t("d.yojana_p")) + '</p><a class="btn btn-line" href="yojana.html">' + esc(t("d.yojana_btn")) + "</a></section>";

    var TR = window.TRUST || {};
    if (TR.enabled !== false) {
      var tr = (TR.items || []).filter(function (x) { return x.value; });
      html += '<section id="trust"><h2>' + esc(t("d.trust")) + "</h2>" + (tr.length
        ? '<div class="card"><dl class="rows">' + tr.map(function (x) { return "<div><dt>" + esc(L(x.label)) + "</dt><dd>" + esc(L(x.value)) + "</dd></div>"; }).join("") + "</dl></div>"
        : '<p class="empty">' + esc(t("d.trust_soon")) + "</p>") + (L(TR.note) ? '<p class="fine">' + esc(L(TR.note)) + "</p>" : "") + "</section>";
    }

    html += daanListsHtml();
    html += '<p class="thanks">' + esc(t("d.thanks")) + "</p>";
    host.innerHTML = html;

    drawDaanLists(host);

    $$(".copy", host).forEach(function (b) {
      b.addEventListener("click", function () {
        var txt = b.getAttribute("data-copy");
        var done = function () { b.textContent = t("copied"); setTimeout(function () { b.textContent = t("copy"); }, 1800); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { b.textContent = t("copyfail"); });
        else b.textContent = t("copyfail");
      });
    });
  }

  /* ---------- suvidha (facilities of the mandir) + Home cards ---------- */
  function suvidhaCard(f) {
    /* same look as the daan / visit cards: plain card, h3 title, text, standard rows, small call buttons */
    var info = vis(f.info).filter(function (i) { return L(i.value); }).map(function (i) {
      return "<div><dt>" + (i.icon ? '<span aria-hidden="true">' + esc(i.icon) + "</span> " : "") + esc(L(i.label)) + "</dt><dd>" + esc(L(i.value)) + "</dd></div>";
    }).join("");
    var people = vis(f.contacts).filter(function (x) { return L(x.name) || x.phone; }).map(function (x) {
      var nm = (L(x.name) ? esc(L(x.name)) + (L(x.role) ? " (" + esc(L(x.role)) + ")" : "") : "");
      return x.phone
        ? '<a class="call-btn call-sm" href="' + telHref(x.phone) + '"><span aria-hidden="true">📞</span> ' + (nm ? nm + " · " : "") + esc(x.phone) + "</a>"
        : '<span class="tag">' + nm + "</span>";
    }).join("");
    var paras = vis(f.paragraphs).map(function (p) { return L(p) ? "<p>" + esc(L(p)) + "</p>" : ""; }).join("");
    var list = vis(f.list).filter(function (i) { return L(i); }).map(function (i) { return "<li>" + esc(L(i)) + "</li>"; }).join("");
    return '<div class="card su-card"><h3>' + (f.icon ? esc(f.icon) + " " : "") + esc(L(f.title)) + "</h3>" + paras +
      (info ? '<dl class="rows">' + info + "</dl>" : "") + (list ? '<ul class="su-list">' + list + "</ul>" : "") +
      (L(f.contactNote) ? '<p class="fine su-note">' + esc(L(f.contactNote)) + "</p>" : "") + (people ? '<div class="r-contacts">' + people + "</div>" : "") + "</div>";
  }
  function renderSuvidha() {
    var host = document.getElementById("suvidha"); if (!host) return;
    var list = vis(window.SUVIDHA);
    host.innerHTML = list.length ? '<div class="cards three">' + list.map(suvidhaCard).join("") + "</div>" : '<p class="empty">' + esc(t("suvidha.none")) + "</p>";
  }
  function renderHomeSuvidha() {
    var grid = $(".home-cta"); if (!grid) return;
    $$(".home-suv", grid).forEach(function (e) { e.parentNode.removeChild(e); });
    var pins = vis(window.SUVIDHA).filter(function (f) { return f.pinned; });
    pins.forEach(function (f) {
      var d = document.createElement("div");
      d.className = "card home-suv";
      d.innerHTML = "<h2>" + (f.icon ? esc(f.icon) + " " : "") + esc(L(f.title)) + "</h2><p>" + esc(L(f.short)) + '</p><a class="btn btn-line" href="visit.html#facilities">' + esc(t("home.suvidha_btn")) + "</a>";
      grid.appendChild(d);
    });
    grid.classList.toggle("three", pins.length > 0);
  }

  /* ---------- visit ---------- */
  function mapSrc() {
    if (S.mapEmbed) return S.mapEmbed;
    if (S.mapQuery) return "https://maps.google.com/maps?q=" + encodeURIComponent(S.mapQuery) + "&z=15&output=embed";
    return "";
  }
  function mapOpen() {
    if (S.mapLink) return S.mapLink;
    if (S.mapQuery) return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(S.mapQuery);
    return "";
  }
  /* ---------- visit: one page, four tabs (Timings, How to reach, Facilities, Dress code) ---------- */
  var VISIT_TABS_ALL = [["timings", "v.tab_timings"], ["reach", "v.tab_reach"], ["facilities", "v.tab_fac"], ["rules", "v.tab_dress"]];
  /* SITE.hideVisitTabs: ["facilities", "rules", ...] hides tabs of the Visit page */
  function visitTabs() { var v = VISIT_TABS_ALL.filter(function (x) { return (S.hideVisitTabs || []).indexOf(x[0]) < 0; }); return v.length ? v : VISIT_TABS_ALL; }
  var VISIT_ALIAS = { contact: "timings", address: "reach", timings: "timings", map: "reach", reach: "reach", facilities: "facilities", suvidha: "facilities", rules: "rules", niyam: "rules", dresscode: "rules", dress: "rules" };
  function visitTabFromHash() {
    var h = decodeURIComponent((location.hash || "").replace("#", ""));
    var w = VISIT_ALIAS[h] || "timings";
    var vt = visitTabs(); return vt.some(function (x) { return x[0] === w; }) ? w : vt[0][0];
  }
  function visitPanels() {
    var src = mapSrc(), open = mapOpen(), T = S.timings || {};
    var reach = "";
    reach = contactLines("p");
    if (S.whatsapp) reach += '<p class="c-line"><a href="https://wa.me/' + esc(S.whatsapp) + '" target="_blank" rel="noopener"><span class="c-ic" aria-hidden="true"><svg viewBox="0 0 16 16">' + ICON_SVG.wa + "</svg></span><span>" + esc(t("v.wa")) + "</span></a></p>";
    if (!reach) reach = "<p>" + esc(t("v.nocontact")) + "</p>";

    var tm = "";
    if (showTimings()) {
      tm += '<div class="card"><h3>' + esc(t("v.timings")) + '</h3><dl class="rows">' +
        "<div><dt>" + esc(t("tm.open")) + "</dt><dd>" + esc(fmtTime(T.open)) + "</dd></div>" +
        "<div><dt>" + esc(t("tm.abhishek")) + "</dt><dd>" + esc(fmtTime(T.abhishek)) + "</dd></div>" +
        "<div><dt>" + esc(t("tm.aarti")) + "</dt><dd>" + esc(fmtTime(T.aarti)) + "</dd></div>" +
        "<div><dt>" + esc(t("tm.close")) + "</dt><dd>" + esc(fmtTime(T.close)) + "</dd></div></dl>" +
        '<p class="fine">' + esc(L(S.timingsNote) || t("tm.note")) + '</p><a class="btn btn-line" href="daily.html">' + esc(t("hero.cta_time")) + "</a></div>";
    }
    tm += '<div class="card" id="contact"><h3>' + esc(t("v.contact")) + "</h3>" + reach + "</div>";

    var how = vis(window.HOWTO);
    var addrHtml = (S.addressLines || []).map(function (x) { return esc(L(x)); }).join("<br>");
    var rc = '<div class="card addr-card" id="address"><h3>' + esc(t("v.address")) + "</h3><p>" + addrHtml + "</p></div>" +
      '<div class="mapwrap">' + (src ? '<div class="mapbox"><iframe title="' + esc(t("v.maptitle")) + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="' + esc(src) + '"></iframe></div>' : '<p class="empty">' + esc(t("v.nomap")) + "</p>") +
      (open ? '<p><a class="btn btn-gold" href="' + esc(open) + '" target="_blank" rel="noopener">' + esc(t("v.open")) + "</a></p>" : "") + "</div>" +
      (how.length ? '<h3 class="howto-h">' + esc(t("v.howto")) + '</h3><div class="cards three">' + how.map(function (h) { return '<div class="card"><h3>' + esc(L(h.title)) + "</h3><p>" + esc(L(h.text)) + "</p></div>"; }).join("") + "</div>" : "");

    var fac = vis(window.SUVIDHA);
    var fc = fac.length ? '<div class="cards three">' + fac.map(suvidhaCard).join("") + "</div>" : '<p class="empty">' + esc(t("suvidha.none")) + "</p>";

    var D = window.MANDIR_NIYAM || window.DRESSCODE || {}, dl = (D.list || []).filter(function (x) { return L(x); });
    var dc = (L(D.intro) ? '<p class="measure">' + esc(L(D.intro)) + "</p>" : "") +
      (dl.length ? '<div class="cards three">' + dl.map(function (x, i) { return '<div class="card dress"><span class="dress-n" aria-hidden="true">' + (i + 1) + "</span><p>" + esc(L(x)) + "</p></div>"; }).join("") + "</div>" : "");

    return { timings: '<div class="cards three">' + tm + "</div>", reach: rc, facilities: fc, rules: dc };
  }
  function renderVisit() {
    var host = document.getElementById("visit"); if (!host) return;
    var panels = visitPanels();
    host.innerHTML = '<div class="vtabs" role="tablist" aria-label="' + esc(t("v.tabs_aria")) + '">' +
      visitTabs().map(function (x) { return '<button class="vtab" type="button" role="tab" data-v="' + x[0] + '" aria-selected="false">' + esc(t(x[1])) + "</button>"; }).join("") + "</div>" +
      visitTabs().map(function (x) { return '<div class="vpanel" role="tabpanel" data-v="' + x[0] + '" hidden>' + panels[x[0]] + "</div>"; }).join("");
    function show(which, push) {
      $$(".vtab", host).forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-v") === which ? "true" : "false"); });
      $$(".vpanel", host).forEach(function (pn) { pn.hidden = pn.getAttribute("data-v") !== which; });
      if (push) { try { history.replaceState(null, "", "#" + which); } catch (e) { location.hash = which; } }
    }
    $$(".vtab", host).forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-v"), true); }); });
    show(visitTabFromHash(), false);
    if (!visitBound) { visitBound = true; window.addEventListener("hashchange", function () { var hh = document.getElementById("visit"); if (hh) { var w = visitTabFromHash(); $$(".vtab", hh).forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-v") === w ? "true" : "false"); }); $$(".vpanel", hh).forEach(function (pn) { pn.hidden = pn.getAttribute("data-v") !== w; }); } }); }
  }
  var visitBound = false;

  /* ---------- daily karyakram: schedule + a month calendar (any past or coming date) ---------- */
  var dailyDay = "", dailyMonth = "", bhDay = [], bhDayAsked = false;
  function isoOf(y, m, d) { return y + "-" + pad2(m + 1) + "-" + pad2(d); }
  function eventsOn(iso) {
    return vis(window.EVENTS).filter(function (e) { return e.date <= iso && (e.endDate || e.date) >= iso; }).concat(bhDay.filter(function (e) { return e.date === iso; }));
  }
  function jainOn(iso) { return vis(window.CALENDAR).filter(function (c) { return c.date === iso; }); }
  function dailyRows() {
    var T = S.timings || {};
    return vis(window.DAILY).map(function (d) {
      var hhmm = d.at && T[d.at] ? T[d.at] : d.time;
      return { t: hhmm || "", m: hhmm ? toMin(hhmm) : 0, d: d };
    }).sort(function (a, b) { return a.m - b.m; });
  }
  function renderDaily() {
    var host = document.getElementById("daily"); if (!host) return;
    if (!bhDayAsked) { bhDayAsked = true; bhaktamarEvents().then(function (evs) { if (evs.length) { bhDay = bhDayEvents(evs); renderDaily(); } }); }
    var today = todayISO();
    if (!dailyDay) {
      var q = ""; try { q = new URLSearchParams(location.search).get("date") || ""; } catch (e) {}
      dailyDay = /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : today;
    }
    if (!dailyMonth) dailyMonth = dailyDay.slice(0, 7);
    var y = parseInt(dailyMonth.slice(0, 4), 10), m = parseInt(dailyMonth.slice(5, 7), 10) - 1;
    var first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate();
    var wd = []; for (var i = 0; i < 7; i++) wd.push(new Date(2023, 0, 1 + i).toLocaleDateString(loc(), { weekday: "short" }));
    var cells = "";
    for (var b = 0; b < first; b++) cells += '<span class="dc empty-c"></span>';
    for (var d = 1; d <= dim; d++) {
      var iso = isoOf(y, m, d), n = eventsOn(iso).length + jainOn(iso).filter(function (c) { return c.type !== "tithi" && c.type !== "vrat"; }).length;   /* a dot only for karyakram, parv, kalyanak (not every ashtami) */
      cells += '<button type="button" class="dc' + (iso === today ? " is-today" : "") + (iso === dailyDay ? " is-sel" : "") + (n ? " has-ev" : "") + '" data-d="' + iso + '"' + (n ? ' title="' + esc(t("daily.has")) + '"' : "") + ">" + d + (n ? '<i aria-hidden="true"></i>' : "") + "</button>";
    }
    var title = new Date(y, m, 1).toLocaleDateString(loc(), { month: "long", year: "numeric" });
    var rows = dailyRows();
    var evs = eventsOn(dailyDay), jn = jainOn(dailyDay);
    var state = dailyDay === today ? t("daily.today") : (dailyDay < today ? t("daily.past") : t("daily.future"));
    var routine = rows.length ? '<ol class="dsched">' + rows.map(function (r) {
      var cur = dailyDay === today && r.m <= nowMinutes() && (rows[rows.indexOf(r) + 1] ? rows[rows.indexOf(r) + 1].m > nowMinutes() : true) ? " is-now" : "";
      return '<li class="' + cur.trim() + '"><time>' + (r.t ? esc(fmtTime(r.t)) : "") + '</time><span class="dic" aria-hidden="true">' + esc(r.d.icon || "•") + '</span><div><h4>' + esc(L(r.d.title)) + "</h4>" + (L(r.d.text) ? "<p>" + esc(L(r.d.text)) + "</p>" : "") + "</div></li>";
    }).join("") + "</ol>" : "";
    var special = evs.map(function (e) {
      var meta = [L(e.time), L(e.place)].filter(Boolean).map(esc).join(", ");
      return '<article class="dspecial"><span class="tag">' + esc(L(e.type) || t("daily.special")) + "</span><h4>" + esc(L(e.title)) + "</h4>" + (meta ? '<p class="meta">' + meta + "</p>" : "") + (e.fams ? famHtml(e.fams) : L(e.text) ? "<p>" + esc(L(e.text)) + "</p>" : "") + "</article>";
    }).join("") + jn.map(function (c) {
      return '<article class="dspecial jain"><span class="tag tag-' + esc(c.type || "other") + '">' + esc(t("cal." + (c.type || "other"))) + "</span><h4>" + esc(L(c.title)) + "</h4>" + (L(c.note) ? "<p>" + esc(L(c.note)) + "</p>" : "") + "</article>";
    }).join("");
    host.innerHTML = '<div class="daily-grid"><div class="dcal card"><div class="dcal-h"><button type="button" class="dnav" data-mv="-1" aria-label="' + esc(t("daily.prev")) + '">&#8249;</button><strong>' + esc(title) + '</strong><button type="button" class="dnav" data-mv="1" aria-label="' + esc(t("daily.next")) + '">&#8250;</button></div>' +
      '<div class="dgrid" role="grid">' + wd.map(function (w) { return '<span class="dw">' + esc(w) + "</span>"; }).join("") + cells + "</div>" +
      '<div class="dcal-f"><button type="button" class="btn btn-line" id="d-today">' + esc(t("daily.today")) + '</button><label class="dpick"><span class="sr">' + esc(t("daily.pick")) + '</span><input type="date" id="d-pick" value="' + dailyDay + '"></label></div><p class="fine">' + esc(t("daily.note")) + "</p></div>" +
      '<div class="dday"><p class="dday-state">' + esc(state) + '</p><h2>' + esc(fullDate(dailyDay)) + "</h2>" + (jpDay(dailyDay) ? '<p class="dday-tithi"><a href="calendar.html?date=' + dailyDay + '">' + esc(jpDay(dailyDay).full) + "</a></p>" : "") +
      '<h3 class="dh">' + esc(t("daily.special")) + "</h3>" + (special || '<p class="empty">' + esc(t("daily.none_special")) + "</p>") +
      '<h3 class="dh">' + esc(t("daily.routine")) + "</h3>" + routine + "</div></div>";
    $$(".dc[data-d]", host).forEach(function (bt) { bt.addEventListener("click", function () { dailyDay = bt.getAttribute("data-d"); renderDaily(); var el = $(".dday", host); if (el && window.matchMedia("(max-width: 900px)").matches) el.scrollIntoView({ behavior: "smooth", block: "start" }); }); });
    $$(".dnav", host).forEach(function (bt) { bt.addEventListener("click", function () { var mv = parseInt(bt.getAttribute("data-mv"), 10), nd = new Date(y, m + mv, 1); dailyMonth = nd.getFullYear() + "-" + pad2(nd.getMonth() + 1); renderDaily(); var nb = $('.dnav[data-mv="' + mv + '"]'); if (nb) nb.focus(); }); });
    var tb = $("#d-today", host); if (tb) tb.addEventListener("click", function () { dailyDay = today; dailyMonth = today.slice(0, 7); renderDaily(); });
    var pk = $("#d-pick", host); if (pk) pk.addEventListener("change", function () { if (pk.value) { dailyDay = pk.value; dailyMonth = pk.value.slice(0, 7); renderDaily(); } });
  }

  /* ---------- timeline (About us > Timeline) ---------- */
  /* Timeline: one card per entry, alternating left / right. Same-year entries are simply separate cards (each shows its year). */
  function renderTimeline() {
    var items = vis(window.TIMELINE);
    put("timeline", items.length ? '<ol class="tl">' + items.map(function (it, i) {
      var ph = it.hidePhoto ? [] : photoList(it);
      var lab = [it.year == null ? "" : String(it.year), L(it.when)].filter(Boolean);
      return '<li class="tl-item ' + (i % 2 ? "r" : "l") + '"><span class="tl-dot" aria-hidden="true"></span><div class="tl-card card">' +
        (lab.length ? '<span class="tl-year">' + esc(lab[0]) + "</span>" : "") +
        (L(it.when) ? '<span class="tl-when">' + esc(L(it.when)) + "</span>" : "") +
        (L(it.title) ? "<h3>" + esc(L(it.title)) + "</h3>" : "") + (L(it.text) ? "<p>" + esc(L(it.text)) + "</p>" : "") +
        picsHtml(ph, "tlpics", L(it.title)) + "</div></li>";
    }).join("") + "</ol>" : '<p class="empty">' + esc(t("tl.none")) + "</p>");
  }

  /* ---------- nearby (Visit > Nearby): mandirs and tirths close to Nemidham, two groups on one page ---------- */
  function nearbyCard(x) {
    var rows = "";
    if (L(x.distance)) rows += '<p class="nb-row"><span aria-hidden="true">📍</span> ' + esc(t("nb.dist")) + ": " + esc(L(x.distance)) + "</p>";
    if (L(x.address)) rows += '<p class="nb-row"><span aria-hidden="true">🏠</span> ' + esc(L(x.address)) + "</p>";
    var acts = "";
    String(x.phone || "").split(",").map(function (p) { return p.trim(); }).filter(Boolean).forEach(function (p) {
      acts += '<a class="call-btn call-sm" href="' + telHref(p) + '"><span aria-hidden="true">📞</span> ' + esc(p) + "</a>";
    });
    var mp = x.mapLink || (x.mapQuery ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(x.mapQuery) : "");
    if (mp) acts += '<a class="btn btn-line nb-map" href="' + esc(mp) + '" target="_blank" rel="noopener">' + esc(t("nb.map")) + "</a>";
    return '<article class="card nb-card">' + picsHtml(x.hidePhoto ? [] : photoList(x), "nbpics", L(x.name)) +
      "<h3>" + esc(L(x.name)) + "</h3>" + (L(x.text) ? "<p>" + esc(L(x.text)) + "</p>" : "") + rows + (acts ? '<div class="nb-acts">' + acts + "</div>" : "") + "</article>";
  }
  /* data.js: window.NEARBY is a list of groups; every visible group becomes a tab. Old format { mandirs: [], tirths: [] } still works. */
  function nearbyGroups() {
    var N = window.NEARBY;
    if (N && !Array.isArray(N)) {
      N = [{ id: "mandirs", title: { hi: t("nb.mandirs"), en: t("nb.mandirs") }, items: N.mandirs }, { id: "tirths", title: { hi: t("nb.tirths"), en: t("nb.tirths") }, items: N.tirths }];
    }
    return vis(N);
  }
  var nearbyBound = false;
  function nearbyFromHash(gs) {
    var h = ""; try { h = decodeURIComponent((location.hash || "").replace("#", "")); } catch (e) {}
    return gs.some(function (g) { return g.id === h; }) ? h : gs[0].id;
  }
  function renderNearby() {
    var host = document.getElementById("nearby"); if (!host) return;
    var gs = nearbyGroups();
    if (!gs.length) { host.innerHTML = '<p class="empty">' + esc(t("nb.none")) + "</p>"; return; }
    host.innerHTML = '<div class="vtabs" role="tablist" aria-label="' + esc(t("p.nearby.h1")) + '">' +
      gs.map(function (g) { return '<button class="vtab" type="button" role="tab" data-n="' + esc(g.id) + '" aria-selected="false">' + (g.icon ? '<span aria-hidden="true">' + esc(g.icon) + "</span> " : "") + esc(L(g.title)) + "</button>"; }).join("") + "</div>" +
      gs.map(function (g) {
        var list = vis(g.items);
        return '<div class="vpanel nb-group" role="tabpanel" data-n="' + esc(g.id) + '" hidden>' + (L(g.intro) ? '<p class="measure">' + esc(L(g.intro)) + "</p>" : "") +
          (list.length ? '<div class="cards three">' + list.map(nearbyCard).join("") + "</div>" : '<p class="empty">' + esc(t("nb.none")) + "</p>") + "</div>";
      }).join("");
    function show(which, push) {
      $$(".vtab", host).forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-n") === which ? "true" : "false"); });
      $$(".vpanel", host).forEach(function (pn) { pn.hidden = pn.getAttribute("data-n") !== which; });
      if (push) { try { history.replaceState(null, "", "#" + which); } catch (e) { location.hash = which; } }
    }
    $$(".vtab", host).forEach(function (b) { b.addEventListener("click", function () { show(b.getAttribute("data-n"), true); }); });
    show(nearbyFromHash(gs), false);
    if (!nearbyBound) { nearbyBound = true; window.addEventListener("hashchange", function () { var g2 = nearbyGroups(); if (g2.length && document.getElementById("nearby")) { var w = nearbyFromHash(g2); $$("#nearby .vtab").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-n") === w ? "true" : "false"); }); $$("#nearby .vpanel").forEach(function (pn) { pn.hidden = pn.getAttribute("data-n") !== w; }); } }); }
  }

  /* ---------- home: connect ----------
     Removed: the Home page no longer has its own "Follow us" section.
     The footer's social icons (always visible) do this job on every page. */
  function renderConnect() {}

  /* ---------- gentle scroll-reveal: fade/rise content in as it enters the viewport ---------- */
  var REVEAL_SEL = ".card, .notice, .event, .yojana, .album, .person, .ss-card, .photo, .pmonth";
  var revealIO = null, revealMO = null;
  function setupReveal() {
    if (!("IntersectionObserver" in window)) return;
    if (!revealIO) {
      revealIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); revealIO.unobserve(en.target); }
        });
      }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    }
    function tag(el) {
      if (el.classList.contains("reveal") || el.classList.contains("in")) return;
      el.classList.add("reveal");
      revealIO.observe(el);
    }
    $$(REVEAL_SEL, document).forEach(tag);
    if (!revealMO && "MutationObserver" in window) {
      revealMO = new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          m.addedNodes.forEach(function (n) {
            if (n.nodeType !== 1) return;
            if (n.matches && n.matches(REVEAL_SEL)) tag(n);
            if (n.querySelectorAll) $$(REVEAL_SEL, n).forEach(tag);
          });
        });
      });
      revealMO.observe(document.getElementById("main") || document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- go ---------- */
  /* SITE.hideHome: ["yojana","notices","events","gallery","cta"] hides sections of the Home page; the remaining ones keep alternating backgrounds */
  function applyHomeSections() {
    if (document.body.getAttribute("data-page") !== "home") return;
    var hide = S.hideHome || [], k = 0;
    $$("[data-home]").forEach(function (sec) {
      var off = hide.indexOf(sec.getAttribute("data-home")) >= 0;
      sec.hidden = off;
      if (!off) { sec.classList.toggle("alt", k % 2 === 1); k++; }
    });
  }

  /* ---------- install on the phone like an app (PWA) ----------
     A small pop-up offers it to visitors who have not added it yet. "Not now" brings it back after 2 days.
     Once it is added (or the visitor says it is already added) the pop-up never comes again.
     The footer button always stays; if the app is already added it says so. */
  var installEv = null;
  function appCfg() { var a = S.appInstall; if (a === false) return { footerButton: false, popup: false, popupAfterDays: 4, gapMinutes: 30, delaySec: 4 }; a = a && typeof a === "object" ? a : {}; return { footerButton: a.footerButton !== false, popup: a.popup !== false, popupAfterDays: +a.popupAfterDays > 0 ? +a.popupAfterDays : 4, gapMinutes: +a.popupGapMinutes >= 0 && a.popupGapMinutes !== "" && a.popupGapMinutes != null ? +a.popupGapMinutes : 30, delaySec: a.popupDelaySeconds != null && a.popupDelaySeconds !== "" && +a.popupDelaySeconds >= 0 ? +a.popupDelaySeconds : 4 }; }
  function snoozeMs() { return appCfg().popupAfterDays * 24 * 3600 * 1000; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function isStandalone() { return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true; }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
  function appAdded() { return lsGet("nemi-app-added") === "1"; }
  function canOfferInstall() {
    if (isStandalone()) return false;
    return !!installEv || isIOS() || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  }
  function refreshInstall() { var on = canOfferInstall() && appCfg().footerButton; $$(".install-foot").forEach(function (b) { b.hidden = !on; }); }
  function closeAppGuide() { var g = document.getElementById("app-guide"); if (g) { g.remove(); document.removeEventListener("keydown", guideKey); } }
  function guideKey(e) { if (e.key === "Escape") { var g = document.getElementById("app-guide"), snz = g.getAttribute("data-offer") === "1", nl = g.getAttribute("data-back") === "n-later"; closeAppGuide(); if (snz) lsSet("nemi-app-snooze", String(Date.now() + snoozeMs())); if (nl) lsSet("nemi-notify-snooze", String(Date.now() + notifyCfg().askAfterDays * 864e5)); } }
  function appBox(html, offer, backAct) {
    closeAppGuide();
    var g = document.createElement("div"); g.id = "app-guide"; g.className = "app-guide"; if (offer) g.setAttribute("data-offer", "1"); if (backAct) g.setAttribute("data-back", backAct);
    g.innerHTML = '<div class="app-box" role="dialog" aria-modal="true" aria-labelledby="app-gh">' + html + "</div>";
    document.body.appendChild(g); document.addEventListener("keydown", guideKey);
    g.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-act]"), act = b ? b.getAttribute("data-act") : (e.target === g ? (backAct || (offer ? "later" : "close")) : "");
      if (!act) return;
      if (act === "later") { lsSet("nemi-app-snooze", String(Date.now() + snoozeMs())); closeAppGuide(); }
      else if (act === "close") closeAppGuide();
      else if (act === "added") { lsSet("nemi-app-added", "1"); closeAppGuide(); refreshInstall(); }   /* "I have already added it" (a phone browser cannot tell by itself) */
      else if (act === "install") { if (offer) lsSet("nemi-app-snooze", String(Date.now() + snoozeMs())); doInstall(); }
      else if (act === "how") openAppGuide();
      else if (act === "n-yes") { closeAppGuide(); notifySubscribe(); }
      else if (act === "n-later") { lsSet("nemi-notify-snooze", String(Date.now() + notifyCfg().askAfterDays * 864e5)); closeAppGuide(); }
      else if (act === "n-off") { closeAppGuide(); notifyOff(); }
    });
    var f = g.querySelector("[data-act=install], [data-act=n-yes], [data-act=close], [data-act=how]"); if (f) f.focus();
  }
  function openAppGuide() {
    var ios = isIOS(), steps = ios ? ["app.ios1", "app.ios2", "app.ios3"] : ["app.and1", "app.and2", "app.and3"];
    appBox('<h3 id="app-gh">' + esc(t(ios ? "app.ios.h" : "app.and.h")) + "</h3><p>" + esc(t("app.p")) + "</p><ol>" +
      steps.map(function (k) { return "<li>" + esc(t(k)) + "</li>"; }).join("") + '</ol><button type="button" class="btn btn-line" data-act="close">' + esc(t("app.close")) + "</button>", false);
  }
  function openAddedInfo() {
    appBox('<h3 id="app-gh">' + esc(t("app.added.h")) + "</h3><p>" + esc(t("app.added.p")) + '</p><div class="app-acts"><button type="button" class="btn btn-line" data-act="close">' + esc(t("app.close")) + '</button><button type="button" class="app-hide" data-act="how">' + esc(t("app.again")) + "</button></div>", false);
  }
  function openOffer() {
    appBox('<img class="app-ic" src="images/icon-192.png" alt="" width="56" height="56"><h3 id="app-gh">' + esc(t("app.h")) + "</h3><p>" + esc(t("app.p")) +
      '</p><div class="app-acts"><button type="button" class="btn btn-line" data-act="install">' + esc(t("app.btn")) + '</button></div>' +
      '<div class="app-acts app-sub"><button type="button" class="app-hide" data-act="later">' + esc(t("app.hide")) + '</button><button type="button" class="app-hide" data-act="added">' + esc(t("app.done")) + '</button></div>', true);
  }
  function doInstall() {
    if (installEv) {
      var ev = installEv; installEv = null; closeAppGuide();
      ev.prompt(); if (ev.userChoice && ev.userChoice.then) ev.userChoice.then(function (c) { if (c && c.outcome === "dismissed") lsSet("nemi-app-snooze", String(Date.now() + snoozeMs())); refreshInstall(); }, refreshInstall);
      refreshInstall();
    } else openAppGuide();
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEv = e; lsDel("nemi-app-added"); refreshInstall(); });   /* the browser only offers install when it is NOT installed */
  window.addEventListener("appinstalled", function () { installEv = null; lsSet("nemi-app-added", "1"); closeAppGuide(); refreshInstall(); });
  if (isStandalone()) lsSet("nemi-app-added", "1");
  if (navigator.getInstalledRelatedApps) { try { navigator.getInstalledRelatedApps().then(function (a) { if (a && a.length) lsSet("nemi-app-added", "1"); }, function () {}); } catch (e) {} }
  document.addEventListener("click", function (e) {
    if (!(e.target.closest && e.target.closest(".install-foot"))) return;
    if (installEv) doInstall(); else if (appAdded()) openAddedInfo(); else openAppGuide();
  });
  /* the pop-up: a few seconds after a page opens, once per visit, only if not added and not snoozed */
  var offerTimer = 0;
  /* testing: open the site with  ?app=test  at the end of the address to forget the saved choices and see the pop-up again */
  if (/[?&]app=test\b/.test(location.search)) { lsDel("nemi-app-added"); lsDel("nemi-app-snooze"); lsDel("nemi-app-offered"); }
  function scheduleOffer() {
    if (offerTimer || !document.body.getAttribute("data-page")) return;
    var snooze = +lsGet("nemi-app-snooze") || 0, seen = false;
    seen = Date.now() - (+lsGet("nemi-app-offered") || 0) < appCfg().gapMinutes * 60 * 1000;   /* shown a short while ago: do not repeat on every page */
    if (!appCfg().popup || seen || snooze > Date.now() || appAdded()) return;
    offerTimer = setTimeout(function () {
      offerTimer = 0;
      if (!appCfg().popup || !canOfferInstall() || appAdded() || document.getElementById("app-guide")) return;
      lsSet("nemi-app-offered", String(Date.now()));
      openOffer();
    }, appCfg().delaySec * 1000);
  }


  /* ---------- "मंदिर से पूछें": AI chat (README part 5.38) ----------
     A small button (bottom right) opens a chat. The question goes to the mandir's own Google Apps Script (the owner's
     private Sheet), which answers ONLY from the website's Google Sheet with Google Gemini. Settings: Website Settings
     ai_chat (yes / no / test) and ai_chat_url (filled by "AI सेटअप"). Nothing loads until the button is pressed. */
  /* ai_chat = test: the button is hidden for everyone except a device that opened the site once with ?ai=test
     (?ai=off takes that device back to normal). Handy for trying the AI before showing it to everyone. */
  function aiTester() {
    try { var q = (location.search.match(/[?&]ai=(test|off)\b/) || [])[1]; if (q === "test") lsSet("nemi-ai-test", "1"); else if (q === "off") lsSet("nemi-ai-test", ""); } catch (e) {}
    return lsGet("nemi-ai-test") === "1";
  }
  function aiCfg() { var a = S.ai || {}; var u = String(a.url || "").trim(); return { on: a.chat !== false && (a.chat !== "test" || aiTester()) && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u), url: u }; }
  var aiState = { open: false, busy: false, hist: null };
  function aiHist() {
    if (!aiState.hist) { try { aiState.hist = JSON.parse(sessionStorage.getItem("nemi-ai-h") || "[]"); } catch (e) { aiState.hist = []; } }
    return aiState.hist;
  }
  function aiSave() { try { sessionStorage.setItem("nemi-ai-h", JSON.stringify(aiHist().slice(-20))); } catch (e) {} }
  /* only a rough device line goes with the question (for the mandir's own chat log): system, browser, phone / computer */
  function aiDev() { var u = navigator.userAgent || "", os = /Android/i.test(u) ? "Android" : /iPhone|iPad|iPod/i.test(u) ? "iOS" : /Windows/i.test(u) ? "Windows" : /Mac/i.test(u) ? "Mac" : /Linux/i.test(u) ? "Linux" : "?", br = /SamsungBrowser/i.test(u) ? "Samsung" : /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Chrome|CriOS/i.test(u) ? "Chrome" : /Firefox|FxiOS/i.test(u) ? "Firefox" : /Safari/i.test(u) ? "Safari" : "?"; return os + " · " + br + " · " + (/Mobi|Android|iPhone/i.test(u) ? "mobile" : "desktop"); }
  function aiVid() { var v = lsGet("nemi-vid"); if (!v) { v = "v" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); lsSet("nemi-vid", v); } return v; }
  /* plain text answer -> safe HTML (links of this website and https links become clickable) */
  /* a link of this website itself (not a look-alike such as owner.github.io.other.com or other.github.io/repo/):
     the same address as this page, or the GitHub Pages address of SITE.github (user, repo) */
  function aiHome() { var g = S.github || {}; return g.user && g.repo ? { host: String(g.user).toLowerCase() + ".github.io", path: "/" + g.repo + "/" } : null; }
  function aiOwn(u) {
    try { var x = new URL(String(u).replace(/&amp;/g, "&")), h = aiHome(); return x.origin === location.origin || (!!h && x.hostname === h.host && x.pathname.indexOf(h.path) === 0); } catch (e) { return false; }
  }
  function aiText(s) {
    var md = [];   /* [text](link) written by the AI: shown as the text, as a link */
    s = String(s || "").replace(/\[([^\]\n]{1,100})\]\((https:\/\/[^\s)]+)\)/g, function (a, x, u) { md.push([x, u]); return "\u0001" + (md.length - 1) + "\u0001"; });
    return esc(s).replace(/(https:\/\/[^\s<]+[^\s<.,;:!?)\u0964])/g, function (u) {
      var h = aiHome(), show = aiOwn(u) ? (u.replace(/^https:\/\/[^\/]+/, "").replace(h && u.indexOf(h.path) > 0 ? h.path : "/", "") || "Home") : u.replace(/^https:\/\//, "");
      return '<a href="' + u + '">🔗 ' + show + "</a>";
    }).replace(/\u0001(\d+)\u0001/g, function (a, i) { var m = md[+i]; return '<a href="' + esc(m[1]) + '">🔗 ' + esc(m[0]) + "</a>"; }).replace(/\n/g, "<br>");
  }
  /* while waiting: how many seconds so far (from 3 seconds on), so the visitor sees it is still working */
  function aiSecs() { var n = aiState.busy && aiState.t0 ? Math.floor((Date.now() - aiState.t0) / 1000) : 0; return n >= 3 ? " · " + n + (document.documentElement.lang === "en" ? " sec" : " सेकंड") : ""; }
  function aiDraw() {
    var box = document.getElementById("ai-log"); if (!box) return;
    var h = aiHist();
    box.innerHTML = '<div class="ai-msg a">' + esc(t("ai.hello")) + "</div>" + h.map(function (m, i) {
      var say = m.r === "a" && !m.x && aiTTS() ? '<button type="button" class="ai-say' + (aiState.saying === i ? " on" : "") + '" data-ai="say" data-i="' + i + '" aria-label="' + esc(t(aiState.saying === i ? "ai.stopsay" : "ai.say")) + '" title="' + esc(t(aiState.saying === i ? "ai.stopsay" : "ai.say")) + '">' + (aiState.saying === i ? "■" : "🔊") + "</button>" : "";
      return '<div class="ai-msg ' + (m.r === "u" ? "u" : "a") + '">' + (m.r === "u" ? esc(m.t) : aiText(m.t)) + say + "</div>";
    }).join("") + (aiState.busy ? '<div class="ai-msg a ai-typing" aria-live="polite">' + esc(t("ai.typing")) + '<span class="ai-sec" aria-hidden="true">' + aiSecs() + "</span></div>" : "");
    var sug = document.getElementById("ai-sug"); if (sug) sug.hidden = h.length > 0;
    var mic = document.getElementById("ai-mic"); if (mic) mic.disabled = aiState.busy && !aiState.rec && !aiState.talk;
    box.scrollTop = box.scrollHeight;
    $$('a[href^="https://"]', box).forEach(function (a) { if (a.origin !== location.origin) { a.target = "_blank"; a.rel = "noopener"; } });
  }
  /* 🔊 answers read aloud: the browser's own voice (free). A question asked by speaking gets its answer spoken
     at once; every answer also has a 🔊 button. Hindi text = a Hindi voice, English text = an Indian English voice.
     Links and the "Sources" line are not read. */
  /* the Home mantra pauses while the visitor speaks / an answer is read, and plays again after (not saved as "off") */
  function mantraHold(on) {
    var a = audioState; if (!a || !a.au) return;
    if (on) { if (!a.au.paused) { a.held = true; a.au.pause(); } }
    else if (a.held) { a.held = false; if (!a.stop) { var p = a.au.play(); if (p && p.catch) p.catch(function () {}); } }
  }
  function aiTTS() { return !!(window.speechSynthesis && window.SpeechSynthesisUtterance); }
  function aiHush(keep) { if (aiTTS()) { try { speechSynthesis.cancel(); } catch (e) {} } if (!keep) mantraHold(false); if (!aiState.talk) aiWake(false); if (aiState.saying != null) { aiState.saying = null; aiDraw(); } }
  /* text as it should be read aloud: no links, emoji or bullet dashes ("-" would be read as "minus"), ॥ / || read as a
     full stop, ₹1022/- as "1022 रुपये", 08-11-2026 as "8 नवंबर 2026", 7:00-8:00 as "7:00 से 8:00" */
  var AI_MON = { hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
    en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] };
  function aiSayable(t, hi) {
    var mon = hi ? AI_MON.hi : AI_MON.en;
    function day(d, m, y) { m = +m; return m >= 1 && m <= 12 && +d >= 1 && +d <= 31 ? (+d) + " " + mon[m - 1] + (y ? " " + y : "") : null; }
    return String(t || "")
      .replace(/\[([^\]\n]{1,100})\]\((?:https?:\/\/)?[^\s)]*\)/g, "$1")
      .replace(/https?:\/\/\S+/g, "").replace(/🔗|\*|#/g, "").replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, "")
      .replace(/^[ \t]*[-–—•·▪●◦]+[ \t]*/gm, "").replace(/^[ \t]*\d+[.)][ \t]+/gm, "")
      .replace(/॥|\|\||।।/g, "।").replace(/\|/g, hi ? "।" : ",")
      .replace(/₹\s?([\d,]+)(?:\.\d+)?\s*\/-?/g, function (a, n) { return n + (hi ? " रुपये" : " rupees"); }).replace(/₹\s?([\d,]+)/g, function (a, n) { return n + (hi ? " रुपये" : " rupees"); })
      .replace(/\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})\b/g, function (a, d, m, y) { return day(d, m, y) || a; })
      .replace(/\b(\d{1,2}:\d{2})\s*(AM|PM)?\s*[-–]\s*(\d{1,2}:\d{2})/gi, function (a, x, ap, y) { return x + (ap ? " " + ap : "") + (hi ? " से " : " to ") + y; })
      /* Hindi: "सुबह 7:30 AM" was read as "सुबह सुबह के 7:30" (the voice says AM itself as सुबह). AM/PM becomes one
         सुबह / दोपहर / शाम / रात word before the time, and a repeated one is dropped */
      .replace(hi ? /((?:सुबह|प्रातः|दोपहर|शाम|सायं|रात)[^\n\d]{0,6}\d{1,2}(?::\d{2})?)\s*(?:AM|PM)\b/gi : /(?!)/, "$1")
      .replace(hi ? /((?:सुबह|प्रातः|दोपहर|शाम|सायं|रात)[^\n\d]{0,6}\d{1,2}(?::\d{2})?\s+से\s+\d{1,2}(?::\d{2})?)\s*(?:AM|PM)\b/gi : /(?!)/, "$1")
      .replace(hi ? /(\d{1,2})(:\d{2})?\s*(AM|PM|a\.m\.|p\.m\.)(?![a-z])/gi : /(?!)/, function (a, h, m, ap) { h = +h; var pm = /^p/i.test(ap); return (pm ? (h === 12 || h < 4 ? "दोपहर" : h < 7 ? "शाम" : "रात") : (h === 12 || h < 4 ? "रात" : "सुबह")) + " " + h + (m || ""); })
      .replace(hi ? /(सुबह|प्रातः|दोपहर|शाम|सायं|रात)(\s+(?:के|को|में)?\s*)(सुबह|दोपहर|शाम|रात)\s+(?=\d)/g : /(?!)/, function (a, w, sp, w2) { return w === w2 || (w === "प्रातः" && w2 === "सुबह") || (w === "सायं" && w2 === "शाम") ? w + sp : a; })
      .replace(hi ? /(सुबह|दोपहर|शाम|रात)(\s+\d{1,2}(?::\d{2})?\s+से\s+)\1\s+(?=\d)/g : /(?!)/, "$1$2")
      .replace(/\s[-–—]\s/g, ", ").replace(/\s\/\s/g, ", ")
      .replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim()
      .replace(/([^।.!?,:;\n])\n/g, "$1" + (hi ? "।" : ".") + "\n");   /* a short pause at the end of every line */
  }
  /* the screen stays on while the AI is talking / listening (a phone that locks itself would stop the voice) */
  function aiWake(on) {
    try {
      if (on) { if (!aiState.wake && navigator.wakeLock && document.visibilityState === "visible") navigator.wakeLock.request("screen").then(function (w) { aiState.wake = w; w.addEventListener("release", function () { if (aiState.wake === w) aiState.wake = null; }); }).catch(function () {}); }
      else if (aiState.wake) { var w = aiState.wake; aiState.wake = null; w.release().catch(function () {}); }
    } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" && (aiState.talk || aiState.saying != null)) aiWake(true); });
  function aiSpeak(txt, idx, done) {
    if (!aiTTS()) { if (done) done(); return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    var raw = String(txt || "").split(/\n\s*(स्रोत|Sources)\s*\/?/)[0], hi = /[\u0900-\u097F]/.test(raw), plain = aiSayable(raw, hi);
    if (!plain) { if (done) done(); return; }
    var want = hi ? "hi" : "en", vs = speechSynthesis.getVoices() || [];
    var v = vs.filter(function (x) { return /^hi/i.test(x.lang) && want === "hi"; })[0] || vs.filter(function (x) { return /^en-IN/i.test(x.lang) && want === "en"; })[0] || vs.filter(function (x) { return x.lang && x.lang.toLowerCase().indexOf(want) === 0; })[0] || null;
    /* short pieces: some browsers stop a long text after about 15 seconds */
    var parts = plain.replace(/([।.!?\n])\s+/g, "$1\u0000").split("\u0000").reduce(function (a, p) { p = p.trim(); if (!p) return a; if (a.length && (a[a.length - 1] + " " + p).length < 180) a[a.length - 1] += " " + p; else a.push(p); return a; }, []);
    var my = aiState.sayN = (aiState.sayN || 0) + 1;   /* a late "end" from an earlier, cancelled reading must not stop this one */
    aiState.saying = idx; aiDraw(); mantraHold(true); aiWake(true); if (aiState.talk) aiMicUi("talk");
    parts.forEach(function (p, k) {
      var u = new SpeechSynthesisUtterance(p); u.lang = v ? v.lang : (hi ? "hi-IN" : "en-IN"); if (v) u.voice = v; u.rate = 1;
      if (k === parts.length - 1) u.onend = u.onerror = function () { if (aiState.sayN === my && aiState.saying === idx) { aiState.saying = null; aiDraw(); if (done) done(); else mantraHold(false); if (!aiState.talk) aiWake(false); } };
      speechSynthesis.speak(u);
    });
  }
  function aiAsk(q, spoken) {
    q = String(q || "").trim(); var c = aiCfg();
    if (!q || aiState.busy || !c.on) return;
    aiHush(spoken);
    var h = aiHist(); h.push({ r: "u", t: q.slice(0, 500) }); aiState.busy = true; aiState.t0 = Date.now(); aiDraw(); aiSave();
    clearInterval(aiState.tick); aiState.tick = setInterval(function () { if (!aiState.busy) { clearInterval(aiState.tick); return; } var e = document.querySelector("#ai-log .ai-sec"); if (e) e.textContent = aiSecs(); }, 1000);
    /* only real questions and answers go back as the conversation (not "could not answer" / microphone messages) */
    var base = { q: q.slice(0, 500), lang: lang, vid: aiVid(), rid: Math.random().toString(36).slice(2, 10), dev: aiDev(), pg: location.pathname.split("/").pop() || "index.html", history: h.slice(0, -1).filter(function (m) { return m && !m.x; }).slice(-6) };
    /* Google's AI is sometimes busy and slow: if there is no answer in 10 seconds (or the first try failed), a second, lighter try
       goes out at once, and whichever answer comes first is shown */
    var settled = false, out = 0, bad = null, hedged = false, tms = [], hedgeT = 0;
    function fin(j, er) {
      settled = true; clearTimeout(hedgeT); tms.forEach(clearTimeout);
      if (j && j.ok && j.answer) { h.push({ r: "a", t: String(j.answer), s: String(j.s || "") }); if (spoken && aiState.open && aiState.talk) { var k = h.length - 1; setTimeout(function () { aiSpeak(String(j.answer), k, function () { if (aiState.talk) setTimeout(aiListen, 350); else mantraHold(false); }); }, 50); } else mantraHold(false); }
      else {
        mantraHold(false); if (aiState.talk) setTimeout(function () { aiTalkEnd(); }, 0);
        /* a device opened with ?ai=test (the mandir's own testers) also sees why it failed, to send to whoever fixes it */
        var why = aiTester() ? " [" + (er ? (er.name === "AbortError" ? "60 सेकंड में जवाब नहीं आया (timeout)" : "वेब ऐप तक नहीं पहुँचा / जवाब JSON नहीं: " + String(er.message || er).slice(0, 120)) : String((j && (j.why || j.error)) || "?").slice(0, 300) + (j && j.v ? " · v" + j.v : "")) + "]" : "";
        h.push({ r: "a", x: 1, t: t(j && j.error === "limit" ? "ai.limit" : j && j.error === "visitor_limit" ? "ai.vlimit" : j && j.error === "off" ? "ai.off" : j && j.error === "busy" ? "ai.busy" : "ai.err") + why });
      }
      aiState.busy = false; aiSave(); aiDraw(); var i = document.getElementById("ai-q"); if (i && aiState.open) i.focus();
    }
    function go(fast) {
      out++; base.fast = fast ? 1 : 0;
      var ctl = window.AbortController ? new AbortController() : null, tm = ctl ? setTimeout(function () { ctl.abort(); }, 60000) : 0; tms.push(tm);
      fetch(c.url, { method: "POST", body: JSON.stringify(base), headers: { "Content-Type": "text/plain;charset=utf-8" }, signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (settled) return; if (j && j.ok && j.answer) fin(j); else if (j && /^(limit|visitor_limit|off|busy)$/.test(j.error)) fin(j); else bad = bad || j; })
        .catch(function (er) { if (!settled) bad = bad || { _er: er }; })
        .then(function () { out--; if (settled || out > 0) return; if (!hedged) { hedged = true; go(true); } else fin(bad && !bad._er ? bad : null, bad && bad._er); });
    }
    hedgeT = setTimeout(function () { if (!settled && !hedged) { hedged = true; go(true); } }, 8000);
    go(false);
  }
  /* 🎤 ask by speaking: the browser's own speech-to-text (Chrome, Edge, Safari; free, nothing extra loads).
     It always listens with "Hindi (India)" (hi-IN), on the Hindi and the English page alike: that listener also understands
     Hinglish and English sentences, so people can speak in any of them. The spoken words are sent as the question. */
  function aiSR() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
  /* mic button: "listen" (red, listening), "talk" (conversation on: thinking / reading the answer) or off */
  function aiMicUi(st) {
    var m = document.getElementById("ai-mic"), i = document.getElementById("ai-q");
    if (m) {
      m.classList.toggle("on", st === "listen"); m.classList.toggle("talk", st === "talk");
      m.setAttribute("aria-pressed", st ? "true" : "false");
      var lb = t(st ? "ai.talkstop" : "ai.mic"); m.setAttribute("aria-label", lb); m.title = lb;
    }
    if (i) i.placeholder = t(st === "listen" ? "ai.listen" : st === "talk" ? (aiState.saying != null ? "ai.talking" : "ai.typing") : "ai.ph");
  }
  /* 🎤 = a conversation: it listens, sends what was said, reads the answer aloud, then listens again by itself,
     until 🎤 is pressed again, the chat is closed, or nobody speaks twice in a row. */
  function aiMic() {
    var SR = aiSR(); if (!SR) return;
    if (aiState.talk) { aiTalkEnd(); return; }
    if (aiState.busy) return;
    if (aiTTS()) { try { speechSynthesis.getVoices(); speechSynthesis.speak(new SpeechSynthesisUtterance(" ")); } catch (e) {} }   /* phones (iPhone) allow the spoken answer later only after a tap like this */
    aiState.talk = true; aiState.miss = 0; aiHush(true); mantraHold(true); aiWake(true);
    aiListen();
  }
  function aiTalkEnd(msg) {
    aiState.talk = false;
    if (aiState.rec) { try { aiState.rec.abort(); } catch (e) {} aiState.rec = null; }
    aiHush(); aiMicUi(false); aiWake(false);
    if (msg) { aiHist().push({ r: "a", x: 1, t: msg }); aiSave(); }
    aiDraw();
  }
  function aiListen() {
    var SR = aiSR(); if (!SR || !aiState.talk || !aiState.open || aiState.rec) return;
    var rec = new SR(), got = "", heard = false, stopped = false; aiState.rec = rec;
    rec.lang = "hi-IN"; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    rec.onresult = function (e) {
      var txt = ""; for (var k = 0; k < e.results.length; k++) txt += e.results[k][0].transcript;
      heard = true; got = txt; var i = document.getElementById("ai-q"); if (i) i.value = txt;
    };
    rec.onerror = function (e) { if (e && e.error === "aborted") stopped = true; else if (e && e.error !== "no-speech") { heard = false; if (e.error === "not-allowed" || e.error === "service-not-allowed") aiState.miss = 9; } };
    rec.onend = function () {
      if (aiState.rec === rec) aiState.rec = null;
      var i = document.getElementById("ai-q");
      if (stopped || !aiState.open || !aiState.talk) return;   /* stopped / closed: nothing is sent */
      if (heard && got.trim()) {
        aiState.miss = 0; aiMicUi("talk");
        if (aiState.busy) { if (i) i.value = got; aiTalkEnd(); return; }   /* an answer is still coming: the words wait in the box */
        if (i) i.value = ""; aiAsk(got, true); if (!aiState.busy) aiTalkEnd(); return;   /* not sent (AI off / empty): do not stay in "talk" */
      }
      if (++aiState.miss < 2) { setTimeout(aiListen, 250); return; }   /* a short pause: listen once more */
      aiTalkEnd(t(aiState.miss > 2 ? "ai.micerr" : "ai.talkend"));
    };
    try { rec.start(); aiMicUi("listen"); } catch (e) { aiState.rec = null; aiTalkEnd(t("ai.micerr")); }
  }
  function aiOpen(on) {
    var p = document.getElementById("ai-panel"), b = document.getElementById("ai-btn"); if (!p || !b) return;
    aiState.open = on; p.hidden = !on; b.setAttribute("aria-expanded", on ? "true" : "false");
    document.documentElement.classList.toggle("ai-open", on);
    if (!on && (aiState.talk || aiState.rec)) aiTalkEnd();
    if (!on) aiHush();
    if (on) {
      aiDraw(); var i = document.getElementById("ai-q"); if (i) setTimeout(function () { i.focus(); }, 30);
      /* wake the Google script while the visitor is still typing, so the real answer comes faster */
      if (!aiState.woke) { aiState.woke = true; try { fetch(aiCfg().url + "?ping=1", { mode: "no-cors" }).catch(function () {}); } catch (e) {} }
    } else b.focus();
  }
  function aiBoot() {
    var c = aiCfg(), b = document.getElementById("ai-btn"), p = document.getElementById("ai-panel");
    if (!c.on) { if (b) b.remove(); if (p) p.remove(); return; }
    if (!b) {
      b = document.createElement("button"); b.type = "button"; b.id = "ai-btn"; b.className = "ai-btn"; b.setAttribute("aria-controls", "ai-panel"); b.setAttribute("aria-expanded", "false");
      b.addEventListener("click", function () { aiOpen(!aiState.open); });
      document.body.appendChild(b);
      p = document.createElement("div"); p.id = "ai-panel"; p.className = "ai-panel"; p.hidden = true; p.setAttribute("role", "dialog");
      document.body.appendChild(p);
      p.addEventListener("click", function (e) {
        var x = e.target.closest && e.target.closest("[data-ai]"); if (!x) return;
        var a = x.getAttribute("data-ai");
        if (a === "close") aiOpen(false);
        else if (a === "clear") { if (aiState.talk) aiTalkEnd(); aiHush(); aiState.hist = []; aiSave(); aiDraw(); }
        else if (a === "sug") { if (aiState.talk) aiTalkEnd(); aiAsk(x.textContent); }
        else if (a === "mic") aiMic();
        else if (a === "say") { var k = +x.getAttribute("data-i"), m = aiHist()[k], was = aiState.saying === k; if (aiState.talk) aiTalkEnd(); if (was) aiHush(); else if (m) aiSpeak(m.t, k); }   /* 🔊 during a conversation ends it (else its "listen again" would never come) */
      });
      p.addEventListener("submit", function (e) { e.preventDefault(); if (aiState.talk) aiTalkEnd(); var i = document.getElementById("ai-q"); var v = i.value; i.value = ""; aiAsk(v); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && aiState.open) aiOpen(false); });
    }
    /* words follow the language (drawn again on every render) */
    b.innerHTML = '<span aria-hidden="true">🙏</span> <b>' + esc(t("ai.btn")) + "</b>";
    b.setAttribute("aria-label", t("ai.btn"));
    p.setAttribute("aria-label", t("ai.title"));
    var oldQ = document.getElementById("ai-q"), typed = oldQ ? oldQ.value : "", hadFocus = oldQ && document.activeElement === oldQ;   /* a re-render (Sheet data arriving) keeps what was being typed */
    p.innerHTML = '<div class="ai-head"><b>' + esc(t("ai.title")) + '</b><span><button type="button" class="ai-x" data-ai="clear" title="' + esc(t("ai.clear")) + '" aria-label="' + esc(t("ai.clear")) + '">⟲</button><button type="button" class="ai-x" data-ai="close" aria-label="' + esc(t("ai.close")) + '">✕</button></span></div>' +
      '<div class="ai-log" id="ai-log" aria-live="polite"></div>' +
      '<div class="ai-sug" id="ai-sug">' + ["ai.s1", "ai.s2", "ai.s3", "ai.s4"].map(function (k) { return '<button type="button" data-ai="sug">' + esc(t(k)) + "</button>"; }).join("") + "</div>" +
      '<form class="ai-form" autocomplete="off"><input id="ai-q" maxlength="500" placeholder="' + esc(t("ai.ph")) + '" aria-label="' + esc(t("ai.ph")) + '">' +
      (aiSR() ? '<button type="button" class="ai-mic" id="ai-mic" data-ai="mic" aria-pressed="false" title="' + esc(t("ai.mic")) + '" aria-label="' + esc(t("ai.mic")) + '"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>' : "") +
      '<button type="submit" aria-label="' + esc(t("ai.send")) + '">➤</button></form>' +
      '<p class="ai-note">' + esc(t("ai.note")) + "</p>";
    var newQ = document.getElementById("ai-q"); if (newQ) { newQ.value = typed; if (hadFocus) newQ.focus(); }
    if (aiState.rec) aiMicUi("listen"); else if (aiState.talk) aiMicUi("talk");
    if (aiState.open) aiDraw();
  }

  /* ---------- notifications (OneSignal web push) ----------
     People can turn on notifications for new karyakram, yojana and sandesh. Sending is done from OneSignal's
     website or automatically by GitHub (see README). Nothing loads until SITE.notify.appId is filled in.
     The OneSignal script loads only when needed (button pressed, or notifications already allowed), so pages stay fast. */
  function notifyCfg() {
    var n = S.notify && typeof S.notify === "object" ? S.notify : {};
    return { appId: String(n.appId || "").trim(), safariWebId: String(n.safariWebId || "").trim(), button: n.footerButton !== false, ask: n.askPopup !== false,
      askAfterDays: +n.askAfterDays > 0 ? +n.askAfterDays : 7, askDelay: n.askDelaySeconds != null && +n.askDelaySeconds >= 0 ? +n.askDelaySeconds : 8 };
  }
  function pushSupported() { return "Notification" in window && "serviceWorker" in navigator && "PushManager" in window; }
  function notifyPerm() { return "Notification" in window ? Notification.permission : "default"; }
  var osState = { loading: null, ready: false, on: false };
  function swBase() { var u = new URL("sw.js", location.href); return { path: u.pathname.replace(/^\//, ""), scope: u.pathname.replace(/sw\.js$/, "") }; }
  function loadOneSignal() {
    if (osState.loading) return osState.loading;
    var cfg = notifyCfg();
    osState.loading = new Promise(function (resolve, reject) {
      if (!cfg.appId || !pushSupported()) { reject(new Error("off")); return; }
      window.OneSignalDeferred = window.OneSignalDeferred || [];
      window.OneSignalDeferred.push(function (OneSignal) {
        var b = swBase();
        var opts = { appId: cfg.appId, serviceWorkerPath: b.path, serviceWorkerParam: { scope: b.scope }, allowLocalhostAsSecureOrigin: true };
        if (cfg.safariWebId) opts.safari_web_id = cfg.safariWebId;
        return OneSignal.init(opts)
          .then(function () {
            try { OneSignal.User.setLanguage(lang === "en" ? "en" : "hi"); } catch (e) {}
            osState.ready = true; osState.on = !!(OneSignal.User.PushSubscription.optedIn && notifyPerm() === "granted");
            try { OneSignal.User.PushSubscription.addEventListener("change", function () { osState.on = !!(OneSignal.User.PushSubscription.optedIn && notifyPerm() === "granted"); refreshNotify(); }); } catch (e) {}
            refreshNotify(); resolve(OneSignal);
          }, reject);
      });
      var sc = document.createElement("script"); sc.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js"; sc.defer = true;
      sc.onerror = function () { reject(new Error("load")); }; document.head.appendChild(sc);
    });
    osState.loading.catch(function () { osState.loading = null; });
    return osState.loading;
  }
  function notifyOn() { return osState.ready ? osState.on : notifyPerm() === "granted" && lsGet("nemi-notify-on") === "1"; }
  function refreshNotify() {
    if (osState.ready && window.OneSignal && window.OneSignal.User) { try { window.OneSignal.User.setLanguage(lang === "en" ? "en" : "hi"); } catch (e) {} }
    var cfg = notifyCfg(), show = !!cfg.appId && cfg.button && (pushSupported() || isIOS());
    $$(".notify-foot").forEach(function (b) {
      b.hidden = !show; if (!show) return;
      var on = notifyOn(); b.classList.toggle("is-on", on);
      b.textContent = (on ? "🔔 " : "🔕 ") + t(on ? "nt.on" : "nt.btn");
    });
  }
  function notifySubscribe() {
    if (!pushSupported()) {   /* iPhone in Safari: notifications work only inside the added app */
      appBox('<h3 id="app-gh">' + esc(t("nt.ios.h")) + "</h3><p>" + esc(t("nt.ios.p")) + '</p><div class="app-acts"><button type="button" class="btn btn-line" data-act="how">' + esc(t("app.btn")) + '</button><button type="button" class="app-hide" data-act="close">' + esc(t("app.close")) + "</button></div>", false);
      return;
    }
    if (notifyPerm() === "denied") {
      appBox('<h3 id="app-gh">' + esc(t("nt.blocked.h")) + "</h3><p>" + esc(t("nt.blocked.p")) + '</p><button type="button" class="btn btn-line" data-act="close">' + esc(t("app.close")) + "</button>", false);
      return;
    }
    /* the browser's own "Allow" question must come straight from the tap, so it is asked first; OneSignal loads after */
    var ask = notifyPerm() === "granted" ? Promise.resolve("granted") : new Promise(function (res) { var r = Notification.requestPermission(res); if (r && r.then) r.then(res); });
    ask.then(function (p) {
      if (p !== "granted") { refreshNotify(); return; }
      return loadOneSignal().then(function (OneSignal) { return Promise.resolve(OneSignal.User.PushSubscription.optIn()).then(function () { return OneSignal; }); }).then(function (OneSignal) {
        osState.on = notifyPerm() === "granted" && !!OneSignal.User.PushSubscription.optedIn;
        lsSet("nemi-notify-on", osState.on ? "1" : "0"); refreshNotify();
        if (osState.on) appBox('<h3 id="app-gh">' + esc(t("nt.done.h")) + "</h3><p>" + esc(t("nt.done.p")) + '</p><button type="button" class="btn btn-line" data-act="close">' + esc(t("app.close")) + "</button>", false);
      });
    }).catch(function () {
      appBox('<h3 id="app-gh">' + esc(t("nt.err.h")) + "</h3><p>" + esc(t("nt.err.p")) + '</p><button type="button" class="btn btn-line" data-act="close">' + esc(t("app.close")) + "</button>", false);
    });
  }
  function notifyOff() {
    loadOneSignal().then(function (OneSignal) { return OneSignal.User.PushSubscription.optOut(); })
      .then(function () { osState.on = false; lsSet("nemi-notify-on", "0"); refreshNotify(); }, function () {});
  }
  function notifyClick() {
    if (notifyOn()) {
      appBox('<h3 id="app-gh">' + esc(t("nt.on.h")) + "</h3><p>" + esc(t("nt.on.p")) + '</p><div class="app-acts"><button type="button" class="btn btn-line" data-act="close">' + esc(t("app.close")) + '</button><button type="button" class="app-hide" data-act="n-off">' + esc(t("nt.off")) + "</button></div>", false);
    } else notifySubscribe();
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".notify-foot")) notifyClick(); });
  /* keep an existing subscription in step (and send the visitor's language) without slowing the page */
  function notifyBoot() {
    var cfg = notifyCfg(); if (!cfg.appId || !pushSupported()) return;
    if (notifyPerm() === "granted" && lsGet("nemi-notify-on") !== "0") {   /* not after "Turn off" on this device */
      var go = function () { loadOneSignal().catch(function () {}); };
      if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2500);
    }
  }
  /* a gentle question (once in a while) for people who have not decided yet. Never in the same visit as the app pop-up. */
  var askTimer = 0;
  function scheduleNotifyAsk() {
    var cfg = notifyCfg();
    if (askTimer || !cfg.appId || !cfg.ask || !document.body.getAttribute("data-page")) return;
    if (!pushSupported() || notifyPerm() !== "default") return;
    if ((+lsGet("nemi-notify-snooze") || 0) > Date.now()) return;
    if (Date.now() - (+lsGet("nemi-notify-asked") || 0) < appCfg().gapMinutes * 60 * 1000) return;
    askTimer = setTimeout(function () {
      askTimer = 0;
      if (notifyPerm() !== "default" || document.getElementById("app-guide")) return;
      if (Date.now() - (+lsGet("nemi-app-offered") || 0) < appCfg().gapMinutes * 60 * 1000 && !isStandalone()) return;
      lsSet("nemi-notify-asked", String(Date.now()));
      appBox('<img class="app-ic" src="images/icon-192.png" alt="" width="56" height="56"><h3 id="app-gh">' + esc(t("nt.ask.h")) + "</h3><p>" + esc(t("nt.ask.p")) +
        '</p><div class="app-acts"><button type="button" class="btn btn-line" data-act="n-yes">' + esc(t("nt.yes")) + '</button></div><div class="app-acts app-sub"><button type="button" class="app-hide" data-act="n-later">' + esc(t("app.hide")) + "</button></div>", false, "n-later");
    }, (cfg.askDelay + (document.getElementById("app-guide") ? 6 : 0)) * 1000);
  }
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    /* OneSignal registers the same sw.js with "?appId=..." added. If our sw.js is already registered (with or without
       that), leave it alone: registering it again under the other address would reinstall it on every page.
       The browser still checks sw.js for updates by itself. */
    window.addEventListener("load", function () {
      var reg = function () { navigator.serviceWorker.register("sw.js").catch(function () {}); };
      navigator.serviceWorker.getRegistration().then(function (r) {
        var w = r && (r.active || r.waiting || r.installing);
        if (!(w && /\/sw\.js(\?|$)/.test(w.scriptURL))) reg();
      }, reg);
    });
  }
  /* Background animations (rotating mandalas, glow) pause while their area is off the screen or the app is in the background,
     so the phone does not keep drawing what nobody sees. Nothing changes in how they look. */
  var animIO = null;
  function watchAnimations() {
    if (!("IntersectionObserver" in window)) return;
    if (!animIO) animIO = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("anim-off", !e.isIntersecting); }); }, { rootMargin: "80px" });
    $$(".hero2, .page-head, footer.site").forEach(function (el) { if (!el.__animWatched) { el.__animWatched = true; animIO.observe(el); } });
  }
  document.addEventListener("visibilitychange", function () { document.documentElement.classList.toggle("anim-hidden", document.hidden); });
  /* App opening animation: when the site is opened from the home-screen icon (installed app), the mandir logo
     appears with a soft golden glow and the page fades in (once per app opening). Switch off: SITE.appIntro = false. */
  function appIntro() {   /* called after csFromCache(), so the Sheet's app_intro setting counts */
    var h = document.documentElement;
    if (!h.classList.contains("app-intro")) return;
    if (S.appIntro === false) { h.classList.remove("app-intro"); return; }
    try { sessionStorage.setItem("nemi-intro", "1"); } catch (e) {}
    /* opened from a notification (link ends with ?src=notify): the animation plays; then the mark is taken off the address */
    if (/[?&]src=notify/.test(location.search) && history.replaceState) {
      try { history.replaceState(null, "", location.pathname + location.search.replace(/([?&])src=notify(&|$)/, function (m, a, b) { return b ? a : ""; }).replace(/\?$/, "") + location.hash); } catch (e) {}
    }
    setTimeout(function () { h.classList.remove("app-intro"); }, 1700);
  }

  /* ---------- website content from the Google Sheet (README part 5.37) ----------
     Tabs of the same Sheet as the Daan lists: Karyakram, Dainik Karyakram, Mandir Samay, Suchnayein, Yojanayein,
     Top Banner, Team, Niyamit Daan, Hamare Baare Mein, Kaise Pahunchein, Timeline, Aas-Paas, Jain Calendar. Their "Publish to web" CSV links go in window.SHEETS (data.js).
     - What is written in data.js still shows; a Sheet row with the same id as a data.js card replaces it.
     - hidden = yes hides a row, pinned = yes puts it on the Home page. Delete a row to remove it.
     - Hindi and English columns: if only one is filled, that one shows in both languages.
     - The last copy read is saved in the browser, so pages open at once (and when Google cannot be reached);
       the fresh copy is read in the background and the page is redrawn only if something changed. */
  var CS_TABS = {   /* tab key in window.SHEETS : pages that need it */
    banner: "*", samay: "home visit daily", dainik: "daily", karyakram: "home karyakram daily",
    suchnayein: "home announcements", yojana: "home yojana", team: "team", niyamitDaan: "daan",
    about: "about", howto: "visit", timeline: "timeline", nearby: "nearby", calendar: "calendar daily",
    settings: "*", daanDetails: "daan", niyam: "visit", suvidha: "home visit suvidha", gallery: "home gallery activity"
  };
  /* website settings that the Sheet's "Website Settings" tab may change (a copy of data.js is kept to start from each time) */
  var CS_SET_KEYS = ["social", "phone", "whatsapp", "email", "addressLines", "mapLink", "mapEmbed", "heroLine", "heroInvocation", "tagline", "heroPetals", "heroButtons",
    "hideMenu", "hideHome", "hideVisitTabs", "dharmshalaSoon", "appIntro", "wow", "appInstall", "notify", "slideshow", "audio", "albumOrder", "karyakramPastDays",
    "bhaktamarKaryakram", "bhaktamarTime", "youtubeChannelId", "ai"];
  var CS_BASE = null, csRows = {}, hashMissed = false;
  function csClone(v) { try { return JSON.parse(JSON.stringify(v)); } catch (e) { return v; } }
  function csBase() {
    if (!CS_BASE) CS_BASE = { EVENTS: csClone(window.EVENTS || []), ANNOUNCEMENTS: csClone(window.ANNOUNCEMENTS || []), YOJANA: csClone(window.YOJANA || []),
      DAILY: csClone(window.DAILY || []), TEAM: csClone(window.TEAM || []), RECURRING: csClone(window.RECURRING || []),
      BANNER: csClone(window.BANNER || {}), ABOUT: csClone(window.ABOUT || []), HOWTO: csClone(window.HOWTO || []), TIMELINE: csClone(window.TIMELINE || []),
      NEARBY: csClone(window.NEARBY || []), CALENDAR: csClone(window.CALENDAR || []).concat(jpEvents()), DAAN: csClone(window.DAAN || {}), TRUST: csClone(window.TRUST || {}),
      NIYAM: csClone(window.MANDIR_NIYAM || window.DRESSCODE || {}), SUVIDHA: csClone(window.SUVIDHA || []), GALLERY: csClone(window.GALLERY || {}),
      SET: (function () { var o = {}; CS_SET_KEYS.forEach(function (k) { o[k] = csClone(S[k]); }); return o; })(), timings: csClone(S.timings || null), timingsNote: csClone(S.timingsNote || null), showTimings: S.showTimings };
    return CS_BASE;
  }
  function csClean(v) { return String(v == null ? "" : v).replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").replace(/\r/g, "").trim(); }
  function csYes(v) { return /^(yes|y|haan|han|ha|true|1|✓|✔|हाँ|हां|हा)$/i.test(csClean(v)); }
  function csNo(v) { return /^(no|n|nahi|nahin|false|0|नहीं|ना)$/i.test(csClean(v)); }
  function csTx(r, base) {   /* { hi, en } from base_hi / base_en; one filled = shown in both */
    var hi = csClean(r[base + "_hi"]), en = csClean(r[base + "_en"]), one = csClean(r[base]);
    if (!hi && !en) hi = en = one;
    if (!hi) hi = en; if (!en) en = hi;
    return { hi: hi, en: en };
  }
  function csHas(o) { return !!(o && (o.hi || o.en)); }
  function csLines(r, base) {   /* a cell with one point per line (Alt+Enter) -> [{hi,en}, ...] */
    var hi = csClean(r[base + "_hi"]).split(/\n+/).map(csClean).filter(Boolean), en = csClean(r[base + "_en"]).split(/\n+/).map(csClean).filter(Boolean), out = [];
    for (var i = 0; i < Math.max(hi.length, en.length); i++) out.push({ hi: hi[i] || en[i] || "", en: en[i] || hi[i] || "" });
    return out;
  }
  /* a date written in the Sheet: 2026-11-09, 09-11-2026, 09/11/2026, 9 Nov 2026, 9 नवंबर 2026 */
  function csDate(v) {
    v = csClean(v); var d = normDate(v), mt;
    if (d) return d;
    if ((mt = v.match(/^(\d{1,2})\s*[ -]?\s*([^\s\d,.-]+)[\s,.-]*(\d{4})$/))) { var m = monthNum(mt[2]); if (m) return normDate(mt[3] + "-" + m + "-" + mt[1]); }
    return "";
  }
  /* a time written in the Sheet: 06:30, 6:30, 6.30, 6:30:00 (Google's own time format), 7:00 AM, 7:30 pm -> "HH:MM" (or "" if not a time) */
  function csTime(v) {
    var mt = csClean(v).toLowerCase().replace(/\./g, ":").match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm|a\.m|p\.m)?$/);
    if (!mt) return "";
    var h = +mt[1], m = +mt[2];
    if (mt[3]) { if (h < 1 || h > 12) return ""; h = h % 12 + (mt[3].charAt(0) === "p" ? 12 : 0); }
    return h < 24 && m < 60 ? pad2(h) + ":" + pad2(m) : "";
  }
  function csList(v) { return csClean(v).split(/[,\n]+/).map(csClean).filter(Boolean); }
  function csImg1(v) { var l = csList(v); return csImg(l[l.length - 1] || ""); }   /* a one-photo cell: if two paths were written by mistake, the last (newest) one is used */
  function csImg(v) { v = csClean(v); return !v || /^(https?:)?\/\//i.test(v) || v.indexOf("/") >= 0 ? v : "images/" + v; }
  function csNum(v) { v = csClean(v).replace(/[₹,\s]|\/-$/g, ""); return v === "" ? "" : (isNaN(+v) ? csClean(v) : +v); }
  /* rows of a key / value tab (Mandir Samay, Top Banner) -> { key: value } */
  function csKV(rows) { var o = {}; (rows || []).forEach(function (r) { var k = csClean(r.key || r.kya || r.setting).toLowerCase(); if (k) o[k] = csClean(r.value || r.mulya || r.samay); }); return o; }
  /* merge data.js cards with Sheet rows: same id = the Sheet row replaces the card (hidden = yes hides it) */
  function csMerge(base, rows) {
    var out = base.slice(), idx = {};
    out.forEach(function (x, i) { if (x && x.id) idx[x.id] = i; });
    rows.forEach(function (x) { if (x.id && idx[x.id] != null) out[idx[x.id]] = x; else out.push(x); });
    return out;
  }
  /* Jain Calendar tab over the calculated calendar: a row with the same id (or the same date and name) changes only what
     it fills (hidden = yes hides it); any other row is a new item */
  function csCalMerge(base, rows) {
    var out = base.map(csClone), byId = {}, byDT = {};
    out.forEach(function (x, i) { var tt = x.title || {}; if (x.id) byId[x.id] = i; if (tt.hi) byDT[x.date + "|" + tt.hi] = i; if (tt.en) byDT[x.date + "|" + tt.en] = i; if (x.calc && x.type === "tithi" && byDT[x.date + "|~tithi"] == null) byDT[x.date + "|~tithi"] = i; });
    rows.forEach(function (r) {
      var i = r.id && byId[r.id] != null ? byId[r.id] : (r.date && r.title.hi && byDT[r.date + "|" + r.title.hi] != null ? byDT[r.date + "|" + r.title.hi] : (r.date && r.title.en ? byDT[r.date + "|" + r.title.en] : null));
      if (i == null && r.date && r.type === "tithi") i = byDT[r.date + "|~tithi"];   /* an old hand-typed ashtami / chaturdashi row = the calculated one */
      if (i == null) { if (r.date && csHas(r.title)) { r.type = r.type || "other"; out.push(r); } return; }
      var x = out[i];
      if (r.hidden) x.hidden = true;
      if (r.date) x.date = r.date;
      if (r.type) x.type = r.type;
      if (csHas(r.title)) x.title = r.title;
      if (csHas(r.note)) x.note = r.note;
      x.fromSheet = true;
    });
    return out;
  }
  var CS_MAP = {
    karyakram: function (rows) {
      return rows.map(function (r) {
        var d = csDate(r.date), e = { id: csClean(r.id), hidden: csYes(r.hidden), pinned: csYes(r.pinned), date: d, endDate: csDate(r.end_date) || "",
          time: csTx(r, "time"), place: csTx(r, "place"), type: csTx(r, "type"), title: csTx(r, "title"), text: csTx(r, "text"), image: csImg1(r.image), fromSheet: true };
        if (!e.endDate) delete e.endDate;
        return d && csHas(e.title) ? e : null;
      }).filter(Boolean);
    },
    suchnayein: function (rows) {
      return rows.map(function (r) {
        var a = { id: csClean(r.id), hidden: csYes(r.hidden), pinned: csYes(r.pinned), date: csDate(r.date), title: csTx(r, "title"), text: csTx(r, "text"), image: csImg1(r.image), fromSheet: true };
        return csHas(a.title) || csHas(a.text) ? a : null;
      }).filter(Boolean);
    },
    yojana: function (rows) {
      return rows.map(function (r) {
        var st = csClean(r.status).toLowerCase();
        st = /^(soon|jald|जल्द|baad)/.test(st) ? "soon" : /^(done|poor|पूर्ण|पूरी|complete)/.test(st) ? "done" : "active";
        var y = { id: csClean(r.id), hidden: csYes(r.hidden), pinned: csYes(r.pinned), status: st, title: csTx(r, "title"), short: csTx(r, "short"), summary: csTx(r, "summary"),
          details: csLines(r, "details"), target: csClean(r.target), raised: csClean(r.raised), photos: csList(r.photos).map(csImg), formUrl: csClean(r.form_url), fromSheet: true };
        return csHas(y.title) ? y : null;
      }).filter(Boolean);
    },
    dainik: function (rows) {
      return rows.map(function (r) {
        var at = csClean(r.at).toLowerCase(), tm = csTime(r.time), d = { hidden: csYes(r.hidden), icon: csClean(r.icon), title: csTx(r, "title"), text: csTx(r, "text") };
        if (/^(open|abhishek|aarti|close)$/.test(at)) d.at = at; else if (tm) d.time = tm; else return null;
        return csHas(d.title) ? d : null;
      }).filter(Boolean);
    },
    team: function (rows) {
      var groups = [], byName = {};
      rows.forEach(function (r) {
        var g = csTx(r, "group"), key = (g.hi || g.en).toLowerCase(); if (!key) return;
        var m = { hidden: csYes(r.hidden), name: csTx(r, "name"), role: csTx(r, "role"), phone: csClean(r.phone), photo: csImg1(r.photo) };
        if (!csHas(m.name)) return;
        if (!byName[key]) { byName[key] = { group: g, members: [], fromSheet: true }; groups.push(byName[key]); }
        if (!m.hidden) byName[key].members.push(m);
      });
      return groups.filter(function (g) { return g.members.length; });
    },
    niyamitDaan: function (rows) {
      return rows.map(function (r) {
        var c = [];
        [1, 2].forEach(function (n) { var nm = csTx(r, "contact" + n + "_name"), ph = csClean(r["contact" + n + "_phone"]); if (csHas(nm) || ph) c.push({ name: nm, phone: ph }); });
        var x = { id: csClean(r.id), hidden: csYes(r.hidden), title: csTx(r, "title"), amount: csNum(r.amount), when: csTx(r, "when"), text: csTx(r, "text"), how: csTx(r, "how"), contacts: c, fromSheet: true };
        return csHas(x.title) ? x : null;
      }).filter(Boolean);
    },
    /* Hamare Baare Mein: one row = one paragraph (type empty / para) or one point (type = point) of a section.
       Rows with the same section_id make one section; section_id left empty = same section as the row above (or, if the row has a new title, a new section). */
    about: function (rows) {
      var secs = [], byId = {}, last = "";
      rows.forEach(function (r) {
        var t0 = csTx(r, "title"), id = csClean(r.section_id || r.id);
        if (!id && csHas(t0) && !(last && byId[last].title.en === t0.en)) id = t0.en.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, "-").replace(/^-|-$/g, "");   /* no section_id but a new title = a new section */
        id = id || last; if (!id) return; last = id;
        var s = byId[id];
        if (!s) { s = byId[id] = { id: id, title: { hi: "", en: "" }, paragraphs: [], list: [], fromSheet: true }; secs.push(s); }
        var ti = csTx(r, "title"); if (!csHas(s.title) && csHas(ti)) s.title = ti;
        var tx = csTx(r, "text"); if (csYes(r.hidden) || !csHas(tx)) return;
        (/^(point|list|bullet|बिंदु|पॉइंट)/i.test(csClean(r.type)) ? s.list : s.paragraphs).push(tx);
      });
      var old = {}; (csBase().ABOUT || []).forEach(function (b) { if (b && b.id) old[b.id] = b; });   /* same id as a data.js section, title left empty = keeps that title */
      secs.forEach(function (s) { if (!s.list.length) delete s.list; if (!csHas(s.title) && old[s.id] && csHas(old[s.id].title)) s.title = old[s.id].title; if (!csHas(s.title) || (!s.paragraphs.length && !s.list)) s.hidden = true; });
      return secs;
    },
    howto: function (rows) {
      return rows.map(function (r) {
        var h = { id: csClean(r.id), hidden: csYes(r.hidden), title: csTx(r, "title"), text: csTx(r, "text"), fromSheet: true };
        return csHas(h.title) || csHas(h.text) || (h.id && h.hidden) ? h : null;   /* id + hidden = yes alone hides that data.js card */
      }).filter(Boolean);
    },
    timeline: function (rows) {
      return rows.map(function (r) {
        var x = { id: csClean(r.id), hidden: csYes(r.hidden), year: csClean(r.year), when: csTx(r, "when"), title: csTx(r, "title"), text: csTx(r, "text"),
          photos: csList(r.photos).map(csImg), hidePhoto: csYes(r.hide_photo), fromSheet: true };
        return x.year || csHas(x.title) || (x.id && x.hidden) ? x : null;
      }).filter(Boolean);
    },
    calendar: function (rows) {
      return rows.map(function (r) {
        var ty = csClean(r.type).toLowerCase();
        ty = /^(kalyan|कल्याण)/.test(ty) ? "kalyanak" : /^(parv|पर्व)/.test(ty) ? "parv" : /^(tithi|तिथि)/.test(ty) ? "tithi" : /^(vrat|व्रत)/.test(ty) ? "vrat" : ty ? "other" : "";
        var c = { id: csClean(r.id), hidden: csYes(r.hidden), date: csDate(r.date), type: ty, title: csTx(r, "title"), note: csTx(r, "note"), fromSheet: true };
        if (/^SAMPLE/i.test(c.title.hi || "") || /^SAMPLE/i.test(c.title.en || "")) return null;   /* the Sheet's example row */
        return c.date || c.id ? c : null;
      }).filter(Boolean);
    },
    /* Aas-Paas: one row = one card. group_id puts it in a tab (button); group_id left empty = same tab as the row above.
       The tab's name / icon / intro are read from the first row of that tab that has them. */
    niyam: function (rows, base) {
      var out = { intro: csClone(base.intro || { hi: "", en: "" }), list: [] }, got = false;
      rows.forEach(function (r) {
        var x = csTx(r, "text"); if (!csHas(x)) return;
        if (/^(intro|upar|ऊपर)/i.test(csClean(r.type))) { if (!csYes(r.hidden)) out.intro = x; got = true; return; }
        got = true; if (!csYes(r.hidden)) out.list.push(x);
      });
      if (!out.list.length && !rows.some(function (r) { return csHas(csTx(r, "text")) && !/^(intro|upar|ऊपर)/i.test(csClean(r.type)); })) out.list = csClone(base.list || []);
      return got ? out : csClone(base);
    },
    suvidha: function (rows) {
      return rows.map(function (r) {
        var c = [];
        [1, 2].forEach(function (n) { var nm = csTx(r, "contact" + n + "_name"), ph = csClean(r["contact" + n + "_phone"]); if (csHas(nm) || ph) c.push({ name: nm, role: csTx(r, "contact" + n + "_role"), phone: ph }); });
        var x = { id: csClean(r.id), hidden: csYes(r.hidden), pinned: csYes(r.pinned), icon: csClean(r.icon), title: csTx(r, "title"), short: csTx(r, "short"),
          paragraphs: csLines(r, "text"), info: csInfo(r), list: csLines(r, "points"), contactNote: csTx(r, "contact_note"), contacts: c, fromSheet: true };
        return csHas(x.title) ? x : (x.id && x.hidden ? x : null);
      }).filter(Boolean);
    },
    /* Gallery: one row = one album. kind = photos / videos. folder = images/gallery/<name> (just the name is enough).
       videos: one video per line: "YouTube link | हिंदी नाम | English name" */
    gallery: function (rows) {
      var out = { photos: [], videos: [] };
      rows.forEach(function (r) {
        var kind = /^(v|वी)/i.test(csClean(r.kind)) ? "videos" : "photos";
        var a = { id: csClean(r.id), hidden: csYes(r.hidden), date: csDate(r.date) || csClean(r.date), title: csTx(r, "title"), description: csTx(r, "description"),
          folder: csGalleryFolder(r.folder), parent: csClean(r.parent), fromSheet: true };
        if (!a.parent) delete a.parent;
        var cv = csClean(r.cover); if (cv) a.cover = /^(https?:)?\/\//i.test(cv) || cv.indexOf("/") >= 0 ? cv : (a.folder ? a.folder + "/" + cv : csImg(cv));
        var fl = csList(r.files); if (fl.length) a.files = fl;
        if (kind === "videos") {
          a.items = csClean(r.videos).split(/\n+/).map(function (line) {
            var p = line.split("|").map(csClean); if (!p[0]) return null;
            var ttl = { hi: p[1] || p[2] || "", en: p[2] || p[1] || "" };
            return /^https?:/i.test(p[0]) ? { youtube: p[0], title: ttl } : { file: p[0], title: ttl };
          }).filter(Boolean);
          if (!a.folder) delete a.folder;
        }
        if (!a.id || (!csHas(a.title) && !a.hidden)) return;
        out[kind].push(a);
      });
      return out;
    },
    nearby: function (rows) {
      var gs = [], byId = {}, last = "";
      rows.forEach(function (r) {
        var gt = csTx(r, "group"), id = csClean(r.group_id).toLowerCase().replace(/\s+/g, "-") || (csHas(gt) ? "" : last);
        if (!id && csHas(gt)) id = (gt.en || gt.hi).toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, "-").replace(/^-|-$/g, "");
        if (!id) return; last = id;
        var g = byId[id];
        if (!g) { g = byId[id] = { id: id, icon: "", title: { hi: "", en: "" }, intro: { hi: "", en: "" }, items: [], fromSheet: true }; gs.push(g); }
        if (!g.icon && csClean(r.group_icon)) g.icon = csClean(r.group_icon);
        if (!csHas(g.title) && csHas(gt)) g.title = gt;
        var gi = csTx(r, "group_intro"); if (!csHas(g.intro) && csHas(gi)) g.intro = gi;
        var mp = csClean(r.map_link || r.map), it = { hidden: csYes(r.hidden), name: csTx(r, "name"), distance: csTx(r, "distance"), address: csTx(r, "address"), text: csTx(r, "text"),
          phone: csClean(r.phone), photos: csList(r.photos).map(csImg), hidePhoto: csYes(r.hide_photo) };
        if (/^https?:\/\//i.test(mp)) it.mapLink = mp; else if (mp) it.mapQuery = mp;
        if (csHas(it.name) && !it.hidden) g.items.push(it);
      });
      return gs;
    }
  };
  /* key / value tabs (Website Settings, Daan Details): an empty value = keep what data.js says; "-" = make it empty */
  function csVal(kv, k) { return Object.prototype.hasOwnProperty.call(kv, k) && kv[k] !== "" ? (kv[k] === "-" ? "" : kv[k]) : null; }
  function csTxKV(kv, base, old) {   /* { hi, en } from base_hi / base_en; null if neither row is filled */
    var hi = csVal(kv, base + "_hi"), en = csVal(kv, base + "_en");
    if (hi == null && en == null) return null;
    old = old && typeof old === "object" ? old : { hi: old || "", en: old || "" };
    hi = hi == null ? (en || old.hi || "") : hi; en = en == null ? (hi || old.en || "") : en;
    return { hi: hi, en: en };
  }
  function csFlag(kv, k) { var v = csVal(kv, k); return v == null ? null : csYes(v) ? true : csNo(v) ? false : null; }
  function csCount(kv, k) { var v = csVal(kv, k); return v == null || v === "" || isNaN(+v) ? null : +v; }
  function csNames(kv, k) { var v = csVal(kv, k); return v == null ? null : v.split(/[,\n]+/).map(function (x) { return csClean(x).toLowerCase(); }).filter(Boolean); }
  /* "Website Settings" tab -> S (SITE). Every row is optional. */
  function csSettings(kv) {
    var v, f, n, t2;
    var soc = csClone(S.social || {}) || {};
    [["whatsapp_group", "whatsappGroup"], ["facebook", "facebook"], ["instagram", "instagram"], ["youtube", "youtube"]].forEach(function (x) { v = csVal(kv, x[0]); if (v != null) soc[x[1]] = v; });
    S.social = soc;
    ["phone", "whatsapp", "email"].forEach(function (k) { v = csVal(kv, k); if (v != null) S[k] = v; });
    var ah = csVal(kv, "address_hi"), ae = csVal(kv, "address_en");
    if (ah != null || ae != null) {
      var lh = String(ah == null ? "" : ah).split(/\n+/).map(csClean).filter(Boolean), le = String(ae == null ? "" : ae).split(/\n+/).map(csClean).filter(Boolean), al = [];
      for (var i = 0; i < Math.max(lh.length, le.length); i++) al.push({ hi: lh[i] || le[i] || "", en: le[i] || lh[i] || "" });
      S.addressLines = al;
    }
    v = csVal(kv, "map_link"); if (v != null) S.mapLink = v;
    v = csVal(kv, "map_embed"); if (v != null) S.mapEmbed = v;
    if ((t2 = csTxKV(kv, "hero_line", S.heroLine))) S.heroLine = t2;
    if ((t2 = csTxKV(kv, "hero_invocation", S.heroInvocation))) S.heroInvocation = t2;   /* "-" in both = { hi: "", en: "" } = the line is hidden ("" would bring back the default) */
    if ((t2 = csTxKV(kv, "tagline", S.tagline))) S.tagline = t2;
    if ((f = csFlag(kv, "hero_petals")) != null) S.heroPetals = f;
    var hb = csClone(S.heroButtons || []) || [];
    [1, 2].forEach(function (k) {
      var b = hb[k - 1] || { href: "", label: { hi: "", en: "" }, style: k === 1 ? "gold" : "ghost" }, ch = false;
      if ((t2 = csTxKV(kv, "hero_button" + k + "_text", b.label))) { b.label = t2; ch = true; }
      v = csVal(kv, "hero_button" + k + "_link"); if (v != null) { b.href = v; ch = true; }
      if (ch) hb[k - 1] = b;
    });
    S.heroButtons = hb.filter(Boolean);
    if ((n = csNames(kv, "hide_menu"))) S.hideMenu = n;
    if ((n = csNames(kv, "hide_home"))) S.hideHome = n;
    if ((n = csNames(kv, "hide_visit_tabs"))) S.hideVisitTabs = n;
    if ((f = csFlag(kv, "dharmshala_soon")) != null) S.dharmshalaSoon = f;
    if ((f = csFlag(kv, "app_intro")) != null) S.appIntro = f;
    var wo = csClone(S.wow) || {};
    if ((f = csFlag(kv, "wow_deep")) != null) wo.deep = f;
    if ((f = csFlag(kv, "wow_aarti")) != null) wo.aarti = f;
    if ((f = csFlag(kv, "wow_moon")) != null) wo.moon = f;
    if ((f = csFlag(kv, "wow_timeline_line")) != null) wo.timelineLine = f;
    if ((f = csFlag(kv, "wow_progress")) != null) wo.progress = f;
    if ((f = csFlag(kv, "wow_pages")) != null) wo.pages = f;
    if ((f = csFlag(kv, "wow_activity")) != null) wo.activity = f;
    S.wow = wo;
    var ai = S.appInstall === false ? { popup: false, footerButton: false } : (csClone(S.appInstall) || {});
    if ((f = csFlag(kv, "app_footer_button")) != null) ai.footerButton = f;
    if ((f = csFlag(kv, "app_popup")) != null) ai.popup = f;
    if ((n = csCount(kv, "app_popup_after_days")) != null) ai.popupAfterDays = n;
    if ((n = csCount(kv, "app_popup_delay_seconds")) != null) ai.popupDelaySeconds = n;
    if ((n = csCount(kv, "app_popup_gap_minutes")) != null) ai.popupGapMinutes = n;
    S.appInstall = ai;
    var nt = csClone(S.notify) || {};
    if ((f = csFlag(kv, "notify_footer_button")) != null) nt.footerButton = f;
    if ((f = csFlag(kv, "notify_ask_popup")) != null) nt.askPopup = f;
    if ((n = csCount(kv, "notify_ask_after_days")) != null) nt.askAfterDays = n;
    if ((n = csCount(kv, "notify_ask_delay_seconds")) != null) nt.askDelaySeconds = n;
    S.notify = nt;
    var ss = csClone(S.slideshow) || {};
    if ((f = csFlag(kv, "slideshow_show")) != null) ss.enabled = f;
    v = csVal(kv, "slideshow_album"); if (v != null) ss.source = v || "all";
    if ((f = csFlag(kv, "slideshow_shuffle")) != null) ss.shuffle = f;
    v = csVal(kv, "slideshow_count"); if (v != null) ss.count = /^(all|sab|सब)$/i.test(v) || v === "" ? "all" : (+v > 0 ? +v : ss.count);
    if ((n = csCount(kv, "slideshow_seconds")) != null && n > 0) ss.seconds = n;
    S.slideshow = ss;
    var au = csClone(S.audio) || {};
    if ((f = csFlag(kv, "audio_on")) != null) au.enabled = f;
    if ((n = csCount(kv, "audio_volume")) != null) au.volume = Math.max(0, Math.min(1, n > 1 ? n / 100 : n));
    S.audio = au;
    v = csVal(kv, "album_order"); if (v != null) S.albumOrder = /^(old|purani|पुरान)/i.test(v) ? "oldest" : "newest";
    v = csVal(kv, "karyakram_past_days"); if (v != null) S.karyakramPastDays = /^(year|saal|साल)$/i.test(v) || v === "" ? "year" : (isNaN(+v) ? "year" : +v);
    if ((f = csFlag(kv, "bhaktamar_on_karyakram")) != null) S.bhaktamarKaryakram = f;
    if ((t2 = csTxKV(kv, "bhaktamar_time", S.bhaktamarTime))) S.bhaktamarTime = t2;
    v = csVal(kv, "youtube_channel_id"); if (v != null) S.youtubeChannelId = v;
    var ai = csClone(S.ai) || {};
    if ((f = csFlag(kv, "ai_chat")) != null) ai.chat = f; else if (/^test$/i.test(csVal(kv, "ai_chat") || "")) ai.chat = "test";
    v = csVal(kv, "ai_chat_url"); if (v != null) ai.url = v;
    S.ai = ai;
  }
  /* "Daan Details" tab -> window.DAAN and window.TRUST */
  var CS_BANK = [["account_name", "खाते का नाम", "Account name", false], ["bank_name", "बैंक", "Bank", false], ["account_number", "खाता संख्या", "Account number", true],
    ["ifsc", "IFSC", "IFSC", true], ["branch", "शाखा", "Branch", false]];
  var CS_TRUST = [["trust_name", "ट्रस्ट का नाम", "Name of the trust"], ["registration_number", "रजिस्ट्रेशन नंबर", "Registration number"], ["pan", "PAN", "PAN"],
    ["80g_number", "80G नंबर", "80G number"], ["80g_valid_till", "80G की वैधता", "80G valid till"], ["12a_number", "12A नंबर", "12A number"]];
  function csDaan(kv, D, TR) {
    var f, v, t2;
    if ((f = csFlag(kv, "show")) != null) D.enabled = f;
    if ((t2 = csTxKV(kv, "intro", D.intro))) D.intro = t2;
    v = csVal(kv, "upi_id"); if (v != null) D.upiId = v;
    v = csVal(kv, "qr_image"); if (v != null) D.qrImage = csImg1(v);
    var old = D.bank || [];
    function oldVal(i) { var b = old.filter(function (x) { return L(x.label) === CS_BANK[i][1] || (x.label && x.label.en === CS_BANK[i][2]); })[0]; return b ? b.value : ""; }
    if (CS_BANK.some(function (b) { return csVal(kv, b[0]) != null; })) {
      D.bank = CS_BANK.map(function (b, i) { var x = csVal(kv, b[0]); return { label: { hi: b[1], en: b[2] }, value: x == null ? oldVal(i) : x, copy: b[3] }; });
    }
    if ((t2 = csTxKV(kv, "in_person", D.inPerson))) D.inPerson = t2;
    if ((t2 = csTxKV(kv, "note", D.note))) D.note = t2;
    if ((t2 = csTxKV(kv, "disclaimer", D.disclaimer))) D.disclaimer = t2;
    if ((f = csFlag(kv, "trust_show")) != null) TR.enabled = f;
    var ot = TR.items || [];
    if (CS_TRUST.some(function (b) { return csVal(kv, b[0]) != null; })) {
      TR.items = CS_TRUST.map(function (b) { var x = csVal(kv, b[0]), o = ot.filter(function (i) { return i.label && (i.label.en === b[2] || i.label.hi === b[1]); })[0]; return { label: { hi: b[1], en: b[2] }, value: x == null ? (o ? o.value : "") : x }; });
    }
    if ((t2 = csTxKV(kv, "trust_note", TR.note))) TR.note = t2;
  }
  /* "Suvidhayein" tab: info lines are "कूपन राशि: ₹100" (an emoji at the start becomes the small icon) */
  function csInfo(r) {
    var hi = csClean(r.info_hi).split(/\n+/).map(csClean).filter(Boolean), en = csClean(r.info_en).split(/\n+/).map(csClean).filter(Boolean), out = [];
    function split(line) {
      var icon = "", parts = line.split(" ");
      if (parts.length > 1 && !/[A-Za-z0-9\u0900-\u097F]/.test(parts[0])) { icon = parts[0]; line = parts.slice(1).join(" "); }
      var c = line.indexOf(":"); return { icon: icon, label: c >= 0 ? csClean(line.slice(0, c)) : "", value: c >= 0 ? csClean(line.slice(c + 1)) : line };
    }
    for (var i = 0; i < Math.max(hi.length, en.length); i++) {
      var a = split(hi[i] || en[i]), b = split(en[i] || hi[i]);
      out.push({ icon: a.icon || b.icon, label: { hi: a.label, en: b.label }, value: { hi: a.value, en: b.value } });
    }
    return out;
  }
  function csGalleryFolder(v) { v = csClean(v).replace(/^\.?\/+|\/+$/g, ""); return !v || /^images\//i.test(v) || /^https?:/i.test(v) ? v : "images/gallery/" + v; }
  /* Aas-Paas: a Sheet tab (group) with the same id as a data.js group takes its place; a tab with no visible card is hidden */
  function csNearby(base, groups) {
    if (base && !Array.isArray(base)) base = ["mandirs", "tirths"].map(function (k) { return { id: k, title: { hi: (UIX.hi || {})["nb." + k] || k, en: (UIX.en || {})["nb." + k] || k }, items: base[k] || [] }; });   /* old data.js format { mandirs: [], tirths: [] } */
    var out = Array.isArray(base) ? base.slice() : [], idx = {};
    out.forEach(function (g, i) { if (g && g.id) idx[g.id] = i; });
    groups.forEach(function (g) {
      var old = idx[g.id] != null ? out[idx[g.id]] : null;
      if (old) { if (!g.icon) g.icon = old.icon || ""; if (!csHas(g.title)) g.title = old.title; if (!csHas(g.intro)) g.intro = old.intro; }
      if (!g.items.length || !csHas(g.title)) g.hidden = true;
      if (old) out[idx[g.id]] = g; else out.push(g);
    });
    return out;
  }
  /* put Sheet content into window.* (the renderers read these), starting each time from the data.js copy */
  function csApply() {
    var B = csBase(), r = csRows, sh = window.SHEETS || {};
    function on(k) { return sh[k] && r[k]; }
    window.EVENTS = on("karyakram") ? csMerge(B.EVENTS, CS_MAP.karyakram(r.karyakram)) : csClone(B.EVENTS);
    window.ANNOUNCEMENTS = on("suchnayein") ? csMerge(B.ANNOUNCEMENTS, CS_MAP.suchnayein(r.suchnayein)) : csClone(B.ANNOUNCEMENTS);
    window.YOJANA = on("yojana") ? csMerge(B.YOJANA, CS_MAP.yojana(r.yojana)) : csClone(B.YOJANA);
    window.RECURRING = on("niyamitDaan") ? csMerge(B.RECURRING, CS_MAP.niyamitDaan(r.niyamitDaan)) : csClone(B.RECURRING);
    window.ABOUT = on("about") ? csMerge(B.ABOUT, CS_MAP.about(r.about)) : csClone(B.ABOUT);
    window.HOWTO = on("howto") ? csMerge(B.HOWTO, CS_MAP.howto(r.howto)) : csClone(B.HOWTO);
    window.TIMELINE = on("timeline") ? csMerge(B.TIMELINE, CS_MAP.timeline(r.timeline)) : csClone(B.TIMELINE);
    window.CALENDAR = on("calendar") ? csCalMerge(B.CALENDAR, CS_MAP.calendar(r.calendar)) : csClone(B.CALENDAR);
    window.NEARBY = on("nearby") ? csNearby(B.NEARBY, CS_MAP.nearby(r.nearby)) : csClone(B.NEARBY);
    CS_SET_KEYS.forEach(function (k) { S[k] = csClone(B.SET[k]); });
    if (on("settings")) csSettings(csKV(r.settings));
    if (window.LINKS && S.social) window.LINKS = S.social;
    var D = csClone(B.DAAN), TR = csClone(B.TRUST);
    if (on("daanDetails")) csDaan(csKV(r.daanDetails), D, TR);
    window.DAAN = D; window.TRUST = TR;
    window.MANDIR_NIYAM = on("niyam") ? CS_MAP.niyam(r.niyam, B.NIYAM) : csClone(B.NIYAM);
    window.SUVIDHA = on("suvidha") ? csMerge(B.SUVIDHA, CS_MAP.suvidha(r.suvidha)) : csClone(B.SUVIDHA);
    var G = csClone(B.GALLERY) || {};
    if (on("gallery")) { var sg = CS_MAP.gallery(r.gallery); G.photos = csMerge(G.photos || [], sg.photos); G.videos = csMerge(G.videos || [], sg.videos); }
    window.GALLERY = G;
    window.DAILY = on("dainik") ? csClone(B.DAILY).concat(CS_MAP.dainik(r.dainik)) : csClone(B.DAILY);
    if (on("team")) {
      var tg = csClone(B.TEAM), byName = {};
      tg.forEach(function (g) { ["hi", "en"].forEach(function (l) { var k = (typeof g.group === "string" ? g.group : (g.group && g.group[l]) || "").toLowerCase(); if (k && !byName[k]) byName[k] = g; }); });
      CS_MAP.team(r.team).forEach(function (g) { var k = (g.group.hi || "").toLowerCase(), k2 = (g.group.en || "").toLowerCase(), old = byName[k] || byName[k2];
        if (old && !old.hidden) old.members = (old.members || []).concat(g.members); else tg.push(g); });
      window.TEAM = tg;
    } else window.TEAM = csClone(B.TEAM);
    var bn = csClone(B.BANNER);
    if (on("banner")) {
      var kv = csKV(r.banner);
      if (kv.show != null && kv.show !== "") bn.enabled = !csNo(kv.show);
      var bt = csTx(kv, "text"), bl = csTx(kv, "link_text");
      if (csHas(bt)) bn.text = bt; if (csHas(bl)) bn.linkText = bl;
      if ("link" in kv) bn.link = kv.link;   /* the link row is there but empty = no button (as the Sheet says) */
    }
    window.BANNER = bn;
    S.timings = csClone(B.timings); S.timingsNote = csClone(B.timingsNote); S.showTimings = B.showTimings;
    if (on("samay")) {
      var sm = csKV(r.samay), T = S.timings || {}, ok = false;
      ["open", "abhishek", "aarti", "close"].forEach(function (k) { var v = csTime(sm[k]); if (v) { T[k] = v; ok = true; } });
      if (ok) S.timings = T;
      var nt = csTx(sm, "note"); if (csHas(nt)) S.timingsNote = nt;
      if (sm.show != null && sm.show !== "") S.showTimings = !csNo(sm.show);
    }
  }
  function csNeeded(k) { var p = CS_TABS[k]; return p === "*" || (" " + p + " ").indexOf(" " + page + " ") >= 0; }
  function csCacheKey(k) { return "nemi-cs:" + k + ":" + (window.SHEETS || {})[k]; }   /* a new link never shows the old link's saved copy */
  function csParse(txt) {
    if (!txt || /^\s*<(!doctype|html)/i.test(txt)) return null;
    var all = parseCSV(txt).filter(function (r) { return r.some(function (x) { return String(x).trim() !== ""; }); });
    if (!all.length) return [];
    var head = all[0].map(function (h) { return String(h).trim().toLowerCase().replace(/\s+/g, "_"); });
    return all.slice(1).map(function (r) { var o = {}, any = false; head.forEach(function (h, i) { if (h && !/^notification/.test(h)) { o[h] = csSafe(r[i]); if (o[h].trim()) any = true; } }); return any ? o : null; }).filter(Boolean);
  }
  /* a cell that is a "javascript:" link (typed by mistake or on purpose) would run code when its button is pressed:
     such a cell is treated as empty. Browsers ignore spaces / tabs inside the "javascript:" word, so they are removed first. */
  function csSafe(v) { v = String(v == null ? "" : v); return /^(javascript|vbscript):/i.test(v.replace(/[\x00-\x20​-‍⁠﻿]+/g, "")) ? "" : v; }
  /* before the first drawing: use the copies saved in this browser */
  function csFromCache() {
    var sh = window.SHEETS || {}, missing = false;
    Object.keys(CS_TABS).forEach(function (k) {
      if (!sh[k] || !csNeeded(k)) return;
      var txt = lsGet(csCacheKey(k)), rows = txt ? csParse(txt) : null;
      if (rows) csRows[k] = rows; else missing = true;
    });
    if (missing) {   /* first visit (or a new Sheet link): until the Sheet answers, show "loading" instead of "will be added soon" */
      var de = document.documentElement;
      de.style.setProperty("--csl", JSON.stringify(lang === "hi" ? "लोड हो रहा है…" : "Loading…"));
      de.classList.add("cs-loading");
      setTimeout(function () { de.classList.remove("cs-loading"); }, 15000);
    }
    csApply();
  }
  /* after the page is drawn: read fresh copies; redraw once if anything changed */
  function csRefresh() {
    var sh = window.SHEETS || {}, changed = {}, jobs = [], failed = 0;
    Object.keys(CS_TABS).forEach(function (k) {
      if (!sh[k] || !csNeeded(k)) return;
      function miss() { if (!csRows[k]) failed++; }   /* not loaded and no saved copy either */
      var ctl = window.AbortController ? new AbortController() : null, tm = ctl ? setTimeout(function () { ctl.abort(); }, 12000) : 0;
      jobs.push(fetch(sh[k], ctl ? { signal: ctl.signal, cache: "no-store" } : { cache: "no-store" }).then(function (res) { return res.ok ? res.text() : ""; }).then(function (txt) {
        clearTimeout(tm);
        var rows = csParse(txt); if (!rows) { miss(); return; }
        if (txt !== lsGet(csCacheKey(k))) { lsSet(csCacheKey(k), txt); csRows[k] = rows; changed[k] = true; }
        else if (!csRows[k]) { csRows[k] = rows; changed[k] = true; }
      }).catch(function () { clearTimeout(tm); miss(); }));
    });
    if (!jobs.length) { document.documentElement.classList.remove("cs-loading"); csWarm(); return; }
    Promise.all(jobs).then(function () {
      var de = document.documentElement; de.classList.remove("cs-loading");
      /* the Sheet could not be read (no internet / Google not answering) and nothing was saved before: an empty list then
         says "could not load" instead of "will be added soon" */
      if (failed) {
        de.style.setProperty("--csf", JSON.stringify(t("cs.fail"))); de.classList.add("cs-failed");
        var mn = document.querySelector("main"), ph = mn && mn.querySelector(".page-head");   /* a page with no empty-list text (like About) still says it */
        if (ph && !mn.querySelector(".empty")) { var nb = document.createElement("div"); nb.className = "wrap"; nb.innerHTML = '<p class="empty cs-note" role="status">' + esc(t("cs.fail")) + "</p>"; ph.parentNode.insertBefore(nb, ph.nextSibling); }
      }
      csWarm();
      var ks = Object.keys(changed); if (!ks.length) return;
      csApply();
      if (ks.length === 1 && ks[0] === "banner") { buildBanner(); return; }   /* only the top strip changed: the rest of the page stays as it is */
      render();
      /* a link like yojana.html#bhumi-daan to a card that came only now from the Sheet */
      if (hashMissed) { var el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) { hashMissed = false; el.scrollIntoView(); } }
    });
  }
  /* after this page's own tabs: quietly save the OTHER pages' Sheet tabs too (at most once every 30 minutes),
     so the next page opens at once from the saved copy instead of waiting for Google */
  function csWarm() {
    var sh = window.SHEETS || {}, c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ""))) return;
    var last = +lsGet("nemi-cs-warm") || 0; if (Date.now() - last < 30 * 60 * 1000) return;
    lsSet("nemi-cs-warm", String(Date.now()));
    var go = function () {
      Object.keys(CS_TABS).forEach(function (k) {
        if (!sh[k] || csNeeded(k)) return;
        fetch(sh[k], { cache: "no-store" }).then(function (res) { return res.ok ? res.text() : ""; }).then(function (txt) { if (csParse(txt)) lsSet(csCacheKey(k), txt); }).catch(function () {});
      });
    };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 2000);
  }
  function render() {
    if (timer) { clearInterval(timer); timer = null; }
    ensureTop();
    buildBanner();
    buildHeader();
    buildFooter();
    applyStatic();
    injectToday();
    if (document.documentElement.classList.contains("cs-failed")) document.documentElement.style.setProperty("--csf", JSON.stringify(t("cs.fail")));
    switch (page) {
      case "home":
        renderHero(); renderPanel(); timer = setInterval(renderPanel, 60000);
        renderHomeYojana(); renderAnnouncements(); renderHomeEvents(); renderHomeGallery(); renderHomeSuvidha(); renderConnect();
        break;
      case "yojana": renderYojanaPage(); break;
      case "activity": renderActivityPage(); break;
      case "suvidha": renderSuvidha(); break;
      case "daily": renderDaily(); break;
      case "timeline": renderTimeline(); break;
      case "nearby": renderNearby(); break;
      case "karyakram": renderKaryakram(); break;
      case "calendar": renderCalendar(); break;
      case "announcements": renderAnnouncementsPage(); break;
      case "gallery": renderGallery(); break;
      case "about": renderAbout(); break;
      case "team": renderTeam(); break;
      case "daan": renderDaan(); break;
      case "visit": renderVisit(); break;
    }
    if (window.WOW_RENDER) window.WOW_RENDER();   /* the extra home / timeline effects (js/wow.js), shown or hidden by the Sheet */
    if (firstRender) {
      firstRender = false;
      if (location.hash.length > 1) {
        var el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (el) el.scrollIntoView(); else hashMissed = true;
      }
    }
    applyHomeSections();
    setupReveal();
    refreshInstall();
    scheduleOffer();
    refreshNotify();
    scheduleNotifyAsk();
    aiBoot();
    watchAnimations();
  }
  csFromCache();
  appIntro();
  render();
  csRefresh();
  notifyBoot();

  /* ---------- numbers: wrap digits (pin code, amounts, phone numbers) so they are drawn larger and clearer ---------- */
  var NUM_RE = /[\u20B9+]?\d(?:[\d,.:\/\- ]*\d)?/g, NUM_SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|IFRAME|SVG|CODE|TITLE)$/;
  var numBusy = false, numTimer = 0;
  function numify() {
    if (numBusy) return; numBusy = true;
    try {
      var roots = [$("main"), $("footer.site"), $("header.site")].filter(Boolean), nodes = [];
      roots.forEach(function (r) {
        var w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT, null), n;
        while ((n = w.nextNode())) {
          if (!/\d/.test(n.nodeValue)) continue;
          var p = n.parentNode;
          if (!p || NUM_SKIP.test(p.nodeName) || (p.closest && p.closest(".num, .dgrid, .tl-year, .dsched time, .brand-text, .foot-name, .legal, h1, h2, [data-nonum]"))) continue;
          nodes.push(n);
        }
      });
      nodes.forEach(function (n) {
        var txt = n.nodeValue, last = 0, m, frag = document.createDocumentFragment();
        NUM_RE.lastIndex = 0;
        while ((m = NUM_RE.exec(txt))) {
          if (m.index > last) frag.appendChild(document.createTextNode(txt.slice(last, m.index)));
          var sp = document.createElement("span"); sp.className = "num"; sp.textContent = m[0]; frag.appendChild(sp);
          last = m.index + m[0].length;
        }
        if (last < txt.length) frag.appendChild(document.createTextNode(txt.slice(last)));
        n.parentNode.replaceChild(frag, n);
      });
    } finally { numBusy = false; }
  }
  numify();
  if ("MutationObserver" in window) {
    new MutationObserver(function () { if (numBusy) return; clearTimeout(numTimer); numTimer = setTimeout(numify, 60); })
      .observe(document.body, { childList: true, subtree: true, characterData: true });
  }
})();
