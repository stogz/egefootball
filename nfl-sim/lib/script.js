/* ==========================================================================
   EGE Football NFL sim — a game with its stat lines set by hand
   Sam, 2026-12-06: "put in a stat and the simulator builds a game where the
   player had that stat line realistically", for any player in the league,
   several stats and several players at once, and plays written in ("Paxon
   77-yard TD catch") that have to happen during the game. It must not look
   set.

   Nothing is pasted onto a box score afterwards. The game is played snap by
   snap as any other (lib/game.js), with a director leaning on the dice it
   rolls anyway:

   - who the ball goes to and who carries it, and how often the team throws,
     paced so a line fills over the whole game and is done a few minutes
     before the end, not in the first half;
   - how far a catch or a run goes, a little longer or shorter than it
     would have been, and never past what the line has left, so the last
     catch of a 164-yard day is the one that makes it 164;
   - whether a drive ends in the end zone, and who scores: a player whose
     touchdowns are all in is not the one the ball goes to at the goal line,
     and a long run of his is caught at the 1;
   - the defense: who makes the sack, the pick and the tackle;
   - the plays written in, each called when the game reaches a snap it fits
     (a 77-yard touchdown catch needs the ball on his own 23, which a
     kickoff return sometimes puts there).

   The game is played many times this way on dice of its own, and the
   version kept is one where every line came out exactly, leaning on the
   dice least. If none did (a line nobody could have, or plays that never
   fit), the closest is kept and says what it missed.

   The players whose lines are set play the whole game: nobody gets hurt
   out of a line written for him. Everybody else plays as usual.

   A script, as the admin page and league.scripts keep it:
     { lines: [{ id, stat, value }], plays: [{ id, kind, yards, td }] }
   stat is one of STATS, kind one of PLAYS. lib/season.js plays a game of
   the week with its script (lib/run.js scriptGame).
   ========================================================================== */

'use strict';

const { gameDay, skill } = require('./lineup');
const { playGame } = require('./game');

/* What a line can set. `kind` says how it is paced. */
const STATS = {
  passYds: { label: 'Pass yds', group: 'pass', kind: 'yds' },
  passTd: { label: 'Pass TD', group: 'pass', kind: 'td' },
  passCmp: { label: 'Completions', group: 'pass', kind: 'count' },
  passAtt: { label: 'Attempts', group: 'pass', kind: 'att' },
  passInt: { label: 'INT thrown', group: 'pass', kind: 'int' },
  rushAtt: { label: 'Carries', group: 'rush', kind: 'count' },
  rushYds: { label: 'Rush yds', group: 'rush', kind: 'yds' },
  rushTd: { label: 'Rush TD', group: 'rush', kind: 'td' },
  rec: { label: 'Catches', group: 'rec', kind: 'count' },
  recYds: { label: 'Rec yds', group: 'rec', kind: 'yds' },
  recTd: { label: 'Rec TD', group: 'rec', kind: 'td' },
  tackles: { label: 'Tackles', group: 'def', kind: 'def' },
  sacks: { label: 'Sacks', group: 'def', kind: 'def' },
  ints: { label: 'INT', group: 'def', kind: 'def' },
  fgm: { label: 'FG made', group: 'kick', kind: 'kick' }
};

/* The plays that can be written in, and what each needs. */
const PLAYS = {
  catch: { label: 'Catch', group: 'rec', yards: true, td: true },
  run: { label: 'Run', group: 'rush', yards: true, td: true },
  throw: { label: 'Throw', group: 'pass', yards: true, td: true },
  pick: { label: 'Interception', group: 'def', td: true },
  sack: { label: 'Sack', group: 'def' },
  fg: { label: 'Field goal', group: 'kick', yards: true }
};

/* How far from the natural rate a lever may go. */
const LOOK = [0.03, 7];
const SHAPE = [0.5, 2.3];
/* Smooths the pace while little is left to go. */
const SMOOTH = { yds: 12, count: 0.8, att: 1.5, td: 0.3, int: 0.3, def: 0.5, kick: 0.4 };
/* Least a player is taken to do in a game, so a line for something he
   seldom does still has a pace to follow. */
const FLOOR = { passYds: 30, passTd: 0.3, passCmp: 3, passAtt: 5, passInt: 0.2, rushAtt: 1, rushYds: 4, rushTd: 0.08,
                rec: 0.8, recYds: 8, recTd: 0.08, tackles: 0.8, sacks: 0.12, ints: 0.06, fgm: 0.6 };
/* The count each kind of yards comes in. */
const COUNT = { pass: 'passCmp', rush: 'rushAtt', rec: 'rec' };

const GAME = 3600;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

/* ------------------------------------------------------------- lineups -- */

/* What each player in a team's game-day lineup can do: the groups of
   stats he can put up and the plays he can be written into. */
