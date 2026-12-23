/* ==========================================================================
   EGE Football NFL sim — the six, traded
   One of the six can be traded like anybody else, in season too (Sam,
   2026-10-23). The games he has played stay on his page as the team he
   played them for; from the week he moves, his season file's games are
   his new team's.

   Every move is kept in the league as it is made (league.egeTrades), so a
   week undone takes one back with everything else done since. The admin
   page stores them for the site (sim_trades, js/stored-weeks.js), each
   with the new team's games from that week to the end of the regular
   season, written the way a season file writes a game: the date, and the
   kickoff on the team's own clock, from the real schedule (data/
   schedules.json, nflverse's Eastern times); a season with no real one
   gets the Sundays and no kickoffs.

   One can be waived in season too (Sam, 2026-11-12): a move to nobody
   (`to` null), so from that week his schedule is empty, and it stays empty
   for as long as he goes unsigned. The team that signs him is a move of
   its own from the week it does, and comes from nobody.

   Retiring (Sam, 2026-12-23, lib/retire.js) is a move to nobody too, marked
   `retired`, and stands every season until he signs again.
   ========================================================================== */

'use strict';

const io = require('./io');
const { TEAMS } = require('./teams');
const { scheduleFor } = require('./schedule');
const { lastPlaces } = require('./season');

const DAY = 24 * 60 * 60 * 1000;

/* The season and week he first plays for the new team: the week the
   league plays next in the regular season, or the next season's first
   when the move is made between seasons. Before the draft the league is
   already in the season to come (offseason.js moves it on), so that one's
   Week 1. */
function startOf(league) {
  if (league.phase === 'regular' || league.phase === 'deadline') { return { season: league.season, week: league.week }; }
  if (league.phase === 'preseason' || league.phase === 'draft') { return { season: league.season, week: 1 }; }
  return { season: league.season + 1, week: 1 };
}

function byWhen(a, b) { return a.season - b.season || a.week - b.week; }

/* His moves before `at` (a season and week), oldest first. */
function movesBefore(league, slug, at) {
  return (league.egeTrades || []).filter((t) => t.slug === slug &&
    (t.season < at.season || (t.season === at.season && t.week < at.week))).sort(byWhen);
}

/* One of the six has gone from `from` to `to` (sim keys; `to` null for a
   waiver, or with `retired` for a retirement). Two moves before he plays a
   game are one, and one that sends him back where he was is none. After a
   waiver he comes from nobody, whatever team let him go; one who signs
   before he has missed a game is `signed`, so the site has him signing
   rather than traded. */
function record(league, p, from, to, retired) {
  if (!p || !p.ege) { return null; }
  to = to || null;
  retired = Boolean(retired) && !to;
  const at = startOf(league);
  const list = league.egeTrades = league.egeTrades || [];
  const before = movesBefore(league, p.ege, at).pop();
  if (before && before.to === null) { from = null; }
  const wasRetired = Boolean(before && before.retired);
  const same = list.filter((t) => t.slug === p.ege && t.season === at.season && t.week === at.week)[0];
  if (same) {
    if (same.to === null && to) { same.signed = true; }
    if (!to) { delete same.signed; }
    same.to = to;
    if (retired) { same.retired = true; } else { delete same.retired; }
    if (same.from === to && retired === wasRetired) { list.splice(list.indexOf(same), 1); }
    return same;
  }
  if ((from || null) === to && retired === wasRetired) { return null; }
  const move = { slug: p.ege, season: at.season, week: at.week, from: from || null, to };
  if (retired) { move.retired = true; }
  list.push(move);
  return move;
}

/* Whether the last move he made was a waiver, so he is on nobody's
   schedule until he signs. */
function waivedNow(league, slug) {
  const last = (league.egeTrades || []).filter((t) => t.slug === slug).sort(byWhen).pop();
  return Boolean(last) && last.to === null;
}

/* --------------------------------------------------- the games he plays -- */

/* Sunday of Week 1: the Sunday after Labor Day. */
function firstSunday(season) {
  const sept = new Date(Date.UTC(season, 8, 1));
  const labor = 1 + (8 - sept.getUTCDay()) % 7;
  return Date.UTC(season, 8, labor + 6);
}

function sundayOf(season, week) {
  return new Date(firstSunday(season) + (week - 1) * 7 * DAY).toISOString().slice(0, 10);
}

/* The parts of a moment on a zone's clock. */
function partsIn(ms, zone) {
  const parts = {};
  new Intl.DateTimeFormat('en-US', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: 'numeric', minute: '2-digit', hour12: true
  }).formatToParts(new Date(ms)).forEach((part) => { parts[part.type] = part.value; });
  return parts;
}

function wallMs(parts) {
  const hour = Number(parts.hour) % 12 + (String(parts.dayPeriod).toLowerCase() === 'pm' ? 12 : 0);
  return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), hour, Number(parts.minute));
}

/* An Eastern date and time ('2025-11-09', '13:00') as the date and kickoff
   the team's own clock reads: { date: '2025-11-09', kickoff: '12:00pm' }. */
function localKickoff(date, time, zone) {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let at = wall;
  for (let i = 0; i < 2; i += 1) { at = wall - (wallMs(partsIn(at, 'America/New_York')) - at); }
  const here = partsIn(at, zone || 'America/New_York');
  return {
    date: here.year + '-' + here.month + '-' + here.day,
    kickoff: Number(here.hour) + ':' + here.minute + String(here.dayPeriod || '').toLowerCase()
  };
}

function zoneOf(key) {
  let site = null;
  try { site = io.site(); } catch (err) { site = null; }
  const team = site && site.teams ? site.teams[TEAMS[key].site] : null;
  return (team && team.zone) || 'America/New_York';
}

