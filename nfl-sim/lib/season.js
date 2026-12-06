/* ==========================================================================
   EGE Football NFL sim — a season
   Week by week through the regular season, a stop at the trade deadline
   after Week 9 while there are trades for Sam to look at, then seven
   playoff teams a conference down to the Super Bowl.

   Injuries carry over: a player hurt in a game misses the weeks the injury
   says, and his backup starts until he is back. Every player's season
   totals build up as the games are played, and each game's score, scoring
   plays and top performers are kept in the world folder (games-YEAR.json),
   with the six's whole lines, touchdowns and injuries for their season file.

   The six get hurt the way everybody does, likelier the lower their injury
   rating (their durability here), but not as often: once one of them is
   hurt, the rest of the season spares them. From 2028 (Sam, 2026-11-02:
   slightly more than the one a season he had always drawn) the rest of the
   season is a fifth as likely to hurt another instead, and it stops at two
   a season between them. Each injury of theirs is
   kept in league.egeInjuries, which costs them attributes on the site
   (data/aging.js) from the snap it happened on. Their boosters and
   connections from the site come into their games (lib/boosts.js).

   Weeks the website has already played can be taken as they happened
   (importWeeks) instead of simulated, and the season goes on from there.

   With keepPlays(true) (the admin page) every game a week plays keeps
   its plays, one file a week in the world (pbp-{season}-{week}.json), for
   Live Mode (lib/live.js). They last as long as the week's save point.
   One game of the last week played can be played again on dice of its
   own (lib/run.js resimGame): league.rerolls counts how many times, and
   the week's other games come out as they did. So can one with stat lines
   and plays set by hand (lib/run.js scriptGame, lib/script.js): its
   script is kept in league.scripts with the version that was chosen, so
   playing the week again for another game brings this one back as it was.
   ========================================================================== */

'use strict';

const io = require('./io');
const { playGame } = require('./game');
const boosts = require('./boosts');
const script = require('./script');
const { seeded } = require('./rng');
const { standings } = require('./standings');
const { scheduleFor } = require('./schedule');
const { side, index } = require('./league');
const { gameDay } = require('./lineup');

const DEADLINE_WEEK = 9;
const ROUNDS = ['Wild Card', 'Divisional', 'Conference Championship', 'Super Bowl'];

/* How likely the six are to get hurt once some of them have been this
   season: full before the first, a fifth after it, none after the second.
   From 2028, with the rest of data/aging.js (EGE.aging.from); before it,
   one a season, as Sam always drew them. */
const EGE_RISK = [1, 0.2, 0];
const EGE_RISK_BEFORE = [1, 0];
const EGE_RISK_FROM = 2028;

/* How many of the six have been hurt this season. `egeHurt` is the season
   one of them was, from before a second could happen. */
function egeHurtCount(league) {
  const n = league.egeHurts && league.egeHurts.season === league.season ? league.egeHurts.count : 0;
  return Math.max(n, league.egeHurt === league.season ? 1 : 0);
}

function egeRisk(league) {
  const n = egeHurtCount(league);
  const steps = league.season >= EGE_RISK_FROM ? EGE_RISK : EGE_RISK_BEFORE;
  return n < steps.length ? steps[n] : 0;
}

/* Whether the games keep their plays (the admin page turns it on). */
let keeping = false;
function keepPlays(on) { keeping = Boolean(on); }

function playsFile(season, week) { return 'pbp-' + season + '-' + week + '.json'; }

/* A game's key in a plays file and in league.rerolls. */
function gameKey(game) { return game.away + '@' + game.home; }
function rollKey(league, game) { return league.season + ':' + game.week + ':' + gameKey(game); }

/* --------------------------------------------------------------- files -- */

function readWorld(league, name, fallback) {
  return io.has(league.world, name) ? io.read(league.world, name) : fallback;
}

function writeWorld(league, name, value) { io.write(league.world, name, value); }

/* ---------------------------------------------------------------- start -- */

/* Last season's finish in each division, 1-4, for the formula schedule. */
function lastPlaces(league) {
  const last = (league.history || [])[league.history ? league.history.length - 1 : 0];
  const places = {};
  if (!last || !last.divisions) { return places; }
  Object.keys(last.divisions).forEach((d) => last.divisions[d].forEach((key, i) => { places[key] = i + 1; }));
  return places;
}

/* Sets up the regular season: the schedule, empty stat lines, and anybody
   who starts it on injured reserve given a week to come back. */