function roles(day) {
  const out = new Map();
  function put(p, groups, plays, slot) {
    if (!p || p.standIn) { return; }
    const was = out.get(p.id);
    if (was) {
      groups.forEach((x) => { if (was.groups.indexOf(x) === -1) { was.groups.push(x); } });
      plays.forEach((x) => { if (was.plays.indexOf(x) === -1) { was.plays.push(x); } });
      return;
    }
    out.set(p.id, { p, groups: groups.slice(), plays: plays.slice(), slot });
  }
  put(day.qb, ['pass', 'rush'], ['throw', 'run'], 'QB');
  day.rbs.forEach((p) => put(p, ['rush', 'rec'], ['run', 'catch'], 'RB'));
  /* Only the fastest receiver runs the jet sweep. */
  const sweep = day.wrs.reduce((a, b) => (skill(b, 'speed') > skill(a, 'speed') ? b : a));
  day.wrs.forEach((p) => put(p, p === sweep ? ['rec', 'rush'] : ['rec'], p === sweep ? ['catch', 'run'] : ['catch'], 'WR'));
  day.tes.forEach((p) => put(p, ['rec'], ['catch'], 'TE'));
  put(day.k, ['kick'], ['fg'], 'K');
  day.edge.concat(day.di).forEach((p) => put(p, ['def'], ['sack'], p.pos));
  day.lb.concat(day.cb, day.s).forEach((p) => put(p, ['def'], ['pick', 'sack'], p.pos));
  return out;
}

/* Both teams' lineups for the admin page's pickers: [{ team, players:
   [{ id, name, pos, groups, plays }] }], home first. `home` and `away` are
   { team, roster }. */
function lineups(home, away) {
  return [home, away].map((s) => {
    const list = [];
    roles(gameDay(s.team, s.roster)).forEach((r) => {
      list.push({ id: r.p.id, name: r.p.name, pos: r.p.pos, groups: r.groups, plays: r.plays, ege: r.p.ege || undefined });
    });
    return { team: s.team.key, players: list };
  });
}

/* The same, for a game of a week already played: from the week's save
   point (lib/rewind.js), the league as it went into the week, so a player
   hurt in the game is still in it and one back the week after is not. */
function lineupsAt(point, home, away) {
  const { ready, side } = require('./league');
  const league = ready(Object.assign({}, point.league, { world: '' }));
  return lineups(side(league, home), side(league, away));
}

/* ---------------------------------------------------------------- plan -- */

/* The script checked against the two lineups: every player in one of them,
   every stat and play one his role can have, nothing written in that adds
   up to more than his line. Throws what is wrong, in words. */
function planFor(home, away, script) {
  const sides = [home, away].map((s) => roles(gameDay(s.team, s.roster)));
  const want = new Map();
  function find(id) {
    for (let side = 0; side < 2; side += 1) {
      if (sides[side].has(id)) { return { side, role: sides[side].get(id) }; }
    }
    return null;
  }
  ((script && script.lines) || []).forEach((l) => {
    const def = STATS[l.stat];
    if (!def) { throw new Error('No stat called ' + l.stat + '.'); }
    const at = find(l.id);
    if (!at) { throw new Error('That player is not in either lineup for this game.'); }
    if (at.role.groups.indexOf(def.group) === -1) {
      throw new Error(at.role.p.name + ' (' + at.role.slot + ') cannot have ' + def.label.toLowerCase() + ' in this game.');
    }
    const value = Math.round(Number(l.value));
    if (!isFinite(value) || value < (def.kind === 'yds' ? -20 : 0) || value > (def.kind === 'yds' ? 700 : 60)) {
      throw new Error(def.label + ' for ' + at.role.p.name + ' has to be a number that can happen.');
    }
    const t = want.get(l.id) || { p: at.role.p, side: at.side, stats: {} };
    t.stats[l.stat] = value;
    want.set(l.id, t);
  });
  const forced = ((script && script.plays) || []).map((x, i) => {
    const def = PLAYS[x.kind];
    if (!def) { throw new Error('No play called ' + x.kind + '.'); }
    const at = find(x.id);
    if (!at) { throw new Error('That player is not in either lineup for this game.'); }
    if (at.role.plays.indexOf(x.kind) === -1) {
      throw new Error(at.role.p.name + ' (' + at.role.slot + ') cannot have a ' + def.label.toLowerCase() + ' written in.');
    }
    let yards = def.yards || x.kind === 'pick' || x.kind === 'sack' ? Math.round(Number(x.yards) || 0) : 0;
    const td = def.td ? Boolean(x.td) : false;
    if (x.kind === 'fg' && (yards < 18 || yards > 66)) { throw new Error('A field goal is 18 to 66 yards.'); }
    if ((x.kind === 'catch' || x.kind === 'throw' || x.kind === 'run') && (td ? yards < 1 || yards > 99 : yards < -5 || yards > 98)) {
      throw new Error('A ' + def.label.toLowerCase() + (td ? ' for a touchdown is 1 to 99 yards.' : ' is -5 to 98 yards.'));
    }
    if (x.kind === 'pick' && (yards < 0 || yards > 100)) { throw new Error('An interception return is 0 to 100 yards.'); }
    if (x.kind === 'pick' && !td) { yards = 0; }
    if (x.kind === 'sack' && (yards < 0 || yards > 20)) { throw new Error('A sack is 1 to 20 yards.'); }
    return { n: i, kind: x.kind, id: x.id, side: at.side, yards, td, p: at.role.p };
  });
  const plan = { want, forced, sides };
  /* What the written plays alone add to a line can't be more than it. */
  want.forEach((t) => {
    Object.keys(t.stats).forEach((stat) => {
      const fixed = forced.reduce((n, f) => n + adds(plan, f, t.p.id, stat, null), 0);
      const def = STATS[stat];
      if (def.kind !== 'yds' && fixed > t.stats[stat]) {
        throw new Error(t.p.name + ': the plays written in already make ' + fixed + ' ' + def.label.toLowerCase() + '.');
      }
    });
  });
  return plan;
}