/* The regular season `season` is played to: the league's own schedule
   while it is that season's, the games it played once it has moved past
   it, and the one it will make from last season's places before it starts.
   A season gone by is never made again from the places the league has now
   (Sam, 2026-11-23): those are a later season's, so it came out a different
   schedule, and every trade row synced after the rollover gave his old
   season the wrong opponents. */
function scheduleOf(league, season) {
  /* Before the draft the schedule kept is last season's. */
  if (league.season === season && league.schedule && league.phase !== 'draft') { return league.schedule; }
  if (season < league.season) {
    const name = 'games-' + season + '.json';
    const log = league.world && io.has(league.world, name) ? io.read(league.world, name) : [];
    const played = log.filter((g) => g.season === season && !g.playoff && g.home && g.away);
    if (played.length) {
      return played.map((g) => ({ week: g.week, home: g.home, away: g.away, neutral: g.neutral || undefined }));
    }
    const before = (league.history || []).filter((h) => h.season === season - 1)[0];
    const places = {};
    if (before && before.divisions) {
      Object.keys(before.divisions).forEach((d) => before.divisions[d].forEach((k, i) => { places[k] = i + 1; }));
    }
    return scheduleFor(season, places);
  }
  return scheduleFor(season, lastPlaces(league));
}

/* `key`'s regular season from `week` on, as season file rows: each game,
   and the bye if it is still to come. */
function rowsFor(league, season, key, week) {
  const schedule = scheduleOf(league, season);
  const real = {};
  (io.data('schedules.json')[season] || []).forEach((g) => { real[g.week + '|' + g.home + '|' + g.away] = g; });
  const zone = zoneOf(key);
  const last = schedule.reduce((n, g) => Math.max(n, g.week), 0);
  const rows = [];
  for (let w = week; w <= last; w += 1) {
    const g = schedule.filter((x) => x.week === w && (x.home === key || x.away === key))[0];
    if (!g) {
      rows.push({ week: w, date: sundayOf(season, w), kickoff: null, opponent: null, home: false, conference: false, bye: true,
                  result: null, booster: null, stats: null });
      continue;
    }
    const opp = g.home === key ? g.away : g.home;
    const dated = real[g.week + '|' + g.home + '|' + g.away];
    const when = dated && dated.date && dated.time ? localKickoff(dated.date, dated.time, zone) : { date: sundayOf(season, w), kickoff: null };
    const row = { week: w, date: when.date, kickoff: when.kickoff, opponent: TEAMS[opp].name, home: g.home === key && !g.neutral,
                  conference: false };
    if (TEAMS[opp].conf === TEAMS[key].conf && TEAMS[opp].div === TEAMS[key].div) { row.division = true; }
    if (g.neutral) { row.neutral = true; }
    rows.push(Object.assign(row, { result: null, booster: null, stats: null }));
  }
  return rows;
}

/* Every move of the six the league has made, as the site stores it:
   { season, week, slug, from, to, retired, games }, the teams by their
   keys on the site and `games` the new team's rows from that week on. A
   waiver goes to nobody with no games, as does retiring (`retired`), and a
   signing comes from nobody. */
function siteTrades(league) {
  return (league.egeTrades || []).map((t) => ({
    season: t.season, week: t.week, slug: t.slug,
    from: t.from && TEAMS[t.from] && !t.signed ? TEAMS[t.from].site : null,
    to: t.to ? TEAMS[t.to].site : null,
    retired: Boolean(t.retired),
    games: t.to ? rowsFor(league, t.season, t.to, t.week) : []
  }));
}

/* The six's whole regular season in `season` as its file's rows, for a
   season the sim has moved on to before the file has their games (Sam,
   2026-10-30): each on the team he is with, and a free agent on the one he
   left until he signs, since signing anywhere else is a move from Week 1
   like any other. One still waived has none until he signs, and nor has
   one who has retired. */
function seasonGames(league, season) {
  const out = {};
  league.players.filter((p) => p.ege && (p.status === 'active' || p.status === 'fa')).forEach((p) => {
    if (p.status === 'fa' && waivedNow(league, p.ege)) { return; }
    const offers = (league.egeOffers || {})[p.ege];
    const key = p.status === 'fa' ? (offers && offers.from) || p.lastTeam : p.team;
    if (key && TEAMS[key]) { out[p.ege] = rowsFor(league, season, key, 1); }
  });
  return out;
}

/* On the command line, where there is no Supabase to lay them over the
   season files from: each trade the files do not have yet put into the
   site's copy of them (as js/stored-weeks.js does on the page), so the
   files written from it have the new team's games. */
function layOver(site, league) {
  siteTrades(league).forEach((t) => {
    const forSeason = site.stats && site.stats[t.season];
    if (!forSeason) { return; }
    const trades = forSeason.trades = forSeason.trades || {};
    const had = (trades[t.slug] || []).filter((x) => x.week === t.week)[0];
    if (had && had.to === t.to && Boolean(had.retired) === t.retired) { return; }
    const move = { week: t.week, from: t.from, to: t.to };
    if (t.retired) { move.retired = true; }
    trades[t.slug] = (trades[t.slug] || []).filter((x) => x.week !== t.week).concat([move]).sort((a, b) => a.week - b.week);
    forSeason.games[t.slug] = (forSeason.games[t.slug] || []).filter((g) => g.playoff || g.week < t.week).concat(t.games)
      .sort((a, b) => a.week - b.week);
  });
}

module.exports = { record, waivedNow, siteTrades, rowsFor, seasonGames, layOver, localKickoff, sundayOf };
