/* ==========================================================================
   EGE Football NFL sim — a draft class by Sam's formula (2033 on)
   Writes one year's class into nfl-sim/data/prospects.json (Sam,
   2026-12-02: "Create the next three draft classes with this formula"):

     node nfl-sim/build/draft-class.js 2033 [--list class.md]

   - Every prospect is a real college player who goes by his own name and
     wears his own ESPN headshot: unused, so nobody already on the site,
     in the NFL or in an earlier class (build/draft-classes.json, each
     picture checked on ESPN for a real headshot, never the nophoto one).
   - His school is random but never his own: the top picks from the best
     programs, the late ones more and more from smaller ones.
   - His position is random but suits the build in the picture, and is
     another than the one he really plays whenever a picture is left for
     that. Positions take turns by their share of a real class, and each
     class is loaded at two positions and short at one (`deep`, `thin`),
     so no two classes look alike but every one is a mix.
   - How good he is is random: his overall on draft night (`ovr`) and his
     ceiling (`ceiling`) are drawn for his spot on the board, the way the
     sim's draft draws them, so a late pick can be a star and an early one
     a bust. The teams only see his spot (`grade`), not either number.
   - Each class has a strength (`shape`): weak, average or strong, a lift
     on every overall and ceiling, and its best prospect at 79 to 84 on
     draft night. An 84 is a prospect the whole country knows about.
   - His skills are his own: an archetype that suits his build, given as a
     lean on each skill (`style`) and a forty for the speed skill, so the
     Mock Draft shows the archetype he is drafted with.

   The shape is drawn from the year unless draft-classes.json sets it
   (`shapes`). The build reads only earlier classes, so a rebuild deals
   the same class; Sam hand-edits prospects.json, so never rebuild a class
   once it has merged. After a class merges: reload the admin page, then
   NFL Sim, "Update rosters now" once, for the Mock Draft.
   ========================================================================== */

'use strict';

const fs = require('fs');
const path = require('path');
const { read, download } = require('./nflverse');
const { rows } = require('./write');
const { hash, seeded } = require('../lib/rng');
const { pickOverall, ceilingAt, CEILING_SD } = require('../lib/draft');
const c27 = require('./class-2027');
const c28 = require('./class-2028');
const c30 = require('./class-2030');
const c31 = require('./class-2031');

const ROOT = path.join(__dirname, '..', '..');
const DATA = path.join(__dirname, '..', 'data', 'prospects.json');
const SOURCES = require('./draft-classes.json');
const SIZE = 320;
const TOP_BUILD = 64;
const MIX = c28.MIX;
const { BUILD, FIRST_ROUND, KICKERS_FROM, ELITE, POWER, SMALL, D2, SCHOOL_MOST, archetypeOdds, styleFor } = c30;
const { fitsAs, same } = c31;
/* Each tier's share of a stretch of the class, [last pick, elite, power,
   small, Division II]: the whole first round from the best programs (the
   2031 and 2032 classes'), then fewer and fewer. */
const TIERS = [[32, 1, 0, 0, 0], [64, 0.85, 0.15, 0, 0]].concat(c30.TIERS.slice(2));

/* The positions few pictures can play: offense rosters (the half of a
   roster page that reads whole) have only so many players of 225 to 275
   pounds, and every class needs about 80 of them. */
const SCARCE = ['EDGE', 'LB', 'TE'];

/* The six go by their own names; nobody in a class shares one. */
const SIX = ['Sam Stogsdill', 'Cooper Clark', 'Paxon Hatch', 'Andrew Parr', 'Isaac Vitel', 'Jaykeb Stewart'];

/* ---------------------------------------------------------------- shape -- */

/* How strong a class is. `lift` is points on every prospect's overall and
   ceiling against the 2027 class (2028 to 2032 were all 1.5); `best` is
   the odds of each overall for the top prospect on draft night. */
const STRENGTHS = {
  weak: { odds: 0.3, lift: [0, 0.8], best: { 79: 0.6, 80: 0.4 } },
  average: { odds: 0.4, lift: [1.2, 1.9], best: { 80: 0.3, 81: 0.4, 82: 0.25, 84: 0.05 } },
  strong: { odds: 0.3, lift: [2.3, 3], best: { 82: 0.3, 83: 0.35, 84: 0.35 } }
};
/* The positions a class can be loaded at or short of. */
const SHAPED = ['QB', 'RB', 'WR', 'TE', 'OT', 'IOL', 'EDGE', 'DI', 'LB', 'CB', 'S'];
/* How much more of a deep position there is, in the class and in the
   first round, and how much less of a thin one. */
