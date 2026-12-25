/* ==========================================================================
   EGE Football — the Christmas game
   One game dressed up for the day it was streamed (Sam, 2026-12-25): the
   Giants at the Eagles, week 8 of 2035, and no other. Its four of the six
   wear Santa hats (headshot/christmas/) in place of their own headshots:

     - on its live page, all over it (js/live.js, js/live-draft.js), over
       any picture somebody has put on a Player Card, with the pop-up off a
       face there and the signed-in player's face in the nav,
     - on the cards from it (js/cards-view.js), so in its Game Pack too,
     - in the Discord posts about it, the live bot's and the week's
       (js/discord-post.js).

   It snows behind the page while it is up (js/snow.js), and its Game Pack
   is the six's cards alone (data/game-packs.js). Every other game, week and
   page is as it always is.

   Loaded by the Discord bot as well (bot/site-data.js), so nothing here
   touches the page.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.christmasGame = (function () {
  'use strict';

  var GAME = { season: 2035, week: 8, away: 'NYG', home: 'PHI' };

  var HEADSHOTS = {
    'cooper-clark':   'headshot/christmas/clark-christmas.png',
    'paxon-hatch':    'headshot/christmas/hatch-christmas.png',
    'sam-stogsdill':  'headshot/christmas/stogsdill-christmas.png',
    'jaykeb-stewart': 'headshot/christmas/stewart-christmas.png'
  };

  /* Whether its page is the one that is up (js/live.js says so). */
  var up = false;

  /* Whether a row with a season, a week and two teams is the game: a live
     game's, a test of it, or a Game Pack's. */
  function is(row) {
    return Boolean(row) && Number(row.season) === GAME.season && Number(row.week) === GAME.week &&
      row.away === GAME.away && row.home === GAME.home;
  }

  /* His Santa headshot for that week, or null for anybody else's and any
     other week's. The four play in no other game that week. */
  function photo(slug, season, week) {
    return Number(season) === GAME.season && Number(week) === GAME.week && HEADSHOTS[slug] ? HEADSHOTS[slug] : null;
  }

  function show(on) { up = Boolean(on); }
  function showing() { return up; }

  /* A player's headshot on the page that is up: his Santa one while that is
     the game's, and his own anywhere else. */
  function headshot(player) { return (up && HEADSHOTS[player.slug]) || player.headshot; }

  return { is: is, photo: photo, show: show, showing: showing, headshot: headshot };
})();
