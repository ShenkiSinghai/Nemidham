/* Extra effects (branch wow-preview): "दीप प्रज्वलित करें" (5 diyas), "आरती करें" (a diya plate round the murti),
   "आज का चंद्रमा" section on Home, and the gold line that fills on the Timeline page.
   and the thin gold reading line at the top of the page.
   Each one is shown or hidden by SITE.wow in js/data.js, or the Sheet rows wow_deep / wow_aarti / wow_moon / wow_timeline_line / wow_progress.
   main.js calls window.WOW_RENDER() after every render (first load, Sheet data, language change). */
(function () {
  "use strict";
  var H = document.documentElement, RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function L() { return H.lang === "en" ? "en" : "hi"; }
  function ON(k) { var w = (window.SITE || {}).wow || {}; return w[k] !== false; }
  var TXT = {
    hi: { aarti: "आरती करें", aartiOn: "आरती हो रही है…", done: "🙏 आरती सम्पन्न · जय जिनेन्द्र", deep: "दीप प्रज्वलित करें", deepAgain: "फिर से दीप जलाएँ", deepDone: "🪔 दीप प्रज्वलित · जय जिनेन्द्र",
      moonEye: "आज का चंद्रमा", lit: "चंद्र कला", wax: "बढ़ता चंद्र", wane: "घटता चंद्र", next: "अगली", in: "दिन में", today: "आज", tomorrow: "कल",
      ash: "अष्टमी", chat: "चतुर्दशी", cal: "पूरा कैलेंडर देखें →", tith: ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी"], sk: ["शुक्ल", "कृष्ण"], pur: "पूर्णिमा", ama: "अमावस्या" },
    en: { aarti: "Do the aarti", aartiOn: "Aarti in progress…", done: "🙏 Aarti complete · Jai Jinendra", deep: "Light the diyas", deepAgain: "Light them again", deepDone: "🪔 Diyas lit · Jai Jinendra",
      moonEye: "Today's moon", lit: "Moon lit", wax: "waxing", wane: "waning", next: "Next", in: "days away", today: "today", tomorrow: "tomorrow",
      ash: "Ashtami", chat: "Chaturdashi", cal: "See the full calendar →", tith: ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"], sk: ["Shukla", "Krishna"], pur: "Purnima", ama: "Amavasya" }
  };
  function T(k) { return TXT[L()][k]; }

  /* ---------- one canvas for the aarti flame trail and the falling petals ---------- */
  var cv, cx, parts = [], running = false, keep = false, last = 0, DPR = Math.min(window.devicePixelRatio || 1, 2);
  function fx() {
    if (cv) return;
    cv = document.createElement("canvas"); cv.id = "wow-fx"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); cx = cv.getContext("2d");
    var size = function () { cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; }; size(); addEventListener("resize", size);
  }
  function start() { fx(); if (!running) { running = true; last = 0; requestAnimationFrame(loop); } }
  function add(p) { fx(); if (parts.length > 400) parts.shift(); parts.push(p); start(); }
  function loop(t) {
    var dt = Math.min(48, t - (last || t)) / 16.7; last = t;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.spin) p.rot += p.spin * dt;
      var k = 1 - p.age / p.life; cx.globalAlpha = p.fade ? Math.min(1, k * 2) : k;
      if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
      if (p.kind === "conf") {
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, Math.cos(p.age * .2)); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
      } else if (p.kind === "petal") {
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, Math.abs(Math.cos(p.rot * 1.7)) * .7 + .3);
        cx.fillStyle = p.c; cx.beginPath(); cx.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.283); cx.fill(); cx.restore();
      } else {
        var r = p.r * (1 + (1 - k) * .4), g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, "rgba(255,245,200,1)"); g.addColorStop(.35, "rgba(255,170,60,.8)"); g.addColorStop(1, "rgba(255,180,80,0)");
        cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 6.283); cx.fill();
      }
    }
    cx.globalAlpha = 1;
    if (parts.length || keep) requestAnimationFrame(loop); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function petals(n) {
    if (RM) return;
    var cols = ["#F2B48A", "#F7D58A", "#F4A6A0", "#FFE3B0", "#E9926A"];
    for (var i = 0; i < n; i++) add({ kind: "petal", x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .4, vx: (Math.random() - .5) * 1.2, vy: 1 + Math.random() * 1.4, g: .004,
      r: 6 + Math.random() * 6, rot: Math.random() * 6, spin: (Math.random() - .5) * .08, life: 240 + Math.random() * 120, age: 0, fade: true, c: cols[i % cols.length] });
  }
  function toast(msg) {
    var t = document.createElement("div"); t.className = "wow-toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("on"); });
    setTimeout(function () { t.classList.remove("on"); setTimeout(function () { t.remove(); }, 600); }, 3200);
  }
  function toMurti(fig) { var fr = fig.getBoundingClientRect(); if (fr.top < 60 || fr.bottom > innerHeight) scrollTo({ top: scrollY + fr.top - innerHeight * .18, behavior: RM ? "auto" : "smooth" }); }

  /* a brass diya drawn in SVG (ids made unique by cls) */
  function diya(w, cls) {
    return '<svg class="' + cls + '" width="' + w + '" viewBox="0 0 120 110" aria-hidden="true"><defs>' +
      '<radialGradient id="wf' + cls + '" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#FFFBE6"/><stop offset=".35" stop-color="#FFD66B"/><stop offset=".75" stop-color="#F08A24"/><stop offset="1" stop-color="#C2410C" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="wg' + cls + '"><stop offset="0" stop-color="#FFC56B" stop-opacity=".75"/><stop offset="1" stop-color="#FFC56B" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="wb' + cls + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8C27A"/><stop offset=".5" stop-color="#B8863A"/><stop offset="1" stop-color="#6E4A1C"/></linearGradient></defs>' +
      '<circle class="wow-flame-glow" cx="60" cy="40" r="40" fill="url(#wg' + cls + ')"/>' +
      '<path class="wow-flame" d="M60 8 C70 26 74 38 69 50 C66 57 54 57 51 50 C46 38 50 26 60 8Z" fill="url(#wf' + cls + ')"/>' +
      '<path class="wow-flame" d="M60 36 C63 43 63 49 60 53 C57 49 57 43 60 36Z" fill="#FFFDF2"/>' +
      '<path d="M14 62 C30 60 90 60 106 62 C102 84 84 96 60 96 C36 96 18 84 14 62Z" fill="url(#wb' + cls + ')" stroke="#5A3A12" stroke-width="1.2"/>' +
      '<path d="M14 62 C34 70 86 70 106 62 C92 58 28 58 14 62Z" fill="#F3D9A0" opacity=".85"/>' +
      '<path d="M98 62 C108 58 114 60 116 54 C112 64 106 68 98 68Z" fill="url(#wb' + cls + ')"/></svg>';
  }

  /* ---------- the two buttons under the hero buttons ---------- */
  var aartiOn = false, deepBusy = false;
  function buttons() {
    var ctas = document.getElementById("hero-ctas"), old = document.querySelector(".wow-btn-row"), key = L() + ON("deep") + ON("aarti");
    var want = ctas && (ON("deep") || ON("aarti"));
    if (old && (!want || old.getAttribute("data-k") !== key || !old.isConnected || old.previousElementSibling !== ctas)) { old.remove(); old = null; }
    if (!ON("deep")) { var d = document.querySelector(".wow-deeps"); if (d) d.remove(); }
    if (!want || old) return;
    var row = document.createElement("div"); row.className = "wow-btn-row"; row.setAttribute("data-k", key);
    row.innerHTML = (ON("deep") ? '<button type="button" class="wow-btn wow-deep-btn">' + diya(22, "wow-mini") + "<span>" + T(document.querySelector(".wow-deeps.on") ? "deepAgain" : "deep") + "</span></button>" : "") +
      (ON("aarti") ? '<button type="button" class="wow-btn wow-arti-btn">' + diya(22, "wow-mini2") + "<span>" + T(aartiOn ? "aartiOn" : "aarti") + "</span></button>" : "");
    ctas.parentNode.insertBefore(row, ctas.nextSibling);
    var a = row.querySelector(".wow-arti-btn"); if (a) { a.disabled = aartiOn; a.addEventListener("click", function () { doAarti(a); }); }
    var b = row.querySelector(".wow-deep-btn"); if (b) b.addEventListener("click", doDeep);
  }

  /* five diyas under the murti light one after another, then petals fall */
  function doDeep() {
    var fig = document.getElementById("hero-murti"); if (deepBusy || !fig) return; deepBusy = true;
    toMurti(fig);
    var row = document.querySelector(".wow-deeps");
    if (!row) { row = document.createElement("div"); row.className = "wow-deeps"; row.setAttribute("aria-hidden", "true"); row.innerHTML = [1, 2, 3, 4, 5].map(function (i) { return "<span>" + diya(52, "wow-d" + i) + "</span>"; }).join(""); fig.parentNode.insertBefore(row, fig.nextSibling); }
    else row.querySelectorAll("span").forEach(function (s) { s.classList.remove("lit"); });
    requestAnimationFrame(function () { row.classList.add("on"); });
    var spans = row.querySelectorAll("span");
    spans.forEach(function (sp, i) {
      setTimeout(function () {
        sp.classList.add("lit");
        if (i === spans.length - 1) setTimeout(function () { petals(innerWidth < 600 ? 50 : 90); toast(T("deepDone")); var s = document.querySelector(".wow-deep-btn span"); if (s) s.textContent = T("deepAgain"); deepBusy = false; }, 500);
      }, 450 + i * (RM ? 150 : 520));
    });
  }

  /* aarti: a plate with one diya goes clockwise three times in front of the murti (no sound) */
  function doAarti(btn) {
    var hero = document.getElementById("hero"), fig = document.getElementById("hero-murti"); if (aartiOn || !fig) return;
    aartiOn = true; btn.disabled = true; btn.querySelector("span").textContent = T("aartiOn");
    toMurti(fig); hero.classList.add("wow-aarti-live");
    var th = document.createElement("div"); th.className = "wow-thali"; th.innerHTML = thali(); fig.appendChild(th);
    requestAnimationFrame(function () { th.classList.add("on"); });
    var ROUNDS = 3, DUR = RM ? 2400 : 7800, t0 = performance.now();
    keep = true; start();
    (function step(now) {
      var k = Math.min(1, (now - t0) / DUR), w = fig.clientWidth, h = fig.clientHeight;
      var ang = Math.PI / 2 + k * ROUNDS * 2 * Math.PI, x = w / 2 + Math.cos(ang) * w * .42, y = h * .52 + Math.sin(ang) * h * .38;
      th.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + (Math.sin(ang) * 8).toFixed(1) + "deg)";
      if (!RM) { var r = fig.getBoundingClientRect(); add({ x: r.left + x + (Math.random() - .5) * 6, y: r.top + y - 30, vx: (Math.random() - .5) * .6, vy: -.6 - Math.random() * .9, g: -.004, r: 4 + Math.random() * 5, life: 34 + Math.random() * 24, age: 0 }); }
      if (k < 1) requestAnimationFrame(step); else finish();
    })(t0);
    function finish() {
      keep = false; petals(innerWidth < 600 ? 46 : 80);
      th.classList.remove("on"); setTimeout(function () { th.remove(); }, 700);
      setTimeout(function () { hero.classList.remove("wow-aarti-live"); }, 2600);
      toast(T("done")); aartiOn = false;
      var b = document.querySelector(".wow-arti-btn"); if (b) { b.disabled = false; b.querySelector("span").textContent = T("aarti"); }
    }
  }
  function thali() {   /* a plain brass plate with a single diya */
    return '<svg viewBox="0 0 120 120" width="86" height="86"><defs>' +
      '<radialGradient id="wtp" cx=".4" cy=".35"><stop offset="0" stop-color="#FFF0C2"/><stop offset=".55" stop-color="#D9AE5C"/><stop offset="1" stop-color="#8A6224"/></radialGradient>' +
      '<radialGradient id="wtf" cx=".5" cy=".8" r=".7"><stop offset="0" stop-color="#FFFBE6"/><stop offset=".4" stop-color="#FFD15C"/><stop offset="1" stop-color="#E86A1A" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="60" cy="82" rx="54" ry="16" fill="url(#wtp)" stroke="#6E4A1C" stroke-width="1.2"/>' +
      '<ellipse cx="60" cy="79" rx="44" ry="11" fill="none" stroke="#FFF0C2" stroke-width="1" opacity=".6"/>' +
      '<path d="M44 76 C46 66 74 66 76 76 C70 82 50 82 44 76Z" fill="#B8863A" stroke="#5A3A12"/>' +
      '<path class="wow-flame wow-flick" d="M60 28 C68 42 71 54 66 63 C63 69 57 69 54 63 C49 54 52 42 60 28Z" fill="url(#wtf)"/>' +
      '<path d="M60 52 C62 57 62 62 60 65 C58 62 58 57 60 52Z" fill="#FFFDF2"/></svg>';
  }

  /* ---------- "आज का चंद्रमा" ---------- */
  function parseISO(s) { var p = s.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function todayISO() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function phaseOf(k, t) { return (k ? 15 + t : t) / 30; }   /* 0 = new moon, .5 = full */
  function moonPath(p, R) {
    if (p <= .004 || p >= .996) return "M0,0Z";
    if (p >= .49 && p <= .51) return "M0," + -R + " A" + R + "," + R + " 0 1 1 0," + R + " A" + R + "," + R + " 0 1 1 0," + -R + "Z";
    var c = Math.cos(2 * Math.PI * p), rx = (Math.abs(c) * R).toFixed(2), gib = c < 0;
    if (p < .5) return "M0," + -R + " A" + R + "," + R + " 0 0 1 0," + R + " A" + rx + "," + R + " 0 0 " + (gib ? 1 : 0) + " 0," + -R + "Z";
    return "M0," + -R + " A" + R + "," + R + " 0 0 0 0," + R + " A" + rx + "," + R + " 0 0 " + (gib ? 0 : 1) + " 0," + -R + "Z";
  }
  function litPct(p) { return Math.round((1 - Math.cos(2 * Math.PI * p)) / 2 * 100); }
  function moonSVG(id, R) {
    return '<svg data-r="' + R + '" viewBox="' + (-R - 4) + " " + (-R - 4) + " " + (2 * R + 8) + " " + (2 * R + 8) + '" aria-hidden="true"><defs>' +
      '<radialGradient id="' + id + 'l" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#FFFDF3"/><stop offset=".55" stop-color="#F3E6C4"/><stop offset="1" stop-color="#C9B486"/></radialGradient>' +
      '<radialGradient id="' + id + 'd" cx=".45" cy=".4"><stop offset="0" stop-color="#2E2650"/><stop offset="1" stop-color="#15102A"/></radialGradient>' +
      '<clipPath id="' + id + 'c"><path class="wm-lit"/></clipPath>' +
      '<filter id="' + id + 'g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + (R / 18).toFixed(1) + '"/></filter></defs>' +
      '<circle r="' + R + '" fill="url(#' + id + 'd)" stroke="rgba(232,213,160,.18)" stroke-width="' + (R / 60).toFixed(2) + '"/>' +
      '<path class="wm-lit" fill="rgba(255,240,200,.55)" filter="url(#' + id + 'g)"/><path class="wm-lit" fill="url(#' + id + 'l)"/>' +
      '<g clip-path="url(#' + id + 'c)" fill="#B39E70" opacity=".35">' +
      '<circle cx="' + -R * .3 + '" cy="' + -R * .25 + '" r="' + R * .16 + '"/><circle cx="' + R * .28 + '" cy="' + R * .05 + '" r="' + R * .11 + '"/><circle cx="' + -R * .05 + '" cy="' + R * .38 + '" r="' + R * .13 + '"/><circle cx="' + R * .42 + '" cy="' + -R * .42 + '" r="' + R * .07 + '"/><circle cx="' + -R * .5 + '" cy="' + R * .2 + '" r="' + R * .08 + '"/></g></svg>';
  }
  function setMoon(svg, p) { var d = moonPath(p, +svg.getAttribute("data-r")); svg.querySelectorAll(".wm-lit").forEach(function (e) { e.setAttribute("d", d); }); }
  function tithiName(k, t) { return t === 15 ? (k ? T("ama") : T("pur")) : T("sk")[k ? 1 : 0] + " " + T("tith")[t - 1]; }
  function moon() {
    var old = document.querySelector(".wow-moon-sec"), hero = document.getElementById("hero");
    if (old && (!ON("moon") || old.getAttribute("data-l") !== L())) { old.remove(); old = null; }
    var J = window.JAIN_TODAY; if (old || !ON("moon") || !hero || !J || !J.rows) return;
    var iso = todayISO(), i0 = Math.round((parseISO(iso) - parseISO(J.d0)) / 864e5), r = J.rows[i0]; if (!r) return;
    var k = r[1] === 1, t = r[2], p = phaseOf(k, t);
    var chip = document.querySelector(".jt-chip a"), full = chip ? chip.textContent.replace(/^[^:]*:\s*/, "").split(" · ")[0] : tithiName(k, t);
    var nx = null;
    for (var j = i0; j < J.rows.length && j < i0 + 20; j++) { var q = J.rows[j]; if ((q[2] === 8 || q[2] === 14) && (j === i0 || J.rows[j - 1][2] !== q[2] || J.rows[j - 1][1] !== q[1])) { nx = { n: j - i0, t: q[2] }; break; } }
    var nextTxt = "";
    if (nx) {
      var when = nx.n === 0 ? T("today") : nx.n === 1 ? T("tomorrow") : (L() === "en" ? "in " + nx.n + " days" : nx.n + " " + T("in"));
      var ds = new Date(parseISO(iso) + nx.n * 864e5).toLocaleDateString(L() === "en" ? "en-IN" : "hi-IN", { day: "numeric", month: "long", timeZone: "UTC" });
      nextTxt = '<p class="wow-next"><span>' + T("next") + " <b>" + (nx.t === 8 ? T("ash") : T("chat")) + "</b></span><span>" + ds + " · " + when + '</span><a href="calendar.html">' + T("cal") + "</a></p>";
    }
    var strip = "";
    for (var s = 1; s <= 15; s++) strip += '<i class="' + (s === t ? "wow-now " : "") + (s === 8 || s === 14 ? "wow-mk" : "") + '" title="' + tithiName(k, s) + '" data-p="' + phaseOf(k, s) + '">' + moonSVG("wms" + s, 20) + "</i>";
    var sec = document.createElement("section"); sec.className = "wow-moon-sec"; sec.setAttribute("aria-label", T("moonEye")); sec.setAttribute("data-l", L());
    sec.innerHTML = '<div class="wrap wow-moon"><div class="wow-moon-orb" style="--lit:' + (litPct(p) / 100) + '">' + moonSVG("wmb", 100) + '</div><div class="wow-moon-txt"><p class="wow-moon-eye">' + T("moonEye") + "</p><h2>" + full +
      '</h2><p class="wow-moon-meta">' + T("lit") + ' <b class="wow-pct">0%</b> · ' + (p <= .5 ? T("wax") : T("wane")) + '</p><div class="wow-strip">' + strip + "</div>" + nextTxt + "</div></div>";
    hero.parentNode.insertBefore(sec, hero.nextSibling);
    sec.querySelectorAll(".wow-strip i").forEach(function (el) { setMoon(el.querySelector("svg"), +el.getAttribute("data-p")); });
    var big = sec.querySelector(".wow-moon-orb svg"), pct = sec.querySelector(".wow-pct");
    function show(v) { setMoon(big, v); pct.textContent = litPct(v) + "%"; }
    if (RM || !("IntersectionObserver" in window)) { show(p); return; }
    show(k ? .5 : .004);
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var a0 = performance.now(), from = k ? .5 : .004;   /* a waning moon shrinks from full, a waxing one grows from new */
      (function f(n) { var e = Math.min(1, (n - a0) / 1900), ez = 1 - Math.pow(1 - e, 3); show(from + (p - from) * ez); if (e < 1) requestAnimationFrame(f); })(a0);
    }, { threshold: .45 });
    io.observe(sec);
  }

  /* ---------- Timeline page: the gold line fills as you scroll ---------- */
  var tlBound = false;
  function timeline() {
    var tl = document.querySelector(".tl");
    document.body.classList.toggle("wow-tl", !!tl && ON("timelineLine"));
    if (!tl || !ON("timelineLine")) return;
    if (!tl.querySelector(".wow-tl-line")) { var line = document.createElement("span"); line.className = "wow-tl-line"; line.setAttribute("aria-hidden", "true"); tl.appendChild(line); }
    tlUpd();
    if (!tlBound) { tlBound = true; var tk = false; addEventListener("scroll", function () { if (!tk) { tk = true; requestAnimationFrame(function () { tk = false; tlUpd(); }); } }, { passive: true }); addEventListener("resize", tlUpd); }
  }
  function tlUpd() {
    var tl = document.querySelector(".tl"), line = tl && tl.querySelector(".wow-tl-line"); if (!line) return;
    var r = tl.getBoundingClientRect(); line.style.setProperty("--tlp", Math.max(0, Math.min(1, (innerHeight * .62 - r.top) / r.height)).toFixed(4));
  }

  /* ---------- thin gold line at the very top that grows as you read down the page ---------- */
  var pbar = null, pBound = false;
  function progress() {
    if (!ON("progress")) { if (pbar) { pbar.remove(); pbar = null; } return; }
    if (!pbar) { pbar = document.createElement("div"); pbar.className = "wow-progress"; pbar.setAttribute("aria-hidden", "true"); document.body.appendChild(pbar); }
    pUpd();
    if (!pBound) { pBound = true; var tk = false; addEventListener("scroll", function () { if (!tk) { tk = true; requestAnimationFrame(function () { tk = false; pUpd(); }); } }, { passive: true }); addEventListener("resize", pUpd); }
  }
  function pUpd() { if (!pbar) return; var max = document.documentElement.scrollHeight - innerHeight; pbar.style.setProperty("--p", max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0); }

  /* ---------- every inner page: the page title comes in softly, the gold line under the header draws from the middle ---------- */
  function pageHead() {
    var ph = document.querySelector(".page-head");
    if (ph) ph.classList.toggle("wow-ph", ON("pages") && !RM);
  }

  /* ---------- activity pages (Kids club, Cricket, Trekking, Tirth yatra): a small moving scene in the header,
     the poster settles in with a shine, the info cards pop in, the ribbon shimmers and a few confetti fly when it is first seen ---------- */
  var actIO = null, confettiDone = false;
  function activity() {
    var on = ON("activity") && document.body.getAttribute("data-page") === "activity";
    document.body.classList.toggle("wow-act", on);
    var ph = document.querySelector(".page-head"), old = ph && ph.querySelector(".wow-scene");
    var kind = document.body.getAttribute("data-activity") || "";
    if (!on || RM) { if (old) old.remove(); return; }
    if (ph && !old && SCENES[kind]) { var sc = document.createElement("div"); sc.className = "wow-scene wow-sc-" + kind; sc.setAttribute("aria-hidden", "true"); sc.innerHTML = SCENES[kind](); ph.appendChild(sc); }
    if (!("IntersectionObserver" in window)) return;
    if (!actIO) actIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; actIO.unobserve(e.target); e.target.classList.add("wow-seen");
        if (e.target.classList.contains("act-ribbon") && !confettiDone) { confettiDone = true; var r = e.target.getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + r.height / 2); }
      });
    }, { threshold: .3 });
    document.querySelectorAll(".act-poster, .act-fact, .act-ribbon, .act-sec").forEach(function (el, i) {
      if (el.hasAttribute("data-wow")) return; el.setAttribute("data-wow", "1");
      if (el.classList.contains("act-fact")) el.style.setProperty("--wd", (Array.prototype.indexOf.call(el.parentNode.children, el) * 90) + "ms");
      actIO.observe(el);
    });
  }
  function confetti(x, y) {
    var cols = ["#E2692B", "#D6407C", "#7A47BD", "#1B93A0", "#F2B43A", "#3BA55C"];
    for (var i = 0; i < 46; i++) { var a = -Math.PI / 2 + (Math.random() - .5) * 2.4, v = 5 + Math.random() * 6;
      add({ kind: "conf", x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .22, drag: .985, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, rot: Math.random() * 6, spin: (Math.random() - .5) * .4, life: 70 + Math.random() * 40, age: 0, fade: true, c: cols[i % cols.length] }); }
  }
  /* the little header scenes: thin gold line art with a few soft colours, like the rest of the site */
  var SCENES = {
    "kids-club": function () {
      var b = [[60, 150, "#F2B48A", 0], [120, 120, "#C9A961", 1.2], [180, 160, "#B9A4E8", 2.1], [235, 130, "#8FD3C9", .6], [290, 155, "#F4A6A0", 1.7]];
      return '<svg viewBox="0 0 340 220">' + b.map(function (q) {
        return '<g class="wow-balloon" style="--d:' + q[3] + 's"><path d="M' + q[0] + "," + (q[1] + 34) + " q-6,22 4,44 t-2,40" + '" fill="none" stroke="#E8D5A0" stroke-width="1" opacity=".7"/>' +
          '<ellipse cx="' + q[0] + '" cy="' + q[1] + '" rx="24" ry="30" fill="' + q[2] + '" fill-opacity=".85" stroke="#E8D5A0" stroke-width="1.2"/><path d="M' + (q[0] - 4) + "," + (q[1] + 30) + " l4,6 l4,-6Z" + '" fill="' + q[2] + '"/>' +
          '<ellipse cx="' + (q[0] - 8) + '" cy="' + (q[1] - 10) + '" rx="5" ry="8" fill="#fff" opacity=".35"/></g>';
      }).join("") + [[30, 40], [210, 30], [320, 70], [150, 50]].map(function (s, i) { return '<path class="wow-star" style="--d:' + (i * .7) + 's" d="M' + s[0] + "," + (s[1] - 7) + " l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2Z" + '" fill="#FFE6A6"/>'; }).join("") + "</svg>";
    },
    "cricket-club": function () {
      return '<svg viewBox="0 0 340 220"><path d="M0,200 Q170,186 340,200" fill="none" stroke="#C9A961" stroke-width="1.2" opacity=".6"/>' +
        '<g class="wow-stumps" stroke="#E8D5A0" stroke-width="4" stroke-linecap="round"><line x1="268" y1="198" x2="268" y2="128"/><line x1="282" y1="198" x2="282" y2="128"/><line x1="296" y1="198" x2="296" y2="128"/></g>' +
        '<g class="wow-bails"><rect x="266" y="122" width="16" height="4" rx="2" fill="#FFE6A6"/><rect x="282" y="122" width="16" height="4" rx="2" fill="#FFE6A6"/></g>' +
        '<path id="wow-ballpath" d="M10,60 Q150,-10 200,150 T282,140" fill="none" stroke="#E8D5A0" stroke-width="1" stroke-dasharray="2 7" opacity=".45"/>' +
        '<g class="wow-ball" opacity="0"><set attributeName="opacity" to="1" begin="0.8s" fill="freeze"/><animateMotion dur="1.4s" begin="0.8s" fill="freeze" rotate="auto"><mpath href="#wow-ballpath"/></animateMotion>' +
        '<circle r="11" fill="#B3261E" stroke="#7A1A14"/><path d="M-8,-6 Q0,0 -8,6 M8,-6 Q0,0 8,6" fill="none" stroke="#FFE6D0" stroke-width="1.2"/></g></svg>';
    },
    "trekking": function () {
      return '<svg viewBox="0 0 340 220"><circle class="wow-sun" cx="250" cy="70" r="26" fill="#F2B43A" opacity=".8"/>' +
        '<path d="M0,200 L70,110 L110,150 L170,60 L230,140 L270,100 L340,200Z" fill="rgba(201,169,97,.12)" stroke="#E8D5A0" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M0,210 L60,160 L120,190 L190,130 L260,180 L340,150 L340,220 L0,220Z" fill="rgba(42,31,72,.9)" stroke="#C9A961" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path class="wow-trail" d="M40,205 C90,195 100,170 130,165 S150,120 160,100 S168,74 170,62" fill="none" stroke="#FFE6A6" stroke-width="2" stroke-dasharray="4 6" stroke-linecap="round"/>' +
        '<g class="wow-flag"><line x1="170" y1="62" x2="170" y2="34" stroke="#E8D5A0" stroke-width="1.6"/><path d="M170,34 l22,6 -22,7Z" fill="#E2692B"/></g></svg>';
    },
    "tirth-yatra": function () {
      function shikhar(x, y, s) { return '<path d="M' + (x - 14 * s) + "," + y + " C" + (x - 14 * s) + "," + (y - 18 * s) + " " + (x - 6 * s) + "," + (y - 30 * s) + " " + x + "," + (y - 36 * s) + " C" + (x + 6 * s) + "," + (y - 30 * s) + " " + (x + 14 * s) + "," + (y - 18 * s) + " " + (x + 14 * s) + "," + y + 'Z" fill="rgba(201,169,97,.18)" stroke="#E8D5A0" stroke-width="1.2"/><path d="M' + x + "," + (y - 36 * s) + " l0,-12 l9,4 -9,4" + '" fill="#E2692B" stroke="#E8D5A0" stroke-width=".8"/>'; }
      return '<svg viewBox="0 0 340 220"><path id="wow-route" d="M30,190 C90,190 80,120 140,120 S220,170 250,110 S300,50 320,60" fill="none" stroke="#E8D5A0" stroke-width="1.6" stroke-dasharray="3 7" stroke-linecap="round" opacity=".8"/>' +
        shikhar(30, 190, 1) + shikhar(140, 120, 1.1) + shikhar(250, 110, 1) + shikhar(320, 60, 1.3) +
        '<circle class="wow-traveller" r="6" fill="#FFE6A6"><animateMotion dur="9s" repeatCount="indefinite" rotate="auto"><mpath href="#wow-route"/></animateMotion></circle></svg>';
    }
  };

  window.WOW_RENDER = function () { buttons(); moon(); timeline(); progress(); pageHead(); activity(); };
  if (document.readyState !== "loading") setTimeout(window.WOW_RENDER, 0); else document.addEventListener("DOMContentLoaded", function () { setTimeout(window.WOW_RENDER, 0); });
})();