function startSeason(league, rng) {
  league.schedule = scheduleFor(league.season, lastPlaces(league));
  league.week = 1;
  league.phase = 'regular';
  league.playoffs = null;
  league.stats = {};
  league.starts = { games: {}, ids: {} };
  league.players.forEach((p) => {
    if (p.status !== 'injured') { return; }
    const r = rng();
    const games = r < 0.6 ? rng.int(4, 8) : r < 0.85 ? rng.int(9, 14) : 20;
    p.injury = { games, what: 'injured reserve', season: league.season, week: 0 };
    p.status = 'active';
  });
  index(league);
}

function lastWeek(league) {
  return league.schedule.reduce((m, g) => Math.max(m, g.week), 0);
}

/* ---------------------------------------------------------------- games -- */

/* A touchdown that put its team ahead late (the fourth quarter or
   overtime) and was never caught after. */
function winning(result, td) {
  if (!(td.ot || td.qtr >= 4) || result.winner !== result[td.side ? 'away' : 'home']) { return false; }
  if (td.before[td.side] > td.before[1 - td.side]) { return false; }
  return result.scoring.slice(td.at).every((s) => s.score[td.side] > s.score[1 - td.side]);
}

/* The snap a touchdown or a turnover came on, for a card: quarter, clock,
   down, distance. */
function snapIn(t) {
  return typeof t.sq === 'number' ? { q: t.sq, c: t.sc, dn: t.dn, tg: t.tg } : {};
}

/* The other player on a card: the passer, the receiver, the picker, the
   man who forced a fumble. Name, position, ESPN id. */
function whoIn(league, result, id) {
  if (!id) { return undefined; }
  const line = result.box[id];
  const p = league.byId.get(id);
  const name = (line && line.name) || (p && p.name);
  if (!name) { return undefined; }
  const out = { name, pos: (line && line.pos) || (p && p.pos) || '' };
  if (p && p.espn) { out.espn = String(p.espn); }
  if (p && p.ege) { out.ege = p.ege; }
  return out;
}

/* What the six did in a game, for their season file: the line, the
   touchdowns they scored or threw, what hurt them in it, or what kept them
   out of it. Keyed by slug. */
function sixIn(league, game, result) {
  const out = {};
  [game.home, game.away].forEach((key) => {
    (league.byTeam.get(key) || []).forEach((p) => {
      if (!p.ege) { return; }
      const entry = { team: key };
      if (result.box[p.id]) { entry.line = result.box[p.id]; }
      if (p.injury && !p.injury.fresh) { entry.out = p.injury.what; }
      const hurt = result.injuries.filter((i) => i.id === p.id)[0];
      if (hurt) { entry.hurt = { what: hurt.what, games: hurt.games }; }
      const tds = (result.tds || []).filter((t) => t.id === p.id || t.qb === p.id);
      if (tds.length) {
        entry.tds = tds.map((t) => Object.assign({ how: t.how, yards: t.yards, mine: t.id === p.id, winning: winning(result, t) },
          snapIn(t), { with: whoIn(league, result, t.id === p.id ? t.qb : t.id) }));
      }
      /* The passes he threw that were picked off and the balls he lost, for
         his turnover cards (Sam, 2026-12-05). */
      const turns = (result.turns || []).filter((t) => t.id === p.id);
      if (turns.length) {
        entry.turns = turns.map((t) => Object.assign({ kind: t.kind, td: Boolean(t.td), yards: t.yards || 0 },
          snapIn(t), { with: whoIn(league, result, t.by) }));
      }
      const boosted = (result.boosted || []).filter((b) => b.id === p.id)[0];
      if (boosted) { entry.booster = boosted.multiplier; }
      out[p.ege] = entry;
    });
  });
  return out;
}

/* What the game's record keeps of each team's numbers (an admin's week on
   the NFL Sim tab), and of every player with a line: what the week's box
   score shows, and the tackles, kicks and punts a pop-up's season line
   counts, so the weeks not yet out on the site can be taken off a season's
   totals (lib/site.js seasonLines). */
const TEAM_KEPT = ['plays', 'dropbacks', 'carries', 'yards', 'passYds', 'rushYds', 'firstDowns', 'third', 'thirdMade',
                   'sacks', 'ints', 'fumblesLost', 'top'];
