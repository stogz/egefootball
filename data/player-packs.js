/* ==========================================================================
   EGE Football — Player Packs and Team Packs
   Packs made for one card (Sam, 2026-12-01), bought from the card itself
   rather than the Shop's shelf:

   - A Season Card's Player Pack: 30 diamonds, four of HIS cards from THAT
     season (Sam, 2026-12-02; it was five), the only cards that rank a
     Season Card up (data/nfl-cards.js seasonRank). One of the six's or an
     NFL teammate's.
   - A Team Card's Team Pack: 25 diamonds, five NFL cards of THAT team, any
     season, each one's FPTS more on the Team Card (data/team-cards.js).

   Three Player Packs a day at most, of anybody (Sam, 2026-12-01), and five
   Team Packs a day, of any team (Sam, 2026-12-02), the day turning over at
   7:00 AM Central with the Daily Spin's. Each pack's cover is a circle on
   the team's colour, centred: his headshot on a Player Pack, the team's
   mark on a Team Pack.

   Both hold one or two performances (games) and plays for the rest (Sam:
   "a limited amount of performance cards to balance things out"), since a
   game is worth far more FPTS than a play. A player or a team with no plays
   out yet has no pack. Within that, each card rolls its rarity on the
   standard odds like any pack (data/cards.js rollPack), with no floor.

     player:2031:sam-stogsdill     Sam's 2031 Player Pack
     player:2029:kenneth-walker    an NFL teammate's 2029 one
     team:KC                       a Chiefs Team Pack

   open_card_pack in supabase/schema.sql charges the price, checks every
   card is his and from that season (or an NFL card, for a Team Pack), that
   no more than two are games, and holds each to its day's limit. Change
   PLAYER and TEAM there too.

   Depends on: data/cards.js, data/nfl-cards.js, data/nfl.js, data/players.js.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.playerPacks = (function () {
  'use strict';

  var PLAYER = { diamonds: 30, size: 4, performances: [1, 2], perDay: 3 };
  var TEAM = { diamonds: 25, size: 5, performances: [1, 2], perDay: 5 };

  function published(card) { return EGE.isPublished(card.season, card.week); }

  /* A colour a share of the way to white (or, below 0, to black), as hex. */
  function mix(hex, share) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    var n = m ? parseInt(m[1], 16) : 0x2f4a2b;
    var to = share < 0 ? 0 : 255;
    var s = Math.abs(share);
    return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.round(v + (to - v) * s).toString(16).padStart(2, '0');
    }).join('');
  }

  /* A pack printed in a team's colours: the foil from its colour, lit with
     its second (silver for a school with one colour), and the bars its
     colour darkened. White is never the foil. */
  function colours(main, second) {
    function white(hex) { return /^#?f{6}$/i.test(String(hex || '')); }
    var lit = second && !white(second) ? second : null;
    var base = main && !white(main) ? main : lit || '#2f4a2b';
    return { team: base, teamHi: mix(base, 0.3), teamLit: lit && lit !== base ? lit : '#dfe4ea', deep: mix(base, -0.6),
             /* The circle: the colour at 60% on white, as the Diamonds
                page's faces are (Sam, 2026-12-01). */
             badge: mix(base, 0.4) };
  }

  /* --- a Season Card's Player Pack ---------------------------------------- */

  function playerKey(season, slug) { return 'player:' + season + ':' + slug; }

  /* One of the six's or a teammate's cards from that season, out now. */
  function playerPool(season, slug) {
    var six = EGE.playerBySlug ? EGE.playerBySlug(slug) : null;
    if (six) {
      return EGE.cards.all().filter(function (c) {
        return c.slug === slug && c.season === season && !c.nfl && published(c);
      });
    }
    if (!EGE.nflCards || !EGE.nflCards.loaded()) { return []; }
    return EGE.nflCards.cardsOf(slug).filter(function (c) { return c.season === season && published(c); });
  }

  /* The team he played that season for, as an NFL key where it was one. */
  function playerTeam(season, slug, pool) {
    var six = EGE.playerBySlug ? EGE.playerBySlug(slug) : null;
    if (six) {
      var site = EGE.teamKeyFor ? EGE.teamKeyFor(six, season, 1) : null;
      var games = pool.filter(function (c) { return c.kind === 'performance'; });
      if (games.length && EGE.teamKeyFor) { site = EGE.teamKeyFor(six, season, games[games.length - 1].week) || site; }
      return { nfl: site && EGE.nfl.keyForSite ? EGE.nfl.keyForSite(site) : null, site: site };
    }
    var count = {};
    pool.forEach(function (c) { if (c.simTeam) { count[c.simTeam] = (count[c.simTeam] || 0) + 1; } });
    var key = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; })[0] || null;
    return { nfl: key, site: key && EGE.nfl.teams[key] ? EGE.nfl.teams[key].site : null };
  }

  function playerPack(season, slug) {
    var six = EGE.playerBySlug ? EGE.playerBySlug(slug) : null;
    var mate = !six && EGE.nflCards && EGE.nflCards.loaded() ? EGE.nflCards.playerOf(slug) : null;
    var who = six || mate;
    var name = who ? who.name : slug.split('-').map(function (w) { return w.charAt(0).toUpperCase() + w.slice(1); }).join(' ');
    var team = playerTeam(season, slug, playerPool(season, slug));
    var nfl = team.nfl ? EGE.nfl.teams[team.nfl] : null;
    var school = team.site && EGE.teams ? EGE.teams[team.site] : null;
    var look = nfl ? colours(nfl.color, nfl.accent) : colours(school && (school.color || school.ground), null);
    return {
      key: playerKey(season, slug),
      name: 'Player Pack',
      title: name + ' ' + season,
      diamonds: PLAYER.diamonds,
      size: PLAYER.size,
      performances: PLAYER.performances,
      /* Every Player Pack counts toward the one daily limit. */
      perDay: PLAYER.perDay,
      dayKey: 'player',
      year: season,
      focus: { season: season, slug: slug, six: Boolean(six) },
      pool: function () { return playerPool(season, slug); },
      /* His face in a circle, no team mark (Sam, 2026-12-01). */
      cover: { theme: 'focus', badge: { src: (who && who.headshot) || 'icon/cards/nfl-standin.png', face: true }, colors: look },
      blurb: 'Four ' + name + ' cards from ' + season + ', one or two of them games.'
    };
  }

  /* --- a Team Card's Team Pack -------------------------------------------- */

  function teamKey(key) { return 'team:' + key; }

  function teamPool(key) {
    if (!EGE.nflCards || !EGE.nflCards.loaded()) { return []; }
    return EGE.nflCards.list().filter(function (c) { return c.simTeam === key && published(c); });
  }

  function teamPack(key) {
    var t = EGE.nfl && EGE.nfl.teams[key];
    if (!t) { return null; }
    return {
      key: teamKey(key),
      name: 'Team Pack',
      title: t.name,
      diamonds: TEAM.diamonds,
      size: TEAM.size,
      performances: TEAM.performances,
      /* Every Team Pack counts toward the one daily limit. */
      perDay: TEAM.perDay,
      dayKey: 'team',
      focus: { team: key },
      pool: function () { return teamPool(key); },
      cover: { theme: 'focus', badge: { src: EGE.nfl.logo(key), face: false }, colors: colours(t.color, t.accent) },
      blurb: 'Five ' + t.name + ' cards, one or two of them games.'
    };
  }

  /* --- finding them by key ------------------------------------------------ */

  var made = {};

  function fromKey(key) {
    var m = /^player:(\d{4}):([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(String(key || ''));
    var t = /^team:([A-Z]{2,3})$/.exec(String(key || ''));
    if (!m && !t) { return null; }
    if (made[key]) { return made[key]; }
    var p = m ? playerPack(Number(m[1]), m[2]) : teamPack(t[1]);
    /* A teammate's pack before the NFL cards are read is made again once
       they are, with his name and team. */
    if (p && (t || EGE.playerBySlug(m[2]) || (EGE.nflCards && EGE.nflCards.loaded()))) { made[key] = p; }
    return p;
  }

  /* Whether a pack can be filled now: a play of his (or the team's) out,
     the rest can repeat. */
  function ready(p) {
    if (!p) { return false; }
    return p.pool().some(function (c) { return c.kind !== 'performance'; });
  }

  if (EGE.cards && EGE.cards.addPackFinder) { EGE.cards.addPackFinder(fromKey); }
  if (EGE.nflCards && EGE.nflCards.onChange) { EGE.nflCards.onChange(function () { made = {}; }); }

  return {
    PLAYER: PLAYER,
    TEAM: TEAM,
    forSeason: function (season, slug) { return fromKey(playerKey(season, slug)); },
    forTeam: function (key) { return fromKey(teamKey(key)); },
    fromKey: fromKey,
    ready: ready
  };
})();
