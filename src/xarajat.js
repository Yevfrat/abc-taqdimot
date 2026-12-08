/* slides about the kinds of costs: fixed and variable, questions */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var fmt = Deck.fmt;
  var NS = 'http://www.w3.org/2000/svg';

  /* ---------- fixed and variable costs: chart of cost per one mug ---------- */
  var FIXED = 6000000, VAR = 3000, QMIN = 200, QMAX = 2000, YMAX = 35000;
  var X0 = 86, X1 = 836, Y0 = 466, Y1 = 22;
  var svg = $('fv-svg'), range = $('fv-range');
  var x = function (q) { return X0 + (q - QMIN) / (QMAX - QMIN) * (X1 - X0); };
  var y = function (v) { return Y0 - v / YMAX * (Y0 - Y1); };

  function el(name, attrs, text, parent) {
    var e = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text !== undefined) e.textContent = text;
    (parent || svg).appendChild(e);
    return e;
  }

  [0, 10000, 20000, 30000].forEach(function (v) {
    el('line', { x1: X0, x2: X1, y1: y(v), y2: y(v), 'class': 'grid' });
    el('text', { x: X0 - 12, y: y(v) + 6, 'text-anchor': 'end', 'class': 'axis' }, fmt(v));
  });
  [200, 500, 1000, 1500, 2000].forEach(function (q) {
    el('text', { x: x(q), y: Y0 + 30, 'text-anchor': 'middle', 'class': 'axis' }, fmt(q));
  });
  el('text', { x: X1, y: Y0 + 52, 'text-anchor': 'end', 'class': 'axis' }, 'выпуск, шт.');

  function curve(fn, color) {
    var d = '';
    for (var q = QMIN; q <= QMAX; q += 25) d += (q === QMIN ? 'M' : 'L') + x(q).toFixed(1) + ' ' + y(fn(q)).toFixed(1);
    return el('path', { d: d, 'class': 'curve', stroke: color, pathLength: 100 });
  }
  var fixedPer = function (q) { return FIXED / q; };
  var series = [
    { fn: function (q) { return FIXED / q + VAR; }, color: '#ffffff' },
    { fn: fixedPer, color: '#ffc14d' },
    { fn: function () { return VAR; }, color: '#8ee05a' }
  ];
  series.forEach(function (s) { curve(s.fn, s.color); });
  var mark = el('line', { y1: Y1, y2: Y0, 'class': 'mark' });
  series.forEach(function (s) {
    s.dot = el('circle', { r: 9, fill: s.color });
    s.label = el('text', { 'class': 'val', fill: s.color }, '');
  });

  function drawFv() {
    var q = +range.value;
    mark.setAttribute('x1', x(q));
    mark.setAttribute('x2', x(q));
    var right = q > 1500;
    series.forEach(function (s, i) {
      var v = s.fn(q);
      s.dot.setAttribute('cx', x(q));
      s.dot.setAttribute('cy', y(v));
      s.label.setAttribute('x', x(q) + (right ? -16 : 16));
      /* the variable cost sits below its line, so it never collides with the fixed one */
      s.label.setAttribute('y', y(v) + (i === 2 ? 28 : -12));
      s.label.setAttribute('text-anchor', right ? 'end' : 'start');
      s.label.textContent = fmt(v);
    });
    $('fv-q').textContent = fmt(q) + ' шт.';
    $('fv-fix').textContent = fmt(FIXED / q);
    $('fv-var').textContent = fmt(VAR * q);
  }
  range.addEventListener('input', drawFv);
  drawFv();

  /* ---------- questions that may be asked ---------- */
  var flips = document.querySelectorAll('.flip');
  flips.forEach(function (f) {
    f.addEventListener('click', function () { f.classList.toggle('on'); });
  });
  Deck.slide('s-faq', {
    leave: function () { flips.forEach(function (f) { f.classList.remove('on'); }); }
  });
})();
