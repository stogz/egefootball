#!/usr/bin/env node
/* ==========================================================================
   EGE Football NFL sim — the command line
   Everything is run from here; nothing here touches the website. The world
   (the league as it stands, the season's games and stats, the trade queue,
   team ratings and reports) lives in the world folder, which is private:
   /mnt/project-files/nfl-sim/world in the project, or NFL_SIM_WORLD, or
   --world DIR.

     node nfl-sim/sim.js status                 where the league is
     node nfl-sim/sim.js week                   play the next week (or playoff round)
     node nfl-sim/sim.js season                 play to the end of the regular season
     node nfl-sim/sim.js playoffs               play the playoffs
     node nfl-sim/sim.js resim 12               play Week 12 again on new dice (19-22: a playoff
                                                round); weeks after it are undone
     node nfl-sim/sim.js undo 12                back to before Week 12 (undo alone: the weeks
                                                that can be undone)
     node nfl-sim/sim.js standings
     node nfl-sim/sim.js rankings               team ratings (private)
     node nfl-sim/sim.js team DET               roster, schemes, fit, contracts
     node nfl-sim/sim.js player "Sam Stogsdill"
     node nfl-sim/sim.js matchup DET SEA        Detroit at Seattle, sized up
     node nfl-sim/sim.js tendencies CHI         how a team calls plays and who gets the ball
     node nfl-sim/sim.js games [12] [--season YEAR]   a week as played: the six's lines, every
                                                score, leaders and box score (alone: the last week)
     node nfl-sim/sim.js offseason              aging, contracts, schemes, trade proposals
     node nfl-sim/sim.js draft [--place cooper-clark=LAC[:2]]
     node nfl-sim/sim.js draft-order [YEAR]     every round's order and who owns each pick
     node nfl-sim/sim.js upload-draft FILE      a draft written by hand (rounds 1-2, say), kept
                                                for the draft (--check only checks it; --remove)
     node nfl-sim/sim.js offers                 every team's offer for the six in free agency
     node nfl-sim/sim.js accept sam-stogsdill SF   he signs the 49ers' offer
     node nfl-sim/sim.js trades [all]           the queue
     node nfl-sim/sim.js approve 2024-O3
     node nfl-sim/sim.js reject 2024-O3
     node nfl-sim/sim.js trade "DET: Andrew Parr, 2025 R2 / SEA: Kenneth Walker"
     node nfl-sim/sim.js edit "Drake Maye" --ovr 85 [--pot 95]   set a player's overall
                                                and ceiling (a prospect too, before his draft)
     node nfl-sim/sim.js contract "Name" [--apy 12.5] [--through 2027]   set his contract
     node nfl-sim/sim.js release "Name"         cut him: a free agent from now on (one of the
                                                six in season is waived: offers, and no games)
     node nfl-sim/sim.js retire "Name"          he retires, whenever it is (the six keep getting
                                                offers: "accept" brings one back)
     node nfl-sim/sim.js stay andrew-parr       he stays retired, and the draft goes on without him
     node nfl-sim/sim.js unretire "Name"        a retired player back as a free agent
     node nfl-sim/sim.js archetype sam-stogsdill "Power Back"   one of the six's archetype
                                                (no archetype: back to the one his skills give)
     node nfl-sim/sim.js scheme DET offense "Air Raid"   switch a team's scheme (it keeps it)
     node nfl-sim/sim.js direction CHI rebuild   set a team competing, retooling or rebuilding
                                                (it keeps it; auto: back to the sim's pick)
     node nfl-sim/sim.js find-trades "Name" [--refresh 1]   teams he would suit better that
                                                would trade for him (--refresh: another set)
     node nfl-sim/sim.js find-trades 2026-R1-DET   the same for a pick
     node nfl-sim/sim.js rosters DET [YEAR]     a team's roster that season, and who came and went
     node nfl-sim/sim.js report                 a written report into the world folder
     node nfl-sim/sim.js reset --force          start over from the 2023 kickoff

   The website:
     node nfl-sim/sim.js import-site --through 9   take the site's first weeks as played
     node nfl-sim/sim.js site [--season YEAR]   write the sim's games into stats/YEAR.js
                                                and data/nfl-results.js
     node nfl-sim/sim.js export                 write data/nfl-rosters.json for the
                                                Teams pages (nothing private in it)

   Every command that plays games is seeded from the world's seed and where
   the league is, so the same world always plays out the same way.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const { worldDir, teamOf } = require('./lib/league');
const run = require('./lib/run');
const site = require('./lib/site');
const season = require('./lib/season');
const { standings, recordText } = require('./lib/standings');
const { rateTeams } = require('./lib/team-ratings');
const { assess, describe } = require('./lib/assess');
const trades = require('./lib/trades');
const draftPlan = require('./lib/draft-plan');
const edits = require('./lib/edits');
const { findTrades, findPickTrades } = require('./lib/trade-finder');
const tendencies = require('./lib/tendencies');
const weeks = require('./lib/weeks');
const history = require('./lib/history');
const { depthChart } = require('./lib/lineup');
const { OFFENSE, DEFENSE, fitOf, schemeFor } = require('./lib/schemes');
const { payroll } = require('./lib/rosters');
const { capFor } = require('./lib/value');
const { TEAMS } = require('./lib/teams');
const sixTrades = require('./lib/six-trades');
const io = require('./lib/io');

const args = process.argv.slice(2);
function flag(name) {
  const at = args.indexOf('--' + name);
  if (at === -1) { return null; }
  const v = args[at + 1];
  args.splice(at, v && !/^--/.test(v) ? 2 : 1);
  return v && !/^--/.test(v) ? v : true;
}
const worldArg = flag('world');
const seedArg = flag('seed');
const places = [];
for (let p = flag('place'); p; p = flag('place')) { places.push(p); }
const force = flag('force');
const neutral = flag('neutral');
const gamesArg = flag('games');
const throughArg = flag('through');
const seasonArg = flag('season');
const ovrArg = flag('ovr');
const apyArg = flag('apy');
const potArg = flag('pot');
const refreshArg = flag('refresh');
function bool(name) {
  const at = args.indexOf('--' + name);
  if (at !== -1) { args.splice(at, 1); }
  return at !== -1;
}
const checkOnly = bool('check');
const removeArg = bool('remove');
const [command, ...rest] = args;

const out = [];
function say(line) { out.push(line === undefined ? '' : line); }
function done() { process.stdout.write(out.join('\n') + '\n'); }

function nick(key) { return TEAMS[key] ? TEAMS[key].name.split(' ').slice(-1)[0] : key; }

function scoreLine(g) {
  return nick(g.away) + ' ' + g.score[1] + (g.neutral ? ' vs. ' : ' at ') + nick(g.home) + ' ' + g.score[0] + (g.ot ? ' (OT)' : '');
}

/* The six, as they stand. */
function sixLines(league) {
  return run.sixNow(league).map((s) => {
    const line = run.sixLine(s);
    return s.name + ' (' + s.pos + ', ' + (s.retired ? 'retired' : s.team) + ', ' + s.ovr + ')' + (s.out ? ' [out: ' + s.out.what + ']' : '') +
      (line ? ': ' + line : '');
  });
}

