/* Пасхалка на головній: рудий мейнкун бігає планом поверху, а на клік розповідає жарт. */
(function () {
  'use strict';

  // Двері й проходи в пікселях плану. hub — центр коридору чи передпокою, через який кіт іде між кімнатами.
  // via — проміжна точка між hub і дверима (на 2 поверсі: ніша між дитячою і спальнею).
  // extra — додаткові місця, де кіт може сісти у великих кімнатах.
  var NAV = {
    f1: {
      hub: [640, 870],
      doors: { zal: [815, 705], gostova: [1040, 865], tualet: [545, 985], skhody: [925, 950] },
      extra: { zal: [[1165, 482], [560, 510]], peredpokii: [[230, 930]], gostova: [[1210, 1240]] }
    },
    f2: {
      hub: [730, 700],
      doors: { pralnia: [345, 735], vanna: [555, 805], skhody: [830, 790], dytiacha: [612, 492], spalnia: [848, 492] },
      via: { dytiacha: [730, 575], spalnia: [730, 575] },
      // Двері в закриту кімнату 16.6: кіт інколи туди зазирає.
      peek: [985, 690]
    }
  };

  var JOKES = [
    'Я тут головна по референсах.',
    'Травертин чи дерево? Я за підвіконня. Тепле.',
    'Обійшла всі кімнати. Коробок досі замало.',
    'Ви ще обираєте палітру, а я вже обрала диван. Ваш.',
    'Це не шерсть на дивані. Це текстура.',
    'Тиха розкіш — це коли ніхто не чує, як падає чашка.',
    'Референс гарний. А де на ньому моє місце?',
    'Арки — це гарно. Але найкраща арка — моя спина зранку.',
    'Не знаєте, що вам подобається? А я знаю: їжа.',
    'Горіх, латунь, беж… А рудий у палітрі буде?',
    'Я не бігаю. Я тестую планування.',
    'Мінімалізм? Окей. Але мою миску не чіпати.',
    'Перевірила плитку лапами. Холодна. Пишу в бриф.',
    'Нічого ще не вирішено? Чудово: сплю де хочу.'
  ];
  // Фрази про кімнату: кіт каже одну, коли заходить у кімнату, і інколи на клік, коли там сидить.
  var ROOM_JOKES = {
    zal: ['Зал великий. Ідеально для забігу о четвертій ранку.', 'Кухня поруч. Випадковість? Не думаю.', 'Стіл обідній. Я сідаю в центрі. Як ваза.'],
    peredpokii: ['Передпокій: звідси найкраще чути, як шурхотить пакет.', 'Тут я зустрічаю всіх. І взуття теж.', 'Килимок біля дверей — мій. Без обговорень.'],
    gostova: ['Гостьова — це кімната, де я ховаюся від гостей.', 'Гостей нема, отже, кімната моя.', 'Тут тихо. Ідеально для денного сну номер чотири.'],
    tualet: ['Я сюди просто зазирнула. Не дивіться так.', 'Мене тут не було. Папір сам розмотався.', 'Найменша кімната. Найбільші таємниці.'],
    skhody: ['Сходи вже протестувала: о третій ночі, двічі.', 'Сходинки рахую щодня. Щоразу виходить інакше.', 'Нагору біжу як блискавка. Вниз — як королева.'],
    spalnia: ['Ліжко ще не обрали, а мій бік уже зайнятий.', 'О п’ятій ранку тут подають сніданок. Мені.', 'Всі подушки тут мої. Одну можу позичити.'],
    dytiacha: ['Дитяча — моя друга улюблена. Тут іграшки!', 'Тут найкращі коробки з-під іграшок.', 'Дитяча й кабінет разом? Я теж тут працюю. Сплю.'],
    kabinet: ['Кабінет поки в дитячій. А я — на клавіатурі.', 'Ілля працює. Я лягаю на ноутбук. Командна робота.', 'Тут найтепліший ноутбук у домі.'],
    vanna: ['У ванній я лише інспекторка. Воду не пропонувати.', 'Я тут тільки п’ю з крана. Елегантно.', 'Мокро. Чому люди роблять це добровільно?'],
    pralnia: ['У пральні тепло. Голосую за пральню. Хвостом.', 'Пральна машина гуде — я медитую.', 'Чиста білизна? Зараз буде з шерстю.'],
    locked: ['Кімната 16.6 зачинена. Навіть для мене. Образа.', 'Шкряб-шкряб. Відчиніть, я тільки подивлюсь.', '16.6 — секретний рівень. Ще не прокачалась.']
  };

  var TALK_MS = 5200;
  var ENTER_MS = 3600;   // скільки висить фраза, яку кіт каже, коли заходить у кімнату
  var ROAD_MS = 4200;    // скільки висить жарт, який кіт каже на ходу між кімнатами
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var cur = null;        // кіт на поточному плані
  var lastFloor = null;  // поверх, де кіт був до перемикання вкладки

  /* ---------- геометрія ---------- */
  function inPoly(p, poly) {
    var hit = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }
  function inAny(p, polys) { return polys.some(function (poly) { return inPoly(p, poly); }); }
  function same(a, b) { return a && b && a[0] === b[0] && a[1] === b[1]; }

  // Місця, де кіт сідає: під підписом кімнати (або над ним, якщо внизу вже стіна) плюс NAV.extra.
  function buildSpots(rooms, plan) {
    var fid = plan.id, nav = NAV[fid] || {}, fs = plan.width / 62;
    var zoned = rooms.filter(function (r) { return ((r.plan || {})[fid] || []).length; });
    var spots = [];
    rooms.forEach(function (r) {
      var lab = (r.label || {})[fid];
      if (!lab) return;
      // Кімната без своєї зони (кабінет у дитячій) живе в зоні тієї кімнати, де стоїть її підпис.
      var owner = ((r.plan || {})[fid] || []).length ? r : zoned.filter(function (o) { return inAny(lab, o.plan[fid]); })[0];
      if (!owner) return;
      var polys = owner.plan[fid];
      var h = fs * 1.9; // висота плашки підпису, як у planSVG
      var at = [[lab[0], lab[1] + h / 2 + fs * 2.4], [lab[0], lab[1] - h / 2 - fs * 0.2]]
        .filter(function (c) { return inAny(c, polys); })[0] || lab;
      [at].concat((nav.extra || {})[r.slug] || []).forEach(function (p) {
        spots.push({ slug: r.slug, room: owner.slug, x: p[0], y: p[1],
          door: (nav.doors || {})[owner.slug] || null, via: (nav.via || {})[owner.slug] || null });
      });
    });
    if (nav.peek) spots.push({ slug: 'locked', room: 'locked', x: nav.peek[0], y: nav.peek[1], door: null, via: null, peek: true });
    return spots;
  }

  // Шлях між місцями: в одній кімнаті — напряму, інакше через двері, проміжну точку і hub.
  function route(a, b, hub) {
    var pts = [[a.x, a.y]];
    if (a.room !== b.room) {
      [a.door, a.via, hub, b.via, b.door].forEach(function (p) { if (p) pts.push(p); });
    }
    pts.push([b.x, b.y]);
    var out = [];
    pts.forEach(function (p) {
      if (same(p, out[out.length - 1])) return;
      // Туди й назад через hub (дитяча → спальня) скорочуємо.
      if (out.length > 1 && same(p, out[out.length - 2])) { out.pop(); return; }
      out.push(p);
    });
    return out;
  }

  /* ---------- малюнок ---------- */
  function head(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')">' +
      '<path class="cat-fur" d="M-11,-4 L-9,-22 L-1,-12 Z"/><path class="cat-ear-in" d="M-8.5,-8 L-7.6,-18 L-3.2,-12 Z"/>' +
      '<path class="cat-tuft" d="M-9,-22 L-10,-28.5"/>' +
      '<path class="cat-fur" d="M3,-12 L11,-22 L13.5,-3 Z"/><path class="cat-ear-in" d="M5.6,-11 L10,-17.5 L11.2,-7.5 Z"/>' +
      '<path class="cat-tuft" d="M11,-22 L12.6,-28.5"/>' +
      '<path class="cat-fur" d="M-13,0 C-14,-10 -8,-15 0,-15 C9,-15 15,-9 15,-1 L17,3 L13,5 L14,9 L9,9 L7,13 L2,10 L-3,13 L-6,9 L-11,10 L-10,5 L-14,4 Z"/>' +
      '<path class="cat-stripe is-thin" d="M-2.5,-14 L-1.5,-9 M2,-14.6 L2.4,-9.4"/>' +
      '<ellipse class="cat-white" cx="10" cy="3" rx="6" ry="4.5"/>' +
      '<ellipse class="cat-eye" cx="5" cy="-4" rx="1.9" ry="2.6"/>' +
      '<circle class="cat-nose" cx="15" cy="0.6" r="1.7"/>' +
      '<path class="cat-whisk" d="M13,4 L25,1.5 M13,5.5 L25,7.5"/></g>';
  }
  function leg(x, phase, far) {
    return '<g transform="translate(' + x + ' -24)"><g class="cat-leg ' + phase + '">' +
      '<rect class="' + (far ? 'cat-far' : 'cat-fur') + '" x="-3.5" y="0" width="7" height="23" rx="3.5"/>' +
      '<ellipse class="cat-white" cx="1.5" cy="22.5" rx="4.6" ry="2.6"/></g></g>';
  }
  function catMarkup() {
    var run = '<g class="cat-run">' + leg(-20, 'leg-a', true) + leg(17, 'leg-b', true) +
      '<g class="cat-torso">' +
        '<g class="cat-tail"><path class="cat-fur" d="M-30,-30 C-38,-37 -50,-50 -58,-60 C-63,-67 -64,-74 -63,-79 C-62,-88 -54,-93 -47,-90 C-42,-88 -42,-82 -45,-78 C-46,-74 -44,-70 -42,-68 C-38,-62 -32,-56 -28,-52 C-24,-48 -20,-45 -18,-42 Z"/>' +
          '<path class="cat-stripe" d="M-42.5,-45.5 L-33.5,-54.5 M-56,-61 L-45,-66.5 M-60.5,-80 L-48.5,-80"/></g>' +
        '<path class="cat-fur" d="M-22,-20 L-18,-11 L-14,-16 L-9,-10 L-4,-15 L1,-9 L6,-15 L11,-10 L15,-16 L16,-20 Z"/>' +
        '<path class="cat-fur" d="M-28,-30 C-28,-42 -12,-46 4,-45 C20,-44 30,-38 30,-28 C30,-18 18,-15 2,-15 C-14,-15 -28,-18 -28,-30 Z"/>' +
        '<path class="cat-stripe" d="M-17,-43 q3,6 1,12 M-7,-45 q3,6 1,12 M3,-45 q3,6 1,11 M-25,-37 q3,4 2,9"/>' +
        '<path class="cat-white" d="M21,-40 C30,-38 34,-30 30,-20 L27,-17 L25,-21 L22,-17 L20,-22 C18,-28 18,-36 21,-40 Z"/>' +
        head(36, -44) +
      '</g>' + leg(-14, 'leg-b') + leg(23, 'leg-a') + '</g>';
    var sit = '<g class="cat-sit">' +
      '<g class="cat-tail"><path class="cat-fur" d="M-12,-16 C-26,-16 -38,-20 -44,-30 Q-50,-40 -58,-34 Q-66,-24 -58,-12 C-52,-2 -36,2 -8,0 Z"/>' +
        '<path class="cat-stripe" d="M-26,-15 l-2,14 M-40,-21 l-6,14 M-51,-33 l-8,8"/></g>' +
      '<ellipse class="cat-fur" cx="-6" cy="-12" rx="15" ry="12"/>' +
      '<path class="cat-fur" d="M-14,-10 C-18,-30 -10,-46 4,-48 C16,-48 20,-36 18,-22 C17,-12 14,-4 10,0 L-8,0 C-12,-2 -14,-6 -14,-10 Z"/>' +
      '<path class="cat-stripe" d="M-13,-31 q6,3 10,0 M-14,-23 q6,3 10,0 M-12,-15 q5,3 9,0"/>' +
      '<path class="cat-white" d="M8,-42 C16,-40 20,-30 17,-18 L14,-14 L12,-18 L9,-14 L7,-19 C4,-28 4,-38 8,-42 Z"/>' +
      '<rect class="cat-far" x="2" y="-20" width="6.5" height="20" rx="3"/><rect class="cat-fur" x="9" y="-20" width="6.5" height="20" rx="3"/>' +
      '<ellipse class="cat-white" cx="-10" cy="-1.6" rx="6" ry="2.6"/><ellipse class="cat-white" cx="5.4" cy="-1.6" rx="4.3" ry="2.4"/>' +
      '<ellipse class="cat-white" cx="12.6" cy="-1.6" rx="4.3" ry="2.4"/>' +
      head(9, -56) + '</g>';
    return '<g class="plan-cat is-sitting" role="button" tabindex="0" aria-label="Рудий мейнкун — натисни">' +
      '<g class="cat-flip"><ellipse class="cat-shadow" cx="2" cy="0" rx="34" ry="5"/>' +
      '<g class="cat-hop"><circle class="cat-hit" cx="0" cy="-36" r="62"/>' + run + sit + '</g></g></g>';
  }

  /* ---------- жарти ---------- */
  var bag = [], lastJoke = '', roomTurn = {};
  // Фрази кімнати йдуть по колу, тож при кожному вході звучить наступна.
  function roomLine(slug) {
    var own = ROOM_JOKES[slug];
    if (!own) return '';
    var i = roomTurn[slug] = ((roomTurn[slug] === undefined ? Math.floor(Math.random() * own.length) - 1 : roomTurn[slug]) + 1) % own.length;
    return (lastJoke = own[i]);
  }
  function pickJoke(slug) {
    if (ROOM_JOKES[slug] && Math.random() < (slug === 'locked' ? 0.7 : 0.4)) return roomLine(slug);
    if (!bag.length) {
      bag = JOKES.slice();
      for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      // Новий цикл не починається з того самого жарту, яким закінчився попередній.
      if (bag[bag.length - 1] === lastJoke) bag.unshift(bag.pop());
    }
    return (lastJoke = bag.pop());
  }

  /* ---------- кіт ---------- */
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function attach(svg, rooms, plan) {
    if (cur) cur.destroy();
    cur = null;
    if (!svg || !plan) return;
    var spots = buildSpots(rooms, plan);
    if (spots.length < 2) return;
    var nav = NAV[plan.id] || {};
    var hub = nav.hub || null;
    // Бульбашка живе в .plan-frame, поза #plan, тож перемальовування плану її не стирає.
    var host = svg.closest('.plan-frame') || svg.parentNode;
    var bubble = host.querySelector('.cat-bubble');
    if (!bubble) {
      bubble = document.createElement('div');
      bubble.className = 'cat-bubble';
      bubble.setAttribute('role', 'status');
      bubble.setAttribute('aria-live', 'polite');
      host.appendChild(bubble);
    }
    bubble.classList.remove('is-on');

    svg.insertAdjacentHTML('beforeend', catMarkup());
    var el = svg.lastElementChild, flip = el.firstChild;
    var base = plan.width * 0.048 / 100, scale = base, speed = plan.width * 0.11;
    var dir = 1, path = null, idx = 0, at = null, target = null, from = null;
    var raf = 0, last = 0, timer = 0, talkTimer = 0, hopTimer = 0, talking = false, width = 0;
    var follow = false;    // бульбашка їде слідом за котом, поки він біжить

    // Після перемикання поверху кіт приходить сходами; інакше — з випадкової кімнати.
    var calm = spots.filter(function (s) { return !s.peek; });
    var arrived = lastFloor && lastFloor !== plan.id;
    at = (arrived && spots.filter(function (s) { return s.slug === 'skhody'; })[0]) || calm[Math.floor(Math.random() * calm.length)];
    var x = at.x, y = at.y;
    lastFloor = plan.id;

    function place() {
      el.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
      flip.setAttribute('transform', 'scale(' + (dir * scale).toFixed(3) + ' ' + scale.toFixed(3) + ')');
    }
    function rescale() {
      // На вузькому екрані план дрібний, тож кота трохи збільшуємо, щоб у нього було легко влучити.
      var w = svg.getBoundingClientRect().width;
      if (w === width) return false;
      width = w;
      scale = base * (w && w < 600 ? 1.7 : 1);
      place();
      return true;
    }
    function sitting(on) { el.classList.toggle('is-sitting', on); }

    function next() {
      var pool = spots.filter(function (s) { return s !== at && (!s.peek || Math.random() < 0.3); });
      return pool[Math.floor(Math.random() * pool.length)] || calm[0];
    }
    function walk() {
      target = next();
      from = at;
      path = route(at, target, hub).slice(1);
      idx = 0;
      run();
      // Біжить в іншу кімнату — по дорозі вкидає жарт.
      if (from.room !== target.room) {
        say(pickJoke(''), true);
        clearTimeout(talkTimer);
        talkTimer = setTimeout(hush, ROAD_MS);
      }
    }
    function run() {
      sitting(false);
      last = 0;
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function frame(ts) {
      raf = 0;
      if (!path) return;
      var left = last ? speed * Math.min(0.1, (ts - last) / 1000) : 0;
      last = ts;
      while (left > 0 && path) {
        var t = path[idx], dx = t[0] - x, dy = t[1] - y, d = Math.sqrt(dx * dx + dy * dy);
        if (Math.abs(dx) > 2) dir = dx > 0 ? 1 : -1;
        if (d <= left) {
          x = t[0]; y = t[1]; left -= d;
          if (++idx >= path.length) path = null;
        } else {
          x += dx / d * left; y += dy / d * left; left = 0;
        }
      }
      place();
      if (follow) aim();
      if (path) { raf = requestAnimationFrame(frame); return; }
      at = target; target = null;
      // До закритої кімнати кіт сідає мордою до дверей.
      if (at.peek) { dir = 1; place(); }
      sitting(true);
      // Зайшла в іншу кімнату — коментує її і не біжить далі, поки фраза на екрані.
      var talks = from && from.room !== at.room && ROOM_JOKES[at.slug];
      if (talks) {
        say(roomLine(at.slug));
        clearTimeout(talkTimer);
        talkTimer = setTimeout(hush, ENTER_MS);
      }
      timer = setTimeout(walk, talks ? rnd(ENTER_MS + 500, 6200) : rnd(2600, 5600));
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(timer);
    }
    function resume() {
      if (reduce || document.hidden) return;
      if (path) run();
      else timer = setTimeout(walk, rnd(900, 2200));
    }

    function say(text, moving) {
      bubble.textContent = '';
      var b = document.createElement('b');
      b.textContent = 'Мяу!';
      bubble.appendChild(b);
      bubble.appendChild(document.createTextNode(' ' + text));
      bubble.classList.add('is-on');
      follow = !!moving;
      aim();
    }
    // Ставить бульбашку над котом (або під ним, якщо згори не вміщається).
    function aim() {
      var pose = el.querySelector(el.classList.contains('is-sitting') ? '.cat-sit' : '.cat-run');
      var hr = host.getBoundingClientRect(), cr = pose.getBoundingClientRect();
      var bw = bubble.offsetWidth, bh = bubble.offsetHeight;
      var cx = cr.left + cr.width / 2 - hr.left, top = cr.top - hr.top;
      var left = Math.max(8, Math.min(hr.width - bw - 8, cx - bw / 2));
      var below = top - bh - 12 < 0;
      bubble.classList.toggle('is-below', below);
      bubble.style.left = left + 'px';
      bubble.style.top = (below ? cr.bottom - hr.top + 12 : top - bh - 10) + 'px';
      bubble.style.setProperty('--tail', Math.max(14, Math.min(bw - 14, cx - left)) + 'px');
    }
    function hush() {
      talking = false;
      follow = false;
      bubble.classList.remove('is-on');
    }
    function poke(e) {
      e.preventDefault();
      e.stopPropagation();
      stop();
      sitting(true);
      el.classList.remove('is-hop');
      clearTimeout(hopTimer);
      void el.getBoundingClientRect(); // перезапуск анімації стрибка при повторному кліку
      el.classList.add('is-hop');
      hopTimer = setTimeout(function () { el.classList.remove('is-hop'); }, 600);
      talking = true;
      say(pickJoke(target ? '' : at.slug));
      clearTimeout(talkTimer);
      talkTimer = setTimeout(function () { hush(); resume(); }, TALK_MS);
    }

    el.addEventListener('click', poke);
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') poke(e);
    });

    rescale();
    place();
    if (arrived) {
      el.classList.add('is-arriving');
      setTimeout(function () { el.classList.remove('is-arriving'); }, 800);
    }
    if (!reduce) timer = setTimeout(walk, arrived ? 1200 : rnd(1200, 2600));

    cur = {
      // Бульбашка прив'язана до пікселів екрана: після зміни ширини плану її ховаємо.
      rescale: function () { if (rescale()) hush(); },
      visibility: function (hidden) {
        if (hidden) stop();
        else if (!talking) resume();
      },
      destroy: function () {
        stop();
        clearTimeout(talkTimer);
        clearTimeout(hopTimer);
        hush();
      }
    };
  }

  window.addEventListener('resize', function () { if (cur) cur.rescale(); });
  document.addEventListener('visibilitychange', function () { if (cur) cur.visibility(document.hidden); });

  window.PlanCat = { attach: attach };
})();
