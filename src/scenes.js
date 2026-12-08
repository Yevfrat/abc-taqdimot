(function () {
  'use strict';
  var Scenes = window.Scenes = {};
  var stages = [];
  var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };

  function mat(color, extra) {
    return new THREE.MeshLambertMaterial(Object.assign({ color: color }, extra || {}));
  }

  function mesh(geo, material, x, y, z, parent) {
    var m = new THREE.Mesh(geo, material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  /* ---------- common stage: renderer, camera, drag to rotate, HTML labels ---------- */
  function makeStage(container, opt) {
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      var msg = document.createElement('div');
      msg.className = 'no3d';
      msg.textContent = '3D недоступно в этом браузере. Цифры и расчеты работают.';
      container.appendChild(msg);
      return null;
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.insertBefore(renderer.domElement, container.firstChild);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x29345c, 0.82));
    var sun = new THREE.DirectionalLight(0xffffff, 0.55);
    sun.position.set(6, 16, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    var sc = sun.shadow.camera;
    sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.far = 50;
    scene.add(sun);

    var st = {
      scene: scene,
      updaters: [],
      labels: [],
      theta: opt.theta || 0,
      phi: opt.phi,
      radius: opt.radius,
      lastDrag: -1e9
    };
    var target = opt.target;
    var width = 1, height = 1;

    st.resize = function () {
      width = container.clientWidth || 1;
      height = container.clientHeight || 1;
      renderer.setPixelRatio(Math.min(2, (window.devicePixelRatio || 1) * Math.max(Deck.scale, 0.5)));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      var half = Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
      st.radius = Math.max(opt.radius, opt.fitWidth / 2 / half);
    };

    st.label = function (pos, color) {
      var el = document.createElement('div');
      el.className = 'lab';
      if (color) el.style.setProperty('--c', color);
      container.appendChild(el);
      var l = {
        el: el,
        pos: pos,
        set: function (html) {
          if (html) {
            if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
            el.classList.add('show');
          } else el.classList.remove('show');
        }
      };
      st.labels.push(l);
      return l;
    };

    var drag = null;
    container.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, y: e.clientY };
      container.setPointerCapture(e.pointerId);
    });
    container.addEventListener('pointermove', function (e) {
      if (!drag) return;
      st.theta -= (e.clientX - drag.x) * 0.008;
      st.phi = Math.min(1.46, Math.max(0.35, st.phi - (e.clientY - drag.y) * 0.006));
      drag = { x: e.clientX, y: e.clientY };
      st.lastDrag = performance.now();
    });
    var end = function () { drag = null; };
    container.addEventListener('pointerup', end);
    container.addEventListener('pointercancel', end);

    var slide = container.closest('.slide');
    st.render = function (now, dt) {
      if (!slide.classList.contains('active')) return;
      if (!drag && now - st.lastDrag > 5000) {
        var goal = (opt.theta || 0) + Math.sin(now / 3400) * 0.1;
        st.theta += (goal - st.theta) * Math.min(1, dt * 1.5);
        st.phi += (opt.phi - st.phi) * Math.min(1, dt * 1.5);
      }
      var r = st.radius;
      camera.position.set(
        target.x + r * Math.sin(st.phi) * Math.sin(st.theta),
        target.y + r * Math.cos(st.phi),
        target.z + r * Math.sin(st.phi) * Math.cos(st.theta));
      camera.lookAt(target);
      st.updaters.forEach(function (u) { u(now, dt); });
      camera.updateMatrixWorld();
      st.labels.forEach(function (l) {
        var p = l.pos.clone().project(camera);
        var w = l.el.offsetWidth / 2, h = l.el.offsetHeight / 2;
        var x = Math.min(width - w - 6, Math.max(w + 6, (p.x * 0.5 + 0.5) * width));
        var y = Math.min(height - h - 6, Math.max(h + 6, (-p.y * 0.5 + 0.5) * height));
        l.el.style.transform = 'translate(' + (x - w) + 'px,' + (y - h) + 'px)';
      });
      renderer.render(scene, camera);
    };

    st.resize();
    Deck.onResize.push(st.resize);
    stages.push(st);
    return st;
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.2, (now - last) / 1000);
    last = now;
    stages.forEach(function (s) { s.render(now, dt); });
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function floor(scene, w, d, x) {
    var f = mesh(new THREE.BoxGeometry(w, 0.4, d), mat(0x1c274c), x || 0, -0.2, 0, scene);
    f.castShadow = false;
    var edge = new THREE.LineSegments(new THREE.EdgesGeometry(f.geometry), new THREE.LineBasicMaterial({ color: 0x3d4c85 }));
    edge.position.copy(f.position);
    scene.add(edge);
  }

  function mug(color, special) {
    var g = new THREE.Group();
    var body = mat(color, { side: THREE.DoubleSide });
    mesh(new THREE.CylinderGeometry(0.9, 0.8, 1.8, 36, 1, true), body, 0, 0.9, 0, g);
    mesh(new THREE.CircleGeometry(0.8, 36), body, 0, 0.03, 0, g).rotation.x = -Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.9, 0.07, 10, 36), mat(0xffffff), 0, 1.8, 0, g).rotation.x = Math.PI / 2;
    mesh(new THREE.CircleGeometry(0.86, 36), mat(0x5b3a29), 0, 1.6, 0, g).rotation.x = -Math.PI / 2;
    mesh(new THREE.TorusGeometry(0.48, 0.14, 12, 24, Math.PI), body, 0.86, 0.95, 0, g).rotation.z = -Math.PI / 2;
    if (special) {
      var shape = new THREE.Shape();
      for (var i = 0; i < 10; i++) {
        var a = Math.PI / 2 + i * Math.PI / 5;
        var r = i % 2 ? 0.2 : 0.45;
        if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false }), mat(0xffe58a), 0, 0.92, 0.78, g);
    }
    return g;
  }

  /* ---------- factory: 50 money blocks, 1 block = 200 000 ---------- */
  /* compact: only pools, machines and mugs (the money has already left the source) */
  Scenes.factory = function (container, compact) {
    var st = makeStage(container, compact
      ? { theta: 0, phi: 0.7, radius: 18, fitWidth: 16, target: V(2.6, 0.4, 0.5) }
      : { theta: 0, phi: 0.7, radius: 20, fitWidth: 20.4, target: V(0.3, 0.5, 0.5) });
    if (!st) return { state: function () {}, highlight: function () {} };
    var scene = st.scene;
    if (compact) floor(scene, 15, 11.4, 2.5);
    else floor(scene, 20.4, 11.4);

    var SRC = V(-7.5, 0, 0), SP = V(-2.3, 0, -3), CP = V(-2.3, 0, 3),
      SM = V(1.3, 0, -3), CM = V(1.3, 0, 3), AT = V(5.2, 0, -3), BT = V(5.2, 0, 3),
      AM = V(7.8, 0, -3), BM = V(7.8, 0, 3);

    function strip(a, b, color) {
      var d = b.clone().sub(a);
      var s = mesh(new THREE.BoxGeometry(d.length(), 0.04, 0.16), mat(color, { transparent: true, opacity: 0.4 }),
        (a.x + b.x) / 2, 0.02, (a.z + b.z) / 2, scene);
      s.rotation.y = -Math.atan2(d.z, d.x);
      s.castShadow = false;
    }
    if (!compact) { strip(SRC, SP, 0xffc14d); strip(SRC, CP, 0xb09bff); }
    strip(SP, SM, 0xffc14d); strip(CP, CM, 0xb09bff);
    strip(SM, AT, 0x2fe0b0); strip(SM, BT, 0xff7d5c);
    strip(CM, AT, 0x2fe0b0); strip(CM, BT, 0xff7d5c);

    /* setup machine: a turning gear */
    mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), mat(0x3a467a), SM.x, 0.45, SM.z, scene);
    var gear = new THREE.Group();
    gear.position.set(SM.x, 1.85, SM.z);
    var amber = mat(0xffc14d);
    mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.3, 32), amber, 0, 0, 0, gear).rotation.x = Math.PI / 2;
    for (var i = 0; i < 10; i++) {
      var a = i * Math.PI / 5;
      mesh(new THREE.BoxGeometry(0.28, 0.28, 0.3), amber, Math.cos(a) * 0.76, Math.sin(a) * 0.76, 0, gear).rotation.z = a;
    }
    mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.36, 20), mat(0x3a2a05), 0, 0, 0, gear).rotation.x = Math.PI / 2;
    scene.add(gear);

    /* quality control: a moving magnifier */
    mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), mat(0x3a467a), CM.x, 0.45, CM.z, scene);
    var lens = new THREE.Group();
    lens.position.set(CM.x, 2, CM.z);
    var violet = mat(0xb09bff);
    mesh(new THREE.TorusGeometry(0.62, 0.13, 14, 36), violet, 0, 0, 0, lens);
    mesh(new THREE.CircleGeometry(0.6, 36), mat(0xcfe8ff, { transparent: true, opacity: 0.35, side: THREE.DoubleSide }), 0, 0, 0, lens);
    mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.85, 14), violet, 0.74, -0.74, 0, lens).rotation.z = Math.PI / 4;
    scene.add(lens);

    var mugA = mug(0x2fe0b0), mugB = mug(0xff7d5c, true);
    mugA.position.copy(AM); mugB.position.copy(BM);
    scene.add(mugA, mugB);

    var gold = mat(0xffd76a);
    var blockGeo = new THREE.BoxGeometry(0.52, 0.34, 0.52);
    var now0 = performance.now();

    function grid(base, k, nx, nz) {
      var layer = nx * nz;
      return V(base.x + (k % nx - (nx - 1) / 2) * 0.6,
        0.18 + Math.floor(k / layer) * 0.38,
        base.z + (Math.floor(k / nx) % nz - (nz - 1) / 2) * 0.6);
    }

    function target(i, n) {
      var setup = i < 30, k = setup ? i : i - 30;
      if (n < 2) return { pos: grid(SRC, i, 5, 5), mat: gold };
      if (n < 5) return { pos: setup ? grid(SP, k, 5, 3) : grid(CP, k, 5, 2), mat: setup ? amber : violet };
      var toA = setup ? k < 6 : k < 5;
      var idx = setup ? (toA ? k : k - 6) : (toA ? 6 + k : 24 + k - 5);
      return { pos: grid(toA ? AT : BT, idx, 2, 2), mat: setup ? amber : violet };
    }

    var blocks = [];
    for (var b = 0; b < 50; b++) {
      var t = target(b, 0);
      var m = mesh(blockGeo, t.mat, t.pos.x, t.pos.y, t.pos.z, scene);
      m.userData = { from: t.pos.clone(), to: t.pos.clone(), t0: now0, arc: 0 };
      blocks.push(m);
    }

    function arrange(n) {
      var now = performance.now();
      blocks.forEach(function (m, i) {
        var t = target(i, n), u = m.userData;
        m.material = t.mat;
        if (u.to.distanceTo(t.pos) < 0.01) return;
        u.from = m.position.clone();
        u.to = t.pos;
        u.t0 = now + i * 16;
        u.arc = u.from.distanceTo(t.pos) > 2 ? 2.4 : 0.4;
      });
    }

    var rings = {};
    [['sm', SM], ['cm', CM], ['sp', SP], ['cp', CP], ['am', AM], ['bm', BM]].forEach(function (r) {
      var ring = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.65, 48),
        new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(r[1].x, 0.05, r[1].z);
      ring.visible = false;
      scene.add(ring);
      rings[r[0]] = ring;
    });

    var L = {
      src: st.label(V(SRC.x, 2.1, 0), '#ffd76a'),
      sp: st.label(V(SP.x - 0.4, 2.0, SP.z), '#ffc14d'),
      cp: st.label(V(CP.x - 0.4, 2.0, CP.z), '#b09bff'),
      sm: st.label(V(SM.x + 0.3, 3.7, SM.z), '#ffc14d'),
      cm: st.label(V(CM.x + 0.3, 3.7, CM.z), '#b09bff'),
      a: st.label(compact ? V(AM.x, 3.2, AM.z) : V(6.3, 3.8, AT.z), '#2fe0b0'),
      b: st.label(compact ? V(BM.x, 3.2, BM.z) : V(5.8, 0, BT.z + 2.3), '#ff7d5c')
    };
    function labels(map) {
      Object.keys(L).forEach(function (k) { L[k].set(map[k] || ''); });
    }
    function ringsOn(list) {
      Object.keys(rings).forEach(function (k) { rings[k].visible = list.indexOf(k) >= 0; });
    }

    var fast = '';
    st.updaters.push(function (now, dt) {
      gear.rotation.z -= dt * (fast === 'driver' || fast === 'activity' ? 3.2 : 0.9);
      lens.position.x = CM.x + Math.sin(now / (fast === 'driver' || fast === 'activity' ? 220 : 600)) * 0.28;
      blocks.forEach(function (m) {
        var u = m.userData;
        var p = Math.min(1, Math.max(0, (now - u.t0) / 900));
        var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        m.position.lerpVectors(u.from, u.to, e);
        m.position.y += Math.sin(Math.PI * p) * u.arc;
      });
      var pulse = 1 + Math.sin(now / 220) * 0.07;
      Object.keys(rings).forEach(function (k) { rings[k].scale.set(pulse, pulse, pulse); });
      mugA.rotation.y = Math.sin(now / 1600) * 0.35;
      mugB.rotation.y = Math.sin(now / 1600 + 1) * 0.35;
    });

    var total = {
      src: 'Накладные расходы<b>10 000 000</b>',
      sp: 'Пул «Наладка»<b>6 000 000</b>',
      cp: 'Пул «Контроль»<b>4 000 000</b>'
    };

    return {
      state: function (n) {
        arrange(n);
        ringsOn([]);
        var map = {};
        if (n === 1) map.src = total.src;
        if (n >= 2 && n < 5) { map.sp = total.sp; map.cp = total.cp; }
        if (n === 3) { map.sm = 'Драйвер<b>10 наладок</b>'; map.cm = 'Драйвер<b>80 проверок</b>'; }
        if (n >= 4) { map.sm = 'Ставка<b>600 000</b>'; map.cm = 'Ставка<b>50 000</b>'; }
        if (n === 5) { map.a = 'Кружки A<b>2 200 000</b>'; map.b = 'Кружки B<b>7 800 000</b>'; }
        labels(map);
      },
      highlight: function (name) {
        arrange(2);
        fast = name;
        if (name === 'activity') {
          ringsOn(['sm', 'cm']);
          labels({ sm: 'Деятельность<b>Наладка</b>', cm: 'Деятельность<b>Контроль</b>' });
        } else if (name === 'pool') {
          ringsOn(['sp', 'cp']);
          labels({ sp: total.sp, cp: total.cp });
        } else if (name === 'driver') {
          ringsOn(['sm', 'cm']);
          labels({ sm: 'Драйвер<b>10 наладок</b>', cm: 'Драйвер<b>80 проверок</b>' });
        } else if (name === 'object') {
          ringsOn(['am', 'bm']);
          labels({ a: 'Объект затрат<b>Кружка A</b>', b: 'Объект затрат<b>Кружка B</b>' });
        } else {
          ringsOn([]);
          labels({});
        }
      }
    };
  };

  /* ---------- towers: height = overhead per one mug ---------- */
  Scenes.towers = function (container) {
    var st = makeStage(container, { theta: 0, phi: 1.24, radius: 22, fitWidth: 14.5, target: V(0, 3.4, 0) });
    if (!st) return { set: function () {} };
    var scene = st.scene;
    floor(scene, 14.4, 6.4);

    var geo = new THREE.CylinderGeometry(1.15, 1.15, 0.17, 40);
    var STEP = 0.19;
    function tower(x, c1, c2, color) {
      var discs = [], m1 = mat(c1), m2 = mat(c2);
      for (var i = 0; i < 48; i++) {
        var d = mesh(geo, i % 2 ? m2 : m1, x, 0, 0, scene);
        d.visible = false;
        discs.push(d);
      }
      return { discs: discs, h: 0, value: 0, label: st.label(V(x, 1, 0), color) };
    }
    var A = tower(-2.7, 0x2fe0b0, 0x1fb88f, '#2fe0b0');
    var B = tower(2.7, 0xff7d5c, 0xe35c3c, '#ff7d5c');
    var mugA = mug(0x2fe0b0), mugB = mug(0xff7d5c, true);
    mugA.position.set(-5.5, 0, 0.6); mugB.position.set(5.5, 0, 0.6);
    mugA.scale.setScalar(0.85); mugB.scale.setScalar(0.85);
    scene.add(mugA, mugB);

    var plane = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.06, 2.9),
      new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.3 }));
    scene.add(plane);
    var refLabel = st.label(V(0, 1, 0), '#ffd76a');

    var k = 7 / 39000, ref = 10000;

    function draw(T, dt) {
      var goal = T.value * k;
      T.h += (goal - T.h) * Math.min(1, dt * 3.5);
      var done = Math.abs(goal - T.h) < 0.012;
      if (done) T.h = goal;
      var full = Math.floor(T.h / STEP), rest = T.h / STEP - full;
      T.discs.forEach(function (d, i) {
        var s = i < full ? 1 : (i === full ? rest : 0);
        d.visible = s > 0.03;
        d.scale.y = s || 1;
        d.position.y = i * STEP + STEP * s / 2;
      });
      T.label.pos.y = T.h + 0.95;
      T.label.set('на 1 кружку<b>' + Deck.fmt(done ? T.value : T.h / k) + '</b>');
    }

    st.updaters.push(function (now, dt) {
      draw(A, dt);
      draw(B, dt);
      plane.position.y += (ref * k - plane.position.y) * Math.min(1, dt * 3.5);
      refLabel.pos.y = plane.position.y + 0.55;
      refLabel.set('поровну<b>' + Deck.fmt(ref) + '</b>');
      mugA.rotation.y = Math.sin(now / 1600) * 0.35;
      mugB.rotation.y = Math.sin(now / 1600 + 1) * 0.35;
    });

    return {
      set: function (a, b, r) {
        A.value = a; B.value = b; ref = r;
        k = 7.6 / Math.max(39000, a, b, r);
      }
    };
  };

  function box(w, h, d, color, x, y, z, parent, extra) {
    return mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra), x, y, z, parent);
  }

  function cyl(rTop, rBottom, h, color, x, y, z, parent) {
    return mesh(new THREE.CylinderGeometry(rTop, rBottom, h, 28), mat(color), x, y, z, parent);
  }

  function person(color, x, z, parent) {
    var g = new THREE.Group();
    cyl(0.28, 0.42, 1.1, color, 0, 0.75, 0, g);
    mesh(new THREE.SphereGeometry(0.3, 20, 16), mat(0xffd3ae), 0, 1.62, 0, g);
    cyl(0.31, 0.31, 0.16, color, 0, 1.9, 0, g);
    g.position.set(x, 0, z);
    parent.add(g);
    return g;
  }

  /* ---------- workshop tour: one mug travels through six places ---------- */
  var STOPS = [
    { name: 'Гончарный круг', color: '#2fe0b0', x: -11.5, z: 2, kind: 'Прямые затраты', acc: '2010', what: 'глина, глазурь, сдельная оплата гончара', why: 'Это видно в самой кружке.' },
    { name: 'Печь обжига', color: '#ffc14d', x: -6.5, z: -2.2, kind: 'Накладные: расходы цеха', acc: '2510', what: 'газ, электричество, износ печи', why: 'В печи сразу сотни кружек: чья доля, не видно.' },
    { name: 'Наладка станка', color: '#ffc14d', x: -1.5, z: 2.2, kind: 'Накладные: расходы цеха', acc: '2510', what: 'зарплата наладчика, пробный запуск', why: 'Наладка нужна всей партии, а не одной кружке.' },
    { name: 'Контроль качества', color: '#ffc14d', x: 3.5, z: -2.2, kind: 'Накладные: расходы цеха', acc: '2510', what: 'зарплата контролера, приборы', why: 'Чем чаще проверки, тем дороже партия.' },
    { name: 'Офис', color: '#b09bff', x: 8.5, z: 2.2, kind: 'Административные расходы', acc: '9420', what: 'директор, бухгалтер, интернет', why: 'Расходы периода: в себестоимость не входят.' },
    { name: 'Доставка и продажа', color: '#4cc9f0', x: 13.5, z: -1.6, kind: 'Расходы по реализации', acc: '9410', what: 'грузовик, реклама, продавец', why: 'Расходы периода: в себестоимость не входят.' }
  ];

  Scenes.workshop = function (container) {
    var view = { theta: 0, phi: 0.74, radius: 24, fitWidth: 33, target: V(1, 0.5, 0.4) };
    var st = makeStage(container, view);
    var card = function (n) {
      var c = document.getElementById('tour-card');
      var s = STOPS[n - 1];
      c.classList.toggle('on', !!s);
      if (!s) return;
      c.style.setProperty('--c', s.color);
      c.innerHTML = '<small>' + s.kind + ' · счет ' + s.acc + '</small><b>' + s.what + '</b><span>' + s.why + '</span>';
    };
    if (!st) return { go: card };
    var scene = st.scene;
    floor(scene, 31, 10.6, 1);

    var pads = STOPS.map(function (s) {
      var disc = mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.06, 48), mat(0x2a3766), s.x, 0.03, s.z, scene);
      disc.castShadow = false;
      var ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.15, 48),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(s.color), transparent: true, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(s.x, 0.08, s.z);
      scene.add(ring);
      return ring;
    });

    /* the road between the places */
    var dashMat = new THREE.MeshBasicMaterial({ color: 0xffd76a, transparent: true, opacity: 0.55 });
    var dashGeo = new THREE.BoxGeometry(0.34, 0.05, 0.14);
    for (var i = 1; i < STOPS.length; i++) {
      var a = V(STOPS[i - 1].x, 0.04, STOPS[i - 1].z), b = V(STOPS[i].x, 0.04, STOPS[i].z);
      var d = b.clone().sub(a), count = Math.floor(d.length() / 0.62);
      for (var k = 3; k < count - 2; k++) {
        var dash = new THREE.Mesh(dashGeo, dashMat);
        dash.position.copy(a).addScaledVector(d, k / count);
        dash.rotation.y = -Math.atan2(d.z, d.x);
        scene.add(dash);
      }
    }

    function group(n) {
      var g = new THREE.Group();
      g.position.set(STOPS[n].x, 0, STOPS[n].z);
      scene.add(g);
      return g;
    }
    var moving = [];

    /* 1: clay, a spinning wheel and the potter */
    var g1 = group(0);
    cyl(0.5, 0.7, 0.7, 0x4a5578, 0.2, 0.35, 0.1, g1);
    var disc = cyl(0.8, 0.8, 0.14, 0x9aa6cf, 0.2, 0.77, 0.1, g1);
    box(0.9, 0.06, 0.12, 0x5b6690, 0, 0.08, 0, disc);
    var pot = cyl(0.34, 0.46, 0.7, 0xc56a3f, 0.2, 1.2, 0.1, g1);
    box(0.8, 0.5, 0.6, 0x9c6b45, -1.2, 0.25, -0.8, g1);
    box(0.8, 0.5, 0.6, 0x8a5a38, -1.15, 0.75, -0.75, g1).rotation.y = 0.4;
    var potter = person(0x2fe0b0, -0.95, 0.5, g1);
    moving.push(function (now, dt) {
      disc.rotation.y += dt * 5;
      pot.scale.set(1 + Math.sin(now / 300) * 0.08, 1 + Math.cos(now / 380) * 0.1, 1 + Math.sin(now / 300) * 0.08);
      potter.rotation.z = Math.sin(now / 420) * 0.07;
    });

    /* 2: the kiln with fire and smoke */
    var g2 = group(1);
    box(2.2, 1.7, 1.6, 0x8d4a3a, 0, 0.85, -0.2, g2);
    box(2.4, 0.22, 1.8, 0x6e382c, 0, 1.8, -0.2, g2);
    box(0.4, 1.3, 0.4, 0x6e382c, 0.6, 2.5, -0.5, g2);
    box(1.15, 0.95, 0.06, 0x1a0f0c, 0, 0.7, 0.62, g2);
    var fire = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.04), new THREE.MeshBasicMaterial({ color: 0xff9a2e }));
    fire.position.set(0, 0.64, 0.67);
    g2.add(fire);
    var glow = new THREE.PointLight(0xff8a2a, 1.2, 6);
    glow.position.set(0, 0.8, 1.3);
    g2.add(glow);
    var smoke = [0, 1, 2, 3].map(function (n) {
      var s = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xcfd6f5, transparent: true, depthWrite: false }));
      g2.add(s);
      return { m: s, off: n / 4 };
    });
    moving.push(function (now) {
      var f = 0.8 + Math.sin(now / 90) * 0.12 + Math.sin(now / 53) * 0.08;
      fire.scale.y = f;
      glow.intensity = f * 1.4;
      smoke.forEach(function (s) {
        var p = (now / 2600 + s.off) % 1;
        s.m.position.set(0.6 + p * 0.7, 3.2 + p * 1.7, -0.5);
        s.m.scale.setScalar(0.5 + p * 1.5);
        s.m.material.opacity = 0.5 * (1 - p);
      });
    });

    /* 3: a machine with a gear and the adjuster */
    var g3 = group(2);
    box(1.9, 0.9, 1.3, 0x3a467a, 0, 0.45, -0.3, g3);
    box(0.5, 0.7, 0.5, 0x4a5578, -0.6, 1.25, -0.3, g3);
    var gear = new THREE.Group();
    gear.position.set(0.35, 1.75, -0.3);
    var amber = mat(0xffc14d);
    mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.26, 32), amber, 0, 0, 0, gear).rotation.x = Math.PI / 2;
    for (var t = 0; t < 10; t++) {
      var ang = t * Math.PI / 5;
      mesh(new THREE.BoxGeometry(0.25, 0.25, 0.26), amber, Math.cos(ang) * 0.7, Math.sin(ang) * 0.7, 0, gear).rotation.z = ang;
    }
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 20), mat(0x3a2a05), 0, 0, 0, gear).rotation.x = Math.PI / 2;
    g3.add(gear);
    var fitter = person(0xffc14d, 1.4, 0.7, g3);
    moving.push(function (now, dt) {
      gear.rotation.z -= dt * 1.8;
      fitter.rotation.x = -Math.max(0, Math.sin(now / 500)) * 0.16;
    });

    /* 4: a table of mugs and a magnifier */
    var g4 = group(3);
    box(2.4, 0.16, 1.2, 0x6c7bb5, 0, 0.9, 0, g4);
    [[-1.05, -0.45], [1.05, -0.45], [-1.05, 0.45], [1.05, 0.45]].forEach(function (p) { box(0.14, 0.85, 0.14, 0x4a5578, p[0], 0.43, p[1], g4); });
    [-0.8, 0, 0.8].forEach(function (x) {
      var m = mug(0xff7d5c, true);
      m.scale.setScalar(0.3);
      m.position.set(x, 0.98, 0.1);
      g4.add(m);
    });
    var lens = new THREE.Group();
    var violet = mat(0xb09bff);
    mesh(new THREE.TorusGeometry(0.46, 0.09, 12, 32), violet, 0, 0, 0, lens);
    mesh(new THREE.CircleGeometry(0.44, 32), mat(0xcfe8ff, { transparent: true, opacity: 0.35, side: THREE.DoubleSide }), 0, 0, 0, lens);
    mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 12), violet, 0.52, -0.52, 0, lens).rotation.z = Math.PI / 4;
    g4.add(lens);
    person(0xffc14d, -0.2, -1.15, g4);
    moving.push(function (now) { lens.position.set(Math.sin(now / 700) * 0.8, 1.75, 0.35); });

    /* 5: the office */
    var g5 = group(4);
    box(2.8, 1.7, 0.12, 0x56639c, 0, 0.85, -1.2, g5);
    box(0.12, 1.7, 1.9, 0x49558a, -1.4, 0.85, -0.28, g5);
    box(1.8, 0.12, 0.85, 0xb98a62, 0.1, 0.85, -0.1, g5);
    box(0.12, 0.8, 0.7, 0x8a6445, -0.7, 0.4, -0.1, g5);
    box(0.12, 0.8, 0.7, 0x8a6445, 0.9, 0.4, -0.1, g5);
    box(0.9, 0.58, 0.08, 0x1b2038, 0.25, 1.35, -0.25, g5);
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.48), new THREE.MeshBasicMaterial({ color: 0x7fd8ff }));
    screen.position.set(0.25, 1.35, -0.2);
    g5.add(screen);
    box(0.4, 0.2, 0.5, 0xeef2ff, -0.55, 1.01, -0.1, g5);
    var clerk = person(0xb09bff, 0.2, 0.85, g5);
    moving.push(function (now) { clerk.position.y = Math.abs(Math.sin(now / 650)) * 0.05; });

    /* 6: the delivery truck */
    var g6 = group(5);
    var truck = new THREE.Group();
    box(2.2, 1.35, 1.3, 0xeef2ff, -0.45, 1.25, 0, truck);
    box(2.24, 0.24, 1.34, 0x4cc9f0, -0.45, 1.05, 0, truck);
    box(0.9, 0.95, 1.3, 0x4cc9f0, 1.2, 1.05, 0, truck);
    box(0.06, 0.4, 1.05, 0x14213f, 1.67, 1.25, 0, truck);
    var wheels = [[-1.15, 0.65], [-1.15, -0.65], [1.15, 0.65], [1.15, -0.65]].map(function (p) {
      var w = new THREE.Group();
      w.position.set(p[0], 0.42, p[1]);
      mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 22), mat(0x14182c), 0, 0, 0, w).rotation.x = Math.PI / 2;
      box(0.42, 0.1, 0.28, 0xaab4d6, 0, 0, 0, w);
      truck.add(w);
      return w;
    });
    g6.add(truck);
    moving.push(function (now, dt) {
      truck.position.x = Math.sin(now / 1300) * 0.35;
      truck.position.y = Math.abs(Math.sin(now / 140)) * 0.025;
      wheels.forEach(function (w) { w.rotation.z -= Math.cos(now / 1300) * dt * 2.5; });
    });

    /* the travelling mug */
    var traveller = mug(0xff7d5c, true);
    traveller.scale.setScalar(0.5);
    scene.add(traveller);
    var spot = function (n) {
      var s = STOPS[Math.max(0, n - 1)];
      return V(s.x + (n ? 0.9 : -1.4), 0.1, s.z + 1.5);
    };
    var from = spot(0), to = spot(0), t0 = performance.now();
    traveller.position.copy(to);

    var labels = STOPS.map(function (s, n) {
      return st.label(V(s.x, n === 1 ? 4.6 : 3.4, s.z), s.color);
    });

    var current = 0;
    var radius = view.radius;
    st.updaters.push(function (now, dt) {
      moving.forEach(function (f) { f(now, dt); });
      var p = Math.min(1, (now - t0) / 1300);
      var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      traveller.position.lerpVectors(from, to, e);
      traveller.position.y += Math.sin(Math.PI * p) * 2.2;
      traveller.rotation.y += dt * (p < 1 ? 7 : 0.8);
      /* the camera glides to the chosen place */
      var s = STOPS[current - 1];
      var aim = s ? V(s.x, 1, s.z) : V(1, 0.5, 0.4);
      var glide = Math.min(1, dt * 2.6);
      view.target.lerp(aim, glide);
      var half = Math.tan(17 * Math.PI / 180) * (container.clientWidth / Math.max(1, container.clientHeight));
      var wanted = s ? Math.max(11, 5.8 / half) : Math.max(view.radius, view.fitWidth / 2 / half);
      radius += (wanted - radius) * glide;
      st.radius = radius;
      pads.forEach(function (ring, n) {
        var hot = n === current - 1;
        var k = hot ? 1 + Math.sin(now / 200) * 0.08 : 1;
        ring.scale.set(k, k, k);
        ring.material.opacity = current === 0 || hot ? 1 : 0.28;
      });
    });

    return {
      go: function (n) {
        if (n !== current) {
          from = traveller.position.clone();
          from.y = 0.1;
          to = spot(n);
          t0 = performance.now();
        }
        current = n;
        view.phi = n ? 0.92 : 0.74;
        view.theta = n ? (n % 2 ? 0.22 : -0.22) : 0;
        st.lastDrag = -1e9;
        labels.forEach(function (l, k) {
          if (n === 0) l.set(k + 1 + '. ' + STOPS[k].name);
          else l.set(k === n - 1 ? '<b>' + STOPS[k].name + '</b>счет ' + STOPS[k].acc : '');
        });
        card(n);
      }
    };
  };

  /* ---------- balance: the price on one pan, the cost of one mug on the other ---------- */
  Scenes.balance = function (container) {
    var st = makeStage(container, { theta: 0, phi: 1.28, radius: 15, fitWidth: 12.5, target: V(0, 3.3, 0) });
    if (!st) return { set: function () {} };
    var scene = st.scene;
    floor(scene, 13, 6);

    var steel = 0x8b97c9, ARM = 3.8, PIVOT = 6.6, DROP = 4.2, UNIT = 2000;
    cyl(1.3, 1.6, 0.35, 0x4a5578, 0, 0.18, 0, scene);
    cyl(0.2, 0.28, PIVOT - 0.2, steel, 0, PIVOT / 2, 0, scene);
    var beam = new THREE.Group();
    beam.position.set(0, PIVOT, 0);
    box(ARM * 2 + 0.3, 0.22, 0.32, steel, 0, 0, 0, beam);
    scene.add(beam);
    mesh(new THREE.SphereGeometry(0.34, 24, 18), mat(0xffd76a), 0, PIVOT, 0, scene);

    var discGeo = new THREE.CylinderGeometry(0.82, 0.82, 0.07, 36);
    function pan(color) {
      var g = new THREE.Group();
      cyl(1.55, 1.4, 0.14, steel, 0, 0, 0, g);
      /* three chains up to the end of the beam */
      for (var i = 0; i < 3; i++) {
        var a = i * Math.PI * 2 / 3 + 0.5;
        var low = V(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4), high = V(0, DROP, 0);
        var dir = high.clone().sub(low);
        var rod = mesh(new THREE.CylinderGeometry(0.025, 0.025, dir.length(), 6), mat(0xaab4d6), 0, 0, 0, g);
        rod.position.copy(low).addScaledVector(dir, 0.5);
        rod.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize());
        rod.castShadow = false;
      }
      var discs = [];
      for (var d = 0; d < 42; d++) {
        var m = mesh(discGeo, mat(color), 0, 0.12 + d * 0.085, 0, g);
        m.visible = false;
        discs.push(m);
      }
      var halo = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.85, 48),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, side: THREE.DoubleSide }));
      halo.rotation.x = -Math.PI / 2;
      g.add(halo);
      scene.add(g);
      return { g: g, discs: discs, halo: halo, shown: 0 };
    }
    var left = pan(0xffd76a), right = pan(0xff9d4d);
    var teal = mat(0x2fe0b0), orange = mat(0xffa63d);

    var L = st.label(V(-ARM, 3, 0), '#ffd76a');
    var R = st.label(V(ARM, 3, 0), '#ffc14d');
    var price = 45000, direct = 12000, over = 10000;
    var angle = 0, speed = 0;

    function stack(p, value, dt) {
      p.shown += (value / UNIT - p.shown) * Math.min(1, dt * 5);
      p.discs.forEach(function (d, i) { d.visible = i < p.shown - 0.3; });
    }

    st.updaters.push(function (now, dt) {
      var cost = direct + over;
      /* a damped spring: the beam swings before it settles */
      var goal = Math.sign(price - cost) * (0.1 + Math.min(1, Math.abs(price - cost) / 30000) * 0.17);
      speed += ((goal - angle) * 22 - speed * 3.2) * dt;
      angle += speed * dt;
      beam.rotation.z = angle;
      var cos = Math.cos(angle), sin = Math.sin(angle);
      left.g.position.set(-ARM * cos, PIVOT - ARM * sin - DROP, 0);
      right.g.position.set(ARM * cos, PIVOT + ARM * sin - DROP, 0);
      stack(left, price, dt);
      stack(right, cost, dt);
      right.discs.forEach(function (d, i) { d.material = i < Math.round(direct / UNIT) ? teal : orange; });
      var profit = price >= cost;
      var heavy = profit ? left : right, light = profit ? right : left;
      heavy.halo.material.color.set(profit ? 0x8ee05a : 0xff5c4d);
      heavy.halo.material.opacity = 0.55 + Math.sin(now / 220) * 0.3;
      light.halo.material.opacity = 0;
      L.pos.set(left.g.position.x - 0.2, left.g.position.y - 0.85, 1.6);
      R.pos.set(right.g.position.x + 0.2, right.g.position.y - 0.85, 1.6);
      L.set('Цена<b>' + Deck.fmt(price) + '</b>');
      R.set('Затраты<b>' + Deck.fmt(cost) + '</b>');
    });

    return {
      set: function (p, o) { price = p; over = o; }
    };
  };

  /* ---------- slides that use the scenes ---------- */
  var concepts, solve, answer, tour, balance;

  Deck.slide('s-tour', {
    enter: function () { if (!tour) tour = Scenes.workshop(document.getElementById('v-tour')); },
    step: function (n) {
      tour.go(n);
      document.querySelectorAll('.stop').forEach(function (b) {
        b.classList.toggle('on', +b.dataset.n === n);
        b.classList.toggle('seen', +b.dataset.n < n);
      });
    }
  });
  document.querySelectorAll('.stop').forEach(function (b) {
    b.addEventListener('click', function () { Deck.setStep(+b.dataset.n); });
  });

  var OVER = [10000, 39000], DIRECT = 12000;
  var prRange = document.getElementById('pr-range'), prMode = 0;
  var prTrad = document.getElementById('pr-trad'), prAbc = document.getElementById('pr-abc');
  function drawPrice() {
    var price = +prRange.value, over = OVER[prMode], cost = DIRECT + over, unit = price - cost;
    var set = function (id, text) { document.getElementById(id).textContent = text; };
    var signed = function (v) { return (v > 0 ? '+' : (v < 0 ? '−' : '')) + Deck.fmt(Math.abs(v)); };
    set('pr-out', Deck.fmt(price));
    set('pr-over', Deck.fmt(over));
    set('pr-cost', Deck.fmt(cost));
    set('pr-word', unit > 0 ? 'Прибыль с одной кружки' : (unit < 0 ? 'Убыток с одной кружки' : 'Ровно в ноль'));
    set('pr-unit', signed(unit));
    set('pr-month', 'за месяц, 200 штук: ' + signed(unit * 200) + ' сум');
    document.getElementById('pr-box').className = 'outcome ' + (unit >= 0 ? 'good' : 'bad');
    prTrad.classList.toggle('on', !prMode);
    prAbc.classList.toggle('on', !!prMode);
    if (balance) balance.set(price, over);
  }
  prRange.addEventListener('input', drawPrice);
  prTrad.addEventListener('click', function () { Deck.setStep(0); });
  prAbc.addEventListener('click', function () { Deck.setStep(1); });
  Deck.slide('s-price', {
    enter: function () {
      if (!balance) balance = Scenes.balance(document.getElementById('v-price'));
      prRange.value = 45000;
    },
    step: function (n) { prMode = n; drawPrice(); }
  });

  Deck.slide('s-concepts', {
    enter: function () { if (!concepts) concepts = Scenes.factory(document.getElementById('v-concepts'), true); },
    step: function (n) {
      concepts.highlight(['', 'activity', 'pool', 'driver', 'object'][n]);
      document.querySelectorAll('.concept').forEach(function (b) { b.classList.toggle('on', +b.dataset.n === n); });
    }
  });
  document.querySelectorAll('.concept').forEach(function (b) {
    b.addEventListener('click', function () { Deck.setStep(+b.dataset.n); });
  });

  Deck.slide('s-solve', {
    enter: function () { if (!solve) solve = Scenes.factory(document.getElementById('v-solve')); },
    step: function (n) { solve.state(n); }
  });

  var mTrad = document.getElementById('m-trad'), mAbc = document.getElementById('m-abc');
  var answerStep = 0;
  Deck.slide('s-answer', {
    enter: function () { if (!answer) answer = Scenes.towers(document.getElementById('v-answer')); },
    step: function (n) {
      answerStep = n;
      if (n) answer.set(2750, 39000, 10000);
      else answer.set(10000, 10000, 10000);
      mTrad.classList.toggle('on', !n);
      mAbc.classList.toggle('on', !!n);
    }
  });
  mTrad.addEventListener('click', function () { Deck.setStep(0); });
  mAbc.addEventListener('click', function () { Deck.setStep(Math.max(1, answerStep)); });
})();