/* What a written play adds to one player's stat. `qbs` are the two sides'
   quarterbacks as the game stands (null: the lineups'). */
function adds(plan, f, id, stat, qbs) {
  const qbOf = (side) => (qbs ? qbs[side] : firstQb(plan, side));
  const td = f.td ? 1 : 0;
  if (f.kind === 'catch') {
    if (id === f.id) { return ({ rec: 1, recYds: f.yards, recTd: td })[stat] || 0; }
    if (id === qbOf(f.side)) { return ({ passCmp: 1, passAtt: 1, passYds: f.yards, passTd: td })[stat] || 0; }
    return 0;
  }
  if (f.kind === 'throw') {
    return id === f.id ? ({ passCmp: 1, passAtt: 1, passYds: f.yards, passTd: td })[stat] || 0 : 0;
  }
  if (f.kind === 'run') { return id === f.id ? ({ rushAtt: 1, rushYds: f.yards, rushTd: td })[stat] || 0 : 0; }
  if (f.kind === 'pick') {
    if (id === f.id) { return stat === 'ints' ? 1 : 0; }
    if (id === qbOf(1 - f.side)) { return ({ passInt: 1, passAtt: 1 })[stat] || 0; }
    return 0;
  }
  if (f.kind === 'sack') { return id === f.id && stat === 'sacks' ? 1 : 0; }
  if (f.kind === 'fg') { return id === f.id && stat === 'fgm' ? 1 : 0; }
  return 0;
}

function firstQb(plan, side) {
  let id = null;
  plan.sides[side].forEach((r) => { if (r.slot === 'QB') { id = r.p.id; } });
  return id;
}

/* ----------------------------------------------------------- the pace -- */

/* The numbers a box score is read by, for how ordinary a game looks. */
const WATCHED = Object.keys(STATS).concat(['targets']);

/* What each player with a line does in this game left alone, over a few
   games played without a director: his average of every stat (`base`, the
   pace is read against it, never below FLOOR) and how much it varies
   (`spread`). Both quarterbacks are watched too, lines or not, since a
   quarterback's line is what anybody reads first. */
function calibrate(home, away, opts, plan, dice, games) {
  const watch = new Set(plan.want.keys());
  [0, 1].forEach((side) => { const q = firstQb(plan, side); if (q) { watch.add(q); } });
  const sums = new Map();
  watch.forEach((id) => sums.set(id, { s: {}, q: {} }));
  const pts = [[0, 0], [0, 0]];
  const n = games || 30;
  const o = Object.assign({}, opts, { log: false, director: null });
  for (let i = 0; i < n; i += 1) {
    const r = playGame(home, away, dice('pace', i), o);
    [0, 1].forEach((side) => { pts[side][0] += r.score[side]; pts[side][1] += r.score[side] * r.score[side]; });
    sums.forEach((acc, id) => {
      const line = r.box[id] || {};
      WATCHED.forEach((k) => {
        const v = line[k] || 0;
        acc.s[k] = (acc.s[k] || 0) + v;
        acc.q[k] = (acc.q[k] || 0) + v * v;
      });
    });
  }
  const base = new Map();
  const spread = new Map();
  sums.forEach((acc, id) => {
    const b = {};
    const m = {};
    WATCHED.forEach((k) => {
      const mean = acc.s[k] / n;
      b[k] = Math.max(FLOOR[k] || 0, mean);
      m[k] = { mean, sd: Math.sqrt(Math.max(0, acc.q[k] / n - mean * mean)) };
    });
    base.set(id, b);
    spread.set(id, m);
  });
  const points = pts.map((x, side) => {
    const mean = x[0] / n;
    return { mean: mean + pointsFrom(plan, spread, side, mean), sd: Math.max(7, Math.sqrt(Math.max(0, x[1] / n - mean * mean))) };
  });
  return { base, spread, points };
}

/* About how many more points than usual a side's lines take: the
   touchdowns past its players' natural ones, or the yards past theirs,
   whichever says more. Each counts for less than it scores, since it
   takes the place of other scoring: in natural games a player's extra
   touchdown comes with about 3.7 more points for his team, 11 more
   rushing yards or 22 more passing yards with about one, a field goal
   with about two. Throwing and catching count once between them. */