function weekReport(league, r) {
  say((r.round ? r.round : 'Week ' + r.week) + ' of ' + league.season + ':');
  r.games.forEach((g) => say('  ' + scoreLine(g)));
  const notable = r.injuries.filter((i) => i.games >= 3 || i.ege);
  if (notable.length) {
    say('Injuries:');
    notable.forEach((i) => say('  ' + i.name + ' (' + i.team + ', ' + i.pos + '): ' + i.what + ', ' + (i.season ? 'out for the season' : i.games + ' weeks')));
  }
  (r.boosted || []).forEach((b) => say('Booster: ' + b.name + ' ' + b.multiplier.toFixed(1) + 'x, ' + b.points + ' fantasy points'));
  if (r.deadline) { say(''); say('Trade deadline: ' + r.deadline + ' proposals are waiting (node nfl-sim/sim.js trades). Play resumes with the next week, and anything not approved by then expires.'); }
}

function undoneLines(u) {
  if (u.later.length) { say('Undone too: ' + u.later.join(', ') + '.'); }
  if (u.changes) { say('Undone: ' + u.changes + (u.changes === 1 ? ' change' : ' changes') + ' made since (edits, signings, trades).'); }
}

function showStandings(league) {
  const t = standings(league.schedule, league.season);
  Object.keys(t.divisions).forEach((d) => say(d.padEnd(10) + t.divisions[d].map((r) => r.key + ' ' + recordText(r)).join('  ')));
  say('Seeds: AFC ' + t.seeds.AFC.join(' ') + ' | NFC ' + t.seeds.NFC.join(' '));
}

function showTrade(t) {
  say(t.id + ' [' + t.status + (t.kind === 'move' ? ', free agency' : '') + (t.ege ? ', moves one of the six' : '') +
    (t.proposedBy === 'Sam' ? ', yours' : '') + ']');
  say('  ' + t.summary);
  t.reasons.forEach((r) => say('  - ' + r));
}

function findPlayer(league, name) {
  const n = name.toLowerCase();
  return league.players.find((p) => p.name.toLowerCase() === n && p.status !== 'retired') ||
    league.players.find((p) => p.name.toLowerCase() === n) ||
    league.players.find((p) => p.name.toLowerCase().indexOf(n) !== -1 && p.status === 'active');
}

