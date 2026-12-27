/* ============================================================
   Lanternwick — shared chrome + the lantern-lighting village
   ============================================================ */
(function () {
  "use strict";

  /* ---------- the 8 houses = the 8 destinations, in signpost order ----------
     x / y are percentages over the hero village image, matching each cottage. */
  var HOUSES = [
    { key: "lanternfall",  num: "01", label: "Lanternfall",      href: "work/lanternfall.html",       x: 24, y: 56 },
    { key: "hollow-atlas", num: "02", label: "The Hollow Atlas", href: "work/the-hollow-atlas.html",  x: 48, y: 26 },
    { key: "moss-mortar",  num: "03", label: "Moss & Mortar",    href: "work/moss-and-mortar.html",   x: 62, y: 45 },
    { key: "small-hours",  num: "04", label: "Small Hours",      href: "work/small-hours.html",       x: 84, y: 60 },
    { key: "process",      num: "P",  label: "Process",          href: "about.html#process",          x: 28, y: 30 },
    { key: "about",        num: "A",  label: "About",            href: "about.html",                  x: 38, y: 44 },
    { key: "services",     num: "S",  label: "Services",         href: "about.html#services",         x: 45, y: 57 },
    { key: "noor",         num: "N",  label: "Noor Ashby",       href: "contact.html",                x: 77, y: 34 }
  ];

  var NAV = [
    { label: "Work",     href: "work.html",        key: "work" },
    { label: "About",    href: "about.html",       key: "about" },
    { label: "Services", href: "about.html#services", key: "services" },
    { label: "Process",  href: "about.html#process",  key: "process" }
  ];

  var STORE = "lanternwick_lit_v2";

  /* ---------- links must resolve from /work/ subpages ---------- */
  function prefix() {
    return (location.pathname.indexOf("/work/") !== -1) ? "../" : "";
  }

  function getLit() {
    try { return JSON.parse(localStorage.getItem(STORE) || "[]"); } catch (e) { return []; }
  }
  function setLit(arr) {
    try { localStorage.setItem(STORE, JSON.stringify(arr)); } catch (e) {}
  }

  /* ---------- NAV ---------- */
  function renderNav(active) {
    var host = document.querySelector("[data-site-header]");
    if (!host) return;
    var p = prefix();
    var links = NAV.map(function (n) {
      var on = active === n.key ? ' class="is-active"' : '';
      return '<li><a href="' + p + n.href + '"' + on + '>' + n.label + '</a></li>';
    }).join("");

    host.className = "nav-shell";
    host.innerHTML =
      '<nav class="nav">' +
        '<a class="nav__brand" href="' + p + 'index.html">' +
          '<b>Noor Ashby</b><span>Illustrator, game &amp; 3D artist</span>' +
        '</a>' +
        '<button class="nav__toggle" aria-label="Menu" aria-expanded="false">Menu</button>' +
        '<ul class="nav__links">' + links +
          '<li><a class="btn btn--solid btn--sm" href="' + p + 'contact.html">Get in touch</a></li>' +
        '</ul>' +
      '</nav>';

    var toggle = host.querySelector(".nav__toggle");
    var menu = host.querySelector(".nav__links");
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Close" : "Menu";
    });
  }

  /* ---------- FOOTER ---------- */
  function renderFooter() {
    var host = document.querySelector("[data-site-footer]");
    if (!host) return;
    var p = prefix();
    host.className = "site-footer";
    host.innerHTML =
      '<div class="wrap">' +
        '<div class="top">' +
          '<div class="brand">Noor Ashby<small>Lanternwick studio · Porto</small></div>' +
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
          '<span>A tiny village where every house is a project.</span>' +
          '<span>© ' + new Date().getFullYear() + ' Noor Ashby · Lanternwick</span>' +
        '</div>' +
      '</div>';
  }

  /* ---------- the village ---------- */
  function buildVillage() {
    var root = document.getElementById("houses");
    if (!root) return;
    var lit = getLit();

    HOUSES.forEach(function (h) {
      var b = document.createElement("button");
      b.className = "spot" + (lit.indexOf(h.key) !== -1 ? " is-lit" : "");
      b.type = "button";
      b.style.left = h.x + "%";
      b.style.top = h.y + "%";
      b.setAttribute("aria-pressed", lit.indexOf(h.key) !== -1 ? "true" : "false");
      b.setAttribute("aria-label", "Light the lantern for " + h.label);
      b.innerHTML = '<span class="spot__dot"></span>' +
                    '<span class="spot__label"><b>' + h.num + '</b>' + h.label + '</span>';

      b.addEventListener("click", function () {
        var isLit = b.classList.toggle("is-lit");
        b.setAttribute("aria-pressed", isLit ? "true" : "false");

        var current = getLit();
        if (isLit) {
          if (current.indexOf(h.key) === -1) current.push(h.key);
        } else {
          current = current.filter(function (k) { return k !== h.key; });
        }
        setLit(current);
        updateCount(current.length);

        // whole village awake → celebrate in place
        if (isLit && current.length === HOUSES.length) { celebrate(); return; }
        // otherwise light it, then wander over to that house
        if (isLit) setTimeout(function () { window.location.href = prefix() + h.href; }, 520);
      });

      root.appendChild(b);
    });

    updateCount(lit.length);
  }

  function updateCount(n) {
    var el = document.getElementById("litCount");
    if (el) {
      el.textContent = n;
      if (el.animate) el.animate([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    }
    var tot = document.getElementById("houseTotal");
    if (tot) tot.textContent = HOUSES.length;
  }

  var toastTimer;
  function celebrate() {
    var t = document.getElementById("toast");
    if (!t) return;
    t.textContent = "Every lantern is lit — the whole village is awake.";
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 4500);
  }

  /* ---------- reset helper (dev/console) ---------- */
  window.lanternwickReset = function () { setLit([]); updateCount(0); return "village reset"; };

  /* ---------- boot ---------- */
  function boot() {
    renderNav(document.body.getAttribute("data-page") || "");
    renderFooter();
    if (document.getElementById("houses")) buildVillage();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