function pointsFrom(plan, spread, side, mean) {
  const ids = new Set();
  plan.want.forEach((t, id) => { if (t.side === side) { ids.add(id); } });
  plan.forced.forEach((f) => { if (f.side === side && f.kind !== 'pick' && f.kind !== 'sack') { ids.add(f.id); } });
  const qb = firstQb(plan, side);
  if (qb) { ids.add(qb); }
  const past = (id, k) => {
    const t = plan.want.get(id);
    const nat = spread.has(id) ? spread.get(id)[k].mean : 0;
    const v = t && Object.prototype.hasOwnProperty.call(t.stats, k) ? t.stats[k] :
      nat + plan.forced.reduce((sum, f) => sum + adds(plan, f, id, k), 0);
    return v - nat;
  };
  let rec = 0;
  let rush = 0;
  let recY = 0;
  let rushY = 0;
  let fg = 0;
  ids.forEach((id) => {
    if (id !== qb) { rec += past(id, 'recTd'); recY += past(id, 'recYds'); }
    rush += past(id, 'rushTd');
    rushY += past(id, 'rushYds');
    fg += past(id, 'fgm');
  });
  const pass = qb ? past(qb, 'passTd') : 0;
  const passY = qb ? past(qb, 'passYds') : 0;
  const sixes = plan.forced.filter((f) => f.kind === 'pick' && f.td && f.side === side).length;
  const tds = Math.max(pass, rec) + rush + sixes;
  const byTds = 3.7 * tds;
  const byYds = Math.max(passY, recY) / 22 + rushY / 11;
  const more = (Math.abs(byTds) > Math.abs(byYds) ? byTds : byYds) + 2 * fg;
  return Math.max(-0.6 * mean, more);
}

/* How far out of the ordinary a game's watched lines are, past what the
   script itself asks for: nothing within a standard deviation and a half,
   then the square of how far past it. Only what his role does counts for
   him (a quarterback's passing and running, not his tackles). */
function oddness(plan, cal, result) {
  let odd = 0;
  cal.spread.forEach((m, id) => {
    const t = plan.want.get(id);
    const line = result.box[id] || {};
    const role = plan.sides[0].get(id) || plan.sides[1].get(id);
    const groups = role ? role.groups : [];
    WATCHED.forEach((k) => {
      const group = k === 'targets' ? 'rec' : STATS[k].group;
      if (groups.indexOf(group) === -1 || (t && Object.prototype.hasOwnProperty.call(t.stats, k))) { return; }
      const kind = k === 'targets' ? 'count' : STATS[k].kind;
      const floor = { yds: 15, td: 0.6, count: 1.5, att: 3, int: 0.6, def: 0.8, kick: 0.8 }[kind];
      /* Yards set by hand come with the volume they take: 352 passing
         yards on 29 throws is a line nobody believes. */
      let mean = m[k].mean;
      const yds = group + 'Yds';
      if ((kind === 'count' || kind === 'att') && group !== 'def' && t && Object.prototype.hasOwnProperty.call(t.stats, yds) &&
          m[yds] && m[yds].mean > 0) {
        mean *= clamp(Math.pow(Math.max(0, t.stats[yds]) / m[yds].mean, 0.7), 0.3, 3);
      }
      const z = Math.abs((line[k] || 0) - mean) / Math.max(m[k].sd, floor);
      if (z > 1.5) { odd += (z - 1.5) * (z - 1.5); }
    });
  });
  /* And the score: a 57-20 rout for a line that needed no such thing. */
  (cal.points || []).forEach((pt, side) => {
    const z = Math.abs(result.score[side] - pt.mean) / pt.sd;
    if (z > 1.5) { odd += (z - 1.5) * (z - 1.5); }
  });
  return odd;
}

/* -------------------------------------------------------- the director -- */

/* The director for one playing of the game: what lib/game.js asks it as
   the snaps go by. */
