/* ==========================================================================
   EGE Football NFL sim — faces for a class the sim drew itself
   A draft takes the class written for its year in data/prospects.json, and
   every written class since 2027 gives each prospect an ESPN college
   headshot. A draft with no class to take draws one of its own
   (lib/draft.js madeClass): made-up names, and no pictures at all. A
   draft run from a page that still has the sim from before its class
   merged does that, the likeliest reason the 2032 draft's players came
   out faceless (Sam, 2026-12-02: "Please go through the previous years
   draft class (2032) and add headshot to all of the players. They were
   never added ... every headshot was from a unused player in college
   football. Just players that never made it to the league, use their
   headshots for the fictional players").

   So every player from a drawn class (id sim:{year}:d{n}) who has no
   picture wears one from the class written for that year: real college
   players' ESPN headshots, each checked on ESPN when the class was built
   and nowhere else on the site, and here only one nobody in the league
   wears already. He takes a picture the written class gave his own
   position, the best of the drawn class the best of the written one,
   then one from a position with a build near his (NEAR), then whatever is
   left. His name, school, ratings and everything else stay his own.

   It runs on every load (lib/league.js ready), so the faces are on the
   Teams pages from the next "Update rosters now" and in the world for good
   from the next step that saves it. A player with a picture is never given
   another, so a face never changes once he has one.
   ========================================================================== */

'use strict';

const io = require('./io');

/* A player from a class the sim drew: sim:{year}:d{his place in it}. */
const DRAWN = /^sim:(\d{4}):d(\d+)$/;

/* Where to look next when the written class has no picture left at his
   position: the builds nearest his, nearest first. */
const NEAR = {
  QB: ['WR', 'S', 'TE'],
  RB: ['FB', 'CB', 'S', 'WR', 'LB'],
  FB: ['RB', 'TE', 'LB'],
  WR: ['CB', 'S', 'RB', 'QB'],
  TE: ['EDGE', 'LB', 'FB', 'OT'],
  OT: ['IOL', 'DI', 'EDGE'],
  IOL: ['OT', 'DI'],
  EDGE: ['DI', 'LB', 'TE', 'OT'],
  DI: ['IOL', 'EDGE', 'OT'],
  LB: ['EDGE', 'S', 'RB', 'TE'],
  CB: ['S', 'WR', 'RB'],
  S: ['CB', 'LB', 'WR', 'RB'],
  K: ['P', 'QB', 'WR', 'CB', 'S'],
  P: ['K', 'QB', 'WR', 'S', 'TE']
};

function place(p) { return Number(DRAWN.exec(String(p.id))[2]); }

/* Pictures for one drawn class, from the written class's pictures nobody
   wears (`pool`, best prospect first). Returns how many he gave. */
function dress(players, pool, worn) {
  const left = pool.slice();
  const take = (pos) => {
    const at = left.findIndex((pr) => pr.pos === pos);
    return at === -1 ? null : left.splice(at, 1)[0];
  };
  const wear = (p, pr) => {
    p.espn = String(pr.espn);
    p.collegePhoto = true;
    worn.add(p.espn);
  };
  const order = players.slice().sort((a, b) => place(a) - place(b));
  /* His own position first, for everybody, before anybody takes another
     position's picture; then the nearest builds; then anything. */
  const bare = order.filter((p) => {
    const pr = take(p.pos);
    if (pr) { wear(p, pr); }
    return !pr;
  });
  bare.forEach((p) => {
    let pr = null;
    (NEAR[p.pos] || []).some((pos) => { pr = take(pos); return Boolean(pr); });
    if (!pr && left.length) { pr = left.shift(); }
    if (pr) { wear(p, pr); }
  });
  return order.filter((p) => p.espn).length;
}

/* Gives every drawn player with no picture one. Returns how many. */
function fillPhotos(league) {
  const want = {};
  league.players.forEach((p) => {
    if (p.espn || p.ege) { return; }
    const m = DRAWN.exec(String(p.id));
    if (m) { (want[m[1]] = want[m[1]] || []).push(p); }
  });
  const years = Object.keys(want);
  if (!years.length) { return 0; }
  let classes;
  try { classes = io.data('prospects.json').classes || {}; } catch (err) { return 0; }
  const worn = new Set();
  league.players.forEach((p) => { if (p.espn) { worn.add(String(p.espn)); } });
  let given = 0;
  years.sort().forEach((year) => {
    const pool = (classes[year] || []).filter((pr) => pr.espn && !worn.has(String(pr.espn)))
      .sort((a, b) => (a.grade - b.grade) || String(a.id).localeCompare(String(b.id)));
    if (pool.length) { given += dress(want[year], pool, worn); }
  });
  return given;
}

module.exports = { fillPhotos, DRAWN, NEAR };
