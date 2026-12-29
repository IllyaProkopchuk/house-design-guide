(function () {
  'use strict';
  var G = window.Guide, esc = G.esc;
  var app = document.getElementById('app');

  function items(lines) {
    return lines.map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('');
  }

  G.loadGuide('../').then(function (data) {
    var plan = data.smartHouse;
    if (!plan) throw new Error('Missing smart-house.json');
    var next = 1;
    app.innerHTML = '<h1>' + esc(plan.title) + '</h1>' +
      '<nav class="smart-links no-print" aria-label="Зони">' + plan.sections.map(function (s) {
        return '<a href="#' + esc(s.id) + '">' + esc(s.title) + '</a>';
      }).join('') + '</nav>' +
      plan.sections.map(function (s) {
        return '<section class="smart-zone" id="' + esc(s.id) + '"><h2>' + esc(s.title) + '</h2>' +
          s.groups.map(function (g) {
            var start = next;
            next += g.items.length;
            return '<div><h3>' + esc(g.title) + '</h3><ol start="' + start + '">' + items(g.items) + '</ol></div>';
          }).join('') + '</section>';
      }).join('') +
      '<details class="smart-notes"><summary>Технічні нотатки</summary><ul>' + items(plan.notes) + '</ul></details>';
    G.hideLoader();
  }).catch(function () { G.loadError(app, '../'); });
})();
