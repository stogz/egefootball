/* ==========================================================================
   EGE Football — the team pages against who is on the team
   A team page once listed one of the six after he had left, and read its
   record off his games, which were his new team's (Sam, 2026-12-27). This
   fails if that can happen again. Two things are checked on every NFL team
   page, with every week out:

   - the EGE players on it are the ones on the team, and each of the six is
     on one team's page at most;
   - its record is the regular season that team played, counted here from
     the scores themselves rather than by the code the page uses.

   First in every season as its files have it, then in one season with each
   of the six moved in turn in every way the NFL sim can move him
   (nfl-sim/lib/six-trades.js), laid over the files the way the site does
   (js/stored-weeks.js).

       node tools/check-teams.js

   A failure is listed and exits with 1.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FILES = ['data/players.js', 'data/conferences.js', 'data/logos.js', 'data/nfl.js', 'data/season.js',
  'data/ratings.js', 'data/statline.js', 'data/aging.js']
  .concat(fs.readdirSync(path.join(ROOT, 'stats')).filter((name) => /^\d{4}\.js$/.test(name)).sort()
    .map((name) => 'stats/' + name))
  .concat(['data/nfl-results.js', 'data/games.js', 'js/stored-weeks.js']);
const SCRIPTS = FILES.map((file) => new vm.Script(fs.readFileSync(path.join(ROOT, file), 'utf8'), { filename: file }));

/* From this season on, every NFL score is in data/nfl-results.js. */
const ALL_SIMMED = 2024;
const ROUNDS = 22;

const problems = [];
let pages = 0;

function load() {
  const box = {};
  box.window = box;
  vm.createContext(box);
  SCRIPTS.forEach((script) => script.runInContext(box));
  const EGE = box.EGE;
  EGE.seasonsPlayed().forEach((year) => {
    EGE.publishedWeeks[year] = Array.from({ length: ROUNDS + 2 }, (none, week) => week);
  });
  return EGE;
}

/* What a team did in the regular season, from the scores alone; null for a
   season whose scores are not all in one place, or that has none yet. */
function played(EGE, school, season) {
  const scores = season >= ALL_SIMMED && (EGE.nflSimResults || {})[season];
  if (!scores) { return null; }
  let wins = 0;
  let losses = 0;
  scores.games.forEach((game) => {
    if (game.home !== school && game.away !== school) { return; }
    const [us, them] = game.home === school ? game.score : [game.score[1], game.score[0]];
    if (us > them) { wins += 1; } else { losses += 1; }
  });
  return wins + '-' + losses;
}

/* `on` is who is on which team, as { slug: team key, or null }. */
function check(EGE, season, on, what) {
  const listed = {};
  EGE.teamsIn(season).forEach((entry) => {
    entry.players.forEach((player) => {
      (listed[player.slug] = listed[player.slug] || []).push(entry.key);
    });
    if (entry.team.tier !== 'nfl') { return; }
    pages += 1;
    const record = played(EGE, entry.team.school, season);
    const told = EGE.teamRecordFor(entry, season).text;
    if (record && told !== record) {
      problems.push(`${what}: ${season} ${entry.team.school} says ${told}, and went ${record}`);
    }
  });
  Object.keys(on).forEach((slug) => {
    const pagesOf = (listed[slug] || []).join(', ');
    if (pagesOf !== (on[slug] || '')) {
      problems.push(`${what}: in ${season} ${slug} is on ${on[slug] || 'no team'}, and listed on ${pagesOf || 'none'}`);
    }
  });
}

/* Where the files alone say each of the six ended a season: his last move
   in them, and before any the school or team he started with. */
function fromFiles(EGE, season) {
  const on = {};
  EGE.players.forEach((player) => {
    let key = EGE.tierFor(season) === 'highSchool' ? player.team : player.college;
    if (EGE.tierFor(season) !== 'highSchool') {
      for (let year = 2018; year <= season; year += 1) {
        key = (player.transfers || {})[year] || key;
        (((EGE.stats[year] || {}).trades || {})[player.slug] || []).slice().sort((a, b) => a.week - b.week)
          .forEach((move) => { key = move.to; });
      }
    }
    on[player.slug] = key && EGE.teams[key] ? key : null;
  });
  return on;
}

/* --- every season as it is ------------------------------------------------ */

const files = load();
files.seasonsPlayed().forEach((season) => check(files, season, fromFiles(files, season), 'As it is'));

/* --- and with one of the six moved ---------------------------------------- */