function director(plan, base, g) {
  const rng = g.rng;
  /* When this version means to have every line done: two to nine minutes
     from the end. */
  const finish = 120 + rng() * 420;
  const forced = plan.forced.map((f) => Object.assign({}, f, { at: (0.04 + rng() * 0.78) * GAME, done: false }));
  let cost = 0;

  function elapsed() { return g.qtr >= 5 ? GAME : (g.qtr - 1) * 900 + (900 - g.clock); }
  /* The share of the game still to go before the lines should be done. */
  function rem() { return Math.max(0.015, (GAME - finish - elapsed()) / GAME); }

  function T(p) { return p ? plan.want.get(p.id) : null; }
  function has(t, stat) { return Boolean(t) && Object.prototype.hasOwnProperty.call(t.stats, stat); }
  function line(id) { return g.box[id] || {}; }
  function qbs() { return [g.sides[0].day.qb.id, g.sides[1].day.qb.id]; }

  /* What a player's stat still needs, less what the plays still to come
     will give him. */
  function need(t, stat) {
    const q = qbs();
    const reserved = forced.reduce((n, f) => (f.done ? n : n + adds(plan, f, t.p.id, stat, q)), 0);
    return t.stats[stat] - (line(t.p.id)[stat] || 0) - reserved;
  }

  /* How far ahead of his natural pace the rest of the game has to be: 1 is
     his own pace, 0 a line that is done. */
  function ratio(t, stat) {
    const n = need(t, stat);
    if (n <= 0) { return 0; }
    const c = SMOOTH[STATS[stat].kind];
    return (n + c) / (base.get(t.p.id)[stat] * rem() + c);
  }

  function tdLeft(t, group) {
    const key = group + 'Td';
    return has(t, key) ? Math.max(0, need(t, key)) : null;
  }

  /* --- who gets the ball --------------------------------------------- */

  function look(p) {
    const t = T(p);
    if (!t) { return 1; }
    if (has(t, 'rec') && need(t, 'rec') <= 0) { return LOOK[0]; }
    /* Yards done with no catch count set: still thrown at now and then (the
       throw falls incomplete), as a quiet day's receiver is. */
    if (has(t, 'recYds') && need(t, 'recYds') <= 0) { return 0.2; }
    let v = 1;
    if (has(t, 'rec')) { v = ratio(t, 'rec'); } else if (has(t, 'recYds')) {
      /* A small line comes more from short catches and drops than from not
         being looked at. */
      const r = ratio(t, 'recYds');
      v = Math.pow(r, r < 1 ? 0.35 : 0.65);
    }
    if (has(t, 'recTd')) {
      const left = need(t, 'recTd');
      if (g.yl >= 80) { v *= left > 0 ? clamp(ratio(t, 'recTd'), 1, 4) : 0.2; } else if (left > 0) { v *= clamp(Math.pow(ratio(t, 'recTd'), 0.3), 1, 1.6); }
    }
    return clamp(v, LOOK[0], LOOK[1]);
  }

  function rushLean(t) {
    if (!t) { return 1; }
    let v = 1;
    if (has(t, 'rushAtt')) {
      const r = ratio(t, 'rushAtt');
      if (!r) { return LOOK[0]; }
      v = r;
    } else if (has(t, 'rushYds')) {
      const r = ratio(t, 'rushYds');
      if (!r) { return LOOK[0]; }
      v = Math.pow(r, 0.65);
    }
    if (has(t, 'rushTd')) {
      const left = need(t, 'rushTd');
      if (g.yl >= 88) { v *= left > 0 ? clamp(ratio(t, 'rushTd'), 1, 4) : 0.15; } else if (left > 0) { v *= clamp(Math.pow(ratio(t, 'rushTd'), 0.3), 1, 1.5); }
    }
    return clamp(v, LOOK[0], 8);
  }

  /* --- how far it goes ------------------------------------------------ */

  /* How much longer (or shorter) than natural a gain of his should be. */
  function shapeOf(t, group) {
    const key = group + 'Yds';
    if (!has(t, key)) { return 1; }
    const n = need(t, key);
    if (n <= 0) { return 1; }
    const count = COUNT[group];
    const b = base.get(t.p.id);
    if (has(t, count)) {
      const c = need(t, count);
      if (c <= 0) { return 1; }
      const per = n / c;
      const natural = b[key] / Math.max(b[count], 0.5);
      return clamp(Math.pow(per / Math.max(natural, 1), 0.85), SHAPE[0], SHAPE[1]);
    }
    return clamp(Math.pow(ratio(t, key), 0.4), 0.6, 2);
  }

  /* A gain of some yards, as the play made it, for the players on it
     ([player, 'rec' | 'pass' | 'rush']): fitted to their lines. */
  function gain(gm, people, natural, room) {
    const on = people.filter((x) => T(x[0]));
    if (!on.length) { return approach(people, natural, room); }
    let out = natural;
    /* Longer or shorter, by the line that needs it most. */
    let shape = 1;
    on.forEach((x) => {
      const s = shapeOf(T(x[0]), x[1]);
      if (Math.abs(Math.log(s)) > Math.abs(Math.log(shape))) { shape = s; }
    });
    /* A short touchdown stays one: shrinking it would be what shows. */
    if (shape !== 1 && natural > 0 && !(shape < 1 && natural >= room && room <= 20)) {
      out = Math.min(room, Math.max(0, Math.round(natural * shape)));
      cost += Math.abs(Math.log(shape)) * 0.08;
    }
    /* Touchdowns: none for a line that has its, one for a line that needs
       it, near the goal line or on a long gain. */
    const left = on.map((x) => tdLeft(T(x[0]), x[1])).filter((x) => x !== null);
    const block = left.some((x) => x === 0);
    if (out >= room && block) {
      out = room - 1;
      cost += 0.6;
    } else if (out < room && out > 0 && room - out <= Math.round(out * 1.5) + 4 && !block && left.some((x) => x > 0)) {
      /* Only a gain that was going somewhere is taken the rest of the way:
         a stuffed run stays stuffed. */
      let pace = 0;
      on.forEach((x) => { if (tdLeft(T(x[0]), x[1])) { pace = Math.max(pace, ratio(T(x[0]), x[1] + 'Td')); } });
      const chance = room <= 20 ? clamp(0.1 * pace, 0, 0.75) * (room <= 10 ? 1.3 : 1) :
        out >= 15 && room <= 70 ? clamp(0.03 * pace, 0, 0.3) : 0;
      if (chance && rng() < chance) {
        out = room;
        cost += 0.5;
      }
    }
    /* Never past what the yards have left; the last catch (or carry) of a
       line with its count set is the one that fills it. */
    let cap = Infinity;
    let last = false;
    on.forEach((x) => {
      const t = T(x[0]);
      const key = x[1] + 'Yds';
      if (has(t, key)) { cap = Math.min(cap, need(t, key)); }
      if (has(t, COUNT[x[1]]) && need(t, COUNT[x[1]]) === 1) { last = true; }
    });
    if (cap !== Infinity) {
      if (out > cap) {
        cost += Math.min(2, (out - cap) / 25);
        out = Math.max(cap, Math.min(natural, 0));
      }
      if (last && out < cap) {
        cost += Math.min(2, (cap - out) / 25);
        out = Math.min(cap, block ? room - 1 : room);
      }
    }
    if (out >= room && block) { out = room - 1; }
    return out;
  }

  /* A play by nobody with a line, when a written play needs the ball on one
     yard line (a 77-yard touchdown from his own 23): a few yards either
     way, so the drive gets there. */
  function approach(people, natural, room) {
    const o = g.poss;
    const f = forced.filter((x) => !x.done && x.td && ['catch', 'run', 'throw'].indexOf(x.kind) !== -1 &&
      x.side === o && elapsed() >= x.at - 240)[0];
    if (!f || natural >= room) { return natural; }
    const to = room - f.yards;
    if (to < 0 || Math.abs(to - natural) > 4 || to === natural) { return natural; }
    if (natural >= 0 && to < 0) { return natural; }
    cost += 0.15;
    return to;
  }

  /* --- the plays written in ------------------------------------------- */

  function kickRange(K) { return 56 + 0.3 * (skill(K, 'power') - 80); }

  function playerOf(f) {
    const d = g.sides[f.side].day;
    const all = [d.qb, d.k].concat(d.rbs, d.wrs, d.tes, d.edge, d.di, d.lb, d.cb, d.s);
    return all.filter((p) => p && p.id === f.id)[0] || null;
  }

  /* Where a written catch or throw goes in the air, for its yards. */
  function flight(f, yards) {
    let air;
    if (yards >= 45) { air = clamp(Math.round(yards * (0.35 + 0.35 * rng())), 22, 55); } else if (yards >= 25) {
      air = clamp(Math.round(yards * (0.5 + 0.4 * rng())), 16, yards);
    } else if (yards >= 12) { air = clamp(Math.round(yards * (0.45 + 0.5 * rng())), 8, yards); } else if (yards >= 4) {
      air = clamp(Math.round(yards * (0.3 + 0.6 * rng())), 1, yards);
    } else { air = yards - 2 - Math.floor(rng() * 3); }
    f.air = air;
    f.depth = air >= 20 ? 'deep' : air >= 10 ? 'mid' : air >= 0 ? 'short' : 'screen';
  }

  /* The written play this snap is, if any. */
  function forcedNow(gm, shot, mode) {
    if (g.qtr >= 5 || shot) { return null; }
    const room = 100 - g.yl;
    const now = elapsed();
    for (let i = 0; i < forced.length; i += 1) {
      const f = forced[i];
      if (f.done || now < f.at) { continue; }
      const offense = f.kind === 'catch' || f.kind === 'run' || f.kind === 'throw' || f.kind === 'fg';
      if (offense !== (g.poss === f.side)) { continue; }
      const p = playerOf(f);
      if (!p) { continue; }
      const day = g.sides[f.side].day;
      if (f.kind === 'fg') {
        const dist = room + 17;
        const late = (g.qtr === 2 || g.qtr === 4) && g.clock <= 6;
        if (dist === f.yards && (g.down === 4 || late) && dist <= kickRange(p) + 4) { return f; }
        continue;
      }
      if (g.down === 4 || mode === 'milk') { continue; }
      if (f.kind === 'catch' || f.kind === 'throw' || f.kind === 'run') {
        if (f.kind === 'catch' && !day.targets.some((x) => x.p === p)) { continue; }
        if (f.kind === 'throw' && day.qb !== p) { continue; }
        if (f.td ? room !== f.yards : f.yards >= room) { continue; }
        if (f.kind !== 'run') { flight(f, f.td ? room : f.yards); }
        return f;
      }
      if (f.kind === 'pick') {
        if (f.td && f.yards) {
          const air = f.yards - g.yl;
          if (air < 1 || air > 45) { continue; }
          f.air = air;
          f.depth = air >= 20 ? 'deep' : air >= 10 ? 'mid' : 'short';
        }
        return f;
      }
      if (f.kind === 'sack') {
        if (f.yards && f.yards >= g.yl) { continue; }
        return f;
      }
    }
    return null;
  }

  /* A drive's start, when a written touchdown needs the ball on one yard
     line and a return can put it there. */
  function start(gm, side, yl, how) {
    const f = forced.filter((x) => !x.done && x.td && ['catch', 'run', 'throw'].indexOf(x.kind) !== -1 &&
      x.side === side && elapsed() >= x.at - 300)[0];
    if (!f) { return yl; }
    const spot = 100 - f.yards;
    const fits = how === 'kick' ? spot >= 12 && spot <= 40 : spot >= 5 && spot <= 45;
    if (!fits || spot === yl || rng() > 0.65) { return yl; }
    cost += 0.1;
    return spot;
  }

  /* --- the team ------------------------------------------------------- */

  /* A team with big lines to fill plays a little above itself that day, one
     with small ones a little below. */
  function edgeFor(side) {
    const terms = [];
    plan.want.forEach((t) => {
      if (t.side !== side) { return; }
      ['passYds', 'rushYds', 'recYds', 'passTd', 'rushTd', 'recTd'].forEach((k) => {
        if (!has(t, k)) { return; }
        const c = SMOOTH[STATS[k].kind];
        const b = base.get(t.p.id)[k];
        terms.push(Math.log((Math.max(0, t.stats[k]) + c) / (b + c)) * (STATS[k].kind === 'td' ? 0.6 : 1));
      });
    });
    if (!terms.length) { return 0; }
    return clamp(terms.reduce((a, b) => a + b, 0) / terms.length, -2, 2);
  }

  function passRate(gm, p) {
    const day = g.sides[g.poss].day;
    let shift = 0;
    const q = T(day.qb);
    if (q) {
      if (has(q, 'passAtt')) { const r = ratio(q, 'passAtt'); shift += r ? 0.12 * Math.log(r) : -0.35; } else if (has(q, 'passYds')) {
        const r = ratio(q, 'passYds');
        shift += r ? 0.08 * Math.log(r) : -0.25;
      } else if (has(q, 'passCmp')) { const r = ratio(q, 'passCmp'); shift += r ? 0.08 * Math.log(r) : -0.25; }
    }
    day.rbs.forEach((rb) => {
      const t = T(rb);
      if (!t || !(has(t, 'rushAtt') || has(t, 'rushYds'))) { return; }
      const v = rushLean(t);
      if (v > 1) { shift -= clamp(0.06 * Math.log(v), 0, 0.15); }
    });
    day.targets.forEach((x) => {
      const t = T(x.p);
      if (!t || !(has(t, 'rec') || has(t, 'recYds'))) { return; }
      const v = look(x.p);
      if (v > 1) { shift += clamp(0.03 * Math.log(v), 0, 0.08); }
    });
    return clamp(p + clamp(shift, -0.3, 0.25), 0.08, 0.985);
  }

  function depths(gm, sh, mi, de) {
    const q = T(g.sides[g.poss].day.qb);
    if (!q || !has(q, 'passYds')) { return [sh, mi, de]; }
    const s = shapeOf(q, 'pass');
    return [sh, mi * Math.sqrt(s), de * s];
  }

  function comp(qb, target, p) {
    let shift = 0;
    const q = T(qb);
    if (has(q, 'passCmp')) { const r = ratio(q, 'passCmp'); shift += r ? 0.05 * Math.log(r) : -0.2; } else if (has(q, 'passYds')) {
      const r = ratio(q, 'passYds');
      if (r) { shift += 0.03 * Math.log(r); }
    }
    const t = T(target);
    if (has(t, 'rec')) { const r = ratio(t, 'rec'); if (r) { shift += 0.04 * Math.log(r); } } else if (has(t, 'recYds')) {
      const r = ratio(t, 'recYds');
      if (r && r < 1) { shift += 0.05 * Math.log(r); }
    }
    return clamp(p + clamp(shift, -0.2, 0.15), 0.05, 0.97);
  }

  function inter(qb, d, p) {
    const q = T(qb);
    if (has(q, 'passInt')) {
      const r = ratio(q, 'passInt');
      if (!r) { return 0; }
      p *= clamp(r, 1, 6);
    }
    let lift = 1;
    plan.want.forEach((t) => {
      if (t.side === d && has(t, 'ints')) { lift = Math.max(lift, clamp(ratio(t, 'ints'), 1, 4)); }
    });
    return clamp(p * lift, 0, 0.35);
  }

  /* A catch that a full line can't take: it falls incomplete. With `yards`
     (a hail mary), one that would run past what a line has left. */
  function deny(qb, target, yards, td) {
    const t = T(target);
    const q = T(qb);
    if ((has(t, 'rec') && need(t, 'rec') <= 0) || (has(t, 'recYds') && need(t, 'recYds') <= 0)) { return true; }
    if ((has(q, 'passCmp') && need(q, 'passCmp') <= 0) || (has(q, 'passYds') && need(q, 'passYds') <= 0)) { return true; }
    if (typeof yards === 'number') {
      if ((has(t, 'recYds') && need(t, 'recYds') < yards) || (has(q, 'passYds') && need(q, 'passYds') < yards)) { return true; }
      if (td && ((has(t, 'recTd') && need(t, 'recTd') <= 0) || (has(q, 'passTd') && need(q, 'passTd') <= 0))) { return true; }
    }
    return false;
  }

  /* Whether a receiver can take a written throw without running past his
     own line. */
  function takes(p, f) {
    const t = T(p);
    if (!t) { return true; }
    if (has(t, 'rec') && need(t, 'rec') < 1) { return false; }
    if (has(t, 'recYds') && need(t, 'recYds') < f.yards) { return false; }
    if (f.td && has(t, 'recTd') && need(t, 'recTd') < 1) { return false; }
    return true;
  }

  return {
    get cost() { return cost; },
    forced: forcedNow,
    did(f) { f.done = true; },
    player: playerOf,
    pending() { return forced.filter((f) => !f.done).length; },
    edge: edgeFor,
    passRate,
    depths,
    lean() { return look; },
    takes,
    comp,
    inter,
    deny,
    gain,
    start,
    capped(p) {
      const t = T(p);
      if (!t || !(has(t, 'recTd') || has(t, 'rushTd'))) { return null; }
      return !((has(t, 'recTd') && need(t, 'recTd') > 0) || (has(t, 'rushTd') && need(t, 'rushTd') > 0));
    },
    carry(gm, p) { return rushLean(T(p)); },
    qbRun(gm, qb, chance) {
      const t = T(qb);
      let c = chance;
      if (t && (has(t, 'rushAtt') || has(t, 'rushYds') || has(t, 'rushTd'))) { c = chance * rushLean(t); }
      const day = g.sides[g.poss].day;
      if (day.rbs.some((rb) => rushLean(T(rb)) > 1.5)) { c *= 0.6; }
      return clamp(c, 0, 0.5);
    },
    scramble(qb, chance) {
      const t = T(qb);
      if (!t || !(has(t, 'rushAtt') || has(t, 'rushYds') || has(t, 'rushTd'))) { return chance; }
      return clamp(chance * Math.pow(rushLean(t), 0.7), 0, 0.4);
    },
    sweep(day, chance) {
      const fast = day.wrs.reduce((a, b) => (skill(b, 'speed') > skill(a, 'speed') ? b : a));
      const t = T(fast);
      if (!t || !(has(t, 'rushAtt') || has(t, 'rushYds') || has(t, 'rushTd'))) { return chance; }
      return clamp(chance * rushLean(t), 0, 0.25);
    },
    sack(d, p) {
      let lift = 1;
      plan.want.forEach((t) => {
        if (t.side === d && has(t, 'sacks')) { lift = Math.max(lift, clamp(Math.pow(ratio(t, 'sacks'), 0.7), 1, 2.5)); }
      });
      return clamp(p * lift, 0, 0.6);
    },
    weight(p, stat) {
      const t = T(p);
      if (!has(t, stat)) { return 1; }
      const r = ratio(t, stat);
      return r ? clamp(r, 0.3, 8) : 0;
    },
    kick(K, chance) {
      const t = T(K);
      if (!has(t, 'fgm')) { return chance; }
      return need(t, 'fgm') > 0 ? 1 - (1 - chance) * 0.3 : chance * 0.5;
    },
    goFor(K, chance) {
      const t = T(K);
      return has(t, 'fgm') && need(t, 'fgm') > 0 ? chance * 0.3 : chance;
    },
    spare(p) { return plan.want.has(p.id) || plan.forced.some((f) => f.id === p.id); }
  };
}