const LINE_KEPT = ['passCmp', 'passAtt', 'passYds', 'passTd', 'passInt', 'sacked', 'rushAtt', 'rushYds', 'rushTd', 'rushLong',
                   'targets', 'rec', 'recYds', 'recTd', 'recLong', 'fumLost', 'sacks', 'ints', 'defTd',
                   'tackles', 'passDef', 'ff', 'fgm', 'fga', 'xpm', 'xpa', 'punts', 'puntYards'];

function kept(from, keys) {
  const out = {};
  keys.forEach((k) => { if (from[k]) { out[k] = from[k]; } });
  return out;
}

function boxOf(league, result) {
  return Object.keys(result.box).map((id) => {
    const line = result.box[id];
    const p = league.byId.get(id);
    return Object.assign({ id, name: line.name, pos: line.pos, team: line.team }, p && p.ege ? { ege: p.ege } : {}, kept(line, LINE_KEPT));
  });
}

/* Adds a game's box score to the season totals and keeps a short record of
   the game. */
function record(league, game, result, log) {
  Object.keys(result.box).forEach((id) => {
    const line = result.box[id];
    const t = league.stats[id] || (league.stats[id] = { name: line.name, pos: line.pos, team: line.team, games: 0 });
    t.team = line.team;
    t.games += 1;
    Object.keys(line).forEach((k) => {
      if (typeof line[k] !== 'number') { return; }
      if (/Long$/.test(k)) { t[k] = Math.max(t[k] || 0, line[k]); } else { t[k] = (t[k] || 0) + line[k]; }
    });
  });
  const leaders = (key) => Object.keys(result.box).map((id) => result.box[id]).filter((l) => l[key])
    .sort((a, b) => b[key] - a[key]).slice(0, 2).map((l) => l.name + ' ' + l[key]);
  log.push({
    season: league.season, week: game.week, playoff: game.playoff || undefined, round: game.round || undefined,
    home: game.home, away: game.away, score: result.score, ot: result.ot || undefined, neutral: game.neutral || undefined,
    scoring: result.scoring.map((s) => 'Q' + s.qtr + ' ' + s.clock + ' ' + s.team + ' ' + s.text + ' (' + s.score.join('-') + ')'),
    passing: leaders('passYds'), rushing: leaders('rushYds'), receiving: leaders('recYds'),
    injuries: result.injuries.map((i) => i.name + ' (' + i.team + ', ' + i.what + ', ' + (i.season ? 'season' : i.games + ' wk') + ')'),
    six: sixIn(league, game, result),
    teams: result.stats.map((s) => kept(s, TEAM_KEPT)),
    box: boxOf(league, result)
  });
}

/* `week` is the site's week the game was played in: a playoff round's
   (19-22) rather than league.week, which stays at the week after the
   regular season through the playoffs. The site holds an injury back
   until that week is out. */
function hurt(league, injuries, week) {
  injuries.forEach((i) => {
    const p = league.byId.get(i.id);
    if (!p) { return; }
    const at = week || league.week;
    p.injury = { games: i.games, what: i.what, season: league.season, week: at, fresh: true };
    if (p.ege) {
      league.egeHurts = { season: league.season, count: egeHurtCount(league) + 1 };
      league.egeHurt = league.season;
      /* What it costs him on the site (data/aging.js): this season's and
         last's are all that are ever read. */
      league.egeInjuries = (league.egeInjuries || []).filter((h) => h.season >= league.season - 1);
      league.egeInjuries.push({ slug: p.ege, season: league.season, week: at, injury: i.what, weeks: i.games });
    }
  });
}

/* A week has passed: everybody hurt before it is a week closer. */
function heal(league) {
  league.players.forEach((p) => {
    if (!p.injury) { return; }
    if (p.injury.fresh) { delete p.injury.fresh; return; }
    p.injury.games -= 1;
    if (p.injury.games <= 0) { delete p.injury; }
  });
}

/* Who starts: the quarterback, the first back, three receivers, the first
   tight end, five linemen, the kicker and punter, and the eleven on
   defense, as game day lines them up. */
function starters(day) {
  return [day.qb, day.rbs[0], day.tes[0], day.k, day.p].concat(day.wrs, day.ol, day.edge, day.di, day.lb, day.cb, day.s)
    .filter((p) => p && !p.standIn);
}

/* A regular-season game's starters, for how much of the season each player
   started (lib/aging.js gives a starter's development a lift). */
function countStarts(league, game) {
  const starts = league.starts || (league.starts = { games: {}, ids: {} });
  [game.home, game.away].forEach((key) => {
    const s = side(league, key);
    if (!s.team) { return; }
    starts.games[key] = (starts.games[key] || 0) + 1;
    new Set(starters(gameDay(s.team, s.roster))).forEach((p) => { starts.ids[p.id] = (starts.ids[p.id] || 0) + 1; });
  });
}

