/* ============================================================
   Lanternwick — shared components + village interaction
   ============================================================ */
(function () {
  "use strict";

  /* ---------- data: the 8 houses = the 8 nav signposts, in order ---------- */
  var HOUSES = [
    { key: "lanternfall",  num: "01", label: "Lanternfall",      href: "work/lanternfall.html" },
    { key: "hollow-atlas", num: "02", label: "The Hollow Atlas", href: "work/the-hollow-atlas.html" },
    { key: "moss-mortar",  num: "03", label: "Moss & Mortar",    href: "work/moss-and-mortar.html" },
    { key: "small-hours",  num: "04", label: "Small Hours",      href: "work/small-hours.html" },
    { key: "process",      num: "P",  label: "Process",          href: "about.html#process" },
    { key: "about",        num: "A",  label: "About",            href: "about.html" },
    { key: "services",     num: "S",  label: "Services",         href: "about.html#services" },
    { key: "noor",         num: "N",  label: "Noor Ashby",       href: "contact.html" }
  ];

  /* ---------- house SVG (cozy lantern cottage) ---------- */
  function houseSVG() {
    return '' +
      '<svg viewBox="0 0 120 150" role="img" aria-hidden="true">' +
        '<ellipse cx="60" cy="142" rx="46" ry="7" fill="rgba(0,0,0,.35)"/>' +
        // chimney
        '<rect class="house__chim" x="78" y="34" width="12" height="22" rx="2"/>' +
        // body
        '<rect class="house__body" x="22" y="64" width="76" height="74" rx="6"/>' +
        // roof
        '<polygon class="house__roof" points="10,66 60,22 110,66"/>' +
        // door
        '<rect class="house__door" x="50" y="104" width="20" height="34" rx="3"/>' +
        '<circle cx="66" cy="122" r="1.6" fill="#ffc15e"/>' +
        // windows
        '<rect class="house__win" x="30" y="80" width="20" height="20" rx="3"/>' +
        '<rect class="house__win" x="70" y="80" width="20" height="20" rx="3"/>' +
        // hanging lantern on a stem from the eave
        '<line class="house__stem" x1="96" y1="60" x2="96" y2="78"/>' +
        '<rect class="house__lantern" x="90" y="78" width="12" height="16" rx="3"/>' +
        '<rect class="house__lantern" x="94" y="74" width="4" height="5" rx="1"/>' +
      '</svg>';
  }

  /* ---------- path prefix so links work from /work/ subpages ---------- */
  function prefix() {
    return (location.pathname.indexOf("/work/") !== -1) ? "../" : "";
  }

  /* ---------- shared NAV ---------- */
  function renderNav(active) {
    var host = document.querySelector("[data-site-header]");
    if (!host) return;
    var p = prefix();
    var links = HOUSES.map(function (h) {
      var isActive = active === h.key ? ' class="is-active"' : '';
      return '<li><a href="' + p + h.href + '"' + isActive + '><b>' + h.num + '</b> ' + h.label + '</a></li>';
    }).join("");
    host.innerHTML =
      '<nav class="nav">' +
        '<a class="nav__brand" href="' + p + 'index.html"><span class="mark">N</span><span>Noor Ashby</span></a>' +
        '<button class="nav__toggle" aria-label="Toggle menu" aria-expanded="false">≡</button>' +
        '<ul class="nav__links">' + links + '</ul>' +
      '</nav>';

    var toggle = host.querySelector(".nav__toggle");
    var menu = host.querySelector(".nav__links");
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  /* ---------- shared FOOTER ---------- */
  function renderFooter() {
    var host = document.querySelector("[data-site-footer]");
    if (!host) return;
    host.className = "site-footer";
    var p = prefix();
    host.innerHTML =
      '<div class="wrap">' +
        '<div class="brand">Noor Ashby<small>Lanternwick studio · Porto</small></div>' +
        '<nav>' +
          '<a href="' + p + 'index.html">Village</a>' +
          '<a href="' + p + 'work.html">Work</a>' +
          '<a href="' + p + 'about.html">About</a>' +
          '<a href="' + p + 'about.html#services">Services</a>' +
          '<a href="' + p + 'about.html#process">Process</a>' +
          '<a href="' + p + 'contact.html">Contact</a>' +
        '</nav>' +
      '</div>' +
      '<div class="wrap">' +
        '<p class="framer-badge">A tiny 3D village where every house is a project. ' +
        'Recreated as a static site · original built with ' +
        '<a href="https://www.framer.com/" target="_blank" rel="noopener">Framer</a>.</p>' +
      '</div>';
  }

  /* ---------- the village interaction ---------- */
  var STORE = "lanternwick_lit_v1";

  function getLit() {
    try { return JSON.parse(localStorage.getItem(STORE) || "[]"); }
    catch (e) { return []; }
  }
  function setLit(arr) {
    try { localStorage.setItem(STORE, JSON.stringify(arr)); } catch (e) {}
  }

  function buildVillage() {
    var root = document.getElementById("houses");
    if (!root) return;
    var lit = getLit();

    HOUSES.forEach(function (h) {
      var btn = document.createElement("button");
      btn.className = "house" + (lit.indexOf(h.key) !== -1 ? " is-lit" : "");
      btn.type = "button";
      btn.setAttribute("data-key", h.key);
      btn.setAttribute("aria-pressed", lit.indexOf(h.key) !== -1 ? "true" : "false");
      btn.setAttribute("aria-label", "Light the lantern for " + h.label);
      btn.innerHTML =
        '<span class="house__label"><b>' + h.num + '</b> ' + h.label + '</span>' +
        houseSVG();

      btn.addEventListener("click", function () {
        var isLit = btn.classList.toggle("is-lit");
        btn.setAttribute("aria-pressed", isLit ? "true" : "false");
        var current = getLit();
        if (isLit) {
          if (current.indexOf(h.key) === -1) current.push(h.key);
        } else {
          current = current.filter(function (k) { return k !== h.key; });
        }
        setLit(current);
        updateCount(current.length);
        // If this house completes the village, celebrate in place (don't wander off).
        if (isLit && current.length === HOUSES.length) {
          celebrate();
          return;
        }
        // small delay so the lantern "lights" before we wander off to its page
        if (isLit) setTimeout(function () { window.location.href = prefix() + h.href; }, 450);
      });
      root.appendChild(btn);
    });

    updateCount(lit.length);
  }

  function updateCount(n) {
    var el = document.getElementById("litCount");
    if (el) {
      el.textContent = n;
      el.animate(
        [{ transform: "scale(1.4)" }, { transform: "scale(1)" }],
        { duration: 300, easing: "ease-out" }
      );
    }
    var tot = document.getElementById("houseTotal");
    if (tot) tot.textContent = HOUSES.length;
  }

  var toastTimer;
  function celebrate() {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = "🏮 Every house is lit — the whole village is awake.";
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 4000);
  }

  /* ---------- decorative SVG thumbnails for project media ---------- */
  // Used by project/work pages so the clone is self-contained (no external binaries).
  window.Lanternwick = {
    houseScene: function (seed, hue) {
      // returns an SVG string: a cozy house scene with a warm window glow
      var w = hue || "#ffc15e";
      return '' +
        '<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">' +
          '<defs>' +
            '<linearGradient id="sky' + seed + '" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0" stop-color="#1a2740"/><stop offset="1" stop-color="#0c1018"/>' +
            '</linearGradient>' +
            '<radialGradient id="glow' + seed + '" cx="50%" cy="50%" r="50%">' +
              '<stop offset="0" stop-color="' + w + '" stop-opacity=".9"/>' +
              '<stop offset="1" stop-color="' + w + '" stop-opacity="0"/>' +
            '</radialGradient>' +
          '</defs>' +
          '<rect width="400" height="300" fill="url(#sky' + seed + ')"/>' +
          '<circle cx="320" cy="60" r="34" fill="#f3e7c4" opacity=".85"/>' +
          '<rect y="210" width="400" height="90" fill="#16241c"/>' +
          '<ellipse cx="200" cy="210" rx="150" ry="14" fill="' + w + '" opacity=".10"/>' +
          '<g transform="translate(150 120)">' +
            '<rect x="0" y="40" width="100" height="70" rx="6" fill="#2c3142"/>' +
            '<polygon points="-12,42 50,-2 112,42" fill="#3a2f25"/>' +
            '<rect x="40" y="78" width="20" height="32" rx="3" fill="#1b1f2b"/>' +
            '<rect x="12" y="56" width="18" height="18" rx="3" fill="' + w + '"/>' +
            '<rect x="70" y="56" width="18" height="18" rx="3" fill="' + w + '"/>' +
            '<ellipse cx="50" cy="55" rx="60" ry="34" fill="url(#glow' + seed + ')"/>' +
          '</g>' +
        '</svg>';
    }
  };

  /* ---------- boot ---------- */
  function boot() {
    var body = document.body;
    var active = body.getAttribute("data-page") || "";
    renderNav(active);
    renderFooter();
    if (document.getElementById("houses")) buildVillage();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