const DEEP = 1.6;
const DEEP_FIRST = 1.2;
const THIN = 0.6;
const THIN_FIRST = 0.5;
/* The draft-night roll the sim gives an overall (lib/draft.js toPlayer),
   and the room the top prospect has to grow at least. */
const NIGHT_SD = 2.5;
const TOP_ROOM = 7;
const ROOM = 3;

/* A class's shape: drawn from its year, unless draft-classes.json sets
   it, and never the last class's strength, nor loaded or short at the same
   positions as the last class, so the classes take turns. (2032, before
   the formula, counts as an average class.) */
const FIRST_YEAR = 2033;

function shapeFor(year) {
  const before = year > FIRST_YEAR ? shapeFor(year - 1) : { strength: 'average', deep: [], thin: [] };
  const set = (SOURCES.shapes || {})[year] || {};
  const rng = seeded('shape:' + year);
  const strength = set.strength ||
    rng.pick(Object.keys(STRENGTHS), (k) => (k === before.strength ? 0 : STRENGTHS[k].odds));
  const s = STRENGTHS[strength];
  const lift = typeof set.lift === 'number' ? set.lift : Math.round((s.lift[0] + rng() * (s.lift[1] - s.lift[0])) * 10) / 10;
  const best = set.best || Number(rng.pick(Object.keys(s.best), (k) => s.best[k]));
  const fresh = (p, list) => list.indexOf(p) === -1 && before.deep.indexOf(p) === -1 && before.thin.indexOf(p) === -1;
  const deep = (set.deep || []).slice();
  while (deep.length < 2) { deep.push(rng.pick(SHAPED.filter((p) => fresh(p, deep)), () => 1)); }
  const thin = set.thin || [rng.pick(SHAPED.filter((p) => fresh(p, deep)), () => 1)];
  return { strength, lift, best, deep, thin };
}

/* ---------------------------------------------------- earlier pictures -- */

/* Every ESPN id the site already shows a picture for: the earlier draft
   classes, the kickoff league, the college rosters and season files, and
   every NFL player nflverse knows (not this class as last built, nor a
   later class, so a rebuild deals the same pictures). */
function onTheSite(all, nflPlayers, year) {
  const ids = new Set();
  Object.keys(all.classes).filter((y) => Number(y) < year).forEach((y) => {
    all.classes[y].forEach((pr) => { if (pr.espn) { ids.add(String(pr.espn)); } });
  });
  const files = [];
  const add = (dir, test) => {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) { return; }
    fs.readdirSync(full).filter((n) => test.test(n)).forEach((n) => files.push(path.join(full, n)));
  };
  add('nfl-sim/data', /^(?!prospects\.json$).*\.json$/);
  add('data', /\.(js|json)$/);
  add('stats', /\.js$/);
  files.forEach((file) => {
    const text = fs.readFileSync(file, 'utf8');
    const re = /"?espn"?\s*:\s*"?(\d{4,9})/g;
    let m;
    while ((m = re.exec(text))) { ids.add(m[1]); }
  });
  nflPlayers.forEach((p) => { if (p.espn_id) { ids.add(String(p.espn_id)); } });
  return ids;
}

/* The pictures this year may use (every batch that lists the year), in an
   order of the year's own. Anyone whose picture is already on the site,
   or whose name someone in the league or an earlier class already has, is
   left out. */
function photos(year, skip, taken) {
  const out = [];
  const seen = new Set();
  SOURCES.pictures.filter((b) => b.years.indexOf(year) !== -1).forEach((b) => b.groups.forEach((g) => g.players.forEach((line) => {
    const [espn, name, roster, height, weight] = line.split('|');
    if (seen.has(espn) || skip.has(espn) || taken.has(c27.norm(name))) { return; }
    seen.add(espn);
    out.push({ espn, name, roster, height: Number(height) || null, weight: Number(weight) || null, from: g.school });
  })));
  return out.sort((a, b) => hash('photo:' + year + ':' + a.espn) - hash('photo:' + year + ':' + b.espn));
}

/* ---------------------------------------------------------------- deal -- */

