/* ============================================================
   Lanternwick — shared chrome: nav, footer, theme, HUD,
   and the 2D fallback village used when WebGL is unavailable.
   ============================================================ */
(function () {
  "use strict";

  var STORE_LIT = "lanternwick_lit_v3";
  var STORE_THEME = "lanternwick_theme";

  var WORK = [
    { num: "01", label: "Lanternfall", href: "work/lanternfall.html" },
    { num: "02", label: "The Hollow Atlas", href: "work/the-hollow-atlas.html" },
    { num: "03", label: "Moss & Mortar", href: "work/moss-and-mortar.html" },
    { num: "04", label: "Small Hours", href: "work/small-hours.html" }
  ];

  var LINKS = [
    { label: "About", href: "about.html", key: "about" },
    { label: "Process", href: "about.html#process", key: "process" },
    { label: "Services", href: "about.html#services", key: "services" },
    { label: "Contact", href: "contact.html", key: "contact" }
  ];

  /* 2D fallback hotspot map over assets/hero-village.jpg */
  var SPOTS = [
    { key: "lanternfall",  num: "01", label: "Lanternfall",      href: "work/lanternfall.html",       x: 24, y: 56 },
    { key: "hollow-atlas", num: "02", label: "The Hollow Atlas", href: "work/the-hollow-atlas.html",  x: 48, y: 26 },
    { key: "moss-mortar",  num: "03", label: "Moss & Mortar",    href: "work/moss-and-mortar.html",   x: 62, y: 45 },
    { key: "small-hours",  num: "04", label: "Small Hours",      href: "work/small-hours.html",       x: 84, y: 60 },
    { key: "contact",      num: "05", label: "Contact",          href: "contact.html",                x: 28, y: 30 },
    { key: "process",      num: "P",  label: "Process",          href: "about.html#process",          x: 38, y: 44 },
    { key: "about",        num: "A",  label: "About",            href: "about.html",                  x: 45, y: 57 },
    { key: "services",     num: "S",  label: "Services",         href: "about.html#services",         x: 77, y: 34 }
  ];

  function prefix() { return (/\/work\//.test(location.pathname)) ? "../" : ""; }
  function getLit() { try { return JSON.parse(localStorage.getItem(STORE_LIT) || "[]"); } catch (e) { return []; } }
  function setLit(a) { try { localStorage.setItem(STORE_LIT, JSON.stringify(a)); } catch (e) {} }

  /* ============================================================
     NAV
     ============================================================ */
  function renderNav(active) {
    var host = document.querySelector("[data-site-header]");
    if (!host) return;
    var p = prefix();

    var workItems = WORK.map(function (w) {
      return '<a href="' + p + w.href + '"><b>' + w.num + '</b>' + w.label + '</a>';
    }).join("") + '<a href="' + p + 'work.html"><b>→</b>All work</a>';

    var links = LINKS.map(function (l) {
      return '<a href="' + p + l.href + '"' + (active === l.key ? ' class="is-active"' : '') + '>' + l.label + '</a>';
    }).join("");

    host.className = "topbar";
    host.innerHTML =
      '<a class="brand" href="' + p + 'index.html">' +
        '<span class="brand__mark">N</span><span class="brand__name">Noor Ashby</span>' +
      '</a>' +
      '<div class="topbar__right">' +
        '<nav class="menu" id="mainMenu">' +
          '<span class="menu__drop">' +
            '<button type="button" class="menu__work" aria-expanded="false">Work <span class="chev">⌄</span></button>' +
            '<span class="drop">' + workItems + '</span>' +
          '</span>' + links +
        '</nav>' +
        '<button class="iconbtn" id="themeToggle" type="button" aria-label="Toggle day and night">☾</button>' +
        '<button class="iconbtn menu-toggle" type="button" aria-label="Menu" aria-expanded="false">≡</button>' +
      '</div>';

    var drop = host.querySelector(".menu__drop");
    var dropBtn = host.querySelector(".menu__work");
    dropBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = drop.classList.toggle("open");
      dropBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function () { drop.classList.remove("open"); });

    var mt = host.querySelector(".menu-toggle");
    mt.addEventListener("click", function () {
      var open = host.classList.toggle("menu-open");
      mt.setAttribute("aria-expanded", open ? "true" : "false");
      mt.textContent = open ? "✕" : "≡";
    });
  }

  /* ============================================================
     FOOTER
     ============================================================ */
  function renderFooter() {
    var host = document.querySelector("[data-site-footer]");
    if (!host) return;
    var p = prefix();
    host.className = "site-footer";
    host.innerHTML =
      '<div class="wrap">' +
        '<div class="top">' +
          '<div class="brand-line">Noor Ashby<small>Lanternwick studio · Porto</small></div>' +
          '<nav>' +
            '<a href="' + p + 'index.html">The village</a>' +
            '<a href="' + p + 'work.html">Work</a>' +
            '<a href="' + p + 'about.html">About</a>' +
            '<a href="' + p + 'about.html#services">Services</a>' +
            '<a href="' + p + 'about.html#process">Process</a>' +
            '<a href="mailto:hello@lanternwick.studio">hello@lanternwick.studio</a>' +
          '</nav>' +
        '</div>' +
        '<div class="bottom">' +
          '<span>Lighting the lanterns — a tiny village where every house is a project.</span>' +
          '<span>© ' + new Date().getFullYear() + ' Noor Ashby · Lanternwick</span>' +
        '</div>' +
      '</div>';
  }

  /* ============================================================
     THEME
     ============================================================ */
  function initTheme() {
    var saved = "light";
    try { saved = localStorage.getItem(STORE_THEME) === "dark" ? "dark" : "light"; } catch (e) {}
    document.documentElement.setAttribute("data-theme", saved);
    paint(saved);
    document.addEventListener("click", function (e) {
      if (!e.target.closest || !e.target.closest("#themeToggle")) return;
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(STORE_THEME, next); } catch (err) {}
      paint(next);
      window.dispatchEvent(new CustomEvent("lanternwick:theme", { detail: next }));
    });
  }
  function paint(t) {
    var b = document.getElementById("themeToggle");
    if (b) b.textContent = t === "dark" ? "☀" : "☾";
  }

  /* ============================================================
     HUD + TOAST
     ============================================================ */
  var toastTimer;
  function toast(msg) {
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 5000);
  }

  function updateHUD(n, total) {
    var c = document.getElementById("litCount");
    var t = document.getElementById("houseTotal");
    if (t) t.textContent = total;
    if (c) {
      c.textContent = n;
      if (c.animate) c.animate([{ transform: "scale(1.4)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    }
  }

  window.lanternwick = {
    toast: toast,
    updateHUD: updateHUD,
    getLit: getLit,
    setLit: setLit,
    prefix: prefix,
    spots: SPOTS,
    reset: function () { setLit([]); updateHUD(0, SPOTS.length); return "village reset"; }
  };

  /* ============================================================
     2D FALLBACK (only when village3d.js reports no WebGL)
     ============================================================ */
  function buildFallback() {
    var layer = document.getElementById("houses");
    if (!layer) return;
    var lit = getLit();

    SPOTS.forEach(function (s) {
      var b = document.createElement("button");
      b.className = "spot" + (lit.indexOf(s.key) !== -1 ? " is-lit" : "");
      b.type = "button";
      b.style.left = s.x + "%";
      b.style.top = s.y + "%";
      b.innerHTML = '<span class="spot__dot"></span><span class="spot__label"><b>' + s.num + '</b>' + s.label + '</span>';
      b.addEventListener("click", function () {
        var on = b.classList.toggle("is-lit");
        var cur = getLit();
        if (on) { if (cur.indexOf(s.key) === -1) cur.push(s.key); }
        else { cur = cur.filter(function (k) { return k !== s.key; }); }
        setLit(cur);
        updateHUD(cur.length, SPOTS.length);
        if (on && cur.length === SPOTS.length) { toast("Every lantern is lit — the whole village is awake."); return; }
        if (on) setTimeout(function () { window.location.href = prefix() + s.href; }, 520);
      });
      layer.appendChild(b);
    });
    updateHUD(lit.length, SPOTS.length);
  }

  /* ---------- boot ---------- */
  function boot() {
    renderNav(document.body.getAttribute("data-page") || "");
    renderFooter();
    initTheme();
    if (document.body.hasAttribute("data-village")) {
      // give village3d.js a beat to fail before falling back
      setTimeout(function () {
        if (document.body.classList.contains("no-3d")) buildFallback();
      }, 60);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
