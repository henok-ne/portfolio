/* ============================================================
   Lanternwick — the 3D village
   A real-time low-poly world: pan, zoom, orbit, and eight
   houses you light by clicking. Renders into #village canvas;
   HTML pill signposts are projected from 3D each frame.
   Requires vendor/three.min.js (global THREE).
   ============================================================ */
(function () {
  "use strict";

  /* ---------- the 8 destinations, positions from the real map ---------- */
  var HOUSES = [
    { key: "lanternfall",  num: "01", label: "Lanternfall",      href: "work/lanternfall.html",      x: -6.2, z: -3.4, kind: "cottage", wall: 0xc4763f, roof: 0x4a3227 },
    { key: "hollow-atlas", num: "02", label: "The Hollow Atlas", href: "work/the-hollow-atlas.html", x:  1.9, z: -6.6, kind: "tower",   wall: 0xe4dcc6, roof: 0x3f4b5c },
    { key: "moss-mortar",  num: "03", label: "Moss & Mortar",    href: "work/moss-and-mortar.html",  x:  6.4, z: -3.1, kind: "barn",    wall: 0x9d7b56, roof: 0x5b4632 },
    { key: "small-hours",  num: "04", label: "Small Hours",      href: "work/small-hours.html",      x:  1.2, z:  5.6, kind: "round",   wall: 0xcfc4a8, roof: 0x6d4f3a },
    { key: "contact",      num: "05", label: "Contact",          href: "contact.html",               x:  0.0, z:  0.0, kind: "well",    wall: 0xb9ad93, roof: 0x4f4034 },
    { key: "process",      num: "P",  label: "Process",          href: "about.html#process",         x: -1.4, z: -9.4, kind: "windmill",wall: 0xb08a5e, roof: 0x53402e },
    { key: "about",        num: "A",  label: "About",            href: "about.html",                 x: -6.6, z:  2.6, kind: "cottage", wall: 0xd8cdb2, roof: 0x7a4f39 },
    { key: "services",     num: "S",  label: "Services",         href: "about.html#services",        x:  7.6, z:  3.4, kind: "workshop",wall: 0xa98b67, roof: 0x453a2c }
  ];

  var STORE_LIT = "lanternwick_lit_v3";
  var STORE_THEME = "lanternwick_theme";

  var THEMES = {
    light: {
      sky: 0x93c85a, fog: 0x93c85a, grass: 0x8dc24f, grass2: 0x7fb247,
      dirt: 0xc7a86d, water: 0x59c4ec, bank: 0x74a94a,
      sun: 0xfff4d6, sunI: 1.05, ambI: 0.72, amb: 0xd8f0c0,
      win: 0x2f3a4a, winLit: 0xffc15e, night: false
    },
    dark: {
      sky: 0x141d2b, fog: 0x141d2b, grass: 0x2f4a34, grass2: 0x27402d,
      dirt: 0x5a4c36, water: 0x1d4b63, bank: 0x24392a,
      sun: 0x9fb6e8, sunI: 0.32, ambI: 0.34, amb: 0x2a3550,
      win: 0x1a2130, winLit: 0xffc15e, night: true
    }
  };

  /* ---------- state ---------- */
  var renderer, scene, camera, sun, amb, hemi;
  var root, ground, world = { houses: [], meshes: [], trees: [] };
  var ray, pointer;
  var cam = { yaw: 0.0, pitch: 0.92, dist: 30, tx: 0, tz: 0 };
  var camGoal = { yaw: 0.0, pitch: 0.92, dist: 30, tx: 0, tz: 0 };
  var lit = [], theme = "light", T = THEMES.light;
  var labelLayer, hovered = null, ready = false;
  var windmills = [], pads = [], glowTex;

  /* ============================================================
     helpers
     ============================================================ */
  function mat(color, opts) {
    return new THREE.MeshPhongMaterial(Object.assign({
      color: color, shininess: 0, flatShading: true
    }, opts || {}));
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function getLit() { try { return JSON.parse(localStorage.getItem(STORE_LIT) || "[]"); } catch (e) { return []; } }
  function setLit(a) { try { localStorage.setItem(STORE_LIT, JSON.stringify(a)); } catch (e) {} }

  function glowTexture() {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var g = c.getContext && c.getContext("2d");
    if (!g) return null;
    var grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(255,205,120,1)");
    grd.addColorStop(0.35, "rgba(255,180,77,0.45)");
    grd.addColorStop(1, "rgba(255,170,60,0)");
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }

  /* ============================================================
     architecture — every house is a small kit of primitives
     ============================================================ */
  function addWindows(group, defs, count) {
    group.userData.windows = [];
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i];
      var m = new THREE.Mesh(new THREE.BoxGeometry(d[3] || 0.42, d[4] || 0.42, 0.06), mat(T.win, { emissive: 0x000000 }));
      m.position.set(d[0], d[1], d[2]);
      if (d[5]) m.rotation.y = d[5];
      group.add(m);
      group.userData.windows.push(m);
    }
  }

  function cottage(cfg) {
    var g = new THREE.Group();
    var w = cfg.w || 2.0, d = cfg.d || 1.8, h = cfg.h || 1.5;
    var wall = mat(cfg.wall), roof = mat(cfg.roof);

    var body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wall);
    body.position.y = h / 2; body.castShadow = body.receiveShadow = true;
    g.add(body);

    var r = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), roof);
    r.rotation.y = Math.PI / 4;
    r.scale.set(w * 0.82, cfg.rh || 1.0, d * 0.82);
    r.position.y = h + (cfg.rh || 1.0) / 2;
    r.castShadow = true;
    g.add(r);

    // door
    var door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.85, 0.08), mat(0x4a3626));
    door.position.set(0, 0.42, d / 2 + 0.02);
    g.add(door);

    // chimney
    if (cfg.chimney !== false) {
      var ch = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.3), mat(0x8a5a44));
      ch.position.set(w * 0.28, h + (cfg.rh || 1) * 0.62, -d * 0.2);
      ch.castShadow = true;
      g.add(ch);
    }

    addWindows(g, [
      [-w * 0.28, h * 0.58, d / 2 + 0.02],
      [w * 0.28, h * 0.58, d / 2 + 0.02]
    ]);
    return g;
  }

  function tower(cfg) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 2.6, 8), mat(cfg.wall));
    body.position.y = 1.3; body.castShadow = body.receiveShadow = true; g.add(body);

    var roof = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.5, 8), mat(cfg.roof));
    roof.position.y = 3.35; roof.castShadow = true; g.add(roof);

    var ring = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.16, 8), mat(0x8a6f4c));
    ring.position.y = 2.15; g.add(ring);

    addWindows(g, [
      [0, 1.7, 1.02], [0.85, 1.1, 0.55, 0.38, 0.38, 0.6], [-0.85, 1.1, 0.55, 0.38, 0.38, -0.6]
    ]);

    var door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.1), mat(0x4a3626));
    door.position.set(0, 0.45, 1.05); g.add(door);
    return g;
  }

  function barn(cfg) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.7, 2.2), mat(cfg.wall));
    body.position.y = 0.85; body.castShadow = body.receiveShadow = true; g.add(body);

    // gambrel-ish: two stacked hip roofs
    var r1 = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), mat(cfg.roof));
    r1.rotation.y = Math.PI / 4; r1.scale.set(1.85, 0.8, 1.6); r1.position.y = 2.1; r1.castShadow = true; g.add(r1);
    var r2 = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), mat(cfg.roof));
    r2.rotation.y = Math.PI / 4; r2.scale.set(1.1, 0.7, 0.95); r2.position.y = 2.7; r2.castShadow = true; g.add(r2);

    var bay = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.1), mat(0x5b3f2b));
    bay.position.set(0, 0.6, 1.12); g.add(bay);

    // little flower boxes = colour pops
    for (var i = -1; i <= 1; i += 2) {
      var box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.16), mat(0x6d4c33));
      box.position.set(i * 0.95, 1.15, 1.16); g.add(box);
      var fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), mat(pick([0xe8724f, 0xf0c04a, 0xc874c8])));
      fl.position.set(i * 0.95, 1.32, 1.16); g.add(fl);
    }

    addWindows(g, [[-0.95, 1.15, 1.12, 0.42, 0.42], [0.95, 1.15, 1.12, 0.42, 0.42]]);
    return g;
  }

  function roundHut(cfg) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 1.5, 10), mat(cfg.wall));
    body.position.y = 0.75; body.castShadow = body.receiveShadow = true; g.add(body);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.5, 10), mat(cfg.roof));
    roof.position.y = 2.2; roof.castShadow = true; g.add(roof);
    var knob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), mat(0xd9b24a));
    knob.position.y = 3.0; g.add(knob);
    // mossy dome
    var moss = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), mat(0x6fa03c));
    moss.position.set(1.0, 1.5, 0.6); moss.scale.set(1, 0.5, 1); g.add(moss);
    var door = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.1), mat(0x4a3626));
    door.position.set(0, 0.48, 1.32); g.add(door);
    addWindows(g, [[-0.85, 1.0, 0.95, 0.4, 0.4, 0.7], [0.85, 1.0, 0.95, 0.4, 0.4, -0.7]]);
    return g;
  }

  function workshop(cfg) {
    var g = cottage(cfg);
    // lean-to roof + sign board
    var shed = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1.1), mat(0x8f7550));
    shed.position.set(-1.5, 0.45, 0.2); shed.castShadow = true; g.add(shed);
    var sroof = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), mat(cfg.roof));
    sroof.rotation.y = Math.PI / 4; sroof.scale.set(1.1, 0.45, 0.85); sroof.position.set(-1.5, 1.1, 0.2); g.add(sroof);
    var sign = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.06), mat(0x2f4034));
    sign.position.set(0, 2.05, 1.0); g.add(sign);
    return g;
  }

  function windmill(cfg) {
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 2.4, 8), mat(cfg.wall));
    body.position.y = 1.2; body.castShadow = body.receiveShadow = true; g.add(body);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.0, 8), mat(cfg.roof));
    cap.position.y = 2.9; cap.castShadow = true; g.add(cap);

    var hub = new THREE.Group();
    hub.position.set(0, 2.25, 0.95);
    var axle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), mat(0x4a3626));
    axle.rotation.x = Math.PI / 2; hub.add(axle);
    for (var i = 0; i < 4; i++) {
      var arm = new THREE.Group();
      arm.rotation.z = i * Math.PI / 2;
      var spar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.9, 0.08), mat(0x6b4f34));
      spar.position.y = 0.95; spar.castShadow = true; arm.add(spar);
      var sail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.5, 0.04), mat(0xe8e2d0));
      sail.position.set(0.26, 1.0, 0.05); sail.castShadow = true; arm.add(sail);
      hub.add(arm);
    }
    g.add(hub);
    windmills.push(hub);

    var door = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.1), mat(0x4a3626));
    door.position.set(0, 0.45, 1.18); g.add(door);
    addWindows(g, [[0, 1.7, 0.95, 0.38, 0.38]]);
    return g;
  }

  function well(cfg) {
    var g = new THREE.Group();
    var basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.7, 10), mat(cfg.wall));
    basin.position.y = 0.35; basin.castShadow = basin.receiveShadow = true; g.add(basin);
    var water = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 10), mat(T.water));
    water.position.y = 0.66; g.add(water);
    world.water = water;

    for (var i = -1; i <= 1; i += 2) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 0.14), mat(0x6b4f34));
      post.position.set(i * 0.8, 1.0, 0); post.castShadow = true; g.add(post);
    }
    var beam = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.14), mat(0x6b4f34));
    beam.position.y = 1.7; beam.castShadow = true; g.add(beam);
    var roof = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.7, 4), mat(cfg.roof));
    roof.rotation.y = Math.PI / 4; roof.position.y = 2.05; roof.castShadow = true; g.add(roof);
    var bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.24, 6), mat(0x8a6f4c));
    bucket.position.set(0, 1.15, 0); g.add(bucket);

    // mailbox beside the hub — this is the "Contact" house
    var mb = new THREE.Group();
    mb.position.set(1.6, 0, 0.4);
    var mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.8, 0.12), mat(0x6b4f34));
    mbPost.position.y = 0.4; mb.add(mbPost);
    var mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.34), mat(0x2f5b7a));
    mbBox.position.y = 0.95; mbBox.castShadow = true; mb.add(mbBox);
    g.add(mb);
    addWindows(g, []);
    g.userData.mailbox = mbBox;
    return g;
  }

  var BUILDERS = { cottage: cottage, tower: tower, barn: barn, round: roundHut, workshop: workshop, windmill: windmill, well: well };

  /* ============================================================
     nature
     ============================================================ */
  function pine(scale) {
    var g = new THREE.Group();
    var t = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.5, 5), mat(0x6b4a2f));
    t.position.y = 0.25; t.castShadow = true; g.add(t);
    var c1 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.5, 7), mat(pick([0x2f7d32, 0x357f38, 0x3d8b40])));
    c1.position.y = 1.15; c1.castShadow = true; g.add(c1);
    var c2 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.15, 7), mat(pick([0x37873a, 0x40913f])));
    c2.position.y = 1.95; c2.castShadow = true; g.add(c2);
    g.scale.setScalar(scale || 1);
    return g;
  }

  function bushTree(scale) {
    var g = new THREE.Group();
    var t = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.7, 5), mat(0x6b4a2f));
    t.position.y = 0.35; t.castShadow = true; g.add(t);
    var blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), mat(pick([0x8bc34a, 0x94c95a, 0x7fb545])));
    blob.position.y = 1.25; blob.castShadow = true; blob.scale.set(1, 0.85, 1); g.add(blob);
    if (Math.random() < 0.5) {
      var b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), mat(0x9fd06a));
      b2.position.set(0.6, 1.0, 0.2); b2.castShadow = true; g.add(b2);
    }
    g.scale.setScalar(scale || 1);
    return g;
  }

  function rock() {
    var m = new THREE.Mesh(new THREE.IcosahedronGeometry(rnd(0.22, 0.5), 0), mat(pick([0xa9a79c, 0x9b9a90, 0xb8b6ab])));
    m.position.y = 0.12; m.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3));
    m.scale.set(1, 0.6, 1); m.castShadow = true;
    return m;
  }

  function flowerPatch(x, z) {
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    for (var i = 0; i < 7; i++) {
      var f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 0), mat(pick([0xf7f3e8, 0xf0c04a, 0xe8724f, 0xc874c8])));
      f.position.set(rnd(-0.7, 0.7), rnd(0.12, 0.26), rnd(-0.7, 0.7));
      g.add(f);
    }
    return g;
  }

  function lanternPost(x, z) {
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.5, 5), mat(0x2c2f36));
    post.position.y = 0.75; post.castShadow = true; g.add(post);
    var glass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), mat(T.winLit, { emissive: 0x000000 }));
    glass.position.y = 1.6; g.add(glass);
    var cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 4), mat(0x2c2f36));
    cap.position.y = 1.82; g.add(cap);
    g.userData.lamp = glass;
    world.lamps = world.lamps || [];
    world.lamps.push(glass);
    return g;
  }

  /* ============================================================
     world assembly
     ============================================================ */
  function build() {
    root = new THREE.Group();
    scene.add(root);

    /* --- meadow --- */
    ground = new THREE.Mesh(new THREE.CircleGeometry(44, 48), mat(T.grass));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    root.add(ground);

    world.patches = [];
    for (var i = 0; i < 26; i++) {
      var p = new THREE.Mesh(new THREE.CircleGeometry(rnd(1.6, 4.4), 10), mat(T.grass2));
      p.rotation.x = -Math.PI / 2;
      p.position.set(rnd(-24, 24), 0.01, rnd(-24, 24));
      root.add(p);
      world.patches.push(p);
    }

    /* --- river cutting across, with a bank --- */
    var river = new THREE.Group();
    var bed = new THREE.Mesh(new THREE.BoxGeometry(72, 0.12, 4.2), mat(T.bank));
    bed.position.set(14, 0.02, 10); bed.rotation.y = -0.42; river.add(bed);
    world.bed = bed;
    var flow = new THREE.Mesh(new THREE.BoxGeometry(72, 0.1, 3.2), mat(T.water, { shininess: 40, specular: 0x88ddff }));
    flow.position.set(14, 0.08, 10); flow.rotation.y = -0.42; river.add(flow);
    root.add(river);
    world.flow = flow;

    for (var l = 0; l < 14; l++) {
      var pad = new THREE.Mesh(new THREE.CylinderGeometry(rnd(0.2, 0.4), 0.4, 0.05, 6), mat(0x6fa03c));
      var t = rnd(-34, 34);
      pad.position.set(14 + t * Math.cos(-0.42), 0.14, 10 - t * Math.sin(-0.42) + rnd(-1.1, 1.1));
      pad.userData = { t: t, x0: 14, z0: 10 };
      root.add(pad); pads.push(pad);
    }

    /* --- dotted dirt paths from the hub to each house --- */
    var stoneGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.06, 6);
    var stoneMat = mat(T.dirt);
    var segs = [];
    HOUSES.forEach(function (h) {
      if (h.key === "contact") return;
      var steps = Math.max(6, Math.round(Math.hypot(h.x, h.z) * 1.9));
      for (var s = 1; s <= steps; s++) {
        var f = s / steps;
        segs.push([h.x * f + rnd(-0.1, 0.1), h.z * f + rnd(-0.1, 0.1)]);
      }
    });
    var stones = new THREE.InstancedMesh(stoneGeo, stoneMat, segs.length);
    var mtx = new THREE.Matrix4();
    segs.forEach(function (s, idx) {
      mtx.makeTranslation(s[0], 0.03, s[1]);
      stones.setMatrixAt(idx, mtx);
    });
    stones.instanceMatrix.needsUpdate = true;
    stones.receiveShadow = true;
    root.add(stones);
    world.stones = stones;

    /* --- the eight houses --- */
    HOUSES.forEach(function (h) {
      var g = (BUILDERS[h.kind] || cottage)(h);
      g.position.set(h.x, 0, h.z);
      g.rotation.y = Math.atan2(-h.x, -h.z) + (h.kind === "well" ? 0.4 : 0);
      g.userData.house = h;
      // glow sprite for a lit lantern
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex || undefined, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.set(4.2, 4.2, 1);
      sp.position.y = 1.7;
      g.add(sp);
      g.userData.glow = sp;

      g.traverse(function (m) { if (m.isMesh) { m.userData.house = h; world.meshes.push(m); } });
      root.add(g);
      world.houses.push(g);
    });

    /* --- trees, rocks, flowers, lanterns --- */
    function blocked(x, z, pad) {
      if (Math.hypot(x - (14), z - (10)) < 5.5) {
        // keep off the river band
        var d = Math.abs((z - 10) + Math.tan(-0.42) * (x - 14) * -1);
        if (d < 3.6) return true;
      }
      for (var i = 0; i < HOUSES.length; i++) {
        var hh = HOUSES[i];
        if (Math.hypot(x - hh.x, z - hh.z) < 3.4) return true;
        var dx = hh.x, dz = hh.z, len = Math.hypot(dx, dz);
        var px = (x * dx + z * dz) / (len * len);
        if (px > 0.02 && px < 1) {
          var qx = x - dx * px, qz = z - dz * px;
          if (Math.hypot(qx, qz) < 0.9) return true;
        }
      }
      return false;
    }

    var placed = 0, guard = 0;
    while (placed < 108 && guard++ < 2600) {
      var a = rnd(0, Math.PI * 2), r = rnd(4.5, 21);
      var x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r;
      if (blocked(x, z)) continue;
      var tree = Math.random() < 0.62 ? pine(rnd(0.75, 1.5)) : bushTree(rnd(0.7, 1.35));
      tree.position.set(x, 0, z);
      tree.rotation.y = rnd(0, 6.28);
      root.add(tree);
      world.trees.push(tree);
      placed++;
    }

    for (var k = 0; k < 22; k++) {
      var ang = rnd(0, 6.28), rad = rnd(5, 20);
      var rx = Math.cos(ang) * rad, rz = Math.sin(ang) * rad;
      if (blocked(rx, rz)) continue;
      var m = Math.random() < 0.5 ? rock() : flowerPatch(rx, rz);
      m.position.x += rx; m.position.z += rz;
      root.add(m);
    }

    [[-2.6, -1.4], [2.7, -1.6], [-3.2, 1.9], [3.4, 2.1], [0, 3.2], [0, -3.4]].forEach(function (p) {
      root.add(lanternPost(p[0], p[1]));
    });

    /* --- fences near the barn --- */
    for (var f = 0; f < 6; f++) {
      var fp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.08), mat(0x7d6042));
      fp.position.set(5.0 + f * 0.55, 0.28, -1.1);
      fp.castShadow = true; root.add(fp);
      if (f < 5) {
        var rail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.05), mat(0x8a6f4c));
        rail.position.set(5.28 + f * 0.55, 0.42, -1.1); root.add(rail);
      }
    }
  }

  /* ============================================================
     labels (HTML pills projected from 3D)
     ============================================================ */
  function buildLabels() {
    labelLayer = document.createElement("div");
    labelLayer.className = "labels";
    var mount = document.getElementById("labelMount");
    if (mount) mount.appendChild(labelLayer);

    HOUSES.forEach(function (h) {
      var b = document.createElement("button");
      b.className = "label";
      b.type = "button";
      b.setAttribute("data-key", h.key);
      b.innerHTML = '<span class="label__badge">' + h.num + '</span><span>' + h.label + '</span>';
      b.addEventListener("click", function () { activate(h); });
      b.addEventListener("mouseenter", function () { setHover(h.key, true); });
      b.addEventListener("mouseleave", function () { setHover(h.key, false); });
      labelLayer.appendChild(b);
      h.el = b;
    });
  }

  function placeLabels() {
    var w = renderer.domElement.clientWidth, hgt = renderer.domElement.clientHeight;
    var v = new THREE.Vector3();
    HOUSES.forEach(function (h, i) {
      var g = world.houses[i];
      v.set(g.position.x, (h.kind === "well" ? 2.6 : 3.6), g.position.z);
      v.project(camera);
      var x = (v.x * 0.5 + 0.5) * w;
      var y = (-v.y * 0.5 + 0.5) * hgt;
      var vis = v.z < 1 && x > -80 && x < w + 80 && y > -60 && y < hgt + 60;
      h.el.style.transform = "translate(-50%,-50%) translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      h.el.style.opacity = vis ? 1 : 0;
      h.el.style.pointerEvents = vis ? "auto" : "none";
    });
  }

  /* ============================================================
     lighting state
     ============================================================ */
  function houseByKey(k) {
    for (var i = 0; i < HOUSES.length; i++) if (HOUSES[i].key === k) return { h: HOUSES[i], g: world.houses[i] };
    return null;
  }

  function paintHouse(k, on) {
    var r = houseByKey(k);
    if (!r) return;
    r.h.el.classList.toggle("is-lit", on);
    r.h.el.setAttribute("aria-pressed", on ? "true" : "false");
    r.g.userData.windows.forEach(function (m) {
      m.material.color.setHex(on ? T.winLit : T.win);
      m.material.emissive && m.material.emissive.setHex(on ? 0xcf8a20 : 0x000000);
    });
    r.g.userData.glow.material.opacity = on ? (T.night ? 0.95 : 0.6) : 0;
    r.g.userData.glow.scale.setScalar(on ? 4.6 : 0.01);
    if (r.g.userData.mailbox && on) r.g.userData.mailbox.material.color.setHex(0xe0a03c);
  }

  function setHover(k, on) {
    var r = k ? houseByKey(k) : null;
    if (!r) return;
    r.g.userData.hover = on;
    hovered = on ? k : null;
    renderer.domElement.style.cursor = on ? "pointer" : "grab";
  }

  var navigateTimer;
  function activate(h) {
    var on = lit.indexOf(h.key) === -1;
    if (on) { lit.push(h.key); paintHouse(h.key, true); }
    else { lit = lit.filter(function (k) { return k !== h.key; }); paintHouse(h.key, false); }
    setLit(lit);
    updateHUD();
    if (lit.length === HOUSES.length) { celebrate(); return; }
    if (on) {
      clearTimeout(navigateTimer);
      navigateTimer = setTimeout(function () {
        window.location.href = (/\/work\/$/.test(location.pathname) ? "../" : "") + h.href;
      }, 560);
    }
  }

  function updateHUD() {
    var c = document.getElementById("litCount");
    var c2 = document.getElementById("litCount2");
    var t = document.getElementById("houseTotal");
    var ring = document.getElementById("hudRing");
    if (t) t.textContent = HOUSES.length;
    if (c2) c2.textContent = lit.length;
    if (ring) ring.style.setProperty("--p", lit.length);
    if (c) {
      c.textContent = lit.length;
      if (c.animate) c.animate([{ transform: "scale(1.4)" }, { transform: "scale(1)" }], { duration: 320, easing: "ease-out" });
    }
  }

  var toastTimer;
  function celebrate() {
    var msg = "Every lantern is lit — the whole village is awake.";
    if (window.lanternwick && window.lanternwick.toast) { window.lanternwick.toast(msg); return; }
    var el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 5000);
  }

  /* ============================================================
     theme
     ============================================================ */
  function applyTheme(next, persist) {
    theme = next;
    T = THEMES[theme];
    document.documentElement.setAttribute("data-theme", theme);
    if (persist !== false) { try { localStorage.setItem(STORE_THEME, theme); } catch (e) {} }
    var btn = document.getElementById("themeToggle");
    if (btn) btn.textContent = T.night ? "☀" : "☾";

    if (!scene) return;
    scene.background = new THREE.Color(T.sky);
    if (scene.fog) scene.fog.color.setHex(T.fog);
    ground.material.color.setHex(T.grass);
    (world.patches || []).forEach(function (p) { p.material.color.setHex(T.grass2); });
    if (world.stones) world.stones.material.color.setHex(T.dirt);
    if (world.bed) world.bed.material.color.setHex(T.bank);
    sun.color.setHex(T.sun); sun.intensity = T.sunI;
    amb.color.setHex(T.amb); amb.intensity = T.ambI;
    if (hemi) { hemi.intensity = T.night ? 0.18 : 0.4; }

    world.houses.forEach(function (g, i) {
      var h = HOUSES[i], on = lit.indexOf(h.key) !== -1;
      g.userData.windows.forEach(function (m) {
        m.material.color.setHex(on ? T.winLit : T.win);
        if (m.material.emissive) m.material.emissive.setHex(on ? 0xcf8a20 : 0x000000);
      });
      g.userData.glow.material.opacity = on ? (T.night ? 0.95 : 0.6) : 0;
      paintHouse(h.key, on);
    });
    if (world.lamps) world.lamps.forEach(function (m) {
      m.material.color.setHex(T.night ? 0xffd27a : T.winLit);
      if (m.material.emissive) m.material.emissive.setHex(T.night ? 0xd99a2b : 0x000000);
    });
    if (world.flow) world.flow.material.color.setHex(T.water);
    if (world.water) world.water.material.color.setHex(T.water);
  }
  function isLitOn(k) { return lit.indexOf(k) !== -1; }
  function toggleTheme() { applyTheme(T.night ? "light" : "dark", true); }

  /* ============================================================
     camera + controls
     ============================================================ */
  function positionCamera() {
    var cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    camera.position.set(
      cam.tx + Math.sin(cam.yaw) * cam.dist * cp,
      sp * cam.dist,
      cam.tz + Math.cos(cam.yaw) * cam.dist * cp
    );
    camera.lookAt(cam.tx, 0.6, cam.tz);
    camera.updateMatrixWorld();
  }

  function clampCam() {
    camGoal.dist = Math.min(58, Math.max(11, camGoal.dist));
    camGoal.pitch = Math.min(1.32, Math.max(0.36, camGoal.pitch));
    camGoal.tx = Math.min(26, Math.max(-26, camGoal.tx));
    camGoal.tz = Math.min(26, Math.max(-26, camGoal.tz));
  }

  function bindControls() {
    var el = renderer.domElement;
    el.style.cursor = "grab";
    var drag = null, moved = 0;

    el.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, y: e.clientY, orbit: e.shiftKey || e.button === 2 };
      moved = 0;
      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener("pointermove", function (e) {
      var rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      moved += Math.abs(dx) + Math.abs(dy);
      if (drag.orbit) {
        camGoal.yaw -= dx * 0.006;
        camGoal.pitch += dy * 0.004;
      } else {
        var k = camGoal.dist * 0.0016;
        var fw = new THREE.Vector3(); camera.getWorldDirection(fw); fw.y = 0; fw.normalize();
        var rt = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize();
        camGoal.tx -= rt.x * dx * k + fw.x * dy * k;
        camGoal.tz -= rt.z * dx * k + fw.z * dy * k;
      }
      drag.x = e.clientX; drag.y = e.clientY;
      clampCam();
    });

    function up(e) {
      if (drag && moved < 8) pickHouse();
      drag = null;
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", function () { drag = null; });
    el.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    el.addEventListener("wheel", function (e) {
      e.preventDefault();
      camGoal.dist += e.deltaY * 0.02;
      clampCam();
    }, { passive: false });

    // pinch zoom
    var pinch = 0;
    el.addEventListener("touchmove", function (e) {
      if (e.touches.length !== 2) return;
      var d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (pinch) camGoal.dist += (pinch - d) * 0.08;
      pinch = d; clampCam();
    }, { passive: true });
    el.addEventListener("touchend", function () { pinch = 0; });

    document.addEventListener("keydown", function (e) {
      var s = 1.6;
      if (e.key === "ArrowLeft") camGoal.tx -= s;
      else if (e.key === "ArrowRight") camGoal.tx += s;
      else if (e.key === "ArrowUp") camGoal.tz -= s;
      else if (e.key === "ArrowDown") camGoal.tz += s;
      else if (e.key === "+" || e.key === "=") camGoal.dist -= 4;
      else if (e.key === "-") camGoal.dist += 4;
      else if (e.key === "0") resetCam();
      else return;
      clampCam();
    });

    on("zoomIn", function () { camGoal.dist -= 5; clampCam(); });
    on("zoomOut", function () { camGoal.dist += 5; clampCam(); });
    on("zoomHome", resetCam);
    window.addEventListener("lanternwick:theme", function (e) { applyTheme(e.detail, false); });
  }

  function on(id, fn) {
    var b = document.getElementById(id);
    if (b) b.addEventListener("click", fn);
  }
  function resetCam() {
    camGoal.yaw = 0; camGoal.pitch = 0.92; camGoal.dist = 30; camGoal.tx = 0; camGoal.tz = 0;
  }

  function pickHouse() {
    if (!ray) return;
    ray.setFromCamera(pointer, camera);
    var hits = ray.intersectObjects(world.meshes, false);
    if (hits.length && hits[0].object.userData.house) activate(hits[0].object.userData.house);
  }

  /* ============================================================
     init
     ============================================================ */
  function init() {
    var canvas = document.getElementById("village");
    if (!canvas || typeof THREE === "undefined") return false;

    /* script.js has already restored the saved theme */
    theme = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    T = THEMES[theme];

    ray = new THREE.Raycaster();
    pointer = new THREE.Vector2(-9, -9);

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(T.sky);
    scene.fog = new THREE.Fog(T.fog, 34, 74);

    camera = new THREE.PerspectiveCamera(46, 1, 0.5, 240);

    amb = new THREE.AmbientLight(T.amb, T.ambI);
    scene.add(amb);
    hemi = new THREE.HemisphereLight(0xffffff, 0x6f9a45, T.night ? 0.18 : 0.4);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(T.sun, T.sunI);
    sun.position.set(-14, 22, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera;
    sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.near = 1; sc.far = 70;
    scene.add(sun);

    glowTex = glowTexture();
    lit = getLit();
    build();
    buildLabels();
    applyTheme(theme, false);

    lit.forEach(function (k) { paintHouse(k, true); });
    updateHUD();
    resize();
    bindControls();
    window.addEventListener("resize", resize);
    ready = true;
    document.body.classList.add("is-3d");
    loop();
    return true;
  }

  function resize() {
    var el = document.getElementById("stage");
    var w = el.clientWidth || window.innerWidth;
    var h = el.clientHeight || window.innerHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  var last = 0, spin = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;

    // ease camera
    cam.yaw += (camGoal.yaw - cam.yaw) * 0.12;
    cam.pitch += (camGoal.pitch - cam.pitch) * 0.12;
    cam.dist += (camGoal.dist - cam.dist) * 0.12;
    cam.tx += (camGoal.tx - cam.tx) * 0.16;
    cam.tz += (camGoal.tz - cam.tz) * 0.16;
    positionCamera();

    windmills.forEach(function (w) { w.rotation.z += dt * 0.5; });

    spin += dt;
    if (world.flow) world.flow.material.shininess = 30 + Math.sin(spin * 1.4) * 20;
    pads.forEach(function (p, i) {
      p.userData.t += dt * 1.1;
      if (p.userData.t > 34) p.userData.t = -34;
      var t = p.userData.t;
      p.position.x = p.userData.x0 + t * Math.cos(-0.42);
      p.position.z = p.userData.z0 - t * Math.sin(-0.42) + Math.sin(i) * 0.6;
    });

    // hover pop
    world.houses.forEach(function (g) {
      var want = g.userData.hover ? 1.08 : 1;
      var cur = g.scale.x + (want - g.scale.x) * 0.18;
      g.scale.setScalar(cur);
    });

    // raycast hover
    if (ray && world.meshes.length) {
      ray.setFromCamera(pointer, camera);
      var hits = ray.intersectObjects(world.meshes, false);
      var k = hits.length && hits[0].object.userData.house ? hits[0].object.userData.house.key : null;
      if (k !== hovered) {
        if (hovered) setHover(hovered, false);
        if (k) setHover(k, true);
        hovered = k;
      }
    }

    if (labelLayer) placeLabels();
    renderer.render(scene, camera);
  }

  /* ---------- debug handle ---------- */
  window.__lw3 = {
    stats: function () {
      var meshes = 0, nan = 0;
      if (scene) scene.traverse(function (o) {
        if (o.isMesh || o.isSprite) meshes++;
        if (o.position && [o.position.x, o.position.y, o.position.z].some(function (v) { return !isFinite(v); })) nan++;
      });
      return { meshes: meshes, nanPositions: nan, camera: camera ? camera.position.toArray().map(function (v) { return Math.round(v * 100) / 100; }) : null, cam: cam, lit: lit.slice(), theme: theme, houses: world.houses.length };
    }
  };

  /* ---------- boot / fallback ---------- */
  function boot() {
    var ok = false;
    try { ok = !!init(); } catch (e) { ok = false; if (window.console) console.warn("village 3D failed:", e); }
    if (!ok) {
      document.body.classList.add("no-3d");
      var fb = document.getElementById("fallback");
      if (fb) fb.style.display = "block";
      ray = { setFromCamera: function () {} };
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