function main() {
  if (command === 'reset') { reset(worldDir(worldArg)); done(); return; }
  const league = run.open(worldDir(worldArg), seedArg);

  switch (command) {
    case undefined:
    case 'status': {
      say('World: ' + league.world);
      say('Season ' + league.season + ', ' + league.phase + (league.phase === 'regular' ? ', next up Week ' + league.week : ''));
      const last = (league.history || []).slice(-1)[0];
      if (last) { say('Last champion: ' + (last.champion ? TEAMS[last.champion].name : 'none') + ' (' + last.season + ')'); }
      const pending = trades.loadQueue(league).filter((t) => t.status === 'pending');
      say('Trades waiting for you: ' + pending.length);
      const free = run.offers(league).filter((w) => w.asking);
      if (free.length) { say('In free agency, waiting on you: ' + free.map((w) => w.name).join(', ') + ' ("offers")'); }
      say('');
      sixLines(league).forEach((l) => say(l));
      break;
    }
    case 'week': {
      if (league.phase === 'offseason' || league.phase === 'draft') { say('The season is over: run offseason, then draft.'); break; }
      weekReport(league, run.playNext(league));
      break;
    }
    case 'season': {
      run.playOn(league).forEach((r) => {
        say('Week ' + r.week + ': ' + r.games.map(scoreLine).join(', '));
        if (r.deadline) { say(''); say('Stopped at the trade deadline: ' + r.deadline + ' proposals are waiting. Look at them with "trades", then run "season" again (anything not approved expires).'); }
      });
      if (league.phase === 'playoffs') { say(''); showStandings(league); }
      break;
    }
    case 'playoffs': {
      if (league.phase !== 'playoffs') { say('The playoffs are not on (phase: ' + league.phase + ').'); break; }
      const r = run.playPlayoffs(league);
      r.rounds.forEach((round) => { weekReport(league, round); say(''); });
      say('Champion: ' + TEAMS[r.champion].name);
      break;
    }
    case 'resim': {
      const r = run.resim(league, Number(rest[0]));
      say(r.undone.label + ' again.');
      undoneLines(r.undone);
      weekReport(league, r.played);
      break;
    }
    case 'undo': {
      if (!rest[0]) {
        const points = run.savePoints(league);
        say(points.length ? 'Can be undone: ' + points.map((p) => p.label + ' (' + p.week + ')').join(', ') + '.' : 'Nothing to undo.');
        break;
      }
      const u = run.undo(league, Number(rest[0]));
      say('Back to before ' + u.label + ' of ' + league.season + '.');
      undoneLines(u);
      break;
    }
    case 'import-site': {
      const through = Number(throughArg);
      if (!through) { say('Usage: import-site --through WEEK'); break; }
      const r = run.importSite(league, through);
      say('Took Weeks ' + r.from + '-' + r.through + ' of ' + league.season + ' from the website: ' + r.games + ' games.');
      if (r.deadline) { say('Trade deadline: ' + r.deadline + ' proposals are waiting (node nfl-sim/sim.js trades).'); }
      say('');
      showStandings(league);
      break;
    }
    case 'site': {
      const year = Number(seasonArg) || league.season;
      const root = path.join(__dirname, '..');
      sixTrades.layOver(io.site(), league);
      site.siteFiles(league, year).then((files) => {
        if (!files) { say('The sim has not played any of ' + year + ', so there is nothing to write.'); done(); return; }
        fs.writeFileSync(path.join(root, 'stats', year + '.js'), files.stats);
        fs.writeFileSync(path.join(root, 'data', 'nfl-results.js'), files.results);
        say('Wrote stats/' + year + '.js (the six\'s games from Week ' + files.from + ') and data/nfl-results.js (' +
          files.games + ' games).');
        done();
      }).catch((err) => { process.stderr.write(err.message + '\n'); process.exit(1); });
      return;
    }
    case 'export': {
      const file = path.join(__dirname, '..', 'data', 'nfl-rosters.json');
      const data = site.publicRosters(league);
      fs.writeFileSync(file, JSON.stringify(data) + '\n');
      say('Wrote data/nfl-rosters.json: ' + Object.keys(data.teams).reduce((n, k) => n + data.teams[k].length, 0) + ' players.');
      break;
    }
    case 'standings': showStandings(league); break;
    case 'rankings': {
      const r = rateTeams(league, { rounds: Number(gamesArg) || 4, seed: 'rankings:' + league.season + ':' + league.week });
      season.writeWorld(league, 'ratings-' + league.season + (league.phase === 'regular' ? '-week' + league.week : '-' + league.phase) + '.json', r);
      say('Team ratings (private: never on the site). Overall, points a game against an average team, then units.');
      say('');
      Object.keys(r).sort((a, b) => r[b].margin - r[a].margin).forEach((k, i) => {
        const v = r[k];
        const t = teamOf(league, k);
        t.rating = v.overall;
        say(String(i + 1).padStart(2) + '. ' + k.padEnd(4) + String(v.overall).padStart(3) + '  ' + ((v.margin >= 0 ? '+' : '') + v.margin.toFixed(1)).padStart(6) +
          '  pass ' + v.units.passOffense + ' run ' + v.units.runOffense + ' prot ' + v.units.protection +
          ' | cover ' + v.units.passDefense + ' rush ' + v.units.passRush + ' run D ' + v.units.runDefense +
          '  ' + OFFENSE[t.offense].name + ' / ' + DEFENSE[t.defense].name + ' (' + (t.mode || 'compete') + ')');
      });
      break;
    }
    case 'team': {
      const key = (rest[0] || '').toUpperCase();
      const t = teamOf(league, key);
      if (!t) { say('No team ' + rest[0] + '.'); break; }
      say(TEAMS[key].name + ': ' + OFFENSE[t.offense].name + ' offense, ' + DEFENSE[t.defense].name + ' defense, ' + (t.mode || 'compete') +
        (t.rating ? ', rated ' + t.rating : '') + '. Payroll $' + payroll(league, key).toFixed(1) + 'M of $' + capFor(league.season) + 'M.');
      const d = depthChart(t, league.byTeam.get(key).concat([]));
      Object.keys(d).forEach((pos) => {
        if (!d[pos].length) { return; }
        say(pos.padEnd(5) + d[pos].map((p) => p.name + ' ' + p.ovr + (p.pot > p.ovr ? '/' + p.pot : '') + ' (' + p.age + ', fit ' +
          (fitOf(p, schemeFor(t, pos)) >= 0 ? '+' : '') + fitOf(p, schemeFor(t, pos)).toFixed(1) + ')').join(', '));
      });
      const hurt = league.byTeam.get(key).filter((p) => p.injury);
      if (hurt.length) { say('Out: ' + hurt.map((p) => p.name + ' (' + p.injury.what + ', ' + (p.injury.games >= 20 ? 'season' : p.injury.games + ' wk') + ')').join(', ')); }
      break;
    }
    case 'player': {
      const p = findPlayer(league, rest.join(' '));
      if (!p) { say('No player ' + rest.join(' ') + '.'); break; }
      const drafted = p.draft && p.draft.year ? 'Drafted ' + p.draft.year + ' round ' + p.draft.round + ', pick ' + p.draft.pick + '.' : 'Undrafted.';
      if (p.status === 'retired') {
        say(p.name + ': ' + p.pos + ', retired ' + (p.retiredWeek ? 'before Week ' + p.retiredWeek + ' of ' + p.retired :
          'after the ' + (p.retired - 1) + ' season') + (p.retiredSet ? '' : ' at ' + (p.age - 1)) + ', last rated ' + p.ovr + '. ' + drafted);
        break;
      }
      say(p.name + ': ' + p.pos + ', ' + (p.status === 'fa' ? 'free agent' : p.team) + ', age ' + p.age + ', overall ' + p.ovr +
        (p.pot > p.ovr ? ', potential ' + p.pot : '') + (p.archetype ? ', ' + p.archetype : ''));
      say('Skills: ' + Object.keys(p.skills || {}).map((k) => k + ' ' + p.skills[k]).join(', '));
      say('Durability ' + p.durability + ', longevity ' + p.longevity + '. ' +
        (p.contract && p.status === 'active' ? 'Contract $' + p.contract.apy + 'M a year through ' + p.contract.through + '. ' : '') + drafted);
      if (p.injury) { say('Out: ' + p.injury.what + ', ' + (p.injury.games >= 20 ? 'for the season' : p.injury.games + ' more weeks')); }
      const t = p.team && teamOf(league, p.team);
      if (t) {
        say('Fit: ' + Object.keys(p.pos && ['QB', 'RB', 'WR', 'TE', 'OT', 'IOL'].indexOf(p.pos) !== -1 ? OFFENSE : DEFENSE)
          .map((k) => {
            const scheme = (['QB', 'RB', 'WR', 'TE', 'OT', 'IOL'].indexOf(p.pos) !== -1 ? OFFENSE : DEFENSE)[k];
            return scheme.name + ' ' + (fitOf(p, scheme) >= 0 ? '+' : '') + fitOf(p, scheme).toFixed(1);
          }).join(', '));
      }
      const s = (league.stats || {})[p.id];
      if (s) { say('This season: ' + Object.keys(s).filter((k) => typeof s[k] === 'number').map((k) => k + ' ' + s[k]).join(', ')); }
      break;
    }
    case 'matchup': {
      const away = (rest[0] || '').toUpperCase();
      const home = (rest[1] || '').toUpperCase();
      if (!TEAMS[away] || !TEAMS[home]) { say('Usage: matchup AWAY HOME'); break; }
      say(describe(assess(league, home, away, { neutral: !!neutral, games: Number(gamesArg) || 1000 })));
      break;
    }
    case 'tendencies': {
      const key = (rest[0] || '').toUpperCase();
      if (!teamOf(league, key)) { say('No team ' + rest[0] + '.'); break; }
      const t = tendencies.forTeam(league, key);
      const pct = (k) => {
        const c = t.calls[k];
        return k + ' ' + (k === 'box' ? c.value.toFixed(2) : Math.round(c.value * 100) + '%') + ' (' + c.rank + ')';
      };
      say(TEAMS[key].name + ': ' + t.offense + ' offense, ' + t.defense + ' defense' + (t.qb ? ', ' + t.qb + ' at quarterback' : '') +
        '. Ranks among the 32 in brackets, most first.');
      say('Calls:    ' + ['pass', 'screen', 'short', 'mid', 'deep', 'playAction', 'outside', 'qbRun'].map(pct).join(', '));
      say('Targets:  ' + ['WR', 'TE', 'RB'].map(pct).join(', '));
      say('Defense:  ' + ['man', 'twoHigh', 'blitz', 'box'].map(pct).join(', '));
      say('A game, expected (' + tendencies.ROUNDS + ' games against every team) and this season:');
      [['Carries', t.carries], ['Targets', t.targets]].forEach(([label, rows]) => {
        say('  ' + label + ': ' + rows.map((r) => r.name + ' ' + r.expected.toFixed(1) + ' / ' +
          (r.games ? r.perGame.toFixed(1) + ' (' + r.total + ' in ' + r.games + ')' : '-')).join(', '));
      });
      break;
    }
    case 'games': {
      const all = weeks.played(league).filter((w) => !seasonArg || w.season === Number(seasonArg));
      const at = rest[0] ? all.filter((w) => w.week === Number(rest[0]))[0] : all[0];
      if (!at) { say('The sim has not played ' + (rest[0] ? 'Week ' + rest[0] : 'a week') + (seasonArg ? ' of ' + seasonArg : '') + '.'); break; }
      const w = weeks.week(league, at.season, at.week);
      say(w.label + ' of ' + w.season + ':');
      w.six.forEach((x) => say('  ' + x.name + ' (' + x.team + ') ' + x.result + (x.home ? ' vs ' : ' at ') + x.opponent + ': ' +
        (x.out ? 'out (' + x.out + ')' : (x.text || 'no touches') + (x.points === null ? '' : ', ' + x.points + ' FPTS')) +
        (x.booster ? ', ' + x.booster.toFixed(1) + 'x' : '') + (x.hurt ? ', hurt: ' + x.hurt.what + ' (' + x.hurt.games + ' wk)' : '')));
      say('');
      w.games.forEach((g) => {
        say(scoreLine(g) + '. Passing ' + g.passing.join(', ') + '; rushing ' + g.rushing.join(', ') + '; receiving ' + g.receiving.join(', '));
        if (g.injuries.length) { say('  Hurt: ' + g.injuries.join('; ')); }
      });
      break;
    }
    case 'offseason': {
      const r = run.offseason(league);
      say('Into the ' + r.season + ' offseason. ' + (r.champion ? TEAMS[r.champion].name + ' won the Super Bowl.' : ''));
      if (r.the99s.length) { say('99s: ' + r.the99s.join('; ')); }
      say('');
      say('Biggest changes with age:');
      r.bigChanges.forEach((c) => say('  ' + c.name + ' (' + c.pos + ', ' + c.age + '): ' + c.before + ' to ' + c.after + (c.note ? ' (' + c.note + ')' : '')));
      if (r.retired.length) { say('Retired: ' + r.retired.join(', ')); }
      if (r.capCasualties.length) { say('Cap casualties: ' + r.capCasualties.join(', ')); }
      if (r.leftInFreeAgency.length) { say('Hit free agency: ' + r.leftInFreeAgency.join(', ')); }
      if (r.signings.length) { say('Signed: ' + r.signings.join('; ')); }
      if (r.schemes.length) { say(''); say('Coaches and schemes:'); r.schemes.forEach((n) => say('  ' + n)); }
      say('');
      if (r.sixOffers.length) {
        r.sixOffers.forEach((f) => say(f.name + ' is a free agent with ' + f.offers + (f.offers === 1 ? ' offer' : ' offers') + '.'));
        say('Look at them with "offers" and take one with "accept SLUG TEAM" before the draft.');
        say('');
      }
      if (r.moves.length) {
        say(r.moves.length + ' big free-agent moves are waiting (each player stays put unless you approve):');
        r.moves.forEach(showTrade);
        say('');
      }
      say(r.trades.length + ' pre-draft trade proposals are waiting:');
      r.trades.forEach(showTrade);
      say('');
      say('Approve or reject them, then run "draft" (anything not approved expires).');
      break;
    }
    case 'draft': {
      const place = {};
      places.forEach((p) => { const [slug, where] = String(p).split('='); place[slug] = where; });
      const r = run.draft(league, place);
      say(r.season + ' draft' + (r.expired ? ' (' + r.expired + ' trade proposals expired)' : '') + ':');
      for (let round = 1; round <= 7; round += 1) {
        const picks = r.draft.filter((d) => d.round === round && !d.undrafted);
        if (!picks.length) { continue; }
        say('Round ' + round + ' (' + picks.length + ' picks, ' + r.kept[round] + ' on a 53):');
        picks.forEach((d) => say('  ' + d.n + '. ' + d.team + ': ' + d.name + ' (' + d.pos + ', ' + d.ovr + '/' + d.pot + ')' + (d.ege ? '  <- one of the six' : '')));
      }
      if (r.written) { say('  (picks 1-' + r.written + ' as uploaded)'); }
      r.draft.filter((d) => d.undrafted).forEach((d) => say('  ' + d.name + ' (one of the six) was not drafted' +
        (d.team !== 'FA' ? ': ' + TEAMS[d.team].name + ' had no pick where you placed him, so he signs with them as an undrafted rookie.' : ' and is a free agent.')));
      say('');
      say('Rosters are at 53 and the ' + league.season + ' schedule is set.');
      break;
    }
    case 'draft-order': {
      const year = Number(rest[0]) || draftPlan.draftYear(league);
      const slots = draftPlan.slotsFor(league, year);
      if (!slots) { say('The ' + year + ' order is set when the offseason runs.'); break; }
      say(year + ' draft order' + (draftPlan.officialRounds(year) ? ' (set by hand, data/draft-orders.json)' : '') + ':');
      for (let round = 1; round <= 7; round += 1) {
        say('  Round ' + round + ': ' + slots.filter((x) => x.round === round)
          .map((x) => x.n + ' ' + x.owner + (x.from !== x.owner ? ' (' + x.from + ')' : '')).join(', '));
      }
      break;
    }
    case 'upload-draft': {
      const year = draftPlan.draftYear(league);
      if (removeArg) { draftPlan.remove(league, year); say('Removed the uploaded ' + year + ' draft.'); break; }
      if (!rest[0]) {
        const kept = draftPlan.saved(league);
        say(kept ? 'Uploaded for ' + year + ': rounds 1-' + kept.rounds + ', ' + kept.picks.length + ' picks.' :
          'Nothing uploaded for ' + year + '. Usage: upload-draft FILE [--check]');
        break;
      }
      const c = draftPlan.check(league, fs.readFileSync(rest[0], 'utf8'));
      if (c.errors.length) {
        say(c.errors.length + (c.errors.length === 1 ? ' problem' : ' problems') + ' in ' + rest[0] + ':');
        c.errors.forEach((e) => say('  ' + e));
        done();
        process.exitCode = 1;
        return;
      }
      c.picks.forEach((x) => say(String(x.n).padStart(3) + '. ' + x.team.padEnd(4) + (x.from !== x.team ? '(' + x.from + ') ' : '') +
        x.name + ', ' + x.pos + (x.college ? ', ' + x.college : '') + (x.ege ? '  <- one of the six' : '')));
      if (checkOnly) { say(''); say('Checked: rounds 1-' + c.rounds + ' read cleanly. Run it again without --check to keep it.'); done(); return; }
      draftPlan.save(league, c);
      say('');
      say('Kept for the ' + year + ' draft: rounds 1-' + c.rounds + ' go as written, and the sim drafts the rest.');
      break;
    }
    case 'trades': {
      const all = rest[0] === 'all';
      const q = trades.loadQueue(league).filter((t) => all || t.status === 'pending');
      if (!q.length) { say(all ? 'No trades yet.' : 'Nothing waiting.'); }
      q.forEach((t) => { showTrade(t); say(''); });
      break;
    }
    case 'approve': {
      const notes = trades.approve(league, rest[0]);
      say('Approved ' + rest[0] + '.');
      notes.forEach((n) => say(n));
      break;
    }
    case 'reject': trades.reject(league, rest[0]); say('Rejected ' + rest[0] + '.'); break;
    case 'offers': {
      const free = run.offers(league);
      if (!free.length) { say('None of the six is a free agent.'); break; }
      free.forEach((w) => {
        say(w.name + ' (' + w.pos + ', ' + w.ovr + ', age ' + w.age + (w.retired ? ', retired' : '') + (w.from ? ', last with ' + w.from : '') + '), worth $' + w.ask + 'M a year:');
        w.offers.forEach((o) => {
          const role = o.role.starts ? 'starts' + (o.role.over ? ' over ' + o.role.over.name + ' (' + o.role.over.ovr + ')' : '') :
            'behind ' + o.role.behind.name + ' (' + o.role.behind.ovr + ')';
          say('  ' + o.team.padEnd(4) + String(o.years).padStart(2) + ' yrs  $' + String(o.apy).padStart(5) + 'M a year  $' +
            String(o.total).padStart(6) + 'M through ' + o.through + '  ' + role + (o.fit ? '; ' + o.fit.scheme + ' ' + o.fit.stars + ' stars' : '') +
            '; ' + o.mode + (o.record ? ', ' + o.record : '') + (o.own ? '  <- his team' : ''));
        });
        say('');
      });
      say('Take one with "accept SLUG TEAM", e.g. accept ' + free[0].slug + ' ' + free[0].offers[0].team + '.');
      free.filter((w) => w.retired && w.asking).forEach((w) => say('Or leave him retired with "stay ' + w.slug + '".'));
      break;
    }
    case 'retire': {
      const p = findPlayer(league, rest.join(' '));
      if (!p) { say('No player ' + rest.join(' ') + '.'); break; }
      const r = run.retire(league, p.id);
      say(r.summary + (r.offers ? ' ' + r.offers + (r.offers === 1 ? ' team would' : ' teams would') + ' have him back ("offers").' : ''));
      break;
    }
    case 'stay': {
      const r = run.stayRetired(league, rest[0]);
      say(r.name + ' stays retired in ' + r.season + '.');
      break;
    }
    case 'unretire': {
      const name = rest.join(' ').toLowerCase();
      const p = league.players.find((x) => x.name.toLowerCase() === name && x.status === 'retired');
      if (!p) { say('Nobody retired is called ' + rest.join(' ') + '.'); break; }
      const r = run.comeBack(league, p.id);
      say(r.summary + ' He is ' + r.age + ', rated ' + r.ovr + '.');
      break;
    }
    case 'accept': {
      const r = run.acceptOffer(league, rest[0], (rest[1] || '').toUpperCase());
      say(r.summary);
      if (r.moved) { say('On the website he is with the ' + TEAMS[r.team].name + ' from ' + r.moved.season + ' Week ' + r.moved.week + '.'); }
      break;
    }
    case 'trade': {
      const t = trades.proposeOwn(league, rest.join(' '));
      showTrade(t);
      say('');
      say('Queued: approve it with "approve ' + t.id + '".');
      break;
    }
    case 'edit': {
      const name = rest.join(' ').toLowerCase();
      const p = findPlayer(league, rest.join(' ')) || edits.draftClass(league).players.find((x) => x.name.toLowerCase() === name);
      if (!p || (ovrArg === null && potArg === null)) { say('Usage: edit "Player Name" --ovr 85 [--pot 95]'); break; }
      const r = edits.setRatings(league, p.id, { ovr: ovrArg, pot: potArg });
      say(r.name + ' (' + r.pos + (r.team ? ', ' + r.team : r.prospect ? ', ' + r.prospect + ' draft class' : '') + '): overall ' +
        r.before.ovr + ' to ' + r.after.ovr + ', ceiling ' + r.before.pot + ' to ' + r.after.pot + '.');
      break;
    }
    case 'contract': {
      const p = findPlayer(league, rest.join(' '));
      if (!p || (apyArg === null && throughArg === null)) { say('Usage: contract "Player Name" [--apy 12.5] [--through 2027]'); break; }
      const r = edits.setContract(league, p.id, { apy: apyArg, through: throughArg });
      say(r.name + ': $' + r.before.apy + 'M a year through ' + r.before.through + ' to $' + r.after.apy + 'M a year through ' +
        r.after.through + '.');
      break;
    }
    case 'release': {
      const p = findPlayer(league, rest.join(' '));
      if (!p) { say('No player ' + rest.join(' ') + '.'); break; }
      const r = edits.releasePlayer(league, p.id);
      say(r.name + ' is ' + (r.waived ? 'waived' : 'released') + ' by the ' + TEAMS[r.from].name + '.' +
        (r.ege ? ' ' + r.offers + (r.offers === 1 ? ' team has' : ' teams have') + ' made him an offer ("offers").' : ''));
      break;
    }
    case 'archetype': {
      const six = edits.sixArchetypes(league);
      const one = six.find((x) => x.slug === rest[0]);
      if (!one) {
        say('Usage: archetype SLUG ["Archetype"]');
        six.forEach((x) => say('  ' + x.slug.padEnd(16) + (x.archetype || '-') + (x.set ? ' (set by hand)' : '') + '; ' + x.archetypes.join(', ')));
        break;
      }
      const r = edits.setSixArchetype(league, one.slug, rest.slice(1).join(' '));
      say(r.name + ': ' + (r.before || 'no archetype') + ' to ' + r.after + '.');
      break;
    }
    case 'scheme': {
      const key = (rest[0] || '').toUpperCase();
      const side = rest[1] === 'offense' || rest[1] === 'defense' ? rest[1] : null;
      if (!TEAMS[key] || !side || rest.length < 3) {
        say('Usage: scheme TEAM offense|defense "Scheme". Offenses: ' + Object.keys(edits.SCHEMES.offense).map((k) => edits.SCHEMES.offense[k].name).join(', ') +
          '. Defenses: ' + Object.keys(edits.SCHEMES.defense).map((k) => edits.SCHEMES.defense[k].name).join(', ') + '.');
        break;
      }
      const r = edits.setScheme(league, key, side, rest.slice(2).join(' '));
      say(TEAMS[key].name + ' ' + side + ': ' + r.before + ' to ' + r.after + '.');
      break;
    }
    case 'direction': {
      const key = (rest[0] || '').toUpperCase();
      const want = { compete: 'compete', competing: 'compete', retool: 'retool', retooling: 'retool', rebuild: 'rebuild',
                     rebuilding: 'rebuild', auto: 'auto' }[(rest[1] || '').toLowerCase()];
      if (!TEAMS[key] || !want) {
        say('Usage: direction TEAM compete|retool|rebuild|auto');
        edits.teamDirections(league).forEach((d) => say('  ' + d.key.padEnd(4) + d.mode.padEnd(8) + (d.modeSet ? ' (yours; the sim: ' + d.auto + ')' : '') +
          '  ' + (d.record || d.lastRecord || '-') + ', core age ' + d.age));
        break;
      }
      const r = edits.setMode(league, key, want);
      say(TEAMS[key].name + ': ' + r.before + ' to ' + r.after + (r.auto ? ' (the sim\'s pick)' : '') + '.');
      break;
    }
    case 'find-trades': {
      if (/^\d{4}-R\d-[A-Z]{2,3}$/i.test(rest[0] || '')) {
        const r = findPickTrades(league, rest[0].toUpperCase(), { refresh: refreshArg ? Number(refreshArg) : 0 });
        say(TEAMS[r.team].name + ': ' + r.pick.label + '.');
        if (!r.results.length) { say('No team can make a deal for it.'); }
        r.results.forEach((t) => {
          say('');
          say(TEAMS[t.team].name + ' (' + t.mode + (t.record ? ', ' + t.record : '') + ').');
          say('  ' + t.summary);
          say('  The ' + TEAMS[r.team].name + ' ' + (t.room >= 0 ? '$' + t.room + 'M under the cap after.' : '$' + -t.room + 'M over the cap after.'));
        });
        break;
      }
      const p = findPlayer(league, rest.join(' '));
      if (!p) { say('No player ' + rest.join(' ') + '.'); break; }
      const r = findTrades(league, p.id, { refresh: refreshArg ? Number(refreshArg) : 0 });
      const stars = (f) => (f ? f.stars + ' stars in ' + f.scheme : 'no scheme fit');
      say(p.name + ' (' + p.pos + ', ' + p.ovr + ', ' + p.team + '): ' + stars(r.here) + (r.starts ? ', starting' : ', not starting') + '.');
      if (!r.results.length) { say('No team he would suit better can make a deal for him.'); }
      r.results.forEach((t) => {
        say('');
        say(TEAMS[t.team].name + ' (' + t.mode + (t.record ? ', ' + t.record : '') + '): ' + stars(t.fit) +
          (t.starts ? ', would start' + (t.over ? ' over ' + t.over.name + ' (' + t.over.ovr + ')' : '') : '') + '.');
        say('  ' + t.summary);
        t.incoming.filter((i) => i.fit).forEach((i) => say('  ' + i.text + ': ' + stars(i.fit) + ' with the ' + TEAMS[p.team].name + '.'));
        t.extras.filter((i) => i.fit).forEach((i) => say('  ' + i.text + ': ' + stars(i.fit) + ' with the ' + TEAMS[t.team].name + '.'));
        say('  ' + (t.room >= 0 ? '$' + t.room + 'M under the cap after.' : '$' + -t.room + 'M over the cap after.'));
      });
      break;
    }
    case 'rosters': {
      const key = (rest[0] || '').toUpperCase();
      const year = Number(rest[1]) || league.season;
      const shot = history.rostersIn(league, year);
      if (!TEAMS[key] || !shot) { say('Usage: rosters TEAM [YEAR]. Seasons kept: ' + history.seasons(league).join(', ') + '.'); break; }
      const team = shot.teams[key];
      say(TEAMS[key].name + ', ' + year + (team.record ? ' (' + team.record + ')' : '') + ': ' + team.players.length + ' players.');
      team.players.forEach((p) => say('  ' + p.pos.padEnd(5) + p.name + ' ' + p.ovr + ' (' + p.age + ')'));
      const c = history.changes(league, key, year);
      if (c) {
        say('Arrived: ' + (c.arrived.map((a) => a.player.name + (a.from ? ' from ' + a.from : a.how === 'draft' ? ' (draft)' : ' (signed)')).join(', ') || 'nobody'));
        say('Left: ' + (c.left.map((l) => l.player.name + (l.to ? ' to ' + l.to : ' (' + l.how + ')')).join(', ') || 'nobody'));
      }
      break;
    }
    case 'report': {
      const file = writeReport(league);
      say('Wrote ' + file);
      break;
    }
    default:
      say('Unknown command ' + command + '. Commands: status, week, season, playoffs, resim, undo, standings, rankings, team, player, matchup, tendencies, games, offseason, draft, draft-order, upload-draft, trades, approve, reject, trade, edit, contract, release, retire, stay, unretire, archetype, scheme, direction, find-trades, rosters, report, reset, import-site, site, export.');
      done();
      return;
  }
  run.save(league);
  done();
}

