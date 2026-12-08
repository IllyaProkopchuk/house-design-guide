/* Головна сторінка */
(function () {
  'use strict';
  var G = window.Guide, esc = G.esc;
  var $ = function (id) { return document.getElementById(id); };

  G.loadGuide('').then(render, function () { G.loadError($('plan'), ''); });

  // Обкладинка: файл з room.json → "cover" (назва або зона/назва), інакше перше фото з групи «Подобається».
  function coverSrc(d, slug) {
    var list = d.photos[slug] || [], want = ((d.content || {})[slug] || {}).cover;
    if (want) {
      for (var i = 0; i < list.length; i++) {
        var all = [list[i]].concat(list[i].more || []);
        for (var j = 0; j < all.length; j++) if (all[j].path === want || all[j].file === want) return all[j].src;
      }
    }
    var liked = list.filter(function (p) { return p.group === 'like'; })[0] || list[0];
    return liked ? liked.src : null;
  }

  function floorNames(d, r) {
    return G.roomFloors(r).map(function (id) { var p = G.planById(d.site, id); return p ? p.title : id; }).join(', ');
  }

  function renderPlan(d, id) {
    var plans = d.site.plans || [];
    var p = G.planById(d.site, id) || plans[0];
    if (!p) return;
    Array.prototype.forEach.call($('floor-tabs').children, function (b) {
      var on = b.getAttribute('data-id') === p.id;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    $('plan').innerHTML = G.planSVG(d.rooms, { root: '', plan: p });
    if (window.PlanCat) window.PlanCat.attach($('plan').querySelector('svg'), d.rooms, p);
    $('plan-caption').textContent = (p.caption ? p.caption + '. ' : '') +
      (d.rooms.some(function (r) { return (r.plan || {})[p.id]; }) ? 'Натисніть на кімнату, щоб відкрити її сторінку.' : '');
  }

  function render(d) {
    G.hideLoader();
    var ab = d.about || {};
    $('about-summary').innerHTML = (ab.summary || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');

    var plans = d.site.plans || [];
    $('floor-tabs').innerHTML = plans.map(function (p) {
      return '<button type="button" role="tab" data-id="' + esc(p.id) + '" aria-controls="plan">' + esc(p.title) + '</button>';
    }).join('');
    var start = location.hash.slice(1);
    renderPlan(d, G.planById(d.site, start) ? start : (plans[0] || {}).id);
    $('floor-tabs').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-id]');
      if (!b) return;
      var id = b.getAttribute('data-id');
      renderPlan(d, id);
      if (history.replaceState) history.replaceState(null, '', '#' + id);
    });
    $('floor-tabs').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var tabs = Array.prototype.slice.call($('floor-tabs').children);
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      next.focus(); next.click();
    });

    $('rooms').innerHTML = d.rooms.map(function (r) {
      var refs = (d.photos[r.slug] || []).reduce(function (n, p) { return n + 1 + (p.more || []).length; }, 0);
      var cover = coverSrc(d, r.slug), fl = floorNames(d, r);
      return '<li><a class="room-card' + (cover ? ' has-cover' : '') + '" href="' + esc(G.roomHref('', r)) + '" style="--zone:' + G.zoneColor(d.rooms, r) + '">' +
        (cover ? '<img class="room-cover" loading="lazy" src="' + esc(cover) + '" alt="">' : '') +
        '<h3>' + esc(r.name) + '</h3>' +
        '<dl>' + (fl ? '<dt>Де</dt><dd>' + esc(fl) + (r.note ? ', ' + esc(r.note) : '') + '</dd>' : '') +
        '<dt>Референси</dt><dd>' + (refs ? refs : 'поки немає') + '</dd></dl></a></li>';
    }).join('');

    var pal = d.palette || {};
    $('palette-note').textContent = pal.note || '';
    $('palette').innerHTML = (pal.colors || []).map(function (c) {
      return '<li class="swatch"><div class="swatch-chip" style="background:' + esc(c.hex) + '"></div>' +
        '<b>' + esc(c.name) + '</b><code>' + esc(c.hex) + '</code><span>' + esc(c.role || '') + '</span></li>';
    }).join('');

    var t = d.taste || {};
    $('taste-intro').textContent = t.intro || '';
    $('formula').innerHTML = (t.formula || []).map(function (f) {
      return '<li><b>' + esc(f.title) + '</b><span>' + esc(f.text || '') + '</span></li>';
    }).join('');
    var st = t.styles || {};
    if (st.title) $('styles-title').textContent = st.title;
    $('styles-note').textContent = st.note || '';
    $('styles').innerHTML = (st.items || []).map(function (s) {
      return '<li><b lang="en">' + esc(s.name) + '</b><i>' + esc(s.uk || '') + '</i><span>' + esc(s.text || '') + '</span></li>';
    }).join('');
  }
})();
