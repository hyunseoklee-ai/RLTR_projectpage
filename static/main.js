/* RLTR project page: method animation and charts. Plain script, no dependencies. */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css = getComputedStyle(document.documentElement);
  var COLOR = {
    rltr: css.getPropertyValue('--rltr').trim() || '#008a5e',
    rlvr: css.getPropertyValue('--rlvr').trim() || '#257de0',
    base: css.getPropertyValue('--base').trim() || '#8a8f98'
  };

  /* ───────────── Data (all values from the paper) ───────────── */

  var METRICS = ['Acc.', 'Maj@4', 'Maj@16', 'Maj@64'];
  var MAIN = [
    { name: 'MATH-500', note: 'in-distribution',
      base: [71.0, 78.0, 81.2, 82.6], rlvr: [76.2, 78.2, 80.2, 82.2], rltr: [77.0, 79.0, 83.8, 84.2] },
    { name: 'GSM8K', note: 'out-of-distribution',
      base: [89.1, 91.5, 92.7, 93.3], rlvr: [89.4, 90.9, 92.5, 92.9], rltr: [92.0, 93.4, 94.0, 94.2] },
    { name: 'AIME2024', note: 'hard',
      base: [9.8, 10.0, 13.3, 16.7], rlvr: [11.6, 14.4, 17.8, 18.9], rltr: [14.8, 18.9, 20.0, 21.1] },
    { name: 'AMC23', note: 'hard',
      base: [46.2, 51.7, 59.2, 60.8], rlvr: [52.8, 55.8, 62.5, 61.7], rltr: [53.5, 59.2, 66.7, 67.5] }
  ];

  var STEPS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150];
  var DYN = [
    { name: 'Average accuracy', annotate: true,
      rlvr: [73.0, 73.7, 74.3, 74.4, 75.2, 75.1, 75.7, 75.8, 75.7, 76.2, 76.0, 75.9, 75.9, 76.2, 76.2],
      rltr: [72.7, 74.3, 75.2, 76.1, 76.4, 76.8, 76.5, 76.6, 76.6, 76.6, 76.5, 76.6, 77.0, 76.9, 77.0] },
    { name: 'Maj@64',
      rlvr: [81.8, 82.1, 82.4, 82.6, 81.7, 82.2, 82.4, 81.9, 82.7, 82.2, 82.5, 82.0, 81.6, 82.8, 82.0],
      rltr: [82.0, 83.4, 83.2, 83.6, 82.5, 83.6, 82.6, 82.6, 83.2, 83.4, 82.8, 83.8, 84.1, 84.6, 84.4] },
    { name: 'Transferability',
      rlvr: [64.1, 65.0, 64.1, 64.7, 65.4, 64.9, 65.5, 64.9, 65.0, 65.2, 64.9, 63.7, 63.5, 62.9, 62.5],
      rltr: [62.4, 63.8, 64.7, 65.6, 65.2, 65.3, 65.5, 65.9, 65.6, 66.1, 66.5, 66.3, 66.1, 66.3, 66.5] }
  ];

  var RATIOS = ['0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9'];
  var RATIO = {
    base: [57.4, 58.2, 58.2, 59.3, 59.3, 60.7, 61.2, 62.6, 63.2],
    rlvr: [57.8, 59.4, 60.1, 61.5, 62.5, 63.0, 63.4, 64.5, 65.5],
    rltr: [58.8, 60.4, 61.6, 62.3, 63.5, 64.3, 65.3, 66.2, 67.0]
  };

  var JUDGE = [
    { name: 'Goal clarity', win: 26, draw: 63, loss: 11 },
    { name: 'Self-verification', win: 18, draw: 72, loss: 9 },
    { name: 'Explicit state', win: 20, draw: 67, loss: 13 },
    { name: 'Overall preference', win: 37, draw: 43, loss: 20, overall: true }
  ];

  var SELF = [
    { name: 'RLTR', sub: 'separate 3B receiver', v: 21.1, color: COLOR.rltr },
    { name: 'RLVR', sub: 'no receiver', v: 18.9, color: COLOR.rlvr },
    { name: 'Self-continuation', sub: 'copy of the generator', v: 16.7, color: COLOR.base }
  ];

  /* ───────────── Small helpers ───────────── */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function fmt(v) { return v.toFixed(1); }

  function niceTicks(lo, hi, target) {
    var span = hi - lo, raw = span / target;
    var mag = Math.pow(10, Math.floor(Math.log10(raw)));
    var norm = raw / mag;
    var step = (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag;
    var first = Math.ceil(lo / step - 1e-9) * step, out = [];
    for (var v = first; v <= hi + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
    return out;
  }

  /* Play an entrance animation the first time a block scrolls into view. */
  var onceVisible = (function () {
    if (reduceMotion || !('IntersectionObserver' in window)) return function () {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('play');
        setTimeout(function () { e.target.classList.remove('play'); }, 2400);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    return function (node) { io.observe(node); };
  })();

  /* ───────────── Tooltip ───────────── */

  var tip = $('tip');
  function showTip(title, rows, x, y) {
    tip.textContent = '';
    tip.appendChild(el('div', 'tip-h', title));
    rows.forEach(function (r) {
      var row = el('div', 'tip-r');
      var key = el('i'); key.style.borderColor = r.color;
      row.appendChild(key);
      row.appendChild(el('b', null, r.value));
      row.appendChild(el('span', null, r.name));
      tip.appendChild(row);
    });
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = x + 14, top = y - h - 12;
    if (left + w > window.innerWidth - 8) left = x - w - 14;
    if (top < 8) top = y + 16;
    tip.style.left = Math.max(8, left) + 'px';
    tip.style.top = top + 'px';
  }
  function hideTip() { tip.hidden = true; }

  /* ───────────── Line chart ─────────────
     cfg: { xs: [labels], series: [{name, color, vals, em}], height, markers,
            xTitle, tipTitle(i), annotate(g) } */
  function lineChart(host, cfg) {
    host.classList.add('chart');
    var NS = 'http://www.w3.org/2000/svg';
    var active = -1;

    function render() {
      var W = host.clientWidth || 300, H = cfg.height || 200;
      var m = { l: 30, r: 40, t: 12, b: cfg.xTitle ? 40 : 24 };
      var iw = W - m.l - m.r, ih = H - m.t - m.b;
      var all = [];
      cfg.series.forEach(function (s) { all = all.concat(s.vals); });
      var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
      var pad = (hi - lo) * 0.1;
      lo -= pad; hi += pad;
      var ticks = niceTicks(lo, hi, 4);
      var n = cfg.xs.length;
      var X = function (i) { return m.l + (n === 1 ? iw / 2 : iw * i / (n - 1)); };
      var Y = function (v) { return m.t + ih * (1 - (v - lo) / (hi - lo)); };

      var s = '';
      ticks.forEach(function (t) {
        s += '<line class="gridl" x1="' + m.l + '" x2="' + (m.l + iw) + '" y1="' + Y(t) + '" y2="' + Y(t) + '"/>';
        s += '<text x="' + (m.l - 7) + '" y="' + (Y(t) + 4) + '" text-anchor="end">' + t + '</text>';
      });
      var everyX = cfg.xEvery || 1;
      cfg.xs.forEach(function (lab, i) {
        if (i % everyX !== (cfg.xOffset || 0)) return;
        s += '<text x="' + X(i) + '" y="' + (m.t + ih + 17) + '" text-anchor="middle">' + lab + '</text>';
      });
      if (cfg.xTitle) s += '<text x="' + (m.l + iw / 2) + '" y="' + (H - 4) + '" text-anchor="middle">' + cfg.xTitle + '</text>';

      s += '<line class="hair" y1="' + m.t + '" y2="' + (m.t + ih) + '"/>';

      /* draw context series first so the emphasised line sits on top */
      var order = cfg.series.slice().sort(function (a, b) { return (a.em ? 1 : 0) - (b.em ? 1 : 0); });
      order.forEach(function (sr) {
        var d = sr.vals.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('');
        s += '<path class="ln' + (sr.em ? ' em' : '') + '" pathLength="1" stroke="' + sr.color + '" d="' + d + '"/>';
      });
      if (cfg.annotate) s += cfg.annotate({ X: X, Y: Y });
      order.forEach(function (sr) {
        sr.vals.forEach(function (v, i) {
          if (!cfg.markers && i !== n - 1) return;
          s += '<circle class="pt" r="' + (sr.em ? 4.5 : 4) + '" fill="' + sr.color + '" cx="' + X(i) + '" cy="' + Y(v) + '"/>';
        });
      });

      /* end labels: value of each labelled series at the last x, nudged apart if they touch */
      var labs = cfg.series.filter(function (sr) { return sr.label !== false; }).map(function (sr) {
        return { y: Y(sr.vals[n - 1]), text: fmt(sr.vals[n - 1]), em: sr.em };
      }).sort(function (a, b) { return a.y - b.y; });
      for (var k = 1; k < labs.length; k++) if (labs[k].y - labs[k - 1].y < 13) labs[k].y = labs[k - 1].y + 13;
      labs.forEach(function (l) {
        s += '<text class="endlab' + (l.em ? '' : ' sub') + '" x="' + (X(n - 1) + 9) + '" y="' + (l.y + 4) + '">' + l.text + '</text>';
      });

      cfg.series.forEach(function (sr, j) {
        s += '<circle class="hov" data-j="' + j + '" r="5.5" fill="' + sr.color + '"/>';
      });

      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.setAttribute('height', H);
      svg.setAttribute('role', 'img');
      svg.setAttribute('tabindex', '0');
      svg.setAttribute('aria-label', cfg.aria);
      svg.innerHTML = s;
      host.textContent = '';
      host.appendChild(svg);

      function focusAt(i, clientX, clientY) {
        active = i;
        host.classList.add('hot');
        var hair = svg.querySelector('.hair');
        hair.setAttribute('x1', X(i)); hair.setAttribute('x2', X(i));
        svg.querySelectorAll('.hov').forEach(function (c) {
          var sr = cfg.series[+c.getAttribute('data-j')];
          c.setAttribute('cx', X(i)); c.setAttribute('cy', Y(sr.vals[i]));
        });
        var rows = cfg.series.slice().sort(function (a, b) { return b.vals[i] - a.vals[i]; }).map(function (sr) {
          return { color: sr.color, value: fmt(sr.vals[i]) + '%', name: sr.name };
        });
        if (clientX == null) {
          var box = svg.getBoundingClientRect();
          clientX = box.left + X(i) * box.width / W; clientY = box.top + m.t + 10;
        }
        showTip(cfg.tipTitle(i), rows, clientX, clientY);
      }
      function leave() { active = -1; host.classList.remove('hot'); hideTip(); }

      svg.addEventListener('pointermove', function (e) {
        var box = svg.getBoundingClientRect();
        var px = (e.clientX - box.left) * W / box.width;
        var i = Math.round((px - m.l) / (iw / (n - 1)));
        focusAt(Math.max(0, Math.min(n - 1, i)), e.clientX, e.clientY);
      });
      svg.addEventListener('pointerleave', leave);
      svg.addEventListener('blur', leave);
      svg.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var i = active < 0 ? n - 1 : active + (e.key === 'ArrowRight' ? 1 : -1);
        focusAt(Math.max(0, Math.min(n - 1, i)));
      });
    }

    render();
    var t;
    if ('ResizeObserver' in window) {
      var lastW = host.clientWidth;
      new ResizeObserver(function () {
        if (host.clientWidth === lastW) return;
        lastW = host.clientWidth;
        clearTimeout(t); t = setTimeout(render, 80);
      }).observe(host);
    }
    onceVisible(host);
  }

  /* ───────────── Motivation figure ───────────── */

  document.querySelectorAll('.gap-track').forEach(function (track) {
    var a = +track.getAttribute('data-from'), b = +track.getAttribute('data-to');
    var pos = function (v) { return (v - 66) / 22 * 100; };
    var line = el('span', 'seg-line grow');
    line.style.left = Math.min(pos(a), pos(b)) + '%';
    line.style.width = Math.abs(pos(b) - pos(a)) + '%';
    track.appendChild(line);
    [[a, 'dot dot-base'], [b, 'dot dot-rlvr']].forEach(function (d) {
      var dot = el('span', d[1]); dot.style.left = pos(d[0]) + '%'; track.appendChild(dot);
    });
    if (Math.abs(b - a) < 2) {
      var both = el('span', 'lab', fmt(a) + ' \u2192 ' + fmt(b));
      both.style.left = pos((a + b) / 2) + '%'; track.appendChild(both);
    } else {
      [a, b].forEach(function (v) {
        var lab = el('span', 'lab', fmt(v)); lab.style.left = pos(v) + '%'; track.appendChild(lab);
      });
    }
    onceVisible(track);
  });

  /* ───────────── Results charts ───────────── */

  var mainHost = $('mainCharts');
  MAIN.forEach(function (b) {
    var panel = el('div');
    var title = el('p', 'panel-title', b.name + ' ');
    title.appendChild(el('span', null, b.note));
    var chart = el('div');
    panel.appendChild(title); panel.appendChild(chart);
    mainHost.appendChild(panel);
    lineChart(chart, {
      xs: METRICS, height: 210, markers: true,
      aria: b.name + ': RLTR ' + b.rltr.join(', ') + '; RLVR ' + b.rlvr.join(', ') + '; base ' + b.base.join(', ') + ' for ' + METRICS.join(', '),
      tipTitle: function (i) { return b.name + ' \u00b7 ' + METRICS[i]; },
      series: [
        { name: 'RLTR', color: COLOR.rltr, vals: b.rltr, em: true },
        { name: 'RLVR', color: COLOR.rlvr, vals: b.rlvr },
        { name: 'Base', color: COLOR.base, vals: b.base, label: false }
      ]
    });
  });

  (function mainTable() {
    var table = el('table'), head = el('tr');
    ['', 'Acc.', 'Maj@4', 'Maj@16', 'Maj@64'].forEach(function (h, i) { head.appendChild(el('th', i ? 'num' : null, h)); });
    var thead = el('thead'); thead.appendChild(head); table.appendChild(thead);
    var body = el('tbody');
    MAIN.forEach(function (b) {
      var g = el('tr', 'grp'), gc = el('td', null, b.name); gc.colSpan = 5; g.appendChild(gc); body.appendChild(g);
      [['Base model', b.base], ['RLVR', b.rlvr], ['RLTR (ours)', b.rltr, 'ours']].forEach(function (r) {
        var tr = el('tr', r[2] || null); tr.appendChild(el('td', null, r[0]));
        r[1].forEach(function (v) { tr.appendChild(el('td', 'num', fmt(v))); });
        body.appendChild(tr);
      });
    });
    table.appendChild(body);
    $('mainTable').appendChild(table);
  })();

  var dynHost = $('dynCharts');
  DYN.forEach(function (d) {
    var panel = el('div');
    panel.appendChild(el('p', 'panel-title', d.name));
    var chart = el('div'); panel.appendChild(chart); dynHost.appendChild(panel);
    lineChart(chart, {
      xs: STEPS.map(String), xEvery: 5, xOffset: 4, xTitle: 'Training steps', height: 230,
      aria: d.name + ' on MATH-500 over 150 training steps. Final: RLTR ' + d.rltr[14] + ', RLVR ' + d.rlvr[14],
      tipTitle: function (i) { return d.name + ' \u00b7 step ' + STEPS[i]; },
      series: [
        { name: 'RLTR', color: COLOR.rltr, vals: d.rltr, em: true },
        { name: 'RLVR', color: COLOR.rlvr, vals: d.rlvr }
      ],
      annotate: !d.annotate ? null : function (g) {
        /* RLVR reaches 76.2 at step 100; RLTR is there at step 40. */
        var y = g.Y(76.2), x1 = g.X(9), x0 = g.X(3) + 7, yl = g.Y(75.0);
        return '<path class="ann" d="M' + x1 + ' ' + yl + 'V' + y + 'H' + (x0 + 7) + '"/>' +
          '<path class="annhead" d="M' + x0 + ' ' + y + 'l8 -4.5v9z"/>' +
          '<text class="anntext" x="' + x1 + '" y="' + (yl + 15) + '" text-anchor="middle">2.5\u00d7 fewer steps</text>';
      }
    });
  });

  /* ───────────── Analysis ───────────── */

  lineChart($('ratioChart'), {
    xs: RATIOS, xTitle: 'Truncation ratio \u03c4', height: 250, markers: true,
    aria: 'Receiver accuracy by truncation ratio. RLTR is highest at every ratio, from 58.8 at 0.1 to 67.0 at 0.9.',
    tipTitle: function (i) { return '\u03c4 = ' + RATIOS[i]; },
    series: [
      { name: 'RLTR', color: COLOR.rltr, vals: RATIO.rltr, em: true },
      { name: 'RLVR', color: COLOR.rlvr, vals: RATIO.rlvr },
      { name: 'Base', color: COLOR.base, vals: RATIO.base }
    ]
  });

  (function judge() {
    var host = $('judge');
    JUDGE.forEach(function (j) {
      var row = el('div', 'jrow' + (j.overall ? ' overall' : ''));
      row.appendChild(el('div', null, j.name));
      var bar = el('div', 'jbar');
      bar.setAttribute('role', 'img');
      bar.setAttribute('aria-label', j.name + ': RLTR better ' + j.win + '%, tie ' + j.draw + '%, RLVR better ' + j.loss + '%');
      [['win', j.win], ['draw', j.draw], ['loss', j.loss]].forEach(function (p) {
        var seg = el('span', p[0] + ' grow', p[1] + '%');
        seg.style.flex = p[1] + ' 0 0';
        bar.appendChild(seg);
      });
      row.appendChild(bar); host.appendChild(row);
    });
    onceVisible(host);
  })();

  /* Motivation: what RLVR training does to its own accuracy and to transferability. */
  (function rlvrTrend() {
    var host = $('rlvrTrend');
    if (!host) return;
    var SVGNS = 'http://www.w3.org/2000/svg', W = 120, H = 40, PAD = 5, SPAN = 3.8;
    function node(tag, attrs) {
      var n = document.createElementNS(SVGNS, tag);
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      return n;
    }
    [{ name: 'Average accuracy', vals: DYN[0].rlvr },
     { name: 'Transferability', vals: DYN[2].rlvr }].forEach(function (r) {
      var last = r.vals.length - 1, a = r.vals[0], b = r.vals[last], d = b - a;
      var mid = (Math.min.apply(null, r.vals) + Math.max.apply(null, r.vals)) / 2;
      function X(i) { return PAD + i * (W - 2 * PAD) / last; }
      function Y(v) { return H / 2 - (v - mid) / SPAN * (H - 2 * PAD); }
      var row = el('div', 'trend-row');
      var name = el('div', 'trend-name', r.name);
      name.appendChild(el('small', null, fmt(a) + ' \u2192 ' + fmt(b)));
      var svg = node('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
        'aria-label': r.name + ' under RLVR from step 10 to step 150: ' + fmt(a) + ' to ' + fmt(b) });
      svg.appendChild(node('path', { 'class': 'ln', pathLength: 1,
        d: r.vals.map(function (v, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); }).join('') }));
      svg.appendChild(node('circle', { 'class': 'pt pt0', cx: X(0), cy: Y(a), r: 3 }));
      svg.appendChild(node('circle', { 'class': 'pt', cx: X(last), cy: Y(b), r: 3.5 }));
      var delta = el('b', 'trend-delta grow-late' + (d < 0 ? ' down' : ''), (d < 0 ? '\u2212' : '+') + fmt(Math.abs(d)) + ' pp');
      row.appendChild(name); row.appendChild(svg); row.appendChild(delta);
      host.appendChild(row);
    });
    onceVisible(host);
  })();

  (function selfBars() {
    var host = $('selfBars');
    SELF.forEach(function (r) {
      var row = el('div', 'hrow');
      var name = el('div', null, r.name); name.appendChild(el('small', null, r.sub));
      var track = el('div', 'htrack');
      var bar = el('i', 'grow'); bar.style.width = (r.v / 25 * 100) + '%'; bar.style.background = r.color;
      track.appendChild(bar); track.appendChild(el('b', 'grow-late', fmt(r.v)));
      row.appendChild(name); row.appendChild(track); host.appendChild(row);
    });
    onceVisible(host);
  })();
  document.querySelectorAll('.edits').forEach(function (n) {
    n.querySelectorAll('.edit-bar i').forEach(function (b) { b.classList.add('grow'); });
    onceVisible(n);
  });

  /* ───────────── Method animation ─────────────
     Each scene: the generator writes a solution, it is cut, the prefix chips travel
     to the receiver lane, the receiver continues, and the two checks become a reward. */

  var TRACES = {
    A: { steps: ['group terms by n = j + k', 'each n \u2265 2 appears n \u2212 1 times', 'sum = \u03a3 (n \u2212 1)/n\u00b3',
                 '= \u03a3 1/n\u00b2 \u2212 \u03a3 1/n\u00b3', '= (p \u2212 1) \u2212 (q \u2212 1)'], answer: 'p \u2212 q' },
    B: { steps: ['rewrite the double sum', 'use the symmetry in j and k', 'collect the terms',
                 'simplify with p and q', 'the constants cancel'], answer: 'p \u2212 q' }
  };
  var SCENES = [
    { trace: 'A', cut: 3, cont: ['= \u03a3 1/n\u00b2 \u2212 \u03a3 1/n\u00b3', '= (p \u2212 1) \u2212 (q \u2212 1)'], answer: 'p \u2212 q', ok: true,
      note: 'The prefix carried the idea, so the generator earns the full reward.' },
    { trace: 'B', cut: 3, cont: ['terms pair into 1/n\u00b2 + 1/n\u00b3', 'so the sum is p + q'], answer: 'p + q', ok: false,
      note: 'The answer was right, but the prefix did not carry the idea. Almost no reward.' },
    { trace: 'A', cut: 2, cont: ['sum = \u03a3 (n \u2212 1)/n\u00b3', '= \u03a3 1/n\u00b2 \u2212 \u03a3 1/n\u00b3', '= (p \u2212 1) \u2212 (q \u2212 1)'], answer: 'p \u2212 q', ok: true,
      note: 'An earlier cut, and the receiver still finishes it.' }
  ];
  var SCISSORS = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="5" cy="5.2" r="2.3"/><circle cx="5" cy="14.8" r="2.3"/><path d="M7 6.6L17 15M7 13.4L17 5"/></svg>';
  var FLY_MS = 850, FLY_GAP = 140;

  var loop = $('loop');
  if (loop) (function () {
    var genTrace = $('genTrace'), rcvTrace = $('rcvTrace'), laneGen = $('laneGen'), laneRcv = $('laneRcv');
    var genCheck = $('genCheck'), rcvCheck = $('rcvCheck');
    var handoff = $('handoff'), cutLabel = $('cutLabel');
    var total = $('total'), terms = [$('termAns'), $('termTr'), $('termSum')];
    var eqAns = $('eqAns'), eqTr = $('eqTr'), eqSum = $('eqSum'), totalNote = $('totalNote');
    var stepEls = $('steps').children, actorGen = $('actorGen');
    var playBtn = $('playBtn'), btnA = $('trA'), btnB = $('trB');
    var runId = 0, paused = reduceMotion, visible = true, sceneIx = 0, staticView = true, needFit = false;
    var anims = [];

    function setCheck(node, state) {             /* state: wait | ok | no */
      node.className = 'check ' + state;
      var val = node.querySelector('.check-val');
      val.textContent = '';
      if (state === 'wait') { val.textContent = 'pending'; return; }
      val.appendChild(el('span', 'mark', state === 'ok' ? '\u2713' : '\u2715'));
      val.appendChild(document.createTextNode(state === 'ok' ? '1' : '0'));
    }
    function stamp(node, ok) { setCheck(node, ok ? 'ok' : 'no'); node.classList.add('pop'); }
    function setStep(i) {
      for (var k = 0; k < stepEls.length; k++) {
        stepEls[k].classList.toggle('on', k === i);
        stepEls[k].classList.toggle('done', k < i);
      }
    }
    function animate(node, frames, opts) {
      if (!node.animate) return;
      var a = node.animate(frames, opts);
      anims.push(a);
      if (paused) a.pause();
    }

    /* shown=true draws the scene's finished state; shown=false hides every part so the animation can reveal it. */
    function build(sc, shown) {
      var tr = TRACES[sc.trace], off = shown ? '' : ' off';
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
      anims = [];
      loop.querySelectorAll('.fly, .token, .caret').forEach(function (n) { n.remove(); });
      btnA.setAttribute('aria-pressed', sc.trace === 'A'); btnB.setAttribute('aria-pressed', sc.trace === 'B');
      genTrace.textContent = ''; rcvTrace.textContent = '';
      var parts = { gen: [], copies: [], cont: [] };
      tr.steps.forEach(function (t, i) {
        if (i === sc.cut) { parts.cut = genTrace.appendChild(el('span', 'cut' + off)); parts.cut.innerHTML = SCISSORS; }
        parts.gen.push(genTrace.appendChild(el('span', 'chip r' + off + (shown && i >= sc.cut ? ' dim' : ''), t)));
      });
      parts.gen.push(genTrace.appendChild(el('span', 'chip a' + off + (shown ? ' dim' : ''), tr.answer)));
      tr.steps.slice(0, sc.cut).forEach(function (t) { parts.copies.push(rcvTrace.appendChild(el('span', 'chip r copy' + off, t))); });
      sc.cont.forEach(function (t) { parts.cont.push(rcvTrace.appendChild(el('span', 'chip rr' + off, t))); });
      parts.cont.push(rcvTrace.appendChild(el('span', 'chip a' + (sc.ok ? '' : ' wrong') + off, sc.answer)));

      cutLabel.textContent = 'cut at \u03c4 = ' + (sc.cut / tr.steps.length).toFixed(1) + ' \u00b7 the prefix goes to the receiver';
      handoff.className = 'handoff ' + (shown ? 'on' : 'off');
      laneGen.classList.remove('active'); laneRcv.classList.remove('active'); actorGen.classList.remove('pulse');
      setCheck(genCheck, shown ? 'ok' : 'wait');
      setCheck(rcvCheck, shown ? (sc.ok ? 'ok' : 'no') : 'wait');
      eqAns.textContent = '1'; eqTr.textContent = sc.ok ? '1' : '0'; eqSum.textContent = sc.ok ? '1.1' : '0.1';
      terms.forEach(function (n) { n.classList.toggle('off', !shown); });
      totalNote.textContent = sc.note; totalNote.classList.toggle('off', !shown);
      total.classList.toggle('hi', sc.ok); total.classList.toggle('lo', !sc.ok);
      setStep(shown ? 4 : -1);
      return parts;
    }

    /* Reserve the tallest trace of any scene so the page below never shifts between scenes. */
    function fit() {
      needFit = false;
      genTrace.style.minHeight = rcvTrace.style.minHeight = '';
      var g = 0, r = 0;
      SCENES.forEach(function (sc) {
        build(sc, true);
        g = Math.max(g, genTrace.offsetHeight); r = Math.max(r, rcvTrace.offsetHeight);
      });
      genTrace.style.minHeight = g + 'px'; rcvTrace.style.minHeight = r + 'px';
    }

    function place(node, rect) {
      var box = loop.getBoundingClientRect();
      node.style.left = (rect.left - box.left - loop.clientLeft) + 'px';
      node.style.top = (rect.top - box.top - loop.clientTop) + 'px';
      loop.appendChild(node);
    }
    /* A copy of one prefix chip lifts off the generator lane and lands in its slot in the receiver lane. */
    function fly(src, dst) {
      var a = src.getBoundingClientRect(), b = dst.getBoundingClientRect();
      var ghost = el('span', 'chip r fly', src.textContent);
      ghost.style.width = a.width + 'px';
      place(ghost, a);
      var dx = b.left - a.left, dy = b.top - a.top;
      animate(ghost, [
        { transform: 'translate(0,0) scale(1)' },
        { transform: 'translate(' + dx / 2 + 'px,' + dy / 2 + 'px) scale(1.08)', offset: 0.5 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1)' }
      ], { duration: FLY_MS, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
      return function land() { dst.classList.add('now'); dst.classList.remove('off'); ghost.remove(); };
    }
    /* The reward travels back to the generator: this is the policy update. */
    function sendReward(sc) {
      var a = terms[2].getBoundingClientRect(), b = actorGen.getBoundingClientRect();
      var token = el('span', 'token' + (sc.ok ? '' : ' lo'), sc.ok ? '+1.1' : '+0.1');
      place(token, { left: a.left + a.width / 2 - 22, top: a.top + a.height / 2 - 11 });
      var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      animate(token, [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(' + dx * 0.85 + 'px,' + dy * 0.85 + 'px) scale(1)', opacity: 1, offset: 0.85 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.5)', opacity: 0 }
      ], { duration: 900, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      return token;
    }

    function wait(ms, id) {
      return new Promise(function (resolve) {
        var acc = 0, last = performance.now();
        (function tick(now) {
          if (id !== runId) return resolve(false);
          if (!paused && visible) acc += now - last;
          last = now;
          if (acc >= ms) return resolve(true);
          requestAnimationFrame(tick);
        })(last);
      });
    }
    async function type(chips, trace, gap, id) {
      var caret = trace.appendChild(el('span', 'caret'));
      for (var i = 0; i < chips.length; i++) {
        chips[i].classList.remove('off');
        trace.insertBefore(caret, chips[i].nextSibling);
        if (!await wait(gap, id)) return false;
      }
      caret.remove();
      return true;
    }

    async function run(ix) {
      var id = ++runId, i;
      sceneIx = ix; staticView = false;
      if (needFit) fit();
      var sc = SCENES[ix], p = build(sc, false);
      if (!await wait(400, id)) return;

      setStep(0);                              /* 1. generate */
      laneGen.classList.add('active');
      if (!await type(p.gen, genTrace, 230, id)) return;
      stamp(genCheck, true);
      laneGen.classList.remove('active');
      if (!await wait(700, id)) return;

      setStep(1);                              /* 2. cut */
      p.cut.classList.remove('off');
      if (!await wait(380, id)) return;
      for (i = sc.cut; i < p.gen.length; i++) p.gen[i].classList.add('dim');
      for (i = 0; i < sc.cut; i++) p.gen[i].classList.add('sel');
      handoff.className = 'handoff on';
      if (!await wait(900, id)) return;

      setStep(2);                              /* 3. transfer: the prefix moves, then the receiver continues */
      handoff.className = 'handoff on live';
      for (i = 0; i < sc.cut; i++) {
        (function (land) { wait(FLY_MS, id).then(function (ok) { if (ok) land(); }); })(fly(p.gen[i], p.copies[i]));
        if (!await wait(FLY_GAP, id)) return;
      }
      if (!await wait(FLY_MS + 60, id)) return;
      for (i = 0; i < sc.cut; i++) p.gen[i].classList.remove('sel');
      handoff.className = 'handoff on';
      laneRcv.classList.add('active');
      if (!await wait(350, id)) return;
      if (!await type(p.cont, rcvTrace, 340, id)) return;
      stamp(rcvCheck, sc.ok);
      laneRcv.classList.remove('active');
      if (!await wait(800, id)) return;

      setStep(3);                              /* 4. reward */
      terms[0].classList.remove('off'); if (!await wait(300, id)) return;
      terms[1].classList.remove('off'); if (!await wait(300, id)) return;
      terms[2].classList.remove('off');
      totalNote.classList.remove('off');
      if (!await wait(650, id)) return;
      var token = sendReward(sc);
      if (!await wait(880, id)) return;
      token.remove();
      actorGen.classList.add('pulse'); laneGen.classList.add('active');
      if (!await wait(750, id)) return;
      actorGen.classList.remove('pulse'); laneGen.classList.remove('active');
      setStep(4);
      if (!await wait(2800, id)) return;
      run((ix + 1) % SCENES.length);
    }

    function setPaused(v) {
      paused = v;
      playBtn.textContent = paused ? 'Play' : 'Pause';
      playBtn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
      anims.forEach(function (a) {
        if (paused && a.playState === 'running') a.pause();
        else if (!paused && a.playState === 'paused') a.play();
      });
    }
    playBtn.addEventListener('click', function () {
      setPaused(!paused);
      if (!paused && staticView) run(sceneIx);
    });
    function pick(trace) {
      var ix = trace === 'A' ? 0 : 1;
      if (paused) { runId++; sceneIx = ix; staticView = true; build(SCENES[ix], true); }
      else run(ix);
    }
    btnA.addEventListener('click', function () { pick('A'); });
    btnB.addEventListener('click', function () { pick('B'); });

    /* First paint is the finished first scene; the animation starts once the figure is on screen. */
    function settle() { fit(); build(SCENES[sceneIx], true); }
    settle();
    setPaused(paused);
    var refit = function () { if (staticView) settle(); else needFit = true; };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    var lastW = loop.clientWidth, rt;
    window.addEventListener('resize', function () {
      if (loop.clientWidth === lastW) return;
      lastW = loop.clientWidth;
      clearTimeout(rt); rt = setTimeout(refit, 150);
    });
    if (!reduceMotion) {
      if ('IntersectionObserver' in window) {
        var started = false;
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible && !started) {
            started = true;
            /* skip the autostart if the reader already picked a trace */
            setTimeout(function () { if (!paused && staticView) run(sceneIx); }, 900);
          }
        }, { threshold: 0.12 }).observe(loop);
      } else {
        run(0);
      }
    }
  })();

  /* ───────────── Reading progress ───────────── */

  var bar = $('progress');
  if (bar) {
    var ticking = false;
    var paint = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(paint); }
    }, { passive: true });
    paint();
  }

  /* ───────────── BibTeX copy ───────────── */

  var copyBtn = $('copyBib');
  if (copyBtn) copyBtn.addEventListener('click', function () {
    var text = $('bibText').textContent;
    var done = function (ok) {
      copyBtn.textContent = ok ? 'Copied' : 'Select and copy';
      setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1800);
    };
    try { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); }
    catch (e) { done(false); }
  });
})();