/* The share of his team's regular-season games each player started, 0 to
   1, by id. Games the sim did not watch (taken in from the site, or played
   before it counted starts) go by the depth chart at the end of the season,
   nobody hurt. */
function startedShare(league) {
  const starts = league.starts || { games: {}, ids: {} };
  const out = new Map();
  league.teams.forEach((t) => {
    const games = (league.schedule || []).filter((g) => !g.playoff && (g.home === t.key || g.away === t.key)).length || 17;
    const unseen = Math.max(0, games - (starts.games[t.key] || 0));
    const roster = (league.byTeam.get(t.key) || []).map((p) => (p.injury ? Object.assign({}, p, { injury: null }) : p));
    const now = unseen ? new Set(starters(gameDay(t, roster)).map((p) => p.id)) : new Set();
    roster.forEach((p) => {
      const n = (starts.ids[p.id] || 0) + (now.has(p.id) ? unseen : 0);
      out.set(p.id, Math.min(1, n / games));
    });
  });
  /* Anyone who started somewhere and is not on a team now. */
  Object.keys(starts.ids).forEach((id) => { if (!out.has(id)) { out.set(id, Math.min(1, starts.ids[id] / 17)); } });
  return out;
}

/* One game. A booster on it has the game played again on dice of its own,
   so the other games of the week are played the same either way. So does
   a game played again on its own (league.rerolls): the week's dice are
   rolled for it just as before, and the result thrown away. A game with a
   script (league.scripts) is the scripted version, boosters or not: its
   lines are set by hand. */
function play(league, game, rng, opts, extras) {
  const home = side(league, game.home);
  const away = side(league, game.away);
  const o = Object.assign({ egeRisk: egeRisk(league), links: extras ? extras.links : null, log: keeping }, opts);
  let first = playGame(home, away, rng, o);
  const roll = (league.rerolls || {})[rollKey(league, game)] || 0;
  if (roll) {
    first = playGame(home, away, seeded([league.seed || 'ege-nfl', league.take || 0, rollKey(league, game), 'roll', roll].join(':')), o);
  }
  const boosted = extras ? boosts.onGame(extras, game, [home.roster, away.roster]) : [];
  const plan = (league.scripts || {})[rollKey(league, game)];
  if (plan) { return scripted(league, game, home, away, o, plan, boosted); }
  if (!boosted.length) { return first; }
  const dice = seeded([league.seed || 'ege-nfl', league.take || 0, league.season, game.week, game.home, game.away, 'boost']
    .concat(roll ? ['roll', roll] : []).join(':'));
  const kept = boosts.choose(first, () => playGame(home, away, dice, o), boosted, dice);
  kept.boosted = boosted.map((b) => ({ id: b.id, name: b.name, multiplier: b.multiplier,
                                       points: Math.round(boosts.fantasyPoints(kept.box[b.id]) * 10) / 10 }));
  return kept;
}

/* A game played to its script. The version chosen is kept on the script
   (`pick`), so the week played again brings it back as it was; it is
   looked for afresh only if it no longer comes out exactly (something
   before it changed). What it missed, if nothing could hit every line, is
   kept too, for the admin page to say. */
function scripted(league, game, home, away, o, plan, boosted) {
  const key = rollKey(league, game);
  const dice = (what, i) => seeded([league.seed || 'ege-nfl', league.take || 0, key, 'script', plan.n || 1, what, i].join(':'));
  const got = script.playScripted(home, away, o, plan, dice, { pick: plan.pick, exact: plan.exact });
  plan.pick = got.pick;
  plan.exact = got.exact;
  plan.missed = got.exact ? undefined : got.misses.lines.filter((l) => l.got !== l.want).map((l) => ({ id: l.id, stat: l.stat, want: l.want, got: l.got }));
  plan.unplayed = got.misses.pending || undefined;
  const kept = got.result;
  if (boosted.length) {
    kept.boosted = boosted.map((b) => ({ id: b.id, name: b.name, multiplier: b.multiplier,
                                         points: Math.round(boosts.fantasyPoints(kept.box[b.id]) * 10) / 10 }));
  }
  return kept;
}

/* The week's plays, game by game, into its plays file. */
function keptPlays(plays, game, r) {
  if (plays && r.plays) { plays[gameKey(game)] = { plays: r.plays, people: r.people }; }
}

