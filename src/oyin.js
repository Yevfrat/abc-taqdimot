/* tournament for three teams: building entries (or a conveyor), quiz board, an investigation with a wager */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var TEAMS = [0, 1, 2];
  var COLORS = ['var(--a)', 'var(--b)', 'var(--check)'];
  var LETTERS = ['A', 'B', 'C', 'D'];
  var LENGTHS = {
    short: { round: 25, build: 40, cats: 3, levels: 2, caseTime: 150 },
    long: { round: 40, build: 60, cats: 4, levels: 3, caseTime: 180 }
  };
  var len = 'short';
  var first = 'build'; /* which game opens the tournament */
  /* the bakery case: who eats the money, and what to do about it */
  var SUSPECTS = ['Лепешки', 'Самса', 'Торты'], DECISIONS = ['А', 'Б', 'В'];
  var THIEF = 2, BEST = 1, DECISION_POINTS = 300, DEFENCE_POINTS = 200;

  /* bins: 0 direct (2010), 1 shop overhead (2510), 2 administrative (9420), 3 selling (9410) */
  var ITEMS = [
    ['Глина для кружки', 0], ['Глазурь на кружку', 0], ['Сдельная оплата гончара', 0], ['Краска для рисунка на кружке', 0], ['Заготовка ручки кружки', 0],
    ['Зарплата наладчика цеха', 1], ['Электричество для станков', 1], ['Износ печи для обжига', 1], ['Зарплата контролера ОТК', 1],
    ['Ремонт оборудования цеха', 1], ['Зарплата начальника цеха', 1], ['Отопление цеха', 1],
    ['Зарплата директора', 2], ['Зарплата бухгалтера', 2], ['Аренда офиса', 2], ['Интернет в офисе', 2], ['Услуги аудитора', 2], ['Канцтовары бухгалтерии', 2],
    ['Реклама в соцсетях', 3], ['Доставка кружек покупателю', 3], ['Зарплата продавца', 3], ['Участие в выставке', 3], ['Аренда торговой точки', 3]
  ];

  var VALUES = [100, 200, 300];
  function Q(t, o, r, w) { return { t: t, o: o, r: r, w: w }; }
  var BOARD = [
    { name: 'Виды затрат', q: [
      [Q('Что из этого — прямые затраты на кружку?', ['Аренда цеха', 'Глина для кружки', 'Зарплата директора', 'Реклама'], 1, 'Глину можно увидеть и посчитать в каждой кружке.'),
        Q('Какой расход — накладной (косвенный)?', ['Глина для кружки', 'Электричество всего цеха', 'Сдельная оплата за кружку', 'Глазурь на кружку'], 1, 'Свет цеха нужен всем изделиям сразу.')],
      [Q('Что НЕ входит в производственную себестоимость?', ['Износ станков цеха', 'Зарплата наладчика', 'Административные расходы', 'Электричество цеха'], 2, 'Это расходы периода, счет 9420.'),
        Q('К каким расходам относится зарплата директора?', ['Прямые', 'Общепроизводственные', 'Административные', 'По реализации'], 2, 'Это расходы управления, счет 9420.')],
      [Q('Выпуск вырос в 2 раза. Что станет с арендой на одну кружку?', ['Вырастет в 2 раза', 'Не изменится', 'Уменьшится в 2 раза', 'Станет равна нулю'], 2, 'Аренда постоянная: ту же сумму делят на вдвое больше кружек.'),
        Q('Какой расход одновременно накладной и переменный?', ['Аренда цеха', 'Электричество станков', 'Глина для кружки', 'Оклад директора'], 1, 'Растет с работой станков, но на одну кружку прямо не относится.')]
    ] },
    { name: 'Метод ABC', q: [
      [Q('Как расшифровывается ABC в этом методе?', ['Activity-Based Costing', 'Accounting Balance Control', 'Annual Budget Cost', 'Asset-Based Calculation'], 0, 'Учет затрат по видам деятельности.'),
        Q('Что такое пул затрат?', ['Бассейн на предприятии', 'Все расходы на одно действие', 'Список поставщиков', 'Прибыль за месяц'], 1, '«Копилка» одного действия, например наладки.')],
      [Q('Что такое драйвер затрат?', ['Водитель компании', 'Показатель, с ростом которого растет расход', 'Счет бухгалтерского учета', 'Сумма всех расходов'], 1, 'Например, число наладок.'),
        Q('Что такое объект затрат?', ['То, себестоимость чего считают', 'Только станок', 'Только бухгалтер', 'Налоговый отчет'], 0, 'Продукт, услуга, клиент или заказ.')],
      [Q('Какой драйвер лучше всего подходит для закупки материалов?', ['Число проданных кружек', 'Площадь офиса', 'Число заказов поставщикам', 'Зарплата директора'], 2, 'Чем больше заказов, тем больше работы у закупщика.'),
        Q('Когда метод ABC приносит больше всего пользы?', ['Один продукт и мало накладных', 'Разные продукты и большие накладные', 'Нет данных о действиях', 'Все партии одинаковые'], 1, 'Тогда «поровну» искажает себестоимость сильнее всего.')]
    ] },
    { name: 'Посчитайте', time: 40, q: [
      [Q('Пул наладки 8 000 000, наладок 20. Сколько стоит одна наладка?', ['160 000', '400 000', '4 000 000', '40 000'], 1, '8 000 000 ÷ 20 = 400 000.'),
        Q('Пул контроля 3 000 000, проверок 60. Сколько стоит одна проверка?', ['5 000', '50 000', '500 000', '180 000'], 1, '3 000 000 ÷ 60 = 50 000.')],
      [Q('Ставка проверки 50 000. У заказа 12 проверок. Сколько отнести на заказ?', ['600 000', '62 000', '500 000', '6 000 000'], 0, '12 × 50 000 = 600 000.'),
        Q('Ставка наладки 600 000. У продукта 5 наладок. Сколько отнести на продукт?', ['120 000', '3 000 000', '605 000', '300 000'], 1, '5 × 600 000 = 3 000 000.')],
      [Q('3 наладки по 400 000 и 10 проверок по 30 000. Партия 100 штук. Расход на 1 штуку?', ['12 000', '15 000', '150 000', '43 000'], 1, '(1 200 000 + 300 000) ÷ 100 = 15 000.'),
        Q('Накладные на партию 2 400 000, партия 200 штук, прямые 3 000 на штуку. Себестоимость штуки?', ['12 000', '15 000', '5 400', '27 000'], 1, '2 400 000 ÷ 200 = 12 000, плюс 3 000.')]
    ] },
    { name: 'Счета и проводки', q: [
      [Q('На каком счете собирают общепроизводственные расходы?', ['2010', '2810', '2510', '9420'], 2, '2510 «Общепроизводственные расходы».'),
        Q('На каком счете учитывают основное производство?', ['2010', '2810', '9420', '9910'], 0, '2010 «Основное производство».')],
      [Q('Какой проводкой распределяют расходы цеха на продукцию?', ['Дт 2510 Кт 2010', 'Дт 2010 Кт 2510', 'Дт 9420 Кт 2510', 'Дт 2810 Кт 2510'], 1, 'Со счета 2510 на счет 2010 «Основное производство».'),
        Q('Какой проводкой материалы отпускают в производство?', ['Дт 1010 Кт 2010', 'Дт 2010 Кт 1010', 'Дт 2510 Кт 2010', 'Дт 9420 Кт 1010'], 1, 'Материалы уходят со склада (1010) в производство (2010).')],
      [Q('На какой счет относят расходы на рекламу?', ['2010', '2510', '9420', '9410'], 3, 'Реклама — расходы по реализации.'),
        Q('Что из этого закрывают на счет 9910 в конце периода?', ['1010 и 6710', '9410 и 9420', '2010 и 2510', '2810 и 1010'], 1, 'Расходы периода закрывают на финансовый результат.')]
    ] }
  ];

  var G = null;
  var belt = $('belt'), crate = $('crate'), fb = $('g-fb');
  var binButtons = Array.prototype.slice.call(document.querySelectorAll('#gbins button'));
  var soundOn = true, audio = null;

  /* ---------- sounds, made on the fly ---------- */
  function tone(freq, at, len, type, vol) {
    if (!soundOn || !audio) return;
    var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g);
    g.connect(audio.destination);
    o.start(t);
    o.stop(t + len);
  }
  var sounds = {
    good: function () { tone(660, 0, 0.12); tone(990, 0.09, 0.18); },
    bad: function () { tone(150, 0, 0.3, 'sawtooth', 0.12); },
    end: function () { tone(392, 0, 0.2); tone(294, 0.18, 0.35); },
    tick: function () { tone(880, 0, 0.07, 'square', 0.06); },
    open: function () { tone(440, 0, 0.1, 'triangle'); tone(660, 0.08, 0.14, 'triangle'); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.14, 0.35, 'triangle', 0.2); }); }
  };
  function wake() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
    } catch (e) { audio = null; }
  }

  /* ---------- screens and the scoreboard ---------- */
  function screen(id) {
    document.querySelectorAll('.g-screen').forEach(function (s) { s.classList.toggle('on', s.id === id); });
    $('g-board').classList.toggle('on', id !== 'g-intro' && id !== 'g-end');
  }

  function teamName(i) { return $('t' + i).value.trim() || 'Команда ' + (i + 1); }

  function board(active, gained) {
    var box = $('g-board');
    box.innerHTML = '';
    TEAMS.forEach(function (i) {
      var d = document.createElement('div');
      d.className = 'score-chip' + (active === i ? ' active' : '');
      d.style.setProperty('--c', COLORS[i]);
      d.innerHTML = '<button type="button" aria-label="Минус 100">−</button><span></span><b></b><button type="button" aria-label="Плюс 100">+</button>';
      d.querySelector('span').textContent = G.names[i];
      d.querySelector('b').textContent = G.scores[i];
      /* the presenter can correct a score by hand */
      d.querySelectorAll('button').forEach(function (btn, k) {
        btn.addEventListener('click', function () {
          G.scores[i] = Math.max(0, G.scores[i] + (k ? 100 : -100));
          d.querySelector('b').textContent = G.scores[i];
        });
      });
      if (gained && gained[i]) {
        d.insertAdjacentHTML('beforeend', '<i class="' + (gained[i] > 0 ? 'up' : 'down') + '">' + (gained[i] > 0 ? '+' : '−') + Math.abs(gained[i]) + '</i>');
      }
      box.appendChild(d);
    });
  }

  function newGame() {
    wake();
    var set = LENGTHS[len];
    G = { names: TEAMS.map(teamName), scores: [0, 0, 0], team: 0, used: {}, turn: 0, running: false, mode: '', set: set, hands: deal() };
    G.board = BOARD.slice(0, set.cats).map(function (cat) {
      return { name: cat.name, time: cat.time, q: cat.q.slice(0, set.levels).map(function (pair) { return Deck.shuffle(pair)[0]; }) };
    });
  }

  function ready(kicker, title, text, button, go, active) {
    G.running = false;
    G.mode = '';
    $('rd-kicker').textContent = kicker;
    $('rd-title').textContent = title;
    $('rd-text').textContent = text;
    $('rd-go').textContent = button;
    G.go = go;
    board(active);
    screen('g-ready');
  }

  /* ---------- round 1: conveyor ---------- */
  function conveyorIntro(team) {
    G.team = team;
    ready('Раунд 1 · Конвейер затрат', 'Играет команда «' + G.names[team] + '»',
      'Отправьте каждый расход в нужную корзину. Клавиши 1, 2, 3, 4 или мышь. У вас ' + G.set.round + ' секунд.',
      'Старт', conveyorStart, team);
  }

  function conveyorStart() {
    G.mode = 'conveyor';
    G.time = G.set.round;
    G.combo = 0;
    G.right = 0;
    G.total = 0;
    G.queue = Deck.shuffle(ITEMS);
    G.running = true;
    fb.textContent = '';
    $('h-team').textContent = G.names[G.team];
    $('h-team').style.color = COLORS[G.team];
    board(G.team);
    screen('g-play');
    nextCrate();
    hud();
  }

  function nextCrate() {
    if (!G.queue.length) G.queue = Deck.shuffle(ITEMS);
    G.item = G.queue.pop();
    G.pos = 0;
    crate.textContent = G.item[0];
    moveCrate();
    crate.style.animation = 'none';
    void crate.offsetWidth;
    crate.style.animation = '';
  }

  /* seconds to cross the belt: it speeds up during the round */
  function travel() { return 4.5 + 3.5 * (G.time / G.set.round); }

  function moveCrate() {
    var span = belt.clientWidth - crate.offsetWidth;
    crate.style.transform = 'translateX(' + (G.pos * span) + 'px)';
  }

  function hud() {
    $('h-score').textContent = G.scores[G.team];
    $('h-time').textContent = Math.ceil(G.time);
    $('h-bar').style.width = (G.time / G.set.round * 100) + '%';
    $('h-combo').textContent = G.combo;
  }

  function flash(button, cls) {
    button.classList.remove('hit', 'miss');
    void button.offsetWidth;
    button.classList.add(cls);
    setTimeout(function () { button.classList.remove(cls); }, 450);
  }

  function say(text, cls) {
    fb.textContent = text;
    fb.className = 'feedback ' + cls;
  }

  function answer(bin) {
    if (!G || !G.running || G.mode !== 'conveyor') return;
    var right = G.item[1];
    G.total++;
    if (bin === right) {
      var points = 50 + 10 * Math.min(G.combo, 5);
      G.combo++;
      G.right++;
      G.scores[G.team] += points;
      say('+' + points, 'good');
      flash(binButtons[bin], 'hit');
      sounds.good();
    } else {
      G.combo = 0;
      G.scores[G.team] = Math.max(0, G.scores[G.team] - 25);
      say((bin < 0 ? 'Уехала! ' : 'Ошибка. ') + '«' + G.item[0] + '» → ' + binButtons[right].dataset.name, 'bad');
      if (bin >= 0) flash(binButtons[bin], 'miss');
      flash(binButtons[right], 'hit');
      sounds.bad();
    }
    nextCrate();
    hud();
    board(G.team);
  }

  function conveyorEnd() {
    G.running = false;
    sounds.end();
    var team = G.team, next = team + 1;
    var result = '«' + G.names[team] + '»: верно ' + G.right + ' из ' + G.total + '.';
    if (next < 3) {
      ready('Раунд 1 · Конвейер затрат', G.scores[team] + ' очков', result,
        'Дальше: «' + G.names[next] + '»', function () { conveyorIntro(next); }, team);
    } else {
      ready('Раунд 1 окончен', G.scores[team] + ' очков', result, 'К раунду 2', quizIntro, team);
    }
  }

  /* ---------- round 1, the other way: build the entry from account cards ---------- */
  /* [what happened, debit, credit, how hard] */
  var ENTRIES = [
    ['Сняли деньги с расчетного счета в кассу', '5010', '5110', 0],
    ['Купили глину у поставщика, еще не оплатили', '1010', '6010', 0],
    ['Отпустили глину гончарам', '2010', '1010', 0],
    ['Начислили зарплату гончарам', '2010', '6710', 0],
    ['Выдали зарплату из кассы', '6710', '5010', 0],
    ['Готовые кружки передали на склад', '2810', '2010', 0],
    ['Оплатили поставщику с расчетного счета', '6010', '5110', 1],
    ['Начислили зарплату наладчику цеха', '2510', '6710', 1],
    ['Начислили износ станков цеха', '2510', '0230', 1],
    ['Получили счет за электричество цеха', '2510', '6010', 1],
    ['Распределили расходы цеха на продукцию', '2010', '2510', 1],
    ['Списали себестоимость проданных кружек', '9110', '2810', 1],
    ['Отгрузили кружки покупателю: записали выручку', '4010', '9010', 1],
    ['Покупатель перевел деньги на наш расчетный счет', '5110', '4010', 1],
    ['Сдали наличные из кассы на расчетный счет', '5110', '5010', 2],
    ['Отпустили материалы на ремонт в цехе', '2510', '1010', 2],
    ['Начислили зарплату бухгалтеру', '9420', '6710', 2],
    ['Начислили зарплату продавцу', '9410', '6710', 2],
    ['Получили счет за рекламу', '9410', '6010', 2],
    ['Конец периода: перенесли выручку в финансовый результат', '9010', '9910', 2],
    ['Конец периода: перенесли себестоимость продаж в результат', '9910', '9110', 2],
    ['Конец периода: перенесли расходы офиса в результат', '9910', '9420', 2]
  ];
  var stage = $('stage'), tray = $('bd-tray'), drag = null, dragged = false;
  var slotEls = Array.prototype.slice.call(document.querySelectorAll('#g-build .slot'));

  /* every team gets its own operations, equally hard, the easy ones first */
  function deal() {
    var hands = [[], [], []], i = 0;
    [0, 1, 2].forEach(function (level) {
      Deck.shuffle(ENTRIES.filter(function (e) { return e[3] === level; })).forEach(function (e) { hands[i++ % 3].push(e); });
    });
    return hands;
  }

  function face(code, parent) {
    var b = document.createElement('b'), small = document.createElement('small');
    b.textContent = code;
    small.textContent = Deck.accounts[code].short;
    parent.appendChild(b);
    parent.appendChild(small);
  }

  Object.keys(Deck.accounts).sort().forEach(function (code) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'acard';
    b.dataset.code = code;
    face(code, b);
    b.addEventListener('click', function () { if (!dragged) place(code); });
    tray.appendChild(b);
  });

  function fill(codes) {
    slotEls.forEach(function (slot, i) {
      var box = slot.querySelector('span');
      box.textContent = '';
      if (codes[i]) face(codes[i], box);
      slot.classList.toggle('full', !!codes[i]);
    });
    Array.prototype.forEach.call(tray.children, function (card) {
      card.classList.toggle('used', codes.indexOf(card.dataset.code) >= 0);
    });
  }

  function mark(cls) {
    slotEls.forEach(function (slot) {
      slot.classList.remove('right', 'wrong', 'shown', 'over');
      if (cls) { void slot.offsetWidth; slot.classList.add(cls); }
    });
  }

  function builderIntro(team) {
    G.team = team;
    ready('Раунд 1 · Конструктор проводок', 'Играет команда «' + G.names[team] + '»',
      'Перетащите счета в Дт и Кт. Можно и щелчком: первый счет встает в Дт, второй — в Кт. У вас ' + G.set.build + ' секунд.',
      'Старт', builderStart, team);
  }

  function builderStart() {
    G.mode = 'build';
    G.time = G.set.build;
    G.combo = 0;
    G.right = 0;
    G.total = 0;
    $('bh-team').textContent = G.names[G.team];
    $('bh-team').style.color = COLORS[G.team];
    board(G.team);
    screen('g-build');
    nextEntry();
  }

  function nextEntry() {
    if (!G.hands[G.team].length) G.hands[G.team] = Deck.shuffle(ENTRIES);
    G.entry = G.hands[G.team].shift();
    G.slots = [null, null];
    G.locked = false;
    G.running = true;
    $('bd-task').textContent = G.entry[0];
    $('bd-fb').textContent = '';
    $('bd-skip').disabled = false;
    mark();
    fill(G.slots);
    buildHud();
  }

  function buildHud() {
    $('bh-score').textContent = G.scores[G.team];
    $('bh-time').textContent = Math.ceil(G.time);
    $('bh-bar').style.width = (G.time / G.set.build * 100) + '%';
    $('bh-combo').textContent = G.combo;
  }

  function place(code, at) {
    if (!G || G.mode !== 'build' || G.locked) return;
    if (at === undefined) at = G.slots.indexOf(null);
    if (at < 0) return;
    if (G.slots[1 - at] === code) G.slots[1 - at] = null;
    G.slots[at] = code;
    fill(G.slots);
    if (G.slots[0] && G.slots[1]) check();
  }

  /* the clock stands still while the answer is on the screen, so the class can read it */
  function pause(ms) {
    var game = G, entry = G.entry;
    G.locked = true;
    G.running = false;
    $('bd-skip').disabled = true;
    setTimeout(function () {
      if (G === game && G.mode === 'build' && G.entry === entry) nextEntry();
    }, ms);
  }

  function verdict(text, cls) {
    $('bd-fb').textContent = text;
    $('bd-fb').className = 'feedback ' + cls;
  }

  function showRight() {
    fill([G.entry[1], G.entry[2]]);
    mark('shown');
  }

  function check() {
    var dt = G.entry[1], kt = G.entry[2];
    G.total++;
    if (G.slots[0] === dt && G.slots[1] === kt) {
      var points = 100 + 20 * Math.min(G.combo, 3);
      G.combo++;
      G.right++;
      G.scores[G.team] += points;
      verdict('Верно! +' + points, 'good');
      mark('right');
      coins();
      sounds.good();
      pause(1200);
    } else {
      var swapped = G.slots[0] === kt && G.slots[1] === dt;
      G.combo = 0;
      G.scores[G.team] = Math.max(0, G.scores[G.team] - 25);
      verdict((swapped ? 'Счета верные, но стороны перепутаны. ' : 'Не так. ') + 'Правильно: Дт ' + dt + ' Кт ' + kt, 'bad');
      mark('wrong');
      sounds.bad();
      pause(2600);
      var entry = G.entry;
      setTimeout(function () { if (G && G.mode === 'build' && G.entry === entry && G.locked) showRight(); }, 700);
    }
    buildHud();
    board(G.team);
  }

  function skip() {
    if (!G || G.mode !== 'build' || G.locked) return;
    G.combo = 0;
    verdict('Правильно: Дт ' + G.entry[1] + ' Кт ' + G.entry[2], 'bad');
    showRight();
    pause(2200);
    buildHud();
  }

  /* money flies from the credited account to the debited one */
  function coins() {
    var base = stage.getBoundingClientRect();
    var centre = function (el) {
      var r = el.getBoundingClientRect();
      return [(r.left + r.width / 2 - base.left) / Deck.scale, (r.top + r.height / 2 - base.top) / Deck.scale];
    };
    var from = centre(slotEls[1]), to = centre(slotEls[0]);
    var at = function (x, y) { return 'translate(' + x + 'px,' + y + 'px)'; };
    for (var i = 0; i < 9; i++) {
      var c = document.createElement('i');
      c.className = 'fly';
      stage.appendChild(c);
      c.animate([
        { transform: at(from[0], from[1]), opacity: 0 },
        { transform: at((from[0] + to[0]) / 2, from[1] - 70 - (i % 3) * 26), opacity: 1 },
        { transform: at(to[0], to[1]), opacity: 0 }
      ], { duration: 700, delay: i * 45, easing: 'ease-in-out', fill: 'both' });
      setTimeout(function (el) { el.remove(); }, 1300, c);
    }
  }

  function dropDrag() {
    if (drag && drag.ghost) drag.ghost.remove();
    drag = null;
    slotEls.forEach(function (s) { s.classList.remove('over'); });
  }

  function slotAt(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY);
    return el && el.closest('#g-build .slot');
  }

  tray.addEventListener('pointerdown', function (e) {
    var card = e.target.closest('.acard');
    dragged = false;
    if (!card || e.button !== 0) return;
    drag = { card: card, id: e.pointerId, x: e.clientX, y: e.clientY, ghost: null };
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.ghost) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 10) return;
      drag.ghost = drag.card.cloneNode(true);
      drag.ghost.className = 'acard drag-card';
      stage.appendChild(drag.ghost);
      dragged = true;
    }
    var base = stage.getBoundingClientRect();
    drag.ghost.style.left = ((e.clientX - base.left) / Deck.scale - 85) + 'px';
    drag.ghost.style.top = ((e.clientY - base.top) / Deck.scale - 54) + 'px';
    var over = slotAt(e);
    slotEls.forEach(function (s) { s.classList.toggle('over', s === over); });
  });
  document.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var slot = drag.ghost && slotAt(e), code = drag.card.dataset.code;
    dropDrag();
    if (slot) place(code, +slot.dataset.slot);
  });
  document.addEventListener('pointercancel', dropDrag);

  /* a click on a filled slot takes the card back */
  slotEls.forEach(function (slot, i) {
    slot.addEventListener('click', function () {
      if (!G || G.mode !== 'build' || G.locked) return;
      G.slots[i] = null;
      fill(G.slots);
    });
  });
  $('bd-skip').addEventListener('click', skip);

  function builderEnd() {
    G.running = false;
    G.mode = '';
    dropDrag();
    sounds.end();
    var team = G.team, next = team + 1;
    var result = '«' + G.names[team] + '»: верно собрано ' + G.right + ' из ' + G.total + '.';
    if (next < 3) {
      ready('Раунд 1 · Конструктор проводок', G.scores[team] + ' очков', result,
        'Дальше: «' + G.names[next] + '»', function () { builderIntro(next); }, team);
    } else {
      ready('Раунд 1 окончен', G.scores[team] + ' очков', result, 'К раунду 2', quizIntro, team);
    }
  }

  /* ---------- round 2: quiz board, all teams answer ---------- */
  function quizIntro() {
    ready('Раунд 2', 'Своя игра',
      'Команда по очереди выбирает клетку. Отвечают все три: после таймера одновременно покажите букву.',
      'Открыть доску', showBoard);
  }

  function showBoard() {
    G.mode = '';
    G.running = false;
    if (Object.keys(G.used).length >= G.set.cats * G.set.levels) { finalIntro(); return; }
    var turn = $('qz-turn');
    turn.innerHTML = 'Выбирает команда <b></b>';
    turn.querySelector('b').textContent = G.names[G.turn];
    turn.style.setProperty('--c', COLORS[G.turn]);
    var grid = $('qz-grid');
    grid.innerHTML = '';
    grid.style.gridTemplateColumns = 'repeat(' + G.set.cats + ', 330px)';
    grid.style.gridTemplateRows = '80px repeat(' + G.set.levels + ', 128px)';
    G.board.forEach(function (cat) {
      var h = document.createElement('div');
      h.className = 'cat';
      h.textContent = cat.name;
      grid.appendChild(h);
    });
    VALUES.slice(0, G.set.levels).forEach(function (value, row) {
      G.board.forEach(function (cat, col) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cell';
        b.style.setProperty('--i', row * G.set.cats + col);
        b.textContent = value;
        if (G.used[col + '-' + row]) {
          b.classList.add('used');
          b.textContent = '✓';
        }
        b.addEventListener('click', function () {
          if (G.used[col + '-' + row]) return;
          G.used[col + '-' + row] = true;
          openQuestion(cat.q[row], cat.name + ' · ' + value, value, cat.time || 25);
        });
        grid.appendChild(b);
      });
    });
    board(G.turn);
    screen('g-quiz');
  }

  function openQuestion(q, title, value, seconds) {
    G.mode = 'question';
    G.q = q;
    G.value = value;
    G.shown = false;
    G.picks = [null, null, null];
    G.time = seconds;
    G.running = true;
    G.beep = 6;
    $('qs-cat').textContent = title;
    $('qs-text').textContent = q.t;
    $('qs-time').textContent = seconds;
    $('qs-time').className = 'qtimer';
    $('qs-why').textContent = '';
    $('qs-why').classList.remove('on');
    $('qs-btn').textContent = 'Показать ответ';
    var opts = $('qs-options');
    opts.className = 'options';
    opts.innerHTML = '';
    q.o.forEach(function (text, i) {
      var d = document.createElement('div');
      d.className = 'opt';
      d.style.setProperty('--i', i);
      d.innerHTML = '<em>' + LETTERS[i] + '</em><span></span>';
      d.querySelector('span').textContent = text;
      opts.appendChild(d);
    });
    var rows = $('qs-teams');
    rows.innerHTML = '';
    TEAMS.forEach(function (team) {
      var wrap = document.createElement('div');
      wrap.className = 'pick';
      wrap.style.setProperty('--c', COLORS[team]);
      wrap.innerHTML = '<span></span><div></div>';
      wrap.querySelector('span').textContent = G.names[team];
      q.o.map(function (_, i) { return LETTERS[i]; }).concat('—').forEach(function (letter, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = letter;
        b.addEventListener('click', function () {
          if (G.shown) return;
          G.picks[team] = i < q.o.length ? i : -1;
          wrap.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
        });
        wrap.querySelector('div').appendChild(b);
      });
      rows.appendChild(wrap);
    });
    board(G.turn);
    screen('g-question');
    sounds.open();
  }

  function reveal() {
    if (G.picks.indexOf(null) >= 0) { Deck.shake($('qs-teams')); return; }
    G.shown = true;
    G.running = false;
    var gained = [0, 0, 0];
    TEAMS.forEach(function (team) {
      var ok = G.picks[team] === G.q.r;
      var before = G.scores[team];
      if (ok) G.scores[team] = before + G.value;
      gained[team] = G.scores[team] - before;
      $('qs-teams').children[team].classList.add(ok ? 'right' : 'wrong');
    });
    Array.prototype.forEach.call($('qs-options').children, function (d, i) {
      d.classList.add(i === G.q.r ? 'right' : 'wrong');
    });
    $('qs-why').textContent = G.q.w;
    $('qs-why').classList.add('on');
    $('qs-btn').textContent = 'К доске';
    board(-1, gained);
    if (gained.some(function (v) { return v > 0; })) sounds.good();
    else sounds.bad();
  }

  function questionButton() {
    if (!G.shown) { reveal(); return; }
    G.turn = (G.turn + 1) % 3;
    showBoard();
  }

  /* ---------- final: wager, then the investigation ---------- */
  function finalIntro() {
    G.mode = '';
    G.running = false;
    G.wagers = [null, null, null];
    var box = $('wg-teams');
    box.innerHTML = '';
    TEAMS.forEach(function (team) {
      var wrap = document.createElement('div');
      wrap.className = 'pick';
      wrap.style.setProperty('--c', COLORS[team]);
      wrap.innerHTML = '<span></span><div></div>';
      wrap.querySelector('span').textContent = G.names[team];
      [200, 500, 1000].forEach(function (w) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = w;
        b.addEventListener('click', function () {
          G.wagers[team] = w;
          wrap.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
        });
        wrap.querySelector('div').appendChild(b);
      });
      box.appendChild(wrap);
    });
    board(-1);
    screen('g-wager');
  }

  function clockText(sec) { return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }

  function openCase() {
    G.mode = 'case';
    G.time = G.set.caseTime;
    G.running = true;
    G.beep = 6;
    G.picks = [[null, null], [null, null], [null, null]];
    $('cs-time').textContent = clockText(G.time);
    $('cs-time').className = 'qtimer';
    var rows = $('cs-teams');
    rows.innerHTML = '';
    TEAMS.forEach(function (team) {
      var wrap = document.createElement('div');
      wrap.className = 'pick case-pick';
      wrap.style.setProperty('--c', COLORS[team]);
      wrap.innerHTML = '<span></span><div><i>Кто?</i></div><div><i>Решение</i></div>';
      wrap.querySelector('span').textContent = G.names[team] + ' · ставка ' + G.wagers[team];
      [SUSPECTS, DECISIONS].forEach(function (list, part) {
        var line = wrap.querySelectorAll('div')[part];
        list.forEach(function (text, i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = text;
          b.addEventListener('click', function () {
            G.picks[team][part] = i;
            line.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
          });
          line.appendChild(b);
        });
      });
      rows.appendChild(wrap);
    });
    board(-1);
    screen('g-case');
    sounds.open();
  }

  function revealCase() {
    var missing = G.picks.some(function (p) { return p[0] === null || p[1] === null; });
    if (missing) { Deck.shake($('cs-teams')); return; }
    G.mode = '';
    G.running = false;
    G.defence = -1;
    var gained = [0, 0, 0];
    var rows = $('rv-teams');
    rows.innerHTML = '';
    TEAMS.forEach(function (team) {
      var found = G.picks[team][0] === THIEF, wise = G.picks[team][1] === BEST;
      var before = G.scores[team];
      G.scores[team] = Math.max(0, before + (found ? G.wagers[team] : -G.wagers[team]));
      if (wise) G.scores[team] += DECISION_POINTS;
      gained[team] = G.scores[team] - before;
      var wrap = document.createElement('div');
      wrap.className = 'pick ' + (found ? 'right' : 'wrong');
      wrap.style.setProperty('--c', COLORS[team]);
      wrap.innerHTML = '<span></span><p></p><button type="button">Лучшая защита +' + DEFENCE_POINTS + '</button>';
      wrap.querySelector('span').textContent = G.names[team];
      wrap.querySelector('p').textContent = (found ? '✓ нашли, +' : '✗ не тот, −') + G.wagers[team] +
        ' · решение ' + DECISIONS[G.picks[team][1]] + (wise ? ' ✓ +' + DECISION_POINTS : '');
      wrap.querySelector('button').addEventListener('click', function () { giveDefence(team); });
      rows.appendChild(wrap);
    });
    board(-1, gained);
    screen('g-reveal');
    if (gained.some(function (v) { return v > 0; })) sounds.win();
    else sounds.bad();
  }

  /* the audience liked one defence best: one bonus, it can be moved or taken back */
  function giveDefence(team) {
    if (G.defence >= 0) G.scores[G.defence] = Math.max(0, G.scores[G.defence] - DEFENCE_POINTS);
    G.defence = G.defence === team ? -1 : team;
    if (G.defence >= 0) G.scores[G.defence] += DEFENCE_POINTS;
    Array.prototype.forEach.call($('rv-teams').children, function (wrap, i) {
      wrap.querySelector('button').classList.toggle('on', i === G.defence);
    });
    board(G.defence);
    if (G.defence >= 0) sounds.good();
  }

  /* ---------- the end ---------- */
  function confetti() {
    var stage = $('stage');
    var colors = ['#2fe0b0', '#ff7d5c', '#ffc14d', '#b09bff', '#4cc9f0', '#ffd76a'];
    for (var i = 0; i < 160; i++) {
      var c = document.createElement('i');
      c.className = 'confetti';
      c.style.left = Math.random() * 1580 + 'px';
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = 2.2 + Math.random() * 2.4 + 's';
      c.style.animationDelay = Math.random() * 1.4 + 's';
      stage.appendChild(c);
      setTimeout(function (el) { el.remove(); }, 6500, c);
    }
  }

  function finish() {
    G.mode = '';
    G.running = false;
    var order = TEAMS.slice().sort(function (a, b) { return G.scores[b] - G.scores[a]; });
    var place = {};
    order.forEach(function (team, i) {
      place[team] = i && G.scores[team] === G.scores[order[i - 1]] ? place[order[i - 1]] : i + 1;
    });
    var winners = order.filter(function (t) { return place[t] === 1; });
    $('e-win').textContent = winners.length === 1 ? 'Побеждают «' + G.names[winners[0]] + '»!'
      : (winners.length === 3 ? 'Ничья трех команд!' : 'Две команды делят победу!');
    var box = $('e-podium');
    box.innerHTML = '';
    [order[1], order[0], order[2]].forEach(function (team, i) {
      var d = document.createElement('div');
      d.className = 'step place' + place[team];
      d.style.setProperty('--c', COLORS[team]);
      d.style.setProperty('--d', [2, 4, 0][i]);
      d.innerHTML = '<span></span><b></b><div>' + place[team] + '</div>';
      d.querySelector('span').textContent = G.names[team];
      d.querySelector('b').textContent = G.scores[team];
      box.appendChild(d);
    });
    screen('g-end');
    sounds.win();
    confetti();
  }

  /* ---------- clocks ---------- */
  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (G && G.running && Deck.current() === 's-game' && !$('gloss').classList.contains('on')) {
      G.time = Math.max(0, G.time - dt);
      if (G.mode === 'conveyor') {
        G.pos += dt / travel();
        if (G.time <= 0) { hud(); conveyorEnd(); }
        else if (G.pos >= 1) answer(-1);
        else { moveCrate(); hud(); }
      } else if (G.mode === 'build') {
        if (G.time <= 0) { buildHud(); builderEnd(); }
        else buildHud();
      } else if (G.mode === 'question') {
        var left = Math.ceil(G.time);
        $('qs-time').textContent = left || 'Время!';
        if (left <= 5) $('qs-time').classList.add('hurry');
        if (left && left < G.beep) { G.beep = left; sounds.tick(); }
        if (!left) { G.running = false; sounds.end(); }
      } else if (G.mode === 'case') {
        var sec = Math.ceil(G.time);
        $('cs-time').textContent = sec ? clockText(sec) : 'Время!';
        if (sec <= 15) $('cs-time').classList.add('hurry');
        if (sec && sec < G.beep) { G.beep = sec; sounds.tick(); }
        if (!sec) { G.running = false; sounds.end(); }
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- buttons ---------- */
  function startAt(round) {
    newGame();
    if (round === 1) (first === 'build' ? builderIntro : conveyorIntro)(0);
    else if (round === 2) quizIntro();
    else finalIntro();
  }
  $('g-start').addEventListener('click', function () { startAt(1); });
  document.querySelectorAll('.round').forEach(function (b) {
    b.addEventListener('click', function () { startAt(+b.dataset.round); });
  });
  $('rd-go').addEventListener('click', function () { G.go(); });
  $('qz-final').addEventListener('click', finalIntro);
  $('qs-btn').addEventListener('click', questionButton);
  $('wg-go').addEventListener('click', function () {
    if (G.wagers.indexOf(null) >= 0) { Deck.shake($('wg-teams')); return; }
    openCase();
  });
  $('cs-btn').addEventListener('click', revealCase);
  $('rv-btn').addEventListener('click', finish);

  function describeRounds() {
    var set = LENGTHS[len];
    var build = first === 'build';
    $('t-r1').textContent = build ? 'Конструктор проводок' : 'Конвейер затрат';
    $('d-r1').textContent = 'каждая команда ' + (build ? set.build + ' секунд собирает Дт и Кт из карточек счетов' : set.round + ' секунд сортирует расходы по видам и счетам');
    $('d-r2').textContent = set.cats * set.levels + ' вопросов, отвечают сразу все три команды';
  }
  document.querySelectorAll('#g-lengths button').forEach(function (b) {
    b.addEventListener('click', function () {
      len = b.dataset.len;
      document.querySelectorAll('#g-lengths button').forEach(function (x) { x.classList.toggle('on', x === b); });
      describeRounds();
    });
  });
  document.querySelectorAll('#g-first button').forEach(function (b) {
    b.addEventListener('click', function () {
      first = b.dataset.first;
      document.querySelectorAll('#g-first button').forEach(function (x) { x.classList.toggle('on', x === b); });
      describeRounds();
    });
  });
  describeRounds();
  $('g-again').addEventListener('click', function () { G = null; screen('g-intro'); });
  $('g-sound').addEventListener('click', function () {
    soundOn = !soundOn;
    $('g-sound').textContent = soundOn ? 'Звук: вкл.' : 'Звук: выкл.';
  });
  binButtons.forEach(function (b) {
    b.addEventListener('click', function () { answer(+b.dataset.bin); });
  });
  document.addEventListener('keydown', function (e) {
    if (Deck.current() !== 's-game' || e.target.tagName === 'INPUT' || e.repeat) return;
    var n = ['1', '2', '3', '4'].indexOf(e.key);
    if (n >= 0) answer(n);
  });

  window.Game = { state: function () { return G; }, answer: answer, board: BOARD, place: place, entries: ENTRIES };
})();
