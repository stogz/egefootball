/* ==========================================================================
   EGE Football — finding a card (Sam, 2026-12-11)

   One bar for sorting, filtering and searching a pile of cards, the same
   wherever a card is picked: the Library (the Cards page's binder), each
   side of the trade builder, the showcase picker and the market's Sell
   picker. Any new place that picks a card drops it in the same way:

     var find = EGE.cardFinder.create({
       pool: function () { return cards; },        // what it searches
       first: function () { return firstPulled; }, // { id: when }, for the pulls
       serials: function () { return serials; },   // { id: [n] }, for the serials
       onChange: function () { draw(); }
     });
     box.appendChild(find.node);
     draw = function () { show(find.apply(cards)); };

   What is on it, left to right:

   - EGE / NFL / ALL: the six's cards (the default), their NFL teammates',
     or both.
   - Quick search: a box that finds a card from a few letters, forgiving of
     case, accents, typos and short forms (KC, wk5, td). As it is typed the
     filters it could mean pop up under it (Player Sam Stogsdill, Team
     Chiefs, Event Halloween): one tap makes it a filter.
   - Sort, one at a time and nothing else: Rarity (rarest first, then the
     fantasy score inside each rarity), Highest / Lowest rating, Lowest /
     Highest serial, Latest / Oldest pull, Newest / Oldest game.
   - Filter: Player, Team, Rating range, Rarity and Event, as many as make
     sense together. Two in one group are either (Sam or Cooper); different
     groups both (Sam and the Chiefs). Every list only offers what would
     still leave a card, given everything else that is on: with Player Sam
     on, Team is his teams and nothing else.
   - The filters that are on, as chips under the bar. A tap takes one off.

   The menus are never redrawn while open, so a box keeps its place while it
   is typed in. One menu is open on the page at a time; a tap outside it,
   Escape or Done closes it.

   Depends on: data/cards.js, js/icons.js.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.cardFinder = (function () {
  'use strict';

  /* --- what it sorts and filters by -------------------------------------- */

  /* Every order, one at a time (Sam's list, 2026-12-11). `group` puts the
     newest season's heading over each season in a binder. */
  var SORTS = [
    { key: 'rarity', label: 'Rarity', icon: 'rarity' },
    { key: 'rating', label: 'Highest rating', icon: 'rating' },
    { key: 'rating-low', label: 'Lowest rating', icon: 'rating' },
    { key: 'serial', label: 'Lowest serial', icon: 'serial' },
    { key: 'serial-high', label: 'Highest serial', icon: 'serial' },
    { key: 'latest', label: 'Latest pull', icon: 'pull' },
    { key: 'oldest', label: 'Oldest pull', icon: 'pull' },
    { key: 'date', label: 'Newest game', icon: 'calendar', group: true },
    { key: 'date-old', label: 'Oldest game', icon: 'calendar', group: true }
  ];

  var GROUPS = [
    { key: 'player', label: 'Player', icon: 'user' },
    { key: 'team', label: 'Team', icon: 'team' },
    { key: 'rating', label: 'Rating', icon: 'rating' },
    { key: 'rarity', label: 'Rarity', icon: 'rarity' },
    { key: 'event', label: 'Event', icon: 'event' }
  ];

  var LEAGUES = [['ege', 'EGE'], ['nfl', 'NFL'], ['all', 'All']];

  /* A holo is a finish over a rarity, not a rarity of its own, so Legendary
     and Holo together are the Legendary holos. */
  var FINISHES = [['holo', 'Holo'], ['holo2', 'Holo II']];

  var BLANK = { league: 'ege', sort: 'rarity', q: '', player: [], team: [], rarity: [], event: [],
                min: null, max: null, extras: {} };

  function fresh(over) {
    var s = JSON.parse(JSON.stringify(BLANK));
    return Object.assign(s, over || {});
  }

  function sortOf(key) { return SORTS.filter(function (s) { return s.key === key; })[0] || SORTS[0]; }
  function groupOf(key) { return GROUPS.filter(function (g) { return g.key === key; })[0]; }

  /* --- small helpers ----------------------------------------------------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text != null) { node.textContent = text; }
    return node;
  }

  function button(className, icon, words, hint) {
    var b = el('button', 'fb-btn ' + className);
    b.type = 'button';
    EGE.icon.label(b, icon, words, hint);
    return b;
  }

  function isTier(key) { return EGE.cards.RARITIES.some(function (r) { return r.key === key; }); }

  function teamOf(key) { return (EGE.teams && EGE.teams[key]) || null; }

  /* What a team is called in a list: the NFL's by nickname (Chiefs), the
     schools by name. */
  function teamName(key) {
    var team = teamOf(key);
    if (!team) { return key; }
    return team.tier === 'nfl' ? team.short || team.school : team.school;
  }

  function eventName(key) {
    if (key === 'costume') { return 'Costume'; }
    var ev = EGE.cards.eventOf ? EGE.cards.eventOf(key) : null;
    return ev ? ev.name : key;
  }

  function rarityName(key) {
    var f = FINISHES.filter(function (x) { return x[0] === key; })[0];
    return f ? f[1] : EGE.cards.rarity(key).name;
  }

  function points(n) { return String(Math.round(n * 10) / 10); }

  /* --- quick search ------------------------------------------------------

     Forgiving on purpose (Sam: "as forgiving and easy to use as
     possible"). Case, accents and punctuation never count. Every word typed
     has to be found on the card, in any order, as the start of one of its
     words (stog finds Stogsdill); a word of four letters or more may be one
     letter off (Paxton finds Paxon), seven or more two. Short forms count:
     KC for the Chiefs, wk5 or week 5, td for a touchdown, ii for Holo II.
     #12 finds serial 12, where the serials are known. */

  function norm(text) {
    return String(text == null ? '' : text).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/['’`]/g, '')
      .replace(/[^a-z0-9#]+/g, ' ').trim();
  }
  function words(text) { var t = norm(text); return t ? t.split(' ') : []; }

  /* Words that mean the same thing on a card. */
  var SAME = {
    td: ['touchdown', 'tds'], tds: ['touchdown', 'td'], touchdown: ['td'], touchdowns: ['td', 'touchdown'],
    int: ['interception', 'pick', 'picked'], interception: ['int'], pick: ['int', 'interception', 'picked'],
    yd: ['yard', 'yds'], yds: ['yard', 'yd'], yards: ['yd', 'yard'], yard: ['yd'],
    rec: ['catch', 'receiving', 'reception'], catch: ['rec', 'receiving', 'reception'],
    rush: ['run', 'rushing', 'carry'], run: ['rush', 'rushing'], ru: ['rush', 'rushing'],
    pass: ['passing', 'throw'], passing: ['pass'],
    wk: ['week'], week: ['wk'], playoffs: ['playoff'], plays: ['play'], performances: ['performance'],
    perf: ['performance'], ii: ['holo2'], hs: ['high'], ot: ['overtime']
  };

  var tokenCache = {};

  /* An NFL team by any of its names (Kansas City Chiefs, Kansas City,
     Chiefs), for the letters of an opponent a card names. */
  var nflNames = null;
  function nflKeyOfName(name) {
    if (!name || !EGE.nfl || !EGE.nfl.teams) { return null; }
    if (!nflNames) {
      nflNames = {};
      Object.keys(EGE.nfl.teams).forEach(function (key) {
        var full = EGE.nfl.teams[key].name;
        nflNames[norm(full)] = key;
        nflNames[norm(full.split(' ').pop())] = key;
        if (EGE.nfl.city) { nflNames[norm(EGE.nfl.city(key))] = key; }
      });
    }
    return nflNames[norm(name)] || null;
  }

  /* Every word a card can be found by. */
  function tokensOf(card) {
    if (tokenCache[card.id]) { return tokenCache[card.id]; }
    var team = card.teamKey ? teamOf(card.teamKey) : card.team;
    var nflKey = card.simTeam || (card.teamKey && EGE.nfl && EGE.nfl.keyForSite ? EGE.nfl.keyForSite(card.teamKey) : null);
    var parts = [
      card.player && card.player.name, card.position,
      team && team.school, team && team.short, nflKey,
      nflKey && EGE.nfl && EGE.nfl.city ? EGE.nfl.city(nflKey) : '',
      card.opponent, nflKeyOfName(card.opponent), card.versus, card.headline, card.line, card.text, card.event,
      EGE.cards.rarity(card.rarity).name,
      card.reward ? 'reward' : card.kind === 'play' ? 'play' : 'performance',
      card.holo ? 'holo' : '', card.holo2 ? 'holo2 holo ii' : '',
      card.eventKey ? eventName(card.eventKey) : '', card.costume ? 'costume' : '',
      card.art ? 'card art' : '', card.playoff ? 'playoff' : '',
      card.nfl ? 'nfl teammate' : 'ege'
    ];
    var out = [];
    parts.forEach(function (p) { words(p).forEach(function (w) { out.push(w); }); });
    if (card.season) {
      out.push(String(card.season), String(card.season).slice(2));
    }
    if (card.week) {
      out.push('week', 'wk', 'wk' + card.week, 'week' + card.week, 'w' + card.week, String(card.week));
    }
    var seen = {};
    tokenCache[card.id] = out.filter(function (w) {
      if (!w || seen[w]) { return false; }
      seen[w] = true;
      return true;
    });
    return tokenCache[card.id];
  }

  /* A nickname the owner gave a player (js/card-looks.js) finds him too. */
  function nickOf(card) {
    if (!EGE.cardLooks || !EGE.cardLooks.styleFor || !card.slug) { return []; }
    var style = EGE.cardLooks.styleFor(card.nfl ? 'n:' + card.slug : card.slug);
    return style && style.nickname ? words(style.nickname) : [];
  }

  /* Optimal string alignment distance, given up past `most`. */
  function distance(a, b, most) {
    if (Math.abs(a.length - b.length) > most) { return most + 1; }
    var prev2 = null;
    var prev = [];
    var i;
    var j;
    for (j = 0; j <= b.length; j += 1) { prev[j] = j; }
    for (i = 1; i <= a.length; i += 1) {
      var row = [i];
      var low = i;
      for (j = 1; j <= b.length; j += 1) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        var v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
        if (prev2 && i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) &&
            a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) {
          v = Math.min(v, prev2[j - 2] + 1);
        }
        row[j] = v;
        if (v < low) { low = v; }
      }
      if (low > most) { return most + 1; }
      prev2 = prev;
      prev = row;
    }
    return prev[b.length];
  }

  /* Whether a word on a card answers a word typed. */
  function wordFits(typed, word) {
    if (word.indexOf(typed) === 0) {
      /* A number is a whole number, unless three digits or more are typed
         (203 on its way to 2031). */
      return !/^\d+$/.test(typed) || typed.length >= 3 || word === typed;
    }
    if (/\d/.test(typed) || typed.length < 4) { return false; }
    var most = typed.length >= 7 ? 2 : 1;
    return distance(typed, word.slice(0, typed.length), most) <= most ||
      distance(typed, word, most) <= most;
  }

  /* The same few words are asked about over and over (every card of a
     player has his name), so each answer is kept for the words typed. */
  var fitMemo = {};
  var fitMemoSize = 0;
  function fitsWord(typed, word) {
    var known = fitMemo[typed];
    if (!known) {
      if (fitMemoSize > 60) { fitMemo = {}; fitMemoSize = 0; }
      known = fitMemo[typed] = {};
      fitMemoSize += 1;
    }
    var hit = known[word];
    if (hit === undefined) { hit = known[word] = wordFits(typed, word); }
    return hit;
  }

  /* The words typed, each with what else it could be. A '#12' asks for a
     serial. */
  function compile(q) {
    /* "week 5" is one thing, the week, not a week and a 5 anywhere. */
    var list = [];
    words(q).forEach(function (w, i, all) {
      var next = all[i + 1];
      if (list.skip) { list.skip = false; return; }
      if ((w === 'week' || w === 'wk') && next && /^\d+$/.test(next)) { list.push('wk' + next); list.skip = true; return; }
      list.push(w);
    });
    return list.map(function (w) {
      if (/^#\d+$/.test(w)) { return { serial: Number(w.slice(1)) }; }
      var plain = w.replace(/#/g, '');
      if (!plain) { return null; }
      return { alts: [plain].concat(SAME[plain] || []) };
    }).filter(Boolean);
  }

  /* --- one finder --------------------------------------------------------- */

  var openOne = null;       /* the finder whose menu is open, and its close() */

  /* `opts`:
       pool()       the cards the menus work out what to offer from
       onChange()   called after anything changes
       first()      { id: when it was first pulled }
       serials()    { id: [serial] }
       start        the state to open on ({ league: 'all', extras: { want: true } })
       extras       [{ key, label, icon, fits(card), waiting() }]: filters of the
                    page's own (the trade builder's Cards they can holo)
       tools        a node of the page's own buttons, put at the end of the bar
       dirty()      the page's own things to reset, so the bin lights up for them
       onReset()    after the bin resets the bar
       leagues      false hides EGE / NFL / ALL */
  function create(opts) {
    opts = opts || {};
    var start = opts.start || {};
    var s = fresh(start);
    var extras = opts.extras || [];
    var root = el('div', 'ege-cf');
    var bar = el('div', 'ege-cf__bar');
    var chips = el('div', 'ege-cf__chips');
    chips.hidden = true;
    root.appendChild(bar);
    root.appendChild(chips);

    function pool() { return (opts.pool && opts.pool()) || []; }
    function firsts() { return (opts.first && opts.first()) || {}; }
    function serialMap() { return (opts.serials && opts.serials()) || {}; }

    /* EGE / NFL / ALL. */
    var leagueBox = el('div', 'ege-cf__leagues');
    leagueBox.setAttribute('role', 'group');
    leagueBox.setAttribute('aria-label', 'Which cards');
    var leagueButtons = LEAGUES.map(function (l) {
      var b = el('button', 'fb-chip ege-filterchip ege-cf__league', l[1]);
      b.type = 'button';
      b.dataset.league = l[0];
      b.addEventListener('click', function () {
        if (s.league === l[0]) { return; }
        s.league = l[0];
        prune();
        changed();
      });
      leagueBox.appendChild(b);
      return b;
    });
    if (opts.leagues !== false) { bar.appendChild(leagueBox); }

    /* The search box, and the filters it could mean popping up under it. */
    var searchWrap = el('div', 'ege-cf__searchwrap');
    var searchBox = el('label', 'ege-cf__search');
    searchBox.appendChild(EGE.icon('search'));
    var input = el('input', 'ege-cf__input');
    input.type = 'search';
    input.placeholder = 'Search';
    input.setAttribute('aria-label', 'Search the cards');
    input.autocomplete = 'off';
    input.autocapitalize = 'off';
    input.setAttribute('autocorrect', 'off');
    input.spellcheck = false;
    input.enterKeyHint = 'search';
    input.value = s.q;
    searchBox.appendChild(input);
    var wipe = button('ege-cf__wipe', 'close', '', 'Clear the search');
    wipe.hidden = !s.q;
    searchBox.appendChild(wipe);
    searchWrap.appendChild(searchBox);
    var suggest = el('div', 'ege-cf__suggest');
    suggest.setAttribute('role', 'listbox');
    suggest.hidden = true;
    searchWrap.appendChild(suggest);
    bar.appendChild(searchWrap);

    var typing = null;
    input.addEventListener('input', function () {
      s.q = input.value;
      wipe.hidden = !s.q;
      window.clearTimeout(typing);
      /* A big collection is searched as the typing settles, not on every
         letter. */
      typing = window.setTimeout(function () { drawSuggest(); fire(); }, pool().length > 600 ? 120 : 30);
    });
    input.addEventListener('focus', function () {
      if (!sortMenu.pop.hidden || !filterMenu.pop.hidden) { close(); }
      if (s.q) { drawSuggest(); }
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); hideSuggest(); input.blur(); }
      if (e.key === 'Escape') { hideSuggest(); }
    });
    wipe.addEventListener('click', function (e) {
      e.preventDefault();
      input.value = '';
      s.q = '';
      wipe.hidden = true;
      hideSuggest();
      fire();
    });

    /* Sort and Filter, each a button and the menu under it. */
    function menu(className, icon, words, hint) {
      var wrap = el('div', 'ege-cf__menu ' + className);
      var b = button('ege-cf__open', icon, words, hint);
      b.setAttribute('aria-expanded', 'false');
      var pop = el('div', 'ege-cf__pop');
      pop.hidden = true;
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', hint);
      wrap.appendChild(b);
      wrap.appendChild(pop);
      bar.appendChild(wrap);
      b.addEventListener('click', function () { toggle(wrap, pop.hidden); });
      return { wrap: wrap, button: b, pop: pop };
    }
    var sortMenu = menu('ege-cf__menu--sort', 'sort', 'Sort', 'Sort');
    var filterMenu = menu('ege-cf__menu--filter', 'filter', 'Filter', 'Filter');

    var tools = opts.tools || null;
    if (tools) { tools.classList.add('ege-cf__tools'); bar.appendChild(tools); }

    /* The bin: everything back to how it opened. */
    var bin = button('ege-filterclear ege-cf__bin', 'delete', '', 'Reset the search, sort and filters');
    bin.addEventListener('click', function () {
      reset();
      if (opts.onReset) { opts.onReset(); }
    });
    bar.appendChild(bin);

    function toggle(wrap, on) {
      if (on) { close(); }
      var pop = wrap.querySelector('.ege-cf__pop');
      pop.hidden = !on;
      wrap.classList.toggle('is-open', on);
      wrap.querySelector('.ege-cf__open').setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on) {
        suggest.hidden = true;
        if (wrap === sortMenu.wrap) { drawSort(); } else { narrow = ''; drawFilter(); }
        openOne = { close: close, root: root };
        root.classList.add('is-open');
        /* All of it in sight, clear of the island along the bottom. */
        var box = pop.getBoundingClientRect();
        if (box.bottom > window.innerHeight && pop.scrollIntoView) {
          pop.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      } else {
        markOpen();
      }
    }

    /* Over whatever comes after it while a menu or the suggestions are
       out (the other side of the trade builder has a bar too). */
    function markOpen() {
      var out = !sortMenu.pop.hidden || !filterMenu.pop.hidden || !suggest.hidden;
      root.classList.toggle('is-open', out);
      if (!out && openOne && openOne.root === root) { openOne = null; }
    }

    function close() {
      [sortMenu, filterMenu].forEach(function (m) {
        if (!m.pop.hidden) {
          m.pop.hidden = true;
          m.wrap.classList.remove('is-open');
          m.button.setAttribute('aria-expanded', 'false');
        }
      });
      suggest.hidden = true;
      markOpen();
    }

    /* --- sorting -------------------------------------------------------- */

    function drawSort() {
      var pop = sortMenu.pop;
      pop.innerHTML = '';
      var list = el('div', 'ege-cf__options');
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', 'Sort');
      SORTS.forEach(function (o) {
        var on = s.sort === o.key;
        var b = el('button', 'ege-cf__option' + (on ? ' is-on' : ''));
        b.type = 'button';
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.appendChild(EGE.icon(o.icon));
        b.appendChild(el('span', 'ege-cf__optname', o.label));
        if (on) { b.appendChild(EGE.icon('check')); }
        b.addEventListener('click', function () {
          s.sort = o.key;
          close();
          sortMenu.button.focus({ preventScroll: true });
          changed();
        });
        list.appendChild(b);
      });
      pop.appendChild(list);
    }

    /* --- filtering ------------------------------------------------------

       A card gets through when it fits the league, the search, the page's
       own filters and every group of filters but `skip`: what a group's
       list offers is worked out with the group itself left out, so it can
       still add to what is on. */

    function tiers() { return s.rarity.filter(isTier); }
    function finishes() { return s.rarity.filter(function (r) { return !isTier(r); }); }

    var hits = { q: null, ids: {} };   /* the cards the search as typed finds */
    function fitsQuery(card, query) {
      if (!query.length) { return true; }
      var q = norm(s.q);
      if (hits.q !== q) { hits = { q: q, ids: {} }; }
      var known = hits.ids[card.id];
      if (known !== undefined) { return known; }
      return (hits.ids[card.id] = searchFits(card, query));
    }

    function searchFits(card, query) {
      var have = tokensOf(card);
      var nick = nickOf(card);
      var nos = null;
      return query.every(function (part) {
        if (part.serial) {
          nos = nos || serialMap()[card.id] || [];
          return nos.indexOf(part.serial) !== -1;
        }
        return part.alts.some(function (typed) {
          return have.some(function (w) { return fitsWord(typed, w); }) ||
            nick.some(function (w) { return fitsWord(typed, w); });
        });
      });
    }

    function passes(card, query, skip, league) {
      var lg = league || s.league;
      if (lg !== 'all' && (lg === 'nfl') !== Boolean(card.nfl)) { return false; }
      if (skip !== 'player' && s.player.length && s.player.indexOf(card.slug) === -1) { return false; }
      if (skip !== 'team' && s.team.length && s.team.indexOf(card.teamKey) === -1) { return false; }
      if (skip !== 'rating') {
        if (s.min != null && card.points < s.min) { return false; }
        if (s.max != null && card.points > s.max) { return false; }
      }
      if (skip !== 'rarity' && skip !== 'tier') {
        var t = tiers();
        if (t.length && t.indexOf(card.rarity) === -1) { return false; }
      }
      if (skip !== 'rarity' && skip !== 'finish') {
        var f = finishes();
        if (f.length && !f.some(function (x) { return x === 'holo2' ? card.holo2 : card.holo; })) { return false; }
      }
      if (skip !== 'event' && s.event.length && !s.event.some(function (e) {
        return e === 'costume' ? Boolean(card.costume) : card.eventKey === e;
      })) { return false; }
      for (var i = 0; i < extras.length; i += 1) {
        if (s.extras[extras[i].key] && !extras[i].fits(card)) { return false; }
      }
      return skip === 'query' || fitsQuery(card, query);
    }

    /* Each value a group could take, with how many cards it would leave:
       [{ value, name, count, logo }], in the group's order. */
    function options(group) {
      var query = compile(s.q);
      var all = pool();
      var counts = {};
      var latest = {};
      var named = {};
      function count(value, card) {
        if (value == null) { return; }
        counts[value] = (counts[value] || 0) + 1;
        if (!latest[value] || card.season > latest[value]) { latest[value] = card.season; }
        if (!named[value] && card.player) { named[value] = card.player.name; }
      }
      if (group === 'rarity') {
        all.forEach(function (card) {
          if (passes(card, query, 'tier')) { count(card.rarity, card); }
          if (passes(card, query, 'finish')) {
            if (card.holo) { count('holo', card); }
            if (card.holo2) { count('holo2', card); }
          }
        });
        return EGE.cards.RARITIES.slice().reverse().map(function (r) { return r.key; })
          .concat(FINISHES.map(function (f) { return f[0]; }))
          .map(function (k) { return { value: k, name: rarityName(k), count: counts[k] || 0, swatch: isTier(k) ? EGE.cards.rarity(k).color : null }; })
          .filter(function (o) { return o.count || s.rarity.indexOf(o.value) !== -1; });
      }
      all.forEach(function (card) {
        if (!passes(card, query, group)) { return; }
        if (group === 'player') { count(card.slug, card); }
        if (group === 'team') { count(card.teamKey, card); }
        if (group === 'event') {
          if (card.eventKey) { count(card.eventKey, card); }
          if (card.costume) { count('costume', card); }
        }
      });
      var picked = s[group] || [];
      picked.forEach(function (v) { if (!counts[v]) { counts[v] = 0; } });
      var out = Object.keys(counts).map(function (v) {
        if (group === 'player') {
          var six = EGE.players.filter(function (p) { return p.slug === v; })[0];
          return { value: v, name: six ? six.name : named[v] || nameOfPlayer(v), count: counts[v],
                   six: six ? EGE.players.indexOf(six) : -1 };
        }
        if (group === 'team') {
          var team = teamOf(v);
          return { value: v, name: teamName(v), count: counts[v], logo: team && team.logo, latest: latest[v] || 0 };
        }
        return { value: v, name: eventName(v), count: counts[v] };
      });
      if (group === 'player') {
        /* The six first, in their order, then the teammates by name. */
        out.sort(function (a, b) {
          if (a.six !== -1 || b.six !== -1) { return (a.six === -1 ? 99 : a.six) - (b.six === -1 ? 99 : b.six); }
          return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
        });
      } else if (group === 'team') {
        /* The latest first: a player's career, newest team on top. */
        out.sort(function (a, b) { return b.latest - a.latest || (a.name < b.name ? -1 : 1); });
      } else {
        var order = (EGE.cards.EVENTS || []).map(function (ev) { return ev.key; }).concat(['costume']);
        out.sort(function (a, b) { return order.indexOf(a.value) - order.indexOf(b.value); });
      }
      return out;
    }

    /* The lowest and highest rating the other filters leave. */
    function ratingSpan() {
      var query = compile(s.q);
      var lo = null;
      var hi = null;
      pool().forEach(function (card) {
        if (!passes(card, query, 'rating')) { return; }
        if (lo === null || card.points < lo) { lo = card.points; }
        if (hi === null || card.points > hi) { hi = card.points; }
      });
      return { lo: lo, hi: hi };
    }

    var filterTab = 'player';
    var narrow = '';           /* typed into the long lists' own box */

    function drawFilter() {
      var pop = filterMenu.pop;
      pop.innerHTML = '';

      if (extras.length) {
        var own = el('div', 'ege-cf__extras');
        extras.forEach(function (x) {
          var on = Boolean(s.extras[x.key]);
          var b = el('button', 'fb-chip ege-cf__extra' + (on ? ' is-active' : ''));
          b.type = 'button';
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (x.icon) { b.appendChild(EGE.icon(x.icon)); }
          b.appendChild(el('span', null, x.label));
          b.addEventListener('click', function () {
            s.extras[x.key] = !on;
            changed();
            drawFilter();
          });
          own.appendChild(b);
        });
        pop.appendChild(own);
      }

      var tabs = el('div', 'ege-cf__tabs');
      tabs.setAttribute('role', 'tablist');
      GROUPS.forEach(function (g) {
        var on = filterTab === g.key;
        var n = g.key === 'rating' ? (s.min != null || s.max != null ? 1 : 0) : s[g.key].length;
        var t = el('button', 'ege-cf__tab' + (on ? ' is-on' : ''));
        t.type = 'button';
        t.setAttribute('role', 'tab');
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.appendChild(EGE.icon(g.icon));
        t.appendChild(el('span', 'ege-cf__tabname', g.label));
        if (n) { t.appendChild(el('b', 'ege-cf__dot', String(n))); }
        t.addEventListener('click', function () {
          if (filterTab === g.key) { return; }
          filterTab = g.key;
          narrow = '';
          drawFilter();
        });
        tabs.appendChild(t);
      });
      pop.appendChild(tabs);

      var body = el('div', 'ege-cf__body');
      pop.appendChild(body);
      if (filterTab === 'rating') { drawRating(body); } else { drawList(body, filterTab); }

      var foot = el('div', 'ege-cf__foot');
      var done = button('fb-btn--primary ege-cf__done', 'check', 'Done', 'Done');
      done.addEventListener('click', function () { close(); filterMenu.button.focus({ preventScroll: true }); });
      foot.appendChild(done);
      pop.appendChild(foot);
    }

    /* Player, Team, Rarity or Event: a tap puts one on, or takes it off. */
    function drawList(body, group) {
      var all = options(group);
      var list = el('div', 'ege-cf__options');
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-multiselectable', 'true');

      function fill() {
        list.innerHTML = '';
        var want = compile(narrow).filter(function (p) { return p.alts; });
        var shown = all.filter(function (o) {
          if (!want.length) { return true; }
          var have = words(o.name + ' ' + (group === 'team' ? teamAlso(o.value) : ''));
          return want.every(function (p) {
            return p.alts.some(function (t) { return have.some(function (w) { return fitsWord(t, w); }); });
          });
        });
        if (!shown.length) {
          list.appendChild(el('p', 'fb-meta ege-cf__none', all.length ? 'No match.' : 'Nothing to filter here.'));
          return;
        }
        shown.forEach(function (o) {
          var on = s[group].indexOf(o.value) !== -1;
          var b = el('button', 'ege-cf__option' + (on ? ' is-on' : ''));
          b.type = 'button';
          b.setAttribute('role', 'option');
          b.setAttribute('aria-selected', on ? 'true' : 'false');
          if (o.logo) {
            var img = el('img', 'ege-cf__logo');
            img.src = o.logo;
            img.alt = '';
            img.loading = 'lazy';
            b.appendChild(img);
          } else if (o.swatch) {
            var dot = el('span', 'ege-cf__swatch');
            dot.style.background = o.swatch;
            b.appendChild(dot);
          } else {
            b.appendChild(EGE.icon(groupOf(group).icon));
          }
          b.appendChild(el('span', 'ege-cf__optname', o.name));
          b.appendChild(el('span', 'ege-cf__count', String(o.count)));
          b.appendChild(EGE.icon(on ? 'check' : 'add'));
          b.addEventListener('click', function () {
            var at = s[group].indexOf(o.value);
            if (at === -1) { s[group].push(o.value); } else { s[group].splice(at, 1); }
            changed();
            /* The other groups' lists move with it; this one is redrawn so
               its counts do too, the box keeping what was typed. */
            all = options(group);
            fill();
            markTabs();
          });
          list.appendChild(b);
        });
      }

      /* A long list (the NFL's teammates) gets a box of its own. */
      if (all.length > 8) {
        var find = el('label', 'ege-cf__search ege-cf__narrow');
        find.appendChild(EGE.icon('search'));
        var box = el('input', 'ege-cf__input');
        box.type = 'search';
        box.placeholder = 'Find a ' + groupOf(group).label.toLowerCase();
        box.setAttribute('aria-label', box.placeholder);
        box.autocomplete = 'off';
        box.autocapitalize = 'off';
        box.setAttribute('autocorrect', 'off');
        box.spellcheck = false;
        box.value = narrow;
        box.addEventListener('input', function () { narrow = box.value; fill(); });
        find.appendChild(box);
        body.appendChild(find);
      }
      body.appendChild(list);
      fill();
    }

    function markTabs() {
      Array.prototype.forEach.call(filterMenu.pop.querySelectorAll('.ege-cf__tab'), function (t, i) {
        var g = GROUPS[i];
        var n = g.key === 'rating' ? (s.min != null || s.max != null ? 1 : 0) : s[g.key].length;
        var dot = t.querySelector('.ege-cf__dot');
        if (!n && dot) { dot.remove(); }
        if (n) {
          if (!dot) { dot = el('b', 'ege-cf__dot'); t.appendChild(dot); }
          dot.textContent = String(n);
        }
      });
    }

    /* A rating range: from, to, either or both. The span the other filters
       leave is the boxes' placeholders. */
    function drawRating(body) {
      var span = ratingSpan();
      var row = el('div', 'ege-cf__range');
      function box(key, label, hint) {
        var lab = el('label', 'ege-cf__rangebox');
        lab.appendChild(el('span', 'fb-eyebrow', label));
        var inp = el('input', 'fb-input ege-cf__num');
        inp.type = 'number';
        inp.inputMode = 'decimal';
        inp.step = '0.1';
        inp.min = '0';
        inp.placeholder = hint == null ? '' : points(hint);
        inp.value = s[key] == null ? '' : String(s[key]);
        var wait = null;
        inp.addEventListener('input', function () {
          window.clearTimeout(wait);
          wait = window.setTimeout(function () {
            var n = inp.value.trim() === '' ? null : Number(inp.value);
            s[key] = n === null || isNaN(n) ? null : n;
            changed();
            markTabs();
          }, 250);
        });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
        lab.appendChild(inp);
        return lab;
      }
      row.appendChild(box('min', 'From', span.lo));
      row.appendChild(el('span', 'ege-cf__rangedash', '–'));
      row.appendChild(box('max', 'To', span.hi));
      body.appendChild(row);
    }

    /* A team's other names, for the boxes: its city and its letters. */
    function teamAlso(key) {
      var nflKey = EGE.nfl && EGE.nfl.keyForSite ? EGE.nfl.keyForSite(key) : null;
      var team = teamOf(key);
      return [team && team.school, nflKey, nflKey && EGE.nfl.city ? EGE.nfl.city(nflKey) : ''].join(' ');
    }

    /* --- the filters a search could mean -------------------------------- */

    function hideSuggest() {
      suggest.hidden = true;
      markOpen();
    }

    function drawSuggest() {
      suggest.innerHTML = '';
      var query = compile(s.q).filter(function (p) { return p.alts; });
      if (!query.length || norm(s.q).length < 2) { hideSuggest(); return; }
      var picks = [];
      ['player', 'team', 'event', 'rarity'].forEach(function (group) {
        options(group).forEach(function (o) {
          if (!o.count || s[group].indexOf(o.value) !== -1) { return; }
          var have = words(o.name + ' ' + (group === 'team' ? teamAlso(o.value) : ''));
          var fits = query.every(function (p) {
            return p.alts.some(function (t) { return have.some(function (w) { return fitsWord(t, w); }); });
          });
          if (fits) { picks.push({ group: group, o: o }); }
        });
      });
      picks = picks.slice(0, 6);
      if (!picks.length) { hideSuggest(); return; }
      picks.forEach(function (p) {
        var g = groupOf(p.group);
        var b = el('button', 'ege-cf__option ege-cf__sugg');
        b.type = 'button';
        b.setAttribute('role', 'option');
        b.appendChild(EGE.icon(g.icon));
        b.appendChild(el('span', 'ege-cf__sugggroup', g.label));
        b.appendChild(el('span', 'ege-cf__optname', p.o.name));
        b.appendChild(el('span', 'ege-cf__count', String(p.o.count)));
        b.appendChild(EGE.icon('add'));
        /* Kept from taking the focus first, so the keyboard stays up on a
           phone while the next one is typed. */
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () {
          s[p.group].push(p.o.value);
          s.q = '';
          input.value = '';
          wipe.hidden = true;
          hideSuggest();
          changed();
        });
        suggest.appendChild(b);
      });
      suggest.hidden = false;
      if (openOne && openOne.root !== root) { openOne.close(); }
      openOne = { close: close, root: root };
      root.classList.add('is-open');
    }

    /* --- what is on ------------------------------------------------------ */

    function drawChips() {
      chips.innerHTML = '';
      var list = [];
      extras.forEach(function (x) {
        if (s.extras[x.key]) {
          list.push({ icon: x.icon || 'filter', name: x.label, off: function () { s.extras[x.key] = false; } });
        }
      });
      ['player', 'team'].forEach(function (group) {
        s[group].forEach(function (v) {
          var name = group === 'team' ? teamName(v) : nameOfPlayer(v);
          list.push({ icon: groupOf(group).icon, name: name, logo: group === 'team' && teamOf(v) ? teamOf(v).logo : null,
                      off: function () { s[group] = s[group].filter(function (x) { return x !== v; }); } });
        });
      });
      if (s.min != null || s.max != null) {
        list.push({ icon: 'rating', name: s.min != null && s.max != null ? points(s.min) + '–' + points(s.max)
          : s.min != null ? points(s.min) + '+' : 'Up to ' + points(s.max),
          off: function () { s.min = null; s.max = null; } });
      }
      s.rarity.forEach(function (v) {
        list.push({ icon: 'rarity', name: rarityName(v), swatch: isTier(v) ? EGE.cards.rarity(v).color : null,
                    off: function () { s.rarity = s.rarity.filter(function (x) { return x !== v; }); } });
      });
      s.event.forEach(function (v) {
        list.push({ icon: 'event', name: eventName(v), off: function () { s.event = s.event.filter(function (x) { return x !== v; }); } });
      });
      chips.hidden = !list.length;
      list.forEach(function (c) {
        var b = el('button', 'ege-cf__chip');
        b.type = 'button';
        b.setAttribute('aria-label', 'Remove ' + c.name);
        b.title = 'Remove';
        if (c.logo) {
          var img = el('img', 'ege-cf__logo');
          img.src = c.logo;
          img.alt = '';
          b.appendChild(img);
        } else if (c.swatch) {
          var dot = el('span', 'ege-cf__swatch');
          dot.style.background = c.swatch;
          b.appendChild(dot);
        } else {
          b.appendChild(EGE.icon(c.icon));
        }
        b.appendChild(el('span', null, c.name));
        b.appendChild(EGE.icon('close'));
        b.addEventListener('click', function () {
          c.off();
          changed();
          if (!filterMenu.pop.hidden) { drawFilter(); }
        });
        chips.appendChild(b);
      });
    }

    function nameOfPlayer(slug) {
      var six = EGE.players.filter(function (p) { return p.slug === slug; })[0];
      if (six) { return six.name; }
      var mate = EGE.nflCards && EGE.nflCards.playerOf ? EGE.nflCards.playerOf(slug) : null;
      if (mate) { return mate.name; }
      var card = pool().filter(function (c) { return c.slug === slug; })[0];
      return card ? card.player.name : slug;
    }

    /* How many things are changed from how it opened. */
    function changes() {
      var n = 0;
      if (s.league !== (start.league || BLANK.league)) { n += 1; }
      if (s.sort !== (start.sort || BLANK.sort)) { n += 1; }
      if (s.q.trim()) { n += 1; }
      n += s.player.length + s.team.length + s.rarity.length + s.event.length;
      if (s.min != null || s.max != null) { n += 1; }
      extras.forEach(function (x) { if (Boolean(s.extras[x.key]) !== Boolean((start.extras || {})[x.key])) { n += 1; } });
      return n;
    }

    /* The bar as the state stands. */
    function mark() {
      leagueButtons.forEach(function (b) {
        var on = b.dataset.league === s.league;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var o = sortOf(s.sort);
      EGE.icon.label(sortMenu.button, o.icon, o.label, 'Sort: ' + o.label);
      sortMenu.button.appendChild(EGE.icon('down'));
      var n = s.player.length + s.team.length + s.rarity.length + s.event.length +
        (s.min != null || s.max != null ? 1 : 0) +
        extras.filter(function (x) { return s.extras[x.key]; }).length;
      EGE.icon.label(filterMenu.button, 'filter', 'Filter', 'Filter' + (n ? ', ' + n + ' on' : ''));
      if (n) { filterMenu.button.appendChild(el('b', 'ege-filtertoggle__count', String(n))); }
      filterMenu.button.classList.toggle('is-on', n > 0);
      bin.disabled = !changes() && !(opts.dirty && opts.dirty());
      drawChips();
    }

    function fire() {
      mark();
      if (opts.onChange) { opts.onChange(); }
    }

    /* Switched between EGE, NFL and All: a player, team or event the
       league has no cards of is dropped, so nothing is left filtering on
       what cannot show (Sam's cards under NFL). */
    function prune() {
      var still = { player: {}, team: {}, event: {} };
      pool().forEach(function (card) {
        if (s.league !== 'all' && (s.league === 'nfl') !== Boolean(card.nfl)) { return; }
        still.player[card.slug] = true;
        still.team[card.teamKey] = true;
        if (card.eventKey) { still.event[card.eventKey] = true; }
        if (card.costume) { still.event.costume = true; }
      });
      ['player', 'team', 'event'].forEach(function (group) {
        s[group] = s[group].filter(function (v) { return still[group][v]; });
      });
    }

    function changed() {
      fire();
      if (!suggest.hidden) { drawSuggest(); }
    }

    function reset(keep) {
      var sort = s.sort;
      s = fresh(start);
      if (keep && keep.sort) { s.sort = sort; }
      input.value = '';
      wipe.hidden = true;
      close();
      fire();
    }

    /* --- sorting a pile -------------------------------------------------- */

    function sorter(how) {
      var compare = EGE.cards.compare;
      if (how === 'rating') { return function (a, b) { return b.points - a.points || compare(a, b); }; }
      if (how === 'rating-low') { return function (a, b) { return a.points - b.points || compare(a, b); }; }
      if (how === 'serial' || how === 'serial-high') {
        var nos = serialMap();
        var high = how === 'serial-high';
        /* Each card by the copy that decides it: its best number going up,
           its highest coming down. A card with none known goes last. */
        var key = function (card) {
          var list = nos[card.id];
          if (!list || !list.length) { return null; }
          return high ? Math.max.apply(null, list) : Math.min.apply(null, list);
        };
        return function (a, b) {
          var x = key(a);
          var y = key(b);
          if (x === null || y === null) { return x === y ? compare(a, b) : x === null ? 1 : -1; }
          return (high ? y - x : x - y) || compare(a, b);
        };
      }
      if (how === 'latest' || how === 'oldest') {
        var first = firsts();
        var down = how === 'latest';
        return function (a, b) {
          var x = first[a.id] || '';
          var y = first[b.id] || '';
          if (!x || !y) { return x === y ? compare(a, b) : !x ? 1 : -1; }
          return x < y ? (down ? 1 : -1) : x > y ? (down ? -1 : 1) : compare(a, b);
        };
      }
      if (how === 'date' || how === 'date-old') {
        var sign = how === 'date' ? 1 : -1;
        /* One game's cards together: its performance, then its plays. */
        return function (a, b) {
          return sign * (b.season - a.season || b.week - a.week) ||
            (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0) ||
            (a.kind === b.kind ? (a.id < b.id ? -1 : 1) : a.kind === 'performance' ? -1 : 1);
        };
      }
      return compare;
    }

    mark();

    return {
      node: root,
      /* What of `cards` gets through, in the order picked. `league`, given,
         stands in for the bar's (the Library's merge button shows both). */
      apply: function (cards, over) {
        var query = compile(s.q);
        var league = over && over.league;
        return cards.filter(function (card) { return passes(card, query, null, league); }).sort(sorter(s.sort));
      },
      /* Whether one card gets through. */
      fits: function (card) { return passes(card, compile(s.q)); },
      /* For things that are not cards (the showcase's Player, Season and
         Team Cards): { nfl, slug, teamKey, words }. They get through the
         league, a player or team filter and the search; any other filter
         on hides them. */
      fitsItem: function (item) {
        if (s.league !== 'all' && (s.league === 'nfl') !== Boolean(item.nfl)) { return false; }
        if (s.rarity.length || s.event.length || s.min != null || s.max != null) { return false; }
        if (extras.some(function (x) { return s.extras[x.key]; })) { return false; }
        if (s.player.length && s.player.indexOf(item.slug) === -1) { return false; }
        if (s.team.length && s.team.indexOf(item.teamKey) === -1) { return false; }
        var query = compile(s.q);
        if (!query.length) { return true; }
        var have = words(item.words);
        return query.every(function (p) {
          return p.alts && p.alts.some(function (t) { return have.some(function (w) { return fitsWord(t, w); }); });
        });
      },
      /* The bar's state, a copy. */
      state: function () { return JSON.parse(JSON.stringify(s)); },
      /* Puts some of it straight on: { league, player: [slug] } from a
         Player Card's See his cards. `clear` takes the other filters off
         first. */
      set: function (patch, clear) {
        if (clear) {
          var sort = s.sort;
          s = fresh(start);
          s.sort = sort;
          input.value = '';
          wipe.hidden = true;
        }
        Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
        close();
        mark();
      },
      reset: reset,
      close: close,
      /* Redraw the bar's marks (the bin, the chips) after the page's own
         things changed. */
      refresh: mark,
      /* A key that changes whenever what gets through could. */
      key: function () { return JSON.stringify([s.league, s.sort, norm(s.q), s.player, s.team, s.rarity, s.event, s.min, s.max, s.extras]); },
      sort: function () { return s.sort; },
      /* Whether the binder puts the season over each season's cards. */
      grouped: function () { return Boolean(sortOf(s.sort).group); },
      changed: function () { return changes() > 0; },
      extra: function (key) { return Boolean(s.extras[key]); },
      /* A page's own filter still waiting on what it needs. */
      waiting: function () {
        return extras.some(function (x) { return s.extras[x.key] && x.waiting && x.waiting(); });
      },
      open: function () { return Boolean(openOne && openOne.root === root); }
    };
  }

  /* One tap outside the open menu, or Escape, closes it. A pick inside a
     menu can redraw it, so a tap on something no longer in the page was
     inside. */
  document.addEventListener('click', function (e) {
    if (!openOne || !e.target.isConnected) { return; }
    if (!openOne.root.contains(e.target)) { openOne.close(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openOne) { openOne.close(); }
  });

  /* --- a grid that draws as it is scrolled --------------------------------

     For a new picker: its cards a few rows at a time, then a few more each
     time the end comes within reach, the way the binder does. `root` is
     what scrolls (null for the page); `draw(card)` makes one. */
  function lazyGrid(grid, root, draw) {
    var list = [];
    var drawn = 0;
    var marker = el('div', 'ege-binder__more');
    marker.setAttribute('aria-hidden', 'true');
    function perRow() {
      var cols = window.getComputedStyle(grid).gridTemplateColumns;
      var n = cols && cols !== 'none' ? cols.trim().split(/\s+/).length : 0;
      return n || 4;
    }
    var watch = window.IntersectionObserver ? new window.IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; }) && marker.isConnected) { more(perRow() * 3); }
    }, { root: root || null, rootMargin: '0px 0px 400px 0px' }) : null;
    function more(n) {
      var upto = Math.min(list.length, drawn + n);
      var batch = document.createDocumentFragment();
      for (var i = drawn; i < upto; i += 1) { batch.appendChild(draw(list[i])); }
      drawn = upto;
      marker.remove();
      grid.appendChild(batch);
      if (drawn >= list.length) { return; }
      if (!watch) { more(list.length); return; }
      grid.appendChild(marker);
      watch.unobserve(marker);
      watch.observe(marker);
    }
    return {
      show: function (cards) {
        if (watch) { watch.unobserve(marker); }
        marker.remove();
        grid.innerHTML = '';
        list = cards;
        drawn = 0;
        more(perRow() * 5);
      }
    };
  }

  return {
    create: create,
    lazyGrid: lazyGrid,
    SORTS: SORTS,
    /* Whether any finder's menu is open (the Cards page holds its
       background refreshes while one is). */
    isOpen: function () { return Boolean(openOne); },
    closeAll: function () { if (openOne) { openOne.close(); } },
    /* For a test: how a word typed is matched. */
    matches: function (typed, card) {
      var query = compile(typed);
      var have = tokensOf(card);
      return query.every(function (p) {
        return p.alts && p.alts.some(function (t) { return have.some(function (w) { return fitsWord(t, w); }); });
      });
    }
  };
})();
