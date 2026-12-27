/* ==========================================================================
   EGE Football — NFL cards
   The six's NFL teammates in the card game (Sam, 2026-11-06): their
   touchdowns and their games, from 2024 on, pulled out of the NFL Pack.

   Where they come from
   -------------------
   The NFL sim's box scores (sim_box_scores in Supabase, the League page's
   every-game box score), a week at a time as each week is published. The
   page asks nfl_card_lines in supabase/schema.sql for the weeks out, naming
   the teams the six were on in each (EGE.teamKeyFor, so a trade or a
   signing moves who his teammates are from that week on), and gets back
   those teams' lines and every game's scoring plays. js/cards.js does the
   asking and keeps what comes back in the browser, so a week is only ever
   read once; take() hands it here.

   A teammate's game is a PERFORMANCE card when he had at least one carry,
   catch or defensive stat in it (a tackle, a sack, an interception, a pass
   broken up, a forced fumble or a defensive touchdown), and every
   touchdown he scored or threw is a PLAY card. The six's own games and
   touchdowns are their own cards already (data/cards.js), so they are left
   out here, but a teammate's pass that one of the six caught is the
   teammate's card.

     n:2025:dj-moore:5        D.J. Moore's week 5 game in 2025
     nt:2025:dj-moore:5:0     his first touchdown of that game

   A teammate is named for his name ('dj-moore'). Two different players
   with one name -- they would have to be teammates of the six both -- are
   told apart by position on the second one to turn up ('josh-allen-edge').

   Grading
   -------
   As the six's cards are graded (data/cards.js): a performance on its
   fantasy points times its position's share, against the bars an NFL game
   of the six's is held to; a play on its yards as though it were run in
   (yards / 10, +6, +0.5 for a catch), +3 for a game-winning one. A defender
   is scored IDP style (DEFENSE below) and graded on his own share. A
   kickoff, punt or interception return for a touchdown has no yardage in
   the box score, so it is graded Epic. Iconic is the biggest game of
   each finished season (crown, below), nothing else.

   Nothing here touches the six's cards, packs or sets: an NFL card is only
   in the NFL Pack and the NFL sets, and the Library's other sets never take
   one.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.nflCards = (function () {
  'use strict';

  /* The first season of the six's teammates' cards: the first all six
     played in the NFL, with every player's box score kept (Sam asked for
     2024, 2026-11-06; its first two weeks were played before the sim
     kept box scores, so they have none). */
  var FROM = 2024;

  /* A defender's fantasy points, IDP style. */
  var DEFENSE = { tackles: 1, sacks: 4, defInts: 5, passDef: 1.5, ff: 3, defTd: 6 };

  /* A performance's grade is its fantasy points times this. The offense's
     are the six's (a tight end grades on 0.68, data/cards.js). A
     defender's are set so his position's best tenth of games grade Rare,
     about where a receiver's do, in the sim's 2025 and 2026: a lineman's
     and a defensive back's games score little, a linebacker's tackles add
     up. DEF is any other position (a lineman with a tackle). */
  var GRADE_SHARE = { QB: 0.55, RB: 0.5, FB: 0.5, WR: 0.75, TE: 0.68,
                      DI: 1.6, EDGE: 1.35, LB: 0.8, CB: 1.4, S: 1.4, DEF: 1.2 };

  var OFFENSE = ['QB', 'RB', 'FB', 'WR', 'TE'];

  /* The box score's names for a line, and the site's (data/economy.js
     scores the site's). A defender's interceptions are his own key, since
     `interceptions` is a quarterback's thrown. */
  var KEYS = {
    rushAtt: 'carries', rushYds: 'rushingYards', rushTd: 'rushingTd', rushLong: 'rushingLong',
    targets: 'targets', rec: 'receptions', recYds: 'receivingYards', recTd: 'receivingTd', recLong: 'receivingLong',
    passCmp: 'completions', passAtt: 'attempts', passYds: 'passingYards', passTd: 'passingTd',
    passInt: 'interceptions', fumLost: 'fumbles',
    tackles: 'tackles', sacks: 'sacks', ints: 'defInts', passDef: 'passDef', ff: 'ff', defTd: 'defTd'
  };
  var DEF_KEYS = ['tackles', 'sacks', 'defInts', 'passDef', 'ff', 'defTd'];

  function round2(n) { return Math.round(n * 100) / 100; }

  function isDefense(pos) { return OFFENSE.indexOf(pos) === -1; }

  function gradeShare(pos) {
    var s = GRADE_SHARE[pos];
    return typeof s === 'number' ? s : GRADE_SHARE.DEF;
  }

  /* --- what has been read ------------------------------------------------ */

  var weeks = [];          /* [{ season, week, games }], oldest first */
  var loaded = false;
  var built = null;
  var listeners = [];

  /* The weeks js/cards.js read, oldest first. Everything is worked out
     again from them, and the card catalogue with it. */
  function take(rows) {
    weeks = (rows || []).filter(function (r) { return r && r.season >= FROM; }).slice()
      .sort(function (a, b) { return a.season - b.season || a.week - b.week; });
    loaded = true;
    built = null;
    scoringIndex = null;
    setsCache = null;
    if (EGE.cards && EGE.cards.rebuild) { EGE.cards.rebuild(); }
    listeners.slice().forEach(function (fn) { try { fn(); } catch (e) { /* a page's own trouble */ } });
  }

  function onChange(fn) { listeners.push(fn); }

  /* Everything worked out from the weeks read and the six's teams. */
  function forget() { withCache = {}; built = null; setsCache = null; }

  /* --- the six, and who was with them ------------------------------------- */

  /* The sim's key for the team each of the six was on that week, as
     { simKey: [slug] }. */
  var withCache = {};
  function sixTeams(season, week) {
    var key = season + ':' + week;
    if (withCache[key]) { return withCache[key]; }
    var out = {};
    (EGE.players || []).forEach(function (p) {
      var site = EGE.teamKeyFor ? EGE.teamKeyFor(p, season, week) : null;
      var team = site && EGE.teams ? EGE.teams[site] : null;
      var sim = team && team.tier === 'nfl' && EGE.nfl ? EGE.nfl.keyForSite(site) : null;
      if (sim) { (out[sim] = out[sim] || []).push(p.slug); }
    });
    withCache[key] = out;
    return out;
  }

  /* The weeks to read: every published week from FROM on, with the teams
     the six were on that week. [{ s, w, t: [simKey] }] */
  function wanted() {
    var out = [];
    Object.keys(EGE.publishedWeeks || {}).map(Number).filter(function (s) { return s >= FROM; })
      .sort(function (a, b) { return a - b; }).forEach(function (season) {
        (EGE.publishedWeeks[season] || []).slice().sort(function (a, b) { return a - b; }).forEach(function (week) {
          var teams = Object.keys(sixTeams(season, week)).sort();
          if (teams.length) { out.push({ s: season, w: Number(week), t: teams }); }
        });
      });
    return out;
  }

  function sixByName() {
    var out = {};
    (EGE.players || []).forEach(function (p) { out[String(p.name).toLowerCase()] = p.slug; });
    return out;
  }

  /* --- a teammate --------------------------------------------------------- */

  function slugOf(name) {
    var s = String(name || '');
    if (s.normalize) { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    s = s.toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || 'player';
  }

  var STANDIN = 'icon/cards/nfl-standin.png';

  function headshotOf(espn, college) {
    return espn && EGE.espnHeadshot ? EGE.espnHeadshot(espn, college, 350, 254) : STANDIN;
  }

  /* A box score from before the sim kept ids (2024's and 2025's) has
     only a name and a position on a line. MANY is a name more than one
     player has. */
  var MANY = { many: true };

  function remember(map, key, who) {
    var had = map[key];
    map[key] = !had ? who : had === MANY || had.espn !== who.espn ? MANY : had;
  }

  function found(map, line) {
    var hit = line.pos ? map[line.name + '|' + line.pos] : map['name:' + line.name];
    return hit && hit !== MANY ? hit : null;
  }

  /* Every ESPN id on a line read, by name and position, and by name alone
     for a touchdown whose scorer has no line, so a 2024 or 2025 game of a player
     whose later games have his id is the same player's. */
  function idIndex() {
    var map = {};
    weeks.forEach(function (row) {
      (row.games || []).forEach(function (g) {
        (g.box || []).forEach(function (l) {
          if (!l.espn || !l.name) { return; }
          var who = { espn: String(l.espn), collegePhoto: Boolean(l.collegePhoto) };
          remember(map, l.name + '|' + l.pos, who);
          remember(map, 'name:' + l.name, who);
        });
      });
    });
    return map;
  }

  /* The sim's rosters for a player with no id on any line read (one who
     was only ever a teammate before 2026): on a team, a free agent or retired,
     by his name and position, or his name alone, where nobody else has
     them, as the League page finds a box score's players. js/cards.js
     reads the rosters when a player needs them (faceless) and says so
     (faces). */
  var rosterFaces = { from: null, map: null };

  function rosterIndex() {
    var R = EGE.nflRosters;
    var all = null;
    [EGE.currentSeason, EGE.currentSeason - 1].some(function (season) {
      var got = R && R.get ? R.get(season) : null;
      if (got && got.teams) { all = got; }
      return Boolean(all);
    });
    if (!all) { return null; }
    if (rosterFaces.from !== all) {
      var map = {};
      var everybody = [];
      Object.keys(all.teams).forEach(function (key) { everybody = everybody.concat(all.teams[key] || []); });
      everybody.concat(all.freeAgents || [], all.retired || []).forEach(function (sim) {
        if (!sim || !sim.name) { return; }
        var who = { espn: sim.espn ? String(sim.espn) : '', collegePhoto: Boolean(sim.collegePhoto) };
        remember(map, sim.name + '|' + sim.pos, who);
        remember(map, 'name:' + sim.name, who);
      });
      rosterFaces = { from: all, map: map };
    }
    return rosterFaces.map;
  }

  function faceFrom(p) {
    var map = rosterIndex();
    var hit = map ? found(map, { name: p.name, pos: p.position }) : null;
    if (!hit || !hit.espn) { return false; }
    p.espn = hit.espn;
    p.collegePhoto = hit.collegePhoto;
    p.headshot = headshotOf(hit.espn, hit.collegePhoto);
    return true;
  }

  /* One player across every week read: who he is (his ESPN id, from his
     line or another of his, or his name where there is none), named once
     and for good the first time he turns up, oldest week first. */
  function playerFor(b, line) {
    var id = line.espn ? { espn: String(line.espn), collegePhoto: Boolean(line.collegePhoto) } : found(b.ids, line);
    var who = id ? 'e' + id.espn : 'n' + String(line.name).toLowerCase();
    var p = b.who[who];
    if (!p) {
      var slug = slugOf(line.name);
      if (b.players[slug]) { slug = slug + '-' + String(line.pos || 'nfl').toLowerCase(); }
      var n = 2;
      var base = slug;
      while (b.players[slug]) { slug = base + '-' + n; n += 1; }
      var parts = String(line.name).split(' ');
      p = {
        slug: slug, name: line.name, first: parts[0], last: parts.slice(1).join(' ') || parts[0],
        position: line.pos || '', espn: id ? id.espn : null, collegePhoto: Boolean(id && id.collegePhoto),
        headshot: headshotOf(id && id.espn, id && id.collegePhoto), nfl: true, teams: {}
      };
      b.who[who] = p;
      b.players[slug] = p;
    }
    if (line.pos) { p.position = line.pos; }
    return p;
  }

  /* A line in the site's stat names, numbers only. */
  function statsOf(line) {
    var out = {};
    Object.keys(KEYS).forEach(function (k) {
      if (typeof line[k] === 'number' && line[k] !== 0) { out[KEYS[k]] = line[k]; }
    });
    return out;
  }

  function n(s, key) { return typeof s[key] === 'number' ? s[key] : 0; }

  /* A carry, a catch or anything on defense: what makes a game a card
     (Sam, 2026-11-06). */
  function qualifies(s) {
    return n(s, 'carries') > 0 || n(s, 'receptions') > 0 ||
      DEF_KEYS.some(function (k) { return n(s, k) > 0; });
  }

  function fantasy(s) {
    var points = EGE.economy ? EGE.economy.fantasyPoints(s) : 0;
    DEF_KEYS.forEach(function (k) { points += n(s, k) * DEFENSE[k]; });
    return round2(points);
  }

  function defenseLine(s) {
    var parts = [];
    if (n(s, 'tackles')) { parts.push(n(s, 'tackles') + ' TKL'); }
    if (n(s, 'sacks')) { parts.push(n(s, 'sacks') + ' SK'); }
    if (n(s, 'defInts')) { parts.push(n(s, 'defInts') + ' INT'); }
    if (n(s, 'passDef')) { parts.push(n(s, 'passDef') + ' PD'); }
    if (n(s, 'ff')) { parts.push(n(s, 'ff') + ' FF'); }
    if (n(s, 'defTd')) { parts.push(n(s, 'defTd') + ' TD'); }
    return parts.join(' · ') || '0 TKL';
  }

  /* The short line a card prints: a defender's tackles and the rest, or
     the offense's the way the six's are written. */
  function lineOf(pos, s) {
    if (isDefense(pos)) { return defenseLine(s); }
    return EGE.cards.statSummary(pos === 'FB' ? 'RB' : pos, s);
  }

  /* The two big numbers across the picture: the yards the line leads with
     and the touchdowns, or a defender's tackles and his biggest play. */
  function bigOf(pos, s) {
    var td = n(s, 'passingTd') + n(s, 'rushingTd') + n(s, 'receivingTd') + n(s, 'defTd');
    if (isDefense(pos)) {
      /* His tackles, then his biggest play; a game with no tackle leads
         with what he did do. */
      var did = [['tackles', 'TKL'], ['sacks', 'SK'], ['defInts', 'INT'], ['defTd', 'TD'], ['ff', 'FF'],
                 ['passDef', 'PD']].filter(function (k) { return n(s, k[0]) > 0; });
      var first = did[0] || ['tackles', 'TKL'];
      var then = did[1] || null;
      return { yards: n(s, first[0]), unit: first[1], td: then ? n(s, then[0]) : 0, tdUnit: then ? then[1] : 'TD' };
    }
    if (pos === 'QB') { return { yards: n(s, 'passingYards'), td: td }; }
    if ((pos === 'RB' || pos === 'FB') && n(s, 'carries') > 0) { return { yards: n(s, 'rushingYards'), td: td }; }
    if (n(s, 'receptions') === 0 && n(s, 'carries') > 0) { return { yards: n(s, 'rushingYards'), td: td }; }
    return { yards: n(s, 'receivingYards'), td: td };
  }

  /* --- grading ------------------------------------------------------------ */

  function rarityOf(id, score, kind) {
    if (EGE.cards.ICONIC.indexOf(id) !== -1) { return 'iconic'; }
    var found = EGE.cards.RARITIES[0];
    EGE.cards.RARITIES.forEach(function (r) {
      var bar = kind === 'performance' && typeof r.collegePerformance === 'number' ? r.collegePerformance : r[kind];
      if (typeof bar === 'number' && score >= bar) { found = r; }
    });
    return found.key;
  }

  /* --- Iconic ------------------------------------------------------------

     A short list (Sam, 2026-11-06: three to five of them): the biggest
     game of each NFL season of the six's, the teammate's performance with
     the most fantasy points, once that season's Super Bowl week is out.
     Four for 2024 to 2027, and one more a season. A pack pulls one at
     Iconic's odds, as rare as the six's (0.1% a card). An NFL card's id
     in EGE.cards.ICONIC is Iconic too, as one of the six's is. */
  var SUPER_BOWL_WEEK = 22;

  function bigger(a, b) {
    return a.points - b.points || a.grade - b.grade || (a.id < b.id ? 1 : -1);
  }

  function crown(b) {
    var best = {};
    b.list.forEach(function (card) {
      if (card.kind !== 'performance' || !EGE.isPublished(card.season, SUPER_BOWL_WEEK)) { return; }
      var was = best[card.season];
      if (!was || bigger(card, was) > 0) { best[card.season] = card; }
    });
    b.iconic = Object.keys(best).map(Number).sort(function (x, y) { return x - y; }).map(function (season) {
      best[season].rarity = 'iconic';
      return best[season].id;
    });
  }

  /* --- the scoring plays -------------------------------------------------- */

  /* 'Q4 10:20 TEN Nick Westbrook-Ikhine 3 pass from Will Levis (10-20)':
     the quarter, the clock, the team, what happened and the score after,
     home first. */
  var SCORE = /^Q(\d+) (\d+:\d+) ([A-Z]+) (.*) \((\d+)-(\d+)\)$/;

  function readScoring(list, home) {
    return (list || []).map(function (text) {
      var m = SCORE.exec(String(text));
      if (!m) { return null; }
      var what = m[4];
      var out = { qtr: Number(m[1]), clock: m[2], team: m[3], text: what,
                  score: [Number(m[5]), Number(m[6])], side: m[3] === home ? 0 : 1 };
      var pass = /^(.+?) (-?\d+) pass from (.+)$/.exec(what);
      var run = /^(.+?) (-?\d+) run$/.exec(what);
      var ret = /^(.+) (kickoff|punt) return$/.exec(what);
      var pick = /^(.+) interception return$/.exec(what);
      if (pass) { out.td = { how: 'pass', by: pass[1], yards: Number(pass[2]), from: pass[3] }; }
      else if (run) { out.td = { how: 'run', by: run[1], yards: Number(run[2]) }; }
      else if (ret) { out.td = { how: ret[2] === 'kickoff' ? 'kick' : 'punt', by: ret[1], yards: null }; }
      else if (pick) { out.td = { how: 'pick', by: pick[1], yards: null }; }
      return out;
    }).filter(Boolean);
  }

  /* A touchdown that put its team ahead in the fourth quarter or overtime
     of a game it won, and was never caught after: Game-Winning, as the
     six's cards say it. */
  function gameWinning(plays, at, won) {
    var p = plays[at];
    if (!won || p.qtr < 4) { return false; }
    var before = at ? plays[at - 1].score : [0, 0];
    if (before[p.side] > before[1 - p.side]) { return false; }
    return plays.slice(at).every(function (q) { return q.score[p.side] > q.score[1 - p.side]; });
  }

  var HOW_WORD = { run: 'Rushing', 'catch': 'Receiving', pass: 'Passing' };

  /* The three numbers under a performance card's picture (Sam,
     2026-12-05): the offense's as the six's are (EGE.cards.threeStats), a
     defender's his three biggest by what they earned on the League page's
     Top Performers (1 a tackle or a pass broken up, 2 a sack, 3 an
     interception or a forced fumble, 6 a touchdown), the rarer first on a
     tie. */
  var DEF_THREE = [['defTd', 'TD', 6], ['defInts', 'INT', 3], ['ff', 'FF', 3], ['sacks', 'SACK', 2],
                   ['passDef', 'PD', 1], ['tackles', 'TKL', 1]];
  function threeOf(pos, s) {
    if (!isDefense(pos)) { return EGE.cards.threeStats(pos === 'FB' ? 'RB' : pos, s); }
    var did = DEF_THREE.filter(function (d) { return n(s, d[0]) > 0; })
      .sort(function (a, c) { return n(s, c[0]) * c[2] - n(s, a[0]) * a[2]; });
    DEF_THREE.forEach(function (d) { if (did.length < 3 && did.indexOf(d) === -1) { did.push(d); } });
    return did.slice(0, 3).map(function (d) { return [n(s, d[0]), d[1]]; });
  }

  /* Another player on a card, by his name in a scoring play: one of the six
     (his own headshot), a teammate with a line (his ESPN face), or just a
     name. */
  function whoOf(b, name, line, six, season) {
    var slug = six[String(name).toLowerCase()];
    var mine = slug && EGE.playerBySlug ? EGE.playerBySlug(slug) : null;
    if (mine) { return { name: mine.name, pos: EGE.positionFor ? EGE.positionFor(mine, season) : mine.position, slug: slug }; }
    var p = line ? playerFor(b, line) : null;
    return { name: name, pos: (line && line.pos) || (p && p.position) || '', espn: p && p.espn ? p.espn : null,
             collegePhoto: Boolean(p && p.collegePhoto) };
  }

  /* A game's scoring plays as read, for the six's own touchdown cards to
     find theirs in (passer or receiver, quarter, clock), by season, week
     and the sim's key of either team. */
  var scoringIndex = null;
  function scoringFor(season, week, team) {
    if (!scoringIndex) {
      scoringIndex = {};
      weeks.forEach(function (row) {
        (row.games || []).forEach(function (g) {
          var list = readScoring(g.scoring, g.home);
          [g.home, g.away].forEach(function (k) { scoringIndex[row.season + ':' + row.week + ':' + k] = list; });
        });
      });
    }
    return scoringIndex[season + ':' + week + ':' + team] || null;
  }

  /* --- building them ------------------------------------------------------ */

  function versusOf(home, oppKey, neutral) {
    var opp = EGE.nfl && EGE.nfl.teams[oppKey];
    return (home || neutral ? 'vs. ' : 'at ') + (opp ? opp.name : oppKey);
  }

  function build() {
    var b = { list: [], byId: {}, who: {}, players: {}, bySlug: {}, ids: idIndex(), iconic: [] };
    var six = sixByName();

    weeks.forEach(function (row) {
      (row.games || []).forEach(function (g) {
        var mates = sixTeams(row.season, row.week);
        var plays = readScoring(g.scoring, g.home);
        var score = g.score || [0, 0];
        var playoff = row.week >= 19 || Boolean(g.round);

        [g.home, g.away].forEach(function (team, side) {
          var with6 = mates[team];
          if (!with6) { return; }
          var simTeam = EGE.nfl && EGE.nfl.teams[team];
          var site = simTeam ? simTeam.site : null;
          var teamObj = (site && EGE.teams && EGE.teams[site]) || { school: simTeam ? simTeam.name : team };
          var oppKey = side === 0 ? g.away : g.home;
          var result = { teamScore: score[side], opponentScore: score[1 - side] };
          var won = result.teamScore > result.opponentScore;
          var lines = (g.box || []).filter(function (l) {
            return l.team === team && !l.ege && !six[String(l.name).toLowerCase()];
          });
          var byName = {};
          lines.forEach(function (l) { byName[l.name] = l; });

          function base(p, line) {
            var s = line ? statsOf(line) : {};
            /* The team he is on now: the last one he turned up for. */
            p.site = site;
            p.simTeam = team;
            return {
              nfl: true, season: row.season, week: row.week, slug: p.slug, player: p,
              position: (line && line.pos) || p.position, team: teamObj, teamKey: site, simTeam: team,
              opponent: EGE.nfl && EGE.nfl.teams[oppKey] ? EGE.nfl.teams[oppKey].name : oppKey,
              oppKey: oppKey, versus: versusOf(side === 0, oppKey, g.neutral || row.week === 22),
              event: g.round || null, playoff: playoff, with: with6.slice(),
              game: { season: row.season, week: row.week, stats: s, result: result, overtime: Boolean(g.ot),
                      home: side === 0, line: lineOf((line && line.pos) || p.position, s) }
            };
          }

          function add(card) {
            if (b.byId[card.id]) { return; }
            b.byId[card.id] = card;
            b.list.push(card);
            (b.bySlug[card.slug] = b.bySlug[card.slug] || []).push(card);
          }

          /* His game, if there is a carry, a catch or a defensive stat in
             it. */
          lines.forEach(function (line) {
            var p = playerFor(b, line);
            var s = statsOf(line);
            p.teams[row.season] = team;
            if (!qualifies(s)) { return; }
            var card = base(p, line);
            card.id = 'n:' + row.season + ':' + p.slug + ':' + row.week;
            card.kind = 'performance';
            card.points = fantasy(s);
            card.grade = round2(card.points * gradeShare(card.position));
            card.rarity = rarityOf(card.id, card.grade, 'performance');
            card.big = bigOf(card.position, s);
            card.stats3 = threeOf(card.position, s);
            card.headline = card.versus;
            card.line = card.game.line;
            add(card);
          });

          /* Every touchdown he scored or threw. */
          var count = {};
          plays.forEach(function (play, at) {
            if (play.team !== team || !play.td) { return; }
            var td = play.td;
            var clutch = gameWinning(plays, at, won) ? 'Game-Winning' : null;
            var involved = [{ name: td.by, how: td.how === 'pass' ? 'catch' : td.how }];
            if (td.how === 'pass') { involved.push({ name: td.from, how: 'pass' }); }
            involved.forEach(function (one) {
              var low = String(one.name).toLowerCase();
              if (six[low]) { return; }
              var line = byName[one.name] || { name: one.name, pos: '', team: team };
              var p = playerFor(b, line);
              var i = count[p.slug] || 0;
              count[p.slug] = i + 1;
              var card = base(p, byName[one.name] || null);
              var yards = td.yards;
              var read = { kind: one.how, yards: yards, touchdown: true, clutch: clutch,
                           from: td.how === 'pass' ? td.from : null, to: td.how === 'pass' ? td.by : null };
              read.fromSix = read.from ? six[String(read.from).toLowerCase()] || null : null;
              read.toSix = read.to ? six[String(read.to).toLowerCase()] || null : null;
              var points;
              var grade;
              if (one.how === 'catch') { points = yards * 0.1 + 0.5 + 6; grade = yards / 10 + 6.5; }
              else if (one.how === 'run') { points = yards * 0.1 + 6; grade = yards / 10 + 6; }
              else if (one.how === 'pass') { points = yards * 0.04 + 4; grade = yards / 10 + 6; }
              else if (one.how === 'pick') { points = 6 + DEFENSE.defInts; grade = 10.5; }
              else { points = 6; grade = 10.5; }
              if (clutch) { grade += 3; }
              if (one.how === 'pick') {
                /* A defender's pick-six prints INT big, as the six's do. */
                read.kind = 'interception';
              } else if (one.how === 'kick' || one.how === 'punt') {
                read.kind = 'return';
                read.big = { text: one.how === 'kick' ? 'KR' : 'PR', unit: 'TD' };
              }
              read.points = round2(points);
              read.grade = round2(grade);
              /* The other player on it (the passer on a catch, the receiver on
                 a pass) and when it came (Sam's play cards, 2026-12-05). */
              var other = one.how === 'catch' ? td.from : one.how === 'pass' ? td.by : null;
              read.with = other ? whoOf(b, other, byName[other], six, row.season) : null;
              read.at = { q: play.qtr, c: play.clock, dn: null, tg: null };
              if (one.how === 'pick' && td.yards) { read.yards = td.yards; }
              card.id = 'nt:' + row.season + ':' + p.slug + ':' + row.week + ':' + i;
              card.kind = 'play';
              card.play = read;
              card.points = read.points;
              card.grade = read.grade;
              card.rarity = rarityOf(card.id, read.grade, 'play');
              card.banner = EGE.cards.playBanner(read);
              card.headline = one.how === 'pick' ? 'Pick-Six'
                : one.how === 'kick' ? 'Kickoff Return TD' : one.how === 'punt' ? 'Punt Return TD'
                : yards + ' YD ' + HOW_WORD[one.how] + ' TD';
              card.text = one.how === 'pass' ? yards + ' yard touchdown pass to ' + td.by
                : one.how === 'catch' ? yards + ' yard touchdown catch from ' + td.from
                : one.how === 'run' ? yards + ' yard touchdown run'
                : one.how === 'pick' ? 'Interception returned for a touchdown'
                : (one.how === 'kick' ? 'Kickoff' : 'Punt') + ' returned for a touchdown';
              if (clutch) { card.text += ', the game-winner'; }
              card.line = card.text;
              add(card);
            });
          });
        });
      });
    });

    crown(b);
    Object.keys(b.players).forEach(function (slug) {
      if (!b.players[slug].espn) { faceFrom(b.players[slug]); }
    });
    built = b;
  }

  function ensure() { if (!built) { build(); } }

  /* Whether a player read has no photo yet, for js/cards.js to read the
     rosters for. */
  function faceless() {
    if (!loaded) { return false; }
    ensure();
    return Object.keys(built.players).some(function (slug) { return !built.players[slug].espn; });
  }

  /* The rosters are in: the players with no photo get theirs. */
  function faces() {
    if (!built) { return; }
    var any = false;
    Object.keys(built.players).forEach(function (slug) {
      var p = built.players[slug];
      if (!p.espn && faceFrom(p)) { any = true; }
    });
    if (any) { listeners.slice().forEach(function (fn) { try { fn(); } catch (e) { /* a page's own trouble */ } }); }
  }

  /* The face of an NFL player named on a card who has no card of his own
     to take it from (the passer on one of the six's catches): { espn,
     collegePhoto, slug } from any line read, a player read, or the sim's
     rosters once they are in. Null where nobody has one. */
  function faceOf(name, pos) {
    if (!name) { return null; }
    ensure();
    var line = { name: String(name), pos: pos || '' };
    var hit = found(built.ids, line) || (pos ? found(built.ids, { name: line.name }) : null);
    var slug = null;
    Object.keys(built.players).some(function (key) {
      var p = built.players[key];
      if (p.name !== line.name) { return false; }
      slug = key;
      if (p.espn && !hit) { hit = { espn: p.espn, collegePhoto: p.collegePhoto }; }
      return Boolean(p.espn);
    });
    if (!hit) {
      var map = rosterIndex();
      hit = map ? found(map, line) || found(map, { name: line.name }) : null;
      if (hit && !hit.espn) { hit = null; }
    }
    return hit || slug ? { espn: hit ? hit.espn : null, collegePhoto: Boolean(hit && hit.collegePhoto), slug: slug } : null;
  }

  function list() { ensure(); return built.list; }
  function byId(id) { ensure(); return built.byId[id] || null; }
  function players() { ensure(); return built.players; }
  function playerOf(slug) { ensure(); return built.players[slug] || null; }
  function cardsOf(slug) { ensure(); return built.bySlug[slug] || []; }

  function isNflId(id) { return /^nt?:/.test(String(id || '')); }

  /* What the NFL Pack can hand out: every card of a published week. */
  function pullable() {
    return list().filter(function (card) { return EGE.isPublished(card.season, card.week); });
  }

  /* --- the NFL Pack ------------------------------------------------------ */

  /* Five NFL cards for 12 diamonds (Sam, 2026-12-02; it was 20, and four
     for 22 before 2026-12-01), the last one Rare or better like the event
     packs', on the standard odds. open_card_pack in supabase/schema.sql
     charges for it and takes only NFL cards in it, and spin_card_wheel
     takes the Daily Spin's NFL Pack at this size; change them together.
     The NFL shield is Sam's. */
  var PACK = {
    key: 'nfl',
    name: 'NFL Pack',
    diamonds: 12,
    size: 5,
    floor: 'rare',
    nfl: true,
    pool: pullable,
    cover: { theme: 'nfl', logo: 'icon/packs/nfl-shield.webp' },
    blurb: 'Five cards of the six’s NFL teammates, the last one Rare or better.'
  };

  /* --- NFL Player Cards ----------------------------------------------------

     A teammate the account has collected enough of has a Player Card of
     his own (Sam, 2026-11-06), on the six's ladder but shorter, since there
     are far more of them and a teammate's cards score less: it is made the
     moment his cards are worth NFL_RANKS' first rung, Uncommon, and climbs
     from there. Points are the six's: the FPTS on every copy held.

     It pays much less than one of the six's (Sam): a fifth of his game's
     fantasy points times his position's share (PAY_SHARE), times the
     rank's bonus, and the week's NFL Player Cards are paid together, the
     total rounded, as one award a week (npc-w{week}; pay_nfl_card_bonuses
     in supabase/schema.sql holds it to 30). A teammate starter's 15-point
     game at Mystic is worth about 1.5 diamonds (every bonus was halved,
     Sam, 2026-11-06); at Uncommon, a tenth of one. */
  var NFL_RANKS = [
    { key: 'uncommon',  points: 30,   bonus: 0.05 },
    { key: 'rare',      points: 80,   bonus: 0.125 },
    { key: 'epic',      points: 160,  bonus: 0.25 },
    { key: 'legendary', points: 280,  bonus: 0.40 },
    { key: 'mystic',    points: 450,  bonus: 0.625 },
    { key: 'iconic',    points: 1400, bonus: 1.50 },
    { key: 'goat',      points: 5600, bonus: 2.50 }
  ];

  var PAY = 0.2;
  var PAY_SHARE = { QB: 0.55, RB: 0.5, FB: 0.5, WR: 0.75, TE: 0.75, DEF: 0.6 };
  var BONUS_MAX = 30;

  function payShare(pos) {
    var s = PAY_SHARE[pos];
    return typeof s === 'number' ? s : PAY_SHARE.DEF;
  }

  function ladderFor() {
    return NFL_RANKS.map(function (r) {
      var info = EGE.cards.playerRank(r.key);
      return { key: r.key, name: info.name, color: info.color, points: r.points, bonus: r.bonus };
    });
  }

  /* Every teammate the account holds a card of: { slug: { points, copies,
     distinct } }. */
  function holdings(owned) {
    var out = {};
    Object.keys(owned || {}).forEach(function (id) {
      if (!isNflId(id)) { return; }
      var card = EGE.cards.byId(id);
      var q = owned[id] || 0;
      if (!card || !card.nfl || q <= 0) { return; }
      var h = out[card.slug] || (out[card.slug] = { points: 0, copies: 0, seen: {} });
      h.points += Math.max(0, card.points) * q;
      h.copies += q;
      h.seen[card.baseId || card.id] = true;
    });
    Object.keys(out).forEach(function (slug) {
      out[slug].points = round2(out[slug].points);
      out[slug].distinct = Object.keys(out[slug].seen).length;
      delete out[slug].seen;
    });
    return out;
  }

  /* One teammate's NFL Player Card for `owned`, shaped as data/cards.js's
     playerCard is: rank null below Uncommon, when there is no card yet. */
  function playerCard(slug, owned, held) {
    var player = playerOf(slug);
    var h = (held || holdings(owned))[slug] || { points: 0, copies: 0, distinct: 0 };
    var ladder = ladderFor();
    var at = -1;
    ladder.forEach(function (r, i) { if (h.points >= r.points) { at = i; } });
    return {
      player: player, nfl: true, points: h.points, copies: h.copies, distinct: h.distinct, ladder: ladder,
      rank: at === -1 ? null : ladder[at],
      next: at + 1 < ladder.length ? ladder[at + 1] : null
    };
  }

  /* Season Cards (Sam, 2026-11-18): one player's season, bought in the
     Shop: one of the six's, or an NFL player's of a season he was one of
     their teammates; a finished one, or the one being played. Each week of
     every season after, it pays 60% of what his game in that week of its
     season was worth (Sam, 2026-11-18: not the season's whole diamonds
     again): a game is worth ceil(FPTS / 10) diamonds, twice that in the
     playoffs, nothing under 1 FPTS. One flat price (Sam): 40 for an NFL
     player's, 60 for one of the six's.

     It starts at Common and ranks up like a Player Card, on the same
     ladder at half the FPTS (Sam: an Iconic one at 3,500, where a receiver's
     Player Card is Iconic at 7,000), but only on the cards held of him from
     that same season: a 2027 card of him does nothing for his 2026 Season
     Card. The rank adds `bonus` to every week it pays (twice a Player
     Card's): a week pays round(its diamonds x 60% x (1 + bonus)).

     Postgres prices and pays an NFL player's from the sim's box scores
     (nfl_season_card_quotes, buy_nfl_season_card, pay_nfl_season_cards in
     supabase/schema.sql); one of the six's is priced and paid from the
     season files here, as his games' own diamonds are, and held to the
     same numbers there (buy_ege_season_card). Change both together. */
  var SEASON_CARD = {
    per: 10, playoffFrom: 19, playoffTimes: 2,
    price: 40, egePrice: 60,
    share: 0.6, rankScale: 0.5, egeWeekMax: 30,
    bonus: { common: 0, uncommon: 0.10, rare: 0.25, epic: 0.5, legendary: 0.8, mystic: 1.25, iconic: 3, goat: 5 }
  };

  /* What one week of a Season Card pays at a rung: `base` the week's
     diamonds (seasonGamePay), 60% of them, plus the rung's bonus. Worked in
     whole numbers so it rounds as pay_nfl_season_cards does. */
  function seasonWeekPay(base, bonus) {
    var pct = Math.round((bonus || 0) * 100);
    var tenths = Math.round(SEASON_CARD.share * 10);
    return Math.round((base || 0) * tenths * (100 + pct) / 1000);
  }

  /* What a season of weeks ([[week, FPTS, diamonds], ...]) pays a year at
     a rung; one of the six's weeks held to 30 each. */
  function seasonYearPay(weeks, bonus, ege) {
    return (weeks || []).reduce(function (sum, w) {
      var base = Number(w[2]) || 0;
      if (ege) { base = Math.max(0, Math.min(SEASON_CARD.egeWeekMax, base)); }
      return sum + seasonWeekPay(base, bonus);
    }, 0);
  }

  /* About what a season paying `pays` before the 60% comes to a year at a
     rung: for a card whose weeks are not to hand, or the season being
     played (`pays` its pace). */
  function seasonAbout(pays, bonus) {
    return Math.round((pays || 0) * SEASON_CARD.share * (1 + (bonus || 0)));
  }

  function seasonGamePay(points, week, playoff) {
    if (!(points >= 1)) { return 0; }
    var times = playoff === undefined ? week >= SEASON_CARD.playoffFrom : playoff;
    return Math.ceil(points / SEASON_CARD.per) * (times ? SEASON_CARD.playoffTimes : 1);
  }

  /* A Season Card's colour, from the season's fantasy points. */
  function seasonRarity(points) {
    var key = points >= 300 ? 'legendary' : points >= 220 ? 'epic' : points >= 150 ? 'rare'
      : points >= 80 ? 'uncommon' : 'common';
    return EGE.cards.rarity(key);
  }

  /* Where the cards in `owned` of him from the card's own season put a
     Season Card (an nfl_season_cards row): shaped as a Player Card is
     ({ points, copies, ladder, rank, next }), each rung's bonus the Season
     Card's. Common with no card of that season yet. */
  function seasonRank(row, owned) {
    var ege = Boolean(row.ege);
    var season = Number(row.season);
    var only = {};
    Object.keys(owned || {}).forEach(function (id) {
      if (!(owned[id] > 0) || ege === isNflId(id)) { return; }
      var card = EGE.cards.byId(id);
      if (card && card.slug === row.slug && Number(card.season) === season && Boolean(card.nfl) !== ege) {
        only[id] = owned[id];
      }
    });
    var player = ege && EGE.playerBySlug ? EGE.playerBySlug(row.slug) : null;
    var base = ege ? (player ? EGE.cards.playerCard(player, only) : null) : playerCard(row.slug, only);
    var ladder = (base ? base.ladder : ladderFor()).slice();
    /* The NFL ladder has no Common rung of its own: a Season Card does. */
    if (ladder[0].key !== 'common') {
      var common = EGE.cards.playerRank('common');
      ladder.unshift({ key: 'common', name: common.name, color: common.color, points: 0, bonus: 0 });
    }
    /* Half the FPTS a Player Card's rung takes (Sam, 2026-11-18). */
    ladder = ladder.map(function (r) {
      return Object.assign({}, r, { points: Math.round(r.points * SEASON_CARD.rankScale),
                                    bonus: SEASON_CARD.bonus[r.key] || 0 });
    });
    var points = base ? base.points : 0;
    var copies = base ? base.copies : 0;
    var at = 0;
    ladder.forEach(function (r, i) { if (points >= r.points) { at = i; } });
    return {
      points: points, copies: copies, ladder: ladder,
      rank: ladder[at],
      next: at + 1 < ladder.length ? ladder[at + 1] : null
    };
  }

  /* How many of a season's regular weeks (1-18) are out. */
  function regularWeeksOut(season) {
    var n = 0;
    for (var w = 1; w <= 18; w += 1) { if (EGE.isPublished && EGE.isPublished(season, w)) { n += 1; } }
    return n;
  }

  /* What a Season Card of the season being played is priced on (Sam,
     2026-11-18, "priced on his pace"): what his games so far pay carried
     over 18 weeks, or what last season paid, whichever is more.
     nfl_live_basis in supabase/schema.sql does the same for an NFL
     player's. */
  function liveBasis(paysSoFar, season, lastPays) {
    var weeks = Math.min(18, Math.max(1, regularWeeksOut(season)));
    return Math.max(Math.ceil(paysSoFar * 18 / weeks), lastPays || 0);
  }

  /* One of the six's seasons as a Season Card would be bought:
     { season, team, games, points, pays, price, weeks: [[week, FPTS,
     diamonds, opponent, home]], ege: true }, or null for a season with
     nothing to pay on.
     The season being played (EGE.currentSeason, once a week of it is out)
     is `live`, priced on liveBasis; its `pays` is that basis and `soFar`
     what its games so far pay. */
  function egeSeasonQuote(player, season) {
    if (!player || !EGE.gamesPlayed || EGE.retiredAllSeason(player, season)) { return null; }
    var byWeek = {};
    var teams = {};
    EGE.gamesPlayed(player, season).forEach(function (game) {
      if (!game.stats || game.injured || game.bye) { return; }
      var pts = EGE.economy.fantasyPoints(game.stats);
      var w = byWeek[game.week] || (byWeek[game.week] = { points: 0, pay: 0, opp: game.opponent || null, home: game.home });
      w.points = Math.round((w.points + pts) * 100) / 100;
      w.pay += seasonGamePay(pts, game.week, Boolean(game.playoff));
      var team = EGE.teamKeyFor ? EGE.teamKeyFor(player, season, game.week) : null;
      if (team) { teams[team] = (teams[team] || 0) + 1; }
    });
    var weeks = Object.keys(byWeek).map(Number).sort(function (a, b) { return a - b; })
      .map(function (week) {
        var w = byWeek[week];
        return [week, w.points, w.pay, w.opp, w.home === undefined ? null : Boolean(w.home)];
      });
    var pays = weeks.reduce(function (sum, w) { return sum + w[2]; }, 0);
    var live = season === EGE.currentSeason;
    var soFar = pays;
    if (live) {
      if (!regularWeeksOut(season)) { return null; }
      var last = season > 2018 ? egeSeasonQuote(player, season - 1) : null;
      /* One who has retired since has no pace to go on. */
      if (!EGE.retirementFor(player, season)) { pays = liveBasis(soFar, season, last ? last.pays : 0); }
    }
    if (!pays) { return null; }
    var points = weeks.reduce(function (sum, w) { return sum + w[1]; }, 0);
    var team = Object.keys(teams).sort(function (a, b) { return teams[b] - teams[a]; })[0] || null;
    if (!team && EGE.teamKeyFor) { team = EGE.teamKeyFor(player, season, 1) || null; }
    return {
      season: season, team: team, games: weeks.length, points: Math.round(points * 10) / 10,
      pays: pays, price: SEASON_CARD.egePrice,
      weeks: weeks, ege: true, live: live, soFar: soFar
    };
  }

  /* Every season of one of the six there is a Season Card of: the one
     being played, then the finished ones, newest first. */
  function egeSeasonQuotes(player) {
    var seasons = EGE.seasonsPlayed ? EGE.seasonsPlayed() : [];
    return seasons.filter(function (year) { return year <= EGE.currentSeason; }).reverse()
      .map(function (year) { return egeSeasonQuote(player, year); }).filter(Boolean);
  }

  /* What the page tells pay_nfl_season_cards about the account's Season
     Cards: each one's rank, and for one of the six's, what each week of
     his season pays ({ week: diamonds }). An NFL player's is left out
     while the NFL cards are not made yet, rather than paid at no rank. */
  function seasonClaims(rows, owned) {
    return (rows || []).filter(function (row) { return row.ege || loaded; }).map(function (row) {
      var r = seasonRank(row, owned);
      var claim = { season: Number(row.season), slug: row.slug, ege: Boolean(row.ege), rank: r.rank ? r.rank.key : null };
      if (row.ege) {
        var q = egeSeasonQuote(EGE.playerBySlug(row.slug), Number(row.season));
        claim.weeks = {};
        (q ? q.weeks : []).forEach(function (w) { claim.weeks[w[0]] = w[2]; });
      }
      return claim;
    });
  }

  /* Every NFL Player Card the account has made, best first. */
  function playerCards(owned) {
    var held = holdings(owned);
    return Object.keys(held).map(function (slug) { return playerCard(slug, owned, held); })
      .filter(function (pc) { return pc.player && pc.rank; })
      .sort(function (a, b) { return b.points - a.points || (a.player.name < b.player.name ? -1 : 1); });
  }

  /* How many teammates the account has a card of but not yet a Player Card. */
  function onTheWay(owned) {
    var held = holdings(owned);
    var first = NFL_RANKS[0].points;
    return Object.keys(held).filter(function (slug) { return held[slug].points < first; }).length;
  }

  /* What one of his games pays at a rank, in diamonds and parts of one. */
  function gameBonus(card, rankKey) {
    var r = NFL_RANKS.filter(function (one) { return one.key === rankKey; })[0];
    if (!r || !card || card.kind !== 'performance') { return 0; }
    var times = EGE.economy ? EGE.economy.playoffDiamondTimes(card.season, card.playoff) : 1;
    return Math.max(0, card.points) * payShare(card.position) * PAY * r.bonus * times;
  }

  /* About what one of his games pays at a rank: his games this season, or
     last season's before any are out. */
  function typicalBonus(slug, rankKey) {
    var games = [];
    [EGE.currentSeason, EGE.currentSeason - 1].some(function (year) {
      games = cardsOf(slug).filter(function (c) {
        return c.kind === 'performance' && c.season === year && EGE.isPublished(c.season, c.week);
      });
      return games.length > 0;
    });
    if (!games.length) { return null; }
    var sum = games.reduce(function (t, c) { return t + gameBonus(c, rankKey); }, 0);
    return Math.round(sum / games.length * 10) / 10;
  }

  /* What the account's NFL Player Cards owe for each published week of
     `season` the box scores are in for: [{ key: 'npc-w{week}', diamonds,
     note }]. A week of nothing is 0, so it is settled at the ranks held
     when it was first paid. Nothing at all before the box scores are read,
     so a week is never settled on cards that are not there yet. */
  function bonusesEarned(owned, season) {
    var year = season || EGE.currentSeason;
    var out = [];
    if (!loaded || year < FROM) { return out; }
    var cards = playerCards(owned);
    var rank = {};
    cards.forEach(function (pc) { rank[pc.player.slug] = pc.rank.key; });
    weeks.filter(function (w) { return w.season === year && EGE.isPublished(year, w.week); }).forEach(function (w) {
      var total = 0;
      var paying = 0;
      list().forEach(function (c) {
        if (c.season !== year || c.week !== w.week || c.kind !== 'performance' || !rank[c.slug]) { return; }
        var b = gameBonus(c, rank[c.slug]);
        if (b > 0) { total += b; paying += 1; }
      });
      var diamonds = Math.min(BONUS_MAX, Math.round(total));
      out.push({
        key: 'npc-w' + w.week,
        diamonds: diamonds,
        note: 'NFL Player Cards, week ' + w.week + ': ' + paying + (paying === 1 ? ' teammate' : ' teammates')
      });
    });
    return out;
  }

  /* --- the NFL sets --------------------------------------------------------

     Every set wants NFL cards and only those (EGE.cards.fill keeps the two
     apart), and pays an NFL card at or above its floor, from the NFL Pack's
     cards, with diamonds and on the longer ones a 1.5x Booster, inside what
     claim_card_set lets a set pay (40 diamonds, a 1.5x). None of them names
     a teammate, since who the six play with changes every season: they ask
     for teammates of each of the six, for kinds of play and for the big
     days, so the same sets fill whoever is in the sim's world. */
  var setsCache = null;

  function slot(label, test) { return { label: label, test: test }; }
  function times(count, label, test) {
    var out = [];
    for (var i = 0; i < count; i += 1) { out.push(slot(label, test)); }
    return out;
  }
  function stat(c, key) { return c.kind === 'performance' ? n(c.game.stats, key) : 0; }
  function td(c, how) { return c.kind === 'play' && c.play && c.play.kind === how; }
  function rankAtLeast(c, key) { return EGE.cards.rankOf(c.rarity) >= EGE.cards.rankOf(key); }
  function withSix(slug) { return function (c) { return (c.with || []).indexOf(slug) !== -1; }; }
  function at(pos) {
    return function (c) { return pos.indexOf(c.position) !== -1; };
  }

  /* Slots that want different teammates, not just different cards: no
     player fills two of them (fill, below). */
  /* The NFL Teammates sets' teams, as Sam listed them (2026-11-06). */
  var TEAM_ORDER = ['DET', 'CAR', 'HOU', 'TB', 'SEA', 'PIT', 'NYG', 'CHI', 'JAX'];

  /* A team the six were with for less time has fewer cards and takes more
     packs, so its set pays more: under 8% of the NFL cards, Epic+, 15 and
     a 1.5x Booster; under 12%, Epic+ and 12; otherwise Epic+ and 10. */
  function teamReward(share) {
    return share < 0.08 ? REWARD.epic(15, EGE.cards.BOOSTER) : share < 0.12 ? REWARD.epic(12) : REWARD.epic(10);
  }

  /* The teams the six have played for, in that order, then any one of
     them joins after, a team one of them is on this season included
     before it has a card: [{ key: 'DET', name: 'Detroit Lions', cards }]. */
  function teams() {
    var count = {};
    list().forEach(function (c) { count[c.simTeam] = (count[c.simTeam] || 0) + 1; });
    Object.keys(sixTeams(EGE.currentSeason, 1)).forEach(function (key) { count[key] = count[key] || 0; });
    return TEAM_ORDER.filter(function (key) { return key in count; })
      .concat(Object.keys(count).filter(function (key) { return TEAM_ORDER.indexOf(key) === -1; }).sort())
      .map(function (key) {
        return { key: key, name: EGE.nfl && EGE.nfl.teams[key] ? EGE.nfl.teams[key].name : key, cards: count[key] };
      });
  }

  function differentPlayers(count, label, test) {
    return times(count, label, test).map(function (s) { s.player = true; return s; });
  }

  var REWARD = {
    rare:       function (d, booster) { return { floor: 'rare', diamonds: d, booster: booster || null }; },
    epic:       function (d, booster) { return { floor: 'epic', diamonds: d, booster: booster || null }; },
    legendary:  function (d, booster) { return { floor: 'legendary', diamonds: d, booster: booster || null }; },
    mystic:     function (d, booster) { return { floor: 'mystic', diamonds: d, booster: booster || null }; }
  };

  function sets() {
    if (setsCache) { return setsCache; }
    var BOOST = EGE.cards.BOOSTER;
    var out = [];
    var six = EGE.players || [];
    var seasons = {};
    list().forEach(function (c) { seasons[c.season] = true; });

    out.push({
      key: 'nfl-supporting-cast', name: 'Supporting Cast', group: 'NFL',
      blurb: 'A card of a teammate of each of the six.',
      slots: six.map(function (p) { return slot(p.first + '’s teammate', withSix(p.slug)); }),
      reward: REWARD.rare(8)
    });

    /* One set a team the six have played for (Sam, 2026-11-06), in his
       order, then any team one of them joins after: six different players
       of that team's, each from a week one of the six was there. A team
       one of them is on this season has its set before its first game is
       out (Cooper's Jaguars, 2028). */
    var total = list().length || 1;
    teams().forEach(function (t) {
      var key = t.key;
      var short = t.name.split(' ').pop();
      function ofTeam(c) { return c.simTeam === key; }
      out.push({
        key: 'nfl-team-' + key.toLowerCase(), name: t.name, group: 'NFL Teammates',
        blurb: 'Six different ' + short + '.',
        slots: differentPlayers(6, short + ' player', ofTeam),
        reward: Object.assign(teamReward(t.cards / total), { from: ofTeam, fromText: short })
      });
    });

    /* One set a season, for the six not retired by the end of it (Sam,
       2026-12-27): a retired player has no teammates to find. One who
       comes back counts again from that season on. */
    Object.keys(seasons).map(Number).sort(function (a, b) { return a - b; }).forEach(function (season) {
      var who = six.filter(function (p) { return !EGE.retirementFor(p, season); });
      if (!who.length) { return; }
      out.push({
        key: 'nfl-season-' + season, name: season + ' Teammates', group: 'NFL Seasons',
        blurb: 'A ' + season + ' performance by a teammate of each of the six' +
          (who.length < six.length ? ' still playing' : '') + '.',
        slots: who.map(function (p) {
          return slot(p.first + ', ' + season, function (c) {
            return c.season === season && c.kind === 'performance' && withSix(p.slug)(c);
          });
        }),
        reward: Object.assign(REWARD.epic(12, BOOST), {
          from: function (c) { return c.season === season; }, fromText: String(season) })
      });
    });

    out.push({
      key: 'nfl-offense', name: 'Skill Positions', group: 'NFL',
      blurb: 'A quarterback, a running back, a receiver and a tight end.',
      slots: [slot('QB', at(['QB'])), slot('RB', at(['RB', 'FB'])), slot('WR', at(['WR'])), slot('TE', at(['TE']))],
      reward: REWARD.rare(8)
    });

    out.push({
      key: 'nfl-defense', name: 'Defense', group: 'NFL',
      blurb: 'An edge rusher, a lineman, a linebacker, a corner and a safety.',
      slots: [slot('EDGE', at(['EDGE'])), slot('DL', at(['DI', 'DL', 'DT', 'DE'])), slot('LB', at(['LB'])),
              slot('CB', at(['CB'])), slot('S', at(['S']))],
      reward: REWARD.rare(10)
    });

    out.push({
      key: 'nfl-ground-game', name: 'Ground Game', group: 'NFL',
      blurb: 'Five rushing touchdowns.',
      slots: times(5, 'Rushing TD', function (c) { return td(c, 'run'); }),
      reward: REWARD.epic(12)
    });

    out.push({
      key: 'nfl-air-mail', name: 'Air Mail', group: 'NFL',
      blurb: 'Five receiving touchdowns.',
      slots: times(5, 'Receiving TD', function (c) { return td(c, 'catch'); }),
      reward: REWARD.rare(10)
    });

    /* A teammate's pass to Paxon, Cooper or Andrew is a card of the
       quarterback's: about one card in 140 is one, so this is the long one. */
    out.push({
      key: 'nfl-special-delivery', name: 'Special Delivery', group: 'NFL',
      blurb: 'Three teammates’ touchdown passes to one of the six.',
      slots: times(3, 'TD pass to one of the six', function (c) { return td(c, 'pass') && Boolean(c.play.toSix); }),
      reward: REWARD.legendary(20, BOOST)
    });

    out.push({
      key: 'nfl-targets', name: 'Favorite Targets', group: 'NFL',
      blurb: 'Two touchdown catches from Isaac and two from Jaykeb.',
      slots: times(2, 'TD catch from Isaac', function (c) { return td(c, 'catch') && c.play.fromSix === 'isaac-vitel'; })
        .concat(times(2, 'TD catch from Jaykeb', function (c) {
          return td(c, 'catch') && c.play.fromSix === 'jaykeb-stewart';
        })),
      reward: REWARD.epic(15, BOOST)
    });

    out.push({
      key: 'nfl-house-call', name: 'House Call', group: 'NFL',
      blurb: 'Three touchdowns of 50 yards or more.',
      slots: times(3, '50+ yard TD', function (c) { return c.kind === 'play' && c.play.yards >= 50; }),
      reward: REWARD.legendary(15, BOOST)
    });

    out.push({
      key: 'nfl-take-it-back', name: 'Take It Back', group: 'NFL',
      blurb: 'A pick-six, or a kickoff or punt returned for a touchdown.',
      slots: [slot('Return TD', function (c) { return td(c, 'interception') || td(c, 'return'); })],
      reward: REWARD.epic(12)
    });

    out.push({
      key: 'nfl-clutch', name: 'Clutch', group: 'NFL',
      blurb: 'Two game-winning touchdowns.',
      slots: times(2, 'Game-winning TD', function (c) { return c.kind === 'play' && Boolean(c.play.clutch); }),
      reward: REWARD.legendary(15, BOOST)
    });

    out.push({
      key: 'nfl-century', name: 'Century Club', group: 'NFL',
      blurb: 'Three games of 100 rushing or receiving yards.',
      slots: times(3, '100-yard game', function (c) {
        return stat(c, 'rushingYards') >= 100 || stat(c, 'receivingYards') >= 100;
      }),
      reward: REWARD.epic(12)
    });

    out.push({
      key: 'nfl-sack-attack', name: 'Sack Attack', group: 'NFL',
      blurb: 'Three games with two sacks or more.',
      slots: times(3, '2+ sack game', function (c) { return stat(c, 'sacks') >= 2; }),
      reward: REWARD.epic(12)
    });

    out.push({
      key: 'nfl-ball-hawk', name: 'Ball Hawk', group: 'NFL',
      blurb: 'Three games with an interception.',
      slots: times(3, 'Game with an INT', function (c) { return stat(c, 'defInts') >= 1; }),
      reward: REWARD.epic(12)
    });

    out.push({
      key: 'nfl-tackle-machine', name: 'Tackle Machine', group: 'NFL',
      blurb: 'Two games of 12 tackles or more.',
      slots: times(2, '12+ tackle game', function (c) { return stat(c, 'tackles') >= 12; }),
      reward: REWARD.epic(12)
    });

    out.push({
      key: 'nfl-playoff-run', name: 'Playoff Run', group: 'NFL',
      blurb: 'Four cards from the playoffs.',
      slots: times(4, 'Playoff card', function (c) { return c.playoff; }),
      reward: REWARD.epic(15, BOOST)
    });

    out.push({
      key: 'nfl-collector', name: 'NFL Collector', group: 'NFL',
      blurb: 'An NFL card of every rarity, Common to Mystic.',
      slots: EGE.cards.RARITIES.filter(function (r) { return r.key !== 'iconic'; }).map(function (r) {
        return slot(r.name, function (c) { return c.rarity === r.key; });
      }),
      reward: REWARD.legendary(20, BOOST)
    });

    out.push({
      key: 'nfl-pro-bowl', name: 'Pro Bowl', group: 'NFL',
      blurb: 'Five different Legendary-or-better NFL cards.',
      slots: times(5, 'Legendary+', function (c) { return rankAtLeast(c, 'legendary'); }),
      reward: REWARD.mystic(25, BOOST)
    });

    out.forEach(function (set) { set.nfl = true; });
    setsCache = out;
    return out;
  }

  /* Which owned NFL card fills which slot of an NFL set, the way
     EGE.cards.fill does it for the six's (best cards offered first, a card
     and its holos one card), and a slot marked `player` never takes a
     teammate another such slot has. */
  function fill(set, ownedIds) {
    var owned = (ownedIds || []).filter(isNflId).map(EGE.cards.byId)
      .filter(function (c) { return c && c.nfl; }).sort(EGE.cards.compare);
    var used = {};
    var usedPlayer = {};
    var filled = set.slots.map(function (s) {
      var card = owned.filter(function (c) {
        return !used[c.baseId || c.id] && !(s.player && usedPlayer[c.slug]) && s.test(c);
      })[0] || null;
      if (card) {
        used[card.baseId || card.id] = true;
        if (s.player) { usedPlayer[card.slug] = true; }
      }
      return { slot: s, card: card };
    });
    var have = filled.filter(function (f) { return f.card; }).length;
    return { slots: filled, have: have, need: set.slots.length,
             complete: set.slots.length > 0 && have === set.slots.length };
  }

  /* The card an NFL set pays: an NFL card at or above its floor, from the
     set's own pool where it names one. */
  function rollReward(set, rng) {
    var pool = pullable();
    if (set.reward.from) {
      var narrowed = pool.filter(set.reward.from);
      if (narrowed.length) { pool = narrowed; }
    }
    return EGE.cards.drawFrom(pool, rng || Math.random, set.reward.floor);
  }

  /* --- into the card game ---------------------------------------------------

     The NFL Pack goes on the shelf after the Pro Pack, and data/cards.js's
     sets, set filling, set rewards and pack covers learn the NFL ones; its
     own sets never take an NFL card, and the NFL ones never take one of
     the six's. */
  if (EGE.cards) {
    EGE.cards.PACKS.push(PACK);

    var sixSets = EGE.cards.sets;
    EGE.cards.sets = function () { return sixSets().concat(sets()); };

    /* The six's trades and retirements are laid over the season files after
       a load (js/stored-weeks.js), and who was whose teammate goes by them:
       a page opened on the Cards asks before they are in, and would go on
       with Week 1's old teams (Sam, 2026-12-27). */
    var sixRebuild = EGE.cards.rebuild;
    EGE.cards.rebuild = function () { forget(); sixRebuild(); };

    var sixFill = EGE.cards.fill;
    EGE.cards.fill = function (set, ownedIds, pulled) {
      if (set && set.nfl) { return fill(set, ownedIds); }
      return sixFill(set, (ownedIds || []).filter(function (id) { return !isNflId(id); }), pulled);
    };

    var sixReward = EGE.cards.rollReward;
    EGE.cards.rollReward = function (set, rng) {
      return set && set.nfl ? rollReward(set, rng) : sixReward(set, rng);
    };

    var sixCover = EGE.cards.packCover;
    EGE.cards.packCover = function (p) { return p && p.cover ? p.cover : sixCover(p); };

    /* The Daily Spin's NFL prizes (Sam, 2026-11-07): a Rare NFL card and
       an NFL Pack's five, proposed with the rest. No wheel without them
       once the NFL cards are read; spin_card_wheel asks for both. */
    var sixSpin = EGE.cards.rollSpinOffer;
    EGE.cards.rollSpinOffer = function (rng) {
      var offer = sixSpin(rng);
      var random = rng || Math.random;
      var rare = offer ? EGE.cards.drawFrom(pullable(), random, 'rare', 'rare') : null;
      var pack = rare ? EGE.cards.rollPack(PACK.key, random) : [];
      if (!rare || pack.length !== PACK.size) { return null; }
      offer['nfl-rare'] = rare.id;
      offer.nfl = pack.map(function (c) { return c.id; });
      return offer;
    };
  }

  return {
    FROM: FROM,
    DEFENSE: DEFENSE,
    GRADE_SHARE: GRADE_SHARE,
    PACK: PACK,
    NFL_RANKS: NFL_RANKS,
    PAY: PAY,
    PAY_SHARE: PAY_SHARE,
    BONUS_MAX: BONUS_MAX,
    take: take,
    loaded: function () { return loaded; },
    onChange: onChange,
    wanted: wanted,
    sixTeams: sixTeams,
    slugOf: slugOf,
    isNflId: isNflId,
    list: list,
    byId: byId,
    players: players,
    playerOf: playerOf,
    cardsOf: cardsOf,
    pullable: pullable,
    holdings: holdings,
    playerCard: playerCard,
    playerCards: playerCards,
    SEASON_CARD: SEASON_CARD,
    seasonWeekPay: seasonWeekPay,
    seasonYearPay: seasonYearPay,
    seasonAbout: seasonAbout,
    seasonGamePay: seasonGamePay,
    seasonRarity: seasonRarity,
    seasonRank: seasonRank,
    egeSeasonQuote: egeSeasonQuote,
    egeSeasonQuotes: egeSeasonQuotes,
    seasonClaims: seasonClaims,
    onTheWay: onTheWay,
    ladderFor: ladderFor,
    gameBonus: gameBonus,
    typicalBonus: typicalBonus,
    bonusesEarned: bonusesEarned,
    sets: sets,
    teams: teams,
    fill: fill,
    rollReward: rollReward,
    faceless: faceless,
    iconic: function () { ensure(); return built.iconic.slice(); },
    faces: faces,
    faceOf: faceOf,
    scoringFor: scoringFor,
    threeOf: threeOf,
    forget: forget
  };
})();
