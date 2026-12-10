/* "Wow" preview layer (branch wow-preview only). Self-contained: needs only the home page markup,
   js/jain-today.js (window.JAIN_TODAY) and the header chip main.js already draws. */
(function () {
  "use strict";
  var H = document.documentElement, RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FINE = window.matchMedia("(pointer: fine)").matches;
  function L() { return H.lang === "en" ? "en" : "hi"; }
  var TXT = {
    hi: { jj: "॥ जय जिनेन्द्र ॥", skip: "छोड़ने के लिए छुएँ", aarti: "आरती करें", deep: "दीप प्रज्वलित करें", deepAgain: "फिर से दीप जलाएँ", deepDone: "🪔 दीप प्रज्वलित · जय जिनेन्द्र", aartiOn: "आरती हो रही है…", done: "🙏 आरती सम्पन्न · जय जिनेन्द्र",
      moonEye: "आज का चंद्रमा", lit: "चंद्र कला", wax: "बढ़ता चंद्र", wane: "घटता चंद्र", next: "अगली", in: "दिन में", today: "आज", tomorrow: "कल",
      ash: "अष्टमी", chat: "चतुर्दशी", cal: "पूरा कैलेंडर देखें →", tith: ["प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी"], sk: ["शुक्ल", "कृष्ण"], pur: "पूर्णिमा", ama: "अमावस्या" },
    en: { jj: "॥ Jai Jinendra ॥", skip: "Tap to skip", aarti: "Do the aarti", deep: "Light the diyas", deepAgain: "Light them again", deepDone: "🪔 Diyas lit · Jai Jinendra", aartiOn: "Aarti in progress…", done: "🙏 Aarti complete · Jai Jinendra",
      moonEye: "Today's moon", lit: "Moon lit", wax: "waxing", wane: "waning", next: "Next", in: "days away", today: "today", tomorrow: "tomorrow",
      ash: "Ashtami", chat: "Chaturdashi", cal: "See the full calendar →", tith: ["Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi"], sk: ["Shukla", "Krishna"], pur: "Purnima", ama: "Amavasya" }
  };
  function T(k) { return TXT[L()][k]; }

  /* ======================= shared effects canvas ======================= */
  var cv, cx, parts = [], running = false, DPR = Math.min(window.devicePixelRatio || 1, 2);
  function fx() {
    if (cv) return;
    cv = document.createElement("canvas"); cv.id = "wow-fx"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); cx = cv.getContext("2d");
    var size = function () { cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; }; size(); addEventListener("resize", size);
  }
  function add(p) { fx(); if (parts.length > 420) parts.shift(); parts.push(p); if (!running) { running = true; requestAnimationFrame(loop); } }
  var last = 0;
  function loop(t) {
    var dt = Math.min(48, t - (last || t)) / 16.7; last = t;
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      p.vx += (p.ax || 0) * dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.spin) p.rot += p.spin * dt;
      var k = 1 - p.age / p.life, a = p.fade ? Math.min(1, k * 2) : k;
      cx.globalAlpha = a;
      if (p.kind === "petal") {
        cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.scale(1, Math.abs(Math.cos(p.rot * 1.7)) * .7 + .3);
        cx.fillStyle = p.c; cx.beginPath(); cx.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.283); cx.fill(); cx.restore();
      } else {
        var r = p.r * (p.grow ? 1 + (1 - k) * p.grow : k * .6 + .4);
        var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, p.core || "rgba(255,250,230,1)"); g.addColorStop(.35, p.c); g.addColorStop(1, "rgba(255,180,80,0)");
        cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 6.283); cx.fill();
      }
    }
    cx.globalAlpha = 1;
    if (parts.length || aartiOn) requestAnimationFrame(loop); else { running = false; last = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function sparkle(x, y, n, spread) {
    for (var i = 0; i < n; i++) add({ x: x, y: y, vx: (Math.random() - .5) * spread, vy: (Math.random() - .5) * spread - .3, g: .02, r: 3 + Math.random() * 5, life: 26 + Math.random() * 22, age: 0, c: "rgba(255,215,130,.9)" });
  }
  function petals(n) {
    var cols = ["#F2B48A", "#F7D58A", "#F4A6A0", "#FFE3B0", "#E9926A"];
    for (var i = 0; i < n; i++) add({ kind: "petal", x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * .4, vx: (Math.random() - .5) * 1.2, vy: 1 + Math.random() * 1.4, g: .004,
      r: 6 + Math.random() * 6, rot: Math.random() * 6, spin: (Math.random() - .5) * .08, life: 240 + Math.random() * 120, age: 0, fade: true, c: cols[i % cols.length] });
  }

  /* ======================= 1. darshan intro ======================= */
  function intro() {
    try { if (sessionStorage.getItem("wow-intro") && !/[?&]intro=1/.test(location.search)) return; sessionStorage.setItem("wow-intro", "1"); } catch (e) {}
    if (RM) return;
    H.classList.remove("app-intro");   /* our intro replaces the small app intro */
    var jj = T("jj"), letters = Array.from ? Array.from(jj) : jj.split("");
    /* Devanagari letters with matras must stay joined: split on grapheme clusters where the browser can */
    if (window.Intl && Intl.Segmenter) letters = Array.from(new Intl.Segmenter(L(), { granularity: "grapheme" }).segment(jj), function (s) { return s.segment; });
    var o = document.createElement("div"); o.id = "wow-intro"; o.setAttribute("role", "presentation");
    o.innerHTML = '<div class="wow-door l"><span class="wow-ring"></span></div><div class="wow-door r"><span class="wow-ring"></span></div><div class="wow-seam"></div><div class="wow-light"></div><div class="wow-in-box">' + diya(132, "wow-diya") +
      '<p class="wow-jj">' + letters.map(function (c, i) { return '<span style="--i:' + i + '">' + (c === " " ? "&nbsp;" : c) + "</span>"; }).join("") + '</p></div><p class="wow-skip">' + T("skip") + "</p>";
    document.body.appendChild(o); H.classList.add("wow-intro-on");
    var gone = false;
    /* the diya lights, "Jai Jinendra" comes, light glows in the gap of the doors, then the doors swing open */
    var tg = setTimeout(function () { o.classList.add("glow"); }, 2300);
    function open() {
      if (gone) return; gone = true; clearTimeout(tg); o.classList.add("glow", "open"); H.classList.remove("wow-intro-on");
      var r = o.getBoundingClientRect(); sparkle(r.width / 2, r.height * .46, 46, 9);
      bell(0, .16);
      setTimeout(function () { o.remove(); }, 1800);
    }
    o.addEventListener("click", open); addEventListener("keydown", open, { once: true });
    setTimeout(open, 3600);
  }
  function diya(w, cls) {
    return '<svg class="' + cls + '" width="' + w + '" viewBox="0 0 120 110" aria-hidden="true"><defs>' +
      '<radialGradient id="wf' + cls + '" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#FFFBE6"/><stop offset=".35" stop-color="#FFD66B"/><stop offset=".75" stop-color="#F08A24"/><stop offset="1" stop-color="#C2410C" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="wg' + cls + '"><stop offset="0" stop-color="#FFC56B" stop-opacity=".75"/><stop offset="1" stop-color="#FFC56B" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="wb' + cls + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8C27A"/><stop offset=".5" stop-color="#B8863A"/><stop offset="1" stop-color="#6E4A1C"/></linearGradient></defs>' +
      '<circle class="wow-flame-glow" cx="60" cy="40" r="40" fill="url(#wg' + cls + ')"/>' +
      '<path class="wow-flame" d="M60 8 C70 26 74 38 69 50 C66 57 54 57 51 50 C46 38 50 26 60 8Z" fill="url(#wf' + cls + ')"/>' +
      '<path d="M60 36 C63 43 63 49 60 53 C57 49 57 43 60 36Z" fill="#FFFDF2" class="wow-flame"/>' +
      '<path d="M14 62 C30 60 90 60 106 62 C102 84 84 96 60 96 C36 96 18 84 14 62Z" fill="url(#wb' + cls + ')" stroke="#5A3A12" stroke-width="1.2"/>' +
      '<path d="M14 62 C34 70 86 70 106 62 C92 58 28 58 14 62Z" fill="#F3D9A0" opacity=".85"/>' +
      '<path d="M98 62 C108 58 114 60 116 54 C112 64 106 68 98 68Z" fill="url(#wb' + cls + ')"/>' +
      '<path d="M30 80 C46 86 74 86 90 80" fill="none" stroke="#F6E2B0" stroke-width="1" opacity=".5"/></svg>';
  }

  /* ======================= 2. scroll story ======================= */
  function story() {
    var hero = document.getElementById("hero"), bar = document.createElement("div");
    bar.className = "wow-progress"; bar.setAttribute("aria-hidden", "true"); document.body.appendChild(bar);
    var ticking = false;
    function upd() {
      ticking = false;
      var y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty("--p", max > 0 ? Math.min(1, y / max) : 0);
      if (hero && !RM && y < innerHeight * 1.2) hero.style.setProperty("--wow-sy", Math.round(y));
    }
    addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
    document.body.classList.add("wow-story");
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("wow-seen"); io.unobserve(e.target); } }); }, { threshold: .6 });
      document.querySelectorAll(".section-head").forEach(function (h) { io.observe(h); });
    }
    var h1 = document.getElementById("hero-name"); if (h1 && !RM) h1.classList.add("wow-shine");
    var bg = hero && hero.querySelector(".h2-bg");
    if (bg && !bg.querySelector(".wow-shikhar")) {
      var rays = document.createElement("div"); rays.className = "wow-hrays"; bg.appendChild(rays);
      var sk = document.createElement("div"); sk.className = "wow-shikhar";
      sk.innerHTML = shikhar("s1", 1) + shikhar("s2", 2) + shikhar("s3", 3); bg.appendChild(sk);
    }
    /* tilt cards with the mouse */
    if (FINE && !RM) {
      document.addEventListener("pointermove", function (e) {
        var c = e.target.closest && e.target.closest(".card, .y-card, .ev-card, .notice, .hg-item, .yj-card");
        if (!c || c.closest("header, footer, #wow-intro")) return;
        if (!c.classList.contains("wow-tilt")) { c.classList.add("wow-tilt"); if (getComputedStyle(c).position === "static") c.style.position = "relative"; c.addEventListener("pointerleave", function () { c.classList.remove("wow-tilting"); c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); }); }
        var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.classList.add("wow-tilting"); c.style.setProperty("--ry", ((px - .5) * 8).toFixed(2) + "deg"); c.style.setProperty("--rx", ((.5 - py) * 8).toFixed(2) + "deg");
        c.style.setProperty("--gx", (px * 100).toFixed(0) + "%"); c.style.setProperty("--gy", (py * 100).toFixed(0) + "%");
      }, { passive: true });
    }
    /* a soft trail of gold sparks behind the mouse / finger */
    if (!RM) {
      var lastT = 0;
      document.addEventListener("pointermove", function (e) {
        var n = performance.now(); if (n - lastT < (FINE ? 28 : 45)) return; lastT = n;
        add({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * .8, vy: -.2 - Math.random() * .5, g: .01, r: 2.5 + Math.random() * 3.5, life: 30 + Math.random() * 20, age: 0, c: "rgba(255,214,140,.85)" });
      }, { passive: true });
      document.addEventListener("pointerdown", function (e) { if (!e.target.closest("#wow-intro")) sparkle(e.clientX, e.clientY, 10, 5); }, { passive: true });
    }
  }

  /* line drawing of a Nagara mandir: main shikhar with amalaka, kalash and flag, two smaller shikhars and mandap domes */
  function tower(cx, base, w, h) {
    var hw = w / 2, top = base - h, ny = top + h * .1;
    var d = "M" + (cx - hw) + "," + base + " C" + (cx - hw) + "," + (base - h * .55) + " " + (cx - w * .22) + "," + (top + h * .2) + " " + (cx - w * .1) + "," + ny +
      " L" + (cx + w * .1) + "," + ny + " C" + (cx + w * .22) + "," + (top + h * .2) + " " + (cx + hw) + "," + (base - h * .55) + " " + (cx + hw) + "," + base + "Z";
    var lines = "";
    for (var i = 1; i < 6; i++) { var y = base - h * .9 * i / 6, k = Math.pow(1 - i / 6.6, .55); lines += '<path d="M' + (cx - hw * k).toFixed(1) + "," + y.toFixed(1) + " L" + (cx + hw * k).toFixed(1) + "," + y.toFixed(1) + '"/>'; }
    var am = '<ellipse cx="' + cx + '" cy="' + (ny - w * .05) + '" rx="' + (w * .16) + '" ry="' + (w * .055) + '"/>';
    var kal = '<path d="M' + (cx - w * .05) + "," + (ny - w * .1) + " q" + (w * .05) + "," + (-w * .14) + " " + (w * .1) + ",0 Z" + '"/>';
    var flag = '<path d="M' + cx + "," + (ny - w * .2) + " l0," + (-w * .32) + " l" + (w * .2) + "," + (w * .08) + " l" + (-w * .2) + "," + (w * .08) + '"/>';
    return '<path d="' + d + '"/>' + lines + am + kal + flag;
  }
  function shikhar(cls, layer) {
    var W = 1200, Hh = 520, b = Hh, g = "";
    if (layer === 1) g = tower(600, b, 300, 470) + tower(330, b, 170, 270) + tower(870, b, 170, 270) + '<path d="M120,' + b + " Q200," + (b - 150) + " 280," + b + 'Z"/><path d="M920,' + b + " Q1000," + (b - 150) + " 1080," + b + 'Z"/>';
    else if (layer === 2) g = tower(180, b, 200, 330) + tower(1020, b, 200, 330) + '<path d="M0,' + b + " L1200," + b + '"/>';
    else g = tower(40, b, 220, 300) + tower(1160, b, 220, 300) + '<rect x="0" y="' + (b - 40) + '" width="1200" height="40"/>';
    return '<svg class="' + cls + '" viewBox="0 0 ' + W + " " + Hh + '" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="rgba(201,169,97,.10)" stroke="#E8D5A0" stroke-width="1.6" stroke-linejoin="round">' + g + "</g></svg>";
  }

  /* ======================= 3. aarti ======================= */
  var actx = null, aartiOn = false;
  function bell(when, vol) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      var t0 = actx.currentTime + (when || 0), out = actx.createGain(); out.gain.value = vol || .22; out.connect(actx.destination);
      /* a temple bell: a few inharmonic partials, each fading at its own pace */
      [[523, 1, 3.2], [1050, .55, 2.4], [1428, .4, 1.8], [2093, .22, 1.2], [2712, .14, .9], [3370, .08, .6]].forEach(function (p) {
        var o = actx.createOscillator(), g = actx.createGain(); o.type = "sine"; o.frequency.value = p[0] * (1 + (Math.random() - .5) * .004);
        g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(p[1], t0 + .006); g.gain.exponentialRampToValueAtTime(.0008, t0 + p[2]);
        o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + p[2] + .05);
      });
    } catch (e) {}
  }
  function toast(msg) {
    var t = document.createElement("div"); t.className = "wow-toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("on"); });
    setTimeout(function () { t.classList.remove("on"); setTimeout(function () { t.remove(); }, 600); }, 3200);
  }
  function aartiButton() {
    var ctas = document.getElementById("hero-ctas"); if (!ctas || document.querySelector(".wow-aarti-row")) return;
    var row = document.createElement("div"); row.className = "wow-aarti-row";
    row.innerHTML = '<button type="button" class="wow-aarti-btn wow-deep-btn">' + diya(22, "wow-mini") + "<span>" + T("deep") + '</span></button><button type="button" class="wow-aarti-btn wow-arti-btn">' + diya(22, "wow-mini2") + "<span>" + T("aarti") + "</span></button>";
    ctas.parentNode.insertBefore(row, ctas.nextSibling);
    var btn = row.querySelector(".wow-arti-btn"); btn.addEventListener("click", function () { doAarti(btn); });
    var db = row.querySelector(".wow-deep-btn"); db.addEventListener("click", function () { doDeep(db); });
  }
  function doAarti(btn) {
    if (aartiOn) return;
    var hero = document.getElementById("hero"), fig = document.getElementById("hero-murti"); if (!fig) return;
    aartiOn = true; btn.disabled = true; btn.querySelector("span").textContent = T("aartiOn");
    var fr = fig.getBoundingClientRect(); if (fr.top < 60 || fr.bottom > innerHeight) scrollTo({ top: scrollY + fr.top - innerHeight * .18, behavior: RM ? "auto" : "smooth" });
    hero.classList.add("wow-aarti-live");
    var th = document.createElement("div"); th.className = "wow-thali"; th.innerHTML = thali(); fig.appendChild(th);
    requestAnimationFrame(function () { th.classList.add("on"); });
    var ROUNDS = 3, DUR = RM ? 2400 : 7800, t0 = performance.now(), rung = 0;
    bell(0, .25);
    fx(); if (!running) { running = true; requestAnimationFrame(loop); }
    function step(now) {
      var k = Math.min(1, (now - t0) / DUR), w = fig.clientWidth, h = fig.clientHeight;
      /* clockwise circles in front of the murti, starting at the bottom, slightly flattened like a real aarti */
      var ang = Math.PI / 2 + k * ROUNDS * 2 * Math.PI, rx = w * .42, ry = h * .38;
      var x = w / 2 + Math.cos(ang) * rx, y = h * .52 + Math.sin(ang) * ry;
      th.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + (Math.sin(ang) * 8).toFixed(1) + "deg)";
      if (!RM) {
        var r = fig.getBoundingClientRect(), fx0 = r.left + x, fy0 = r.top + y - 30;
        for (var i = 0; i < 2; i++) add({ x: fx0 + (Math.random() - .5) * 6, y: fy0, vx: (Math.random() - .5) * .6, vy: -.6 - Math.random() * .9, g: -.004, r: 4 + Math.random() * 5, grow: .4, life: 34 + Math.random() * 24, age: 0, c: "rgba(255,170,60,.8)", core: "rgba(255,245,200,1)" });
      }
      var round = Math.floor(k * ROUNDS); if (round > rung && round < ROUNDS) { rung = round; bell(0, .2); }
      if (k < 1) requestAnimationFrame(step); else finish();
    }
    requestAnimationFrame(step);
    function finish() {
      bell(0, .28); bell(.55, .18);
      if (!RM) petals(innerWidth < 600 ? 46 : 80);
      th.classList.remove("on"); setTimeout(function () { th.remove(); }, 700);
      setTimeout(function () { hero.classList.remove("wow-aarti-live"); }, 2600);
      toast(T("done"));
      aartiOn = false; btn.disabled = false; btn.querySelector("span").textContent = T("aarti");
    }
  }
  /* five diyas under the murti light one after another */
  var deepBusy = false;
  function doDeep(btn) {
    if (deepBusy) return; deepBusy = true;
    var fig = document.getElementById("hero-murti"); if (!fig) return;
    var fr = fig.getBoundingClientRect(); if (fr.top < 60 || fr.bottom > innerHeight) scrollTo({ top: scrollY + fr.top - innerHeight * .18, behavior: RM ? "auto" : "smooth" });
    var row = document.querySelector(".wow-deeps");
    if (!row) { row = document.createElement("div"); row.className = "wow-deeps"; row.innerHTML = [1, 2, 3, 4, 5].map(function (i) { return '<span>' + diya(52, "wow-d" + i) + "</span>"; }).join(""); fig.parentNode.insertBefore(row, fig.nextSibling); }
    else row.querySelectorAll("span").forEach(function (s) { s.classList.remove("lit"); });
    requestAnimationFrame(function () { row.classList.add("on"); });
    var spans = row.querySelectorAll("span");
    spans.forEach(function (sp, i) {
      setTimeout(function () {
        sp.classList.add("lit"); bell(0, .07);
        var r = sp.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height * .25, 14, 4);
        if (i === spans.length - 1) { setTimeout(function () { if (!RM) petals(innerWidth < 600 ? 50 : 90); toast(T("deepDone")); btn.querySelector("span").textContent = T("deepAgain"); deepBusy = false; }, 500); }
      }, 450 + i * (RM ? 150 : 520));
    });
  }
  function thali() {
    return '<svg viewBox="0 0 120 120" width="86" height="86"><defs>' +
      '<radialGradient id="wtp" cx=".4" cy=".35"><stop offset="0" stop-color="#FFF0C2"/><stop offset=".55" stop-color="#D9AE5C"/><stop offset="1" stop-color="#8A6224"/></radialGradient>' +
      '<radialGradient id="wtf" cx=".5" cy=".8" r=".7"><stop offset="0" stop-color="#FFFBE6"/><stop offset=".4" stop-color="#FFD15C"/><stop offset="1" stop-color="#E86A1A" stop-opacity="0"/></radialGradient></defs>' +
      '<ellipse cx="60" cy="82" rx="54" ry="16" fill="url(#wtp)" stroke="#6E4A1C" stroke-width="1.2"/>' +
      '<ellipse cx="60" cy="79" rx="44" ry="11" fill="none" stroke="#FFF0C2" stroke-width="1" opacity=".6"/>' +
      '<circle cx="30" cy="78" r="5" fill="#E8492E"/><circle cx="90" cy="79" r="5" fill="#F3B23A"/><circle cx="44" cy="86" r="3.5" fill="#FFF6E0"/><circle cx="76" cy="86" r="3.5" fill="#FFF6E0"/>' +
      '<path d="M46 74 C50 66 70 66 74 74 Z" fill="#B8863A" stroke="#5A3A12"/>' +
      '<path class="wow-flame" style="animation:wow-flick 1.1s ease-in-out infinite;scale:1" d="M60 28 C68 42 71 54 66 63 C63 69 57 69 54 63 C49 54 52 42 60 28Z" fill="url(#wtf)"/>' +
      '<path d="M60 52 C62 57 62 62 60 65 C58 62 58 57 60 52Z" fill="#FFFDF2"/></svg>';
  }

  /* ======================= 4. moon of the tithi ======================= */
  function parseISO(s) { var p = s.split("-"); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function todayISO() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  /* phase 0..1 from new moon: shukla t -> t/30, krishna t -> (15+t)/30 */
  function phaseOf(k, t) { return (k ? 15 + t : t) / 30; }
  function moonPath(p, R) {
    var c = Math.cos(2 * Math.PI * p), rx = Math.abs(c) * R, wax = p <= .5, gib = c < 0;
    if (p <= .004 || p >= .996) return "";
    if (wax) return "M0," + -R + " A" + R + "," + R + " 0 0 1 0," + R + " A" + rx.toFixed(2) + "," + R + " 0 0 " + (gib ? 1 : 0) + " 0," + -R + "Z";
    return "M0," + -R + " A" + R + "," + R + " 0 0 0 0," + R + " A" + rx.toFixed(2) + "," + R + " 0 0 " + (gib ? 0 : 1) + " 0," + -R + "Z";
  }
  function litPct(p) { return Math.round((1 - Math.cos(2 * Math.PI * p)) / 2 * 100); }
  function moonSVG(id, R) {
    return '<svg viewBox="' + (-R - 4) + " " + (-R - 4) + " " + (2 * R + 8) + " " + (2 * R + 8) + '" aria-hidden="true"><defs>' +
      '<radialGradient id="' + id + 'l" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="#FFFDF3"/><stop offset=".55" stop-color="#F3E6C4"/><stop offset="1" stop-color="#C9B486"/></radialGradient>' +
      '<radialGradient id="' + id + 'd" cx=".45" cy=".4"><stop offset="0" stop-color="#2E2650"/><stop offset="1" stop-color="#15102A"/></radialGradient>' +
      '<clipPath id="' + id + 'c"><path class="wm-lit-clip"/></clipPath>' +
      '<filter id="' + id + 'g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="' + (R / 18).toFixed(1) + '"/></filter></defs>' +
      '<circle r="' + R + '" fill="url(#' + id + 'd)" stroke="rgba(232,213,160,.18)" stroke-width="' + (R / 60).toFixed(2) + '"/>' +
      '<path class="wm-lit" fill="rgba(255,240,200,.55)" filter="url(#' + id + 'g)"/>' +
      '<path class="wm-lit" fill="url(#' + id + 'l)"/>' +
      '<g clip-path="url(#' + id + 'c)" fill="#B39E70" opacity=".35">' +
      '<circle cx="' + -R * .3 + '" cy="' + -R * .25 + '" r="' + R * .16 + '"/><circle cx="' + R * .28 + '" cy="' + R * .05 + '" r="' + R * .11 + '"/><circle cx="' + -R * .05 + '" cy="' + R * .38 + '" r="' + R * .13 + '"/><circle cx="' + R * .42 + '" cy="' + -R * .42 + '" r="' + R * .07 + '"/><circle cx="' + -R * .5 + '" cy="' + R * .2 + '" r="' + R * .08 + '"/><circle cx="' + R * .1 + '" cy="' + -R * .55 + '" r="' + R * .06 + '"/></g></svg>';
  }
  function setMoon(svg, p, R) {
    var d = moonPath(p, R); svg.querySelectorAll(".wm-lit, .wm-lit-clip").forEach(function (e) { e.setAttribute("d", d || "M0,0Z"); });
    if (p >= .49 && p <= .51) svg.querySelectorAll(".wm-lit, .wm-lit-clip").forEach(function (e) { e.setAttribute("d", "M0," + -R + " A" + R + "," + R + " 0 1 1 0," + R + " A" + R + "," + R + " 0 1 1 0," + -R + "Z"); });
  }
  function tithiName(k, t) { return t === 15 ? (k ? T("ama") : T("pur")) : T("sk")[k ? 1 : 0] + " " + T("tith")[t - 1]; }
  function moon() {
    var J = window.JAIN_TODAY, hero = document.getElementById("hero"); if (!J || !J.rows || !hero) return;
    var iso = todayISO(), i0 = Math.round((parseISO(iso) - parseISO(J.d0)) / 864e5), r = J.rows[i0]; if (!r) return;
    var k = r[1] === 1, t = r[2], p = phaseOf(k, t);
    var chip = document.querySelector(".jt-chip a"), full = chip ? chip.textContent.replace(/^[^:]*:\s*/, "").split(" · ")[0] : tithiName(k, t);
    /* the next ashtami / chaturdashi */
    var nx = null;
    for (var j = i0; j < J.rows.length && j < i0 + 20; j++) { var q = J.rows[j]; if (q[2] === 8 || q[2] === 14) { if (j === i0 || J.rows[j - 1][2] !== q[2] || J.rows[j - 1][1] !== q[1]) { nx = { n: j - i0, t: q[2], k: q[1] === 1 }; break; } } }
    var nextTxt = "";
    if (nx) {
      var when = nx.n === 0 ? T("today") : nx.n === 1 ? T("tomorrow") : (L() === "en" ? "in " + nx.n + " days" : nx.n + " " + T("in"));
      var d = new Date(parseISO(iso) + nx.n * 864e5), ds = d.toLocaleDateString(L() === "en" ? "en-IN" : "hi-IN", { day: "numeric", month: "long", timeZone: "UTC" });
      nextTxt = '<p class="wow-next"><span>' + T("next") + " <b>" + (nx.t === 8 ? T("ash") : T("chat")) + "</b></span><span>" + ds + " · " + when + '</span><a href="calendar.html">' + T("cal") + "</a></p>";
    }
    /* the 15 moons of this paksha, today marked */
    var strip = "";
    for (var s = 1; s <= 15; s++) strip += '<i class="' + (s === t ? "wow-now " : "") + (s === 8 || s === 14 ? "wow-mk" : "") + '" title="' + tithiName(k, s) + '" data-p="' + phaseOf(k, s) + '">' + moonSVG("wms" + s, 20) + "</i>";
    var sec = document.createElement("section"); sec.className = "wow-moon-sec"; sec.setAttribute("aria-label", T("moonEye"));
    sec.innerHTML = '<div class="wrap wow-moon"><div class="wow-moon-orb" style="--lit:' + (litPct(p) / 100) + '">' + moonSVG("wmb", 100) + '</div><div><p class="wow-moon-eye">' + T("moonEye") + "</p><h2>" + full +
      '</h2><p class="wow-moon-meta">' + T("lit") + ' <b class="wow-pct">0%</b> · ' + (p <= .5 ? T("wax") : T("wane")) + '</p><div class="wow-strip">' + strip + "</div>" + nextTxt + "</div></div>";
    hero.parentNode.insertBefore(sec, hero.nextSibling);
    sec.querySelectorAll(".wow-strip i").forEach(function (el) { setMoon(el.querySelector("svg"), +el.getAttribute("data-p"), 20); });
    var big = sec.querySelector(".wow-moon-orb svg"), pct = sec.querySelector(".wow-pct");
    function show(v) { setMoon(big, v, 100); pct.textContent = litPct(v) + "%"; }
    if (RM || !("IntersectionObserver" in window)) { show(p); return; }
    show(.004);
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return; io.disconnect();
      var a0 = performance.now(), from = k ? .5 : .004;   /* the waning moon grows down from full, the waxing one up from new */
      (function f(n) { var e = Math.min(1, (n - a0) / 1900), ez = 1 - Math.pow(1 - e, 3); show(from + (p - from) * ez); if (e < 1) requestAnimationFrame(f); })(a0);
    }, { threshold: .45 });
    io.observe(sec);
  }

  /* ======================= timeline page ======================= */
  function timeline() {
    var tl = document.querySelector(".tl"); if (!tl || tl.querySelector(".wow-tl-line")) return;
    document.body.classList.add("wow-tl");
    var line = document.createElement("span"); line.className = "wow-tl-line"; line.setAttribute("aria-hidden", "true"); tl.appendChild(line);
    var tk = false;
    function upd() { tk = false; var r = tl.getBoundingClientRect(), mid = innerHeight * .62; line.style.setProperty("--tlp", Math.max(0, Math.min(1, (mid - r.top) / r.height)).toFixed(4)); }
    addEventListener("scroll", function () { if (!tk) { tk = true; requestAnimationFrame(upd); } }, { passive: true }); addEventListener("resize", upd); upd();
    var items = tl.querySelectorAll(".tl-item");
    if (RM || !("IntersectionObserver" in window)) { items.forEach(function (i) { i.classList.add("wow-in"); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("wow-in"); io.unobserve(e.target); var d = e.target.querySelector(".tl-dot"); if (d) { var b = d.getBoundingClientRect(); sparkle(b.left + 7, b.top + 7, 10, 3.5); } } }); }, { threshold: .25, rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (i) { io.observe(i); });
  }

  /* ======================= start ======================= */
  var HOME = !!document.getElementById("hero");
  if (HOME) intro();
  function boot() {
    if (HOME) { story(); moon(); aartiButton(); return; }
    /* other pages: progress line, sparks; the timeline when its list appears (it can come later from the Sheet) */
    story();
    timeline();
    if (!document.querySelector(".tl")) { var mo = new MutationObserver(function () { if (document.querySelector(".tl .tl-item")) { mo.disconnect(); timeline(); } }); mo.observe(document.getElementById("main") || document.body, { childList: true, subtree: true }); }
  }
  /* main.js fills the hero and the tithi chip on DOMContentLoaded; start just after it */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(boot, 60); }); else setTimeout(boot, 60);
  /* the language switch re-renders texts: rebuild our pieces in the new language */
  new MutationObserver(function () {
    var m = document.querySelector(".wow-moon-sec"), b = document.querySelector(".wow-aarti-row");
    if (m && m.getAttribute("data-l") !== L()) { m.remove(); if (b) b.remove(); setTimeout(function () { moon(); aartiButton(); var s = document.querySelector(".wow-moon-sec"); if (s) s.setAttribute("data-l", L()); }, 80); }
  }).observe(H, { attributes: true, attributeFilter: ["lang"] });
  setTimeout(function () { var s = document.querySelector(".wow-moon-sec"); if (s) s.setAttribute("data-l", L()); }, 200);
})();
