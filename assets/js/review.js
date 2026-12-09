/* Сторінка «Перегляд фото»: усі фото з номером по кімнатах, рішення «лишити / прибрати» і коментар.
   Позначки зберігаються в localStorage цього браузера, ключ — шлях до файлу (src),
   тому номери можуть зсунутися після додавання фото, а позначки лишаться на своїх файлах. */
(function () {
  'use strict';
  var esc = window.Guide.esc;
  var ROOT = '../';
  var STORE = 'foto-ogliad-v1';
  var $ = function (id) { return document.getElementById(id); };

  var marks = {};
  try { marks = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { marks = {}; }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(marks)); } catch (e) { /* приватний режим: живе до перезавантаження */ }
  }
  function mark(src) { return marks[src] || (marks[src] = { keep: '', note: '' }); }

  var rooms = [];
  var filter = 'all';

  // Кожен файл отримує свій номер у межах кімнати, і «інший ракурс» теж.
  function collect(d) {
    return d.rooms.map(function (r) {
      var content = d.content[r.slug] || {};
      var zones = {};
      (content.zones || []).forEach(function (z) { zones[z.id] = z.title; });
      var items = [];
      (d.photos[r.slug] || []).forEach(function (p) {
        var n = items.length + 1;
        var said = [];
        if ((p.likes || []).length) said.push('+ ' + p.likes.join(', '));
        if ((p.dislikes || []).length) said.push('− ' + p.dislikes.join(', '));
        items.push({ src: p.src, n: n, caption: said.join('  ') || p.caption || '', zone: zones[p.zone] || '' });
        (p.more || []).forEach(function (m) {
          items.push({ src: m.src, n: items.length + 1, caption: 'інший ракурс фото ' + n, zone: zones[p.zone] || '' });
        });
      });
      return { slug: r.slug, name: r.name, items: items };
    }).filter(function (r) { return r.items.length; });
  }

  function card(room, it) {
    var m = marks[it.src] || {};
    var id = room.slug + '-' + it.n;
    return '<li class="rv-card" id="' + id + '" data-src="' + esc(it.src) + '" data-keep="' + esc(m.keep || '') + '">' +
      '<button type="button" class="rv-img" data-full="' + esc(ROOT + it.src) + '" data-caption="' + esc(room.name + ' ' + it.n) + '">' +
        '<img loading="lazy" src="' + esc(ROOT + it.src) + '" alt="' + esc(room.name + ', фото ' + it.n) + '">' +
        '<span class="rv-num">' + esc(room.name) + ' ' + it.n + '</span></button>' +
      '<div class="rv-body">' +
        (it.zone ? '<p class="rv-zone">' + esc(it.zone) + '</p>' : '') +
        (it.caption ? '<p class="rv-caption">' + esc(it.caption) + '</p>' : '') +
        '<div class="rv-keep" role="group" aria-label="Фото ' + esc(room.name + ' ' + it.n) + '">' +
          '<button type="button" data-keep="keep" aria-pressed="' + (m.keep === 'keep') + '">Лишаю</button>' +
          '<button type="button" data-keep="drop" aria-pressed="' + (m.keep === 'drop') + '">Прибрати</button>' +
        '</div>' +
        '<label class="rv-note"><span class="sr-only">Коментар до фото ' + esc(room.name + ' ' + it.n) + '</span>' +
          '<textarea rows="2" placeholder="Що подобається, що ні">' + esc(m.note || '') + '</textarea></label>' +
      '</div></li>';
  }

  function render() {
    $('rv-rooms').innerHTML = rooms.map(function (r) {
      return '<a href="#room-' + esc(r.slug) + '">' + esc(r.name) + ' <span>' + r.items.length + '</span></a>';
    }).join('');
    $('app').innerHTML = rooms.map(function (r) {
      return '<section class="rv-room" id="room-' + esc(r.slug) + '"><h2>' + esc(r.name) +
        ' <span class="count">' + r.items.length + ' фото</span></h2>' +
        '<ul class="rv-grid">' + r.items.map(function (it) { return card(r, it); }).join('') + '</ul></section>';
    }).join('');
    applyFilter();
    progress();
  }

  function progress() {
    var total = 0, done = 0, keep = 0, drop = 0;
    rooms.forEach(function (r) {
      r.items.forEach(function (it) {
        total++;
        var k = (marks[it.src] || {}).keep;
        if (k) done++;
        if (k === 'keep') keep++;
        if (k === 'drop') drop++;
      });
    });
    $('rv-progress').innerHTML = '<strong>' + done + ' з ' + total + '</strong> переглянуто · лишаю ' + keep + ' · прибрати ' + drop;
  }

  function applyFilter() {
    Array.prototype.forEach.call(document.querySelectorAll('.rv-card'), function (el) {
      var k = el.getAttribute('data-keep');
      el.hidden = filter === 'todo' ? !!k : filter === 'all' ? false : k !== filter;
    });
    Array.prototype.forEach.call(document.querySelectorAll('.rv-room'), function (s) {
      s.hidden = !s.querySelector('.rv-card:not([hidden])');
    });
  }

  function exportText() {
    var lines = ['Перегляд фото'];
    var untouched = 0;
    rooms.forEach(function (r) {
      var rows = [];
      r.items.forEach(function (it) {
        var m = marks[it.src] || {};
        var note = (m.note || '').trim().replace(/\s+/g, ' ');
        if (!m.keep && !note) { untouched++; return; }
        var verdict = m.keep === 'keep' ? 'лишаю' : m.keep === 'drop' ? 'ПРИБРАТИ' : 'без рішення';
        rows.push(r.name + ' ' + it.n + ' — ' + verdict + (note ? ' — ' + note : '') + '  [' + it.src + ']');
      });
      if (rows.length) lines.push('', '## ' + r.name, rows.join('\n'));
    });
    lines.push('', 'Без позначок: ' + untouched + ' фото');
    return lines.join('\n');
  }

  function showExport(text) {
    $('rv-export').hidden = false;
    var ta = $('rv-export-text');
    ta.value = text;
    ta.focus();
    ta.select();
    $('rv-export').scrollIntoView({ block: 'start' });
  }

  function flash(btn, text) {
    var old = btn.textContent;
    btn.textContent = text;
    setTimeout(function () { btn.textContent = old; }, 1800);
  }

  function bind() {
    var timer = null;
    $('app').addEventListener('click', function (e) {
      var b = e.target.closest('[data-keep]');
      if (b && b.tagName === 'BUTTON') {
        var cardEl = b.closest('.rv-card');
        var m = mark(cardEl.getAttribute('data-src'));
        var val = b.getAttribute('data-keep');
        m.keep = m.keep === val ? '' : val;
        cardEl.setAttribute('data-keep', m.keep);
        Array.prototype.forEach.call(cardEl.querySelectorAll('.rv-keep button'), function (x) {
          x.setAttribute('aria-pressed', String(x.getAttribute('data-keep') === m.keep));
        });
        save();
        progress();
        return;
      }
      var img = e.target.closest('.rv-img');
      if (img) {
        var dlg = $('lightbox');
        dlg.querySelector('img').src = img.getAttribute('data-full');
        dlg.querySelector('img').alt = dlg.querySelector('figcaption').textContent = img.getAttribute('data-caption');
        dlg.showModal();
      }
    });
    $('app').addEventListener('input', function (e) {
      if (e.target.tagName !== 'TEXTAREA') return;
      mark(e.target.closest('.rv-card').getAttribute('data-src')).note = e.target.value;
      clearTimeout(timer);
      timer = setTimeout(save, 300);
    });
    $('app').addEventListener('focusout', function (e) { if (e.target.tagName === 'TEXTAREA') save(); });

    Array.prototype.forEach.call(document.querySelectorAll('.rv-filters button'), function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-filter');
        Array.prototype.forEach.call(document.querySelectorAll('.rv-filters button'), function (x) {
          x.setAttribute('aria-pressed', String(x === b));
        });
        applyFilter();
      });
    });

    $('rv-copy').addEventListener('click', function () {
      save();
      var text = exportText(), btn = this;
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { flash(btn, 'Скопійовано ✓'); }, function () { showExport(text); });
      } else {
        showExport(text);
      }
    });
    $('rv-download').addEventListener('click', function () {
      save();
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([exportText()], { type: 'text/plain;charset=utf-8' }));
      a.download = 'perehliad-foto.txt';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    });
    $('rv-reset').addEventListener('click', function () {
      if (!confirm('Стерти всі позначки й коментарі до фото? Цього не повернути.')) return;
      marks = {};
      save();
      render();
    });

    var dlg = $('lightbox');
    dlg.querySelector('.lightbox-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  window.Guide.loadGuide(ROOT).then(function (d) {
    rooms = collect(d);
    render();
    bind();
  }, function () { window.Guide.loadError($('app'), ROOT); });
})();
