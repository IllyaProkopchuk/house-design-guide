/* Сторінка «ТЗ»: спільні пункти з data/tz.json і блоки tz з rooms/<slug>/room.json */
(function () {
  'use strict';
  var G = window.Guide, esc = G.esc;
  var app = document.getElementById('app');

  G.loadGuide('../').then(render, function () { G.loadError(app, '../'); });

  function cards(groups) {
    return '<div class="about-grid">' + groups.map(function (g) {
      return '<div class="about-card"><h3>' + esc(g.title) + '</h3><ul class="list">' +
        g.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
  }

  function render(d) {
    var tz = d.tz;
    if (!tz) { app.innerHTML = '<div class="error" role="alert">Немає data/tz.json. Запустіть <code>node build.mjs</code>.</div>'; return; }

    var sections = [{ id: 'budynok', title: 'Весь будинок', groups: tz.house }];
    d.rooms.forEach(function (r) {
      var groups = (d.content[r.slug] || {}).tz || [];
      if (groups.length) sections.push({ id: r.slug, title: r.name, groups: groups, href: G.roomHref('../', r) });
    });
    if ((tz.open || []).length) sections.push({ id: 'utochnyty', title: 'Ще уточнюємо', groups: tz.open });

    app.innerHTML = '<header class="room-head"><h1>' + esc(tz.title) + '</h1><p class="lead">' + esc(tz.intro) + '</p></header>' +
      '<nav class="about-toc no-print" aria-label="Розділи ТЗ"><ul>' + sections.map(function (s) {
        return '<li><a href="#' + esc(s.id) + '">' + esc(s.title) + '</a></li>';
      }).join('') + '</ul></nav>' +
      sections.map(function (s) {
        var title = s.href ? '<a href="' + esc(s.href) + '">' + esc(s.title) + '</a>' : esc(s.title);
        return '<section class="about-section" id="' + esc(s.id) + '" aria-labelledby="' + esc(s.id) + '-h"><h2 id="' + esc(s.id) + '-h">' + title + '</h2>' + cards(s.groups) + '</section>';
      }).join('');
    G.hideLoader();
  }
})();