/* Schools: the tier by where he is picked, then a school in it that is not
   his own. A tier-one school is the one furthest short of its share, give
   or take a little, so the best programs send the most, none past
   SCHOOL_MOST; the other tiers are a draw. */
function schooler(year) {
  const rng = seeded('schools:' + year);
  const count = {};
  const tiers = [Object.keys(ELITE), POWER, SMALL, D2];
  return function (n, own) {
    const row = TIERS.find((t) => n <= t[0]);
    const tier = rng.pick([0, 1, 2, 3], (i) => row[i + 1]);
    let school = null;
    if (tier === 0) {
      let best = Infinity;
      tiers[0].forEach((s) => {
        if (s === own || (count[s] || 0) >= SCHOOL_MOST) { return; }
        const short = ((count[s] || 0) + 0.3 + rng() * 1.2) / ELITE[s];
        if (short < best) { best = short; school = s; }
      });
    } else {
      school = rng.pick(tiers[tier], (s) => (s === own || (count[s] || 0) >= SCHOOL_MOST ? 0 : 1));
    }
    count[school] = (count[school] || 0) + 1;
    return school;
  };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* ------------------------------------------------------------- the class -- */

function build(year) {
  const { preview } = require('../lib/draft');
  download('players.csv');
  const all = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  delete all.classes[year];
  const nflPlayers = read('players.csv');
  const shape = shapeFor(year);

  /* Names that are already somebody's on the site: every NFL player, every
     earlier prospect, everyone in the kickoff league and the six. */
  const taken = new Set(SIX.map(c27.norm));
  nflPlayers.forEach((p) => {
    taken.add(c27.norm(p.display_name));
    if (p.first_name && p.last_name) { taken.add(c27.norm(p.first_name + ' ' + p.last_name)); }
  });
  Object.keys(all.classes).filter((y) => Number(y) < year)
    .forEach((y) => all.classes[y].forEach((pr) => taken.add(c27.norm(pr.name))));
  JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'league-2023.json'), 'utf8')).players
    .forEach((p) => taken.add(c27.norm(p.name)));

  const pool = photos(year, onTheSite(all, nflPlayers, year), taken);
  const school = schooler(year);
  const rng = seeded('made-up:' + year);

  /* The class's own mix: more of its deep positions, in the first round
     too, and less of its thin one. */
  const tilt = (p, deep, thin) => (shape.deep.indexOf(p) !== -1 ? deep : (shape.thin.indexOf(p) !== -1 ? thin : 1));
  const mix = {};
  Object.keys(MIX).forEach((p) => { mix[p] = MIX[p] * tilt(p, DEEP, THIN); });
  const first = {};
  Object.keys(FIRST_ROUND).forEach((p) => { first[p] = FIRST_ROUND[p] * tilt(p, DEEP_FIRST, THIN_FIRST); });

  /* The class, pick by pick. Next is the position furthest short of its
     share (the premium ones sooner in the first round) that a picture is
     left for. */
  const total = Object.keys(mix).reduce((a, k) => a + mix[k], 0);
  const counts = {};
  const out = [];
  const missed = [];
  const names = new Set();
  while (out.length < SIZE) {
    const n = out.length + 1;
    let pos = null;
    let best = Infinity;
    Object.keys(mix).forEach((p) => {
      if (p === 'K' && n < KICKERS_FROM) { return; }
      const lean = n <= 32 ? first[p] : 1;
      if (!lean || !pool.some((ph) => !names.has(c27.norm(ph.name)) && fitsAs(ph).indexOf(p) !== -1)) { return; }
      const share = ((counts[p] || 0) + 1) / (mix[p] / total * lean);
      if (share < best) { best = share; pos = p; }
    });
    if (!pos) { break; }
    /* The top two rounds get the pictures nearest an NFL build for the
       position, of the next few that fit; someone who plays another
       position in college, if any is left; and for any other position,
       not one of the few builds a pass rusher, linebacker or tight end
       can come from, while another fits. */
    const [height, weight, light, heavy] = BUILD[pos];
    let fits = pool.map((ph, i) => i).filter((i) => !names.has(c27.norm(pool[i].name)) && fitsAs(pool[i]).indexOf(pos) !== -1);
    const keep = (test) => { if (fits.some(test)) { fits = fits.filter(test); } };
    if (SCARCE.indexOf(pos) === -1) { keep((i) => !fitsAs(pool[i]).some((p) => SCARCE.indexOf(p) !== -1)); }
    keep((i) => !same(pool[i], pos));
    fits = fits.slice(0, n <= TOP_BUILD ? 10 : 1);
    const off = (ph) => Math.abs((ph.height || height) - height) + Math.abs((ph.weight || weight) - weight) / 8;
    const at = fits.reduce((a, b) => (off(pool[b]) < off(pool[a]) ? b : a));
    const photo = pool.splice(at, 1)[0];
    names.add(c27.norm(photo.name));
    const tall = photo.height ? Math.max(height - 4, Math.min(height + 4, photo.height)) : height + rng.int(-1, 1);
    const listed = Math.min(heavy, Math.max(light, (photo.weight || weight) + rng.int(0, 8)));
    const age = rng.pick([21, 22, 23], (a) => ({ 21: 3, 22: 4.5, 23: 2.5 }[a]));
    const born = (year - age) + '-' + String(rng.int(1, 8)).padStart(2, '0') + '-' + String(rng.int(1, 28)).padStart(2, '0');
    /* How good he is: the top prospect is the class's best; everyone else
       is drawn for his spot, a point under him at most. */
    const ovr = n === 1 ? shape.best :
      Math.round(clamp(pickOverall(n, pos) + shape.lift + rng.gauss() * NIGHT_SD, 48, shape.best - 1));
    const ceiling = Math.round(clamp(ceilingAt(n) + shape.lift + rng.gauss() * CEILING_SD, ovr + (n === 1 ? TOP_ROOM : ROOM), 97));
    const pr = {
      id: 'made:' + year + ':' + photo.espn,
      name: photo.name,
      pos,
      college: c27.shown(school(n, photo.from)),
      espn: photo.espn,
      collegePhoto: true,
      madeUp: true,
      born,
      age,
      height: tall,
      weight: listed,
      forty: null,
      grade: n,
      ovr,
      ceiling
    };
    /* His archetype, and the skills that make him one: drawn again until
       lib/skills.js names him the same. */
    const odds = archetypeOdds(pos, tall, listed);
    const want = rng.pick(Object.keys(odds), (a) => odds[a]);
    for (let tries = 0; tries < 40; tries += 1) {
      const { style, forty } = styleFor(pos, want, rng);
      pr.style = style;
      pr.forty = forty;
      if (preview(pr, year, 0).archetype === want) { break; }
      if (tries === 39) { missed.push(pr.name + ' (' + want + ')'); }
    }
    pr.real = { pos: photo.roster, school: photo.from };
    out.push(pr);
    counts[pos] = (counts[pos] || 0) + 1;
  }
  if (out.length < SIZE) { throw new Error('Only ' + out.length + ' pictures fit; add more to build/draft-classes.json'); }

  /* What he really is stays out of the data (it is for the class list). */
  const real = out.map((pr) => { const r = pr.real; delete pr.real; return r; });
  all.classes[year] = out;
  fs.writeFileSync(DATA, rows(all, '') + '\n');
  return { shape, out, real, left: pool.length, counts, missed };
}

