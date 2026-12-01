/* ==========================================================================
   EGE Football — the diamonds page
   Opened from the diamond balance in the nav (Sam, 2026-10-20): where the
   signed-in player's diamonds came from.

   Laid out the way Sam asked on 2026-12-01:
   - The six on top, a tile each with everything that player has paid this
     account, every season: their own games (game-w{week} in
     diamond_awards, only ever the account's own player) and the bonuses a
     Player Card on them paid (pc-{slug}-w{week}).
   - Under them the cards, each one tile for the lot: Team Cards (every win
     one paid, tc-{team}-w{week}, data/team-cards.js), Season Cards (every
     week one paid, nsc-{card season}-{slug}-w{week}, the six's included),
     the NFL Player Cards that paid before they were taken out on
     2026-11-18 (npc-w{week}), only while there are any, and Other: the
     holos made (card_merges.diamonds), the Library and event sets
     completed (each claim's reward) and the cards sold on the market (each
     sale's price), only while there is any.
   - Any tile opens a pop-up with every payment behind its total, a season
     at a time, newest first. A game row in a player's opens that game in
     their game log.
   - Bets, under it all: what the account's live bets have won and lost in
     all, a line of that running total one game at a time, and every game
     bet on with each bet's stake and what it came to (live_bet_log, which
     keeps a bet after its game is taken off).

   Nothing here is worked out again from the season files: it is what the
   ledger says was paid. The season files only put a score, an opponent and
   a booster beside a game.

   Signed-in players only, like the shop. js/app.js routes #diamonds here and
   calls render().

   Depends on: data/cards.js, data/team-cards.js, js/wallet.js, js/auth.js,
   js/cards.js (the Season Cards' faces).
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.diamondsView = (function () {
  'use strict';

  var GAMES_AT_A_TIME = 4;

  var state = {
    email: null,        /* whose page was last drawn */
    history: null,      /* { awards, merges, sets, eventSets, sales, bets } from EGE.wallet.diamondHistory */
    balance: null,
    betsShown: GAMES_AT_A_TIME,
    failed: false,
    pop: null,          /* the tile whose pop-up is open: a six slug, 'team', 'season', 'nfl' or 'other' */
    seasonFaces: null   /* { 'season:slug': nfl_season_cards row }, read the first time Season Cards opens */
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

  /* Every award sorted to the tile it belongs to: { six: { slug: { own,
     card, total, games: [{ season, week, game, own, card, rank }] } },
     team, season, nfl: { total, rows: [{ season, week, award }] } }. A game
     the account's own player played with their own Player Card on them is
     one row with both. */
  function ledger(awards, me) {
    var out = { six: {}, team: { total: 0, rows: [] }, season: { total: 0, rows: [] },
                nfl: { total: 0, rows: [] } };
    EGE.players.forEach(function (p) { out.six[p.slug] = { own: 0, card: 0, total: 0, games: [], byWeek: {} }; });

    awards.forEach(function (a) {
      var paid = Number(a.diamonds) || 0;
      if (!(paid > 0)) { return; }
      var season = Number(a.season);
      var own = /^game-w(\d+)$/.exec(a.award_key);
      var pc = /^pc-([a-z]+(?:-[a-z]+)*)-w(\d+)$/.exec(a.award_key);
      var npc = /^npc-w(\d+)$/.exec(a.award_key);
      var nsc = /^nsc-(\d{4})-(.+)-w(\d+)$/.exec(a.award_key);
      var tc = EGE.teamCards ? EGE.teamCards.awardOf(a.award_key) : null;

      if (own || pc) {
        var player = own ? me : EGE.playerBySlug(pc[1]);
        var six = player && out.six[player.slug];
        if (!six) { return; }
        var week = Number(own ? own[1] : pc[2]);
        var key = season + ':' + week;
        var row = six.byWeek[key];
        if (!row) {
          row = six.byWeek[key] = { season: season, week: week, game: EGE.gameInWeek(player, week, season),
                                    own: 0, card: 0, rank: null };
          six.games.push(row);
        }
        if (own) { row.own += paid; six.own += paid; }
        else { row.card += paid; six.card += paid; row.rank = rankIn(a.note); }
        six.total += paid;
        return;
      }
      var into = tc ? out.team : nsc ? out.season : npc ? out.nfl : null;
      if (!into) { return; }
      into.total += paid;
      into.rows.push({
        season: season,
        week: Number(tc ? tc.week : nsc ? nsc[3] : npc[1]),
        team: tc ? tc.team : null,
        card: nsc ? { season: Number(nsc[1]), slug: nsc[2] } : null,
        diamonds: paid,
        note: a.note
      });
    });

    function newest(a, b) { return b.season - a.season || b.week - a.week; }
    Object.keys(out.six).forEach(function (slug) { out.six[slug].games.sort(newest); });
    out.team.rows.sort(newest);
    out.season.rows.sort(newest);
    out.nfl.rows.sort(newest);
    return out;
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
    return at ? new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  }

  /* Which game a card is of, in a few words. */
  function cardWhat(card) {
    return card.season + ' · ' + (card.event || 'Week ' + card.week) + ' · ' +
      (card.kind === 'play' ? 'play' : card.kind === 'reward' ? 'event card' : 'performance');
  }

  /* --- the rows in a pop-up ---------------------------------------------------- */

  function result(game) {
    if (!game || !EGE.hasResult(game)) { return ''; }
    var r = game.result;
    var mark = r.teamScore > r.opponentScore ? 'W' : r.teamScore < r.opponentScore ? 'L' : 'T';
    return mark + ' ' + r.teamScore + '–' + r.opponentScore + ' ';
  }

  function versus(game) {
    return (game.home || game.neutral ? 'vs ' : 'at ') + game.opponent;
  }

  function paidCell(n) {
    var paid = el('span', 'ege-dgame__paid');
    paid.appendChild(gems(n, true));
    return paid;
  }

  function weekBadge(week) {
    var badge = el('span', 'ege-dpop__wk');
    badge.appendChild(el('span', 'ege-dpop__wklabel', 'Wk'));
    badge.appendChild(el('span', 'ege-dpop__wknum', String(week)));
    return badge;
  }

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

  /* One game of one of the six: the week, the score, why it paid (their own
     game and their Player Card, each with its share when it paid both),
     and what. Opens the game in their game log. */
  function sixRow(player, row) {
    var game = row.game;
    var link = el('a', 'ege-dgame');
    link.href = '#' + player.slug;
    link.title = 'Open ' + player.first + '’s game log at this game';
    link.addEventListener('click', function (e) {
      e.preventDefault();
      closePop();
      EGE.goToGame(player.slug, row.season, game ? game.week : row.week);
    });
    link.appendChild(weekBadge(row.week));

    var text = el('span', 'ege-dgame__text');
    var top = el('span', 'ege-dgame__top');
    top.appendChild(el('span', 'ege-dgame__name', game && game.opponent ? result(game) + versus(game) : 'Week ' + row.week));
    text.appendChild(top);

    var both = row.own > 0 && row.card > 0;
    if (row.own) {
      var bits = ['Your game'];
      if (game && game.stats) { bits.push(points(EGE.economy.fantasyPoints(game.stats)) + ' FPTS'); }
      var booster = game && EGE.boosterOn ? EGE.boosterOn(player, game) : null;
      if (booster) { bits.push(booster.name); }
      if (game && EGE.economy.playoffBoosted(row.season, game.playoff)) {
        bits.push('Playoff ' + EGE.economy.PLAYOFF_DIAMONDS + 'x');
      }
      var mine = el('span', 'ege-dgame__why', bits.join(' · '));
      if (both) { mine.appendChild(document.createTextNode(' · ')); mine.appendChild(gems(row.own, true)); }
      text.appendChild(mine);
    }
    if (row.card) {
      var rank = row.rank ? EGE.cards.playerRank(row.rank) : null;
      var why = rankLine(rank, (rank ? rank.name + ' ' : '') + 'Player Card' +
        (rank && rank.bonus ? ' · +' + Math.round(rank.bonus * 1000) / 10 + '%' : ''));
      if (both) { why.appendChild(document.createTextNode(' · ')); why.appendChild(gems(row.card, true)); }
      text.appendChild(why);
    }
    link.appendChild(text);
    link.appendChild(paidCell(row.own + row.card));
    return link;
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
    top.appendChild(el('span', 'ege-dgame__score', 'Week ' + row.week +
      (m ? ' · W ' + m[2] + '–' + m[3] + ' vs ' + (EGE.nfl.city(m[4]) || m[4]) : '')));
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
    if (six) { return face(six.headshot); }
    var held = state.seasonFaces && state.seasonFaces[card.season + ':' + card.slug];
    var shield = 'icon/packs/nfl-shield.webp';
    var img = face(held && held.espn && EGE.espnHeadshot ? EGE.espnHeadshot(held.espn, false, 96, 70) : shield,
                   held && held.espn ? '' : 'ege-dgame__face--shield');
    if (held && held.team && EGE.nfl && EGE.nfl.teams[held.team]) { img.style.background = EGE.nfl.teams[held.team].color; }
    img.addEventListener('error', function () {
      img.src = shield;
      img.classList.add('ege-dgame__face--shield');
      img.style.background = '';
    }, { once: true });
    return img;
  }

  function seasonRow(row) {
    var said = seasonNote(row.note);
    var line = el('div', 'ege-dgame');
    line.appendChild(seasonFace(row.card));
    var text = el('span', 'ege-dgame__text');
    var top = el('span', 'ege-dgame__top');
    var six = EGE.playerBySlug(row.card.slug);
    top.appendChild(el('span', 'ege-dgame__name', six ? six.name : said ? said.name : row.card.slug));
    top.appendChild(el('span', 'ege-dgame__score', row.card.season + ' card · Week ' + row.week));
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
    var top = el('span', 'ege-dgame__top');
    top.appendChild(el('span', 'ege-dgame__name', 'Week ' + row.week));
    text.appendChild(top);
    var said = /: (.+)$/.exec(String(row.note || ''));
    if (said) { text.appendChild(el('span', 'ege-dgame__why', said[1])); }
    line.appendChild(text);
    line.appendChild(paidCell(row.diamonds));
    return line;
  }

  function otherRow(item) {
    var row = el('div', 'ege-dgame ege-dother');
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

  /* --- the tiles ------------------------------------------------------------- */

  /* The tiles under the six, each with what it adds up to and what draws
     its pop-up: Team Cards and Season Cards always, the old NFL Player
     Cards and Other only once they have paid something. */
  function cardTiles(data, others) {
    var otherTotal = others.reduce(function (n, item) { return n + item.diamonds; }, 0);
    var teams = {};
    data.team.rows.forEach(function (row) { teams[row.team] = (teams[row.team] || 0) + row.diamonds; });
    var topTeams = Object.keys(teams).sort(function (a, b) { return teams[b] - teams[a]; }).slice(0, 3);
    var tiles = [
      { key: 'team', name: 'Team Cards', total: data.team.total,
        icons: topTeams.length ? topTeams.map(function (k) { return EGE.teamCards.teamOf(k); }) : null,
        icon: 'icon/packs/nfl-shield.webp' },
      { key: 'season', name: 'Season Cards', total: data.season.total, icon: 'icon/cardtabs/calendar.png' }
    ];
    if (data.nfl.total > 0) {
      tiles.push({ key: 'nfl', name: 'NFL Player Cards', total: data.nfl.total, icon: 'icon/packs/nfl-shield.webp' });
    }
    if (otherTotal > 0) {
      tiles.push({ key: 'other', name: 'Holos, Sets & Market', total: otherTotal, gem: true });
    }
    return tiles;
  }

  function sixTile(player, six) {
    var tile = el('button', 'ege-dtile ege-dtile--six');
    tile.type = 'button';
    tile.setAttribute('aria-label', player.name + ': ' + six.total + ' diamonds. Open every game');
    tile.appendChild(face(player.headshot, 'ege-dtile__face'));
    tile.appendChild(el('span', 'ege-dtile__name', player.first));
    var total = el('span', 'ege-dtile__total');
    total.appendChild(gems(six.total));
    tile.appendChild(total);
    tile.addEventListener('click', function () { openPop(player.slug); });
    return tile;
  }

  function cardTile(t) {
    var tile = el('button', 'ege-dtile ege-dtile--card');
    tile.type = 'button';
    tile.setAttribute('aria-label', t.name + ': ' + t.total + ' diamonds. Open every payment');
    var art = el('span', 'ege-dtile__art');
    if (t.icons) {
      art.classList.add('ege-dtile__art--teams');
      t.icons.forEach(function (team) {
        var coin = el('span', 'ege-dtile__coin');
        coin.style.background = team.color;
        var img = el('img', '');
        img.src = team.logo || 'icon/packs/nfl-shield.webp';
        img.alt = '';
        coin.appendChild(img);
        art.appendChild(coin);
      });
    } else if (t.gem) {
      art.classList.add('ege-dtile__art--gem');
      art.appendChild(el('span', 'ege-gem'));
    } else {
      var img = el('img', '');
      img.src = t.icon;
      img.alt = '';
      art.appendChild(img);
    }
    tile.appendChild(art);
    var words = el('span', 'ege-dtile__words');
    words.appendChild(el('span', 'ege-dtile__name', t.name));
    var total = el('span', 'ege-dtile__total');
    total.appendChild(gems(t.total));
    words.appendChild(total);
    tile.appendChild(words);
    tile.addEventListener('click', function () { openPop(t.key); });
    return tile;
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

  /* Rows a season at a time, newest first, each season headed with what it
     paid. `rows` are newest first already. */
  function bySeason(body, rows, draw) {
    var seasons = [];
    var at = {};
    rows.forEach(function (row) {
      if (!at[row.season]) { at[row.season] = { season: row.season, total: 0, rows: [] }; seasons.push(at[row.season]); }
      at[row.season].rows.push(row);
      at[row.season].total += row.own != null ? row.own + row.card : row.diamonds;
    });
    seasons.forEach(function (s) {
      var head = el('div', 'ege-dpop__season');
      head.appendChild(el('span', 'ege-dpop__seasonname', String(s.season)));
      var total = el('span', 'ege-dpop__seasontotal');
      total.appendChild(gems(s.total, true));
      head.appendChild(total);
      body.appendChild(head);
      s.rows.forEach(function (row) { body.appendChild(draw(row)); });
    });
  }

  /* Small totals under a pop-up's head: [[label, diamonds, picture?]]. */
  function splits(list) {
    var box = el('div', 'ege-dpop__splits');
    list.forEach(function (one) {
      var chip = el('span', 'ege-dpop__split');
      if (one[2]) {
        var img = el('img', 'ege-dpop__splitimg');
        img.src = one[2];
        img.alt = '';
        if (one[3]) { img.style.background = one[3]; }
        chip.appendChild(img);
      }
      chip.appendChild(el('span', 'ege-dpop__splitname', one[0]));
      chip.appendChild(gems(one[1]));
      box.appendChild(chip);
    });
    return box;
  }

  /* What a pop-up shows for a tile: { title, picture, total, splits, draw(body) }. */
  function popFor(key, data, others) {
    var me = EGE.auth.currentPlayer();
    var player = EGE.playerBySlug(key);
    if (player) {
      var six = data.six[key];
      var mine = me && me.slug === key;
      return {
        title: player.name, picture: player.headshot, total: six.total,
        splits: six.own && six.card ? [['Your games', six.own], ['Player Card', six.card]] : null,
        rows: six.games.length,
        empty: mine ? 'None of your games have paid yet.' : 'Their Player Card has not paid you yet.',
        draw: function (body) { bySeason(body, six.games, function (row) { return sixRow(player, row); }); }
      };
    }
    if (key === 'team') {
      var teams = {};
      data.team.rows.forEach(function (row) { teams[row.team] = (teams[row.team] || 0) + row.diamonds; });
      return {
        title: 'Team Cards', total: data.team.total, rows: data.team.rows.length,
        splits: Object.keys(teams).sort(function (a, b) { return teams[b] - teams[a]; }).map(function (k) {
          var team = EGE.teamCards.teamOf(k);
          return [team.short, teams[k], team.logo, team.color];
        }),
        empty: 'No Team Card has won you anything yet.',
        draw: function (body) { bySeason(body, data.team.rows, teamRow); }
      };
    }
    if (key === 'season') {
      var cards = {};
      var order = [];
      data.season.rows.forEach(function (row) {
        var k = row.card.season + ':' + row.card.slug;
        if (!cards[k]) {
          var said = seasonNote(row.note);
          var six = EGE.playerBySlug(row.card.slug);
          var name = six ? six.name : said ? said.name : row.card.slug;
          cards[k] = { name: name.split(' ').slice(-1)[0] + ' ' + row.card.season, total: 0 };
          order.push(k);
        }
        cards[k].total += row.diamonds;
      });
      return {
        title: 'Season Cards', total: data.season.total, rows: data.season.rows.length,
        splits: order.sort(function (a, b) { return cards[b].total - cards[a].total; })
          .map(function (k) { return [cards[k].name, cards[k].total]; }),
        empty: 'No Season Card has paid yet.',
        draw: function (body) { bySeason(body, data.season.rows, seasonRow); }
      };
    }
    if (key === 'nfl') {
      return {
        title: 'NFL Player Cards', total: data.nfl.total, rows: data.nfl.rows.length,
        draw: function (body) { bySeason(body, data.nfl.rows, nflRow); }
      };
    }
    var sum = { holo: 0, set: 0, sale: 0 };
    others.forEach(function (item) { sum[item.kind] += item.diamonds; });
    return {
      title: 'Holos, Sets & Market', total: sum.holo + sum.set + sum.sale, rows: others.length,
      splits: [['Holos', sum.holo], ['Sets', sum.set], ['Market', sum.sale]].filter(function (one) { return one[1] > 0; }),
      draw: function (body) {
        var list = el('div', 'ege-dpop__list');
        others.forEach(function (item) { list.appendChild(otherRow(item)); });
        body.appendChild(list);
      }
    };
  }

  /* Opens (or redraws) the pop-up behind a tile. */
  function openPop(key) {
    if (!state.history) { return; }
    state.pop = key;
    var data = ledger(state.history.awards, EGE.auth.currentPlayer());
    var pop = popFor(key, data, othersFrom(state.history));

    var fresh = !popBack;
    var keepScroll = 0;
    if (fresh) {
      popBack = el('div', 'fb-backdrop ege-dpop-back');
      popBack.addEventListener('click', function (ev) { if (ev.target === popBack) { closePop(); } });
      document.addEventListener('keydown', popKey);
      document.documentElement.classList.add('ege-dpop-open');
      document.body.appendChild(popBack);
    } else {
      var old = popBack.querySelector('.ege-dpop__body');
      keepScroll = old && old.dataset.key === key ? old.scrollTop : 0;
    }
    popBack.innerHTML = '';

    var box = el('div', 'fb-modal ege-dpop');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', pop.title + ' diamonds');
    box.tabIndex = -1;

    var head = el('div', 'fb-modal__head ege-dpop__head');
    if (pop.picture) { head.appendChild(face(pop.picture, 'ege-dpop__face')); }
    head.appendChild(el('span', 'fb-modal__title ege-dpop__title', pop.title));
    var total = el('span', 'ege-dpop__total');
    total.appendChild(gems(pop.total));
    head.appendChild(total);
    var shut = el('button', 'fb-modal__close', '×');
    shut.type = 'button';
    shut.setAttribute('aria-label', 'Close');
    shut.addEventListener('click', closePop);
    head.appendChild(shut);
    box.appendChild(head);

    if (pop.splits && pop.splits.length > 1) { box.appendChild(splits(pop.splits)); }

    var body = el('div', 'ege-dpop__body');
    body.dataset.key = key;
    if (pop.rows) { pop.draw(body); }
    else { body.appendChild(el('p', 'fb-meta ege-dpop__empty', pop.empty || 'Nothing yet.')); }
    box.appendChild(body);
    popBack.appendChild(box);
    body.scrollTop = keepScroll;
    if (fresh) { box.focus({ preventScroll: true }); }

    /* An NFL player's Season Card shows his face once the account's
       Season Cards are read: once a visit, and only for this pop-up. */
    if (key === 'season' && !state.seasonFaces && EGE.cardStore && EGE.cardStore.seasonCards &&
        data.season.rows.some(function (row) { return !EGE.playerBySlug(row.card.slug); })) {
      state.seasonFaces = {};
      var email = state.email;
      EGE.cardStore.seasonCards(email).then(function (rows) {
        if (state.email !== email) { return; }
        (rows || []).forEach(function (row) { state.seasonFaces[row.season + ':' + row.slug] = row; });
        if (state.pop === 'season') { openPop('season'); }
      });
    }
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
    var img = face(src || mark || 'icon/packs/nfl-shield.webp', src ? '' : 'ege-dgame__face--mark');
    if (color) { img.style.background = color; }
    if (src) {
      img.addEventListener('error', function () {
        img.src = mark || 'icon/packs/nfl-shield.webp';
        img.classList.add('ege-dgame__face--mark');
      }, { once: true });
    }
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

  /* --- the page ---------------------------------------------------------------- */

  function draw() {
    var sixBox = byId('diamondsSix');
    var cardsBox = byId('diamondsCards');
    var empty = byId('diamondsEmpty');
    sixBox.innerHTML = '';
    cardsBox.innerHTML = '';

    byId('diamondsBalance').textContent = typeof state.balance === 'number' ? state.balance : '—';

    if (!state.history) {
      empty.hidden = false;
      empty.textContent = state.failed ? 'Your diamonds could not be loaded. Try again in a moment.' : 'Loading…';
      byId('diamondsSixLabel').hidden = true;
      byId('diamondsCardsLabel').hidden = true;
      byId('diamondsBetsPanel').hidden = true;
      closePop();
      return;
    }
    empty.hidden = true;
    byId('diamondsSixLabel').hidden = false;
    byId('diamondsCardsLabel').hidden = false;

    var data = ledger(state.history.awards, EGE.auth.currentPlayer());
    var others = othersFrom(state.history);
    EGE.players.forEach(function (p) { sixBox.appendChild(sixTile(p, data.six[p.slug])); });
    cardTiles(data, others).forEach(function (t) { cardsBox.appendChild(cardTile(t)); });
    drawBets(state.history.bets);

    if (state.pop) { openPop(state.pop); }
  }

  /* Draws the page for whoever is signed in, from the ledger as it is now.
     The bets already opened with Show more, and a pop-up left open, stay
     as they are on a redraw of the same account's page. */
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
      state.betsShown = GAMES_AT_A_TIME;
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

  byId('diamondsBetsMore').addEventListener('click', function () {
    state.betsShown += GAMES_AT_A_TIME;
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