function writePlays(league, week, plays) {
  if (plays) { writeWorld(league, playsFile(league.season, week), { season: league.season, week, games: plays }); }
}

/* Plays the current week. Returns what happened, for the report. */
function playWeek(league, rng, hooks) {
  if (league.phase === 'deadline') {
    if (hooks && hooks.closeDeadline) { hooks.closeDeadline(league); }
    league.phase = 'regular';
  }
  if (league.phase !== 'regular') { throw new Error('The regular season is not on (phase: ' + league.phase + ').'); }
  const week = league.week;
  const games = league.schedule.filter((g) => g.week === week && !g.score);
  const log = readWorld(league, 'games-' + league.season + '.json', []);
  const extras = boosts.read(league);
  const out = { week, games: [], injuries: [], boosted: [] };
  const plays = keeping ? {} : null;
  games.forEach((g) => {
    countStarts(league, g);
    const r = play(league, g, rng, { neutral: !!g.neutral }, extras);
    keptPlays(plays, g, r);
    g.score = r.score;
    if (r.ot) { g.ot = true; }
    hurt(league, r.injuries);
    record(league, g, r, log);
    out.games.push({ home: g.home, away: g.away, score: r.score, ot: r.ot });
    out.injuries.push.apply(out.injuries, r.injuries);
    out.boosted.push.apply(out.boosted, r.boosted || []);
  });
  heal(league);
  writeWorld(league, 'games-' + league.season + '.json', log);
  writePlays(league, week, plays);
  league.week += 1;
  if (week === DEADLINE_WEEK && hooks && hooks.deadline) {
    const proposals = hooks.deadline(league);
    if (proposals && proposals.length) { league.phase = 'deadline'; out.deadline = proposals.length; }
  }
  if (week >= lastWeek(league)) {
    if (league.phase === 'deadline' && hooks && hooks.closeDeadline) { hooks.closeDeadline(league); }
    startPlayoffs(league);
  }
  return out;
}

/* Weeks the website has already played, from the week the league is on
   through `through`: each game's real score (or the six's, from their
   season file) goes into the schedule as if it had been simulated. Nobody
   gets a box score for them, injuries heal a week at a time, and the trade
   deadline comes round after Week 9 as usual. `results` are
   { week, home, away, score: [home, away], ot } with team keys; which side
   is listed as home does not matter. `egeHurt` says one of the six has
   already been hurt this season. */
function importWeeks(league, results, through, hooks, opts) {
  if (league.phase !== 'regular') { throw new Error('Weeks can only be taken in during the regular season (phase: ' + league.phase + ').'); }
  const last = Math.min(through, lastWeek(league));
  if (last < league.week) { throw new Error('The league is already past Week ' + through + '.'); }
  const log = readWorld(league, 'games-' + league.season + '.json', []);
  const out = { from: league.week, through: last, games: 0 };
  for (let week = league.week; week <= last; week += 1) {
    league.schedule.filter((g) => g.week === week && !g.score).forEach((g) => {
      const found = results.filter((r) => r.week === week &&
        ((r.home === g.home && r.away === g.away) || (r.home === g.away && r.away === g.home)))[0];
      if (!found) { throw new Error('No Week ' + week + ' result for ' + g.away + ' at ' + g.home + '.'); }
      g.score = found.home === g.home ? found.score.slice() : [found.score[1], found.score[0]];
      if (found.ot) { g.ot = true; }
      g.imported = true;
      log.push({ season: league.season, week, home: g.home, away: g.away, score: g.score, ot: g.ot || undefined, imported: true });
      out.games += 1;
    });
    heal(league);
    league.week = week + 1;
    if (week === DEADLINE_WEEK && hooks && hooks.deadline) {
      const proposals = hooks.deadline(league);
      if (proposals && proposals.length) { league.phase = 'deadline'; out.deadline = proposals.length; }
    }
  }
  if (opts && opts.egeHurt) {
    league.egeHurt = league.season;
    league.egeHurts = { season: league.season, count: Math.max(1, egeHurtCount(league)) };
  }
  writeWorld(league, 'games-' + league.season + '.json', log);
  if (league.week > lastWeek(league)) {
    if (league.phase === 'deadline' && hooks && hooks.closeDeadline) { hooks.closeDeadline(league); }
    startPlayoffs(league);
  }
  return out;
}

/* ------------------------------------------------------------- playoffs -- */