/* ----------------------------------------------------------- the report -- */

function feet(inches) { return inches ? Math.floor(inches / 12) + '\'' + (inches % 12) + '"' : ''; }

/* The class for Sam: every prospect by his spot on the board, round by
   round, with his overall and ceiling and who he really is. */
function classList(year, made) {
  const { preview } = require('../lib/draft');
  const { shape, out, real, counts } = made;
  const schools = {};
  out.forEach((pr) => { schools[pr.college] = (schools[pr.college] || 0) + 1; });
  const top = Object.keys(schools).sort((a, b) => schools[b] - schools[a]).slice(0, 12);
  const r1 = out.slice(0, 32);
  const avg = (list, k) => (list.reduce((a, pr) => a + pr[k], 0) / list.length).toFixed(1);
  const lines = [];
  lines.push('# ' + year + ' NFL Draft class', '');
  lines.push(out.length + ' prospects who go by their own real names: each one is a real 2026 college player wearing his own ESPN ' +
    'headshot (none already used on the site or in an earlier class). His position, school, skills, age, overall and ceiling are ' +
    'made up by Sam\'s formula (`nfl-sim/build/draft-class.js`).', '');
  lines.push('**Class strength:** ' + shape.strength + ' (lift ' + shape.lift + '; 2028-2032 were all 1.5). Best prospect ' +
    shape.best + ' on draft night' + (shape.best >= 84 ? ', a prospect the whole country knows about' : '') +
    '. First round: ' + avg(r1, 'ovr') + ' overall, ' + avg(r1, 'ceiling') + ' ceiling on average.', '');
  lines.push('**Loaded at:** ' + shape.deep.join(' and ') + '. **Short at:** ' + shape.thin.join(' and ') + '.', '');
  lines.push('**By position:** ' + Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map((k) => k + ' ' + counts[k]).join(', '), '');
  lines.push('**Most players:** ' + top.map((k) => k + ' ' + schools[k]).join(', ') + ' (' + Object.keys(schools).length +
    ' schools in all). The whole first round is from the top programs.', '');
  lines.push('**Rank** is his spot on the class big board, which is all the teams see; the sections are the round that rank ' +
    'projects to. **OVR** is what he really comes in at on draft night and **Peak** is his ceiling. Where anyone goes is the ' +
    'sim\'s draft. The forty stands in for his speed skill. **Really** is the position and school he actually plays for in 2026 ' +
    '(the link is his headshot).', '');
  for (let r = 0; r * 32 < out.length; r += 1) {
    const from = r * 32;
    const to = Math.min(out.length, from + 32);
    lines.push('## ' + (r < 7 ? 'Round ' + (r + 1) : 'Undrafted range') + ' (ranks ' + (from + 1) + '-' + to + ')', '');
    lines.push('| Rank | Name | Pos | School | Archetype | Ht | Wt | Age | 40 | OVR | Peak | Really |');
    lines.push('|---|---|---|---|---|---|---|---|---|---|---|---|');
    for (let i = from; i < to; i += 1) {
      const pr = out[i];
      const v = preview(pr, year, 0);
      lines.push('| ' + [pr.grade, pr.name, pr.pos, pr.college, v.archetype, feet(pr.height), pr.weight, pr.age,
        pr.forty ? pr.forty.toFixed(2) : '', pr.ovr, pr.ceiling,
        '[' + real[i].pos + ', ' + real[i].school + '](https://a.espncdn.com/i/headshots/college-football/players/full/' + pr.espn + '.png)']
        .join(' | ') + ' |');
    }
    lines.push('');
  }
  return lines.join('\n');
}