const WAIVED = files.storedWeeks.WAIVED;
const RETIRED = files.storedWeeks.RETIRED;

/* [from week, to], `NEW` and `OTHER` two teams none of the six are on. */
const MOVES = {
  'Moved between seasons': [[1, 'NEW']],
  'Traded in the season': [[8, 'NEW']],
  'Traded twice': [[4, 'NEW'], [9, 'OTHER']],
  'Moved between seasons, then traded': [[1, 'NEW'], [9, 'OTHER']],
  'Traded away and back': [[4, 'NEW'], [9, 'OLD']],
  'Waived': [[6, WAIVED]],
  'Waived between seasons': [[1, WAIVED]],
  'Waived, then signed': [[6, WAIVED], [10, 'NEW']],
  'Retired in the season': [[10, RETIRED]],
  'Retired between seasons': [[1, RETIRED]],
  'Retired, then back': [[1, RETIRED], [12, 'NEW']]
};

/* The last season with every score in. */
const SEASON = files.seasonsPlayed().filter((year) => played(files, 'Buffalo Bills', year)).pop();

/* A team's games from the scores, as a season file writes them. */
function gamesOf(EGE, key, from) {
  const school = EGE.teams[key].school;
  return EGE.nflSimResults[SEASON].games.filter((game) => game.week >= from && (game.home === school || game.away === school))
    .map((game) => {
      const home = game.home === school;
      return { week: game.week, date: null, kickoff: null, opponent: home ? game.away : game.home, home: home,
               conference: false, booster: null, stats: null,
               result: { teamScore: game.score[home ? 0 : 1], opponentScore: game.score[home ? 1 : 0] } };
    });
}

files.players.forEach((who) => {
  Object.keys(MOVES).forEach((what) => {
    const EGE = load();
    const player = EGE.playerBySlug(who.slug);
    const stats = EGE.stats[SEASON];
    /* The season over again: nobody moved in it, and he starts it on a
       team with games of its own. */
    stats.trades = {};
    const taken = EGE.players.map((p) => EGE.teamKeyFor(p, SEASON));
    const free = Object.keys(EGE.nfl.teams).map((key) => EGE.nfl.teams[key].site).filter((key) => taken.indexOf(key) === -1);
    const old = free[0];
    player.transfers = Object.assign({}, player.transfers, { [SEASON]: old });
    EGE.players.forEach((p) => {
      const key = EGE.teamKeyFor(p, SEASON);
      stats.games[p.slug] = key ? gamesOf(EGE, key, 1) : [];
    });
    const teams = { OLD: old, NEW: free[1], OTHER: free[2] };
    let from = old;
    let list = stats.games[player.slug];
    const rows = MOVES[what].map(([week, name]) => {
      const to = teams[name] || name;
      const plays = to !== WAIVED && to !== RETIRED;
      list = list.filter((game) => game.week < week).concat(plays ? gamesOf(EGE, to, week) : []);
      const row = { season: SEASON, slug: player.slug, week: week, from_team: from, to_team: to, games: [],
                    saved_at: '2000-01-01T00:00:00Z' };
      from = plays ? to : null;
      return row;
    });
    /* And a playoff win for whoever he ends up with, which no record counts. */
    if (from) {
      list = list.concat([{ week: 19, playoff: true, opponent: 'Nobody', home: true, stats: null,
                            result: { teamScore: 30, opponentScore: 3 } }]);
    }
    stats.games[player.slug] = list;
    EGE.storedWeeks.apply([], rows);

    const on = {};
    EGE.players.forEach((p) => { on[p.slug] = p === player ? from : EGE.teamKeyFor(p, SEASON); });
    check(EGE, SEASON, on, `${what} (${player.name})`);
    /* The team he left has a page too, which reads its record off the
       standings once none of the six is on it. */
    [old, teams.NEW, teams.OTHER].forEach((key) => {
      const row = EGE.teamStandingFor(key, SEASON);
      const told = row.wins + '-' + row.losses;
      const record = played(EGE, EGE.teams[key].school, SEASON);
      pages += 1;
      if (told !== record) { problems.push(`${what} (${player.name}): ${key} says ${told}, and went ${record}`); }
    });
  });
});

if (problems.length) {
  problems.forEach((line) => console.log('FAIL  ' + line));
  console.log(`${problems.length} wrong on ${pages} team pages.`);
  process.exit(1);
}
console.log(`${pages} team pages checked: every EGE player on his own team's, every record that team's own.`);
