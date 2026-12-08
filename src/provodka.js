/* accounting entries: one month of the mug workshop, and a reference of the accounts */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var NS = 'http://www.w3.org/2000/svg';
  var fmt = Deck.fmt;

  /* codes, names and types follow the chart of accounts of НСБУ № 21 */
  var TYPES = {
    'А': { name: 'актив', what: 'Имущество и деньги. Растет по Дт, уменьшается по Кт.', c: 'var(--pack)', left: 'остаток' },
    'П': { name: 'пассив', what: 'Наши долги. Растет по Кт, уменьшается по Дт.', c: 'var(--setup)', left: 'долг' },
    'КА': { name: 'контрактив', what: 'Накопленный износ. Растет по Кт и уменьшает стоимость станков.', c: 'var(--check)', left: 'накоплено' },
    'Т': { name: 'транзитный', what: 'Копит доходы или расходы и в конце периода закрывается на 9910.', c: 'var(--b)', left: 'записано' }
  };

  var ACC = {
    '5010': { short: 'Касса', full: 'Денежные средства в национальной валюте', type: 'А', x: 8, y: 232,
      dt: 'деньги пришли в кассу', kt: 'деньги выдали из кассы' },
    '5110': { short: 'Расчетный счет', full: 'Расчетный счет', type: 'А', x: 8, y: 20, open: 30000000,
      dt: 'деньги поступили в банк', kt: 'деньги списаны со счета' },
    '4010': { short: 'Покупатели', full: 'Счета к получению от покупателей и заказчиков', type: 'А',
      dt: 'покупатель стал нам должен', kt: 'покупатель заплатил',
      examples: [['Дт 4010 Кт 9010', 'отгрузили кружки покупателю'], ['Дт 5110 Кт 4010', 'получили оплату на расчетный счет']] },
    '6010': { short: 'Поставщики', full: 'Счета к оплате поставщикам и подрядчикам', type: 'П', x: 262, y: 20,
      dt: 'мы заплатили поставщику', kt: 'появился долг поставщику' },
    '6710': { short: 'Зарплата', full: 'Расчеты с персоналом по оплате труда', type: 'П', x: 262, y: 232,
      dt: 'зарплату выдали', kt: 'зарплату начислили' },
    '1010': { short: 'Материалы', full: 'Сырье и материалы', type: 'А', x: 520, y: 20,
      dt: 'материалы пришли на склад', kt: 'материалы отпустили со склада' },
    '2010': { short: 'Производство', full: 'Основное производство', type: 'А', x: 520, y: 232,
      dt: 'затраты на изготовление', kt: 'себестоимость готовой продукции' },
    '2510': { short: 'Расходы цеха', full: 'Общепроизводственные расходы', type: 'А', x: 520, y: 444,
      dt: 'расходы цеха собрали', kt: 'распределили на продукцию' },
    '2810': { short: 'Готовые кружки', full: 'Готовая продукция на складе', type: 'А', x: 774, y: 232,
      dt: 'продукция пришла на склад', kt: 'продукцию продали' },
    '0230': { short: 'Износ станков', full: 'Износ машин и оборудования', type: 'КА', x: 262, y: 444,
      dt: 'износ списали, когда станок выбыл', kt: 'начислили износ' },
    '9010': { short: 'Выручка', full: 'Доходы от реализации готовой продукции', type: 'Т',
      dt: 'закрытие на 9910', kt: 'выручка от продажи',
      examples: [['Дт 4010 Кт 9010', 'продали кружки покупателю'], ['Дт 9010 Кт 9910', 'в конце периода: выручка в результат']] },
    '9110': { short: 'Себестоимость продаж', node: 'Продано', full: 'Себестоимость реализованной готовой продукции', type: 'Т', x: 774, y: 444,
      dt: 'себестоимость проданного', kt: 'закрытие на 9910' },
    '9410': { short: 'Расходы продаж', full: 'Расходы по реализации', type: 'Т',
      dt: 'реклама, доставка, продавец', kt: 'закрытие на 9910',
      examples: [['Дт 9410 Кт 6010', 'услуги рекламы от поставщика'], ['Дт 9910 Кт 9410', 'в конце периода: расход в результат']] },
    '9420': { short: 'Расходы офиса', full: 'Административные расходы', type: 'Т',
      dt: 'директор, бухгалтер, офис', kt: 'закрытие на 9910',
      examples: [['Дт 9420 Кт 6710', 'начислили зарплату директору'], ['Дт 9910 Кт 9420', 'в конце периода: расход в результат']] },
    '9910': { short: 'Результат', full: 'Конечный финансовый результат', type: 'Т',
      what: 'Сюда в конце периода переносят доходы и расходы. Разница — прибыль или убыток.',
      dt: 'себестоимость и расходы периода', kt: 'доходы',
      examples: [['Дт 9010 Кт 9910', 'перенесли выручку'], ['Дт 9910 Кт 9110', 'перенесли себестоимость'], ['Дт 9910 Кт 9410, 9420', 'перенесли расходы периода']] }
  };

  var OPS = [
    { tag: 'Банк → касса', dt: '5010', kt: [['5110', 10000000]], title: 'Сняли деньги из банка в кассу',
      why: 'Чтобы выдать зарплату наличными. Денег столько же, они только переехали.' },
    { tag: 'Купили глину', dt: '1010', kt: [['6010', 7000000]], title: 'Купили глину и глазурь',
      why: 'Материалы уже на складе, а деньги еще не отданы: появился долг поставщику.' },
    { tag: 'Глину в цех', dt: '2010', kt: [['1010', 7000000]], title: 'Отдали материалы гончарам',
      why: 'Это прямые затраты: видно, на какие кружки ушла глина.' },
    { tag: 'Начислили гончарам', dt: '2010', kt: [['6710', 5000000]], title: 'Начислили зарплату гончарам',
      why: 'Тоже прямые затраты. Деньги еще не выданы: это наш долг работникам.' },
    { tag: 'Расходы цеха', dt: '2510', kt: [['6710', 5000000], ['6010', 3000000], ['0230', 2000000]], title: 'Собрали расходы цеха',
      why: 'Наладчик и контролер, электричество, износ станков. Это накладные расходы.' },
    { tag: 'Выдали зарплату', dt: '6710', kt: [['5010', 10000000]], title: 'Выдали зарплату из кассы',
      why: 'Долг перед работниками закрыт. Налоги не показаны, чтобы не усложнять.' },
    { tag: 'Накладные → кружки', dt: '2010', kt: [['2510', 10000000]], title: 'Распределили расходы цеха', split: 'abc',
      why: 'Проводка одна при любом методе. ABC меняет аналитику счета 2010: кому сколько.' },
    { tag: 'Выпуск', dt: '2810', kt: [['2010', 22000000]], title: 'Кружки готовы: отправили на склад', split: 'unit',
      why: 'Отсюда 51 000 за кружку B.' },
    { tag: 'Продажа', dt: '9110', kt: [['2810', 22000000]], title: 'Продали и списали себестоимость',
      why: 'Выручку записывают отдельно: Дт 4010 Кт 9010.' }
  ];

  var SPLITS = {
    abc: [['Аналитика 2010', 'поровну', 'по ABC'], ['Кружка A', '8 000 000', '2 200 000'], ['Кружка B', '2 000 000', '7 800 000'], ['Всего', '10 000 000', '10 000 000']],
    unit: [['По методу ABC', 'A · 800 шт.', 'B · 200 шт.'], ['прямые', '9 600 000', '2 400 000'], ['накладные', '2 200 000', '7 800 000'], ['себестоимость', '11 800 000', '10 200 000'], ['на 1 кружку', '14 750', '51 000']]
  };

  /* the game uses the same names */
  Deck.accounts = ACC;

  var amount = function (op) { return op.kt.reduce(function (s, leg) { return s + leg[1]; }, 0); };

  /* balances after the first n operations: debit raises assets, credit raises debts and wear */
  function balances(n) {
    var bal = {};
    Object.keys(ACC).forEach(function (code) { bal[code] = ACC[code].open || 0; });
    var sign = function (code) { return ACC[code].type === 'П' || ACC[code].type === 'КА' ? -1 : 1; };
    OPS.slice(0, n).forEach(function (op) {
      bal[op.dt] += sign(op.dt) * amount(op);
      op.kt.forEach(function (leg) { bal[leg[0]] -= sign(leg[0]) * leg[1]; });
    });
    return bal;
  }

  function effect(code, side) {
    var t = ACC[code].type;
    if (t === 'А') return side === 'dt' ? ['стало больше', '▲'] : ['стало меньше', '▼'];
    if (t === 'П') return side === 'dt' ? ['долг уменьшился', '▼'] : ['долг вырос', '▲'];
    if (t === 'КА') return ['износ накоплен', '▲'];
    return ['расход записан', '▲'];
  }

  function html(tag, cls, text, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function badge(type, parent, long) {
    var b = html('i', 'tb', long ? type + ' · ' + TYPES[type].name : type, parent);
    b.style.setProperty('--c', TYPES[type].c);
    return b;
  }

  /* ---------- the map of accounts ---------- */
  var svg = $('post-svg');
  function el(name, attrs, text, parent) {
    var e = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) e.textContent = text;
    (parent || svg).appendChild(e);
    return e;
  }

  var defs = el('defs', {});
  var marker = el('marker', { id: 'post-arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 3.2, markerHeight: 3.2, orient: 'auto' }, undefined, defs);
  el('path', { d: 'M0 0L10 5L0 10z', fill: '#ffd76a' }, undefined, marker);

  /* each line runs from the credited account to the debited one */
  var LINES = {
    '5110>5010': 'M97 148V232',
    '6010>1010': 'M440 84H520',
    '1010>2010': 'M609 148V232',
    '6710>2010': 'M440 296H520',
    '6710>2510': 'M440 334C490 350 470 480 520 492',
    '6010>2510': 'M440 122C500 160 462 430 520 466',
    '0230>2510': 'M440 520H520',
    '5010>6710': 'M186 296H262',
    '2510>2010': 'M609 444V360',
    '2010>2810': 'M698 296H774',
    '2810>9110': 'M863 360V444'
  };
  var lines = {}, nodes = {};
  Object.keys(LINES).forEach(function (key) {
    lines[key] = el('path', { d: LINES[key], 'class': 'pe' });
  });
  var coins = [];
  var coinLayer = el('g', {});

  Object.keys(ACC).forEach(function (code) {
    var a = ACC[code];
    if (a.x === undefined) return;
    var g = el('g', { 'class': 'pn', transform: 'translate(' + a.x + ' ' + a.y + ')' });
    el('rect', { width: 178, height: 128, rx: 18, 'class': 'box' }, undefined, g);
    el('text', { x: 14, y: 36, 'class': 'code' }, code, g);
    var type = el('g', { 'class': 'ty', style: '--c:' + TYPES[a.type].c }, undefined, g);
    el('rect', { x: 134, y: 12, width: 32, height: 26, rx: 8 }, undefined, type);
    el('text', { x: 150, y: 31, 'text-anchor': 'middle' }, a.type, type);
    el('text', { x: 14, y: 62, 'class': 'nm' }, a.node || a.short, g);
    el('text', { x: 14, y: 90, 'class': 'lb' }, TYPES[a.type].left, g);
    var value = el('text', { x: 14, y: 115, 'class': 'bal' }, '0', g);
    var mark = el('g', { 'class': 'side' }, undefined, g);
    el('rect', { x: 122, y: -13, width: 46, height: 28, rx: 9 }, undefined, mark);
    var side = el('text', { x: 145, y: 7, 'text-anchor': 'middle' }, '', mark);
    nodes[code] = { g: g, value: value, side: side };
  });

  var legend = el('g', { 'class': 'plg', transform: 'translate(774 20)' });
  el('rect', { width: 178, height: 128, rx: 18 }, undefined, legend);
  el('text', { x: 89, y: 38, 'text-anchor': 'middle', 'class': 'k' }, 'Кт — откуда', legend);
  el('text', { x: 89, y: 75, 'text-anchor': 'middle', 'class': 'arrow' }, '↓', legend);
  el('text', { x: 89, y: 110, 'text-anchor': 'middle', 'class': 'd' }, 'Дт — куда', legend);

  var strip = $('post-strip');
  OPS.forEach(function (op, i) {
    var b = html('button', 'pstep', undefined, strip);
    b.type = 'button';
    html('em', '', i + 1, b);
    html('span', '', op.tag, b);
    b.addEventListener('click', function () { Deck.setStep(i + 1); });
  });

  /* ---------- the card that explains the current operation ---------- */
  var card = $('post-card');
  var current = 0;

  function entryLine(op, parent) {
    var line = html('div', 'eq-line', undefined, parent);
    html('b', 'dt', 'Дт ' + op.dt, line);
    html('b', 'kt', 'Кт ' + op.kt.map(function (leg) { return leg[0]; }).join(', '), line);
    if (op.kt.length > 1) line.classList.add('many');
  }

  function intro() {
    html('div', 'pk', 'Как читать проводку', card);
    var line = html('div', 'eq-line', undefined, card);
    html('b', 'dt', 'Дт — куда', line);
    html('b', 'kt', 'Кт — откуда', line);
    html('p', 'pw', 'Каждая операция записывается дважды: по дебету одного счета и по кредиту другого, на одну и ту же сумму.', card);
    Object.keys(TYPES).forEach(function (t) {
      var row = html('div', 'ptype', undefined, card);
      badge(t, row);
      var box = html('div', '', undefined, row);
      html('b', '', TYPES[t].name, box);
      html('span', '', TYPES[t].what, box);
    });
  }

  function explain(n) {
    var op = OPS[n - 1];
    html('div', 'pk', 'Операция ' + n + ' из ' + OPS.length, card);
    entryLine(op, card);
    html('h3', 'pt', op.title, card);
    var sum = html('div', 'psum', fmt(amount(op)), card);
    html('small', '', ' сум', sum);
    var list = html('div', 'peffects', undefined, card);
    [[op.dt, 'dt', amount(op)]].concat(op.kt.map(function (leg) { return [leg[0], 'kt', leg[1]]; })).forEach(function (leg) {
      var code = leg[0], side = leg[1], e = effect(code, side);
      var row = html('div', 'peffect ' + side, undefined, list);
      html('em', '', code, row);
      var box = html('div', '', undefined, row);
      html('b', '', ACC[code].full, box);
      html('span', '', TYPES[ACC[code].type].name + ' · ' + e[0], box);
      html('i', '', e[1] + ' ' + fmt(leg[2]), row);
    });
    /* the tables need the room, so they replace the account rows */
    if (op.split) {
      list.remove();
      var table = html('table', 'psplit ' + op.split, undefined, card);
      SPLITS[op.split].forEach(function (cells, r) {
        var tr = html('tr', '', undefined, table);
        cells.forEach(function (text) { html(r ? 'td' : 'th', '', text, tr); });
      });
    }
    html('p', 'pw', op.why, card);
  }

  function show(n) {
    current = n;
    var op = OPS[n - 1];
    var bal = balances(n);
    var seen = {};
    OPS.slice(0, n).forEach(function (o) {
      seen[o.dt] = true;
      o.kt.forEach(function (leg) { seen[leg[0]] = true; });
    });
    Object.keys(nodes).forEach(function (code) {
      var node = nodes[code];
      var dt = !!op && op.dt === code;
      var kt = !!op && op.kt.some(function (leg) { return leg[0] === code; });
      var text = fmt(bal[code]);
      var changed = node.value.textContent !== text;
      node.value.textContent = text;
      node.side.textContent = dt ? 'Дт' : (kt ? 'Кт' : '');
      node.g.setAttribute('class', 'pn' + (dt ? ' is-dt' : '') + (kt ? ' is-kt' : '') + (n && !seen[code] ? ' off' : ''));
      if (changed && (dt || kt)) {
        node.value.classList.remove('bump');
        void node.value.getBoundingClientRect();
        node.value.classList.add('bump');
      }
    });

    var now = op ? op.kt.map(function (leg) { return leg[0] + '>' + op.dt; }) : [];
    var done = {};
    OPS.slice(0, Math.max(0, n - 1)).forEach(function (o) {
      o.kt.forEach(function (leg) { done[leg[0] + '>' + o.dt] = true; });
    });
    Object.keys(lines).forEach(function (key) {
      lines[key].setAttribute('class', 'pe' + (now.indexOf(key) >= 0 ? ' now' : (done[key] ? ' done' : '')));
    });

    coinLayer.textContent = '';
    coins = [];
    now.forEach(function (key) {
      var path = lines[key];
      for (var i = 0; i < 3; i++) {
        coins.push({ path: path, length: path.getTotalLength(), shift: i / 3, el: el('circle', { r: 7, 'class': 'pc' }, undefined, coinLayer) });
      }
    });
    move(performance.now());

    card.textContent = '';
    if (op) explain(n);
    else intro();
    card.classList.remove('flash');
    void card.offsetWidth;
    card.classList.add('flash');

    Array.prototype.forEach.call(strip.children, function (b, i) {
      b.classList.toggle('on', i < n);
      b.classList.toggle('hot', i === n - 1);
    });
  }

  function move(now) {
    coins.forEach(function (c) {
      var p = c.path.getPointAtLength(((now / 1300 + c.shift) % 1) * c.length);
      c.el.setAttribute('cx', p.x);
      c.el.setAttribute('cy', p.y);
    });
  }
  (function loop(now) {
    if (coins.length && Deck.current() === 's-post') move(now || performance.now());
    requestAnimationFrame(loop);
  })();

  Deck.slide('s-post', { step: show });

  /* ---------- reference: every account and its T-account ---------- */
  var GROUPS = [
    ['Деньги и расчеты', ['5010', '5110', '4010', '6010', '6710']],
    ['Запасы, производство, износ', ['1010', '2010', '2510', '2810', '0230']],
    ['Доходы, расходы, результат', ['9010', '9110', '9410', '9420', '9910']]
  ];
  var list = $('ta-list'), view = $('ta-view'), chips = {};
  var picked = '2010';
  GROUPS.forEach(function (group) {
    html('div', 'ta-group', group[0], list);
    var row = html('div', 'ta-row', undefined, list);
    group[1].forEach(function (code) {
      var b = html('button', 'ta-chip', undefined, row);
      b.type = 'button';
      html('b', '', code, b);
      badge(ACC[code].type, b);
      html('span', '', ACC[code].short, b);
      b.addEventListener('click', function () { pick(code); });
      chips[code] = b;
    });
  });

  function column(title, hint, rows, cls, parent) {
    var col = html('div', 'ta-col ' + cls, undefined, parent);
    html('h4', '', title, col);
    html('p', '', hint, col);
    rows.forEach(function (r) {
      var line = html('div', 'ta-line', undefined, col);
      html('span', '', r[0], line);
      html('b', '', fmt(r[1]), line);
    });
    return col;
  }

  function pick(code) {
    picked = code;
    var a = ACC[code];
    Object.keys(chips).forEach(function (k) { chips[k].classList.toggle('on', k === code); });
    view.textContent = '';
    var head = html('div', 'ta-head', undefined, view);
    html('em', '', code, head);
    var name = html('div', '', undefined, head);
    html('h3', '', a.full, name);
    badge(a.type, name, true);
    html('p', 'pw', a.what || TYPES[a.type].what, view);

    var debit = [], credit = [];
    OPS.forEach(function (op, i) {
      var codes = op.kt.map(function (leg) { return leg[0]; });
      if (op.dt === code) debit.push([(i + 1) + '. из ' + codes.join(', '), amount(op)]);
      op.kt.forEach(function (leg) {
        if (leg[0] === code) credit.push([(i + 1) + '. на ' + op.dt, leg[1]]);
      });
    });
    var table = html('div', 'ta-t', undefined, view);
    column('Дт', a.dt, debit, 'dt', table);
    column('Кт', a.kt, credit, 'kt', table);

    if (a.examples) {
      var box = html('div', 'ta-examples', undefined, view);
      html('div', 'ta-group', 'Примеры проводок', box);
      a.examples.forEach(function (x) {
        var line = html('div', '', undefined, box);
        html('code', '', x[0], line);
        html('span', '', x[1], line);
      });
      return;
    }
    var sum = function (rows) { return rows.reduce(function (s, r) { return s + r[1]; }, 0); };
    var total = html('div', 'ta-total', undefined, view);
    [['Начало месяца', a.open || 0], ['Оборот по Дт', sum(debit)], ['Оборот по Кт', sum(credit)], ['Конец месяца: ' + TYPES[a.type].left, balances(OPS.length)[code]]].forEach(function (x) {
      var cell = html('div', '', undefined, total);
      html('span', '', x[0], cell);
      html('b', '', fmt(x[1]), cell);
    });
  }
  pick(picked);

  /* from the map straight to the account that was just debited, and back with «К докладу» */
  $('post-all').addEventListener('click', function () {
    var code = current ? OPS[current - 1].dt : '2010';
    var all = Array.prototype.slice.call(document.querySelectorAll('.slide'));
    Deck.go(all.indexOf($('s-accounts')));
    pick(code);
  });
})();