function main() {
  const year = Number(process.argv[2]);
  if (!year || year < 2033) { throw new Error('Usage: node nfl-sim/build/draft-class.js <year from 2033> [--list file.md]'); }
  const made = build(year);
  const { shape, out, left, counts, missed } = made;
  const schools = {};
  out.forEach((pr) => { schools[pr.college] = (schools[pr.college] || 0) + 1; });
  const r1 = out.slice(0, 32);
  process.stderr.write('Wrote nfl-sim/data/prospects.json: ' + out.length + ' prospects in ' + year + ', ' + left + ' pictures left\n');
  process.stderr.write('Shape: ' + shape.strength + ', lift ' + shape.lift + ', best ' + shape.best + ', deep ' + shape.deep.join('/') +
                       ', thin ' + shape.thin.join('/') + '\n');
  process.stderr.write('First round: ' + (r1.reduce((a, p) => a + p.ovr, 0) / 32).toFixed(1) + ' overall, ' +
                       (r1.reduce((a, p) => a + p.ceiling, 0) / 32).toFixed(1) + ' ceiling; positions ' +
                       Object.entries(r1.reduce((m, p) => { m[p.pos] = (m[p.pos] || 0) + 1; return m; }, {}))
                         .sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join(', ') + '\n');
  process.stderr.write('By position: ' + Object.keys(counts).map((k) => k + ' ' + counts[k]).join(', ') + '\n');
  process.stderr.write('Schools (' + Object.keys(schools).length + '): ' + Object.keys(schools)
    .sort((a, b) => schools[b] - schools[a]).slice(0, 15).map((k) => k + ' ' + schools[k]).join(', ') + '\n');
  if (missed.length) { process.stderr.write('Archetype not reached: ' + missed.join(', ') + '\n'); }
  const at = process.argv.indexOf('--list');
  if (at !== -1 && process.argv[at + 1]) {
    fs.writeFileSync(process.argv[at + 1], classList(year, made) + '\n');
    process.stderr.write('Wrote ' + process.argv[at + 1] + '\n');
  }
}

if (require.main === module) { main(); }

module.exports = { shapeFor, STRENGTHS };