function startPlayoffs(league) {
  const table = standings(league.schedule, league.season);
  league.phase = 'playoffs';
  league.playoffs = { season: league.season, seeds: table.seeds, rounds: [], champion: null };
}

function seedOf(league, key) {
  const s = league.playoffs.seeds;
  const i = s.AFC.indexOf(key);
  return i !== -1 ? i + 1 : s.NFC.indexOf(key) + 1;
}

/* The games of the next playoff round. */
function nextRound(league) {
  const po = league.playoffs;
  const n = po.rounds.length;
  if (n === 0) {
    const games = [];
    ['AFC', 'NFC'].forEach((c) => {
      const s = po.seeds[c];
      [[1, 6], [2, 5], [3, 4]].forEach(([a, b]) => games.push({ home: s[a], away: s[b], conf: c }));
    });
    return games;
  }
  const alive = (conf) => {
    const last = po.rounds[n - 1].games.filter((g) => g.conf === conf).map((g) => g.winner);
    if (n === 1) { last.push(po.seeds[conf][0]); }
    return last.sort((a, b) => seedOf(league, a) - seedOf(league, b));
  };
  if (n === 1) {
    const games = [];
    ['AFC', 'NFC'].forEach((c) => {
      const t = alive(c);
      games.push({ home: t[0], away: t[3], conf: c }, { home: t[1], away: t[2], conf: c });
    });
    return games;
  }
  if (n === 2) {
    return ['AFC', 'NFC'].map((c) => { const t = alive(c); return { home: t[0], away: t[1], conf: c }; });
  }
  const afc = po.rounds[2].games.filter((g) => g.conf === 'AFC')[0].winner;
  const nfc = po.rounds[2].games.filter((g) => g.conf === 'NFC')[0].winner;
  return [league.season % 2 ? { home: afc, away: nfc, neutral: true, conf: 'SB' } : { home: nfc, away: afc, neutral: true, conf: 'SB' }];
}

function playRound(league, rng) {
  if (league.phase !== 'playoffs') { throw new Error('The playoffs are not on (phase: ' + league.phase + ').'); }
  const po = league.playoffs;
  const name = ROUNDS[po.rounds.length];
  const games = nextRound(league);
  const log = readWorld(league, 'games-' + league.season + '.json', []);
  const extras = boosts.read(league);
  const out = { round: name, games: [], injuries: [], boosted: [] };
  const plays = keeping ? {} : null;
  const week = lastWeek(league) + po.rounds.length + 1;
  games.forEach((g) => {
    g.playoff = true;
    g.round = name;
    g.week = week;
    const r = play(league, g, rng, { neutral: !!g.neutral, playoff: true }, extras);
    keptPlays(plays, g, r);
    g.score = r.score;
    if (r.ot) { g.ot = true; }
    g.winner = r.winner;
    hurt(league, r.injuries, g.week);
    record(league, g, r, log);
    out.games.push(g);
    out.injuries.push.apply(out.injuries, r.injuries);
    out.boosted.push.apply(out.boosted, r.boosted || []);
  });
  heal(league);
  writeWorld(league, 'games-' + league.season + '.json', log);
  writePlays(league, week, plays);
  po.rounds.push({ name, games });
  if (name === 'Super Bowl') {
    po.champion = games[0].winner;
    league.phase = 'offseason';
  }
  return out;
}

/* Where each team picks in next spring's draft: teams that missed the
   playoffs worst record first, then playoff teams by how far they got. */
function draftOrder(league) {
  const table = standings(league.schedule, league.season);
  const po = league.playoffs;
  const exit = {};
  if (po) {
    po.rounds.forEach((r, i) => r.games.forEach((g) => {
      const loser = g.winner === g.home ? g.away : g.home;
      exit[loser] = i + 1;
    }));
    if (po.champion) { exit[po.champion] = 5; }
  }
  const keys = Object.keys(table.records);
  return keys.sort((a, b) => {
    const ea = exit[a] || 0;
    const eb = exit[b] || 0;
    if (ea !== eb) { return ea - eb; }
    const ra = table.records[a];
    const rb = table.records[b];
    return (ra.pct - rb.pct) || (ra.diff - rb.diff) || a.localeCompare(b);
  });
}

module.exports = { startSeason, playWeek, playRound, importWeeks, startPlayoffs, nextRound, draftOrder, readWorld, writeWorld, lastWeek,
                   lastPlaces, startedShare, egeRisk, keepPlays, playsFile, gameKey, rollKey, DEADLINE_WEEK, ROUNDS, EGE_RISK };
