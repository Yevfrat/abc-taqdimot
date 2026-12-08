(function () {
  'use strict';
  var stage = document.getElementById('stage');
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var hooks = {};
  var cur = -1;
  var step = 0;
  /* reserve slides stand after the main route and are opened from the menu */
  var mainCount = slides.filter(function (s) { return !s.hasAttribute('data-reserve'); }).length;
  var returnTo = null, returnStep = 0;
  var $ = function (id) { return document.getElementById(id); };

  var Deck = window.Deck = {
    scale: 1,
    onResize: [],
    slide: function (id, h) {
      var list = hooks[id] || (hooks[id] = []);
      list.push(h);
    },
    fmt: function (n) { return Math.round(n).toLocaleString('ru-RU'); },
    shuffle: function (list) {
      var a = list.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    },
    shake: function (el) {
      el.classList.remove('shake');
      void el.offsetWidth;
      el.classList.add('shake');
    },
    current: function () { return slides[cur] ? slides[cur].id : ''; },
    go: go,
    next: next,
    prev: prev,
    setStep: function (n) { step = Math.max(0, Math.min(n, stepsOf(slides[cur]))); applyStep(); },
    start: function () {
      resize();
      var n = parseInt(location.hash.slice(1), 10);
      go(n >= 1 && n <= slides.length ? n - 1 : 0);
    }
  };

  function call(id, name, arg) {
    (hooks[id] || []).forEach(function (h) { if (h[name]) h[name](arg); });
  }

  function stepsOf(slide) {
    var max = +slide.dataset.steps || 0;
    slide.querySelectorAll('[data-step]').forEach(function (e) { max = Math.max(max, +e.dataset.step); });
    return max;
  }

  function applyStep() {
    var s = slides[cur];
    s.querySelectorAll('[data-step]').forEach(function (e) { e.classList.toggle('on', step >= +e.dataset.step); });
    call(s.id, 'step', step);
  }

  /* ---------- a beam of light, and the name of a new part flying past ---------- */
  var TINT = { 'Начало': '#ffd76a', 'Дискуссия': '#ff7d5c', 'Расходы': '#ffc14d', 'Метод ABC': '#4cc9f0', 'Проводки': '#ffc14d', 'Решение': '#b09bff', 'Выводы': '#2fe0b0', 'Игра': '#2fe0b0', 'Запас': '#aab4d6' };
  var sweep = $('sweep'), ghost = $('ghost');

  function replay(el, cls) {
    el.className = '';
    void el.offsetWidth;
    el.className = cls;
  }

  function transition(from, to) {
    if (from < 0) return;
    var part = slides[to].dataset.part || '';
    stage.style.setProperty('--tint', TINT[part] || '#4cc9f0');
    replay(sweep, to > from ? 'run' : 'run back');
    if (to > from && part !== slides[from].dataset.part && part !== 'Запас') {
      ghost.textContent = part;
      replay(ghost, 'run');
    } else ghost.className = '';
  }

  function go(i, atEnd) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur) return;
    if (cur >= 0) call(slides[cur].id, 'leave');
    if (cur >= 0 && cur < mainCount && i >= mainCount) { returnTo = cur; returnStep = step; }
    transition(cur, i);
    cur = i;
    slides.forEach(function (s, k) {
      s.classList.toggle('active', k === i);
      s.classList.toggle('past', k < i);
    });
    step = atEnd ? stepsOf(slides[i]) : 0;
    call(slides[i].id, 'enter');
    applyStep();
    var reserve = i >= mainCount;
    $('n-count').textContent = reserve ? 'запас ' + (i - mainCount + 1) + ' / ' + (slides.length - mainCount) : (i + 1) + ' / ' + mainCount;
    $('n-part').textContent = reserve ? '' : slides[i].dataset.part || '';
    $('n-back').classList.toggle('on', reserve);
    document.querySelector('#progress i').style.width = (reserve ? 100 : (i + 1) / mainCount * 100) + '%';
    try { history.replaceState(null, '', '#' + (i + 1)); } catch (e) { /* file:// */ }
  }

  function next() {
    if (step < stepsOf(slides[cur])) { step++; applyStep(); return; }
    /* the main route ends at the game, it never runs on into the reserve */
    if (cur === mainCount - 1) return;
    startClock();
    go(cur + 1);
  }

  function prev() {
    if (step > 0) { step--; applyStep(); return; }
    if (cur === mainCount) { back(); return; }
    go(cur - 1, true);
  }

  /* back to the very step the talk was on */
  function back() {
    if (returnTo === null) { go(0); return; }
    var n = returnStep;
    go(returnTo);
    Deck.setStep(n);
  }

  /* ---------- how long the talk has been going: the plan is 30 minutes ---------- */
  var began = 0, clock = $('n-clock');
  function startClock() { if (!began) began = Date.now(); }
  setInterval(function () {
    var sec = began ? Math.floor((Date.now() - began) / 1000) : 0;
    clock.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    clock.className = sec >= 1800 ? 'over' : (sec >= 1500 ? 'soon' : '');
  }, 500);
  clock.addEventListener('click', function () { began = 0; clock.textContent = '0:00'; clock.className = ''; });

  /* ---------- list of all slides ---------- */
  var menu = $('menu');
  slides.forEach(function (s, i) {
    var reserve = i >= mainCount;
    var head = s.querySelector('.head h2');
    var b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<em></em><span></span>';
    b.querySelector('em').textContent = reserve ? i - mainCount + 1 : i + 1;
    b.querySelector('span').textContent = s.dataset.title || (head ? head.textContent : s.id);
    b.addEventListener('click', function () { toggleMenu(false); go(i); });
    $(reserve ? 'menu-reserve' : 'menu-main').appendChild(b);
  });
  function toggleMenu(on) {
    on = on === undefined ? !menu.classList.contains('on') : on;
    if (on) {
      toggleGloss(false);
      menu.querySelectorAll('.menu-grid button').forEach(function (b, i) { b.classList.toggle('here', i === cur); });
    }
    menu.classList.toggle('on', on);
  }

  function resize() {
    Deck.scale = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    stage.style.setProperty('--s', Deck.scale);
    Deck.onResize.forEach(function (f) { f(); });
  }
  window.addEventListener('resize', resize);

  var gloss = $('gloss');
  function toggleGloss(on) { gloss.classList.toggle('on', on === undefined ? !gloss.classList.contains('on') : on); }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) {
      var asked = document.documentElement.requestFullscreen();
      if (asked) asked.catch(function () { /* a frame may refuse */ });
    }
  }

  $('n-next').addEventListener('click', next);
  $('n-prev').addEventListener('click', prev);
  $('n-back').addEventListener('click', back);
  $('n-menu').addEventListener('click', function () { toggleMenu(); });
  $('menu-close').addEventListener('click', function () { toggleMenu(false); });
  menu.addEventListener('click', function (e) { if (e.target === menu) toggleMenu(false); });
  $('n-gloss').addEventListener('click', function () { toggleMenu(false); toggleGloss(); });
  $('gloss-close').addEventListener('click', function () { toggleGloss(false); });
  gloss.addEventListener('click', function (e) { if (e.target === gloss) toggleGloss(false); });
  $('n-full').addEventListener('click', fullscreen);

  /* a mouse click must not leave focus on a button, or Space and Enter would press it again */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (b && e.detail > 0) b.blur();
  });

  /* cards lean towards the mouse */
  document.querySelectorAll('.tilt').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 9).toFixed(1) + 'deg');
      card.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 9).toFixed(1) + 'deg');
    });
    card.addEventListener('pointerleave', function () {
      card.style.removeProperty('--rx');
      card.style.removeProperty('--ry');
    });
  });

  /* after dragging a slider the arrow keys must turn slides again */
  document.querySelectorAll('input[type=range]').forEach(function (r) {
    r.addEventListener('pointerup', function () { r.blur(); });
  });

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = e.target.tagName;
    /* typing keeps its keys, but a presenter's clicker (PageUp, PageDown) always works */
    if (tag === 'INPUT' && e.key !== 'PageDown' && e.key !== 'PageUp') return;
    if (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.key === 'Escape') { toggleGloss(false); toggleMenu(false); return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'Backspace') { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(mainCount - 1);
    else if (e.code === 'KeyF') fullscreen();
    else if (e.code === 'KeyG') { toggleMenu(false); toggleGloss(); }
    else if (e.code === 'KeyM') toggleMenu();
  });

  window.addEventListener('hashchange', function () {
    var n = parseInt(location.hash.slice(1), 10);
    if (n >= 1 && n <= slides.length) go(n - 1);
  });
})();
