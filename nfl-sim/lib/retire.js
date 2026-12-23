/* ==========================================================================
   EGE Football NFL sim — retiring by hand, and coming back
   Sam can retire anybody whenever he likes (Sam, 2026-12-23): one of the
   six or any other player, on a team or a free agent, in the season or
   between seasons. He is off his team from the week the league plays next,
   his contract with him, and his season's stats stay as he left them.
   Everybody else still retires on his own in the offseason (offseason.js),
   except the six, who only ever do it here.

   A retired player keeps `retired`, the first season he is not in: this
   one, or the next once the playoffs have started. One who goes in the
   middle of a season keeps the week too (`retiredWeek`). `retiredSet` says
   Sam did it, so the offseason leaves him his skills and the rest, for if
   he comes back.

   Coming back is not the same for everybody:

   - One of the six is asked for again (six-offers.js): there are offers for
     him every offseason, before the draft, which waits until he has signed
     one or Sam has him stay retired, and every week of the season. He gets
     older and regresses on the website all the while (data/aging.js), so he
     comes back as good as his age has left him.
   - Anybody else is made a free agent (comeBack). The offseasons he missed
     are played out for him then, a year of aging each.
   ========================================================================== */

'use strict';

const { release } = require('./rosters');
const { develop } = require('./aging');
const { ageOn } = require('./offseason');
const { SKILLS, skillsFrom, archetypeOf } = require('./skills');
const { index } = require('./league');
const { seeded } = require('./rng');
const { TEAMS } = require('./teams');
const sixTrades = require('./six-trades');
const sixOffers = require('./six-offers');

function log(league, id, summary) {
  (league.transactions = league.transactions || []).push({ season: league.season, week: league.week, phase: league.phase,
                                                           kind: 'retire', id, summary });
}

/* Retires a player. Returns who, the team he was on (null for a free
   agent), when he is retired from, and for one of the six the move the
   site is told of and how many teams would have him back. */
function retire(league, id) {
  const p = league.byId.get(id);
  if (p && p.status === 'retired') { throw new Error(p.name + ' has already retired.'); }
  if (!p || (p.status !== 'active' && p.status !== 'fa')) { throw new Error((p ? p.name : id) + ' is not in the league.'); }
  const from = TEAMS[p.team] ? p.team : null;
  const over = league.phase === 'playoffs' || league.phase === 'offseason';
  const during = (league.phase === 'regular' || league.phase === 'deadline') && league.week > 1;
  if (from) { release(p, league.season); }
  p.team = null;
  p.status = 'retired';
  p.retired = over ? league.season + 1 : league.season;
  if (during) { p.retiredWeek = league.week; }
  p.retiredSet = true;
  /* The last season he was aged for, for a comeback. */
  p.agedIn = league.season;
  ['contract', 'injury', 'faSince', 'waived'].forEach((k) => { delete p[k]; });
  let moved = null;
  let offers = null;
  if (p.ege) {
    moved = sixTrades.record(league, p, from || p.lastTeam || null, null, true);
    /* Retiring him between seasons is Sam's answer for the season to come. */
    if (league.phase === 'draft' || league.phase === 'offseason') { p.stays = p.retired; }
    if (from) { sixOffers.drop(league, p.ege); } else { sixOffers.keepAsked(league, p.ege); }
    sixOffers.fill(league);
    offers = ((league.egeOffers || {})[p.ege] || { offers: [] }).offers.length;
  }
  index(league);
  const summary = p.name + ' (' + p.pos + (from ? ', ' + TEAMS[from].name : '') + ') retires' +
    (during ? ' before Week ' + league.week : '') + '.';
  log(league, p.id, summary);
  return { id: p.id, name: p.name, pos: p.pos, ege: p.ege || null, from, retired: p.retired, week: p.retiredWeek || null,
           offers, moved, summary };
}

/* Skills for a player whose own went with him when he retired, near what
   his archetype says he was. */
function skillsAgain(p, rng) {
  if (!SKILLS[p.pos]) { return; }
  const was = p.archetype;
  for (let i = 0; i < 40; i += 1) {
    const z = {};
    Object.keys(SKILLS[p.pos]).forEach((skill) => { z[skill] = rng.gauss(); });
    p.skills = skillsFrom(p.pos, p.ovr, z);
    p.archetype = archetypeOf(p.pos, p.skills, p.ovr);
    if (!was || p.archetype === was) { return; }
  }
}

/* A retired player who is not one of the six back in the league, as a free
   agent any team can sign, a year older for every offseason he missed. */
function comeBack(league, id) {
  const p = league.byId.get(id);
  if (!p || p.status !== 'retired') { throw new Error((p ? p.name : id) + ' has not retired.'); }
  if (p.ege) { throw new Error(p.name + ' comes back by signing one of his offers.'); }
  const rng = seeded((league.seed || 'ege-nfl') + (league.take ? ':take' + league.take : '') + ':comeback:' + league.season + ':' + p.id);
  const before = p.ovr;
  for (let year = (p.agedIn || p.retired || league.season) + 1; year <= league.season; year += 1) {
    const age = ageOn(p.born, year);
    p.age = age !== null ? age : (p.age || 30) + 1;
    develop(p, rng, rng.gauss, 0);
  }
  if (!p.skills) { skillsAgain(p, rng); }
  if (typeof p.durability !== 'number') { p.durability = Math.round(60 + rng() * 25); }
  if (typeof p.longevity !== 'number') { p.longevity = 50; }
  p.status = 'fa';
  p.team = 'FA';
  p.faSince = league.season;
  ['retired', 'retiredWeek', 'retiredSet', 'agedIn'].forEach((k) => { delete p[k]; });
  index(league);
  const summary = p.name + ' (' + p.pos + ') comes out of retirement as a free agent.';
  log(league, p.id, summary);
  return { id: p.id, name: p.name, pos: p.pos, age: p.age, before, ovr: p.ovr, summary };
}

/* A player as the site's rosters have him ({ name, pos, espn, ege, team,
   age, college }), which carry no ids: the one in the league he is, in one
   of `statuses` ('active', 'fa', 'retired'). Null with nobody like him, or
   two who cannot be told apart. */
function find(league, row, statuses) {
  if (row.ege) {
    const six = league.byId.get('ege:' + row.ege);
    return six && statuses.indexOf(six.status) !== -1 ? six : null;
  }
  let found = league.players.filter((p) => p.name === row.name && p.pos === row.pos && !p.ege && statuses.indexOf(p.status) !== -1);
  const narrow = (test) => {
    const some = found.length > 1 ? found.filter(test) : [];
    if (some.length) { found = some; }
  };
  narrow((p) => row.espn && String(p.espn) === String(row.espn));
  narrow((p) => row.team && (p.status === 'active' ? p.team : p.lastTeam) === row.team);
  narrow((p) => row.age && p.age === row.age);
  narrow((p) => row.college && p.college === row.college);
  return found.length === 1 ? found[0] : null;
}

module.exports = { retire, comeBack, find };
