(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var fmt = Deck.fmt;

  /* ---------- discussion: count-up, each team picks an answer, timer ---------- */
  var teamButtons = document.querySelectorAll('.vote button');
  teamButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      var was = b.classList.contains('on');
      teamButtons.forEach(function (x) {
        if (x.dataset.team === b.dataset.team) x.classList.remove('on');
      });
      b.classList.toggle('on', !was);
    });
  });

  var LIMIT = 60, left = LIMIT, ticking = null;
  var out = $('timer-out'), tbtn = $('timer-btn');
  function showTime() {
    out.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    out.classList.toggle('over', left === 0);
  }
  function stopTimer() {
    clearInterval(ticking);
    ticking = null;
    tbtn.textContent = left === 0 ? 'Заново' : 'Старт';
  }
  tbtn.addEventListener('click', function () {
    if (ticking) { stopTimer(); return; }
    if (left === 0) left = LIMIT;
    showTime();
    tbtn.textContent = 'Пауза';
    ticking = setInterval(function () {
      left--;
      showTime();
      if (left <= 0) stopTimer();
    }, 1000);
  });

  var counter = document.querySelector('.count');
  Deck.slide('s-puzzle', {
    enter: function () {
      var to = +counter.dataset.to, t0 = performance.now();
      (function tick(now) {
        var p = Math.max(0, Math.min(1, (now - t0) / 1300));
        counter.textContent = fmt(Math.round(to * (1 - Math.pow(1 - p, 3)) / 1000) * 1000);
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
      /* frames stop in a background tab, the number must still be right */
      setTimeout(function () { counter.textContent = fmt(to); }, 1500);
    }
  });

  /* ---------- exercise 1: costs into pools ---------- */
  var COSTS = [
    ['Зарплата наладчика', 0], ['Замена формы для литья', 0], ['Пробный запуск линии', 0],
    ['Зарплата контролера ОТК', 1], ['Лабораторные испытания образцов', 1], ['Калибровка измерительных приборов', 1],
    ['Ремонт упаковочной машины', 2], ['Электроэнергия упаковочной линии', 2], ['Обслуживание этикетировщика', 2]
  ];
  var cards = $('ex1-cards'), bins = document.querySelectorAll('#ex1-bins .bin');
  var picked = null, placed = 0, mistakes = 0;

  function ex1Score() {
    var done = placed === COSTS.length;
    $('ex1-score').textContent = done
      ? 'Готово! Ошибок: ' + mistakes
      : 'Верно: ' + placed + ' из ' + COSTS.length + ' · ошибок: ' + mistakes;
  }

  function select(card) {
    if (picked) picked.classList.remove('sel');
    picked = card;
    if (card) card.classList.add('sel');
  }

  function tryPlace(card, bin) {
    if (+card.dataset.bin === +bin.dataset.bin) {
      card.style.transform = '';
      card.classList.remove('sel', 'drag', 'shake');
      card.dataset.done = '1';
      bin.querySelector('.drop').appendChild(card);
      placed++;
    } else {
      mistakes++;
      Deck.shake(card);
    }
    select(null);
    ex1Score();
  }

  function makeCard(item) {
    var c = document.createElement('div');
    c.className = 'chip';
    c.textContent = item[0];
    c.dataset.bin = item[1];
    c.tabIndex = 0;
    var start = null, moved = false;

    c.addEventListener('pointerdown', function (e) {
      if (c.dataset.done) return;
      start = { x: e.clientX, y: e.clientY };
      moved = false;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('pointermove', function (e) {
      if (!start) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 8) return;
      moved = true;
      c.classList.add('drag');
      c.classList.remove('shake');
      c.style.transform = 'translate(' + dx / Deck.scale + 'px,' + dy / Deck.scale + 'px) rotate(3deg)';
      var over = binAt(e);
      bins.forEach(function (b) { b.classList.toggle('over', b === over); });
    });
    function binAt(e) {
      var el = document.elementFromPoint(e.clientX, e.clientY);
      return el && el.closest('#ex1-bins .bin');
    }
    function release(e) {
      if (!start) return;
      start = null;
      c.blur();
      bins.forEach(function (b) { b.classList.remove('over'); });
      if (!moved) { select(picked === c ? null : c); return; }
      var bin = e.type === 'pointerup' ? binAt(e) : null;
      c.classList.remove('drag');
      c.style.transform = '';
      if (bin) tryPlace(c, bin);
    }
    c.addEventListener('pointerup', release);
    c.addEventListener('pointercancel', release);
    c.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && !c.dataset.done) {
        e.preventDefault();
        e.stopPropagation();
        select(c);
      }
    });
    return c;
  }

  bins.forEach(function (bin) {
    bin.addEventListener('click', function () {
      if (picked && !picked.dataset.done) tryPlace(picked, bin);
    });
  });

  function ex1Reset() {
    cards.innerHTML = '';
    bins.forEach(function (b) { b.querySelector('.drop').innerHTML = ''; });
    placed = 0; mistakes = 0; picked = null;
    Deck.shuffle(COSTS).forEach(function (item) { cards.appendChild(makeCard(item)); });
    ex1Score();
  }
  $('ex1-reset').addEventListener('click', ex1Reset);
  ex1Reset();

  /* ---------- exercise 2: activity and driver ---------- */
  var PAIRS = [
    ['Наладка станков', 'Количество наладок', 'var(--setup)'],
    ['Контроль качества', 'Количество проверок', 'var(--check)'],
    ['Упаковка', 'Количество коробок', 'var(--pack)'],
    ['Закупка материалов', 'Количество заказов поставщикам', 'var(--direct)'],
    ['Обслуживание клиентов', 'Количество обращений клиентов', 'var(--b)']
  ];
  var sel = null, matched = 0, wrong = 0;

  function ex2Score() {
    $('ex2-score').textContent = matched === PAIRS.length
      ? 'Готово! Ошибок: ' + wrong
      : 'Пар: ' + matched + ' из ' + PAIRS.length + ' · ошибок: ' + wrong;
  }

  function pairButton(index, side) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'pair';
    b.innerHTML = '<span>' + PAIRS[index][side] + '</span>';
    b.addEventListener('click', function () {
      if (b.classList.contains('done')) return;
      if (!sel || sel.side === side) {
        if (sel) sel.el.classList.remove('sel');
        sel = { el: b, side: side, index: index };
        b.classList.add('sel');
        return;
      }
      if (sel.index === index) {
        matched++;
        [sel.el, b].forEach(function (x) {
          x.classList.remove('sel');
          x.classList.add('done');
          x.style.setProperty('--c', PAIRS[index][2]);
          x.insertAdjacentHTML('beforeend', '<span class="n">' + matched + '</span>');
        });
      } else {
        wrong++;
        Deck.shake(b);
        Deck.shake(sel.el);
        sel.el.classList.remove('sel');
      }
      sel = null;
      ex2Score();
    });
    return b;
  }

  function ex2Reset() {
    $('ex2-left').innerHTML = '';
    $('ex2-right').innerHTML = '';
    sel = null; matched = 0; wrong = 0;
    PAIRS.forEach(function (p, i) { $('ex2-left').appendChild(pairButton(i, 0)); });
    var order = [0, 1, 2, 3, 4];
    do { order = Deck.shuffle(order); } while (order.every(function (v, i) { return v === i; }));
    order.forEach(function (i) { $('ex2-right').appendChild(pairButton(i, 1)); });
    ex2Score();
  }
  $('ex2-reset').addEventListener('click', ex2Reset);
  ex2Reset();

  /* ---------- exercise 3: calculate, new numbers every time ---------- */
  var task, answers, hints;
  var rows = Array.prototype.slice.call(document.querySelectorAll('#ex3-form .q'));

  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function ex3New() {
    var sn = pick([10, 20, 25]), sRate = pick([200000, 300000, 400000, 500000]);
    var cn = pick([40, 50, 80, 100]), cRate = pick([20000, 30000, 40000, 60000]);
    var sb = Math.round(sn * pick([0.6, 0.7, 0.8])), cb = Math.round(cn * pick([0.5, 0.6, 0.75]));
    var q = pick([100, 200, 400, 500]);
    task = { sp: sn * sRate, sn: sn, sb: sb, cp: cn * cRate, cn: cn, cb: cb, q: q };
    var total = sb * sRate + cb * cRate;
    answers = [sRate, cRate, total, total / q];
    hints = [
      'Пул наладки ÷ всего наладок: ' + fmt(task.sp) + ' ÷ ' + sn,
      'Пул контроля ÷ всего проверок: ' + fmt(task.cp) + ' ÷ ' + cn,
      'Наладки B × ставка + проверки B × ставка',
      'Накладные на партию B ÷ выпуск B (' + q + ' шт.)'
    ];
    $('g-sp').textContent = fmt(task.sp);
    $('g-sn').textContent = sn + ' · ' + sb;
    $('g-cp').textContent = fmt(task.cp);
    $('g-cn').textContent = cn + ' · ' + cb;
    $('g-q').textContent = q;
    rows.forEach(function (r) {
      r.classList.remove('ok', 'bad');
      r.querySelector('input').value = '';
      r.querySelector('em').textContent = '';
      r.querySelector('p').textContent = '';
    });
    $('ex3-msg').textContent = '';
  }

  $('ex3-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var right = 0;
    rows.forEach(function (r, i) {
      var raw = r.querySelector('input').value.replace(/[\s]/g, '').replace(',', '.');
      var mark = r.querySelector('em'), hint = r.querySelector('p');
      var ok = raw !== '' && Number(raw) === answers[i];
      r.classList.toggle('ok', ok);
      r.classList.toggle('bad', !ok);
      mark.textContent = ok ? '✓' : '✗';
      hint.textContent = ok ? '' : (raw === '' ? 'Введите число. ' : '') + hints[i];
      if (ok) right++;
    });
    $('ex3-msg').textContent = right === 4 ? 'Отлично! Все верно.' : 'Верно: ' + right + ' из 4';
  });
  rows.forEach(function (r) {
    r.querySelector('input').addEventListener('input', function () {
      r.classList.remove('ok', 'bad');
      r.querySelector('em').textContent = '';
      r.querySelector('p').textContent = '';
    });
  });
  $('ex3-show').addEventListener('click', function () {
    var sRate = answers[0], cRate = answers[1];
    var how = [
      fmt(task.sp) + ' ÷ ' + task.sn + ' = ' + fmt(sRate),
      fmt(task.cp) + ' ÷ ' + task.cn + ' = ' + fmt(cRate),
      task.sb + ' × ' + fmt(sRate) + ' + ' + task.cb + ' × ' + fmt(cRate) + ' = ' + fmt(answers[2]),
      fmt(answers[2]) + ' ÷ ' + task.q + ' = ' + fmt(answers[3])
    ];
    rows.forEach(function (r, i) {
      r.classList.remove('ok', 'bad');
      r.querySelector('em').textContent = '';
      r.querySelector('p').textContent = how[i];
    });
    $('ex3-msg').textContent = '';
  });
  $('ex3-new').addEventListener('click', ex3New);
  ex3New();

  /* ---------- slide 11: live calculator ---------- */
  var towers = null;
  var inputs = { sb: $('r-sb'), cb: $('r-cb'), qb: $('r-qb'), sp: $('r-sp') };
  var CHECK_POOL = 4000000;

  function compare(abc, trad) {
    var d = Math.round((abc / trad - 1) * 1000) / 10;
    if (d === 0) return 'как при традиционном';
    return (d > 0 ? '+' : '−') + Math.abs(d).toLocaleString('ru-RU') + '% к традиционному';
  }

  function recalc() {
    var sb = +inputs.sb.value, cb = +inputs.cb.value, qb = +inputs.qb.value, sp = +inputs.sp.value * 1000000;
    var qa = 1000 - qb, sRate = sp / 10, cRate = CHECK_POOL / 80;
    var totalA = (10 - sb) * sRate + (80 - cb) * cRate;
    var totalB = sb * sRate + cb * cRate;
    var a = totalA / qa, b = totalB / qb, t = (sp + CHECK_POOL) / 1000;
    $('o-sb').textContent = sb + ' из 10';
    $('o-cb').textContent = cb + ' из 80';
    $('o-qb').textContent = qb + ' шт.';
    $('o-sp').textContent = fmt(sp);
    $('calc-rates').innerHTML = 'Одна наладка: <b class="cs">' + fmt(sRate) + '</b><br>Одна проверка: <b class="cc">' + fmt(cRate) +
      '</b><br>Кружек A: ' + qa + ' шт.';
    $('res-a').textContent = fmt(a);
    $('res-b').textContent = fmt(b);
    $('res-t').textContent = fmt(t);
    $('res-a2').textContent = compare(a, t);
    $('res-b2').textContent = compare(b, t);
    $('res-t2').textContent = fmt(sp + CHECK_POOL) + ' ÷ 1 000';
    if (towers) towers.set(a, b, t);
  }

  Object.keys(inputs).forEach(function (k) { inputs[k].addEventListener('input', recalc); });
  $('calc-reset').addEventListener('click', function () {
    inputs.sb.value = 8; inputs.cb.value = 60; inputs.qb.value = 200; inputs.sp.value = 6;
    recalc();
  });
  Deck.slide('s-calc', {
    enter: function () {
      if (!towers) towers = Scenes.towers($('v-calc'));
      recalc();
    }
  });
  recalc();
})();
