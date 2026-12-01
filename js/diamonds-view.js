/* ==========================================================================
   EGE Football — the diamonds page
   Opened from the diamond balance in the nav (Sam, 2026-10-20): where the
   signed-in player's diamonds came from.

   Laid out the way Sam asked on 2026-12-01:
   - Earnings, a box a week, newest first, six at a time with Show more.
     The six on top, every one of them who played that week, the most
     paid first: his face on the League page's way (a circle on his team's
     colour at 60%, the team's mark at its foot), his name, his line the
     way the League page's Top Performers put it ("142 YDS, 2 TDS, 6 REC")
     and what he paid the account that week: its own game (game-w{week} in
     diamond_awards, only ever its own player) and its Player Card on him
     (pc-{slug}-w{week}) together.
   - Under them every other card that paid that week, one row each: Team
     Cards (each win, tc-{team}-w{week}, data/team-cards.js), Season Cards
     (each card's week, nsc-{card season}-{slug}-w{week}, the six's
     included) and, in the weeks they paid before they were taken out on
     2026-11-18, NFL Player Cards (npc-w{week}). A row looks like the
     six's, with its three best paid in circles (Team Cards' overlapping,
     Season Cards' side by side under overlapping portraits), and opens a
     pop-up of what made it up.
   - Bets: what the account's live bets have won and lost in all, a line of
     that running total one game at a time, and every game bet on with each
     bet's stake and what it came to (live_bet_log, which keeps a bet after
     its game is taken off).
   - Other Earnings: the holos made (card_merges.diamonds), the Library and
     event sets completed (each claim's reward) and the cards sold on the
     market (each sale's price), newest first.

   Nothing here is worked out again from the season files: it is what the
   ledger says was paid. The season files only put a line, a team and a
   score beside it.

   Signed-in players only, like the shop. js/app.js routes #diamonds here and
   calls render().

   Depends on: data/cards.js, data/team-cards.js, js/wallet.js, js/auth.js,
   js/cards.js (the Season Cards' faces).
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.diamondsView = (function () {
  'use strict';

  var WEEKS_AT_A_TIME = 6;
  var GAMES_AT_A_TIME = 4;
  var OTHERS_AT_A_TIME = 10;

  var state = {
    email: null,        /* whose page was last drawn */
    history: null,      /* { awards, merges, sets, eventSets, sales, bets } from EGE.wallet.diamondHistory */
    balance: null,
    shown: WEEKS_AT_A_TIME,
    betsShown: GAMES_AT_A_TIME,
    othersShown: OTHERS_AT_A_TIME,
    failed: false,
    pop: null,          /* the open pop-up: { kind: 'team' | 'season' | 'nfl', season, week } */
    seasonFaces: null   /* { 'season:slug': nfl_season_cards row }, read once a week on the page has an NFL player's Season Card */
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text != null) { node.textContent = text; }
    return node;
  }

  function byId(id) { return document.getElementById(id); }

  /* A diamond count with the diamond after it, the way prices are written:
     `signed` puts a plus on one over nothing and a minus on one under. */
  function gems(n, signed) {
    var text = signed && n < 0 ? '−' + Math.abs(n) : (signed && n > 0 ? '+' : '') + n;
    var wrap = el('span', 'ege-price', text);
    var gem = el('span', 'ege-gem');
    gem.setAttribute('role', 'img');
    gem.setAttribute('aria-label', 'diamonds');
    wrap.appendChild(gem);
    return wrap;
  }

  function points(n) {
    var shown = Math.round(n * 10) / 10;
    return (shown < 0 ? '−' : '') + Math.abs(shown).toFixed(1);
  }

  function face(src, className) {
    var img = el('img', 'ege-dgame__face' + (className ? ' ' + className : ''));
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    return img;
  }

  function paidCell(n) {
    var paid = el('span', 'ege-dgame__paid' + (n ? '' : ' is-none'));
    paid.appendChild(gems(n, true));
    return paid;
  }

  /* --- reading the ledger --------------------------------------------------- */

  /* The rank a Player Card bonus was paid at, out of its note ("Rare Sam
     Player Card, week 4 v ..."), or null for one that does not say. */
  function rankIn(note) {
    var hit = EGE.cards.PLAYER_RANKS.map(function (r) { return EGE.cards.playerRank(r.key); })
      .filter(function (r) { return r.bonus && String(note || '').indexOf(r.name + ' ') === 0; })[0];
    return hit ? hit.key : null;
  }

  /* A Season Card's week, out of its award's note ("Rare Saquon Barkley
     2031 Season Card, week 4: 18.3 FPTS, 60% +25%"): the rank it paid at,
     whose card and of which season, and how the week was paid. */
  var SEASON_NOTE = /^(.+) (\d{4}) Season Card, week (\d+): (.+)$/;

  function seasonNote(note) {
    var m = SEASON_NOTE.exec(String(note || ''));
    if (!m) { return null; }
    var name = m[1];
    var rank = EGE.cards.PLAYER_RANKS.map(function (r) { return EGE.cards.playerRank(r.key); })
      .filter(function (r) { return name.indexOf(r.name + ' ') === 0; })[0] || null;
    if (rank) { name = name.slice(rank.name.length + 1); }
    return { rank: rank, name: name, season: Number(m[2]), week: Number(m[3]), how: m[4] };
  }

  /* The awards a week at a time, newest first: [{ season, week, total,
     six: { slug: { own, card, rank } }, team, season, nfl: { total, rows:
     [{ season, week, team, card, diamonds, note }] } }]. The account's own
     game and its Player Card on its own player are one player's pay. */
  function weeksFrom(awards, me) {
    var byWeek = {};
    awards.forEach(function (a) {
      var paid = Number(a.diamonds) || 0;
      if (!(paid > 0)) { return; }
      var season = Number(a.season);
      var own = /^game-w(\d+)$/.exec(a.award_key);
      var pc = /^pc-([a-z]+(?:-[a-z]+)*)-w(\d+)$/.exec(a.award_key);
      var npc = /^npc-w(\d+)$/.exec(a.award_key);
      var nsc = /^nsc-(\d{4})-(.+)-w(\d+)$/.exec(a.award_key);
      var tc = EGE.teamCards ? EGE.teamCards.awardOf(a.award_key) : null;
      var player = own ? me : pc ? EGE.playerBySlug(pc[1]) : null;
      if ((own || pc) && !player) { return; }
      if (!own && !pc && !tc && !nsc && !npc) { return; }

      var week = Number(own ? own[1] : pc ? pc[2] : tc ? tc.week : nsc ? nsc[3] : npc[1]);
      var key = season + ':' + week;
      var box = byWeek[key] || (byWeek[key] = {
        season: season, week: week, total: 0, six: {},
        team: { total: 0, rows: [] }, cards: { total: 0, rows: [] }, nfl: { total: 0, rows: [] }
      });
      box.total += paid;
      if (player) {
        var mine = box.six[player.slug] || (box.six[player.slug] = { own: 0, card: 0, rank: null });
        if (own) { mine.own += paid; } else { mine.card += paid; mine.rank = rankIn(a.note); }
        return;
      }
      var into = tc ? box.team : nsc ? box.cards : box.nfl;
      into.total += paid;
      into.rows.push({
        season: season, week: week, team: tc ? tc.team : null,
        card: nsc ? { season: Number(nsc[1]), slug: nsc[2] } : null,
        diamonds: paid, note: a.note
      });
    });
    return Object.keys(byWeek).map(function (k) { return byWeek[k]; })
      .sort(function (a, b) { return b.season - a.season || b.week - a.week; });
  }

  /* --- everything else that paid ------------------------------------------- */

  function rewardDiamonds(reward) {
    return Math.max(0, Number(reward && reward.diamonds) || 0);
  }

  /* A set's name from its key, out of the Library's sets or an event's
     (`event` is its key). */
  function setName(key, event) {
    var set = (event ? EGE.cards.eventSets(event) : EGE.cards.sets()).filter(function (one) {
      return one.key === key;
    })[0];
    return set ? set.name : key;
  }

  function playerByEmail(email) {
    var low = String(email || '').toLowerCase();
    return EGE.players.filter(function (p) { return p.email && p.email.toLowerCase() === low; })[0] || null;
  }

  /* Holos made, sets completed and cards sold, as one list, newest first:
     [{ kind: 'holo' | 'set' | 'sale', at, diamonds, ... }]. */
  function othersFrom(history) {
    var out = [];
    (history.merges || []).forEach(function (m) {
      out.push({ kind: 'holo', at: m.merged_at, diamonds: m.diamonds, card: EGE.cards.byId(m.card_id) });
    });
    (history.sets || []).forEach(function (claim) {
      var paid = rewardDiamonds(claim.reward);
      if (!paid) { return; }
      out.push({ kind: 'set', at: claim.claimed_at, diamonds: paid,
                 name: setName(claim.set_key, false), group: 'Library set' });
    });
    (history.eventSets || []).forEach(function (claim) {
      var paid = rewardDiamonds(claim.reward);
      if (!paid) { return; }
      var whole = claim.set_key === claim.event_key;
      var ev = EGE.cards.eventOf(claim.event_key) || EGE.cards.GOLD_RUSH;
      out.push({ kind: 'set', at: claim.claimed_at, diamonds: paid, gold: true,
                 name: whole ? 'Every ' + ev.name + ' set' : setName(claim.set_key, ev.key),
                 group: ev.name + (whole ? ' reward' : ' set') });
    });
    (history.sales || []).forEach(function (sale) {
      if (!(sale.price > 0)) { return; }
      out.push({ kind: 'sale', at: sale.resolved_at, diamonds: sale.price, card: EGE.cards.byId(sale.card_id),
                 rarity: sale.rarity, buyer: playerByEmail(sale.buyer_email) });
    });
    return out.sort(function (a, b) { return new Date(b.at || 0) - new Date(a.at || 0); });
  }

  function day(at) {
    return at ? new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '';
  }

  /* Which game a card is of, in a few words. */
  function cardWhat(card) {
    return card.season + ' · ' + (card.event || 'Week ' + card.week) + ' · ' +
      (card.kind === 'play' ? 'play' : card.kind === 'reward' ? 'event card' : 'performance');
  }

  /* "Holos 14 · Sets 32 · Market 40", leaving out what has paid nothing. */
  function othersSplit(items) {
    var sum = { holo: 0, set: 0, sale: 0 };
    items.forEach(function (item) { sum[item.kind] += item.diamonds; });
    return [['Holos', sum.holo], ['Sets', sum.set], ['Market', sum.sale]]
      .filter(function (one) { return one[1] > 0; })
      .map(function (one) { return one[0] + ' ' + one[1]; })
      .join(' · ');
  }

  function otherRow(item) {
    var row = el('li', 'ege-dgame ege-dother');
    var card = item.card;
    var rarityKey = card ? card.rarity : item.rarity;
    var pip = el('span', 'ege-dother__pip', '◆');
    pip.style.color = item.kind === 'set'
      ? (item.gold ? EGE.cards.rarity('mystic').color : 'var(--fb-accent)')
      : EGE.cards.rarity(rarityKey).color;
    row.appendChild(pip);

    var text = el('span', 'ege-dgame__text');
    var top = el('span', 'ege-dgame__top');
    var bits = [];
    if (item.kind === 'set') {
      top.appendChild(el('span', 'ege-dgame__name', item.name));
      top.appendChild(el('span', 'ege-dgame__score', item.group));
      bits.push('Set completed');
    } else {
      top.appendChild(el('span', 'ege-dgame__name', card ? card.player.name : 'A card no longer out'));
      if (card) { top.appendChild(el('span', 'ege-dgame__score', cardWhat(card))); }
      if (item.kind === 'holo') {
        /* The card merged is a holo when what it made is a Holo II. */
        var two = Boolean(card && card.holo);
        bits.push(two ? 'Holo II made' : 'Holo made');
        if (card) {
          bits.push(EGE.cards.rarity(card.rarity).name +
            (card.eventKey ? ' ' + EGE.cards.eventOf(card.eventKey).name : '') + (card.costume ? ' costume' : ''));
          /* What it paid is a tenth of the holo's points, so those are
             the points it shows. */
          bits.push(points(card.points * EGE.cards.HOLO_OF) + (two ? ' FPTS Holo II' : ' FPTS holo'));
        }
      } else {
        bits.push('Sold on the Market' + (item.buyer ? ' to ' + item.buyer.first : ''));
        bits.push(EGE.cards.rarity(rarityKey).name + (card && card.holo2 ? ' Holo II' : card && card.holo ? ' holo' : ''));
      }
    }
    bits.push(day(item.at));
    text.appendChild(top);
    text.appendChild(el('span', 'ege-dgame__why', bits.filter(Boolean).join(' · ')));
    row.appendChild(text);
    row.appendChild(paidCell(item.diamonds));
    return row;
  }

  /* --- a week ----------------------------------------------------------------- */

  function rgbOf(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
  }

  /* The team one of the six played for that week: { color, logo }, an NFL
     team's from EGE.nfl, a college's from its own entry. */
  function sixTeam(player, season, week) {
    var team = EGE.teamFor ? EGE.teamFor(player, season, week) : null;
    if (!team) { return null; }
    var key = EGE.nfl && EGE.nfl.keyByName ? EGE.nfl.keyByName(team.school) : null;
    var nfl = key ? EGE.nfl.teams[key] : null;
    return {
      color: nfl ? nfl.color : team.color || team.ground || null,
      logo: (EGE.logoFor && EGE.logoFor(nfl ? nfl.name : team.school)) || team.logo || null
    };
  }

  /* His face as the League page draws one (Sam, 2026-12-01): his headshot
     cut to a circle on his team's colour at 60%, no outline, the team's
     mark at its foot. */
  /* A face the way the League page draws one (Sam, 2026-12-01): the
     headshot in a circle of the team's colour at 60%, the team's mark at
     its bottom right. `small` is a bet's or a pop-up row's size. A photo
     that will not load leaves the circle and the mark. */
  function roundFace(src, color, logo, small) {
    var wrap = el('span', 'ege-topperf__face ege-dsix__face' + (small ? ' is-small' : ''));
    var round = el('span', 'ege-teamchip__photo');
    var rgb = rgbOf(color);
    if (rgb) {
      round.style.background = 'rgba(' + rgb.join(', ') + ', .6)';
      round.classList.add('has-ground');
    }
    var img = el('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    img.addEventListener('error', function () { img.remove(); }, { once: true });
    round.appendChild(img);
    wrap.appendChild(round);
    if (logo) {
      var mark = el('img', 'ege-game__logo ege-topperf__logo');
      mark.src = logo;
      mark.alt = '';
      mark.loading = 'lazy';
      mark.addEventListener('error', function () { mark.remove(); }, { once: true });
      wrap.appendChild(mark);
    }
    return wrap;
  }

  function sixFace(player, team, small) {
    return roundFace(player.headshot, team && team.color, team && team.logo, small);
  }

  /* His numbers the way the League page's Top Performers put them (Sam,
     2026-11-10): a quarterback's "339 PYDS, 3 PTDS, 0 INT" (his rushing
     scores in place of the picks when there are more of them), anybody
     else's "142 YDS, 2 TDS, 6 REC". */
  function statLine(player, stats) {
    var s = stats || {};
    var n = function (v) { return Number(v) || 0; };
    if (player.position === 'QB') {
      var last = n(s.rushingTd) && n(s.rushingTd) >= n(s.interceptions)
        ? n(s.rushingTd) + ' RUTD' : n(s.interceptions) + ' INT';
      return n(s.passingYards) + ' PYDS, ' + n(s.passingTd) + ' PTDS, ' + last;
    }
    return (n(s.rushingYards) + n(s.receivingYards)) + ' YDS, ' + (n(s.rushingTd) + n(s.receivingTd)) + ' TDS, ' +
      n(s.receptions) + ' REC';
  }

  /* The six's rows in a week: every one of them who played it, and any
     who paid without (none should), the most paid first, the site's
     order on a tie. */
  function sixRows(box) {
    return EGE.players.map(function (player, i) {
      var game = EGE.gameInWeek(player, box.week, box.season);
      var played = Boolean(game && EGE.hasResult(game) && !game.injured && game.stats);
      var pay = box.six[player.slug] || { own: 0, card: 0, rank: null };
      return { player: player, game: played ? game : null, pay: pay, total: pay.own + pay.card, i: i };
    }).filter(function (row) { return row.game || row.total > 0; })
      .sort(function (a, b) { return b.total - a.total || a.i - b.i; });
  }

  /* One of the six in a week: his face, his name, his line, and what he
     paid. Opens his game log at that game. */
  function sixLine(row, box) {
    var player = row.player;
    var link = el('a', 'ege-dgame ege-dsix');
    link.href = '#' + player.slug;
    link.title = 'Open ' + player.first + '’s game log at this game';
    link.addEventListener('click', function (e) {
      e.preventDefault();
      EGE.goToGame(player.slug, box.season, box.week);
    });
    link.appendChild(sixFace(player, sixTeam(player, box.season, box.week)));
    var text = el('span', 'ege-dgame__text');
    text.appendChild(el('span', 'ege-dgame__name', player.name));
    text.appendChild(el('span', 'ege-dsix__line', row.game ? statLine(player, row.game.stats) : 'Did not play'));
    link.appendChild(text);
    link.appendChild(paidCell(row.total));
    return link;
  }

  /* A kind of card's circles, the six's size, the best paid in front (Sam,
     2026-12-01): a Team Card's mark on its team's colour, overlapping, the
     NFL shield, and a Season Card's face (a seat, below). */
  function coin(src, color, className) {
    var round = el('span', 'ege-dstack__coin' + (className ? ' ' + className : ''));
    if (color) { round.style.background = color; }
    var img = el('img');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    round.appendChild(img);
    return round;
  }

  function shieldCoin() { return coin('icon/packs/nfl-shield.webp', null, 'is-shield'); }

  /* A Season Card's face in its row (Sam, 2026-12-01): its circle of the
     team's colour at 60% beside the others, never under one, and the
     portrait standing in it, wider than the circle, so the portraits
     overlap while the circles don't. */
  function seat(src, color) {
    var wrap = el('span', 'ege-dstack__seat');
    var ground = el('span', 'ege-dstack__ground');
    var rgb = rgbOf(color);
    if (rgb) { ground.style.background = 'rgba(' + rgb.join(', ') + ', .6)'; }
    wrap.appendChild(ground);
    var img = el('img', 'ege-dstack__portrait');
    img.src = src;
    img.alt = '';
    img.loading = 'lazy';
    img.addEventListener('error', function () { img.remove(); }, { once: true });
    wrap.appendChild(img);
    return wrap;
  }

  function seasonCoin(card) {
    var six = EGE.playerBySlug(card.slug);
    if (six) {
      var team = sixTeam(six, card.season, 18);
      return seat(six.headshot, team && team.color);
    }
    var held = state.seasonFaces && state.seasonFaces[card.season + ':' + card.slug];
    if (!held || !held.espn || !EGE.espnHeadshot) { return shieldCoin(); }
    var nfl = held.team && EGE.nfl && EGE.nfl.teams[held.team];
    return seat(EGE.espnHeadshot(held.espn, false, 96, 70), nfl ? nfl.color : null);
  }


  function lastName(name) {
    var parts = String(name || '').trim().split(/\s+/);
    return parts.length > 1 ? parts.slice(1).join(' ') : parts[0] || '';
  }

  /* Who paid, best first: [{ circle, name }]. */
  function payers(kind, part) {
    if (kind === 'team') {
      var pay = {};
      var keys = [];
      part.rows.forEach(function (row) {
        if (!(row.team in pay)) { pay[row.team] = 0; keys.push(row.team); }
        pay[row.team] += row.diamonds;
      });
      keys.sort(function (x, y) { return pay[y] - pay[x]; });
      return keys.map(function (key) {
        var t = EGE.teamCards.teamOf(key);
        return { circle: function () { return coin(t.logo || 'icon/packs/nfl-shield.webp', t.color); }, name: t.short };
      });
    }
    if (kind === 'season') {
      return part.rows.slice().sort(function (x, y) { return y.diamonds - x.diamonds; }).map(function (row) {
        var six = EGE.playerBySlug(row.card.slug);
        var said = seasonNote(row.note);
        return {
          circle: function () { return seasonCoin(row.card); },
          name: lastName(six ? six.name : said ? said.name : row.card.slug)
        };
      });
    }
    var note = part.rows.length === 1 ? /: (.+)$/.exec(String(part.rows[0].note || '')) : null;
    return [{ circle: shieldCoin, name: note ? note[1] : '' }];
  }

  /* A kind of card in a week, the way the six are: its circles, its name,
     who paid under it, what it paid; a button, for its pop-up. */
  function cardLine(kind, part, box) {
    var line = el('button', 'ege-dgame ege-dcard');
    line.type = 'button';
    var who = payers(kind, part);
    var stack = el('span', 'ege-dstack' + (kind === 'season' ? ' ege-dstack--seats' : ''));
    who.slice(0, 3).forEach(function (one, i) {
      var circle = one.circle();
      var portrait = circle.querySelector('.ege-dstack__portrait');
      (portrait || circle).style.zIndex = String(3 - i);
      stack.appendChild(circle);
    });
    line.appendChild(stack);
    var name = kind === 'team' ? 'Team Cards' : kind === 'season' ? 'Season Cards' : 'NFL Player Cards';
    var text = el('span', 'ege-dgame__text');
    text.appendChild(el('span', 'ege-dgame__name', name));
    var names = who.map(function (one) { return one.name; }).filter(Boolean);
    if (names.length) {
      text.appendChild(el('span', 'ege-dsix__line',
        names.slice(0, 3).join(', ') + (names.length > 3 ? ' +' + (names.length - 3) : '')));
    }
    line.appendChild(text);
    line.appendChild(paidCell(part.total));
    line.setAttribute('aria-label', name + ', week ' + box.week + ' ' + box.season + ': ' + part.total +
      ' diamonds. Open what paid');
    line.addEventListener('click', function () { openPop({ kind: kind, season: box.season, week: box.week }); });
    return line;
  }


  /* The name a week goes by: its round in the playoffs where the six's
     games say one, else its number. */
  function weekName(box, rows) {
    var named = rows.filter(function (row) { return row.game && row.game.playoff && row.game.name; })[0];
    return (named ? named.game.name : 'Week ' + box.week) + ' · ' + box.season;
  }

  function weekBox(box) {
    var rows = sixRows(box);
    var node = el('article', 'ege-dweek');
    var head = el('div', 'ege-dweek__head');
    head.appendChild(el('span', 'ege-dweek__title', weekName(box, rows)));
    var total = el('span', 'ege-dweek__total');
    total.appendChild(gems(box.total, true));
    head.appendChild(total);
    node.appendChild(head);
    rows.forEach(function (row) { node.appendChild(sixLine(row, box)); });
    if (box.team.total > 0) { node.appendChild(cardLine('team', box.team, box)); }
    if (box.cards.total > 0) { node.appendChild(cardLine('season', box.cards, box)); }
    if (box.nfl.total > 0) { node.appendChild(cardLine('nfl', box.nfl, box)); }
    return node;
  }

  /* --- the rows in a pop-up ---------------------------------------------------- */

  function rankLine(rank, words) {
    var why = el('span', 'ege-dgame__why');
    if (rank) {
      var pip = el('span', 'ege-dgame__pip', '◆');
      pip.style.color = rank.color;
      why.appendChild(pip);
    }
    why.appendChild(document.createTextNode(words));
    return why;
  }

  /* A Team Card's win, out of its award's note ("Epic PIT Team Card, week
     5: won 31-17 v BAL"): the score and who, and the rank it paid at. */
  var TEAM_NOTE = /^(?:.*: )?(\S+) [A-Z]+ Team Card, week \d+: won (\d+)-(\d+) v ([A-Z]+)( at the playoff 2x)?$/;

  function teamRow(row) {
    var team = EGE.teamCards.teamOf(row.team);
    var line = el('div', 'ege-dgame ege-dgame--nfl ege-dgame--team');
    var mark = face(team.logo || 'icon/packs/nfl-shield.webp');
    mark.style.background = team.color;
    line.appendChild(mark);
    var text = el('span', 'ege-dgame__text');
    var top = el('span', 'ege-dgame__top');
    top.appendChild(el('span', 'ege-dgame__name', team.short));
    var m = TEAM_NOTE.exec(String(row.note || ''));
    if (m) {
      top.appendChild(el('span', 'ege-dgame__score', 'W ' + m[2] + '–' + m[3] + ' vs ' + (EGE.nfl.city(m[4]) || m[4])));
    }
    text.appendChild(top);
    var rank = m ? EGE.teamCards.rankInfo(m[1].toLowerCase()) : null;
    text.appendChild(rankLine(rank, (rank ? rank.name + ' ' : '') + 'Team Card' + (m && m[5] ? ' · Playoff 2x' : '')));
    line.appendChild(text);
    line.appendChild(paidCell(row.diamonds));
    return line;
  }

  /* A Season Card's face: one of the six's own headshot, an NFL player's
     ESPN one once the account's Season Cards are read, the NFL shield
     until then (or where ESPN has none). */
  function seasonFace(card) {
    var six = EGE.playerBySlug(card.slug);
    if (six) { return sixFace(six, sixTeam(six, card.season, 18), true); }
    var held = state.seasonFaces && state.seasonFaces[card.season + ':' + card.slug];
    if (!held || !held.espn || !EGE.espnHeadshot) { return face('icon/packs/nfl-shield.webp', 'ege-dgame__face--shield'); }
    var nfl = held.team && EGE.nfl && EGE.nfl.teams[held.team];
    return roundFace(EGE.espnHeadshot(held.espn, false, 96, 70), nfl ? nfl.color : null,
                     nfl && EGE.nfl.logo ? EGE.nfl.logo(held.team) : null, true);
  }

  function seasonRow(row) {
    var said = seasonNote(row.note);
    var line = el('div', 'ege-dgame');
    line.appendChild(seasonFace(row.card));
    var text = el('span', 'ege-dgame__text');
    var top = el('span', 'ege-dgame__top');
    var six = EGE.playerBySlug(row.card.slug);
    top.appendChild(el('span', 'ege-dgame__name', six ? six.name : said ? said.name : row.card.slug));
    top.appendChild(el('span', 'ege-dgame__score', row.card.season + ' Season Card'));
    text.appendChild(top);
    text.appendChild(rankLine(said && said.rank, said
      ? (said.rank ? said.rank.name + ' · ' : '') + said.how.replace(/, /g, ' · ')
      : 'Season Card'));
    line.appendChild(text);
    line.appendChild(paidCell(row.diamonds));
    return line;
  }

  /* A week's NFL Player Cards ("NFL Player Cards, week 4: 3 teammates"). */
  function nflRow(row) {
    var line = el('div', 'ege-dgame ege-dgame--nfl');
    line.appendChild(face('icon/packs/nfl-shield.webp'));
    var text = el('span', 'ege-dgame__text');
    text.appendChild(el('span', 'ege-dgame__name', 'NFL Player Cards'));
    var said = /: (.+)$/.exec(String(row.note || ''));
    if (said) { text.appendChild(el('span', 'ege-dgame__why', said[1])); }
    line.appendChild(text);
    line.appendChild(paidCell(row.diamonds));
    return line;
  }

  /* --- the pop-up -------------------------------------------------------------- */

  var popBack = null;

  function popKey(ev) { if (ev.key === 'Escape') { closePop(); } }

  function closePop() {
    state.pop = null;
    if (!popBack) { return; }
    popBack.remove();
    popBack = null;
    document.removeEventListener('keydown', popKey);
    document.documentElement.classList.remove('ege-dpop-open');
  }

  /* Opens (or redraws) the pop-up behind a week's card row: what each
     Team Card win, each Season Card or the NFL Player Cards paid that
     week, the most first. */
  function openPop(spec) {
    if (!state.history) { return; }
    var box = weeksFrom(state.history.awards, EGE.auth.currentPlayer()).filter(function (w) {
      return w.season === spec.season && w.week === spec.week;
    })[0];
    var part = box ? (spec.kind === 'team' ? box.team : spec.kind === 'season' ? box.cards : box.nfl) : null;
    if (!part || !part.rows.length) { closePop(); return; }
    state.pop = spec;

    var fresh = !popBack;
    if (fresh) {
      popBack = el('div', 'fb-backdrop ege-dpop-back');
      popBack.addEventListener('click', function (ev) { if (ev.target === popBack) { closePop(); } });
      document.addEventListener('keydown', popKey);
      document.documentElement.classList.add('ege-dpop-open');
      document.body.appendChild(popBack);
    }
    var old = popBack.querySelector('.ege-dpop__body');
    var keepScroll = old ? old.scrollTop : 0;
    popBack.innerHTML = '';

    var title = spec.kind === 'team' ? 'Team Cards' : spec.kind === 'season' ? 'Season Cards' : 'NFL Player Cards';
    var box2 = el('div', 'fb-modal ege-dpop');
    box2.setAttribute('role', 'dialog');
    box2.setAttribute('aria-modal', 'true');
    box2.setAttribute('aria-label', title + ', week ' + spec.week + ' ' + spec.season);
    box2.tabIndex = -1;

    var head = el('div', 'fb-modal__head ege-dpop__head');
    var words = el('span', 'ege-dpop__words');
    words.appendChild(el('span', 'fb-modal__title ege-dpop__title', title));
    words.appendChild(el('span', 'ege-dpop__when', weekName(box, sixRows(box))));
    head.appendChild(words);
    var total = el('span', 'ege-dpop__total');
    total.appendChild(gems(part.total, true));
    head.appendChild(total);
    var shut = el('button', 'fb-modal__close', '×');
    shut.type = 'button';
    shut.setAttribute('aria-label', 'Close');
    shut.addEventListener('click', closePop);
    head.appendChild(shut);
    box2.appendChild(head);

    var body = el('div', 'ege-dpop__body');
    var draw = spec.kind === 'team' ? teamRow : spec.kind === 'season' ? seasonRow : nflRow;
    part.rows.slice().sort(function (a, b) { return b.diamonds - a.diamonds; })
      .forEach(function (row) { body.appendChild(draw(row)); });
    box2.appendChild(body);
    popBack.appendChild(box2);
    body.scrollTop = keepScroll;
    if (fresh) { box2.focus({ preventScroll: true }); }
  }

  /* --- bets ------------------------------------------------------------------- */

  function team(key) { return (EGE.nfl && EGE.nfl.teams[key]) || { name: key, color: '#1d2416' }; }

  function nick(key) { return team(key).name.split(' ').slice(-1)[0]; }

  function lineText(n) { return (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n); }

  function times(x) {
    var n = Number(x);
    return (n % 1 ? String(Math.round(n * 100) / 100) : n.toFixed(1)) + '×';
  }

  /* What a settled bet was and came to, out of its log row: the pick in
     words the live page uses ("Chiefs +3.5", "Cooper Clark O/U ...").
     The bet as the menu had it is in `bet` ({ kind, half, line, label,
     who, pick }). */
  function betWords(row) {
    var b = row.bet || {};
    var pick = b.pick || {};
    var kind = b.kind;
    if (kind === 'spread') {
      var side = pick.t || (row.pick === 'home' ? row.home : row.pick === 'away' ? row.away : null);
      return {
        name: side ? nick(side) + (typeof pick.line === 'number' ? ' ' + lineText(pick.line) : '') : 'Spread',
        what: b.half ? 'Halftime spread' : 'Spread', team: side, who: null
      };
    }
    if (kind === 'td') {
      return { name: pick.n || 'Touchdown', what: b.half ? '2nd half touchdown' : 'Anytime touchdown',
               team: pick.t, who: pick.n ? pick : null };
    }
    if (kind === 'prop' && b.who) {
      return { name: b.who.n,
               what: (row.pick === 'over' ? 'Over ' : row.pick === 'under' ? 'Under ' : '') + b.line + ' ' +
                     String(b.label || '').toLowerCase(),
               team: b.who.t, who: b.who };
    }
    return { name: 'Bet', what: row.market, team: null, who: null };
  }

  /* A pick's picture: his headshot (one of the six's own, else ESPN's) on
     his team's colour, or the team's mark for a side of the spread. */
  function betFace(words) {
    var color = words.team ? team(words.team).color : null;
    var mark = words.team && EGE.nfl && EGE.nfl.logo ? EGE.nfl.logo(words.team) : null;
    var who = words.who;
    var six = who && who.g ? EGE.playerBySlug(who.g) : null;
    var src = six ? six.headshot : who && who.e && EGE.espnHeadshot ? EGE.espnHeadshot(who.e, who.c, 96, 70) : null;
    if (src) { return roundFace(src, color, mark, true); }
    var img = face(mark || 'icon/packs/nfl-shield.webp', 'ege-dgame__face--mark');
    if (color) { img.style.background = color; }
    return img;
  }

  function net(row) { return (Number(row.payout) || 0) - (Number(row.stake) || 0); }

  function netCell(n, push) {
    var cell = el('span', 'ege-dgame__paid ege-dnet' + (push ? ' is-push' : n > 0 ? ' is-up' : n < 0 ? ' is-down' : ''));
    if (push) { cell.textContent = 'Push'; } else { cell.appendChild(gems(n, true)); }
    return cell;
  }

  function betRow(row) {
    var words = betWords(row);
    var line = el('div', 'ege-dgame');
    line.appendChild(betFace(words));
    var text = el('span', 'ege-dgame__text');
    var top = el('span', 'ege-dgame__top');
    top.appendChild(el('span', 'ege-dgame__name', words.name));
    text.appendChild(top);
    var won = row.payout > row.stake;
    var push = row.payout > 0 && row.payout === row.stake;
    text.appendChild(el('span', 'ege-dgame__why', words.what + ' · ' + times(row.x) + ' · ' +
      row.stake + ' bet' + (won ? ' · Won' : push ? '' : ' · Lost')));
    line.appendChild(text);
    line.appendChild(netCell(net(row), push));
    return line;
  }

  /* The bets a game at a time, newest game first: [{ id, season, week,
     home, away, at, net, bets: [...] }]. */
  function betGames(rows) {
    var games = [];
    var at = {};
    rows.forEach(function (row) {
      var g = at[row.game_id + '|' + row.season + '|' + row.week];
      if (!g) {
        g = at[row.game_id + '|' + row.season + '|' + row.week] = {
          id: row.game_id, season: Number(row.season), week: Number(row.week), home: row.home, away: row.away,
          at: 0, net: 0, bets: []
        };
        games.push(g);
      }
      g.bets.push(row);
      g.net += net(row);
      g.at = Math.max(g.at, Date.parse(row.settled_at) || 0);
    });
    games.forEach(function (g) { g.bets.sort(function (a, b) { return a.bet_id - b.bet_id; }); });
    return games.sort(function (a, b) { return b.at - a.at; });
  }

  function betGameBox(g) {
    var node = el('article', 'ege-dweek');
    var head = el('div', 'ege-dweek__head');
    head.appendChild(el('span', 'ege-dweek__title', 'Week ' + g.week + ' · ' + g.season + ' · ' +
      nick(g.away) + ' at ' + nick(g.home)));
    var total = el('span', 'ege-dweek__total ege-dnet' + (g.net > 0 ? ' is-up' : g.net < 0 ? ' is-down' : ''));
    total.appendChild(gems(g.net, true));
    head.appendChild(total);
    node.appendChild(head);
    g.bets.forEach(function (row) { node.appendChild(betRow(row)); });
    return node;
  }

  /* The running total of what bets have won and lost, a game at a time
     from the first, as a line over the zero (one series: no legend, the
     panel names it). Hover or touch a game for what it came to. */
  var SVG = 'http://www.w3.org/2000/svg';

  function svg(tag, attrs) {
    var node = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  function betChart(games) {
    var wrap = el('div', 'ege-dchart');
    /* The plot sits inside the box with room round it, so the end dot and
       the top and bottom of the line never touch its edges. */
    var plot = el('div', 'ege-dchart__plot');
    wrap.appendChild(plot);
    var chrono = games.slice().reverse();
    var run = 0;
    var pts = [{ total: 0, game: null }].concat(chrono.map(function (g) { run += g.net; return { total: run, game: g }; }));
    var W = 720;
    var H = 150;
    var padL = 0;
    var padR = 0;
    var padT = 0;
    var padB = 0;
    var hi = Math.max(0, Math.max.apply(null, pts.map(function (p) { return p.total; })));
    var lo = Math.min(0, Math.min.apply(null, pts.map(function (p) { return p.total; })));
    if (hi === lo) { hi = lo + 10; }
    function x(i) { return padL + (W - padL - padR) * (pts.length === 1 ? 0 : i / (pts.length - 1)); }
    function y(v) { return padT + (H - padT - padB) * (hi - v) / (hi - lo); }

    var chart = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', class: 'ege-dchart__svg',
                             role: 'img',
                             'aria-label': 'Bets, all time: ' + (run >= 0 ? 'up ' : 'down ') + Math.abs(run) +
                               ' diamonds over ' + chrono.length + (chrono.length === 1 ? ' game' : ' games') });
    chart.appendChild(svg('line', { x1: 0, x2: W, y1: y(0), y2: y(0), class: 'ege-dchart__zero' }));
    var path = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.total).toFixed(1); }).join(' ');
    chart.appendChild(svg('path', { d: path + ' L' + x(pts.length - 1).toFixed(1) + ' ' + y(0).toFixed(1) +
                                     ' L' + x(0).toFixed(1) + ' ' + y(0).toFixed(1) + ' Z', class: 'ege-dchart__area' }));
    chart.appendChild(svg('path', { d: path, class: 'ege-dchart__line' }));
    var cross = svg('line', { x1: 0, x2: 0, y1: 0, y2: H, class: 'ege-dchart__cross' });
    cross.style.display = 'none';
    chart.appendChild(cross);
    plot.appendChild(chart);

    /* The dots sit over the stretched picture as HTML, so they stay round. */
    function dot(i, className) {
      var d = el('span', 'ege-dchart__dot' + (className ? ' ' + className : ''));
      d.style.left = (100 * x(i) / W) + '%';
      d.style.top = (100 * y(pts[i].total) / H) + '%';
      return d;
    }
    plot.appendChild(dot(pts.length - 1, 'is-end'));
    var hover = dot(0, 'is-hover');
    hover.hidden = true;
    plot.appendChild(hover);

    /* The top, the zero and the bottom, wherever they fall. */
    var axis = el('div', 'ege-dchart__axis');
    [hi, 0, lo].filter(function (v, i, all) { return all.indexOf(v) === i; }).forEach(function (v) {
      var tick = el('span', 'ege-dchart__tick', v ? lineText(v) : '0');
      tick.style.top = (100 * y(v) / H) + '%';
      axis.appendChild(tick);
    });
    plot.appendChild(axis);

    var tip = el('div', 'ege-dchart__tip');
    tip.hidden = true;
    plot.appendChild(tip);

    function show(ev) {
      var box = chart.getBoundingClientRect();
      if (!box.width) { return; }
      var at = (ev.clientX - box.left) / box.width * W;
      var i = Math.max(1, Math.min(pts.length - 1, Math.round((at - padL) / (W - padL - padR) * (pts.length - 1))));
      var p = pts[i];
      if (!p || !p.game) { return; }
      cross.setAttribute('x1', x(i));
      cross.setAttribute('x2', x(i));
      cross.style.display = '';
      hover.hidden = false;
      hover.style.left = (100 * x(i) / W) + '%';
      hover.style.top = (100 * y(p.total) / H) + '%';
      tip.innerHTML = '';
      tip.appendChild(el('span', 'ege-dchart__tiphead', 'Week ' + p.game.week + ' · ' + p.game.season +
        ' · ' + nick(p.game.away) + ' at ' + nick(p.game.home)));
      var line = el('span', 'ege-dchart__tipline');
      line.appendChild(document.createTextNode('Game '));
      line.appendChild(gems(p.game.net, true));
      line.appendChild(document.createTextNode(' · All time '));
      line.appendChild(gems(p.total, true));
      tip.appendChild(line);
      tip.hidden = false;
      var left = 100 * x(i) / W;
      tip.style.left = left + '%';
      tip.classList.toggle('is-left', left > 60);
    }
    function hide() { cross.style.display = 'none'; hover.hidden = true; tip.hidden = true; }
    wrap.addEventListener('pointermove', show);
    wrap.addEventListener('pointerdown', show);
    wrap.addEventListener('pointerleave', hide);
    return wrap;
  }

  function drawBets(rows) {
    var panel = byId('diamondsBetsPanel');
    /* The log not there (the schema not run since) or not read: no panel,
       rather than one that says nothing was bet. */
    panel.hidden = !Array.isArray(rows);
    if (panel.hidden) { return; }
    var games = betGames(rows);
    var all = rows.reduce(function (n, row) { return n + net(row); }, 0);
    var won = rows.filter(function (row) { return row.payout > row.stake; }).length;

    var head = byId('diamondsBetsNet');
    head.innerHTML = '';
    head.className = 'ege-ovr ege-ovr--head ege-dnethead' + (all > 0 ? ' is-up' : all < 0 ? ' is-down' : '');
    head.appendChild(el('span', 'ege-ovr__label', 'All time'));
    var value = el('span', 'ege-ovr__value');
    value.appendChild(gems(all, true));
    head.appendChild(value);
    byId('diamondsBetsMeta').textContent = rows.length
      ? rows.length + (rows.length === 1 ? ' bet' : ' bets') + ' · ' + won + ' won'
      : '';

    var chart = byId('diamondsBetsChart');
    chart.innerHTML = '';
    if (games.length) { chart.appendChild(betChart(games)); }
    chart.hidden = !games.length;

    var list = byId('diamondsBets');
    list.innerHTML = '';
    games.slice(0, state.betsShown).forEach(function (g) { list.appendChild(betGameBox(g)); });
    byId('diamondsBetsEmpty').hidden = games.length > 0;
    byId('diamondsBetsMore').hidden = games.length <= state.betsShown;
  }

  /* An NFL player's Season Card shows his face once the account's Season
     Cards are read: once a visit, when a week on the page has one. */
  function loadSeasonFaces(weeks) {
    if (state.seasonFaces || !EGE.cardStore || !EGE.cardStore.seasonCards) { return; }
    var need = weeks.some(function (box) {
      return box.cards.rows.some(function (row) { return !EGE.playerBySlug(row.card.slug); });
    });
    if (!need) { return; }
    state.seasonFaces = {};
    var email = state.email;
    EGE.cardStore.seasonCards(email).then(function (rows) {
      if (state.email !== email) { return; }
      (rows || []).forEach(function (row) { state.seasonFaces[row.season + ':' + row.slug] = row; });
      draw();
    });
  }

  /* --- the page ---------------------------------------------------------------- */

  function draw() {
    var games = byId('diamondsGames');
    var empty = byId('diamondsEmpty');
    var more = byId('diamondsMore');
    games.innerHTML = '';

    byId('diamondsBalance').textContent = typeof state.balance === 'number' ? state.balance : '—';

    if (!state.history) {
      empty.hidden = false;
      empty.textContent = state.failed ? 'Your diamonds could not be loaded. Try again in a moment.' : 'Loading…';
      more.hidden = true;
      byId('diamondsBetsPanel').hidden = true;
      byId('diamondsOtherPanel').hidden = true;
      closePop();
      return;
    }

    var weeks = weeksFrom(state.history.awards, EGE.auth.currentPlayer());
    weeks.slice(0, state.shown).forEach(function (box) { games.appendChild(weekBox(box)); });
    loadSeasonFaces(weeks.slice(0, state.shown));
    empty.hidden = weeks.length > 0;
    empty.textContent = 'No games have paid you diamonds yet.';
    more.hidden = weeks.length <= state.shown;

    drawBets(state.history.bets);

    var others = othersFrom(state.history);
    byId('diamondsOtherPanel').hidden = !others.length;
    var list = byId('diamondsOthers');
    list.innerHTML = '';
    others.slice(0, state.othersShown).forEach(function (item) { list.appendChild(otherRow(item)); });
    byId('diamondsOtherMeta').textContent = othersSplit(others);
    byId('diamondsOtherMore').hidden = others.length <= state.othersShown;

    if (state.pop) { openPop(state.pop); }
  }

  /* Draws the page for whoever is signed in, from the ledger as it is now.
     What has been opened with Show more, and a pop-up left open, stay as
     they are on a redraw of the same account's page. */
  function render() {
    var player = EGE.auth.currentPlayer();
    byId('diamondsLocked').hidden = Boolean(player);
    byId('diamondsContent').hidden = !player;
    if (!player) { closePop(); return; }

    if (state.email !== player.email) {
      closePop();
      state.email = player.email;
      state.history = null;
      state.balance = null;
      state.shown = WEEKS_AT_A_TIME;
      state.betsShown = GAMES_AT_A_TIME;
      state.othersShown = OTHERS_AT_A_TIME;
      state.seasonFaces = null;
    }
    state.failed = false;
    draw();

    var email = player.email;
    Promise.all([
      EGE.wallet.diamondHistory(email),
      EGE.wallet.diamondsFor(email)
    ]).then(function (both) {
      if (state.email !== email) { return; }
      state.failed = !both[0];
      if (both[0]) { state.history = both[0]; }
      if (typeof both[1] === 'number') { state.balance = both[1]; }
      draw();
    });
  }

  byId('diamondsMore').addEventListener('click', function () {
    state.shown += WEEKS_AT_A_TIME;
    draw();
  });

  byId('diamondsBetsMore').addEventListener('click', function () {
    state.betsShown += GAMES_AT_A_TIME;
    draw();
  });

  byId('diamondsOtherMore').addEventListener('click', function () {
    state.othersShown += OTHERS_AT_A_TIME;
    draw();
  });

  /* Leaving the page takes its pop-up with it. */
  window.addEventListener('hashchange', function () {
    if (window.location.hash !== '#diamonds') { closePop(); }
  });

  return {
    render: render
  };
})();