/* ------------------------------------------------------------ the search -- */

/* How far a played game is from the script: { total, lines: [{ id, name,
   stat, want, got }], plays: [written plays that never happened] }. */
function missesOf(plan, result, dir) {
  const lines = [];
  let total = 0;
  plan.want.forEach((t, id) => {
    const line = result.box[id] || {};
    Object.keys(t.stats).forEach((stat) => {
      const got = line[stat] || 0;
      const off = Math.abs(got - t.stats[stat]);
      total += STATS[stat].kind === 'yds' ? off / 10 : off;
      lines.push({ id, name: t.p.name, stat, want: t.stats[stat], got });
    });
  });
  const left = dir ? dir.pending() : 0;
  total += left * 3;
  return { total, lines, pending: left };
}

/* Plays the game with its script. `dice(what, i)` hands out the dice of
   each try; `opts` are the game's own (lib/season.js play). `settings`:
   `pick`, a try already chosen, played again as it was (and searched
   afresh only if it no longer comes out exactly); `tries` and `ms`, how
   long to look; `enough`, how many exact versions to choose among.
   Returns { result, pick, exact, misses, tries }. */
function playScripted(home, away, opts, script, dice, settings) {
  const s = settings || {};
  const plan = planFor(home, away, script);
  const cal = calibrate(home, away, opts, plan, dice);
  let made = null;
  const quiet = Object.assign({}, opts, { log: false, director: (g) => (made = director(plan, cal.base, g)) });
  const loud = Object.assign({}, opts, { director: (g) => (made = director(plan, cal.base, g)) });
  function once(i, o) {
    const result = playGame(home, away, dice('try', i), o);
    const miss = missesOf(plan, result, made);
    return { i, result, miss, cost: made.cost + (miss.total ? 0 : 2 * oddness(plan, cal, result)) };
  }
  if (typeof s.pick === 'number') {
    const again = once(s.pick, loud);
    if (!s.exact || again.miss.total === 0) {
      return { result: again.result, pick: s.pick, exact: again.miss.total === 0, misses: again.miss, tries: 1 };
    }
  }
  const from = typeof s.pick === 'number' ? s.pick + 1 : 0;
  const limit = s.tries || 2500;
  const ms = s.ms || 9000;
  const enough = s.enough || 6;
  const began = Date.now();
  const exact = [];
  let best = null;
  let n = 0;
  for (let i = from; i < from + limit; i += 1) {
    n += 1;
    const v = once(i, quiet);
    if (v.miss.total === 0) {
      exact.push(v);
      if (exact.length >= enough) { break; }
    } else if (!best || v.miss.total < best.miss.total) {
      best = v;
    }
    if (Date.now() - began > ms && (exact.length || n >= 200)) { break; }
  }
  const pick = exact.length ? exact.sort((a, b) => a.cost - b.cost || a.i - b.i)[0] : best;
  const kept = once(pick.i, loud);
  return { result: kept.result, pick: pick.i, exact: kept.miss.total === 0, misses: kept.miss, tries: n };
}

module.exports = { STATS, PLAYS, lineups, lineupsAt, planFor, playScripted, director, calibrate, oddness, missesOf, roles };