function reset(world) {
  if (!force) { say('This starts the world over from the 2023 kickoff. Run "reset --force" to do it.'); return; }
  const mine = /^(league|trades|games-\d+|stats-\d+|rosters-\d+|ratings-.+|rewind-\d+-\d+)\.json$/;
  if (fs.existsSync(world)) {
    fs.readdirSync(world).filter((f) => mine.test(f)).forEach((f) => fs.unlinkSync(path.join(world, f)));
    fs.rmSync(path.join(world, 'reports'), { recursive: true, force: true });
  }
  say('The world starts over from the 2023 kickoff.');
}

/* A written report into world/reports: standings, ratings, leaders, the
   six, injuries and trades. */
function writeReport(league) {
  const lines = [];
  const w = (l) => lines.push(l === undefined ? '' : l);
  w('# NFL sim: ' + league.season + ', ' + league.phase + (league.phase === 'regular' ? ' (through Week ' + (league.week - 1) + ')' : ''));
  w();
  w('Private: team ratings are in here. Not for the site.');
  w();
  w('## The six');
  sixLines(league).forEach((l) => w('- ' + l));
  w();
  if (league.schedule && league.schedule.some((g) => g.score)) {
    w('## Standings');
    const t = standings(league.schedule, league.season);
    Object.keys(t.divisions).forEach((d) => w('- **' + d + '**: ' + t.divisions[d].map((r) => r.key + ' ' + recordText(r)).join(', ')));
    w();
  }
  const r = rateTeams(league, { rounds: 3, seed: 'report:' + league.season + ':' + league.week });
  w('## Team ratings');
  w();
  w('| # | Team | Overall | Pts/game vs avg | Pass O | Run O | Coverage | Pass rush | Run D | Schemes | Mode |');
  w('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  Object.keys(r).sort((a, b) => r[b].margin - r[a].margin).forEach((k, i) => {
    const v = r[k];
    const t = teamOf(league, k);
    w('| ' + (i + 1) + ' | ' + TEAMS[k].name + ' | ' + v.overall + ' | ' + (v.margin >= 0 ? '+' : '') + v.margin.toFixed(1) + ' | ' + v.units.passOffense + ' | ' +
      v.units.runOffense + ' | ' + v.units.passDefense + ' | ' + v.units.passRush + ' | ' + v.units.runDefense + ' | ' +
      OFFENSE[t.offense].name + ' / ' + DEFENSE[t.defense].name + ' | ' + (t.mode || 'compete') + ' |');
  });
  w();
  const stats = Object.keys(league.stats || {}).map((id) => Object.assign({ id }, league.stats[id]));
  if (stats.length) {
    w('## Leaders');
    [['passYds', 'Passing yards'], ['passTd', 'Passing TDs'], ['rushYds', 'Rushing yards'], ['recYds', 'Receiving yards'],
      ['rec', 'Receptions'], ['sacks', 'Sacks'], ['ints', 'Interceptions']].forEach(([k, label]) => {
      w('- **' + label + '**: ' + stats.filter((s) => s[k]).sort((a, b) => b[k] - a[k]).slice(0, 5).map((s) => s.name + ' (' + s.team + ') ' + s[k]).join(', '));
    });
    w();
  }
  const hurt = league.players.filter((p) => p.injury && p.status === 'active' && p.ovr >= 80);
  if (hurt.length) {
    w('## Notable injuries');
    hurt.forEach((p) => w('- ' + p.name + ' (' + p.team + ', ' + p.pos + ', ' + p.ovr + '): ' + p.injury.what + ', ' + (p.injury.games >= 20 ? 'season' : p.injury.games + ' weeks')));
    w();
  }
  const q = trades.loadQueue(league).filter((t) => t.season === league.season);
  if (q.length) {
    w('## Trades this season');
    q.forEach((t) => { w('- **' + t.id + '** (' + t.status + '): ' + t.summary); t.reasons.forEach((x) => w('  - ' + x)); });
    w();
  }
  const dir = path.join(league.world, 'reports');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, league.season + '-' + league.phase + (league.phase === 'regular' ? '-week' + league.week : '') + '.md');
  fs.writeFileSync(file, lines.join('\n') + '\n');
  return file;
}

try {
  main();
} catch (err) {
  process.stderr.write(err.message + '\n');
  process.exit(1);
}
