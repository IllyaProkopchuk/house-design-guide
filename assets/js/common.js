/* Спільний код для головної та сторінок кімнат. Без залежностей. */
(function () {
  'use strict';

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function roomHref(root, room) {
    // Явний index.html: інакше при відкритті з диска браузер покаже список файлів.
    return root + 'rooms/' + encodeURIComponent(room.slug) + '/index.html';
  }

  // Поверхи, на яких кімната є на плані: ["f1"], ["f1", "f2"] або [].
  // Кімната без власної зони, але з підписом (кабінет тимчасово в дитячій), теж рахується.
  function roomFloors(room) {
    var ids = Object.keys(room.plan || {}).filter(function (k) { return (room.plan[k] || []).length; });
    Object.keys(room.label || {}).forEach(function (k) { if (ids.indexOf(k) < 0) ids.push(k); });
    return ids;
  }

  function planById(site, id) {
    return (site.plans || []).filter(function (p) { return p.id === id; })[0] || null;
  }

  // Колір зони кімнати: той самий на всіх поверхах і на міні-плані.
  var ZONES = ['#A8552F', '#7C8461', '#7F98AE', '#6E2A2C', '#B08D57', '#5B3F2D', '#A4687A', '#4F6F6A', '#C28A4A', '#8A6F9E'];
  function zoneColor(rooms, room) { return ZONES[rooms.indexOf(room) % ZONES.length]; }

  /* ---------- план поверху ---------- */
  // opts.plan — запис із site.plans ({id, src, width, height}). Зони кімнат беруться з rooms[].plan[plan.id]
  // (масив полігонів у пікселях зображення), підписи — з rooms[].label[plan.id].
  // opts.compact — міні-план без підписів, з підсвіченою поточною кімнатою.
  function planSVG(rooms, opts) {
    opts = opts || {};
    var root = opts.root || '';
    var current = opts.current || null;
    var img = opts.plan;
    if (!img) return '<p class="empty">План не налаштований (data/site.json → plans).</p>';
    var W = img.width, H = img.height, fid = img.id;
    var out = ['<svg class="plan-svg' + (opts.compact ? ' is-compact' : '') + '" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="' + esc(img.title || 'План') + ': оберіть кімнату">'];
    out.push('<image href="' + esc(root + img.src) + '" x="0" y="0" width="' + W + '" height="' + H + '" preserveAspectRatio="xMidYMid meet"/>');

    var labels = [];
    var markers = [];
    rooms.forEach(function (r) {
      var polys = (r.plan || {})[fid] || [];
      var lab = (r.label || {})[fid];
      var color = zoneColor(rooms, r);
      if (!opts.compact && lab) labels.push({ r: r, c: color, x: lab[0], y: lab[1] });
      // Кімната без власної зони: на міні-плані її місце позначаємо крапкою.
      if (!polys.length) {
        if (opts.compact && lab && current === r.slug) markers.push({ c: color, x: lab[0], y: lab[1] });
        return;
      }
      var cls = 'plan-room' + (current === r.slug ? ' is-current' : '') + (current && current !== r.slug ? ' is-dim' : '');
      out.push('<a class="' + cls + '" style="--zone:' + color + '" href="' + esc(roomHref(root, r)) + '" aria-label="' + esc(r.name) + '"' +
        (current === r.slug ? ' aria-current="page"' : '') + '>');
      out.push('<title>' + esc(r.name) + '</title>');
      polys.forEach(function (poly) {
        out.push('<polygon points="' + poly.map(function (p) { return p.join(','); }).join(' ') + '"/>');
      });
      out.push('</a>');
    });
    // Кімнати, які не робимо: «закрита локація», як у грі — туман, штрихування і замок.
    var locked = img.locked || [];
    if (locked.length) {
      var pid = 'fog-' + fid + (opts.compact ? '-mini' : '');
      out.push('<defs><pattern id="' + pid + '" width="22" height="22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
        '<rect width="22" height="22" class="fog-base"/><rect width="8" height="22" class="fog-stripe"/></pattern></defs>');
      var s = Math.round(W / 26);
      locked.forEach(function (l) {
        out.push('<g class="plan-locked"><title>' + esc(l.title || 'Ще не відкрито') + '</title>' +
          '<polygon points="' + l.poly.map(function (p) { return p.join(','); }).join(' ') + '" fill="url(#' + pid + ')"/>');
        if (!opts.compact && l.at) {
          var x = l.at[0], y = l.at[1] - s * 0.35;
          out.push('<g class="lock"><path d="M' + (x - s * 0.28) + ' ' + (y - s * 0.05) + 'V' + (y - s * 0.32) +
            'A' + (s * 0.28) + ' ' + (s * 0.28) + ' 0 0 1 ' + (x + s * 0.28) + ' ' + (y - s * 0.32) + 'V' + (y - s * 0.05) + '" class="lock-shackle" stroke-width="' + (s * 0.12) + '"/>' +
            '<rect x="' + (x - s * 0.45) + '" y="' + (y - s * 0.08) + '" width="' + (s * 0.9) + '" height="' + (s * 0.7) + '" rx="' + (s * 0.12) + '" class="lock-body"/>' +
            '<circle cx="' + x + '" cy="' + (y + s * 0.22) + '" r="' + (s * 0.09) + '" class="lock-hole"/></g>' +
            '<text x="' + x + '" y="' + (l.at[1] + s * 0.75) + '" text-anchor="middle" font-size="' + Math.round(s * 0.36) + '" class="lock-text">ЩЕ НЕ ВІДКРИТО</text>');
        }
        out.push('</g>');
      });
    }
    markers.forEach(function (m) {
      out.push('<circle class="plan-marker" cx="' + m.x + '" cy="' + m.y + '" r="' + Math.round(W / 45) + '" style="--zone:' + m.c + '"/>');
    });

    // Підписи окремим шаром поверх зон, щоб їх не перекривали сусідні полігони.
    var fs = Math.round(W / 62);
    labels.forEach(function (l) {
      var w = l.r.name.length * fs * 0.58 + fs * 1.3, h = fs * 1.9;
      out.push('<a class="plan-label" style="--zone:' + l.c + '" href="' + esc(roomHref(root, l.r)) + '" tabindex="-1" aria-hidden="true">' +
        '<rect x="' + (l.x - w / 2) + '" y="' + (l.y - h / 2) + '" width="' + w + '" height="' + h + '" rx="' + Math.round(fs * 0.55) + '"/>' +
        '<text class="t-name" x="' + l.x + '" y="' + (l.y + fs * 0.35) + '" text-anchor="middle" font-size="' + fs + '">' + esc(l.r.name) + '</text></a>');
    });
    out.push('</svg>');
    return out.join('');
  }

  /* ---------- дані ---------- */
  function fetchJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ': ' + r.status);
      return r.json();
    });
  }

  /**
   * Джерело правди — JSON у data/ та rooms/<slug>/room.json.
   * Через http(s) (GitHub Pages, локальний сервер) читаємо JSON напряму, тож правка в room.json видна одразу.
   * При відкритті з диска (file://) браузер не дає читати JSON, тому беремо data/bundle.js,
   * який генерує build.mjs. Фото — завжди з bundle.js.
   */
  function loadGuide(root, roomSlug) {
    var b = window.GUIDE_DATA || null;
    var d = b ? {
      site: b.site, rooms: b.rooms, palette: b.palette, taste: b.taste, about: b.about, tz: b.tz, smartHouse: b.smartHouse,
      content: b.content || {}, photos: b.photos || {}, renders: b.renders || {},
      generatedAt: b.generatedAt, source: 'bundle'
    } : null;

    if (!/^https?:$/.test(location.protocol)) {
      return d ? Promise.resolve(d) : Promise.reject(new Error('no-bundle'));
    }
    var jobs = [
      fetchJSON(root + 'data/site.json'),
      fetchJSON(root + 'data/rooms.json'),
      fetchJSON(root + 'data/palette.json'),
      fetchJSON(root + 'data/taste.json'),
      fetchJSON(root + 'data/about.json').catch(function () { return null; })
    ];
    if (roomSlug) jobs.push(fetchJSON(root + 'rooms/' + encodeURIComponent(roomSlug) + '/room.json').catch(function () { return null; }));
    var smartPage = document.body.dataset.page === 'smart-house';
    if (smartPage) {
      jobs.push(fetchJSON(root + 'data/smart-house.json').catch(function () { return null; }));
    }
    return Promise.all(jobs).then(function (res) {
      d = d || { content: {}, photos: {}, renders: {} };
      d.site = res[0]; d.rooms = res[1].rooms; d.palette = res[2]; d.taste = res[3];
      if (res[4]) d.about = res[4];
      if (roomSlug && res[5]) d.content[roomSlug] = res[5];
      if (smartPage && res[5]) d.smartHouse = res[5];
      d.source = 'json';
      return d;
    }, function (err) {
      if (d) return d;
      throw err;
    });
  }

  /* ---------- лоадер ---------- */
  var loaderStart = (window.performance && performance.now) ? performance.now() : Date.now();
  var LOADER_MIN_MS = 900;
  function hideLoader() {
    var el = document.getElementById('loader');
    if (!el || el.classList.contains('is-done')) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    setTimeout(function () {
      el.classList.add('is-done');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 500);
    }, Math.max(0, LOADER_MIN_MS - (now - loaderStart)));
  }
  // Фрази лоадера: одна випадкова на кожне відкриття сторінки.
  var LOADER_PHRASES = [
    'зараз, зараз', 'ща буде', 'оп, давай давай', 'ще трошки', 'вже майже', 'ну шо, поїхали',
    'шукаємо ідеальний горіх', 'підкручуємо підсвітку', 'носимо плитку на другий поверх',
    'шліфуємо сходи', 'сушимо штукатурку', 'вирівнюємо травертин', 'кіт перевіряє фото'
  ];
  (function pickLoaderPhrase() {
    var el = document.querySelector('#loader .loader-phrase');
    if (el) el.textContent = LOADER_PHRASES[Math.floor(Math.random() * LOADER_PHRASES.length)];
  })();

  // Запобіжник: лоадер не висить довше 5 секунд, навіть якщо щось пішло не так.
  setTimeout(hideLoader, 5000);

  function loadError(target, root) {
    hideLoader();
    target.innerHTML = '<div class="error" role="alert"><strong>Не вдалося завантажити дані.</strong> ' +
      'Запустіть у папці проєкту <code>node build.mjs</code> і оновіть сторінку. ' +
      'Має зʼявитися файл <code>' + esc(root) + 'data/bundle.js</code>.</div>';
  }

  window.Guide = {
    esc: esc, roomHref: roomHref, roomFloors: roomFloors, planById: planById, zoneColor: zoneColor,
    planSVG: planSVG, loadGuide: loadGuide, loadError: loadError, hideLoader: hideLoader
  };
})();
