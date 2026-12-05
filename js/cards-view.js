/* ==========================================================================
   EGE Football — the Cards tab
   Five pages, picked from a bar along the bottom of the screen: Cards (the
   collection, the whole screen of it), Players (the six Player Cards),
   Shop (packs, the day's six cards and the market), Trades, and
   Achievements (the library of sets to put together). A tab of its own, away from the simulation: nothing on
   it changes a rating, a result or a season, so somebody who never opens it
   is not behind anybody at anything.

   Packs are bought with diamonds, the card game's own money, and library
   sets pay them out. Credits only come into it one way: a player can swap
   them for diamonds under the packs, and nothing swaps them back. A card
   can be quick sold for a few diamonds, never for credits.

   Signed-in players only, like the shop. js/app.js routes #cards here and
   calls render(); everything else on the page is drawn from in here.

   Depends on: data/cards.js, js/cards.js, js/wallet.js, js/auth.js.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.cardsView = (function () {
  'use strict';

  var state = {
    player: null,
    owned: {},          /* card id -> how many */
    first: {},          /* card id -> when it was first pulled */
    serials: {},        /* card id -> its serial numbers (lowest first) */
    claims: {},         /* set key -> the claim row */
    credits: null,      /* only for swapping into diamonds */
    diamonds: null,     /* what packs are bought with */
    loaded: false,
    fresh: {},          /* ids pulled since the page loaded, for the New badge */
    newTrades: {},      /* offers marked seen on this visit, still tagged New */
    trades: [],         /* every trade this player is on either side of */
    hold: false,        /* a pack is open: show nothing it holds until Done */
    view: null,         /* whose collection the binder shows: null for yours, else their email */
    other: null,        /* that player's { owned, first }; null while it loads */
    recent: null,       /* the last packs opened, newest first; null until read */
    recentShown: 4,     /* how many recent pulls are drawn */
    tab: 'cards',       /* which of the five pages is showing */
    seasonPack: null,   /* which year the Season Pack tile is turned to */
    pcAwards: null,     /* what the Player Cards have paid, diamond_awards rows */
    tcAwards: null,     /* what the Team Cards have paid, diamond_awards rows */
    shop: null,         /* today's shelf from card_shop_today; null until read */
    market: null,       /* { open, mine } listings; null until read */
    photos: null,       /* this account's Player Card photos, { slug: data url } */
    styles: {},         /* and the editor's styles, { slug: { nickname, avatar } } (js/card-looks.js) */
    seasonCards: [],    /* its Season Cards, nfl_season_cards rows */
    seasonEarned: null, /* what they have paid: { all: { 'season:slug': n }, now: { ... } } */
    pcIndex: {},        /* which card each carousel is on, by kind and whose */
    pcView: null,       /* whose Player Cards the Players page shows; null is yours */
    pcOther: null,      /* theirs once read: { owned, photos, earned, failed } */
    pcKind: 'career',   /* the six's career Player Cards, 'season' for Season Cards or 'team' for Team Cards */
    spin: null,         /* today's spin from card_spin_today; null until read */
    spinning: false,    /* the wheel is turning: nothing redraws under it */
    sell: null,         /* picking cards to quick sell together: { picked: { id: n }, ... } */
    events: {},         /* each event's card_events row, by key; empty until read or before the schema has it */
    eventClaims: {},    /* by event: its sets this player has locked in, and its own key once the reward is in */
    pulled: {},         /* by event: every card this player has pulled from its packs, { id: true } */
    locks: {},          /* card id -> when each traded event copy can go again */
    opened: {},         /* by pack held to perDay: when each of today's was opened (ms) */
    gamePacks: [],      /* Game Packs won and not opened yet, game_packs rows, newest first */
    wants: null,        /* every account's Want List, { email: [want] }; null until read */
    wantsFailed: false, /* the lists could not be read */
    wantHas: null,      /* who else has what yours is after, { email: { card id: copies } } */
    filter: { league: 'ege', rarity: 'all', kind: 'all', player: 'all', sort: 'rarity', merge: false }
  };

  /* `league` is the six's cards ('ege') or their NFL teammates' ('nfl').
     `merge` shows only the cards that can be merged into a holo now. */
  var DEFAULT_FILTER = { league: 'ege', rarity: 'all', kind: 'all', player: 'all', sort: 'rarity', merge: false };

  var built = false;

  /* --- helpers ---------------------------------------------------------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text != null) { node.textContent = text; }
    return node;
  }

  function byId(id) { return document.getElementById(id); }

  /* The banner over the Cards pages is for problems only. Anything that
     went through (an offer sent or taken back, a sale, a buy) shows in the
     page itself, so a non-error just clears whatever was there (Sam,
     2026-10-16). */
  function say(text, isError) {
    var node = byId('cardsMessage');
    var shown = isError ? text || '' : '';
    node.textContent = shown;
    node.hidden = !shown;
    node.className = 'ege-note ege-note--error';
  }

  function gem() {
    var g = el('span', 'ege-gem');
    g.setAttribute('role', 'img');
    g.setAttribute('aria-label', 'diamonds');
    return g;
  }

  /* What something costs in diamonds -- every price on this tab. */
  function price(diamonds) {
    var box = el('span', 'ege-price', String(diamonds));
    box.appendChild(gem());
    return box;
  }

  /* Something that is clicked but holds a whole card's worth of markup, which
     a <button> is not allowed to. */
  function pressable(node, label, onPress) {
    node.setAttribute('role', 'button');
    node.tabIndex = 0;
    if (label) { node.setAttribute('aria-label', label); }
    node.addEventListener('click', onPress);
    node.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPress(e); }
    });
    return node;
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* A search for names: an iPhone keyboard left alone capitalises the first
     letter and "corrects" Paxon to Paxton. Its return key says Search. */
  function noAutocorrect(input) {
    input.autocapitalize = 'off';
    input.setAttribute('autocorrect', 'off');
    input.spellcheck = false;
    input.enterKeyHint = 'search';
  }

  function points(n) {
    var shown = Math.round(n * 10) / 10;
    return (shown < 0 ? '\u2212' : '') + Math.abs(shown).toFixed(1);
  }

  /* Tells the rest of the page the balances have moved, and that the
     inventory may have too (a set can pay out a booster). js/app.js
     redraws the nav and the shop from it. Either may be left out. */
  function walletChanged(credits, diamonds) {
    if (typeof credits === 'number' && !isNaN(credits)) { state.credits = credits; }
    if (typeof diamonds === 'number' && !isNaN(diamonds)) { state.diamonds = diamonds; }
    document.dispatchEvent(new window.CustomEvent('ege:wallet', {
      detail: { credits: state.credits, diamonds: state.diamonds }
    }));
  }

  function ownedIds() { return Object.keys(state.owned); }

  /* --- the limited-time events --------------------------------------------

     The Gold Rush, Halloween, the Air Raid and DUOZ (EGE.cards.EVENTS): each one's pack in the
     shop, its box over the Library, and the 48 hours one of its cards waits
     after it is traded before it can go again. */
  var EVENTS = EGE.cards.EVENTS;
  var LOCK_HOURS = EGE.cards.GOLD_RUSH.lockHours;

  function eventOn(key) {
    var row = state.events[key];
    return Boolean(row) && EGE.cards.eventLive(row);
  }

  /* The event a card is one of, or null. */
  function eventOfCard(card) {
    return card && card.eventKey ? EGE.cards.eventOf(card.eventKey) : null;
  }

  /* Whether a pack is on sale: an event's only while the event is on. */
  function packOpen(pack) {
    return !pack.event || eventOn(pack.event);
  }

  /* 'Ends in 6d 23h', 'Ends in 5h 12m', or 'Ending now'. */
  function endsText(iso) {
    var ms = new Date(iso).getTime() - Date.now();
    if (isNaN(ms)) { return ''; }
    if (ms <= 0) { return 'Ending now'; }
    var mins = Math.ceil(ms / 60000);
    var hours = Math.floor(mins / 60);
    var days = Math.floor(hours / 24);
    return 'Ends in ' + (days ? days + 'd ' + (hours % 24) + 'h' : hours ? hours + 'h ' + (mins % 60) + 'm' : mins + 'm');
  }

  /* An event's banner: '7 days only · 6d 23h left'. */
  function leftText(iso, days) {
    var text = endsText(iso);
    return days + ' days only \u00b7 ' + (/^Ends in /.test(text) ? text.replace(/^Ends in /, '') + ' left' : text);
  }

  /* How long until a cooled-down copy can be traded again: '31h' or '12m'. */
  function waitText(iso) {
    var ms = new Date(iso).getTime() - Date.now();
    if (isNaN(ms) || ms <= 0) { return '0m'; }
    var hours = Math.floor(ms / 3600000);
    return hours ? hours + 'h' : Math.max(1, Math.ceil(ms / 60000)) + 'm';
  }

  /* The copies of a card still cooling down in `locks` ({ id: [iso] }), and
     how many of `owned` can be traded or listed now. */
  function lockedOf(locks, id) {
    var now = Date.now();
    return ((locks && locks[id]) || []).filter(function (iso) { return new Date(iso).getTime() > now; });
  }
  function freeCopies(owned, locks, id) {
    return Math.max(0, (owned[id] || 0) - lockedOf(locks, id).length);
  }

  /* A tag hanging off a card none of whose copies can be traded yet, with
     how long until the first one can. */
  function lockTag(node, locks, owned, id) {
    var cool = lockedOf(locks, id);
    if (!cool.length || freeCopies(owned, locks, id) > 0) { return false; }
    var tag = el('span', 'ege-tcard__lock', waitText(cool[0]));
    tag.title = 'Traded in the last ' + LOCK_HOURS + ' hours: it can be traded again in ' + waitText(cool[0]) + '.';
    node.appendChild(tag);
    node.classList.add('is-locked');
    return true;
  }

  /* --- one card --------------------------------------------------------- */

  function describe(card) {
    var r = EGE.cards.rarity(card.rarity);
    var ev = eventOfCard(card);
    if (card.reward) { return 'The ' + ev.rewardName + ', Iconic, for finishing every ' + ev.name + ' set'; }
    return card.player.name + ', ' + r.name + (ev ? ' ' + ev.name : '') + (card.costume ? ' costume' : '') +
      (card.holo2 ? ' Holo II ' : card.holo ? ' holo ' : ' ') +
      (card.art ? 'card art ' : '') + (card.kind === 'play' ? 'play' : 'performance') +
      ' card, ' + points(card.points) + ' fantasy points, ' + card.headline + ', week ' +
      card.week + ' ' + card.season;
  }

  /* The sticker an event's card wears under its score. The Gold Rush's is
     a gold booster sticker (the sunburst js/app.js cuts them from) with the
     event's name on it; Halloween's is the same sunburst in shiny purple
     with no dark edge round it, and Sam's pumpkin over the top (Sam,
     2026-10-26). The Air Raid's is the same sunburst in sky blue and
     silver with Sam's AIR RAID logo across it (2026-11-06). DUOZ's is the
     sunburst in comic-book yellow with red halftone dots and Sam's DUOZ
     logo across it (2026-11-23). */
  function stickerEl(card) {
    var logoed = card && (card.eventKey === EGE.cards.AIR_RAID.key || card.eventKey === EGE.cards.DUOZ.key);
    if (logoed) {
      var comic = card.eventKey === EGE.cards.DUOZ.key;
      var badge = el('span', 'ege-tcard__sticker ege-tcard__sticker--airraid' +
        (comic ? ' ege-tcard__sticker--duoz' : ''));
      badge.setAttribute('aria-hidden', 'true');
      var sky = el('span', 'ege-sticker ' + (comic ? 'ege-sticker--comic' : 'ege-sticker--sky'));
      sky.appendChild(el('span', 'ege-sticker__face'));
      badge.appendChild(sky);
      var mark = el('img', 'ege-tcard__airraid');
      mark.src = EGE.cards.eventOf(card.eventKey).mark;
      mark.alt = '';
      mark.decoding = 'async';
      mark.draggable = false;
      badge.appendChild(mark);
      return badge;
    }
    if (card && card.eventKey === EGE.cards.HALLOWEEN.key) {
      var wrap = el('span', 'ege-tcard__sticker ege-tcard__sticker--pumpkin');
      wrap.setAttribute('aria-hidden', 'true');
      var burst = el('span', 'ege-sticker ege-sticker--purple');
      burst.appendChild(el('span', 'ege-sticker__face'));
      wrap.appendChild(burst);
      var pumpkin = el('img', 'ege-tcard__pumpkin');
      pumpkin.src = 'icon/cards/halloween-pumpkin.webp';
      pumpkin.alt = '';
      pumpkin.decoding = 'async';
      pumpkin.draggable = false;
      wrap.appendChild(pumpkin);
      return wrap;
    }
    var s = el('span', 'ege-sticker ege-sticker--gold ege-tcard__sticker');
    s.setAttribute('aria-hidden', 'true');
    var face = el('span', 'ege-sticker__face');
    var word = el('span', 'ege-sticker__text ege-tcard__stickerword');
    word.appendChild(el('span', null, 'Gold'));
    word.appendChild(el('span', null, 'Rush'));
    face.appendChild(word);
    s.appendChild(face);
    return s;
  }

  /* The count and the New tag, off the corners of any card. */
  function cardTags(node, opts) {
    if (opts.count > 1) {
      /* Three or more of one card can be merged into its holo, and three
         holos into a Holo II: the count says so in holo colours. */
      var count = el('span', 'ege-tcard__count' + (opts.mergeable ? ' ege-tcard__count--merge' : ''),
        '\u00d7' + opts.count);
      if (opts.mergeable) { count.title = 'Three of these make a ' + (opts.mergeable === 2 ? 'Holo II' : 'holo'); }
      node.appendChild(count);
    }
    if (opts.isNew) { node.appendChild(el('span', 'ege-tcard__new', 'New')); }
  }

  /* Whether a card wears its event's sticker: every event card but the
     reward, and the card art of every event since the Gold Rush, whose art
     Sam wants clear of it (2026-10-26). */
  function stickered(card) {
    return Boolean(card.eventKey) && !card.reward &&
      !(card.art && card.eventKey !== EGE.cards.GOLD_RUSH.key);
  }

  /* The classes an event's card wears: ege-tcard--event, and its own,
     ege-tcard--ev-halloween; a Gold Rush card is ege-tcard--gold too, and
     one with a sticker ege-tcard--stickered. */
  function eventClass(card) {
    return (card.eventKey ? ' ege-tcard--event ege-tcard--ev-' + card.eventKey : '') +
      (stickered(card) ? ' ege-tcard--stickered' : '') +
      (card.gold ? ' ege-tcard--gold' : '') + (card.costume ? ' ege-tcard--costume' : '');
  }

  /* A card printed from Sam's own art (the GOLD RUSH, HALLOWEEN and AIR
     RAID cards): the picture is the whole card, border and all. */
  function printedCard(card, opts) {
    var node = el('div', 'ege-tcard ege-tcard--' + card.rarity + ' ege-tcard--print' +
      eventClass(card) + (card.reward ? ' ege-tcard--reward' : ''));
    node.style.setProperty('--rarity', EGE.cards.rarity(card.rarity).color);
    var print = el('img', 'ege-tcard__print');
    print.src = card.print;
    print.alt = '';
    print.loading = 'lazy';
    print.decoding = 'async';
    print.draggable = false;
    node.appendChild(print);
    if (stickered(card)) { node.appendChild(stickerEl(card)); }
    cardTags(node, opts);
    return node;
  }

  /* An event's Iconic card while Sam's art for it is still being drawn
     (the HALLOWEEN and AIR RAID cards had it for a while): its
     name and the event's mark on the Iconic frame. Naming the art in the
     event's `rewardImage` puts his picture here instead. */
  function standCard(card, opts) {
    var node = el('div', 'ege-tcard ege-tcard--' + card.rarity + ' ege-tcard--stand' +
      eventClass(card) + ' ege-tcard--reward');
    node.style.setProperty('--rarity', EGE.cards.rarity(card.rarity).color);
    var face = el('div', 'ege-tcard__face');
    var art = el('div', 'ege-tcard__standart');
    var ev = eventOfCard(card);
    if (ev && ev.mark) {
      var mark = el('img', 'ege-tcard__standmark');
      mark.src = ev.mark;
      mark.alt = '';
      mark.decoding = 'async';
      mark.draggable = false;
      art.appendChild(mark);
    }
    /* The Air Raid's logo says its name already. */
    if (!(ev && ev.markIsName)) { art.appendChild(el('span', 'ege-tcard__standname', card.event)); }
    face.appendChild(art);
    var foot = el('div', 'ege-tcard__foot');
    foot.appendChild(el('span', 'ege-tcard__rarity', EGE.cards.rarity(card.rarity).name));
    foot.appendChild(el('span', 'ege-tcard__when', String(card.season)));
    face.appendChild(foot);
    node.appendChild(face);
    cardTags(node, opts);
    return node;
  }

  /* Who the game was against, 'vs. Ohio State', with the opponent's mark
     after the name, a capital letter high, on a college or NFL card (Sam,
     2026-10-20). A high school has no mark, and one that will not load
     leaves the name alone. */
  function versusEl(className, card) {
    var node = el('div', className, card.versus);
    var tier = card.nfl ? 'nfl' : card.opponent ? EGE.tierFor(card.season, card.player) : 'highSchool';
    var src = tier !== 'highSchool' && EGE.logoFor ? EGE.logoFor(card.opponent, 64) : null;
    if (src) {
      var logo = el('img', 'ege-tcard__opplogo' + (tier === 'nfl' ? ' ege-tcard__opplogo--nfl' : ''));
      logo.src = src;
      logo.alt = '';
      logo.loading = 'lazy';
      logo.decoding = 'async';
      logo.draggable = false;
      logo.addEventListener('error', function () { logo.remove(); });
      node.appendChild(document.createTextNode(' '));
      node.appendChild(logo);
    }
    return node;
  }

  /* An NFL teammate ESPN has no headshot of gets the grey stand-in. */
  var NFL_STANDIN = 'icon/cards/nfl-standin.png';
  function standIn(photo, slug) {
    if (slug) { photo.dataset.nflFace = slug; }
    photo.addEventListener('error', function () {
      if (photo.src.indexOf(NFL_STANDIN) === -1) { photo.src = NFL_STANDIN; }
    });
  }

  /* A 2025 teammate's photo comes after his card is drawn, once the sim's
     rosters are read (EGE.nflCards.faces): every stand-in on the page that
     has one now gets it in place, whatever else is going on. */
  function nflFacesIn() {
    if (!EGE.nflCards) { return; }
    Array.prototype.forEach.call(document.querySelectorAll('img[data-nfl-face]'), function (photo) {
      var p = EGE.nflCards.playerOf(photo.dataset.nflFace);
      if (p && p.espn && photo.src.indexOf(NFL_STANDIN) !== -1) { photo.src = p.headshot; }
    });
  }
  if (EGE.nflCards) { EGE.nflCards.onChange(nflFacesIn); }

  /* --- Sam's card look (2026-12-05) ---------------------------------------

     Every play and performance card, from his sketches: the rarity and its
     diamond top left and the fantasy score and a football top right, the
     picture, then a strip under it (a play's yardage, 'XX-YD TD CATCH', or
     a performance's three numbers), the players on it in circles of their
     team's colour, the two teams' marks (his team's always on the left)
     with the quarter, clock, down and distance or the final score, and his
     serial and the week along the foot. Holo and Holo II wear the same
     foils they always did on the frame, the face and the picture. */

  var FOOTBALL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 12C5 4.6 19 4.6 22.5 12 19 19.4 5 19.4 1.5 12Z" fill="currentColor"/>' +
    '<g class="ege-tcard__laces" fill="none" stroke-width="1.5" stroke-linecap="round"><path d="M8.4 12h7.2M10 10.4v3.2M12 10.4v3.2M14 10.4v3.2"/>' +
    '<path d="M5.2 9.2c.5 1.8.5 3.8 0 5.6M18.8 9.2c-.5 1.8-.5 3.8 0 5.6"/></g></svg>';
  var DIAMOND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="ege-tcard__gemline" d="M12 2 22 12 12 22 2 12Z" stroke-width="2.6" stroke-linejoin="round"/></svg>';

  function svgEl(className, markup) {
    var span = el('span', className);
    span.innerHTML = markup;
    return span;
  }

  function hexRgb(hex) {
    var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)].join(', ') : null;
  }

  /* The sim's key for an NFL team by its name, or null. */
  function nflKeyOf(name) {
    if (!EGE.nfl || !name) { return null; }
    return Object.keys(EGE.nfl.teams).filter(function (k) { return EGE.nfl.teams[k].name === name; })[0] || null;
  }

  /* A team's colour, for the circle behind a face: an NFL team's own, a
     school's colour or the ground the Teams pages put behind its mark. */
  function colourOf(siteKey, nflKey) {
    var key = nflKey || (siteKey && EGE.nfl ? EGE.nfl.keyForSite(siteKey) : null);
    if (key && EGE.nfl.teams[key]) { return EGE.nfl.teams[key].color; }
    var team = siteKey && EGE.teams ? EGE.teams[siteKey] : null;
    return team ? team.color || team.ground || null : null;
  }

  /* A face in its circle of the team's colour at 60% (Sam, 2026-12-05). */
  function faceDot(src, colour, nflSlug) {
    var dot = el('span', 'ege-tcard__dot');
    var rgb = hexRgb(colour);
    if (rgb) { dot.style.background = 'rgba(' + rgb + ', .6)'; }
    var img = el('img');
    img.src = src || NFL_STANDIN;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    standIn(img, nflSlug);
    dot.appendChild(img);
    return dot;
  }

  function whoRow(name, pos, dot) {
    var row = el('div', 'ege-tcard__who');
    row.appendChild(dot);
    var words = el('span', 'ege-tcard__nm', name);
    if (pos) { words.appendChild(el('span', 'ege-tcard__pos', pos)); }
    row.appendChild(words);
    return row;
  }

  /* A team's mark for the cream face, or null. */
  function markEl(src, label) {
    if (!src) { return el('span', 'ege-tcard__mark ege-tcard__mark--name', label || ''); }
    var box = el('span', 'ege-tcard__mark');
    var img = el('img');
    img.src = EGE.logoOnLight ? EGE.logoOnLight(src) : src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.addEventListener('error', function () { img.remove(); box.textContent = label || ''; box.classList.add('ege-tcard__mark--name'); });
    box.appendChild(img);
    return box;
  }

  function ownMark(card) {
    var team = card.team || {};
    return markEl(team.logo || null, team.short || team.school || '');
  }

  function oppMark(card) {
    var tier = card.nfl ? 'nfl' : card.opponent ? EGE.tierFor(card.season, card.player) : 'highSchool';
    var src = tier !== 'highSchool' && EGE.logoFor ? EGE.logoFor(card.opponent, 64) : null;
    var short = String(card.opponent || '').replace(/ (High School|HS)$/, '');
    return markEl(src, short);
  }

  /* The six's touchdown in the sim's scoring plays of its game (2024 on),
     for the passer or receiver and the quarter and clock an older season
     file never wrote down. */
  function scoringMatch(card) {
    var p = card.play;
    if (!p || !p.touchdown || card.nfl || !EGE.nflCards || !EGE.nflCards.scoringFor || card.season < 2024) { return null; }
    var key = EGE.nfl ? EGE.nfl.keyForSite(card.teamKey) : null;
    var list = key ? EGE.nflCards.scoringFor(card.season, card.week, key) : null;
    if (!list) { return null; }
    var name = String(card.player.name).toLowerCase();
    var hits = list.filter(function (s) {
      var td = s.td;
      if (!td || s.team !== key || td.yards !== p.yards) { return false; }
      if (p.kind === 'rush') { return td.how === 'run' && String(td.by).toLowerCase() === name; }
      if (p.kind === 'catch') { return td.how === 'pass' && String(td.by).toLowerCase() === name; }
      if (p.kind === 'pass') { return td.how === 'pass' && String(td.from).toLowerCase() === name; }
      return false;
    });
    var s = hits[0];
    if (!s) { return null; }
    var other = p.kind === 'catch' ? s.td.from : p.kind === 'pass' ? s.td.by : null;
    return { at: { q: s.qtr, c: s.clock, dn: null, tg: null }, with: other ? { name: other, pos: p.kind === 'catch' ? 'QB' : '' } : null };
  }

  /* One of the six by a name as a card has it: 'Paxon Hatch' or 'P. Hatch'. */
  function sixNamed(name) {
    var low = String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
    return (EGE.players || []).filter(function (p) {
      var full = String(p.name).toLowerCase();
      var short = (p.first ? p.first.charAt(0) : full.charAt(0)) + '. ' + full.split(' ').slice(1).join(' ');
      return full === low || short.toLowerCase() === low;
    })[0] || null;
  }

  /* The second player's row: the passer on a catch, the receiver on a
     pass, the defender who took the ball on a turnover, nobody on a run
     (an empty row, so the picture is the same size on every card). */
  function secondRow(card, withWho) {
    var p = card.play;
    if (!withWho || !withWho.name || p.kind === 'rush') { return null; }
    var theirs = p.kind === 'int' || p.kind === 'fumble' || (p.kind === 'interception' && !card.nfl);
    var oppKey = card.oppKey || nflKeyOf(card.opponent);
    var colour = theirs ? colourOf(null, oppKey) : colourOf(card.teamKey, card.simTeam);
    var six = withWho.slug ? EGE.playerBySlug(withWho.slug) : sixNamed(withWho.name);
    /* An NFL player with no id on the card itself (a scoring play names
       only him) takes his face from the box scores or the sim's rosters. */
    var face = !six && !withWho.espn && card.season >= 2024 && EGE.nflCards && EGE.nflCards.faceOf
      ? EGE.nflCards.faceOf(withWho.name, withWho.pos) : null;
    var espn = withWho.espn || (face && face.espn);
    var college = withWho.espn ? withWho.collegePhoto : face && face.collegePhoto;
    var src = six ? six.headshot : espn && EGE.espnHeadshot ? EGE.espnHeadshot(espn, college, 96, 70) : null;
    var pos = withWho.pos || (six && EGE.positionFor ? EGE.positionFor(six, card.season) : '');
    return whoRow(six ? six.name : withWho.name, pos, faceDot(src, colour, face && face.slug));
  }

  function ordinal(n) { return ['', '1st', '2nd', '3rd', '4th'][n] || n + 'th'; }

  /* "Q1 3:41  3rd & 8": the down and distance red on fourth down, the
     quarter and clock red under 20 seconds in the fourth quarter or
     overtime (Sam, 2026-12-05). */
  function situationEl(at) {
    var box = el('span', 'ege-tcard__sit');
    if (!at || !at.q) { return box; }
    var secs = /^(\d+):(\d+)$/.exec(String(at.c || '')) ;
    var left = secs ? Number(secs[1]) * 60 + Number(secs[2]) : null;
    var late = at.q >= 4 && left !== null && left < 20;
    box.appendChild(el('span', late ? 'is-late' : null, (at.q > 4 ? 'OT' : 'Q' + at.q) + (at.c ? ' ' + at.c : '')));
    if (at.dn) { box.appendChild(el('span', at.dn === 4 ? 'is-late' : null, ordinal(at.dn) + ' & ' + at.tg)); }
    return box;
  }

  /* The serials along the foot (Sam, 2026-12-05): a card's own, a holo's
     three, a Holo II's best three and a "+6" for the rest. */
  /* A copy's serial numbers, bottom left: the best one, a holo's best
     three, a Holo II's best three and a "+6" for the six more it holds.
     Only where the caller knows whose copy it is (`opts.serials`). */
  function perCopy(card) { return card.holo2 ? 9 : card.holo ? 3 : 1; }

  function serialsEl(card, opts) {
    var box = el('span', 'ege-tcard__serials');
    box.dataset.card = card.id;
    var list = opts.serials;
    if (!list || !list.length) { return box; }
    var sorted = list.slice().sort(function (a, b) { return a - b; });
    var show = sorted.slice(0, card.holo ? 3 : 1);
    box.appendChild(document.createTextNode(show.map(function (n) { return '#' + n; }).join(' \u00b7 ')));
    if (card.holo2 && sorted.length > 3) { box.appendChild(el('b', 'ege-tcard__more', '+' + (perCopy(card) - 3))); }
    return box;
  }

  /* Fill in the serials on cards already drawn: `pick(card, i)` gives the
     i-th card's numbers. */
  function paintSerials(root, pick) {
    Array.prototype.forEach.call(root.querySelectorAll('.ege-tcard__serials[data-card]'), function (box, i) {
      var card = EGE.cards.byId(box.dataset.card);
      var list = card && pick(card, i);
      if (list && list.length) { box.replaceWith(serialsEl(card, { serials: list })); }
    });
  }

  /* The numbers each card just pulled carries: a row's newest ones, so two
     copies of one card in the same pack show two numbers. */
  function freshSerials(cards, root) {
    var me = EGE.auth.currentPlayer();
    if (!me || !cards.length || !EGE.cardStore.serialsFor) { return; }
    var ids = cards.map(function (c) { return c.id; }).filter(function (id, i, all) { return all.indexOf(id) === i; });
    EGE.cardStore.serialsFor(me.email, ids).then(function (got) {
      Object.keys(got).forEach(function (id) { state.serials[id] = got[id]; });
      var seen = {};
      paintSerials(root, function (card) {
        var list = (got[card.id] || []).slice().sort(function (a, b) { return b - a; });
        var j = seen[card.id] = (seen[card.id] === undefined ? 0 : seen[card.id] + 1);
        var per = perCopy(card);
        return list.slice(j * per, (j + 1) * per);
      });
    });
  }

  function cardFace(card, opts) {
    var r = EGE.cards.rarity(card.rarity);
    var team = card.team || {};
    var play = card.kind === 'play' ? card.play : null;

    var node = el('div', 'ege-tcard ege-tcard--v2 ege-tcard--' + card.rarity + ' ege-tcard--' + card.kind +
      (card.holo ? ' ege-tcard--holo' : '') + (card.holo2 ? ' ege-tcard--holo2' : '') + eventClass(card) +
      (card.art ? ' ege-tcard--cut' : '') + (card.nfl ? ' ege-tcard--nfl' : ''));
    node.style.setProperty('--rarity', r.color);
    node.style.setProperty('--ground', team.ground || '#2f4a2b');

    var face = el('div', 'ege-tcard__face');

    var top = el('div', 'ege-tcard__hdr');
    var rar = el('span', 'ege-tcard__rar', r.name);
    rar.appendChild(svgEl('ege-tcard__gem', DIAMOND_SVG));
    top.appendChild(rar);
    var pts = el('span', 'ege-tcard__pts');
    pts.appendChild(el('b', null, points(card.points)));
    pts.appendChild(svgEl('ege-tcard__ball', FOOTBALL_SVG));
    top.appendChild(pts);
    face.appendChild(top);

    var shot = el('div', 'ege-tcard__shot');
    var art = el('div', 'ege-tcard__art');
    var photo = el('img', 'ege-tcard__photo');
    photo.src = card.art ? card.art.photo : card.costume || card.player.headshot;
    photo.alt = '';
    photo.loading = 'lazy';
    photo.decoding = 'async';
    if (card.nfl) { standIn(photo, card.slug); }
    if (card.art) {
      var cut = el('div', 'ege-tcard__cut');
      cut.style.setProperty('--rise', card.art.rise);
      cut.style.setProperty('--cut', 'url("' + new URL(card.art.photo, document.baseURI).href + '")');
      cut.appendChild(photo);
      art.appendChild(cut);
    } else {
      art.appendChild(photo);
    }
    if (stickered(card)) { art.appendChild(stickerEl(card)); }
    shot.appendChild(art);

    if (play) {
      var banner = card.banner || EGE.cards.playBanner(play);
      var strip = el('div', 'ege-tcard__banner');
      strip.appendChild(el('b', null, banner.big));
      if (banner.small) { strip.appendChild(el('span', banner.gap ? 'is-apart' : null, banner.small)); }
      shot.appendChild(strip);
    } else {
      var stats = el('div', 'ege-tcard__stats');
      (card.stats3 || []).forEach(function (st) {
        var cell = el('div', 'ege-tcard__stat');
        cell.appendChild(el('b', null, String(st[0])));
        cell.appendChild(el('span', null, st[1]));
        stats.appendChild(cell);
      });
      shot.appendChild(stats);
    }
    face.appendChild(shot);

    var rows = el('div', 'ege-tcard__rows');
    var ownColour = colourOf(card.teamKey, card.simTeam);
    rows.appendChild(whoRow(card.player.name, card.position,
      faceDot(card.costume || card.player.headshot, ownColour, card.nfl ? card.slug : null)));

    var result = card.game && card.game.result;
    if (play) {
      var found = (!play.with || !play.at) ? scoringMatch(card) : null;
      var withWho = play.with || (found && found.with);
      var at = play.at || (found && found.at);
      rows.appendChild(secondRow(card, withWho) || el('div', 'ege-tcard__who ege-tcard__who--empty'));
      var game = el('div', 'ege-tcard__game');
      game.appendChild(ownMark(card));
      game.appendChild(el('span', 'ege-tcard__vs', 'vs.'));
      game.appendChild(oppMark(card));
      game.appendChild(situationEl(at));
      rows.appendChild(game);
    } else {
      var fin = el('div', 'ege-tcard__final');
      fin.appendChild(ownMark(card));
      if (result) { fin.appendChild(el('span', 'ege-tcard__tally', String(result.teamScore))); }
      fin.appendChild(el('span', 'ege-tcard__dash', '–'));
      fin.appendChild(oppMark(card));
      if (result) { fin.appendChild(el('span', 'ege-tcard__tally', String(result.opponentScore))); }
      if (result) {
        var tag = el('span', 'ege-tcard__fin', 'FINAL' + (card.game.overtime ? ' OT' : ''));
        var won = result.teamScore > result.opponentScore;
        var tied = result.teamScore === result.opponentScore;
        tag.appendChild(el('b', 'ege-tcard__wl ' + (won ? 'is-w' : tied ? 'is-t' : 'is-l'), won ? 'W' : tied ? 'T' : 'L'));
        fin.appendChild(tag);
      }
      rows.appendChild(fin);
    }
    face.appendChild(rows);

    var foot = el('div', 'ege-tcard__base');
    foot.appendChild(serialsEl(card, opts));
    foot.appendChild(el('span', 'ege-tcard__when',
      card.event ? card.event + ' · ' + card.season : 'WK' + card.week + ' · ' + card.season));
    face.appendChild(foot);

    node.appendChild(face);
    cardTags(node, opts);
    return node;
  }

  /* A card's face. Sized by whatever holds it: every measurement inside is
     in container units, so the same card is a thumbnail in the binder and a
     hand-sized thing in a pack. */
  function cardEl(card, options) {
    var opts = options || {};
    if (card.print) { return printedCard(card, opts); }
    if (card.stand) { return standCard(card, opts); }
    if (card.kind === 'play' || card.kind === 'performance') { return cardFace(card, opts); }
    var r = EGE.cards.rarity(card.rarity);
    var team = card.team || {};

    var node = el('div', 'ege-tcard ege-tcard--' + card.rarity + ' ege-tcard--' + card.kind +
      (card.holo ? ' ege-tcard--holo' : '') + (card.holo2 ? ' ege-tcard--holo2' : '') + eventClass(card) +
      (card.art ? ' ege-tcard--cut' : '') + (card.nfl ? ' ege-tcard--nfl' : ''));
    node.style.setProperty('--rarity', r.color);
    node.style.setProperty('--ground', team.ground || '#2f4a2b');

    var face = el('div', 'ege-tcard__face');

    var top = el('div', 'ege-tcard__top');
    top.appendChild(el('span', 'ege-tcard__kind', card.kind === 'play' ? 'Play' : 'Performance'));
    var score = el('span', 'ege-tcard__score');
    score.appendChild(el('span', 'ege-tcard__points', points(card.points)));
    score.appendChild(el('span', 'ege-tcard__fpts', 'FPTS'));
    top.appendChild(score);
    face.appendChild(top);

    var art = el('div', 'ege-tcard__art');
    var photo = el('img', 'ege-tcard__photo');
    /* A costume card has the costume headshot (Sam, 2026-10-26). */
    photo.src = card.art ? card.art.photo : card.costume || card.player.headshot;
    photo.alt = '';
    photo.loading = 'lazy';
    photo.decoding = 'async';
    if (card.nfl) { standIn(photo, card.slug); }
    if (card.art) {
      /* A card-art card: Sam's photo of the game, its helmet standing up
         out of the picture over the strip and the score, and no logo, as
         he drew it. */
      var cut = el('div', 'ege-tcard__cut');
      cut.style.setProperty('--rise', card.art.rise);
      /* The photo again, as the mask a holo's rainbow is cut to: a whole
         address, since a relative one in a custom property is not read
         from the page's folder in every browser. */
      cut.style.setProperty('--cut', 'url("' + new URL(card.art.photo, document.baseURI).href + '")');
      cut.appendChild(photo);
      art.appendChild(cut);
    } else {
      art.appendChild(photo);
    }

    if (team.logo && !card.art) {
      var logo = el('img', 'ege-tcard__logo' + (team.whiteMark ? ' ege-tcard__logo--white' : ''));
      logo.src = team.logo;
      logo.alt = '';
      logo.loading = 'lazy';
      logo.addEventListener('error', function () { logo.remove(); });
      art.appendChild(logo);
    }

    /* An event's card wears its sticker in the corner the logo leaves
       free, under the score; a holo says so there too, under the sticker
       on an event's holo. A Holo II's seal has its II on a chip of its
       own. */
    if (stickered(card)) { art.appendChild(stickerEl(card)); }
    if (card.holo2) {
      var seal = el('span', 'ege-tcard__holo ege-tcard__holo--2', 'Holo');
      seal.appendChild(el('b', 'ege-tcard__holonum', 'II'));
      art.appendChild(seal);
    } else if (card.holo) {
      art.appendChild(el('span', 'ege-tcard__holo', 'Holo'));
    }

    if (card.kind === 'play') {
      var big = el('div', 'ege-tcard__yards');
      if (card.play.kind === 'interception') {
        big.appendChild(el('b', null, 'INT'));
      } else if (card.play.big) {
        /* An NFL teammate's kick or punt return: KR TD, PR TD. */
        big.appendChild(el('b', null, card.play.big.text));
        big.appendChild(el('small', null, card.play.big.unit));
      } else {
        big.appendChild(el('b', null, String(card.play.yards)));
        var unit = el('small', null, 'YD' + (card.play.touchdown ? ' TD' : ''));
        /* A game-winning or game-icing touchdown says so on a line of its
           own under YD TD, the two lines beside the number (Sam,
           2026-10-20). */
        if (card.play.clutch) {
          big.classList.add('ege-tcard__yards--clutch');
          var stack = el('span', 'ege-tcard__unit');
          stack.appendChild(unit);
          stack.appendChild(el('small', 'ege-tcard__clutch', card.play.clutch));
          unit = stack;
        }
        big.appendChild(unit);
      }
      art.appendChild(big);
    } else if (card.big) {
      /* A performance prints its yards and its touchdowns as big as a play
         prints its yardage. */
      var stats = el('div', 'ege-tcard__yards ege-tcard__yards--game');
      stats.appendChild(el('b', null, String(card.big.yards)));
      stats.appendChild(el('small', null, card.big.unit || 'YDS'));
      if (card.big.td) {
        stats.appendChild(el('b', null, String(card.big.td)));
        stats.appendChild(el('small', null, card.big.tdUnit || 'TD'));
      }
      art.appendChild(stats);
    }
    face.appendChild(art);

    var plate = el('div', 'ege-tcard__plate');
    plate.appendChild(el('div', 'ege-tcard__name', card.player.name));
    plate.appendChild(el('div', 'ege-tcard__meta',
      [card.position, team.school].filter(Boolean).join(' \u00b7 ')));
    face.appendChild(plate);

    var body = el('div', 'ege-tcard__body');
    if (card.kind === 'play') {
      body.appendChild(el('div', 'ege-tcard__headline', card.headline));
      body.appendChild(versusEl('ege-tcard__line', card));
    } else {
      body.appendChild(versusEl('ege-tcard__headline', card));
      body.appendChild(el('div', 'ege-tcard__line', card.line));
    }
    face.appendChild(body);

    var foot = el('div', 'ege-tcard__foot');
    foot.appendChild(el('span', 'ege-tcard__rarity', r.name + (card.holo2 ? ' Holo II' : card.holo ? ' Holo' : '')));
    foot.appendChild(el('span', 'ege-tcard__when',
      (card.event ? card.event : 'Wk ' + card.week) + ' \u00b7 ' + card.season));
    face.appendChild(foot);

    node.appendChild(face);
    cardTags(node, opts);
    return node;
  }

  /* The back every card shares, for the moment before it is turned over;
     a Gold Rush card's is gold (Sam, 2026-10-16), a Halloween card's is
     purple and orange and says Trick or Treat (Sam, 2026-10-26), and an Air
     Raid card's is clouds on a blue sky in a silver frame, with Sam's AIR
     RAID logo under the ball (Sam, 2026-11-06). A DUOZ card's is a comic
     page: red with halftone dots in a yellow frame, a blue ball, and Sam's
     DUOZ logo under it (Sam, 2026-11-23). */
  function backEl(card) {
    var spooky = Boolean(card && card.eventKey === EGE.cards.HALLOWEEN.key);
    var air = Boolean(card && card.eventKey === EGE.cards.AIR_RAID.key);
    var duoz = Boolean(card && card.eventKey === EGE.cards.DUOZ.key);
    var node = el('div', 'ege-tcard ege-tcard--back' + (card && card.gold ? ' ege-tcard--backgold' : '') +
      (spooky ? ' ege-tcard--backhalloween' : '') + (air ? ' ege-tcard--backairraid' : '') +
      (duoz ? ' ege-tcard--backduoz' : ''));
    var face = el('div', 'ege-tcard__face');
    face.appendChild(el('span', 'ege-tcard__backmark'));
    if (air || duoz) {
      var logo = el('img', 'ege-tcard__backlogo');
      logo.src = EGE.cards.eventOf(card.eventKey).mark;
      logo.alt = '';
      logo.decoding = 'async';
      logo.draggable = false;
      face.appendChild(logo);
      node.appendChild(face);
      return node;
    }
    var word = el('span', 'ege-tcard__backword');
    word.appendChild(document.createTextNode(spooky ? 'Trick or ' : 'EGE '));
    word.appendChild(el('em', null, spooky ? 'Treat' : 'Football'));
    face.appendChild(word);
    node.appendChild(face);
    return node;
  }

  /* --- packs ------------------------------------------------------------ */

  /* A pack's front, after a Panini Prizm pack: a dark brand bar, the
     prizm (a burst of fine rays that catches the light), the season's
     player cut out over it when it has one (EGE.cards.packCover), the
     pack's name in chrome, and a foot band with the count and the year. */
  function packArt(pack) {
    var cover = EGE.cards.packCover(pack);
    var year = pack.season || (pack.seasonOnly ? EGE.currentSeason : null) || (pack.game ? pack.game.season : null) ||
      pack.year || null;
    /* A Player or Team Pack's key has its player or team in it. */
    var kind = pack.season ? 'year' : pack.focus ? (pack.focus.team ? 'teampack' : 'playerpack') : pack.key;
    var art = el('div', 'ege-pack ege-pack--' + kind +
      (cover ? ' ege-pack--' + cover.theme : '') + (cover && cover.image ? ' ege-pack--cover' : ''));
    /* A Game Pack is printed in its two teams' colours (data/game-packs.js). */
    if (cover && cover.colors) {
      Object.keys(cover.colors).forEach(function (k) { art.style.setProperty('--' + k, cover.colors[k]); });
    }
    /* Every pack's shimmer and glow keep time with the clock, so redrawing
       the packs (a new balance, the Season Pack's arrows) carries on where
       they were instead of starting them all over at once. */
    var now = Date.now();
    art.style.setProperty('--phase', -(now % 9000) + 'ms');
    art.style.setProperty('--glow-phase', -(now % 3200) + 'ms');
    art.appendChild(el('span', 'ege-pack__top'));

    var body = el('span', 'ege-pack__body');
    /* The team's logo goes under the prizm, so the rays run across it as
       if it were printed in the foil. */
    if (cover && cover.logo) {
      var logo = el('img', 'ege-pack__logo');
      logo.src = cover.logo;
      logo.alt = '';
      logo.decoding = 'async';
      logo.draggable = false;
      logo.addEventListener('error', function () { logo.remove(); });
      body.appendChild(logo);
    }
    body.appendChild(el('span', 'ege-pack__prizm'));
    /* A Game Pack's two teams, the visitors' mark behind the home side's
       (Sam, 2026-11-06). */
    if (cover && cover.teams) {
      var pair = el('span', 'ege-pack__teams');
      cover.teams.forEach(function (key, i) {
        var src = EGE.nfl && EGE.nfl.logo(key);
        if (!src) { return; }
        var mark = el('img', 'ege-pack__team ege-pack__team--' + (i ? 'home' : 'away'));
        mark.src = src;
        mark.alt = '';
        mark.decoding = 'async';
        mark.draggable = false;
        mark.addEventListener('error', function () { mark.remove(); });
        pair.appendChild(mark);
      });
      body.appendChild(pair);
    }
    /* A Player or Team Pack's circle in the middle: his face, cropped
       round, or the team's mark, on the team's colour. */
    if (cover && cover.badge) {
      var badge = el('span', 'ege-pack__badge' + (cover.badge.face ? ' ege-pack__badge--face' : ''));
      var pic = el('img');
      pic.src = cover.badge.src;
      pic.alt = '';
      pic.decoding = 'async';
      pic.draggable = false;
      pic.addEventListener('error', function () { pic.remove(); });
      badge.appendChild(pic);
      body.appendChild(badge);
    }
    if (cover && cover.image) {
      var photo = el('img', 'ege-pack__player');
      photo.src = cover.image;
      if (cover.zoom) { photo.style.setProperty('--zoom', cover.zoom); }
      if (cover.drop) { photo.style.setProperty('--drop', cover.drop + '%'); }
      photo.alt = '';
      photo.decoding = 'async';
      photo.draggable = false;
      /* A picture that will not load leaves the plain pack, not a hole. */
      photo.addEventListener('error', function () {
        photo.remove();
        art.classList.remove('ege-pack--cover');
      });
      body.appendChild(photo);
    }

    var brand = el('span', 'ege-pack__brand');
    brand.appendChild(el('b', null, 'EGE'));
    brand.appendChild(document.createTextNode(' Football'));
    body.appendChild(brand);

    /* An event's own logo in place of the name in chrome, where it has
       one (the Air Raid's). */
    if (cover && cover.wordmark) {
      var word = el('img', 'ege-pack__wordmark');
      word.src = cover.wordmark;
      word.alt = pack.name;
      word.decoding = 'async';
      word.draggable = false;
      body.appendChild(word);
    } else {
      body.appendChild(el('span', 'ege-pack__name',
        pack.season ? 'Season' : pack.name.replace(/ Pack$/, '')));
    }

    var foot = el('span', 'ege-pack__foot');
    foot.appendChild(el('span', 'ege-pack__count', pack.size + ' cards'));
    if (year) { foot.appendChild(el('span', 'ege-pack__year', String(year))); }
    body.appendChild(foot);

    art.appendChild(body);
    art.appendChild(el('span', 'ege-pack__bottom'));
    return art;
  }

  /* The live Season Pack, then one for each season before it, newest
     first. They share one tile and the arrows step through them. */
  function seasonPacks() {
    return EGE.cards.PACKS.filter(function (p) {
      return p.seasonOnly || p.season;
    }).sort(function (a, b) {
      return (b.season || EGE.currentSeason) - (a.season || EGE.currentSeason);
    });
  }

  /* The arrow either side of the Season Pack's Buy button: to the year
     before or the year after. */
  function seasonArrow(list, to, label, name) {
    var b = el('button', 'fb-btn ege-packtile__arrow');
    b.appendChild(EGE.icon(name));
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.disabled = to < 0 || to >= list.length;
    if (!b.disabled) { b.title = list[to].name; }
    /* Only the Season Pack's tile is swapped: redrawing every pack would
       start every pack's shimmer over and make the row flicker. */
    b.addEventListener('click', function () {
      state.seasonPack = list[to].key;
      var tile = b.closest('.ege-packtile');
      var next = packTile(EGE.cards.pack('season'));
      tile.parentNode.replaceChild(next, tile);
      var same = next.querySelector('[aria-label="' + label + '"]');
      (same && !same.disabled ? same : next.querySelector('.ege-packtile__buy')).focus({ preventScroll: true });
    });
    return b;
  }

  /* For a pack held to so many a day (perDay): null while there are
     more to open, else when the next one can be (ms): 7:00 AM Central,
     when the day turns over with the Daily Spin's (EGE.cards.cardDay). */
  function packWait(pack) {
    if (!pack.perDay) { return null; }
    var day = EGE.cards.cardDay();
    var key = pack.dayKey || pack.key;
    var times = (state.opened[key] || []).filter(function (t) { return t >= day.start; });
    state.opened[key] = times;
    return times.length < pack.perDay ? null : day.end;
  }

  function clockText(ms) {
    return new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }

  /* Each pack top to bottom, centred: the pack, its name, what is in it,
     and the Buy button, with the Season Pack's year arrows either side. */
  function packTile(pack) {
    var seasons = seasonPacks();
    var at = Math.max(0, seasons.map(function (p) { return p.key; }).indexOf(state.seasonPack));
    var stepping = pack.seasonOnly && seasons.length > 1;
    if (stepping) { pack = seasons[at]; }

    var tile = el('div', 'ege-packtile' + (pack.event ? ' ege-packtile--event ege-packtile--' + pack.event : ''));
    tile.appendChild(packArt(pack));
    tile.appendChild(el('h4', 'ege-item__name', pack.name));
    /* An event's pack says how long it has left, kept up to the minute by
       tickEvent. */
    var row0 = pack.event ? state.events[pack.event] : null;
    if (row0 && row0.ends_at) {
      var ends = el('p', 'ege-packtile__ends', endsText(row0.ends_at));
      ends.dataset.ends = row0.ends_at;
      tile.appendChild(ends);
    }
    tile.appendChild(el('p', 'ege-item__text', pack.blurb));

    var pool = EGE.cards.pullable(pack.key);
    var buy = el('button', 'fb-btn fb-btn--primary ege-packtile__buy');
    buy.type = 'button';
    /* One piece of text, so the button's gap only opens before the price;
       "& Rip" goes when the tile is narrow (site.css). */
    var label = el('span');
    label.appendChild(document.createTextNode('Buy'));
    label.appendChild(el('span', 'ege-packtile__rip', ' & Rip'));
    label.appendChild(document.createTextNode(' \u00b7 '));
    buy.appendChild(label);
    buy.appendChild(price(pack.diamonds));

    var why = null;
    if (pool.length < pack.size) {
      why = pack.seasonOnly
        ? 'Opens once the first week of ' + EGE.currentSeason + ' is out.'
        : 'Opens once there are games out to put in it.';
    } else if (packWait(pack)) {
      why = pack.perDay + ' opened today. More at ' + clockText(packWait(pack)) + '.';
    } else if (state.diamonds !== null && state.diamonds < pack.diamonds) {
      why = 'Not enough diamonds yet.';
    }
    buy.disabled = Boolean(why) || !state.loaded;
    if (why) { tile.appendChild(el('p', 'ege-item__blocked', why)); }
    buy.addEventListener('click', function () { buyPack(pack, buy); });

    var row = el('div', 'ege-packtile__row');
    if (stepping) { row.appendChild(seasonArrow(seasons, at + 1, 'Previous year', 'prev')); }
    row.appendChild(buy);
    if (stepping) { row.appendChild(seasonArrow(seasons, at - 1, 'Next year', 'next')); }
    tile.appendChild(row);
    return tile;
  }

  function renderPacks() {
    var holder = byId('cardPacks');
    holder.innerHTML = '';

    /* A Game Pack won first, each until it is opened. */
    state.gamePacks.forEach(function (row) { holder.appendChild(gamePackTile(row)); });
    shopBadge();

    /* An event's pack first, each only while its event is on. */
    EGE.cards.PACKS.forEach(function (pack) {
      if (pack.event && packOpen(pack)) { holder.appendChild(packTile(pack)); }
    });
    EGE.cards.PACKS.forEach(function (pack) {
      if (pack.season || pack.event) { return; }
      holder.appendChild(packTile(pack));
    });

    renderSwap();
  }

  /* --- Game Packs -----------------------------------------------------------

     Won on a live game's bets (data/game-packs.js): free, one tile each,
     in front of the packs for sale until it is opened. Its cards are the
     game's, so it waits for the game's week to be out. */

  /* Why a Game Pack cannot be opened yet, or null. */
  function gamePackWait(row) {
    if (!EGE.isPublished(row.season, row.week)) {
      return 'Opens once ' + (row.week >= 19 ? 'its week' : 'week ' + row.week) + ' is out.';
    }
    return null;
  }

  function gamePackTile(row) {
    var pack = EGE.gamePacks.pack(row);
    var tile = el('div', 'ege-packtile ege-packtile--game');
    tile.style.setProperty('--away', pack.cover.colors.away);
    tile.style.setProperty('--home', pack.cover.colors.home);
    tile.appendChild(packArt(pack));
    tile.appendChild(el('h4', 'ege-item__name', pack.name));
    tile.appendChild(el('p', 'ege-packtile__ends', pack.title));
    tile.appendChild(el('p', 'ege-item__text', pack.blurb));

    var open = el('button', 'fb-btn fb-btn--primary ege-packtile__buy');
    open.type = 'button';
    var label = el('span');
    label.appendChild(document.createTextNode('Claim'));
    label.appendChild(el('span', 'ege-packtile__rip', ' & Rip'));
    open.appendChild(label);
    var why = gamePackWait(row);
    open.disabled = Boolean(why) || !state.loaded;
    if (why) { tile.appendChild(el('p', 'ege-item__blocked', why)); }
    open.addEventListener('click', function () { claimGamePack(row, open); });

    var foot = el('div', 'ege-packtile__row');
    foot.appendChild(open);
    tile.appendChild(foot);
    return tile;
  }

  /* How many Game Packs can be opened now. */
  function gamePacksReady() {
    return state.gamePacks.filter(function (row) { return !gamePackWait(row); }).length;
  }

  /* The count on the Shop button: the day's spin when it is ready, and
     every Game Pack that can be opened. */
  var spinReady = 0;
  function shopBadge() {
    tabBadge('tabShopBadge', state.loaded ? spinReady + gamePacksReady() : 0);
  }

  /* The sealed Game Pack in front of the player, its cards rolled once the
     game's NFL cards are in (they come on their own time): torn open, it
     is theirs (open_game_pack), and closing it sealed leaves it in the
     Shop. */
  function claimGamePack(row, button) {
    say('', false);
    var why = gamePackWait(row);
    if (why) { say(why, true); return; }
    if (button) { button.disabled = true; }
    var player = state.player;
    EGE.cardStore.loadNflCards().then(function () {
      if (state.player !== player) { return; }
      if (button) { button.disabled = false; }
      /* Not on the six's cards alone because the teammates' did not come
         through: the pack waits for them. */
      var mates = EGE.gamePacks.cardsOf(row).some(function (c) { return c.nfl; });
      var cards = mates ? EGE.gamePacks.roll(row) : [];
      if (cards.length !== EGE.gamePacks.SIZE) {
        say('That game’s cards could not be read. Try again in a moment.', true);
        return;
      }
      var pack = EGE.gamePacks.pack(row);
      var seen = Object.assign({}, state.owned);
      var isNew = cards.map(function (card) {
        var first = !seen[card.id];
        seen[card.id] = (seen[card.id] || 0) + 1;
        return first;
      });
      var paid = false;
      openRip({
        pack: pack, cards: cards, isNew: isNew, sellable: true, free: true,
        title: pack.name + ' \u00b7 ' + pack.title,
        pay: function () {
          return EGE.cardStore.openGamePack(row, cards).then(function (res) {
            if (!res.ok) { return res; }
            paid = true;
            state.hold = true;
            state.gamePacks = state.gamePacks.filter(function (one) { return one.id !== row.id; });
            renderPacks();
            return res;
          });
        },
        onClose: function () { if (paid) { reveal(cards, isNew); } }
      });
    });
  }

  /* --- swapping credits for diamonds -------------------------------------

     One way only, at EGE.economy.DIAMONDS_PER_CREDIT. buy_diamonds in
     supabase/schema.sql takes the credits and adds the diamonds in one go,
     and charges the rate itself. */

  function swapAmount() {
    var n = Math.floor(Number(byId('swapCredits').value));
    return n > 0 ? n : 0;
  }

  function renderSwap() {
    var rate = EGE.economy.DIAMONDS_PER_CREDIT;
    var spend = swapAmount();
    byId('swapRate').textContent = rate;

    var button = byId('swapBuy');
    button.innerHTML = '';
    button.appendChild(document.createTextNode('Get '));
    button.appendChild(price(spend * rate));
    button.disabled = !state.loaded || !spend || state.credits === null || state.credits < spend;

  }

  function buySwap() {
    var spend = swapAmount();
    var button = byId('swapBuy');
    if (!spend) { return; }
    button.disabled = true;
    say('', false);

    EGE.wallet.buyDiamonds(spend).then(function (res) {
      if (!res.ok) {
        say(res.message, true);
        renderSwap();
        return;
      }
      walletChanged(res.credits, res.diamonds);
      renderPacks();
    });
  }

  /* Puts a sealed pack in front of the player. Its cards are rolled now
     but nothing is paid until it is torn open (tearOpen pays through
     `pay`); closing it sealed costs nothing and hands nothing over. */
  function buyPack(pack, button, offer) {
    say('', false);
    if (!packOpen(pack)) {
      say('The ' + EGE.cards.eventOf(pack.event).name + ' is over, and its pack with it.', true);
      renderPacks();
      return;
    }
    if (packWait(pack)) {
      say(pack.perDay + ' ' + pack.name + 's opened today. More at ' + clockText(packWait(pack)) + '.', true);
      return;
    }
    if (state.diamonds !== null && state.diamonds < pack.diamonds) {
      say('Not enough diamonds for a ' + pack.name + '.', true);
      return;
    }
    var cards = EGE.cards.rollPack(pack.key);
    if (cards.length !== pack.size) {
      say('Not enough cards are out yet to fill a ' + pack.name + '.', true);
      return;
    }

    /* New is the first of a card ever, so a pack with two of something
       new calls only the first one new. */
    var seen = Object.assign({}, state.owned);
    var isNew = cards.map(function (card) {
      var first = !seen[card.id];
      seen[card.id] = (seen[card.id] || 0) + 1;
      return first;
    });
    var paid = false;

    openRip({
      pack: pack, cards: cards, isNew: isNew, sellable: true, offer: Boolean(offer),
      title: pack.focus ? pack.title : null,
      pay: function () {
        return EGE.cardStore.openPack(pack.key, cards).then(function (res) {
          if (!res.ok) { return res; }
          /* The cards are the player's now, but the collection, the
             library and the counts stay as they were until the pack is
             put away -- otherwise they give the pack away before a card
             is turned over. */
          paid = true;
          state.hold = true;
          if (pack.perDay) {
            var dayKey = pack.dayKey || pack.key;
            (state.opened[dayKey] = state.opened[dayKey] || []).push(Date.now());
          }
          walletChanged(null, res.diamonds);
          renderPacks();
          return res;
        });
      },
      onClose: function () { if (paid) { reveal(cards, isNew); } }
    });
  }

  /* Whether another of a pack can be filled now. A Player or Team Pack
     needs only one play out (data/player-packs.js); its cards repeat. */
  function fillable(pack) {
    if (pack.focus) { return Boolean(EGE.playerPacks && EGE.playerPacks.ready(pack)); }
    return EGE.cards.pullable(pack.key).length >= pack.size;
  }

  /* The button under a Season Card or a Team Card that buys its Player or
     Team Pack (Sam, 2026-12-01, his Streamline icon): the sealed pack with
     Buy & Rip under it. Short of diamonds, or past the day's Player Packs,
     it is the sealed pack with why under it and nothing to press. */
  function packButton(pack) {
    var b = iconButton('ege-pcard__pack', 'card-add', pack.name + ' \u00b7 ' + pack.diamonds + ' diamonds');
    var ready = fillable(pack);
    b.disabled = !state.loaded || !ready;
    if (!ready) {
      b.title = pack.focus.team ? 'No ' + pack.title + ' plays out yet'
        : 'No plays of ' + pack.title.replace(/ \d{4}$/, '') + ' from ' + pack.focus.season + ' yet';
    }
    b.addEventListener('click', function () {
      var wait = packWait(pack);
      var why = wait ? pack.perDay + ' ' + pack.name + 's opened today. More at ' + clockText(wait) + '.'
        : state.diamonds !== null && state.diamonds < pack.diamonds ? 'Not enough diamonds for a ' + pack.name + '.'
        : null;
      if (why) {
        openRip({ pack: pack, cards: [], isNew: [], offer: true, blocked: why, title: pack.title });
        return;
      }
      buyPack(pack, b, true);
    });
    return b;
  }

  /* --- ripping one open ------------------------------------------------- */

  var rip = null;

  function closeRip() {
    if (!rip) { return; }
    /* Not while a pack is being paid for: the answer decides whether it
       was bought at all. */
    if (rip.node.querySelector('.ege-rip__pack.is-paying')) { return; }
    closeSharePop();
    rip.node.hidden = true;
    rip.node.innerHTML = '';
    delete rip.node.dataset.fx;
    if (EGE.sounds) { EGE.sounds.hush(); }
    document.documentElement.classList.remove('ege-noscroll');
    var back = rip.returnTo;
    var after = rip.onClose;
    rip = null;
    if (back && back.focus) { back.focus(); }
    if (after) { after(); }
  }

  /* The pack is put away: what was in it goes into the collection. Read
     back from the server rather than added on here, so nothing is counted
     twice if the page was refreshed while the pack was open. */
  function reveal(cards, isNew) {
    cards.forEach(function (card, i) { if (isNew[i]) { state.fresh[card.id] = true; } });
    state.hold = false;
    refresh();
  }

  /* --- the big pulls ------------------------------------------------------

     Legendary and up hold back before they turn over: the card lifts,
     shakes and glows in its colour, then turns in a burst of light. The
     rarer, the longer -- `BUILDUP` is how long it holds back, `SHOW` how
     long the burst after it runs. Mystic adds sparks and a flash of gold;
     Iconic dims everything else, fills the screen with its colours and
     puts ICONIC across the top, the longest of the three. None of it runs
     with reduced motion: the card just turns. */
  var BUILDUP = { legendary: 900, mystic: 1700, iconic: 2800 };
  var SHOW = { legendary: 1600, mystic: 2400, iconic: 3600 };
  var SPARKS = { legendary: 8, mystic: 16, iconic: 32 };
  var RINGS = { legendary: 1, mystic: 1, iconic: 2 };

  function isBig(flip) { return Boolean(BUILDUP[flip.dataset.rarity]); }

  /* Runs `then` after `ms`, unless the overlay it belongs to has gone. */
  function later(ms, then) {
    var mine = rip;
    window.setTimeout(function () { if (rip && rip === mine) { then(); } }, ms);
  }

  function flipCard(flip) {
    if (flip.classList.contains('is-flipped') || flip.classList.contains('is-charging')) { return; }
    if (!isBig(flip) || reducedMotion()) { turnOver(flip); return; }

    var rarity = flip.dataset.rarity;
    flip.style.setProperty('--charge', BUILDUP[rarity] + 'ms');
    flip.style.setProperty('--show', SHOW[rarity] + 'ms');
    flip.classList.add('is-charging', 'is-big');
    if (EGE.sounds) { EGE.sounds.play(rarity + '-build'); }
    if (rarity !== 'legendary') { rip.node.dataset.fx = rarity; }
    if (rarity === 'iconic') { flip.appendChild(rays(flip)); }
    later(BUILDUP[rarity], function () {
      flip.classList.remove('is-charging');
      turnOver(flip);
      burst(flip);
    });
  }

  function turnOver(flip) {
    flip.classList.add('is-flipped');
    if (EGE.sounds) {
      EGE.sounds.play('flip');
      /* With reduced motion there was no build, but it still lands big. */
      if (isBig(flip)) { EGE.sounds.play(flip.dataset.rarity + '-reveal'); }
    }
    flip.setAttribute('aria-label', flip.dataset.label);
    var left = rip.node.querySelectorAll('.ege-flip:not(.is-flipped)').length;
    if (!left) { finishRip(); }
  }

  function rays(flip) {
    var back = flip.querySelector('.ege-flip__fx');
    if (back) { return back; }
    back = el('span', 'ege-flip__fx');
    back.setAttribute('aria-hidden', 'true');
    back.appendChild(el('span', 'ege-flip__rays'));
    return back;
  }

  /* The burst as the card turns: rays turning behind it, a ring going out,
     sparks flying off it, and for Mystic and Iconic a flash over everything.
     Taken away again once it has run, so nothing keeps animating. */
  function burst(flip) {
    var rarity = flip.dataset.rarity;
    var back = rays(flip);
    for (var r = 0; r < RINGS[rarity]; r += 1) {
      var ring = el('span', 'ege-flip__ring');
      ring.style.animationDelay = (r * 260) + 'ms';
      back.appendChild(ring);
    }
    flip.appendChild(back);

    var sparks = el('span', 'ege-flip__sparks');
    sparks.setAttribute('aria-hidden', 'true');
    var count = SPARKS[rarity];
    var reach = flip.offsetWidth || 180;
    for (var i = 0; i < count; i += 1) {
      var spark = el('span', 'ege-flip__spark');
      spark.style.setProperty('--a', Math.round(i * 360 / count + Math.random() * 10) + 'deg');
      spark.style.setProperty('--d', Math.round(reach * (0.55 + Math.random() * (rarity === 'iconic' ? 0.9 : 0.5))) + 'px');
      spark.style.setProperty('--t', Math.round(Math.random() * (rarity === 'iconic' ? 700 : 260)) + 'ms');
      sparks.appendChild(spark);
    }
    flip.appendChild(sparks);

    if (rarity !== 'legendary') {
      var flash = el('div', 'ege-rip__flash ege-rip__flash--' + rarity);
      flash.setAttribute('aria-hidden', 'true');
      rip.node.appendChild(flash);
      later(1000, function () { flash.remove(); });
    }

    if (rarity === 'iconic') {
      var banner = el('div', 'ege-rip__banner');
      banner.setAttribute('aria-hidden', 'true');
      banner.appendChild(el('span', null, 'Iconic'));
      rip.node.appendChild(banner);
      later(SHOW.iconic, function () { banner.remove(); });
    }

    later(SHOW[rarity], function () {
      back.remove();
      sparks.remove();
      flip.classList.add('is-landed');
      if (rip.node.dataset.fx === rarity && !rip.node.querySelector('.ege-flip.is-charging')) {
        delete rip.node.dataset.fx;
      }
    });
  }

  function finishRip() {
    rip.node.querySelector('.ege-rip__flipall').hidden = true;
    rip.node.querySelector('.ege-rip__done').hidden = false;
    var again = rip.node.querySelector('.ege-rip__again');
    if (again && rip.pack) {
      var affordable = state.diamonds !== null && state.diamonds >= rip.pack.diamonds &&
        packOpen(rip.pack) && fillable(rip.pack) && !packWait(rip.pack);
      again.hidden = rip.again ? false : !affordable;
    }
    rip.node.querySelector('.ege-rip__hint').textContent = rip.summary ||
      (rip.sellable ? 'Tap any you don\u2019t want to quick sell them.' : '');
    rip.done = true;
    drawSell();
  }

  /* --- quick selling out of a pack ------------------------------------- */

  function pickToSell(flip) {
    if (!rip || !rip.sellable || !rip.done || flip.classList.contains('is-sold') || rip.selling) { return; }
    if (!EGE.cards.sellPrice(flip.card)) {
      rip.node.querySelector('.ege-rip__hint').textContent = 'Iconic cards cannot be quick sold.';
      return;
    }
    var at = rip.picked.indexOf(flip);
    if (at === -1) { rip.picked.push(flip); } else { rip.picked.splice(at, 1); }
    flip.classList.toggle('is-picked', at === -1);
    flip.setAttribute('aria-pressed', at === -1 ? 'true' : 'false');
    drawSell();
  }

  function drawSell() {
    var button = rip && rip.node.querySelector('.ege-rip__sell');
    if (!button) { return; }
    var total = rip.picked.reduce(function (sum, flip) { return sum + EGE.cards.sellPrice(flip.card); }, 0);
    button.hidden = !rip.picked.length;
    button.innerHTML = '';
    button.appendChild(document.createTextNode('Quick sell ' + rip.picked.length + ' \u00b7 '));
    button.appendChild(price(total));
  }

  /* One sale at a time, so each card's copy is taken and paid for on its
     own; a refusal stops there and leaves the rest picked. */
  function sellPicked(mine, button) {
    if (!mine.picked.length || mine.selling) { return; }
    mine.selling = true;
    button.disabled = true;
    var sold = 0;
    var got = 0;

    function next() {
      if (rip !== mine) { return; }
      var flip = mine.picked[0];
      if (!flip) { return done(''); }
      EGE.cardStore.quickSell(flip.card).then(function (res) {
        if (rip !== mine) { return; }
        if (!res.ok) { return done(res.message); }
        sold += 1;
        got += res.price;
        mine.picked.shift();
        flip.classList.remove('is-picked');
        flip.classList.add('is-sold');
        walletChanged(null, res.diamonds);
        next();
      });
    }

    function done(problem) {
      mine.selling = false;
      button.disabled = false;
      renderPacks();
      drawSell();
      mine.node.querySelector('.ege-rip__hint').textContent = problem ||
        ('Sold ' + sold + (sold === 1 ? ' card' : ' cards') + ' for ' + got + (got === 1 ? ' diamond.' : ' diamonds.'));
      if (sold && EGE.showcase) { EGE.showcase.forget(); }
      /* The Another button checks the balance the sales just added to. */
      if (mine.pack && !mine.again) {
        var again = mine.node.querySelector('.ege-rip__again');
        if (again) {
          again.hidden = !(state.diamonds !== null && state.diamonds >= mine.pack.diamonds &&
            packOpen(mine.pack) && fillable(mine.pack) && !packWait(mine.pack));
        }
      }
    }

    next();
  }

  function dealCards() {
    var row = rip.node.querySelector('.ege-rip__cards');
    row.hidden = false;
    freshSerials(rip.cards || [], row);
    rip.node.querySelector('.ege-rip__flipall').hidden = false;
    rip.node.querySelector('.ege-rip__hint').textContent = 'Tap a card to turn it over.';
    var first = row.querySelector('.ege-flip');
    if (first) { first.focus({ preventScroll: true }); }
  }

  function tearOpen() {
    if (rip.blocked) { return; }
    var packNode = rip.node.querySelector('.ege-rip__pack');
    if (!packNode || packNode.classList.contains('is-torn') || packNode.classList.contains('is-paying')) { return; }

    /* A bought pack is paid for here, as it tears, and only tears once the
       diamonds have gone. Refused, it stays sealed and nothing is taken. */
    if (rip.pay) {
      var mine = rip;
      var pay = rip.pay;
      packNode.classList.add('is-paying');
      var offered = mine.node.querySelector('.ege-rip__buy');
      if (offered) { offered.disabled = true; }
      mine.node.querySelector('.ege-rip__hint').textContent = 'Opening\u2026';
      pay().then(function (res) {
        if (rip !== mine) { return; }
        packNode.classList.remove('is-paying');
        if (offered) { offered.disabled = false; }
        if (!res.ok) {
          mine.node.querySelector('.ege-rip__hint').textContent = res.message;
          return;
        }
        mine.pay = null;
        if (offered) { offered.hidden = true; }
        mine.node.querySelector('.ege-rip__hint').textContent = '';
        tearOpen();
      });
      return;
    }

    packNode.classList.add('is-torn');
    if (EGE.sounds) { EGE.sounds.play('rip'); }
    packNode.setAttribute('aria-hidden', 'true');
    packNode.tabIndex = -1;
    window.setTimeout(function () {
      if (!rip) { return; }
      packNode.hidden = true;
      dealCards();
    }, reducedMotion() ? 0 : 620);
  }

  /* The overlay. With a pack, it opens on the sealed pack and the cards come
     out when it is torn; without one -- a set's reward -- it opens on the
     cards face down. `demo` is the admin's practice rip: nothing was paid
     and nothing goes anywhere, and `again` rips another one. `free` is a
     pack won on the daily spin: already the player's, so no Another. */
  function openRip(options) {
    /* Gets the tear and flip sounds ready while the pack is still sealed. */
    if (EGE.sounds) { EGE.sounds.wake(); }
    var node = byId('cardRip');
    node.innerHTML = '';
    delete node.dataset.fx;
    rip = { node: node, pack: options.pack || null, returnTo: document.activeElement,
            onClose: options.onClose || null, again: options.again || null };
    var mineRip = rip;

    /* Once the cards are over, the only words are what a set paid on top
       of its card. */
    rip.summary = options.extras && options.extras.length ? options.extras.join(' \u00b7 ') + '.' : '';
    rip.pay = options.pay || null;
    rip.blocked = options.blocked || null;
    rip.sellable = Boolean(options.sellable);
    rip.picked = [];

    var stage = el('div', 'ege-rip__stage ege-rip__stage--pack');
    stage.style.setProperty('--n', options.cards.length);

    var head = el('div', 'ege-rip__head');
    head.appendChild(el('h2', 'ege-rip__title', options.title || (options.pack && options.pack.name)));
    var close = el('button', 'fb-modal__close ege-rip__close');
    close.appendChild(EGE.icon('close'));
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', closeRip);
    head.appendChild(close);
    stage.appendChild(head);

    if (options.pack) {
      /* Nothing about the pack gives away what is in it: no glow, no
         colour, until a card is turned over. */
      var packNode = pressable(el('div', 'ege-rip__pack'), 'Tear the pack open', tearOpen);
      packNode.appendChild(packArt(options.pack));
      stage.appendChild(packNode);
    }

    var row = el('div', 'ege-rip__cards ege-rip__cards--' + options.cards.length);
    row.hidden = Boolean(options.pack);
    options.cards.forEach(function (card, i) {
      var r = EGE.cards.rarity(card.rarity);
      var flip = el('div', 'ege-flip ege-flip--' + card.rarity);
      flip.style.setProperty('--i', i);
      flip.style.setProperty('--glow', r.color);
      /* A Holo II turns over at least as big as a Legendary. */
      flip.dataset.rarity = card.holo2 && !BUILDUP[card.rarity] ? 'legendary' : card.rarity;
      flip.dataset.label = describe(card) + (options.isNew[i] ? ', new' : '');
      flip.card = card;
      pressable(flip, 'Card ' + (i + 1) + ', face down. Turn it over.', function () {
        if (flip.classList.contains('is-flipped')) { pickToSell(flip); } else { flipCard(flip); }
      });

      var inner = el('div', 'ege-flip__inner');
      var back = el('div', 'ege-flip__side ege-flip__side--back');
      back.appendChild(backEl(card));
      var front = el('div', 'ege-flip__side ege-flip__side--front');
      front.appendChild(cardEl(card, { isNew: options.isNew[i] }));
      inner.appendChild(back);
      inner.appendChild(front);
      flip.appendChild(inner);
      row.appendChild(flip);
    });
    stage.appendChild(row);
    /* A pack bought off its card is paid for as it tears: its serials are
       read once it has (dealCards). */
    rip.cards = options.demo ? [] : options.cards;
    if (!options.pack) { freshSerials(rip.cards, row); }

    stage.appendChild(el('p', 'ege-rip__hint', options.blocked || ''));

    /* Quick selling straight out of the pack: once every card is over,
       tap the ones you do not want and sell them together. */
    if (options.sellable) {
      var sellBtn = el('button', 'fb-btn ege-rip__sell');
      sellBtn.type = 'button';
      sellBtn.hidden = true;
      sellBtn.addEventListener('click', function () { sellPicked(mineRip, sellBtn); });
      stage.appendChild(sellBtn);
    }

    var actions = el('div', 'ege-rip__actions');
    /* A pack bought off its card (`offer`) has not shown its price yet:
       its Buy & Rip is under it, and tearing it pays just the same. */
    if (options.pack && options.offer) {
      var buyRip = el('button', 'fb-btn fb-btn--primary ege-rip__buy');
      buyRip.type = 'button';
      buyRip.appendChild(document.createTextNode('Buy & Rip \u00b7 '));
      buyRip.appendChild(price(options.pack.diamonds));
      buyRip.disabled = Boolean(options.blocked);
      buyRip.addEventListener('click', tearOpen);
      actions.appendChild(buyRip);
    }
    var flipAll = EGE.icon.add(el('button', 'fb-btn ege-rip__flipall', 'Turn them all over'), 'refresh');
    flipAll.type = 'button';
    flipAll.hidden = true;
    flipAll.addEventListener('click', function () {
      Array.prototype.forEach.call(row.querySelectorAll('.ege-flip:not(.is-flipped):not(.is-charging)'), function (flip, i) {
        window.setTimeout(function () { if (rip) { flipCard(flip); } }, reducedMotion() ? 0 : i * 140);
      });
    });
    actions.appendChild(flipAll);

    if (options.pack && !options.free) {
      var again = el('button', 'fb-btn ege-rip__again');
      again.type = 'button';
      again.hidden = true;
      if (options.again) {
        again.textContent = 'Another demo';
      } else {
        again.appendChild(document.createTextNode('Another \u00b7 '));
        again.appendChild(price(options.pack.diamonds));
      }
      again.addEventListener('click', function () {
        var pack = options.pack;
        var next = options.again;
        closeRip();
        if (next) { next(); } else { buyPack(pack, null); }
      });
      actions.appendChild(again);
    }

    var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary ege-rip__done', 'Done'), 'check');
    done.type = 'button';
    done.hidden = true;
    done.addEventListener('click', closeRip);
    actions.appendChild(done);
    stage.appendChild(actions);

    node.appendChild(stage);
    node.hidden = false;
    document.documentElement.classList.add('ege-noscroll');

    if (options.pack) {
      stage.querySelector('.ege-rip__pack').focus({ preventScroll: true });
    } else {
      dealCards();
    }
  }

  /* --- the overlay, for anything else ----------------------------------- */

  /* The same dark overlay a pack opens in, with a title and a close, for a
     card up close, the trade builder and the showcase picker. Hands back the
     stage to fill. */
  function openOverlay(title, modifier) {
    var node = byId('cardRip');
    node.innerHTML = '';
    delete node.dataset.fx;
    rip = { node: node, pack: null, returnTo: document.activeElement };

    var stage = el('div', 'ege-rip__stage' + (modifier ? ' ' + modifier : ''));
    var head = el('div', 'ege-rip__head');
    head.appendChild(el('h2', 'ege-rip__title', title));
    var close = el('button', 'fb-modal__close ege-rip__close');
    close.appendChild(EGE.icon('close'));
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', closeRip);
    head.appendChild(close);
    stage.appendChild(head);

    node.appendChild(stage);
    node.hidden = false;
    document.documentElement.classList.add('ege-noscroll');
    return stage;
  }

  /* --- a card as a picture (Sam, 2026-11-18) ------------------------------

     Download and Copy under any card, up close and on the Players page:
     the card is drawn again off screen at CARD_SHOT_W and turned into a PNG
     by html-to-image, read from jsDelivr the first time it is wanted. A
     picture that cannot be read across sites (an ESPN headshot that will
     not lend itself) comes out blank rather than spoiling the rest. */
  var CARD_SHOT_W = 320;
  var SHOT_LIB = 'https://cdn.jsdelivr.net/npm/html-to-image@1.11.11/dist/html-to-image.js';
  var BLANK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  var shotLib = null;

  function loadShotLib() {
    if (window.htmlToImage) { return Promise.resolve(window.htmlToImage); }
    if (shotLib) { return shotLib; }
    shotLib = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = SHOT_LIB;
      script.async = true;
      script.onload = function () {
        if (window.htmlToImage) { resolve(window.htmlToImage); } else { reject(new Error('The card picture could not be made.')); }
      };
      script.onerror = function () {
        shotLib = null;
        reject(new Error('The card picture could not be made. Check the connection and try again.'));
      };
      document.head.appendChild(script);
    });
    return shotLib;
  }

  /* Safari only paints the pictures inside the card from its second go. */
  var SAFARI = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent || '');

  /* The card's own type (Caprasimo and Figtree, from Google Fonts) written
     into the picture as data, so it is drawn in those and not a stand-in:
     html-to-image cannot read another site's stylesheet by itself. Read
     once a visit; a picture still comes out if the fonts cannot be had. */
  var FONT_URL = /url\((['"]?)([^'")]+)\1\)/g;
  var cardFonts = null;

  function asDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function cardFontCSS() {
    if (cardFonts) { return cardFonts; }
    var link = document.querySelector('link[href*="fonts.googleapis.com/css"]');
    if (!link || !window.fetch) { return Promise.resolve(''); }
    cardFonts = fetch(link.href).then(function (res) {
      if (!res.ok) { throw new Error('fonts'); }
      return res.text();
    }).then(function (css) {
      /* Only the Latin sets: everything a name or a number on a card uses. */
      var faces = [];
      var face = /(?:\/\*\s*([\w-]+)\s*\*\/\s*)?(@font-face\s*\{[^}]*\})/g;
      for (var m = face.exec(css); m; m = face.exec(css)) {
        if (!m[1] || m[1] === 'latin' || m[1] === 'latin-ext') { faces.push(m[2]); }
      }
      var files = {};
      faces.forEach(function (text) {
        text.replace(FONT_URL, function (all, q, url) { files[url] = null; return all; });
      });
      return Promise.all(Object.keys(files).map(function (url) {
        return fetch(url).then(function (res) {
          if (!res.ok) { throw new Error('font'); }
          return res.blob();
        }).then(asDataUrl).then(function (data) { files[url] = data; }, function () {});
      })).then(function () {
        return faces.map(function (text) {
          var whole = true;
          var out = text.replace(FONT_URL, function (all, q, url) {
            if (!files[url]) { whole = false; return all; }
            return 'url(' + files[url] + ')';
          });
          return whole ? out : '';
        }).join('\n');
      });
    }).catch(function () {
      cardFonts = null;
      return '';
    });
    return cardFonts;
  }

  /* A PNG of the card `build` draws, as a Promise of a Blob. */
  function cardShot(build) {
    return loadShotLib().then(function (lib) {
      var stage = el('div', 'ege-cardshot');
      stage.style.width = CARD_SHOT_W + 'px';
      stage.setAttribute('aria-hidden', 'true');
      var node = build();
      stage.appendChild(node);
      document.body.appendChild(stage);
      var imgs = Array.prototype.slice.call(node.querySelectorAll('img'));
      imgs.forEach(function (img) { img.loading = 'eager'; });
      var fonts = cardFontCSS();
      return Promise.all(imgs.map(function (img) {
        return img.decode ? img.decode().catch(function () {}) : null;
      }).concat([fonts, document.fonts ? document.fonts.ready : null])).then(function () {
        return fonts;
      }).then(function (fontCSS) {
        /* Never left out: html-to-image would go after the page's own
           stylesheets instead, which it cannot read. */
        var opts = { pixelRatio: 3, imagePlaceholder: BLANK_GIF, skipAutoScale: true, fontEmbedCSS: fontCSS || '' };
        var first = lib.toBlob(node, opts);
        return SAFARI ? first.then(function () { return lib.toBlob(node, opts); }) : first;
      }).then(function (blob) {
        stage.remove();
        if (!blob) { throw new Error('The card picture could not be made.'); }
        return blob;
      }, function (error) {
        stage.remove();
        throw error;
      });
    });
  }

  function fileSafe(text) {
    return String(text || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'card';
  }

  /* The share button under a card (Sam's icon, 2026-11-18): a tap opens a
     small pop-up with Copy and Download. Copy puts a picture of the card on
     the clipboard; Download saves it as `name`.png. `build` draws a fresh
     copy of the card. */
  function shareButtons(build, name) {
    var b = iconButton('ege-cardshare', 'share', 'Share this card');
    b.addEventListener('click', function () { openSharePop(build, name); });
    return b;
  }

  var sharePop = null;

  function closeSharePop() {
    if (!sharePop) { return; }
    var pop = sharePop;
    sharePop = null;
    document.removeEventListener('keydown', pop.onKey, true);
    pop.node.remove();
    if (pop.returnTo && pop.returnTo.isConnected) { pop.returnTo.focus({ preventScroll: true }); }
  }

  function openSharePop(build, name) {
    closeSharePop();
    var back = el('div', 'ege-sharepop');
    var box = el('div', 'ege-sharepop__box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Share this card');
    back.appendChild(box);
    var status = el('p', 'ege-sharepop__status');
    status.setAttribute('role', 'status');
    var row = el('div', 'ege-sharepop__actions');
    var copy = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Copy'), 'copy');
    copy.type = 'button';
    var down = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Download'), 'download');
    down.type = 'button';
    row.appendChild(copy);
    row.appendChild(down);
    box.appendChild(row);
    box.appendChild(status);

    function busy(on) { copy.disabled = on; down.disabled = on; }

    copy.addEventListener('click', function () {
      if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) {
        status.textContent = 'This browser cannot copy pictures. Use Download.';
        return;
      }
      busy(true);
      status.textContent = '';
      /* Handed to the clipboard while the tap is still fresh, as Safari
         wants, with the picture to follow. */
      var blob = cardShot(build);
      var wrote;
      try {
        wrote = navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blob })]);
      } catch (e) {
        wrote = blob.then(function (b) {
          return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': b })]);
        });
      }
      wrote.then(function () {
        copy.textContent = 'Copied';
        setTimeout(closeSharePop, 900);
      }, function (error) {
        busy(false);
        status.textContent = error && /picture|connection/.test(error.message || '') ? error.message
          : 'The picture could not be copied. Use Download.';
      });
    });

    down.addEventListener('click', function () {
      busy(true);
      status.textContent = '';
      cardShot(build).then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = el('a');
        a.href = url;
        a.download = fileSafe(name) + '.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        closeSharePop();
      }, function (error) {
        busy(false);
        status.textContent = error.message;
      });
    });

    /* A tap outside it, or Escape, closes it, and only it. */
    back.addEventListener('click', function (e) { if (e.target === back) { closeSharePop(); } });
    var onKey = function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); closeSharePop(); }
    };
    document.addEventListener('keydown', onKey, true);
    sharePop = { node: back, onKey: onKey, returnTo: document.activeElement };
    document.body.appendChild(back);
    copy.focus({ preventScroll: true });
  }

  /* --- a card up close -------------------------------------------------- */

  /* `owned`, when given, is how many the viewer has -- left off for somebody
     else's card, on a showcase or in a trade. `sell` offers a quick sale of
     one copy when it is from your own collection, and `tradeWith` is an
     account to offer a trade for it (the Trade for it button). `serials`
     are the viewer's serials of it, or the owner's on their showcase.

     A play or performance card opens in its details (detail, below); what
     is left here is an event's reward card, which says who has it. */
  function zoom(card, options) {
    var opts = options || {};
    if (card.kind === 'play' || card.kind === 'performance') { detail(card, opts); return; }
    var stage = openOverlay(card.player.name, 'ege-rip__stage--zoom');

    var row = el('div', 'ege-rip__cards ege-rip__cards--1');
    var holder = el('div', 'ege-zoom__card');
    holder.appendChild(cardEl(card, { serials: opts.serials }));
    row.appendChild(holder);
    stage.appendChild(row);
    tiltCard(holder);

    var facts = el('dl', 'ege-zoom__facts');
    function fact(label, value) {
      facts.appendChild(el('dt', null, label));
      return facts.appendChild(el('dd', null, value));
    }

    var ev = eventOfCard(card);
    var viewer = EGE.auth.currentPlayer();
    if (viewer) {
      /* Everybody who has it, you too, but for a card of your own: your
         binder already says how many of it you have. */
      owners(card, fact(opts.sell ? 'Who else has it' : 'Who has it', 'Loading…'),
        opts.sell ? [viewer.email.toLowerCase()] : [], viewer.email.toLowerCase());
    }
    if (facts.firstChild) { stage.appendChild(facts); }
    stage.appendChild(shareButtons(function () { return cardEl(card, { serials: opts.serials }); },
      [card.player.name, card.season, card.week ? 'week ' + card.week : null, card.kind].filter(Boolean).join(' ')));

    var status = el('p', 'ege-rip__hint ege-zoom__status');
    status.setAttribute('role', 'status');
    stage.appendChild(status);

    var actions = el('div', 'ege-rip__actions');
    if (opts.sell && opts.owned > 0 && ev) {
      actions.appendChild(el('span', 'ege-zoom__nosell', 'The ' + ev.rewardName + ' stays with you.'));
    }
    var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Done'), 'check');
    done.type = 'button';
    done.addEventListener('click', closeRip);
    actions.appendChild(done);
    stage.appendChild(actions);
    done.focus({ preventScroll: true });
  }

  /* --- a play or performance card's details (Sam, 2026-12-05) -------------

     Sam's sketch: the player's name over the card on the left and the
     close top right; beside the card, in white on the dark with no panel
     behind it, the Game, the Statline (the six's is the way to that game
     in their log) and the viewer's Serials; an event card's sticker off to
     the right; and a row of four square buttons: Quick sell (two taps, red
     after the first), Auction (a price, then onto the Market), Share (Copy
     or Download) and Add to showcase (to the viewer's player page, to tap
     the spot it goes in). Somebody else's card has Share and, where it can
     be, Trade for it. Three copies or more still offer the merge, under
     the row. */
  function detail(card, opts) {
    var stage = openOverlay(card.player.name, 'ege-rip__stage--zoom ege-rip__stage--detail');
    var body = el('div', 'ege-carddetail');
    var holder = el('div', 'ege-zoom__card ege-carddetail__card');
    holder.appendChild(cardEl(card, { serials: opts.serials }));
    body.appendChild(holder);
    tiltCard(holder);

    var side = el('div', 'ege-carddetail__side');
    var facts = el('dl', 'ege-carddetail__facts');
    function fact(label, value) {
      var row = el('div', 'ege-carddetail__fact');
      row.appendChild(el('dt', null, label));
      var dd = el('dd');
      if (typeof value === 'string') { dd.textContent = value; } else { dd.appendChild(value); }
      row.appendChild(dd);
      facts.appendChild(row);
    }
    if (card.game) {
      fact('Game', card.versus + ' ' + (card.event || 'Week ' + card.week) + ', ' + card.season);
      var line = EGE.cards.statLine(card.nfl ? card.position : card.player.position, card.game.stats || {});
      fact('Statline', card.nfl ? line : gameLink(card, line));
    }
    var serials = (opts.serials || []).slice().sort(function (a, b) { return a - b; });
    if (serials.length) {
      fact('Serial', serials.map(function (n) { return '#' + n; }).join(', '));
    }
    side.appendChild(facts);

    var ev = eventOfCard(card);
    if (ev) {
      var sticker = el('div', 'ege-carddetail__sticker');
      sticker.setAttribute('role', 'img');
      sticker.setAttribute('aria-label', ev.name);
      sticker.title = ev.name;
      sticker.appendChild(stickerEl(card));
      side.appendChild(sticker);
    }

    var actions = el('div', 'ege-carddetail__actions');
    var more = el('div', 'ege-rip__actions ege-carddetail__more');
    var status = el('p', 'ege-carddetail__status');
    status.setAttribute('role', 'status');
    var mine = Boolean(opts.sell) && opts.owned > 0;
    var merge = null;
    if (mine && mergeable(card) && opts.owned >= EGE.cards.HOLO_OF) {
      merge = mergeControl(card, { status: status });
      more.appendChild(merge);
    }
    if (mine) {
      actions.appendChild(sellControl(card, { holder: holder, status: status, merge: merge }));
      var cooling = lockedOf(state.locks, card.id);
      actions.appendChild(marketControl(card, { status: status, form: more,
                                                free: freeCopies(state.owned, state.locks, card.id),
                                                wait: cooling[0] || null }));
    }
    var share = squareButton('share', 'Share');
    share.addEventListener('click', function () {
      openSharePop(function () { return cardEl(card, { serials: opts.serials }); },
        [card.player.name, card.season, card.week ? 'week ' + card.week : null, card.kind].filter(Boolean).join(' '));
    });
    actions.appendChild(share);
    if (mine && EGE.showcase && EGE.showcase.place) {
      var show = squareButton('add', 'Add to showcase');
      show.addEventListener('click', function () {
        closeRip();
        EGE.showcase.place(card.id);
      });
      actions.appendChild(show);
    }
    /* Somebody else's card: straight to the Trades page with an offer for
       it ready, to pick what you give and send. */
    var viewer = EGE.auth.currentPlayer();
    if (!mine && viewer && opts.tradeWith && opts.tradeWith.toLowerCase() !== viewer.email.toLowerCase() &&
        playerByEmail(opts.tradeWith)) {
      var trade = squareButton('trade', 'Trade for it');
      trade.addEventListener('click', function () { tradeFor(opts.tradeWith, card); });
      actions.appendChild(trade);
    }
    side.appendChild(actions);
    side.appendChild(more);
    side.appendChild(status);
    body.appendChild(side);
    stage.appendChild(body);
    /* Focus starts on the details themselves, not on a button a stray
       Enter would press. */
    stage.tabIndex = -1;
    stage.focus({ preventScroll: true });
  }

  /* One of the square buttons in a card's details: an icon from js/icons.js
     (Share wears Sam's own, as it does under every card), named by its
     title and aria-label. */
  function squareButton(icon, hint) {
    var b = el('button', 'ege-carddetail__btn ege-carddetail__btn--' + icon);
    b.type = 'button';
    if (icon === 'share') {
      b.appendChild(el('span', 'ege-iconbtn__icon ege-iconbtn__icon--share'));
    } else {
      b.appendChild(EGE.icon(icon));
    }
    b.title = hint;
    b.setAttribute('aria-label', hint);
    return b;
  }

  /* The six's stat line is itself the way to the game, like a school on a
     player's page is the way to its team: the player's page, on this
     card's season, at this game in the log. */
  function gameLink(card, text) {
    var link = el('a', 'ege-zoom__line ege-carddetail__line');
    link.href = '#' + card.slug;
    link.title = 'Open ' + card.player.first + '\u2019s game log at this game';
    link.appendChild(el('span', 'ege-zoom__linetext', text));
    link.appendChild(el('span', 'ege-zoom__go')).appendChild(EGE.icon('go'));
    link.addEventListener('click', function (e) {
      e.preventDefault();
      closeRip();
      EGE.goToGame(card.slug, card.season, card.week);
    });
    return link;
  }

  /* Who else has a card and how many, into `dd` once it is read: each
     account with its face, its first name and its count, biggest pile
     first, and any copies up on the Market (held out of collections while
     they are). `skip` is who is left out of it: you, for a card from your
     own collection. */
  function owners(card, dd, skip, viewer) {
    dd.classList.add('ege-zoom__owners');
    EGE.cardStore.ownersOf(card.id).then(function (rows) {
      if (!dd.isConnected) { return; }
      dd.textContent = '';
      if (!rows) { dd.textContent = 'That could not be loaded.'; return; }
      var others = rows.filter(function (row) {
        return row.quantity > 0 && skip.indexOf(String(row.email).toLowerCase()) === -1;
      }).sort(function (a, b) {
        return b.quantity - a.quantity || (firstName(a.email) < firstName(b.email) ? -1 : 1);
      });
      var listed = state.market && state.market.open ? state.market.open.filter(function (row) {
        return row.card_id === card.id;
      }).length : 0;
      if (!others.length && !listed) { dd.textContent = skip.length ? 'Nobody else' : 'Nobody'; return; }

      others.forEach(function (row) {
        var mine = String(row.email).toLowerCase() === viewer;
        var who = playerByEmail(row.email);
        var tag = el('span', 'ege-owner');
        if (who) {
          var face = el('img', 'ege-owner__face');
          face.src = who.headshot;
          face.alt = '';
          tag.appendChild(face);
        }
        tag.appendChild(el('span', null, mine ? 'You' : who ? who.first : row.email));
        tag.appendChild(el('b', 'ege-owner__n', '×' + row.quantity));
        dd.appendChild(tag);
      });
      if (listed) {
        var market = el('span', 'ege-owner ege-owner--market');
        market.appendChild(gem());
        market.appendChild(el('span', null, 'On the Market'));
        market.appendChild(el('b', 'ege-owner__n', '×' + listed));
        dd.appendChild(market);
      }
    });
  }

  /* Somebody else's card to the Trades page, with an offer to them for it
     already in the builder. From anywhere: off the Cards tab (a showcase on
     a player page) it goes there first and the builder opens once the
     cards are in. */
  var pendingAsk = null;

  function tradeFor(email, card) {
    closeRip();
    var player = EGE.auth.currentPlayer();
    if (!player) { return; }
    var ask = { to: email, take: [card.id] };
    if (/^#cards(\/|$)/.test(window.location.hash) && state.player === player && state.loaded && !state.hold) {
      setTab('trades');
      openTradeBuilder(ask);
      return;
    }
    pendingAsk = ask;
    window.location.hash = '#cards/trades';
  }

  /* --- a Player Card up close -------------------------------------------- */

  /* Off a showcase, the way a card opens up close: the Player Card as big
     as a card is up close, and under it what it stands for -- whose it is,
     its rank and what that pays, the points behind it, how far it is to
     the next rank and what it has earned. `pc` comes with `earned` and
     `photo` on it (js/showcase.js); `whose` is the owner's first name, left
     off for your own. */
  function zoomPlayer(pc, options) {
    var opts = options || {};
    var player = pc.player;
    var rank = pc.rank;
    var stage = openOverlay(player.name, 'ege-rip__stage--zoom');

    var row = el('div', 'ege-rip__cards ege-rip__cards--1');
    var holder = el('div', 'ege-zoom__card');
    holder.appendChild(playerCardFace(pc, pc.earned, pc.photo || null, pc.style || null));
    row.appendChild(holder);
    stage.appendChild(row);
    tiltCard(holder);

    var facts = el('dl', 'ege-zoom__facts');
    function fact(label, value) {
      facts.appendChild(el('dt', null, label));
      return facts.appendChild(el('dd', null, value));
    }
    fact('Whose', (opts.whose ? opts.whose + '’s ' : 'Your ') + 'Player Card');
    fact('Rank', rank
      ? rank.name + (rank.bonus ? ' · +' + pctText(rank.bonus) + (pc.nfl ? '' : ' of his game diamonds')
        : ' · no bonus until Uncommon')
      : 'Unranked');
    fact('Points', whole(pc.points) + ' FPTS from ' + pc.copies + (pc.copies === 1 ? ' card' : ' cards') +
      ' · ' + pc.distinct + ' different');
    var next = rank ? pc.next : pc.ladder[1];
    fact('Next rank', next
      ? whole(Math.max(0, Math.ceil(next.points - pc.points))) + ' more FPTS to ' + next.name +
        ' (' + whole(next.points) + ')'
      : rank.name + '. As high as it goes.');
    if (pc.earned !== null && pc.earned !== undefined) {
      var earned = fact('Earned', whole(pc.earned));
      earned.appendChild(gem());
      earned.appendChild(document.createTextNode(' from his games, every season'));
    }
    var about = rank && rank.bonus ? typicalBonus(player, rank.key) : null;
    if (about !== null) { fact('A game', 'About ' + about + ' diamonds on each of his games'); }
    stage.appendChild(facts);
    stage.appendChild(shareButtons(function () {
      return playerCardFace(pc, pc.earned, pc.photo || null, pc.style || null);
    }, player.name + ' player card'));

    var actions = el('div', 'ege-rip__actions');
    var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Done'), 'check');
    done.type = 'button';
    done.addEventListener('click', closeRip);
    actions.appendChild(done);
    stage.appendChild(actions);
    done.focus({ preventScroll: true });
  }

  /* Auction, the gavel in a card's details: puts one copy on the Market
     at a price you pick, the same as the Market's own Sell button. The
     first tap opens the price under the row of buttons (`parts.form`);
     Put it up lists it. Greyed out once the day's listings
     (EGE.cards.MARKET.perDay) are used, or while every copy is cooling
     down after a trade. */
  function marketControl(card, parts) {
    var left = state.market ? listingsLeft() : 0;
    var cooling = parts.free === 0;
    var button = squareButton('auction', 'Auction');
    button.disabled = !left || cooling;
    if (button.disabled) {
      button.title = cooling ? 'Traded in the last ' + LOCK_HOURS + ' hours: it can be listed again in ' +
          waitText(parts.wait) + '.'
        : !state.market ? 'The Market could not be loaded.'
        : 'You have used your ' + EGE.cards.MARKET.perDay + ' listings for today.';
    }
    var wrap = null;

    button.addEventListener('click', function () {
      /* A second tap puts the price away again. */
      if (wrap) {
        wrap.remove();
        wrap = null;
        button.classList.remove('is-on');
        parts.status.textContent = '';
        return;
      }
      button.classList.add('is-on');
      wrap = el('span', 'ege-zoom__market');
      var input = el('input', 'fb-input ege-zoom__price');
      input.type = 'number';
      input.min = String(EGE.cards.MARKET.minPrice);
      input.max = String(EGE.cards.MARKET.maxPrice);
      input.step = '1';
      input.inputMode = 'numeric';
      input.value = String(EGE.cards.shopPrice(card.rarity) || 30);
      input.setAttribute('aria-label', 'Price in diamonds');
      var put = EGE.icon.add(el('button', 'fb-btn ege-zoom__list', 'Put it up'), 'auction');
      put.type = 'button';
      wrap.appendChild(input);
      wrap.appendChild(gem());
      wrap.appendChild(put);
      parts.form.appendChild(wrap);
      parts.status.textContent = EGE.cards.MARKET.minPrice + ' to ' + EGE.cards.MARKET.maxPrice + ' diamonds. ' +
        left + ' of ' + EGE.cards.MARKET.perDay + ' listings left today.';
      input.focus();

      function amount() {
        var n = Math.floor(Number(input.value));
        return n >= EGE.cards.MARKET.minPrice && n <= EGE.cards.MARKET.maxPrice ? n : 0;
      }
      input.addEventListener('input', function () { put.disabled = !amount(); });
      put.addEventListener('click', function () {
        var n = amount();
        if (!n) { return; }
        put.disabled = true;
        EGE.cardStore.listCard(card, n).then(function (res) {
          if (!res.ok) { parts.status.textContent = res.message; put.disabled = false; return; }
          closeRip();
          say('', false);
          if (EGE.showcase) { EGE.showcase.forget(); }
          refresh();
        });
      });
    });
    return button;
  }

  /* --- holos ---------------------------------------------------------------

     Three copies of a card merge into one holographic copy of it, with all
     three cards' fantasy points on it, for good (EGE.cards.HOLO_OF and
     merge_holo_card in supabase/schema.sql), and three holos of it merge
     again into its Holo II (Sam, 2026-10-31). Two taps, like a quick sale:
     the first says what it does and that it cannot be undone, the second
     merges. The holo then comes out face down, the way a pull does, and
     turns over. */
  function mergeControl(card, parts) {
    var worth = points(card.points * EGE.cards.HOLO_OF);
    var bonus = EGE.cards.holoBonus(card);
    var into = card.holo ? 'Holo II' : 'Holo';
    var button = el('button', 'fb-btn ege-zoom__merge' + (card.holo ? ' ege-zoom__merge--2' : ''));
    button.type = 'button';
    var armed = false;
    var timer = null;

    function disarm() {
      armed = false;
      button.classList.remove('is-armed');
      button.textContent = 'Merge 3 into a ' + into;
    }
    disarm();

    button.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        button.classList.add('is-armed');
        button.textContent = 'Tap again to merge for good';
        parts.status.textContent = 'Merging takes 3 of your ' + (card.holo ? 'holos' : 'copies') + ' and makes one ' +
          (card.holo ? 'Holo II ' : 'holographic ') +
          card.player.first + ' card with all of their points, ' + worth + ' FPTS, and pays ' +
          bonus + (bonus === 1 ? ' diamond' : ' diamonds') + '. It cannot be undone.';
        timer = window.setTimeout(disarm, 6000);
        return;
      }
      window.clearTimeout(timer);
      button.disabled = true;

      EGE.cardStore.mergeHolo(card).then(function (res) {
        button.disabled = false;
        disarm();
        if (!res.ok || !res.holo) { parts.status.textContent = res.message || 'That holo could not be made.'; return; }
        walletChanged(null, res.diamonds);
        var isNew = !state.owned[res.holo.id];
        /* Like a pull: out of the collection until it is turned over and
           put away. */
        state.hold = true;
        closeRip();
        if (EGE.showcase) { EGE.showcase.forget(); }
        openRip({ title: into + ' made', cards: [res.holo], isNew: [isNew],
                  extras: ['Three ' + card.player.first + (card.holo ? ' holos' : ' cards') +
                           ' merged into one, ' + worth + ' FPTS']
                    .concat(res.paid ? ['+' + res.paid + (res.paid === 1 ? ' diamond' : ' diamonds')] : []),
                  onClose: function () { reveal([res.holo], [isNew]); } });
      });
    });
    return button;
  }

  /* Whether three copies of a card can be merged: a card into its holo, a
     holo into its Holo II, but not a Holo II, and not an event's reward
     card. */
  function mergeable(card) {
    return !card.holo2 && !card.reward;
  }

  /* What the count on a card in your binder says about merging it: 0
     nothing, 1 three of them make a holo, 2 three make a Holo II. */
  function mergeMark(card, count) {
    return mergeable(card) && count >= EGE.cards.HOLO_OF ? (card.holo ? 2 : 1) : 0;
  }

  /* Up close, a card of any rarity leans toward the pointer, as a holo
     always has (Sam, 2026-10-20), and a holo's foil follows it. */
  function tiltCard(holder) {
    if (reducedMotion()) { return; }
    holder.classList.add('is-tilting');
    holder.addEventListener('pointermove', function (e) {
      var box = holder.getBoundingClientRect();
      var x = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
      var y = Math.min(1, Math.max(0, (e.clientY - box.top) / box.height));
      holder.style.setProperty('--mx', Math.round(x * 100) + '%');
      holder.style.setProperty('--my', Math.round(y * 100) + '%');
      holder.style.setProperty('--tx', ((0.5 - y) * 10).toFixed(2) + 'deg');
      holder.style.setProperty('--ty', ((x - 0.5) * 12).toFixed(2) + 'deg');
    });
    holder.addEventListener('pointerleave', function () {
      ['--mx', '--my', '--tx', '--ty'].forEach(function (k) { holder.style.removeProperty(k); });
    });
  }

  /* --- quick selling -----------------------------------------------------

     One copy of a card from your own collection back for a few diamonds,
     by rarity (EGE.cards.QUICK_SELL), off the $ in a card's details. Two
     taps (Sam, 2026-12-05): the first turns it red and says what it pays,
     the second sells, so a stray tap never costs anybody a card. An Iconic
     cannot be quick sold: its $ is greyed out and says so. */
  function sellControl(card, parts) {
    var pays = EGE.cards.sellPrice(card);
    var button = squareButton('sell', 'Quick sell');
    if (!pays) {
      button.disabled = true;
      button.title = 'Iconic cards cannot be quick sold.';
      return button;
    }
    var armed = false;
    var timer = null;

    function label(text) {
      button.title = text + pays + (pays === 1 ? ' diamond' : ' diamonds');
      button.setAttribute('aria-label', button.title);
    }
    function disarm() {
      armed = false;
      button.classList.remove('is-armed');
      label('Quick sell for ');
      if (parts.status.dataset.sell) { parts.status.textContent = ''; delete parts.status.dataset.sell; }
    }
    disarm();

    button.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        button.classList.add('is-armed');
        label('Tap again to sell for ');
        parts.status.textContent = 'Tap again to sell for ';
        parts.status.appendChild(price(pays));
        parts.status.dataset.sell = '1';
        timer = window.setTimeout(disarm, 4000);
        return;
      }
      window.clearTimeout(timer);
      button.disabled = true;

      EGE.cardStore.quickSell(card).then(function (res) {
        button.disabled = false;
        disarm();
        if (!res.ok) { parts.status.textContent = res.message; return; }

        /* Taken off here straight away, so the binder behind is right
           before the refresh comes back with the same thing. */
        var left = Math.max(0, (state.owned[card.id] || 0) - 1);
        if (left) {
          state.owned[card.id] = left;
        } else {
          delete state.owned[card.id];
          delete state.first[card.id];
          delete state.fresh[card.id];
        }
        walletChanged(null, res.diamonds);
        renderPacks();

        if (parts.merge && left < EGE.cards.HOLO_OF) { parts.merge.hidden = true; }
        parts.status.textContent = 'Sold for ' + pays + (pays === 1 ? ' diamond. ' : ' diamonds. ') +
          (left ? 'You have ' + left + ' left.' : 'That was your last one.');
        if (!left) {
          /* Nothing left to sell, list or put up: only Share stays. */
          Array.prototype.forEach.call(button.parentNode.querySelectorAll(
            '.ege-carddetail__btn--sell, .ege-carddetail__btn--auction, .ege-carddetail__btn--add'), function (b) { b.hidden = true; });
          parts.holder.classList.add('is-sold');
        }
        if (EGE.showcase) { EGE.showcase.forget(); }
        refresh();
      });
    });
    return button;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && rip) { closeRip(); }
  });

  /* --- the collection --------------------------------------------------- */

  function chip(label, active, onPick) {
    var b = el('button', 'fb-chip' + (active ? ' is-active' : ''), label);
    b.type = 'button';
    b.setAttribute('aria-pressed', active ? 'true' : 'false');
    b.addEventListener('click', onPick);
    return b;
  }

  function pick(key, value) {
    state.filter[key] = value;
    /* The players and teams are the league's own. */
    if (key === 'league') { state.filter.player = 'all'; }
    renderFilters();
    renderCollection();
  }

  /* Whose collection the binder shows. Anybody signed in can read anybody's
     cards (a trade is picking from somebody else's), so somebody else's is
     read when it is picked and again on every refresh. */
  function pickView(email) {
    if (email && state.sell) { sellMode(false); }
    if (email) { state.filter.merge = false; }
    state.view = email || null;
    state.other = null;
    renderFilters();
    renderCollection();
    loadOther();
  }

  function loadOther() {
    var email = state.view;
    if (!email) { return Promise.resolve(); }
    return EGE.cardStore.collectionFor(email).then(function (got) {
      if (state.view !== email) { return; }
      state.other = got || { owned: {}, first: {}, failed: true };
      if (!state.hold) { renderCollection(); }
    });
  }

  /* The collection the binder is showing: yours, or the one picked. */
  function viewed() {
    if (!state.view) {
      return { mine: true, owned: state.owned, first: state.first, serials: state.serials, loaded: state.loaded };
    }
    var other = state.other;
    return { mine: false, name: firstName(state.view), owned: other ? other.owned : {},
             first: other ? other.first : {}, serials: (other && other.serials) || {},
             loaded: Boolean(other), failed: Boolean(other && other.failed) };
  }

  function renderFilters() {
    var bar = byId('collectionFilters');
    bar.innerHTML = '';
    var f = state.filter;

    /* One line: EGE and NFL as buttons the height of the drop-downs beside
       them, then the kind, whose, who, the order, and the rarity (holos last
       in it). */
    var rest = el('div', 'ege-filterrow');
    LEAGUES.forEach(function (k) {
      var b = chip(k[1], f.league === k[0], function () { pick('league', k[0]); });
      b.classList.add('ege-filterchip');
      rest.appendChild(b);
    });

    var kind = el('select', 'fb-select ege-filterselect');
    kind.setAttribute('aria-label', 'Kind');
    KINDS.forEach(function (k) { kind.appendChild(new Option(k[1], k[0])); });
    kind.value = f.kind;
    kind.addEventListener('change', function () { pick('kind', kind.value); });
    rest.appendChild(kind);

    var whose = el('select', 'fb-select ege-filterselect');
    whose.setAttribute('aria-label', 'Whose collection');
    whose.appendChild(new Option('My collection', ''));
    partners().forEach(function (p) { whose.appendChild(new Option(p.first + '’s collection', p.email)); });
    whose.value = state.view || '';
    whose.addEventListener('change', function () { pickView(whose.value); });
    rest.appendChild(whose);

    var who = el('select', 'fb-select ege-filterselect');
    who.setAttribute('aria-label', f.league === 'nfl' ? 'Team' : 'Player');
    whoOptions(f.league, f.player).forEach(function (o) { who.appendChild(new Option(o[1], o[0])); });
    who.value = f.player;
    who.addEventListener('change', function () { pick('player', who.value); });
    rest.appendChild(who);

    var sort = el('select', 'fb-select ege-filterselect');
    sort.setAttribute('aria-label', 'Sort');
    [['rarity', 'Rarest first'], ['points', 'Highest score'], ['newest', 'Newest pulls'],
     ['year', 'By year'], ['game', 'By game']]
      .forEach(function (s) { sort.appendChild(new Option(s[1], s[0])); });
    sort.value = f.sort;
    sort.addEventListener('change', function () { pick('sort', sort.value); });
    rest.appendChild(sort);

    var rarity = el('select', 'fb-select ege-filterselect');
    rarity.setAttribute('aria-label', 'Rarity');
    rarity.appendChild(new Option('All rarities', 'all'));
    EGE.cards.RARITIES.forEach(function (r) { rarity.appendChild(new Option(r.name, r.key)); });
    rarity.appendChild(new Option('Holo', 'holo'));
    rarity.appendChild(new Option('Holo II', 'holo2'));
    eventOptions().forEach(function (o) { rarity.appendChild(new Option(o[1], o[0])); });
    rarity.value = f.rarity;
    rarity.addEventListener('change', function () { pick('rarity', rarity.value); });
    rest.appendChild(rarity);

    /* Last, a bin that puts every one of them back: all cards, my
       collection, every player, rarest first. */
    var f0 = DEFAULT_FILTER;
    var changed = Boolean(state.view) || Object.keys(f0).some(function (k) { return f[k] !== f0[k]; });
    var clear = el('button', 'fb-btn ege-filterclear');
    clear.type = 'button';
    clear.title = 'Reset the filters and sort';
    clear.setAttribute('aria-label', 'Reset the filters and sort');
    clear.innerHTML = EGE.icon.html('delete');
    clear.disabled = !changed;
    clear.addEventListener('click', function () {
      state.filter = Object.assign({}, DEFAULT_FILTER);
      if (state.view) { pickView(null); return; }
      renderFilters();
      renderCollection();
    });
    rest.appendChild(clear);
    /* Beside the bin, the cards that can be merged into a holo, then Quick
       sell, which picks cards out of the binder to sell together. On a
       phone both sit beside the Sort button instead, since the bin is in
       the menu there. */
    rest.appendChild(mergeButton(''));
    rest.appendChild(sellButton(''));

    /* On a phone the whole row folds into a menu behind one Sort button
       (with a count of what is changed from the defaults), so the binder
       starts near the top. It stays open while things are picked, and Done,
       a tap outside it or Escape closes it. On a desktop the row is always
       out and the button is hidden. */
    var changes = (state.view ? 1 : 0) +
      Object.keys(f0).filter(function (k) { return k !== 'merge' && f[k] !== f0[k]; }).length;
    var toggle = el('button', 'fb-btn ege-filtertoggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-controls', 'collectionFilterMenu');
    toggle.setAttribute('aria-expanded', state.filtersOpen ? 'true' : 'false');
    toggle.innerHTML = EGE.icon.html('sort') + '<span>Sort</span>' + (changes ? '<b class="ege-filtertoggle__count">' + changes + '</b>' : '');
    toggle.addEventListener('click', function () { openFilters(!state.filtersOpen); });
    bar.appendChild(toggle);
    bar.appendChild(mergeButton('ege-filtermerge--phone'));
    bar.appendChild(sellButton('ege-filtersell--phone'));

    var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary ege-filterdone', 'Done'), 'check');
    done.type = 'button';
    done.addEventListener('click', function () { openFilters(false); });
    rest.appendChild(done);

    rest.id = 'collectionFilterMenu';
    bar.classList.toggle('is-open', Boolean(state.filtersOpen));
    bar.appendChild(rest);
  }

  /* The merge button: the binder down to the cards there are three or more
     of, the ones that can be merged into a holo, and back. It is holo, like
     the count on those cards, and only there while something in your own
     collection can be merged, with a white count on its corner saying how
     many (Sam, 2026-10-23). */
  function mergeButton(modifier) {
    var b = el('button', 'fb-btn ege-filtermerge' + (modifier ? ' ' + modifier : ''));
    b.type = 'button';
    b.title = 'Cards you can merge';
    /* Two arrows coming together into one, cut out of whatever is behind it
       (see site.css), so it can be ink on holo and holo on ink. */
    var icon = el('span', 'ege-filtermerge__icon');
    icon.setAttribute('aria-hidden', 'true');
    b.appendChild(icon);
    b.appendChild(el('b', 'ege-filtermerge__badge'));
    b.addEventListener('click', function () {
      if (state.filtersOpen) { openFilters(false); }
      pick('merge', !state.filter.merge);
    });
    markMerge(b);
    return b;
  }

  /* How many of your cards can be merged into a holo now. */
  function mergeCount() {
    return Object.keys(state.owned).filter(function (id) {
      var card = EGE.cards.byId(id);
      return card && mergeable(card) && state.owned[id] >= EGE.cards.HOLO_OF;
    }).length;
  }

  /* The merge buttons as the collection stands: there or not, on or off,
     and the count. Redrawn with the binder, since a pack or a sale changes
     it without the filters being drawn again. */
  function markMerge(only) {
    var n = state.view || !state.loaded ? 0 : mergeCount();
    var on = Boolean(state.filter.merge);
    var buttons = only ? [only] : document.querySelectorAll('#collectionFilters .ege-filtermerge');
    Array.prototype.forEach.call(buttons, function (b) {
      b.hidden = !n;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', 'Cards you can merge, ' + n);
      b.querySelector('.ege-filtermerge__badge').textContent = n;
    });
  }

  /* --- Holo all ------------------------------------------------------------

     With the merge button on, a bar over the page buttons merges every card
     the binder is showing in one go (Sam, 2026-10-31): each three copies of
     a card into its holo and each three holos into a Holo II, as many times
     as they go. The other filters still count, so Holo II on the rarity
     drop-down makes only Holo IIs. Two taps, like merging one, then one
     call to merge_holo_cards, and what it made comes out face down, the way
     a merge does. A holo made here is not merged again in the same go: if
     three of one come of it, the bar is still there for them after. */
  var holoAll = { armed: false, busy: false, timer: null, note: '' };

  /* Every merge the binder is showing, a card once for each time it goes. */
  function holoAllMerges() {
    var out = [];
    binder.cards.forEach(function (card) {
      var times = mergeable(card) ? Math.floor((state.owned[card.id] || 0) / EGE.cards.HOLO_OF) : 0;
      for (var i = 0; i < times; i += 1) { out.push(card); }
    });
    return out;
  }

  function disarmHoloAll() {
    window.clearTimeout(holoAll.timer);
    holoAll.armed = false;
  }

  function drawMergeBar() {
    var bar = byId('mergeBar');
    if (!bar) {
      bar = el('div', 'ege-sellbar ege-mergebar');
      bar.id = 'mergeBar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Holo all');
      byId('cardPageCards').appendChild(bar);
    }
    var showing = Boolean(state.filter.merge) && !state.view && state.loaded && !state.sell && !state.hold;
    var merges = showing ? holoAllMerges() : [];
    var on = showing && (merges.length > 0 || holoAll.busy);
    bar.hidden = !on;
    byId('collectionPanel').classList.toggle('is-merging', on);
    bar.innerHTML = '';
    if (!on) { disarmHoloAll(); holoAll.note = ''; return; }

    var holos = 0;
    var twos = 0;
    var pays = 0;
    merges.forEach(function (card) {
      if (card.holo) { twos += 1; } else { holos += 1; }
      pays += EGE.cards.holoBonus(card);
    });

    var text = el('p', 'ege-sellbar__text');
    text.setAttribute('role', 'status');
    if (holoAll.note) {
      text.textContent = holoAll.note;
    } else {
      text.appendChild(el('strong', null, [holos ? holos + (holos === 1 ? ' holo' : ' holos') : '',
        twos ? twos + ' Holo II' : ''].filter(Boolean).join(' \u00b7 ')));
      text.appendChild(document.createTextNode(' \u00b7 +'));
      text.appendChild(price(pays));
    }
    bar.appendChild(text);

    var row = el('div', 'ege-sellbar__actions');
    var out = EGE.icon.add(el('button', 'fb-btn fb-btn--sm', 'Done'), 'check');
    out.type = 'button';
    out.disabled = holoAll.busy;
    out.addEventListener('click', function () {
      disarmHoloAll();
      holoAll.note = '';
      pick('merge', false);
    });
    var go = el('button', 'fb-btn fb-btn--sm ege-mergebar__go' + (holoAll.armed ? ' is-armed' : ''),
      holoAll.busy ? 'Merging\u2026' : holoAll.armed ? 'Tap again to merge' : 'Holo all');
    go.type = 'button';
    go.disabled = holoAll.busy || !merges.length;
    go.addEventListener('click', function () {
      if (!holoAll.armed) {
        holoAll.armed = true;
        holoAll.note = '';
        holoAll.timer = window.setTimeout(function () {
          if (holoAll.armed && !holoAll.busy) { holoAll.armed = false; drawMergeBar(); }
        }, 6000);
        drawMergeBar();
        return;
      }
      disarmHoloAll();
      runHoloAll();
    });
    row.appendChild(out);
    row.appendChild(go);
    bar.appendChild(row);
  }

  function runHoloAll() {
    var merges = holoAllMerges();
    if (!merges.length || holoAll.busy) { return; }
    holoAll.busy = true;
    holoAll.note = '';
    drawMergeBar();

    EGE.cardStore.mergeAll(merges).then(function (res) {
      holoAll.busy = false;
      if (!res.ok) { holoAll.note = res.message; drawMergeBar(); return; }
      walletChanged(null, res.diamonds);
      holoAll.note = res.problem || '';
      if (!res.made.length) { drawMergeBar(); refresh(); return; }

      /* Worst first, like a pack; new if there was none of it before, and
         only the first of two the same. */
      var made = EGE.cards.packOrder(res.made);
      var seen = {};
      var isNew = made.map(function (card) {
        var fresh = !state.owned[card.id] && !seen[card.id];
        seen[card.id] = true;
        return fresh;
      });
      state.hold = true;
      if (EGE.showcase) { EGE.showcase.forget(); }
      openRip({ title: made.length === 1 ? (made[0].holo2 ? 'Holo II made' : 'Holo made') : 'Holos made',
                cards: made, isNew: isNew,
                extras: res.paid ? ['+' + res.paid + (res.paid === 1 ? ' diamond' : ' diamonds')] : [],
                onClose: function () { reveal(made, isNew); } });
      drawMergeBar();
    });
  }

  /* The Quick sell button: into picking cards to sell, or back out. Only
     your own collection can be sold from. */
  function sellButton(modifier) {
    var b = el('button', 'fb-btn ege-filtersell' + (modifier ? ' ' + modifier : '') + (state.sell ? ' is-on' : ''));
    b.type = 'button';
    /* A price tag, the size of the bin beside it; the words only where
       there is room for them (a phone). */
    b.innerHTML = EGE.icon.html('tag');
    b.appendChild(el('span', 'ege-filtersell__word', 'Quick sell'));
    b.setAttribute('aria-label', 'Quick sell several cards');
    b.setAttribute('aria-pressed', state.sell ? 'true' : 'false');
    b.disabled = Boolean(state.view) || !state.loaded || Boolean(state.sell && state.sell.busy);
    b.title = state.view ? 'Only your own cards can be quick sold.' : 'Quick sell: pick cards to sell together';
    b.addEventListener('click', function () {
      if (state.filtersOpen) { openFilters(false); }
      sellMode(!state.sell);
    });
    return b;
  }

  function openFilters(open) {
    state.filtersOpen = open;
    var bar = byId('collectionFilters');
    bar.classList.toggle('is-open', open);
    var toggle = bar.querySelector('.ege-filtertoggle');
    if (toggle) { toggle.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  }

  /* The EGE and NFL buttons, and the kinds in the drop-down beside them. */
  var LEAGUES = [['ege', 'EGE'], ['nfl', 'NFL']];
  var KINDS = [['all', 'All cards'], ['performance', 'Performances'], ['play', 'Plays']];

  /* The six's cards, events' and rewards' included, or the NFL teammates'
     ('all', both, only for a Want List's cards in the trade builder). */
  function leagueFits(card, league) {
    return league === 'all' || (league === 'nfl' ? Boolean(card.nfl) : !card.nfl);
  }

  /* 'all', one of the six or one NFL teammate by slug, or 'team:DET' for
     every card of a team's NFL teammates. */
  function playerFits(card, player) {
    return player === 'all' ||
      (player.indexOf('team:') === 0 ? Boolean(card.nfl) && card.simTeam === player.slice(5) : card.slug === player);
  }

  /* The player drop-down's entries, as [value, name]: the six, or under NFL
     the teams the six have played for, then the one teammate a See his
     cards picked. */
  function whoOptions(league, player) {
    if (league !== 'nfl') {
      return [['all', 'Every player']].concat(EGE.players.map(function (p) { return [p.slug, p.name]; }));
    }
    /* Lions, Panthers and so on, so it is no wider than the six's names. */
    var out = [['all', 'Every team']].concat(EGE.nflCards ? EGE.nflCards.teams().map(function (t) {
      return ['team:' + t.key, t.name.split(' ').pop()];
    }) : []);
    var mate = EGE.nflCards && player ? EGE.nflCards.playerOf(player) : null;
    if (mate) { out.push([mate.slug, mate.name]); }
    return out;
  }

  /* The rarity drop-downs: a rarity, every holo (Holo IIs too), every
     Holo II, every card of an event ('ev:halloween'), or every costume
     card. */
  function rarityFits(card, rarity) {
    return rarity === 'all' || (rarity === 'holo' ? Boolean(card.holo)
      : rarity === 'holo2' ? Boolean(card.holo2)
      : rarity === 'costume' ? Boolean(card.costume)
      : rarity.indexOf('ev:') === 0 ? card.eventKey === rarity.slice(3) : card.rarity === rarity);
  }

  /* The events' entries at the end of those drop-downs, as [value, name]. */
  function eventOptions() {
    return EVENTS.map(function (ev) { return ['ev:' + ev.key, ev.name]; })
      .concat([['costume', 'Costume']]);
  }

  /* `first` is when each card was first pulled, for Newest pulls. */
  function sorter(how, first) {
    if (how === 'points') {
      return function (a, b) { return b.points - a.points || EGE.cards.compare(a, b); };
    }
    if (how === 'newest') {
      return function (a, b) {
        var x = first[a.id] || '';
        var y = first[b.id] || '';
        return x < y ? 1 : x > y ? -1 : EGE.cards.compare(a, b);
      };
    }
    /* The newest season first, rarest first inside it. The binder puts the
       year above each one. */
    if (how === 'year') {
      return function (a, b) { return b.season - a.season || EGE.cards.compare(a, b); };
    }
    if (how === 'game') {
      return function (a, b) {
        return b.season - a.season || b.week - a.week ||
          (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0) ||
          (a.kind === b.kind ? (a.id < b.id ? -1 : 1) : a.kind === 'performance' ? -1 : 1);
      };
    }
    return EGE.cards.compare;
  }

  function renderCollection() {
    var grid = byId('collectionGrid');
    var f = state.filter;
    var v = viewed();
    /* Somebody else's collection keeps the real names (js/card-looks.js). */
    grid.toggleAttribute('data-realname', Boolean(state.view));

    /* The last of them merged: the merge button goes, and the binder shows
       everything again rather than nothing. */
    if (f.merge && v.mine && v.loaded && !mergeCount()) {
      f.merge = false;
      renderFilters();
    }

    var mine = Object.keys(v.owned).map(EGE.cards.byId).filter(Boolean);
    var shown = mine.filter(function (card) {
      /* The merge button counts both leagues' cards, so it shows both. */
      return rarityFits(card, f.rarity) && (f.merge || leagueFits(card, f.league)) &&
        (f.kind === 'all' || card.kind === f.kind) &&
        playerFits(card, f.player) &&
        (!f.merge || (mergeable(card) && v.owned[card.id] >= EGE.cards.HOLO_OF));
    }).sort(sorter(f.sort, v.first));

    fillBinder(grid, shown, v);
    markMerge();
    drawMergeBar();

    byId('collectionTitle').textContent = v.mine ? 'Your Collection' : v.name + '’s Collection';

    var copies = Object.keys(v.owned).reduce(function (sum, id) { return sum + v.owned[id]; }, 0);
    var out = EGE.cards.pullable(null).length;
    /* A holo and its card are one card of the ones out. Event cards are
       counted on their own, each event's: they are not among the ones out. */
    var different = {};
    var holos = 0;
    var holo2s = 0;
    var events = {};
    var nfl = 0;
    mine.forEach(function (card) {
      if (card.eventKey) { events[card.eventKey] = (events[card.eventKey] || 0) + v.owned[card.id]; }
      else if (card.nfl) { nfl += v.owned[card.id]; }
      else { different[card.baseId || card.id] = true; }
      if (card.holo) { holos += v.owned[card.id]; }
      if (card.holo2) { holo2s += v.owned[card.id]; }
    });
    byId('collectionCount').textContent = v.loaded && !v.failed
      ? copies + (copies === 1 ? ' card' : ' cards') + ' · ' + Object.keys(different).length + ' of ' + out +
        ' different' + (holos ? ' · ' + holos + ' holo' : '') + (nfl ? ' · ' + nfl + ' NFL' : '') +
        EVENTS.map(function (ev) { return events[ev.key] ? ' · ' + events[ev.key] + ' ' + ev.name : ''; }).join('')
      : v.failed ? '' : 'Loading…';


    var empty = byId('collectionEmpty');
    empty.hidden = !v.loaded || shown.length > 0;
    if (v.mine) {
      empty.textContent = mine.length
        ? (f.rarity === 'holo' && !holos
          ? 'No holos yet. Get three of one card, then open it and merge them.'
          : f.rarity === 'holo2' && !holo2s
          ? 'No Holo IIs yet. Merge three holos of one card.'
          : f.rarity.indexOf('ev:') === 0 && !events[f.rarity.slice(3)]
          ? 'No ' + EGE.cards.eventOf(f.rarity.slice(3)).name + ' cards yet.'
          : 'Nothing you own matches that. Try another filter.')
        : 'No cards yet. Rip a pack and they land here.';
    } else {
      empty.textContent = v.failed ? v.name + '’s cards could not be loaded.'
        : mine.length ? 'Nothing of ' + v.name + '’s matches that. Try another filter.'
        : v.name + ' has no cards yet.';
    }
  }

  /* --- the binder, a few rows at a time -----------------------------------

     The Cards page is the binder and nothing else, so it is the page that
     scrolls rather than a box inside it: wherever the pointer is, the wheel
     moves the collection. Drawing every card at once is a lot of foil for a
     phone to run, so the binder draws its first few rows and adds more as
     it is scrolled: an empty marker sits after the last card drawn, and
     when it comes within a couple of rows of the bottom of the screen the
     next rows go in. Drawing
     the same view again -- after a sale, a pack, a refresh -- keeps as many
     cards as were drawn and the place it was scrolled to. */
  var binder = { key: null, sig: null, cards: [], view: null, drawn: 0, season: null, marker: null, watch: null };

  /* How many cards fit across, read off the grid itself. */
  function perRow(grid) {
    var cols = window.getComputedStyle(grid).gridTemplateColumns;
    var n = cols && cols !== 'none' ? cols.trim().split(/\s+/).length : 0;
    return n || 5;
  }

  function fillBinder(grid, cards, v) {
    var f = state.filter;
    var key = [state.view || '', f.league, f.kind, f.player, f.sort, f.rarity, f.merge ? 'merge' : ''].join('|');
    /* The binder as it stands, card for card. Coming back to the page, or a
       refresh that changed nothing, used to throw every card away and draw
       it again -- the lag going back to Cards, worse the further it had
       been scrolled. The same binder is left as it is. */
    var sig = key + '#' + cards.map(function (card) {
      return card.id + 'x' + (v.owned[card.id] || 0) + (v.mine && state.fresh[card.id] ? 'n' : '') +
        (v.mine && !freeCopies(state.owned, state.locks, card.id) ? 'l' : '');
    }).join(',');
    if (sig === binder.sig && grid.childElementCount) { return; }
    binder.sig = sig;
    var same = key === binder.key;
    var keep = same ? binder.drawn : 0;

    if (binder.watch && binder.marker) { binder.watch.unobserve(binder.marker); }
    grid.innerHTML = '';
    binder.key = key;
    binder.cards = cards;
    binder.view = v;
    binder.drawn = 0;
    binder.season = null;

    drawMore(grid, Math.max(keep, perRow(grid) * 4));
  }

  function drawMore(grid, count) {
    var v = binder.view;
    var byYear = state.filter.sort === 'year';
    var upto = Math.min(binder.cards.length, binder.drawn + count);
    var batch = document.createDocumentFragment();

    for (var i = binder.drawn; i < upto; i += 1) {
      var card = binder.cards[i];
      if (byYear && card.season !== binder.season) {
        binder.season = card.season;
        batch.appendChild(el('h4', 'ege-binder__year', String(card.season)));
      }
      batch.appendChild(binderCard(card, v));
    }
    binder.drawn = upto;

    if (binder.marker) { binder.marker.remove(); }
    grid.appendChild(batch);
    if (binder.drawn < binder.cards.length) { watchEnd(grid); }
  }

  function watchEnd(grid) {
    if (!window.IntersectionObserver) { drawMore(grid, binder.cards.length); return; }
    if (!binder.marker) {
      binder.marker = el('div', 'ege-binder__more');
      binder.marker.setAttribute('aria-hidden', 'true');
    }
    if (!binder.watch) {
      binder.watch = new window.IntersectionObserver(function (entries) {
        var near = entries.some(function (e) { return e.isIntersecting && e.target === binder.marker; });
        if (near && binder.marker.isConnected) { drawMore(grid, perRow(grid) * 3); }
      }, { rootMargin: '0px 0px 600px 0px' });
    }
    grid.appendChild(binder.marker);
    /* Watched afresh each time it moves, so it is checked again straight
       away: still in reach means another few rows. */
    binder.watch.unobserve(binder.marker);
    binder.watch.observe(binder.marker);
  }

  function binderCard(card, v) {
    var count = v.owned[card.id] || 0;
    var node = cardEl(card, { count: count, isNew: v.mine && state.fresh[card.id], serials: v.serials[card.id],
                              mergeable: v.mine ? mergeMark(card, count) : 0 });
    node.dataset.id = card.id;
    if (v.mine) { lockTag(node, state.locks, state.owned, card.id); }
    pressable(node, describe(card) + (count > 1 ? ', ' + count + ' owned' : ''), function () {
      if (v.mine && state.sell) {
        pickForSale(card);
      } else if (v.mine) {
        zoom(card, { owned: state.owned[card.id] || 0, sell: true, serials: v.serials[card.id] });
      } else {
        zoom(card, { owned: state.owned[card.id] || 0, tradeWith: state.view, serials: v.serials[card.id] });
      }
    });
    if (v.mine && state.sell) { saleMarks(node, card); }
    return node;
  }

  /* --- quick selling a group ------------------------------------------------

     Quick sell, beside the bin over the binder, turns the binder into a
     picker (Sam, 2026-10-16): a tap picks a card to sell or puts it back,
     and a card held more than once gets − and + for how many of it go. A
     bar over the page buttons keeps the count and what it all pays, with
     Extras to pick every copy past the first of the cards showing. Selling
     is two taps like a single quick sale, and goes one copy at a time
     through quick_sell_card, so a refusal stops there and leaves the rest
     picked. Iconic cards cannot be picked. Nothing in the background
     redraws the binder while it is on (busy()). */
  function sellMode(on) {
    if (on && (state.view || !state.loaded)) { return; }
    if (!on && state.sell && state.sell.busy) { return; }
    state.sell = on ? { picked: {}, armed: false, busy: false, note: '', timer: null } : null;
    byId('collectionPanel').classList.toggle('is-selling', Boolean(on));
    renderFilters();
    markBinder();
    drawSellBar();
    drawMergeBar();
  }

  function pickForSale(card) {
    var s = state.sell;
    if (!s || s.busy) { return; }
    disarmSale();
    if (!EGE.cards.sellPrice(card)) {
      s.note = 'Iconic cards cannot be quick sold.';
    } else if (s.picked[card.id]) {
      delete s.picked[card.id];
      s.note = '';
    } else if (state.owned[card.id]) {
      s.picked[card.id] = 1;
      s.note = '';
    }
    markBinder(card.id);
    drawSellBar();
  }

  function stepSale(card, by) {
    var s = state.sell;
    if (!s || s.busy) { return; }
    disarmSale();
    var n = Math.min(state.owned[card.id] || 0, (s.picked[card.id] || 0) + by);
    if (n > 0) { s.picked[card.id] = n; } else { delete s.picked[card.id]; }
    s.note = '';
    markBinder(card.id);
    drawSellBar();
  }

  /* A card's look while picking: red round it when picked, with how many
     of it go and the − and + to change that when there is more than one. */
  function saleMarks(node, card) {
    var old = node.querySelector('.ege-salepick');
    if (old) { old.remove(); }
    var s = state.sell;
    var n = s ? s.picked[card.id] || 0 : 0;
    node.classList.toggle('is-picked', n > 0);
    node.classList.toggle('is-nosell', Boolean(s) && !EGE.cards.sellPrice(card));
    if (s) { node.setAttribute('aria-pressed', n ? 'true' : 'false'); } else { node.removeAttribute('aria-pressed'); }
    if (!n) { return; }

    var owned = state.owned[card.id] || 0;
    var box = el('span', 'ege-salepick');
    box.appendChild(el('b', 'ege-salepick__tag', 'Sell'));
    if (owned > 1) {
      var step = el('span', 'ege-salepick__step');
      [['−', -1, 'One fewer'], [n + ' of ' + owned, 0, ''], ['+', 1, 'One more']].forEach(function (part) {
        if (!part[1]) { step.appendChild(el('span', 'ege-salepick__n', part[0])); return; }
        var b = el('button', 'ege-salepick__btn', part[0]);
        b.type = 'button';
        b.setAttribute('aria-label', part[2] + ' ' + card.player.first + ' card to sell');
        b.disabled = part[1] > 0 ? n >= owned : false;
        /* Not the card's own tap, which would put it back altogether. */
        b.addEventListener('click', function (e) { e.stopPropagation(); stepSale(card, part[1]); });
        b.addEventListener('keydown', function (e) { e.stopPropagation(); });
        step.appendChild(b);
      });
      box.appendChild(step);
    }
    node.appendChild(box);
  }

  /* Every card drawn in the binder, or just those of `id`. */
  function markBinder(id) {
    if (state.view) { return; }
    Array.prototype.forEach.call(byId('collectionGrid').querySelectorAll('.ege-tcard[data-id]'), function (node) {
      if (id && node.dataset.id !== id) { return; }
      var card = EGE.cards.byId(node.dataset.id);
      if (card) { saleMarks(node, card); }
    });
  }

  function saleTotals() {
    var s = state.sell;
    var copies = 0;
    var pays = 0;
    Object.keys(s ? s.picked : {}).forEach(function (id) {
      var card = EGE.cards.byId(id);
      if (!card) { return; }
      copies += s.picked[id];
      pays += (EGE.cards.sellPrice(card) || 0) * s.picked[id];
    });
    return { copies: copies, pays: pays };
  }

  function disarmSale() {
    var s = state.sell;
    if (!s || !s.armed) { return; }
    window.clearTimeout(s.timer);
    s.armed = false;
  }

  /* The bar along the foot of the page while picking. */
  function drawSellBar() {
    var bar = byId('sellBar');
    if (!bar) {
      bar = el('div', 'ege-sellbar');
      bar.id = 'sellBar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', 'Quick sell');
      byId('cardPageCards').appendChild(bar);
    }
    var s = state.sell;
    bar.hidden = !s;
    bar.innerHTML = '';
    if (!s) { return; }
    var t = saleTotals();

    var text = el('p', 'ege-sellbar__text');
    text.setAttribute('role', 'status');
    if (s.note) {
      text.textContent = s.note;
    } else if (t.copies) {
      text.appendChild(el('strong', null, t.copies + (t.copies === 1 ? ' card' : ' cards')));
      text.appendChild(document.createTextNode(' picked · '));
      text.appendChild(price(t.pays));
    } else {
      text.textContent = 'Tap cards to pick them for a quick sale.';
    }
    bar.appendChild(text);

    var row = el('div', 'ege-sellbar__actions');
    var extras = el('button', 'fb-btn fb-btn--sm', 'Extras');
    extras.type = 'button';
    extras.title = 'Pick every copy past the first of the cards showing';
    extras.disabled = s.busy;
    extras.addEventListener('click', pickExtras);
    var out = el('button', 'fb-btn fb-btn--sm', t.copies ? 'Cancel' : 'Done');
    out.type = 'button';
    out.disabled = s.busy;
    out.addEventListener('click', function () { sellMode(false); });
    var go = el('button', 'fb-btn fb-btn--sm fb-btn--primary ege-sellbar__go' + (s.armed ? ' is-armed' : ''));
    go.type = 'button';
    go.appendChild(document.createTextNode(s.busy ? 'Selling…' : s.armed ? 'Tap again to sell · ' : 'Quick sell · '));
    if (!s.busy) { go.appendChild(price(t.pays)); }
    go.disabled = s.busy || !t.copies;
    go.addEventListener('click', function () {
      if (!s.armed) {
        s.armed = true;
        s.note = '';
        s.timer = window.setTimeout(function () {
          if (state.sell === s && s.armed && !s.busy) { s.armed = false; drawSellBar(); }
        }, 4000);
        drawSellBar();
        return;
      }
      disarmSale();
      sellGroup();
    });
    row.appendChild(extras);
    row.appendChild(out);
    row.appendChild(go);
    bar.appendChild(row);
  }

  /* Every copy past the first of each card the binder is showing, as it
     is filtered; Iconic left out. */
  function pickExtras() {
    var s = state.sell;
    if (!s || s.busy) { return; }
    disarmSale();
    var added = 0;
    binder.cards.forEach(function (card) {
      var extra = (state.owned[card.id] || 0) - 1;
      if (extra > 0 && EGE.cards.sellPrice(card) && (s.picked[card.id] || 0) < extra) {
        s.picked[card.id] = extra;
        added += 1;
      }
    });
    s.note = added || saleTotals().copies ? '' : 'No extras here: you have one of each of these.';
    markBinder();
    drawSellBar();
  }

  function sellGroup() {
    var s = state.sell;
    if (!s || s.busy) { return; }
    var queue = [];
    Object.keys(s.picked).forEach(function (id) {
      for (var i = 0; i < s.picked[id]; i += 1) { queue.push(id); }
    });
    if (!queue.length) { return; }
    var total = queue.length;
    var sold = 0;
    var got = 0;
    s.busy = true;
    s.note = 'Selling 1 of ' + total + '…';
    renderFilters();
    drawSellBar();

    function next() {
      var id = queue.shift();
      if (!id) { return finish(''); }
      var card = EGE.cards.byId(id);
      EGE.cardStore.quickSell(card).then(function (res) {
        if (!res.ok) { return finish(res.message); }
        sold += 1;
        got += res.price;
        if (s.picked[id] > 1) { s.picked[id] -= 1; } else { delete s.picked[id]; }
        var left = Math.max(0, (state.owned[id] || 0) - 1);
        if (left) {
          state.owned[id] = left;
        } else {
          delete state.owned[id];
          delete state.first[id];
          delete state.fresh[id];
        }
        walletChanged(null, res.diamonds);
        if (queue.length) {
          s.note = 'Selling ' + (sold + 1) + ' of ' + total + '…';
          drawSellBar();
        }
        next();
      });
    }

    function finish(problem) {
      s.busy = false;
      s.armed = false;
      var did = sold ? 'Sold ' + sold + (sold === 1 ? ' card' : ' cards') + ' for ' + got +
        (got === 1 ? ' diamond.' : ' diamonds.') : '';
      s.note = problem ? (did ? did + ' The next one did not go: ' : '') + problem : did;
      if (sold) {
        if (EGE.showcase) { EGE.showcase.forget(); }
        renderPacks();
        renderCollection();
        refresh();
      }
      if (state.sell === s) {
        renderFilters();
        markBinder();
        drawSellBar();
      }
    }

    next();
  }

  /* --- recent pulls -------------------------------------------------------

     The last packs anybody opened, newest first, with who opened them:
     four to a page, and Show more goes back three times, sixteen in all.
     Read through recent_card_opens, since card_packs is only readable by
     its owner. Like the collection, held back while a pack is open. */
  var RECENT_STEP = 4;
  var RECENT_MAX = 16;

  function pulls() {
    return (state.recent || []).map(function (row) {
      /* A pack won on the daily spin is spin-{pack}, and a Game Pack
         game:{game}. */
      var spun = /^spin-/.test(row.pack_key || '');
      var game = EGE.gamePacks ? EGE.gamePacks.fromKey(row.pack_key) : null;
      var pack = EGE.cards.pack(spun ? row.pack_key.slice(5) : row.pack_key);
      var cards = EGE.cards.packOrder((row.cards || []).map(EGE.cards.byId).filter(Boolean));
      /* Each card's serials as it was pulled, in step with the row's
         cards, kept with their card through the reordering. */
      var queue = {};
      (row.cards || []).forEach(function (id, i) {
        (queue[id] = queue[id] || []).push((row.serials || [])[i] || null);
      });
      var serials = cards.map(function (card) { return (queue[card.id] || []).shift() || null; });
      return { title: game ? 'Game Pack \u00b7 ' + EGE.gamePacks.title(game)
                 : pack && pack.focus ? pack.name + ' \u00b7 ' + pack.title
                 : (spun ? 'Daily Spin \u00b7 ' : '') + (pack ? pack.name : 'Pack'),
               email: row.email, when: row.opened_at, cards: cards, serials: serials };
    }).slice(0, RECENT_MAX);
  }

  function agoText(iso) {
    var then = new Date(iso).getTime();
    if (isNaN(then)) { return ''; }
    var mins = Math.floor((Date.now() - then) / 60000);
    if (mins < 1) { return 'Just now'; }
    if (mins < 60) { return mins + ' min ago'; }
    var hours = Math.floor(mins / 60);
    if (hours < 24) { return hours + (hours === 1 ? ' hour ago' : ' hours ago'); }
    return whenText(iso);
  }

  function renderRecent() {
    var holder = byId('recentList');
    holder.innerHTML = '';
    var list = pulls();

    list.slice(0, state.recentShown).forEach(function (pull) {
      var tile = el('article', 'ege-pull');
      var head = el('div', 'ege-pull__head');
      var opener = playerByEmail(pull.email);
      var mine = String(pull.email || '').toLowerCase() === me();
      var who = el('div', 'ege-pull__who');
      if (opener) {
        var face = el('img', 'ege-avatar ege-avatar--sm');
        face.src = opener.headshot;
        face.alt = '';
        who.appendChild(face);
      }
      who.appendChild(el('strong', 'ege-pull__title',
        (mine ? 'You' : opener ? opener.first : 'Somebody') + ' \u00b7 ' + pull.title));
      head.appendChild(who);
      head.appendChild(el('span', 'fb-meta', agoText(pull.when)));
      tile.appendChild(head);

      var strip = el('div', 'ege-pull__cards');
      pull.cards.forEach(function (card, i) {
        var have = state.owned[card.id] || 0;
        var serials = pull.serials[i];
        var node = cardEl(card, { serials: serials });
        if (mine && !have) { node.classList.add('is-gone'); }
        pressable(node, describe(card) + (mine && !have ? ', no longer in your collection' : ''), function () {
          zoom(card, { owned: state.owned[card.id] || 0, sell: mine, tradeWith: mine ? null : pull.email, serials: serials });
        });
        strip.appendChild(node);
      });
      tile.appendChild(strip);
      holder.appendChild(tile);
    });

    if (!list.length) {
      holder.appendChild(el('p', 'fb-meta', state.recent === null
        ? (state.loaded ? 'The recent pulls could not be loaded.' : 'Loading\u2026')
        : 'Nobody has opened a pack yet.'));
    }

    byId('recentMore').hidden = list.length <= state.recentShown;
  }

  /* --- trades ----------------------------------------------------------- */

  var MAX_SIDE = 6;   /* the most cards either side of one offer; schema.sql agrees */

  function me() { return state.player ? state.player.email.toLowerCase() : ''; }

  function playerByEmail(email) {
    var e = String(email || '').toLowerCase();
    return EGE.players.filter(function (p) { return p.email && p.email.toLowerCase() === e; })[0] || null;
  }

  function firstName(email) {
    var p = playerByEmail(email);
    return p ? p.first : email;
  }

  /* Who there is to trade with: everybody else with an account. */
  function partners() {
    return EGE.playersWithAccounts().filter(function (p) { return p.email.toLowerCase() !== me(); });
  }

  function whenText(iso) {
    if (!iso) { return ''; }
    var d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  /* A row of cards, small, each one tappable to see it up close. */
  /* `serials` in step with `ids`: the serial picked for each, or 0. */
  function cardStrip(ids, emptyText, serials) {
    var strip = el('div', 'ege-trade__cards');
    var numbers = {};
    (ids || []).forEach(function (id, i) { if (serials && serials[i] > 0) { numbers[id] = [serials[i]]; } });
    var cards = (ids || []).map(EGE.cards.byId).filter(Boolean);
    if (!cards.length) {
      strip.appendChild(el('span', 'ege-trade__nothing', emptyText || 'Nothing'));
      return strip;
    }
    cards.forEach(function (card) {
      var node = cardEl(card, { serials: numbers[card.id] });
      pressable(node, describe(card), function () { zoom(card, { owned: state.owned[card.id] || 0, serials: numbers[card.id] }); });
      strip.appendChild(node);
    });
    return strip;
  }

  var STATUS_TEXT = { accepted: 'Done', declined: 'Declined', cancelled: 'Taken back', expired: 'Expired' };

  function tradeRow(t) {
    var mine = t.from_email.toLowerCase() === me();
    var other = mine ? t.to_email : t.from_email;
    var row = el('article', 'ege-trade ege-trade--' + t.status);

    var head = el('div', 'ege-trade__head');
    var who = el('div', 'ege-trade__who');
    var them = playerByEmail(other);
    if (them) {
      var face = el('img', 'ege-avatar ege-avatar--sm');
      face.src = them.headshot;
      face.alt = '';
      who.appendChild(face);
    }
    who.appendChild(el('strong', null, (mine ? 'To ' : 'From ') + (them ? them.name : other)));
    who.appendChild(el('span', 'fb-meta', whenText(t.created_at)));
    if (t.status === 'open' && !mine && (isNewTrade(t) || state.newTrades[t.id])) {
      who.appendChild(el('span', 'ege-trade__new', 'New'));
    }
    head.appendChild(who);
    if (t.status !== 'open') {
      head.appendChild(el('span', 'fb-tag' + (t.status === 'accepted' ? ' fb-tag--sage' : ' fb-tag--outline'),
        STATUS_TEXT[t.status] || t.status));
    }
    row.appendChild(head);

    /* Always from the reader's side: what you give, what you get. */
    var youGive = mine ? t.give : t.take;
    var youGet = mine ? t.take : t.give;
    var giveNos = mine ? t.give_serials : t.take_serials;
    var getNos = mine ? t.take_serials : t.give_serials;
    var sides = el('div', 'ege-trade__sides');
    var give = el('div', 'ege-trade__side');
    give.appendChild(el('span', 'ege-trade__label', 'You give'));
    give.appendChild(cardStrip(youGive, 'Nothing \u2014 a gift to you', giveNos));
    var get = el('div', 'ege-trade__side');
    get.appendChild(el('span', 'ege-trade__label', 'You get'));
    get.appendChild(cardStrip(youGet, mine ? 'Nothing \u2014 a gift from you' : 'Nothing', getNos));
    sides.appendChild(give);
    sides.appendChild(el('span', 'ege-trade__swap', '\u21c4'));
    sides.appendChild(get);
    row.appendChild(sides);

    if (t.status === 'open') {
      var actions = el('div', 'fb-row fb-row--wrap ege-trade__actions');
      if (mine) {
        actions.appendChild(el('span', 'fb-meta', 'Waiting on ' + firstName(other) + '.'));
        actions.appendChild(actionButton('Take it back', '', function (b) { answer(t, 'cancel', b); }));
      } else {
        actions.appendChild(actionButton('Accept', 'fb-btn--primary', function (b) { answer(t, 'accept', b); }));
        actions.appendChild(actionButton('Decline', '', function (b) { answer(t, 'decline', b); }));
      }
      row.appendChild(actions);
    }
    return row;
  }

  function actionButton(label, modifier, onClick) {
    var b = el('button', 'fb-btn fb-btn--sm ' + (modifier || ''), label);
    b.type = 'button';
    b.addEventListener('click', function () { onClick(b); });
    return b;
  }

  function answer(t, what, button) {
    button.disabled = true;
    say('', false);
    var call = what === 'cancel' ? EGE.cardStore.cancelTrade(t.id)
      : EGE.cardStore.respondTrade(t.id, what === 'accept');

    call.then(function (res) {
      if (!res.ok) { say(res.message, true); button.disabled = false; return; }
      if (res.status === 'expired') {
        say('That trade cannot go through any more: one of you no longer has a card it was for.', true);
      }
      /* Only a trade that went through moves any cards; anything else is
         just the trades read again. */
      if (res.status !== 'accepted') { refreshTrades(); return; }
      if (EGE.showcase) { EGE.showcase.forget(); }
      refresh();
    });
  }

  /* The trades read again and redrawn, and nothing else: what an offer
     sent, taken back or declined changes. An empty answer when there were
     trades is a read that failed, and leaves them as they were. */
  function refreshTrades() {
    var player = state.player;
    if (!player) { return Promise.resolve(); }
    refreshing += 1;
    return EGE.cardStore.tradesFor(player.email).then(function (trades) {
      if (state.player !== player || (!trades.length && state.trades.length)) { return; }
      state.trades = trades;
      renderTrades();
    }).then(function () { refreshing -= 1; }, function () { refreshing -= 1; });
  }

  function renderTrades() {
    var holder = byId('tradeList');
    holder.innerHTML = '';
    var trades = state.trades;

    var incoming = trades.filter(function (t) { return t.status === 'open' && t.to_email.toLowerCase() === me(); });
    var outgoing = trades.filter(function (t) { return t.status === 'open' && t.from_email.toLowerCase() === me(); });
    var done = trades.filter(function (t) { return t.status !== 'open'; }).slice(0, 6);

    [['Offers to you', incoming], ['Your offers', outgoing], ['Recent', done]].forEach(function (group) {
      if (!group[1].length) { return; }
      var section = el('section', 'ege-library__group');
      section.appendChild(el('h4', 'ege-library__title', group[0]));
      var list = el('div', 'ege-trades');
      group[1].forEach(function (t) { list.appendChild(tradeRow(t)); });
      section.appendChild(list);
      holder.appendChild(section);
    });

    if (!trades.length) {
      holder.appendChild(el('p', 'fb-meta', state.loaded
        ? 'No trades yet.'
        : 'Loading\u2026'));
    }

    byId('tradesCount').textContent = incoming.length
      ? incoming.length + (incoming.length === 1 ? ' offer waiting on you' : ' offers waiting on you')
      : '';
    byId('tradeNew').disabled = !state.loaded || !partners().length;
    var fresh = incoming.filter(isNewTrade).length;
    setBadge(fresh);
    tabBadge('tabTradesBadge', fresh);
    seeTrades();
  }

  /* Coming back to a page left open on Trades sees what came in meanwhile. */
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && state.player) { seeTrades(); }
  });

  /* An offer to this player they have not had on screen yet. */
  function isNewTrade(t) {
    return t.status === 'open' && t.to_email.toLowerCase() === me() && !t.seen_at;
  }

  /* With the Trades page on screen, the new offers on it are seen: they
     stop counting on the nav and the page button (here and on any other
     device), and keep their New tag until the page is left. */
  function seeTrades() {
    if (state.tab !== 'trades' || !state.loaded || document.visibilityState === 'hidden' ||
        !/^#cards\/trades\b/.test(window.location.hash)) { return; }
    var fresh = state.trades.filter(isNewTrade);
    if (!fresh.length) { return; }
    var ids = fresh.map(function (t) { return t.id; });
    var now = new Date().toISOString();
    fresh.forEach(function (t) { state.newTrades[t.id] = true; t.seen_at = now; });
    setBadge(0);
    tabBadge('tabTradesBadge', 0);
    EGE.cardStore.markTradesSeen(ids);
  }

  /* --- searching a pile of cards ------------------------------------------

     Each side of the trade builder has a Sort button over its cards, like
     the collection's on a phone, and everything for finding a card is in
     the menu under it: a search box (a player, a school, an opponent, a
     play, a season), then EGE or NFL, the kind, the player, the season,
     the rarity and the order. The button counts what is changed from the
     defaults, and the bin puts them all back. */
  var FIND_DEFAULT = { q: '', league: 'ege', kind: 'all', player: 'all', season: 'all', rarity: 'all', sort: 'rarity' };

  /* Everything a search can find a card by, in lower case. */
  var findText = {};
  function cardText(card) {
    if (!findText[card.id]) {
      var team = card.team || {};
      findText[card.id] = [card.player.name, card.position, team.school, card.versus, card.headline,
        card.line, card.text, card.event, card.season, card.week ? 'week ' + card.week : '', EGE.cards.rarity(card.rarity).name,
        card.reward ? 'reward' : card.kind === 'play' ? 'play' : 'performance', card.holo ? 'holo' : '', card.holo2 ? 'holo ii holo2' : '',
        card.eventKey ? EGE.cards.eventOf(card.eventKey).name : '', card.costume ? 'costume' : '',
        card.art ? 'card art' : '']
        .filter(Boolean).join(' ').toLowerCase();
    }
    return findText[card.id];
  }

  function finds(card, f) {
    if (!leagueFits(card, f.league)) { return false; }
    if (f.kind !== 'all' && card.kind !== f.kind) { return false; }
    if (!playerFits(card, f.player)) { return false; }
    if (f.season !== 'all' && String(card.season) !== f.season) { return false; }
    if (!rarityFits(card, f.rarity)) { return false; }
    var words = f.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) { return true; }
    var text = cardText(card);
    return words.every(function (w) { return text.indexOf(w) !== -1; });
  }

  /* Whether one more copy of a card would make a holo for whoever holds
     `counts` ({ id: copies }): two of it, or five, and so on. */
  function oneAway(card, counts) {
    var n = (counts && counts[card.id]) || 0;
    return mergeable(card) && n % EGE.cards.HOLO_OF === EGE.cards.HOLO_OF - 1;
  }

  /* A Sort button and its menu. `onChange` redraws whatever it sorts; the
     menu itself is never redrawn, so the search box keeps its place while
     it is typed in. `holo`, given, adds { label } to the orders: just the
     cards one more copy of would make a holo for whoever holds { counts() },
     rarest first. `want`, given, adds { label } the same way: just the cards
     a Want List is after ({ fits(card) }), rarest first; `start` 'want'
     opens on it, with the EGE and NFL cards both (neither button on) until
     one is picked. Hands back { node, sort(cards, first) }. */
  function finder(onChange, holo, want, start) {
    var f = Object.assign({}, FIND_DEFAULT);
    if (want && start === 'want') { f.sort = 'want'; f.league = 'all'; }
    var wrap = el('div', 'ege-finder');
    var toggle = el('button', 'fb-btn ege-filtertoggle ege-finder__toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-expanded', 'false');
    var menu = el('div', 'ege-finder__menu');
    menu.hidden = true;
    wrap.appendChild(toggle);
    wrap.appendChild(menu);

    function changes() {
      return Object.keys(FIND_DEFAULT).filter(function (k) {
        return k === 'q' ? Boolean(f.q.trim()) : f[k] !== FIND_DEFAULT[k];
      }).length;
    }

    function label() {
      var n = changes();
      toggle.innerHTML = EGE.icon.html('sort') + '<span>Sort</span>' + (n ? '<b class="ege-filtertoggle__count">' + n + '</b>' : '');
      toggle.setAttribute('aria-label', 'Sort and search' + (n ? ', ' + n + ' changed' : ''));
      clear.disabled = !n;
    }

    function open(on) {
      menu.hidden = !on;
      wrap.classList.toggle('is-open', on);
      toggle.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (on) { search.focus({ preventScroll: true }); }
    }
    toggle.addEventListener('click', function () { open(menu.hidden); });

    function changed() { label(); onChange(); }

    var search = el('input', 'fb-input ege-finder__search');
    search.type = 'search';
    search.placeholder = 'Search a player, team or play';
    search.setAttribute('aria-label', 'Search the cards');
    search.autocomplete = 'off';
    noAutocorrect(search);
    search.addEventListener('input', function () { f.q = search.value; changed(); });
    search.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); open(false); toggle.focus({ preventScroll: true }); }
    });
    menu.appendChild(search);

    /* EGE or NFL; the player drop-down is the league's own. */
    var kinds = el('div', 'ege-finder__kinds');
    function markLeague() {
      leagueChips.forEach(function (c) {
        var on = c.dataset.league === f.league;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var who = selects.player;
      who.innerHTML = '';
      who.setAttribute('aria-label', f.league === 'nfl' ? 'Team' : 'Player');
      whoOptions(f.league).forEach(function (o) { who.appendChild(new Option(o[1], o[0])); });
      who.value = f.player;
    }
    var leagueChips = LEAGUES.map(function (k) {
      var b = chip(k[1], f.league === k[0], function () {
        f.league = k[0];
        f.player = 'all';
        markLeague();
        changed();
      });
      b.classList.add('ege-filterchip');
      b.dataset.league = k[0];
      kinds.appendChild(b);
      return b;
    });
    menu.appendChild(kinds);

    function select(key, aria, options) {
      var s = el('select', 'fb-select ege-filterselect');
      s.setAttribute('aria-label', aria);
      options.forEach(function (o) { s.appendChild(new Option(o[1], o[0])); });
      s.value = f[key];
      s.addEventListener('change', function () { f[key] = s.value; changed(); });
      menu.appendChild(s);
      return s;
    }
    var selects = {
      kind: select('kind', 'Kind', KINDS),
      player: select('player', 'Player', whoOptions(f.league)),
      season: select('season', 'Season', [['all', 'Every season']].concat(EGE.seasonsPlayed().slice().reverse()
        .map(function (y) { return [String(y), String(y)]; }))),
      rarity: select('rarity', 'Rarity', [['all', 'All rarities']].concat(EGE.cards.RARITIES.map(function (r) {
        return [r.key, r.name];
      })).concat([['holo', 'Holo'], ['holo2', 'Holo II']]).concat(eventOptions())),
      sort: select('sort', 'Order', [['rarity', 'Rarest first'], ['points', 'Highest score'],
        ['newest', 'Newest pulls'], ['year', 'By year'], ['game', 'By game']]
        .concat(holo ? [['holo', holo.label]] : []).concat(want ? [['want', want.label]] : []))
    };

    var foot = el('div', 'ege-finder__foot');
    var clear = el('button', 'fb-btn ege-filterclear');
    clear.type = 'button';
    clear.title = 'Reset the search and sort';
    clear.setAttribute('aria-label', 'Reset the search and sort');
    clear.innerHTML = EGE.icon.html('delete');
    clear.addEventListener('click', function () {
      f = Object.assign({}, FIND_DEFAULT);
      search.value = '';
      Object.keys(selects).forEach(function (k) { selects[k].value = f[k]; });
      markLeague();
      changed();
    });
    var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary ege-finder__done', 'Done'), 'check');
    done.type = 'button';
    done.addEventListener('click', function () { open(false); toggle.focus({ preventScroll: true }); });
    foot.appendChild(clear);
    foot.appendChild(done);
    menu.appendChild(foot);

    label();
    return {
      node: wrap,
      /* What of `cards` the menu lets through, in its order; `first` is
         when each was first pulled, for Newest pulls. */
      sort: function (cards, first) {
        var only = f.sort === 'holo' && holo ? holo.counts() || {} : null;
        var wanted = f.sort === 'want' && want ? want.fits : null;
        return cards.filter(function (card) {
          return finds(card, f) && (!only || oneAway(card, only)) && (!wanted || wanted(card));
        }).sort(sorter(f.sort, first || {}));
      },
      changed: function () { return changes() > 0; },
      /* Showing the cards that would make a holo, and whether the copies
         that decides it are still being read. */
      holo: function () { return f.sort === 'holo'; },
      /* Showing the cards a Want List is after. */
      want: function () { return f.sort === 'want'; },
      waiting: function () { return f.sort === 'holo' && Boolean(holo) && holo.counts() === null; }
    };
  }

  /* --- the trade builder ------------------------------------------------- */

  /* `preset` starts it already filled in: { to: email, take: [card id] },
     from a card of somebody else's (tradeFor). What you give is still
     yours to pick, and nothing goes until Send. `wants`, from the Want
     List, opens both sides on the cards the two lists are after. */
  function openTradeBuilder(preset) {
    var ask = preset && preset.to ? preset : null;
    var startOn = ask && ask.wants ? 'want' : null;
    var build = { to: null, give: [], take: [], theirs: null, theirsFirst: {}, theirsLocks: {}, missing: null,
                  theirsSerials: {}, giveSerial: {}, takeSerial: {} };
    var stage = openOverlay('Propose a trade', 'ege-rip__stage--trade');
    var panel = el('div', 'fb-panel ege-tradebuilder');
    stage.appendChild(panel);

    var head = el('div', 'fb-panel__head');
    var pickLabel = el('label', 'ege-field ege-field--inline');
    pickLabel.appendChild(el('span', 'fb-eyebrow', 'Trade with'));
    var pick = el('select', 'fb-select');
    partners().forEach(function (p) { pick.appendChild(new Option(p.name, p.email)); });
    if (ask) { pick.value = ask.to; }
    pickLabel.appendChild(pick);
    head.appendChild(pickLabel);
    panel.appendChild(head);

    var cols = el('div', 'ege-tradecols');
    panel.appendChild(cols);

    var serialBox = el('div', 'ege-tradebuilder__serials');
    serialBox.hidden = true;
    panel.appendChild(serialBox);

    var foot = el('div', 'fb-panel__foot');
    var summary = el('span', 'fb-meta');
    var send = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Send the offer'), 'trade');
    send.type = 'button';
    foot.appendChild(summary);
    foot.appendChild(send);
    panel.appendChild(foot);

    /* One side of the offer: its title and count, its Sort button, and the
       cards. `side` says where its cards and its picks are, read afresh on
       every draw since the other side's change with who it is with.

       A collection can be hundreds of cards, so a side draws a few rows and
       adds more as its grid is scrolled, the way the binder does, and a tap
       only flips the card tapped: drawing both whole collections, and again
       on every tap, was the lag in trading (Sam, 2026-10-31). */
    function column(side) {
      var holder = el('div', 'ege-tradecol');
      var top = el('div', 'ege-tradecol__head');
      var title = el('h4', 'ege-item__name');
      var tag = el('span', 'fb-tag fb-tag--num');
      top.appendChild(title);
      top.appendChild(tag);
      holder.appendChild(top);
      var find = finder(function () { fill(); }, side.holo, side.want, startOn);
      holder.appendChild(find.node);
      var grid = el('div', 'ege-tradegrid');
      holder.appendChild(grid);
      cols.appendChild(holder);

      var list = [];      /* the cards the menu lets through, in its order */
      var drawn = 0;      /* how many of them are in the grid */
      var marker = el('div', 'ege-binder__more');
      marker.setAttribute('aria-hidden', 'true');
      var watch = window.IntersectionObserver ? new window.IntersectionObserver(function (entries) {
        var near = entries.some(function (e) { return e.isIntersecting; });
        if (near && marker.isConnected) { more(perRow(grid) * 4); }
      }, { root: grid, rootMargin: '0px 0px 360px 0px' }) : null;

      function count() { tag.textContent = side.picked().length + ' / ' + MAX_SIDE; }

      function fill() {
        var owned = side.owned();
        title.textContent = side.title();
        count();
        if (watch) { watch.unobserve(marker); }
        marker.remove();
        grid.innerHTML = '';
        grid.scrollTop = 0;
        list = [];
        drawn = 0;
        if (owned === null || find.waiting()) {
          grid.appendChild(el('p', 'fb-meta', 'Loading\u2026'));
          return;
        }
        /* An event's reward card never trades, so it is not offered. */
        var all = Object.keys(owned).map(EGE.cards.byId).filter(function (c) { return c && !c.reward; });
        list = find.sort(all, side.first());
        if (!list.length) {
          grid.appendChild(el('p', 'fb-meta', all.length && find.changed()
            ? 'Nothing here matches that. Try another search.' : side.none()));
          return;
        }
        /* At least down to the last card in the offer, so one asked for
           from its close-up is there to be scrolled to. */
        var picked = side.picked();
        var need = 0;
        list.forEach(function (card, i) { if (picked.indexOf(card.id) !== -1) { need = i + 1; } });
        more(Math.max(perRow(grid) * 6, need));
      }

      function more(n) {
        var upto = Math.min(list.length, drawn + n);
        var batch = document.createDocumentFragment();
        for (var i = drawn; i < upto; i += 1) { batch.appendChild(cardNode(list[i])); }
        drawn = upto;
        marker.remove();
        grid.appendChild(batch);
        if (drawn >= list.length) { return; }
        if (!watch) { more(list.length); return; }
        /* Watched afresh each time it moves, so it is checked again
           straight away: still in reach means another few rows. */
        grid.appendChild(marker);
        watch.unobserve(marker);
        watch.observe(marker);
      }

      /* An event's card none of whose copies are free yet is there, tagged
         with how long it has left, but cannot be picked. */
      function cardNode(card) {
        var owned = side.owned();
        var on = side.picked().indexOf(card.id) !== -1;
        var node = cardEl(card, { count: owned[card.id], serials: side.serials()[card.id] });
        var locked = !on && lockTag(node, side.locks(), owned, card.id);
        function mark(isOn) {
          node.classList.toggle('is-picked', isOn);
          node.setAttribute('aria-pressed', isOn ? 'true' : 'false');
          node.setAttribute('aria-label', describe(card) +
            (isOn ? ', in the offer' : locked ? ', traded too recently to trade again' : ''));
        }
        pressable(node, null, function () {
          var picked = side.picked();
          var at = picked.indexOf(card.id);
          if (at !== -1) {
            picked.splice(at, 1);
            mark(false);
          } else if (locked) {
            build.note = card.player.first + '\u2019s ' + eventOfCard(card).name + ' card was traded in the last ' +
              LOCK_HOURS + ' hours. It can be traded again in ' + waitText(lockedOf(side.locks(), card.id)[0]) + '.';
          } else if (picked.length < MAX_SIDE) {
            picked.push(card.id);
            mark(true);
          }
          count();
          summarize();
        });
        mark(on);
        return node;
      }

      return { fill: fill, grid: grid, holo: find.holo, want: find.want, side: side };
    }

    /* Each side's Sort menu can also show just the cards one more copy of
       would make a holo for the one who would get it: on their side, the
       cards that finish one of yours, and on yours, the cards that finish
       one of theirs (Sam, 2026-10-31). */
    var mineSide = column({
      title: function () { return 'You give'; },
      owned: function () { return state.owned; },
      first: function () { return state.first; },
      locks: function () { return state.locks; },
      picked: function () { return build.give; },
      serials: function () { return state.serials; },
      chosen: function () { return build.giveSerial; },
      none: function () { return 'No cards of yours to offer here.'; },
      holo: { label: 'Cards they can holo', counts: function () { return build.theirs; } },
      want: { label: 'Cards they want', fits: function (card) { return Wants.fitsAny(theirWants(build.to), card); } }
    });
    var theirsSide = column({
      title: function () { return 'You get from ' + firstName(build.to); },
      owned: function () { return build.theirs; },
      first: function () { return build.theirsFirst; },
      locks: function () { return build.theirsLocks; },
      picked: function () { return build.take; },
      serials: function () { return build.theirsSerials; },
      chosen: function () { return build.takeSerial; },
      none: function () { return firstName(build.to) + ' has no cards here.'; },
      holo: { label: 'Cards you can holo', counts: function () { return state.owned; } },
      want: { label: 'Cards you want', fits: function (card) { return Wants.fitsAny(myWants(), card); } }
    });

    function summarize() {
      var note = build.note;
      build.note = null;
      summary.textContent = note ? note
        : build.missing && !build.give.length ? build.missing
        : build.give.length
        ? 'You give ' + build.give.length + ', you get ' + build.take.length +
          (build.take.length ? '.' : ' \u2014 a gift.')
        : build.take.length
        ? 'You get ' + build.take.length + '. Pick what you give for ' + (build.take.length === 1 ? 'it.' : 'them.')
        : 'Pick at least one of your cards to offer.';
      send.disabled = !build.give.length || build.theirs === null;
      drawSerials();
    }

    /* Which serial goes (Sam, 2026-12-05: "You should be able to trade
       serials"): a picker for each card in the offer whose owner has more
       than one numbered copy. Left alone, the highest-numbered copy goes. */
    function serialChoices(side, label) {
      var list = [];
      side.picked().forEach(function (id) {
        var card = EGE.cards.byId(id);
        var nos = (side.serials()[id] || []).slice().sort(function (a, b) { return a - b; });
        if (!card || card.holo || nos.length < 2) { return; }
        var row = el('label', 'ege-tradebuilder__serial');
        row.appendChild(el('span', 'ege-tradebuilder__serialname', label + ': ' + card.player.name + ' \u00b7 ' +
          (card.event || 'WK' + card.week) + ' ' + card.season));
        var select = el('select', 'fb-select');
        var chosen = side.chosen();
        if (nos.indexOf(chosen[id]) === -1) { chosen[id] = nos[nos.length - 1]; }
        nos.forEach(function (n) { select.appendChild(new Option('#' + n, String(n), false, n === chosen[id])); });
        select.addEventListener('change', function () { chosen[id] = Number(select.value); });
        row.appendChild(select);
        list.push(row);
      });
      return list;
    }

    function drawSerials() {
      if (!mineSide || !theirsSide) { return; }
      serialBox.innerHTML = '';
      serialChoices(mineSide.side, 'You give').concat(serialChoices(theirsSide.side, 'You get'))
        .forEach(function (row) { serialBox.appendChild(row); });
      serialBox.hidden = !serialBox.firstChild;
    }

    /* The serial on each card going, in step with `ids`: the one picked,
       else the highest, so the offer says which copy it is. */
    function serialsFor(side, ids) {
      return ids.map(function (id) {
        var card = EGE.cards.byId(id);
        var nos = side.serials()[id] || [];
        if (!card || card.holo || !nos.length) { return 0; }
        return side.chosen()[id] || Math.max.apply(null, nos);
      });
    }

    /* Their side, and yours too while it is showing the cards that would
       finish one of their holos or are on their Want List, since that is
       about whoever it is with. */
    function drawTheirs() {
      theirsSide.fill();
      if (mineSide.holo() || mineSide.want()) { mineSide.fill(); }
      summarize();
    }

    /* `take` is what to ask them for straight away, once their cards are in
       and only what they still have. */
    function choose(email, take) {
      build.to = email;
      build.take = [];
      build.theirs = null;
      build.theirsFirst = {};
      build.theirsLocks = {};
      build.theirsSerials = {};
      build.takeSerial = {};
      build.missing = null;
      drawTheirs();
      Promise.all([EGE.cardStore.collectionFor(email), EGE.cardStore.tradeLocks(email)]).then(function (both) {
        var got = both[0];
        if (build.to !== email) { return; }
        build.theirs = got ? got.owned : {};
        build.theirsFirst = got ? got.first : {};
        build.theirsLocks = both[1] || {};
        build.theirsSerials = (got && got.serials) || {};
        var cooling = false;
        (take || []).forEach(function (id) {
          if (!freeCopies(build.theirs, build.theirsLocks, id)) { cooling = cooling || Boolean(build.theirs[id]); return; }
          if (build.take.length < MAX_SIDE) { build.take.push(id); }
        });
        if (take && take.length && !build.take.length) {
          build.missing = cooling
            ? firstName(email) + '\u2019s copy was traded in the last ' + LOCK_HOURS + ' hours and cannot be traded again yet.'
            : firstName(email) + ' does not have that card any more.';
        }
        drawTheirs();
        /* The card asked for, scrolled into sight in their side. */
        var on = theirsSide.grid.querySelector('.is-picked');
        if (on) {
          theirsSide.grid.scrollTop += on.getBoundingClientRect().top - theirsSide.grid.getBoundingClientRect().top - 18;
        }
      });
    }

    pick.addEventListener('change', function () { choose(pick.value); });

    send.addEventListener('click', function () {
      send.disabled = true;
      EGE.cardStore.proposeTrade(build.to, build.give.slice(), build.take.slice(),
        serialsFor(mineSide.side, build.give), serialsFor(theirsSide.side, build.take)).then(function (res) {
        if (!res.ok) {
          summary.textContent = res.message;
          send.disabled = false;
          return;
        }
        closeRip();
        refreshTrades();
      });
    });

    mineSide.fill();
    choose(pick.value, ask && pick.value === ask.to ? ask.take : null);
    /* Focus goes on the builder, not the drop-down: a phone opens a
       focused drop-down's picker straight away. */
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  }

  /* --- the Want List -------------------------------------------------------

     The NFL teams and players each player is looking for (Sam, 2026-11-06;
     data/card-wants.js), first on the Trades page, above the trades. Your
     list first, then everybody with a card on it or a list with a card of
     yours on it, read the way a trade is: what they have that you want, and
     what you have that they want, with Trade to open the builder on just
     those. */

  var Wants = EGE.cardWants;
  var WANT_STRIP = 5;      /* one row a side: five cards, or four and a "+N" */
  var WANT_SAVE_MS = 700;  /* a run of taps in the picker is one save */

  /* `timer` is a save waiting to go, `sending` how many are on their way:
     while either is, your own list as read is older than the page's. */
  var wantSave = { timer: null, sending: 0 };
  var wantAsked = 0;
  var wantAskSig = '';     /* what was last asked of card_want_holders */

  function myWants() { return (state.wants && state.wants[me()]) || []; }

  function theirWants(email) { return (state.wants && state.wants[String(email || '').toLowerCase()]) || []; }

  /* The want on your list for what `key` is for (any floor), or null. */
  function wantOn(key) {
    var t = Wants.target(key);
    return myWants().filter(function (k) { return Wants.target(k) === t; })[0] || null;
  }

  /* Puts the list straight on the page, and saves it a moment later. */
  function putWants(next) {
    if (!state.wants) { state.wants = {}; }
    state.wants[me()] = next;
    renderWants();
    window.clearTimeout(wantSave.timer);
    var player = state.player;
    wantSave.timer = window.setTimeout(function () {
      wantSave.timer = null;
      wantSave.sending += 1;
      EGE.cardStore.setWants(next).then(function (res) {
        wantSave.sending -= 1;
        if (state.player !== player) { return; }
        if (!res.ok) { say(res.message, true); return; }
        loadWantHolders(false);
      });
    }, WANT_SAVE_MS);
  }

  /* Everybody's lists as read. Your own stays as the page has it while a
     change to it is still on its way; null (not read) keeps what there
     was. */
  function takeWantLists(lists) {
    if (!lists) {
      if (!state.wants) { state.wantsFailed = true; }
      return;
    }
    if ((wantSave.timer || wantSave.sending) && state.wants) { lists[me()] = myWants(); }
    state.wants = lists;
    state.wantsFailed = false;
  }

  /* Puts what `key` is for on your list, or takes it off if it is on
     already. Hands back whether it is on now, or null when the list is
     full. */
  function toggleWant(key) {
    var on = wantOn(key);
    var list = myWants().slice();
    if (on) {
      list.splice(list.indexOf(on), 1);
      putWants(list);
      return false;
    }
    if (list.length >= Wants.MAX) { return null; }
    list.push(key);
    putWants(list);
    return true;
  }

  /* Who has what is on your list, one row an account, as a string to see
     whether a fresh read changed anything. */
  function holderSig(got) {
    return Object.keys(got || {}).sort().map(function (email) {
      var cards = got[email] || {};
      return email + '=' + Object.keys(cards).sort().map(function (id) { return id + 'x' + cards[id]; }).join(',');
    }).join(';');
  }

  /* Reads who has what your list is after (card_want_holders) and redraws
     the matches if it moved. `quiet` is the background check, which leaves
     everything as it is while the page is busy and tries again next time;
     `onlyIfNew` skips it when the question is the one already answered
     (the NFL cards landing again with photos, say). */
  function loadWantHolders(quiet, onlyIfNew) {
    var player = state.player;
    if (!player || !state.wants) { return Promise.resolve(); }
    var ask = Wants.ask(myWants());
    var sig = JSON.stringify(ask);
    if (onlyIfNew && sig === wantAskSig && state.wantHas) { return Promise.resolve(); }
    wantAskSig = sig;
    var asked = wantAsked += 1;
    return EGE.cardStore.wantHolders(ask).then(function (got) {
      if (state.player !== player || asked !== wantAsked || got === null) { return; }
      if (quiet && busy()) { return; }
      var moved = state.wantHas === null || holderSig(got) !== holderSig(state.wantHas);
      state.wantHas = got;
      if (moved) { renderWantMatches(); }
    });
  }

  /* Everybody's lists in one string, for the same. */
  function listsSig(lists) {
    return Object.keys(lists || {}).sort().map(function (email) {
      return email + '=' + (lists[email] || []).join(',');
    }).join(';');
  }

  /* A want's picture the way the live game's bets draw a player (Sam,
     2026-11-06; js/live.js mug): cut to a circle on his team's colour at
     60%, his team's mark at its bottom right. A team, or a player there is
     no picture of, is the mark in the circle alone. `team` is
     EGE.cardWants' { color, logo }. */
  function wantMug(team, photo) {
    var box = el('span', 'ege-cast__mug ege-wantmug');
    box.style.setProperty('--team', (team && team.color) || '#1d2416');
    var round = el('span', 'ege-cast__mugface');
    box.appendChild(round);
    function mark() {
      if (!team || !team.logo) { return el('span', 'ege-cast__logo'); }
      var img = el('img', 'ege-cast__logo');
      img.src = team.logo;
      img.alt = '';
      img.decoding = 'async';
      img.addEventListener('error', function () { img.remove(); });
      return img;
    }
    var badge = el('span', 'ege-cast__mugteam');
    function bare() {
      box.classList.add('is-mark');
      badge.remove();
      round.appendChild(mark());
    }
    if (!photo) { bare(); return box; }
    var img = el('img', 'ege-cast__mugimg');
    img.src = photo;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', function () { img.remove(); bare(); });
    round.appendChild(img);
    badge.appendChild(mark());
    box.appendChild(badge);
    return box;
  }

  /* One want on your list: its picture, its name, its floor, and an x to
     take it off. */
  function wantChip(key) {
    var w = Wants.parse(key);
    var info = w ? Wants.label(key) : null;
    if (!info) { return null; }
    var chipNode = el('span', 'ege-want ege-want--' + w.kind);
    chipNode.appendChild(wantMug(info.team, info.photo));
    var words = el('span', 'ege-want__words');
    words.appendChild(el('span', 'ege-want__name', info.name));
    if (info.floor) {
      var sub = el('span', 'ege-want__sub', info.floor);
      sub.style.color = EGE.cards.rarity(w.floor).color;
      words.appendChild(sub);
    }
    chipNode.appendChild(words);
    chipNode.title = info.name + (info.floor ? ', ' + info.floor : '');
    var x = el('button', 'ege-want__x');
    x.appendChild(EGE.icon('close'));
    x.type = 'button';
    x.setAttribute('aria-label', 'Take ' + info.name + ' off your Want List');
    x.addEventListener('click', function () { toggleWant(key); });
    chipNode.appendChild(x);
    return chipNode;
  }

  function renderWants() {
    var list = byId('wantsList');
    if (!list) { return; }
    list.innerHTML = '';
    var mine = myWants();
    byId('wantsCount').textContent = mine.length ? mine.length + ' / ' + Wants.MAX : '';
    byId('wantsAdd').disabled = !state.loaded || !state.wants;
    if (!state.wants) {
      list.appendChild(el('p', 'fb-meta', state.wantsFailed ? 'The Want List could not be loaded.' : 'Loading…'));
    } else if (!mine.length) {
      list.appendChild(el('p', 'fb-meta', 'Add the teams or players you are looking for.'));
    } else {
      mine.forEach(function (key) {
        var chipNode = wantChip(key);
        if (chipNode) { list.appendChild(chipNode); }
      });
    }
    renderWantMatches();
  }

  /* Everybody else with a card on your list, or a list with a card of
     yours on it: the most you want first. */
  function renderWantMatches() {
    var holder = byId('wantMatches');
    if (!holder) { return; }
    holder.innerHTML = '';
    if (!state.loaded || !state.wants) { return; }
    var mine = myWants();
    var rows = partners().map(function (p) {
      var email = p.email.toLowerCase();
      return {
        player: p,
        has: mine.length && state.wantHas ? Wants.matching(mine, state.wantHas[email]) : [],
        wants: Wants.matching(theirWants(email), state.owned)
      };
    }).filter(function (r) { return r.has.length || r.wants.length; })
      .sort(function (a, b) { return b.has.length - a.has.length || b.wants.length - a.wants.length; });

    if (!rows.length) {
      if (mine.length) {
        holder.appendChild(el('p', 'fb-meta', state.wantHas ? 'Nobody has a card on your list yet.' : 'Loading…'));
      }
      return;
    }
    rows.forEach(function (r) { holder.appendChild(wantRow(r)); });
  }

  function wantRow(r) {
    var row = el('article', 'ege-trade ege-wantmatch');
    var head = el('div', 'ege-trade__head');
    var who = el('div', 'ege-trade__who');
    var face = el('img', 'ege-avatar ege-avatar--sm');
    face.src = r.player.headshot;
    face.alt = '';
    who.appendChild(face);
    who.appendChild(el('strong', null, r.player.name));
    head.appendChild(who);
    function trade() { openTradeBuilder({ to: r.player.email, take: [], wants: true }); }
    var go = actionButton('Trade', 'fb-btn--primary', trade);
    go.title = 'Open a trade with ' + r.player.first + ', showing just these cards';
    head.appendChild(go);
    row.appendChild(head);

    var sides = el('div', 'ege-trade__sides');
    var theirNos = ((state.wantHas && state.wantHas.serials) || {})[String(r.player.email).toLowerCase()] || {};
    function theirs(card) { return theirNos[card.id] ? [theirNos[card.id]] : null; }
    function yours(card) { return state.serials[card.id] || null; }
    sides.appendChild(wantSide(r.has.length ? 'Has ' + r.has.length + ' you want' : 'Has none you want', r.has,
      function (card) { zoom(card, { tradeWith: r.player.email, serials: theirs(card) }); }, trade, theirs));
    sides.appendChild(el('span', 'ege-trade__swap', '⇄'));
    sides.appendChild(wantSide(r.wants.length ? 'Wants ' + r.wants.length + ' of yours' : 'Wants none of yours', r.wants,
      function (card) { zoom(card, { owned: state.owned[card.id] || 0, serials: yours(card) }); }, trade, yours));
    row.appendChild(sides);
    return row;
  }

  /* One side of a match: the rarest few in one row, each up close on a
     tap, and a "+N" for the rest that opens the trade. */
  function wantSide(label, cards, open, trade, serialsOf) {
    var side = el('div', 'ege-trade__side');
    side.appendChild(el('span', 'ege-trade__label', label));
    var strip = el('div', 'ege-trade__cards' + (cards.length ? ' ege-wantmatch__cards' : ''));
    if (!cards.length) { strip.appendChild(el('span', 'ege-trade__nothing', 'Nothing')); }
    var shown = cards.length > WANT_STRIP ? WANT_STRIP - 1 : cards.length;
    cards.slice(0, shown).forEach(function (card) {
      var node = cardEl(card, { serials: serialsOf(card) });
      pressable(node, describe(card), function () { open(card); });
      strip.appendChild(node);
    });
    if (cards.length > shown) {
      var more = el('button', 'ege-wantmatch__more', '+' + (cards.length - shown));
      more.type = 'button';
      more.setAttribute('aria-label', (cards.length - shown) + ' more, in the trade builder');
      more.addEventListener('click', trade);
      strip.appendChild(more);
    }
    side.appendChild(strip);
    return side;
  }

  /* --- picking what to want ------------------------------------------------

     Teams or Players along the top, then a search and a list to tap in and
     out, with a rarity floor for whatever is tapped in next. Every box is
     the same size, a long name cut short. Nothing waits on Done: each tap
     is on the list straight away. */
  var WANT_KINDS = [['team', 'Teams'], ['player', 'Players']];

  function openWantPicker() {
    if (!state.loaded || !state.wants) { return; }
    var kind = 'team';
    var stage = openOverlay('Want List', 'ege-rip__stage--trade');
    var panel = el('div', 'fb-panel ege-tradebuilder ege-wantpicker');
    stage.appendChild(panel);

    var head = el('div', 'fb-panel__head');
    var kinds = el('div', 'ege-finder__kinds ege-wantpicker__kinds');
    var kindChips = WANT_KINDS.map(function (k) {
      var b = chip(k[1], kind === k[0], function () {
        if (kind === k[0]) { return; }
        kind = k[0];
        search.value = '';
        draw();
      });
      b.classList.add('ege-filterchip');
      b.dataset.kind = k[0];
      kinds.appendChild(b);
      return b;
    });
    head.appendChild(kinds);
    panel.appendChild(head);

    var body = el('div', 'fb-panel__body fb-stack');
    var bar = el('div', 'ege-wantpicker__bar');
    var search = el('input', 'fb-input ege-wantpicker__search');
    search.type = 'search';
    search.autocomplete = 'off';
    noAutocorrect(search);
    search.addEventListener('input', function () { drawList(); });
    var floor = el('select', 'fb-select ege-filterselect ege-wantpicker__floor');
    floor.setAttribute('aria-label', 'Rarity');
    floor.appendChild(new Option('Any rarity', ''));
    Wants.floors().forEach(function (key) { floor.appendChild(new Option(EGE.cards.rarity(key).name + ' or better', key)); });
    bar.appendChild(search);
    bar.appendChild(floor);
    body.appendChild(bar);
    var list = el('div', 'ege-wantopts');
    body.appendChild(list);
    panel.appendChild(body);

    var foot = el('div', 'fb-panel__foot');
    var note = el('span', 'fb-meta');
    var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Done'), 'check');
    done.type = 'button';
    done.addEventListener('click', closeRip);
    foot.appendChild(note);
    foot.appendChild(done);
    panel.appendChild(foot);

    function counted(full) {
      note.textContent = full ? 'Your Want List is full. Take something off first.'
        : myWants().length + ' / ' + Wants.MAX + ' on your list';
    }

    /* One team or player to tap in or out; the floor picked goes with it
       when it goes in. */
    function option(kindOf, value, name, sub, team, photo) {
      var b = el('button', 'ege-wantopt');
      b.type = 'button';
      b.title = name;
      b.appendChild(wantMug(team, photo));
      var words = el('span', 'ege-wantopt__words');
      words.appendChild(el('span', 'ege-wantopt__name', name));
      var line = el('span', 'ege-wantopt__sub');
      words.appendChild(line);
      b.appendChild(words);
      function mark() {
        var on = wantOn(Wants.make(kindOf, value));
        var at = on ? Wants.parse(on) : null;
        b.classList.toggle('is-on', Boolean(on));
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        line.textContent = at && at.floor ? EGE.cards.rarity(at.floor).name + '+' : sub || '';
      }
      b.addEventListener('click', function () {
        var on = toggleWant(Wants.make(kindOf, value, floor.value));
        counted(on === null);
        mark();
      });
      mark();
      return b;
    }

    function drawList() {
      list.innerHTML = '';
      var words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var options;
      if (kind === 'team') {
        options = Wants.teams().filter(function (t) {
          var low = t.name.toLowerCase();
          return words.every(function (word) { return low.indexOf(word) !== -1; });
        }).map(function (t) { return option('team', t.key, t.name, '', t, null); });
      } else {
        options = Wants.players(search.value, 40).map(function (p) {
          return option('player', p.slug, p.name, p.sub, p.team, p.photo);
        });
      }
      if (!options.length) {
        list.appendChild(el('p', 'fb-meta', 'Nothing matches that.'));
        return;
      }
      options.forEach(function (node) { list.appendChild(node); });
    }

    function draw() {
      kindChips.forEach(function (b) {
        var on = b.dataset.kind === kind;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      search.placeholder = kind === 'team' ? 'Search a team' : 'Search a player';
      search.setAttribute('aria-label', search.placeholder);
      drawList();
    }

    counted(false);
    draw();
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  }

  /* --- the nav badge ----------------------------------------------------- */

  /* How many new offers this player has, a red count on Cards in the nav,
     so a trade does not sit unanswered because nobody opened the tab. It
     goes once the Trades page has been open with them on it (seeTrades). */
  function setBadge(count) {
    var badge = byId('navCardsBadge');
    if (!badge) { return; }
    badge.textContent = count;
    badge.hidden = !count;
    var link = byId('navCards');
    if (link) {
      link.setAttribute('aria-label', count ? 'Cards, ' + count + ' new trade offer' + (count === 1 ? '' : 's') : 'Cards');
    }
  }

  /* A count on one of the page buttons along the bottom. */
  function tabBadge(id, count) {
    var badge = byId(id);
    if (!badge) { return; }
    badge.textContent = count;
    badge.hidden = !count;
  }

  function refreshBadge() {
    var player = EGE.auth.currentPlayer();
    if (!player) { setBadge(0); return Promise.resolve(); }
    return EGE.cardStore.tradeStates(player.email).then(function (trades) {
      /* Left as it is when the trades could not be read. */
      if (!trades || EGE.auth.currentPlayer() !== player) { return; }
      var e = player.email.toLowerCase();
      setBadge(trades.filter(function (t) {
        return t.status === 'open' && t.to_email.toLowerCase() === e && !t.seen_at;
      }).length);
    });
  }

  /* --- the library ------------------------------------------------------ */

  function boosterName(key) {
    var item = EGE.shopItem ? EGE.shopItem(key) : null;
    return item ? item.name : '1.5x Booster';
  }

  /* What a set pays, in a line. An event set's card is that event's
     card: a Gold Rush card, a Halloween card. */
  function rewardText(set) {
    var rw = set.reward;
    var floor = EGE.cards.rarity(rw.floor).name;
    var ev = set.event ? EGE.cards.eventOf(set.event) : null;
    var parts = [(/^[AEIOU]/.test(floor) ? 'An ' : 'A ') + floor + '-or-better ' +
      (ev ? ev.name + ' card' : set.nfl ? 'NFL card' : 'card') + (rw.fromText ? ' (' + rw.fromText + ')' : '')];
    if (rw.diamonds) { parts.push(rw.diamonds + ' diamonds'); }
    if (rw.booster) { parts.push(boosterName(rw.booster)); }
    return parts.join(' \u00b7 ');
  }

  /* The reward line under a set, and once it is paid the card it pulled. */
  function rewardLines(tile, set, claim) {
    var reward = el('p', 'ege-set__reward');
    reward.appendChild(el('strong', null, 'Reward '));
    reward.appendChild(document.createTextNode(rewardText(set)));
    tile.appendChild(reward);

    var got = claim && claim.reward && claim.reward.card ? EGE.cards.byId(claim.reward.card) : null;
    if (got) {
      var line = el('p', 'ege-set__got');
      line.appendChild(document.createTextNode('Pulled '));
      var name = el('button', 'ege-linkbtn', EGE.cards.rarity(got.rarity).name + ' ' + got.player.first + ', ' + got.headline);
      name.type = 'button';
      name.addEventListener('click', function () { zoom(got, { owned: state.owned[got.id] || 0 }); });
      line.appendChild(name);
      tile.appendChild(line);
    }
  }

  /* What a reward rip says under the card: the diamonds and the booster. */
  function rewardExtras(rw) {
    var extras = [];
    if (rw && rw.diamonds) { extras.push('+' + rw.diamonds + ' diamonds'); }
    if (rw && rw.booster) {
      var name = boostersText(rw);
      extras.push((/^[0-9]/.test(name) && !(rw.boosters > 1) ? 'a ' : '') + name + ' in your shop inventory');
    }
    return extras;
  }

  /* A reward's booster, or its `boosters` of them: "2.5x Booster", "two
     2.5x Boosters". */
  function boostersText(rw) {
    var name = boosterName(rw.booster);
    var words = { 2: 'two ', 3: 'three ' };
    return rw.boosters > 1 ? (words[rw.boosters] || rw.boosters + ' ') + name + 's' : name;
  }

  /* Slots that want the same thing are one line with a pip each, so "ten
     play cards" is a row of ten rather than a list of ten. */
  function slotLines(filled) {
    var lines = [];
    filled.slots.forEach(function (one) {
      var last = lines[lines.length - 1];
      if (last && last.label === one.slot.label) { last.slots.push(one); return; }
      lines.push({ label: one.slot.label, slots: [one] });
    });

    var list = el('ul', 'ege-set__needs');
    lines.forEach(function (line) {
      var have = line.slots.filter(function (s) { return s.card; }).length;
      var item = el('li', 'ege-set__need' + (have === line.slots.length ? ' is-done' : '') +
        (line.slots.length > 5 ? ' ege-set__need--many' : ''));
      var pips = el('span', 'ege-set__pips');
      line.slots.forEach(function (s) {
        var pip = el('span', 'ege-set__pip' + (s.card ? ' is-filled' : ''));
        if (s.card) {
          pip.style.background = EGE.cards.rarity(s.card.rarity).color;
          pip.title = s.card.player.name + ' \u00b7 ' + s.card.headline + ' \u00b7 ' + s.card.season +
            (s.card.eventKey ? ' \u00b7 ' + eventOfCard(s.card).name + (s.card.costume ? ' costume' : '') : '');
        }
        pips.appendChild(pip);
      });
      item.appendChild(pips);
      item.appendChild(el('span', 'ege-set__label', line.label));
      if (line.slots.length > 1) {
        item.appendChild(el('span', 'ege-set__tally', have + '/' + line.slots.length));
      }
      list.appendChild(item);
    });
    return list;
  }

  function setTile(set, filled) {
    filled = filled || EGE.cards.fill(set, ownedIds());
    var claim = state.claims[set.key];
    var tile = el('article', 'ege-set' + (claim ? ' is-claimed' : filled.complete ? ' is-complete' : ''));

    var head = el('div', 'ege-set__head');
    head.appendChild(el('h4', 'ege-item__name', set.name));
    head.appendChild(el('span', 'fb-tag fb-tag--num' + (claim ? ' fb-tag--sage' : filled.complete ? ' fb-tag--clay' : ''),
      claim ? 'Claimed' : filled.have + ' / ' + filled.need));
    tile.appendChild(head);
    tile.appendChild(el('p', 'ege-item__text', set.blurb));

    var meter = el('div', 'fb-meter');
    var fill = el('div', 'fb-meter__fill' + (claim ? ' fb-meter__fill--alt' : ''));
    fill.style.width = (filled.need ? Math.round(filled.have / filled.need * 100) : 0) + '%';
    meter.appendChild(fill);
    tile.appendChild(meter);

    tile.appendChild(slotLines(filled));
    rewardLines(tile, set, claim);

    if (!claim && filled.complete) {
      var button = EGE.icon.add(el('button', 'fb-btn fb-btn--primary fb-btn--block', 'Claim the reward'), 'gift');
      button.type = 'button';
      button.addEventListener('click', function () { claimSet(set, filled, button); });
      tile.appendChild(button);
    }

    return tile;
  }

  function claimSet(set, filled, button) {
    button.disabled = true;
    say('', false);

    EGE.cardStore.claimSet(set, filled).then(function (res) {
      if (!res.ok) {
        say(res.message, true);
        button.disabled = false;
        return;
      }

      var isNew = res.card ? !state.owned[res.card.id] : false;
      var extras = rewardExtras(set.reward);

      /* Like a pack: the reward card stays face down, and out of the
         collection and the library, until it is put away. */
      if (res.card) {
        state.hold = true;
        walletChanged(null, res.diamonds);
        renderPacks();
        openRip({ title: set.name + ' complete', cards: [res.card], isNew: [isNew], extras: extras,
                  onClose: function () { reveal([res.card], [isNew]); } });
      } else {
        walletChanged(null, res.diamonds);
        refresh();
      }
    });
  }

  /* Where a set goes (Sam, 2026-11-06): 0 ready to claim, at the top; 1
     on the way, the nearest done first; 2 claimed, at the bottom. */
  function setTier(done, complete) { return done ? 2 : complete ? 0 : 1; }

  /* `items` ({ tier, have, need, at }) in that order: by tier, then the
     nearest done, then as they were. */
  function byTier(a, b) {
    return a.tier - b.tier ||
      (a.tier === 1 ? (b.need ? b.have / b.need : 0) - (a.need ? a.have / a.need : 0) : 0) ||
      a.at - b.at;
  }

  function renderLibrary() {
    var holder = byId('librarySets');
    holder.innerHTML = '';
    var sets = EGE.cards.sets();
    var owned = ownedIds();
    var items = sets.map(function (set, at) {
      var filled = EGE.cards.fill(set, owned);
      return { set: set, filled: filled, at: at, have: filled.have, need: filled.need,
               tier: setTier(Boolean(state.claims[set.key]), filled.complete) };
    }).sort(byTier);

    /* Ready to claim on top, then each group's sets on the way, then
       everything claimed. */
    function section(title, list) {
      if (!list.length) { return; }
      var node = el('section', 'ege-library__group');
      node.appendChild(el('h4', 'ege-library__title', title));
      var grid = el('div', 'ege-library__grid');
      list.forEach(function (item) { grid.appendChild(setTile(item.set, item.filled)); });
      node.appendChild(grid);
      holder.appendChild(node);
    }
    function tier(n) { return items.filter(function (item) { return item.tier === n; }); }

    section('Ready to claim', tier(0));
    var groups = [];
    sets.forEach(function (set) {
      var name = set.group || 'Collections';
      if (groups.indexOf(name) === -1) { groups.push(name); }
    });
    groups.forEach(function (name) {
      section(name, tier(1).filter(function (item) { return (item.set.group || 'Collections') === name; }));
    });
    section('Completed', tier(2));

    var claimed = tier(2).length;
    var ready = tier(0).length;
    byId('libraryCount').textContent = claimed + ' of ' + sets.length + ' claimed' +
      (ready ? ' \u00b7 ' + ready + ' ready to claim' : '');
    setsReady.library = ready;
    tabBadge('tabSetsBadge', setsReady.library + setsReady.event);
  }

  /* --- the Limited Time Event ---------------------------------------------

     The box over the Library while an event is on: the Gold Rush (Sam,
     2026-10-16), Halloween (Sam, 2026-10-26), the Air Raid (Sam,
     2026-11-06), DUOZ (Sam, 2026-11-23). For each one, how long it has
     left, its sets, each locked in once it is put together out of the
     event's cards, and the last one, every set it needs locked in, which
     pays the event's Iconic card. Hidden before an admin starts it, and a
     day after it is over, which it says until then. Locking a set in keeps
     it: its cards can be traded on afterwards. */
  var setsReady = { library: 0, event: 0 };
  var EVENT_AFTER = 24 * 3600 * 1000;

  /* What the banner says while each event is on. */
  var EVENT_TEXT = {
    'gold-rush': 'Gold Rush Packs in the Shop hold Sam\u2019s and Cooper\u2019s cards and every rushing touchdown, ' +
      'each with a GOLD RUSH sticker, and only those fill these sets. Each set pays its reward when you lock it ' +
      'in, and all six before it ends earn the Iconic GOLD RUSH card. A traded Gold Rush card can\u2019t be ' +
      'traded again for ' + LOCK_HOURS + ' hours.',
    'halloween': 'Only Halloween cards fill these sets. A traded one can\u2019t be traded again for ' +
      LOCK_HOURS + ' hours.',
    'air-raid': 'Only Air Raid cards fill these sets. A traded one can\u2019t be traded again for ' +
      LOCK_HOURS + ' hours.',
    'duoz': 'Only DUOZ cards fill these sets. A traded one can\u2019t be traded again for ' +
      LOCK_HOURS + ' hours.'
  };

  function eventShown(key) {
    var e = state.events[key];
    if (!e || !e.starts_at || !e.ends_at) { return false; }
    var now = Date.now();
    return now >= new Date(e.starts_at).getTime() && now < new Date(e.ends_at).getTime() + EVENT_AFTER;
  }

  function claimsOf(key) { return state.eventClaims[key] || (state.eventClaims[key] = {}); }

  /* How far a set is, with what the player has pulled from the event's
     packs for a set that wants a card they pulled. */
  function eventFill(set) {
    return EGE.cards.fill(set, ownedIds(), state.pulled[set.event] || {});
  }

  /* A set's cards as they were locked in, for a set whose cards may since
     have been traded away. */
  function lockedFill(set, claim) {
    var ids = claim.cards || [];
    var slots = set.slots.map(function (s, i) { return { slot: s, card: EGE.cards.byId(ids[i]) || null }; });
    return { slots: slots, have: set.slots.length, need: set.slots.length, complete: true };
  }

  function eventSetTile(ev, set, on) {
    var claim = claimsOf(ev.key)[set.key];
    var filled = claim ? lockedFill(set, claim) : eventFill(set);
    /* Ready to lock in only while the event is on. */
    var ready = !claim && filled.complete && on;
    var tile = el('article', 'ege-set ege-set--event ege-set--ev-' + ev.key +
      (claim ? ' is-claimed' : ready ? ' is-complete' : ''));

    /* A DUOZ set says whose duo it is over its name. */
    if (set.kicker) { tile.appendChild(el('span', 'ege-set__kicker', set.kicker)); }
    var head = el('div', 'ege-set__head');
    head.appendChild(el('h4', 'ege-item__name', set.name));
    head.appendChild(el('span', 'fb-tag fb-tag--num' + (claim ? ' fb-tag--sage' : ready ? ' fb-tag--clay' : ''),
      claim ? 'Locked in' : filled.have + ' / ' + filled.need));
    tile.appendChild(head);
    if (set.blurb) { tile.appendChild(el('p', 'ege-item__text', set.blurb)); }

    var meter = el('div', 'fb-meter');
    var fill = el('div', 'fb-meter__fill' + (claim ? ' fb-meter__fill--alt' : ''));
    fill.style.width = (filled.need ? Math.round(filled.have / filled.need * 100) : 0) + '%';
    meter.appendChild(fill);
    tile.appendChild(meter);

    tile.appendChild(slotLines(filled));
    if (set.reward) { rewardLines(tile, set, claim); }

    if (ready) {
      var button = EGE.icon.add(el('button', 'fb-btn fb-btn--primary fb-btn--block', 'Lock it in'), 'lock');
      button.type = 'button';
      button.title = 'Pays the reward' + (needed(ev, set) ? ' and counts toward the ' + ev.rewardName : '') +
        '. The cards stay yours.';
      button.addEventListener('click', function () { lockInSet(set, filled, button); });
      tile.appendChild(button);
    }
    return tile;
  }

  /* Whether the event's own card needs this set. */
  function needed(ev, set) {
    return EGE.cards.finalSets(ev.key).some(function (one) { return one.key === set.key; });
  }

  /* Locked in, the reward turns over like a Library set's: face down, and
     out of the collection and the sets, until it is put away. */
  function lockInSet(set, filled, button) {
    button.disabled = true;
    say('', false);
    EGE.cardStore.claimEventSet(set, filled).then(function (res) {
      if (!res.ok) { say(res.message, true); button.disabled = false; return; }
      claimsOf(set.event)[set.key] = {
        set_key: set.key,
        cards: filled.slots.map(function (one) { return one.card.id; }),
        reward: { card: res.card ? res.card.id : null }
      };
      walletChanged(null, res.diamonds);
      if (!res.card) { renderEvent(); refresh(); return; }
      var isNew = !state.owned[res.card.id];
      state.hold = true;
      renderPacks();
      openRip({ title: set.name + ' locked in', cards: [res.card], isNew: [isNew],
                extras: rewardExtras(set.reward),
                onClose: function () { reveal([res.card], [isNew]); } });
    });
  }

  /* The last set: every set it needs locked in, for the event's card. */
  function finalTile(ev, on) {
    var sets = EGE.cards.finalSets(ev.key);
    var claims = claimsOf(ev.key);
    var locked = sets.filter(function (set) { return claims[set.key]; }).length;
    var got = claims[ev.key];
    var reward = EGE.cards.byId(ev.reward);
    var ready = !got && locked === sets.length && on;
    var tile = el('article', 'ege-set ege-set--event ege-set--final ege-set--ev-' + ev.key +
      (got ? ' is-claimed' : ready ? ' is-complete' : ''));

    var head = el('div', 'ege-set__head');
    head.appendChild(el('h4', 'ege-item__name', ev.name));
    head.appendChild(el('span', 'fb-tag fb-tag--num' + (got ? ' fb-tag--sage' : ready ? ' fb-tag--clay' : ''),
      got ? 'Claimed' : locked + ' / ' + sets.length));
    tile.appendChild(head);

    var body = el('div', 'ege-set__final');
    if (reward) {
      var face = cardEl(reward, { serials: state.serials[reward.id] });
      face.classList.add('ege-set__prize');
      pressable(face, describe(reward), function () {
        zoom(reward, typeof state.owned[reward.id] === 'number' ? { owned: state.owned[reward.id], sell: true } : {});
      });
      body.appendChild(face);
    }
    var words = el('div', 'ege-set__finalwords');
    if (ev === EGE.cards.GOLD_RUSH) {
      words.appendChild(el('p', 'ege-item__text', 'Lock in every ' + ev.name + ' set before the event ends for ' +
        'the Iconic GOLD RUSH card. No pack holds it, and it never trades.'));
    }
    var prize = el('p', 'ege-set__reward');
    prize.appendChild(el('strong', null, 'Reward '));
    prize.appendChild(document.createTextNode(['The Iconic ' + ev.rewardName]
      .concat(ev.bonus.diamonds ? [ev.bonus.diamonds + ' diamonds'] : [])
      .concat(ev.bonus.booster ? [boostersText(ev.bonus)] : []).join(' \u00b7 ')));
    var list = el('ul', 'ege-set__needs');
    sets.forEach(function (set) {
      var done = Boolean(claims[set.key]);
      var item = el('li', 'ege-set__need' + (done ? ' is-done' : ''));
      var pips = el('span', 'ege-set__pips');
      pips.appendChild(el('span', 'ege-set__pip ege-set__pip--event' + (done ? ' is-filled' : '')));
      item.appendChild(pips);
      item.appendChild(el('span', 'ege-set__label', set.name));
      list.appendChild(item);
    });
    words.appendChild(list);
    body.appendChild(words);
    tile.appendChild(body);
    tile.appendChild(prize);

    if (ready) {
      var button = EGE.icon.add(el('button', 'fb-btn fb-btn--primary fb-btn--block', 'Claim the ' + ev.rewardName), 'gift');
      button.type = 'button';
      button.addEventListener('click', function () { claimFinal(ev, button); });
      tile.appendChild(button);
    }
    return tile;
  }

  function claimFinal(ev, button) {
    button.disabled = true;
    say('', false);
    EGE.cardStore.claimEventReward(ev.key).then(function (res) {
      if (!res.ok || !res.card) { say(res.message || 'The ' + ev.rewardName + ' could not be claimed.', true); button.disabled = false; return; }
      var isNew = !state.owned[res.card.id];
      claimsOf(ev.key)[ev.key] = { set_key: ev.key, cards: [] };
      /* Like a pack: face down, and out of the collection until it is put
         away. An Iconic, so it gets the longest turn there is. */
      state.hold = true;
      openRip({ title: ev.name + ' complete', cards: [res.card], isNew: [isNew],
                extras: ['Every ' + ev.name + ' set, locked in before it ended'].concat(rewardExtras(ev.bonus)),
                onClose: function () { reveal([res.card], [isNew]); } });
    });
  }

  /* Sets of an event's ready to lock in, and its card once they all are. */
  function eventReady(ev) {
    if (!eventOn(ev.key)) { return 0; }
    var claims = claimsOf(ev.key);
    var ready = EGE.cards.eventSets(ev.key).filter(function (set) {
      return !claims[set.key] && eventFill(set).complete;
    }).length;
    if (!claims[ev.key] && EGE.cards.finalSets(ev.key).every(function (set) { return claims[set.key]; })) {
      ready += 1;
    }
    return ready;
  }

  function renderEvent() {
    var panel = byId('eventPanel');
    if (!panel) { return; }
    var shown = EVENTS.filter(function (ev) { return eventShown(ev.key); });
    panel.hidden = !shown.length;
    setsReady.event = EVENTS.reduce(function (sum, ev) { return sum + eventReady(ev); }, 0);
    tabBadge('tabSetsBadge', setsReady.library + setsReady.event);
    if (!shown.length) { return; }

    var holder = byId('eventSets');
    holder.innerHTML = '';
    shown.forEach(function (ev) {
      var on = eventOn(ev.key);
      var row = state.events[ev.key];
      var sets = EGE.cards.eventSets(ev.key);
      var claims = claimsOf(ev.key);
      var block = el('div', 'ege-eventblock fb-stack fb-stack--lg');

      var banner = el('div', 'ege-event ege-event--' + ev.key);
      var title = el('div', 'ege-event__title');
      /* The Air Raid's logo says its name. */
      if (ev.markIsName) {
        var logo = el('img', 'ege-event__logo');
        logo.src = ev.mark;
        logo.alt = ev.name;
        logo.decoding = 'async';
        title.appendChild(logo);
      } else {
        title.appendChild(el('span', 'ege-event__name', ev.name));
      }
      var when = el('span', 'ege-event__when', on ? leftText(row.ends_at, ev.days) : 'Over');
      if (on) { when.dataset.ends = row.ends_at; when.dataset.days = ev.days; }
      title.appendChild(when);
      banner.appendChild(title);
      var locked = sets.filter(function (set) { return claims[set.key]; }).length;
      banner.appendChild(el('p', 'ege-event__text', on ? EVENT_TEXT[ev.key] || ''
        : 'The ' + ev.name + ' is over. You locked in ' + locked + ' of its ' + sets.length + ' sets' +
          (claims[ev.key] ? ' and earned the ' + ev.rewardName + '.' : '.') +
          ' Your ' + ev.name + ' cards stay in your collection.'));
      block.appendChild(banner);

      /* Ready to lock in first, then the nearest done, then what is locked
         in, the event's own card among them by the same rule. */
      var grid = el('div', 'ege-library__grid');
      var finals = EGE.cards.finalSets(ev.key);
      var tiles = sets.map(function (set, at) {
        var claim = claims[set.key];
        var filled = claim ? null : eventFill(set);
        return { at: at, have: filled ? filled.have : 1, need: filled ? filled.need : 1,
                 tier: setTier(Boolean(claim), Boolean(filled && filled.complete && on)),
                 tile: function () { return eventSetTile(ev, set, on); } };
      });
      var lockedIn = finals.filter(function (set) { return claims[set.key]; }).length;
      tiles.push({ at: sets.length, have: lockedIn, need: finals.length,
                   tier: setTier(Boolean(claims[ev.key]), lockedIn === finals.length && on),
                   tile: function () { return finalTile(ev, on); } });
      tiles.sort(byTier).forEach(function (item) { grid.appendChild(item.tile()); });
      block.appendChild(grid);
      holder.appendChild(block);
    });
  }

  /* Every half minute: the time left on each event's box and its pack, and
     the boxes and the packs coming and going as events start and end with
     the page left open. */
  var eventWasOn = null;

  function eventsOn() {
    return EVENTS.map(function (ev) { return eventOn(ev.key) ? '1' : '0'; }).join('');
  }

  function tickEvent() {
    var on = eventsOn();
    if (eventWasOn !== null && on !== eventWasOn) {
      eventWasOn = on;
      renderPacks();
      if (!state.hold) { renderEvent(); }
      return;
    }
    eventWasOn = on;
    Array.prototype.forEach.call(document.querySelectorAll('#cardsContent [data-ends]'), function (node) {
      node.textContent = node.classList.contains('ege-event__when')
        ? leftText(node.dataset.ends, node.dataset.days) : endsText(node.dataset.ends);
    });
  }

  /* --- the five pages ----------------------------------------------------

     Picked from the radio bar along the bottom of the screen. The page goes
     into the address as #cards/shop and so on, swapped in place rather than
     navigated to, so switching is instant and does not reload anything; a
     link or a refresh on #cards/shop opens on the shop. */
  var TABS = ['cards', 'players', 'shop', 'trades', 'achievements'];
  var TAB_TITLES = { cards: 'Cards', players: 'Player Cards', shop: 'Shop', trades: 'Trades',
                     achievements: 'Achievements' };

  /* A page not showing is parked rather than taken out of the page: its
     contents skip drawing (content-visibility: hidden, in site.css) but keep
     their layout, so coming back to a page full of cards does not lay every
     one of them out again. Browsers without it hide the page as before. */
  var PARK = Boolean(window.CSS && window.CSS.supports && window.CSS.supports('content-visibility', 'hidden'));

  /* The orange drop under the picked icon stretches wide and flat as it
     sets off, more the further it goes, and wobbles back to round as it
     lands, like the liquid in Apple's glass tab bars (Sam, 2026-10-31). A
     transform on the drop alone, so the compositor runs it and nothing is
     painted again. */
  function stretchDrop(far) {
    var drop = document.querySelector('#cardTabs .ege-cardtabs__drop');
    if (!drop || !drop.animate) { return; }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { return; }
    var wide = 1.12 + 0.06 * Math.min(far, 4);
    drop.animate([
      { transform: 'scale(1, 1)' },
      { transform: 'scale(' + wide + ', .88)', offset: 0.3 },
      { transform: 'scale(.96, 1.04)', offset: 0.68 },
      { transform: 'scale(1, 1)' }
    ], { duration: 520, easing: 'ease-out' });
  }

  function setTab(tab, fromRoute) {
    tab = String(tab || '').replace(/\/+$/, '');        /* #cards/trades/ too */
    var next = TABS.indexOf(tab) === -1 ? 'cards' : tab;
    var moved = next !== state.tab;
    var from = TABS.indexOf(state.tab);
    state.tab = next;

    Array.prototype.forEach.call(document.querySelectorAll('#cardsContent .ege-cardpage'), function (page) {
      var off = page.dataset.page !== next;
      if (PARK) {
        page.hidden = false;
        page.classList.toggle('is-parked', off);
        page.inert = off;
      } else {
        page.hidden = off;
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('#cardTabs input'), function (input) {
      input.checked = input.value === next;
      input.parentNode.classList.toggle('is-active', input.checked);
    });
    /* The slider glides under the picked icon, one fifth of the island per page. */
    byId('cardTabs').style.setProperty('--tab', TABS.indexOf(next));
    if (moved && from !== -1) { stretchDrop(Math.abs(TABS.indexOf(next) - from)); }
    byId('cardsTitle').textContent = TAB_TITLES[next];
    document.title = TAB_TITLES[next];

    var hash = '#cards' + (next === 'cards' ? '' : '/' + next);
    if (!fromRoute && window.location.hash !== hash && window.history && window.history.replaceState) {
      window.history.replaceState(null, '', hash);
    }
    if (moved && !fromRoute) { window.scrollTo(0, 0); }
    /* The binder measures itself to draw its first rows, and a hidden page
       measures as nothing. */
    if (moved && next === 'cards' && state.loaded && !state.hold) { renderCollection(); }
    /* Picking cards to sell is on the Cards page only. */
    if (moved && next !== 'cards' && state.sell) { sellMode(false); }
    /* Leaving the Trades page drops the New tags of the offers seen on it. */
    if (moved && next !== 'trades' && Object.keys(state.newTrades).length) {
      state.newTrades = {};
      if (state.loaded) { renderTrades(); }
    }
    if (next === 'trades') { seeTrades(); }
  }

  /* --- player cards ------------------------------------------------------ */

  function pctText(bonus) { return Math.round(bonus * 1000) / 10 + '%'; }

  /* About what one of his games pays at a rank: his games this season so
     far, or last season's before any are out. */
  function typicalBonus(player, rankKey) {
    /* An NFL teammate's, in diamonds and tenths of one. */
    if (player.nfl) { return EGE.nflCards ? EGE.nflCards.typicalBonus(player.slug, rankKey) : null; }
    var games = [];
    [EGE.currentSeason, EGE.currentSeason - 1].some(function (year) {
      games = EGE.gamesPlayed(player, year).filter(function (g) { return g.stats && !g.injured; })
        .map(function (g) { return EGE.cards.playerBonus(player, g.stats, year, rankKey); });
      return games.length > 0;
    });
    if (!games.length) { return null; }
    return Math.round(games.reduce(function (a, b) { return a + b; }, 0) / games.length);
  }

  function whole(n) { return Math.floor(n).toLocaleString('en-US'); }

  /* A Player Card's face, from Sam's sketch: PLAYER and the FPTS held
     across the top, his picture, his name and team · position, what the
     card has earned you with its bonus beside it, a bar to the next rank
     with how far there is to go, and the rank along the foot. Framed in
     the rank's colour, the size of a binder card and with its effects. `earned` is the diamonds
     it has paid in all, or null where that is not known; `custom` the
     photo its owner put on it, in place of the headshot. Drawn here for
     the Players page and by js/showcase.js for a player's own page. Not
     ranked yet, it is a grey card. */
  /* The team on a Player Card: an NFL player's Season Card's team that
     season, one of the six's that season, or his team now. */
  function cardTeam(pc) {
    var sc = pc.seasonCard || null;
    return (pc.nfl ? EGE.teams[pc.player.site] : EGE.teamFor(pc.player, sc ? sc.season : EGE.currentSeason)) || {};
  }

  function playerCardFace(pc, earned, custom, style) {
    var player = pc.player;
    var sc = pc.seasonCard || null;
    var rank = pc.rank;
    var key = rank ? rank.key : 'unranked';
    var team = cardTeam(pc);

    /* A binder card underneath (.ege-tcard): the same size as a play or
       performance card, and the same foil, sheen and glow for its rank. */
    var outer = el('div', 'ege-tcard ege-tcard--' + key + ' ege-plcard ege-plcard--' + key +
      (pc.nfl ? ' ege-plcard--nfl' : ''));
    outer.style.setProperty('--rarity', rank ? rank.color : '#8b9097');
    outer.style.setProperty('--ground', team.ground || '#2f4a2b');
    /* The name it carries is its owner's (the card editor's nickname), so
       the page's own nicknames (js/card-looks.js) leave it alone. */
    outer.setAttribute('data-realname', '');
    if (sc) { outer.classList.add('ege-plcard--season'); }
    var node = el('div', 'ege-tcard__face ege-plcard__face');
    outer.appendChild(node);

    var top = el('div', 'ege-plcard__top');
    top.appendChild(el('span', 'ege-plcard__kind', sc ? String(sc.season) : 'Player'));
    var fpts = el('span', 'ege-plcard__fpts');
    fpts.appendChild(el('b', null, whole(pc.points)));
    fpts.appendChild(document.createTextNode(' FPTS'));
    top.appendChild(fpts);
    node.appendChild(top);

    var frame = el('div', 'ege-plcard__photo');
    var photo = el('img');
    photo.src = custom || player.headshot;
    photo.alt = '';
    photo.loading = 'lazy';
    photo.decoding = 'async';
    if (pc.nfl) { standIn(photo, custom ? null : player.slug); }
    frame.appendChild(photo);
    node.appendChild(frame);

    var plate = el('div', 'ege-plcard__plate');
    var shownName = style && style.nickname ? style.nickname : player.name;
    var nameNode = el('div', 'ege-plcard__name', shownName);
    if (shownName.length > 14) { nameNode.classList.add('is-long'); }
    plate.appendChild(nameNode);
    var where = el('div', 'ege-plcard__team');
    if (team.logo) {
      var logo = el('img', 'ege-plcard__logo');
      /* On the light plate: the Jets' green mark rather than the white one. */
      logo.src = EGE.logoOnLight ? EGE.logoOnLight(team.logo) : team.logo;
      logo.alt = '';
      logo.loading = 'lazy';
      logo.addEventListener('error', function () { logo.remove(); });
      where.appendChild(logo);
    }
    where.appendChild(el('span', null,
      [team.school, !pc.nfl && EGE.positionFor ? EGE.positionFor(player) : player.position]
        .filter(Boolean).join(' \u00b7 ')));
    plate.appendChild(where);

    var earn = el('div', 'ege-plcard__earn');
    var about = rank && rank.bonus && !sc ? typicalBonus(player, rank.key) : null;
    if (pc.nfl && !sc) {
      /* What it pays a game, since what each teammate's has paid is not
         kept apart: the week's NFL Player Cards are paid together. */
      earn.appendChild(el('b', 'ege-plcard__pct', '+' + pctText(rank ? rank.bonus : 0)));
      if (about !== null) {
        earn.appendChild(document.createTextNode(' · ' + about));
        earn.appendChild(gem());
        earn.appendChild(document.createTextNode(' a game'));
      }
    } else {
      earn.appendChild(document.createTextNode('Earned '));
      if (earned !== null && earned !== undefined) {
        earn.appendChild(el('b', null, whole(earned)));
        earn.appendChild(gem());
      } else {
        earn.appendChild(el('b', null, '\u2014'));
      }
      earn.appendChild(document.createTextNode(' · '));
      earn.appendChild(el('b', 'ege-plcard__pct', (rank && rank.bonus ? '+' : '') + pctText(rank ? rank.bonus : 0)));
    }
    if (about !== null) { earn.title = 'About ' + about + ' diamonds on each of his games'; }
    plate.appendChild(earn);

    var bar = el('div', 'ege-plcard__bar');
    var fill = el('span', 'ege-plcard__fill');
    /* To the next rank; before any card, to the first one that pays. A
       Season Card's on the cards of him from its season only. */
    var next = rank ? pc.next : pc.ladder[0].bonus ? pc.ladder[0] : pc.ladder[1];
    var from = rank ? rank.points : 0;
    fill.style.width = (next
      ? Math.max(0, Math.min(100, (pc.points - from) / Math.max(1, next.points - from) * 100))
      : 100) + '%';
    bar.appendChild(fill);
    plate.appendChild(bar);
    plate.appendChild(el('div', 'ege-plcard__togo', next
      ? whole(Math.max(0, Math.ceil(next.points - pc.points))) + ' to ' + next.name
      : 'As high as it goes'));
    node.appendChild(plate);

    var foot = el('div', 'ege-plcard__foot');
    foot.appendChild(el('span', 'ege-plcard__rank', rank ? rank.name : 'Unranked'));
    foot.appendChild(el('span', null, sc ? 'Season' : pc.nfl ? 'NFL' : 'Career'));
    node.appendChild(foot);

    /* GOAT, the rung no binder card reaches, gets four sparkles on its
       platinum frame. */
    if (key === 'goat') {
      for (var i = 1; i <= 4; i += 1) {
        outer.appendChild(el('span', 'ege-plcard__spark ege-plcard__spark--' + i));
      }
    }
    return outer;
  }

  /* What each Player Card has paid this account, every season:
     { slug: diamonds }, or null before the awards are read. */
  function earnedTotals() {
    if (!state.pcAwards) { return null; }
    var totals = {};
    state.pcAwards.forEach(function (row) {
      var m = /^pc-(.+)-w\d+$/.exec(row.award_key);
      if (m) { totals[m[1]] = (totals[m[1]] || 0) + (row.diamonds || 0); }
    });
    return totals;
  }

  function earnedFrom(slug) {
    var totals = earnedTotals();
    return totals ? totals[slug] || 0 : null;
  }

  /* A small button that is just an icon from icon/cardtabs, drawn as a mask
     in the button's own ink. `label` is its tooltip and what a screen
     reader says. */
  function iconButton(className, icon, label) {
    var button = el('button', 'fb-btn fb-btn--sm ege-iconbtn ' + className);
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label', label);
    if (icon) { button.appendChild(el('span', 'ege-iconbtn__icon ege-iconbtn__icon--' + icon)); }
    return button;
  }

  /* A Player Card and, beside it, what it means: his name, how far it is
     to the next rank, what it has earned and pays a game, and the buttons
     to see his cards and (on your own) put a photo on it. `whose` is the
     account the cards belong to: { mine, first, email, earned, photos }. */
  function playerCardEl(pc, whose) {
    if (pc.seasonCard) { return seasonCardEl(pc, whose); }
    var player = pc.player;
    var rank = pc.rank;
    var earned = !pc.nfl && whose.earned ? (whose.earned[player.slug] || 0) : null;
    var photo = whose.photos ? whose.photos[photoKey(pc)] || null : null;
    var style = whose.styles ? whose.styles[photoKey(pc)] || null : null;
    var node = el('article', 'ege-pcard');
    /* Your own opens the card editor; somebody else's opens up close, the
       way it does off a showcase. */
    var face = playerCardFace(pc, earned, photo, style);
    var editable = whose.mine && pc.copies > 0;
    pressable(face, player.name + ' Player Card, ' + (rank ? rank.name : 'unranked') +
      (editable ? ', edit' : ', up close'), function () {
      if (editable) { openCardEditor(pc); return; }
      zoomPlayer(Object.assign({}, pc, { earned: earned, photo: photo, style: style }),
        { whose: whose.mine ? null : whose.first });
    });
    node.appendChild(face);

    var body = el('div', 'ege-pcard__body');
    body.appendChild(el('h4', 'ege-item__name', player.name));
    body.appendChild(el('span', 'fb-meta', pc.copies
      ? whole(pc.points) + ' FPTS from ' + pc.copies + (pc.copies === 1 ? ' card' : ' cards') +
        ' · ' + pc.distinct + ' different'
      : (whose.mine ? 'No cards of his yet.' : whose.first + ' has no cards of his yet.')));

    /* Progress to the next rank, in the colour of the one held. */
    var next = rank ? pc.next : pc.ladder[1];
    var from = rank ? rank.points : 0;
    var meter = el('div', 'fb-meter ege-pcard__meter');
    var fill = el('div', 'fb-meter__fill');
    fill.style.width = (next ? Math.max(0, Math.min(100, (pc.points - from) / Math.max(1, next.points - from) * 100)) : 100) + '%';
    fill.style.background = rank ? rank.color : '#8b9097';
    meter.appendChild(fill);
    body.appendChild(meter);
    body.appendChild(el('p', 'ege-pcard__next', !pc.copies
      ? 'One ' + player.first + ' card starts it, and ' + whole(next.points) + ' FPTS makes it ' + next.name + '.'
      : next ? whole(Math.max(0, Math.ceil(next.points - pc.points))) + ' more FPTS to ' + next.name +
               ' (' + whole(next.points) + ').'
      : rank.name + '. As high as it goes.'));

    /* What it has earned, and what it pays now. */
    var pays = el('p', 'ege-pcard__bonus');
    if (earned !== null) {
      pays.appendChild(document.createTextNode('Earned '));
      var amount = el('strong', 'ege-pcard__amount', whole(earned));
      amount.appendChild(gem());
      pays.appendChild(amount);
      pays.appendChild(document.createTextNode(' so far. '));
    }
    if (rank && rank.bonus) {
      var about = typicalBonus(player, rank.key);
      var rate = el('span', 'ege-pcard__rate', '+' + pctText(rank.bonus));
      rate.appendChild(gem());
      pays.appendChild(rate);
      pays.appendChild(document.createTextNode(pc.nfl
        ? (about !== null ? ' · about ' + about + ' a game.' : '.')
        : ' of his game diamonds' + (about !== null ? ', about ' + about + ' a game.' : '.')));
    } else {
      pays.appendChild(document.createTextNode('No bonus until Uncommon.'));
    }
    body.appendChild(pays);

    var row = el('div', 'ege-pcard__actions');
    /* Two icon buttons, Sam's cards and player marks in the button's ink:
       his cards in the binder, and (on your own) a photo of yours on it. */
    var see = iconButton('ege-pcard__see', 'cards', 'See ' + player.first + '\u2019s cards');
    see.disabled = !pc.copies;
    see.addEventListener('click', function () {
      state.filter.league = pc.nfl ? 'nfl' : 'ege';
      state.filter.player = player.slug;
      setTab('cards');
      if ((state.view || null) !== (whose.mine ? null : whose.email)) {
        pickView(whose.mine ? null : whose.email);
      } else {
        renderFilters();
        renderCollection();
      }
    });
    row.appendChild(see);

    /* Your own: the card editor (photo, avatar and nickname). */
    if (whose.mine) { row.appendChild(editButton(pc)); }
    row.appendChild(shareButtons(function () { return playerCardFace(pc, earned, photo, style); },
      player.name + ' player card'));
    body.appendChild(row);

    node.appendChild(body);
    return node;
  }

  /* --- the card editor (Sam, 2026-11-18) -----------------------------------

     Tapping one of your own Player Cards (or its Edit button) opens it in
     the editor: its photo, the avatar cut out of it and a nickname (Sam
     cut the colours, patterns and fonts, 2026-11-18). The same for a
     Season Card, which has its own ('s:{season}:{slug}', photoKey) rather
     than his career card's. The photo saves the way it always
     has (set_card_photo); the rest is card_styles (js/card-looks.js), kept
     on Save.

     A Team Card (Sam, 2026-12-02: "change the name and picture for team
     cards") takes a name and a photo, 't:{team}', on the card alone: no
     circle and no switches, since nothing past the card shows a team's
     face or name in its place. */

  function editButton(pc) {
    /* A pencil, an icon button like the two beside it. */
    var b = iconButton('ege-pcard__edit', null, 'Edit this card');
    b.appendChild(EGE.icon('edit'));
    var held = pc.isTeam ? pc.cards : pc.copies;
    b.disabled = !held;
    if (!held) { b.title = 'Collect a ' + (pc.isTeam ? pc.team.short : pc.player.first) + ' card first.'; }
    b.addEventListener('click', function () { openCardEditor(pc); });
    return b;
  }

  function savedStyle(pc) { return (state.styles && state.styles[photoKey(pc)]) || null; }

  function draftFrom(pc) {
    var s = savedStyle(pc) || {};
    return { nickname: s.nickname || '', avatar: s.avatar || null,
             show_name: s.show_name !== false, show_face: s.show_face !== false };
  }

  /* What a draft saves as, with the NFL player's real name and id so this
     browser can find him on a page before it has read any NFL cards. */
  function styleOf(pc, d) {
    var style = { nickname: String(d.nickname || '').replace(/\s+/g, ' ').trim(), avatar: d.avatar || null,
                  show_name: d.show_name !== false, show_face: d.show_face !== false };
    if (pc.isTeam) {
      if (style.nickname === pc.team.short) { style.nickname = ''; }
      style.avatar = null;
      return style;
    }
    if (style.nickname === pc.player.name) { style.nickname = ''; }
    if (pc.nfl) {
      style.name = pc.player.name;
      style.espn = pc.player.espn ? String(pc.player.espn) : null;
    }
    return style;
  }

  function isBlank(style) {
    return !style.nickname && !style.avatar;
  }

  function earnedFor(pc) {
    if (pc.isTeam) { return teamEarned({ mine: true }, pc.key); }
    if (pc.seasonCard) { return seasonEarned(pc.seasonCard.season, pc.player.slug); }
    return pc.nfl ? null : earnedFrom(pc.player.slug);
  }

  /* The card as the editor shows it: a Team Card's face or a Player
     Card's. */
  function editorFace(pc, photo, nickname) {
    return pc.isTeam ? teamCardFace(pc, earnedFor(pc), photo, { nickname: nickname })
      : playerCardFace(pc, earnedFor(pc), photo, { nickname: nickname });
  }

  function openCardEditor(pc, draft) {
    var player = pc.player;
    var d = draft || draftFrom(pc);
    var stage = openOverlay('Edit card', 'ege-rip__stage--zoom ege-rip__stage--editor');
    var wrap = el('div', 'ege-editor');
    var preview = el('div', 'ege-editor__card');
    var side = el('div', 'ege-editor__controls');
    wrap.appendChild(preview);
    wrap.appendChild(side);
    stage.appendChild(wrap);

    var photo = state.photos ? state.photos[photoKey(pc)] || null : null;

    function paint() {
      preview.innerHTML = '';
      preview.appendChild(editorFace(pc, photo, d.nickname.trim()));
    }

    function section(label) {
      var box = el('div', 'ege-editor__row');
      box.appendChild(el('span', 'fb-eyebrow ege-editor__label', label));
      side.appendChild(box);
      return box;
    }

    /* The nickname: a Team Card's name, in place of the team's own. */
    var nickLabel = pc.isTeam ? 'Name' : 'Nickname';
    var nickBox = section(nickLabel);
    var input = el('input', 'fb-input ege-editor__nick');
    input.type = 'text';
    input.maxLength = EGE.cardLooks.NICKNAME_MAX;
    input.value = d.nickname;
    input.placeholder = pc.isTeam ? pc.team.short : player.name;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', nickLabel);
    noAutocorrect(input);
    input.addEventListener('input', function () { d.nickname = input.value; paint(); });
    nickBox.appendChild(input);

    /* The photo, and the circle cut from it for the League page (a Team
       Card's photo has no circle). */
    var picBox = section('Photo');
    var pics = el('div', 'ege-editor__pics');
    if (!pc.isTeam) {
      var circle = el('button', 'ege-editor__avatar' + (d.avatar ? '' : ' is-empty'));
      circle.type = 'button';
      circle.title = d.avatar ? 'Move the circle' : 'Cut a circle out of the photo';
      circle.setAttribute('aria-label', circle.title);
      circle.style.setProperty('--ground', cardTeam(pc).ground || '#2f4a2b');
      var face = el('img');
      face.src = d.avatar || photo || player.headshot;
      face.alt = '';
      circle.appendChild(face);
      circle.disabled = !photo && !d.avatar;
      circle.addEventListener('click', function () {
        if (!photo) { return; }
        var img = new Image();
        img.onload = function () {
          cropPhoto(pc, { img: img, url: photo, keep: true, data: true }, null, { circle: true, draft: d, only: true });
        };
        img.src = photo;
      });
      pics.appendChild(circle);
    }
    var up = EGE.icon.add(el('button', 'fb-btn fb-btn--sm', photo ? 'Change' : 'Upload'), 'photo');
    up.type = 'button';
    var limited = pc.isTeam ? 't:' : pc.seasonCard ? 's:' : null;
    var full = Boolean(limited) && !photo && photosUp(limited) >= (pc.isTeam ? TEAM_PHOTOS : SEASON_PHOTOS);
    up.disabled = state.photos === null || full;
    if (full) { up.title = 'Twelve ' + (pc.isTeam ? 'Team' : 'Season') + ' Card photos are up. Take one down first.'; }
    up.addEventListener('click', function () { choosePhoto(pc, d); });
    pics.appendChild(up);
    if (photo) {
      var drop = EGE.icon.add(el('button', 'fb-btn fb-btn--sm', 'Remove'), 'delete');
      drop.type = 'button';
      drop.addEventListener('click', function () {
        drop.disabled = true;
        EGE.cardStore.clearCardPhoto(photoKey(pc)).then(function (res) {
          if (!res.ok) { say(res.message, true); drop.disabled = false; return; }
          if (state.photos) { delete state.photos[photoKey(pc)]; }
          if (EGE.showcase) { EGE.showcase.forget(); }
          d.avatar = null;
          openCardEditor(pc, d);
        });
      });
      pics.appendChild(drop);
    }
    picBox.appendChild(pics);

    /* Whether the nickname and the avatar go past the card (Sam,
       2026-11-18): the nickname across the site (an NFL player's Season
       Card's on the League page that season), the avatar in the League
       page's faces. One of the six's Season Cards keeps both on the card
       anyway, so it has no switches, and nor has a Team Card. */
    if (!pc.isTeam && !(pc.seasonCard && pc.seasonCard.ege)) {
      var showBox = section('Elsewhere on the site');
      showBox.appendChild(editorSwitch('Nickname', pc.seasonCard
        ? 'On the League page while it shows ' + pc.seasonCard.season
        : 'In place of his name across the site', d, 'show_name'));
      showBox.appendChild(editorSwitch('Avatar', 'In his circles on the League page', d, 'show_face'));
    }

    var status = el('p', 'ege-rip__hint ege-editor__status');
    status.setAttribute('role', 'status');
    side.appendChild(status);

    var actions = el('div', 'ege-rip__actions');
    var reset = EGE.icon.add(el('button', 'fb-btn', 'Reset'), 'refresh');
    reset.type = 'button';
    reset.addEventListener('click', function () {
      openCardEditor(pc, { nickname: '', avatar: null, show_name: true, show_face: true });
    });
    var save = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Save'), 'save');
    save.type = 'button';
    save.addEventListener('click', function () {
      var style = styleOf(pc, d);
      save.disabled = true;
      reset.disabled = true;
      status.textContent = 'Saving…';
      saveStyle(pc, style).then(function (res) {
        if (!res.ok) {
          status.textContent = res.message;
          save.disabled = false;
          reset.disabled = false;
          return;
        }
        closeRip();
        renderPlayerCards();
      });
    });
    actions.appendChild(reset);
    actions.appendChild(save);
    stage.appendChild(actions);

    paint();
  }

  /* One of the editor's switches: `d[key]` on or off. */
  function editorSwitch(label, title, d, key) {
    var row = el('div', 'ege-editor__switch');
    row.title = title;
    var name = el('span', 'ege-editor__switchname', label);
    row.appendChild(name);
    var b = el('button', 'fb-switch' + (d[key] !== false ? ' is-on' : ''));
    b.type = 'button';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', d[key] !== false ? 'true' : 'false');
    b.setAttribute('aria-label', label + ' elsewhere on the site');
    b.appendChild(el('span', 'fb-switch__knob'));
    b.addEventListener('click', function () {
      d[key] = d[key] === false;
      b.classList.toggle('is-on', d[key]);
      b.setAttribute('aria-checked', d[key] ? 'true' : 'false');
    });
    row.appendChild(b);
    return row;
  }

  function saveStyle(pc, style) {
    var key = photoKey(pc);
    return EGE.cardStore.setCardStyle(key, style).then(function (res) {
      if (!res.ok) { return res; }
      state.styles = state.styles || {};
      if (isBlank(style)) { delete state.styles[key]; } else { state.styles[key] = style; }
      EGE.cardLooks.update(key, isBlank(style) ? null : style);
      if (EGE.showcase) { EGE.showcase.forget(); }
      return res;
    });
  }

  /* An avatar: the frame's circle of the picture, AVATAR px across, with
     nothing outside the circle. Null if it will not come small enough. */
  var AVATAR = 192;
  function circleCanvas(img, view, size) {
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, view.sx, view.sy, view.sw, view.sh, 0, 0, size, size);
    return canvas;
  }

  /* See-through outside the circle and wherever the picture is (a PNG
     cut-out), so the team colour shows behind it on the League page. A
     browser that cannot write WebP writes a PNG, smaller until it fits. */
  function circleToDataUrl(img, view) {
    var out = '';
    [1, 0.8, 0.66].some(function (k) {
      var canvas = circleCanvas(img, view, Math.round(AVATAR * k));
      return [0.85, 0.7, 0.55].some(function (quality) {
        out = canvas.toDataURL('image/webp', quality);
        if (out.indexOf('data:image/webp') !== 0) { out = canvas.toDataURL('image/png'); }
        return out.length <= 45000;
      });
    });
    return out.length <= 45000 ? out : null;
  }

  /* --- Season Cards (Sam, 2026-11-18) ---------------------------------------

     One player's finished season, an NFL player's or one of the six's,
     bought in the Shop (Season Cards, renderSeasonShop). Each week of every
     season after, it pays what his game in that week of its own season was
     worth, more at a higher rank, which only the cards of him from that
     season climb (data/nfl-cards.js SEASON_CARD; Postgres does the paying).
     On the Players page they are the SEASON tab, best first. */

  /* What a Season Card has paid this account, all told. */
  function seasonEarned(season, slug) {
    var e = state.seasonEarned;
    return e ? e.all[season + ':' + slug] || 0 : null;
  }

  /* Where a Season Card's season was played: the NFL team's city, or one
     of the six's team that year. */
  function seasonTeamName(team, ege) {
    if (!team) { return null; }
    if (ege) { return EGE.teams[team] ? EGE.teams[team].school : null; }
    return EGE.nfl.teams[team] ? EGE.nfl.city(team) : null;
  }

  function seasonPc(row, whose, owned) {
    var ege = Boolean(row.ege);
    var player;
    if (ege) {
      player = EGE.playerBySlug(row.slug);
      if (!player) { return null; }
    } else {
      var sim = row.team && EGE.nfl.teams[row.team] ? row.team : null;
      var parts = String(row.name).split(' ');
      var known = EGE.nflCards && EGE.nflCards.loaded() ? EGE.nflCards.playerOf(row.slug) : null;
      player = {
        slug: row.slug, name: row.name, first: parts[0], last: parts.slice(1).join(' ') || parts[0],
        position: row.pos, espn: row.espn || null, site: sim ? EGE.nfl.teams[sim].site : null, nfl: true,
        headshot: known && known.headshot && (!row.espn || String(known.espn) === String(row.espn)) ? known.headshot
          : row.espn ? EGE.espnHeadshot(row.espn, false, 350, 254) : NFL_STANDIN
      };
    }
    var ranked = EGE.nflCards.seasonRank(row, owned || {});
    var key = row.season + ':' + row.slug;
    var earned = whose.seasonEarned ? whose.seasonEarned.all[key] || 0 : null;
    var thisYear = whose.seasonEarned ? whose.seasonEarned.now[key] || 0 : 0;
    var season = Number(row.season);
    var games = row.games;
    var fpts = Number(row.points) || 0;
    var pays = row.pays || 0;
    var team = row.team || null;
    /* One of the six's: his season as the season files have it now. */
    var q = ege ? EGE.nflCards.egeSeasonQuote(player, season) : null;
    if (q) {
      games = q.games;
      fpts = q.points;
      pays = q.live ? q.soFar : q.pays;
      team = q.team || team;
    }
    var weeks = q ? q.weeks : null;
    return {
      player: player, nfl: !ege, points: ranked.points, copies: 1, held: ranked.copies, distinct: 1,
      ladder: ranked.ladder, rank: ranked.rank, next: ranked.next, earned: earned,
      seasonCard: { season: season, ege: ege, pays: pays, thisYear: thisYear, live: season === EGE.currentSeason,
                    team: team, where: seasonTeamName(team, ege), games: games,
                    fpts: fpts, price: row.price, weeks: weeks }
    };
  }

  /* A Season Card's own line: its season, team, position, games, FPTS. */
  function seasonLine(pc) {
    var sc = pc.seasonCard;
    return [sc.season + (sc.live ? ' so far' : ' Season'), sc.where,
      pc.nfl ? pc.player.position : (EGE.positionFor ? EGE.positionFor(pc.player) : pc.player.position),
      sc.games + (sc.games === 1 ? ' game' : ' games'), (Math.round(sc.fpts * 10) / 10) + ' FPTS']
      .filter(Boolean).join(' · ');
  }

  function seasonCardEl(pc, whose) {
    var player = pc.player;
    var sc = pc.seasonCard;
    var photo = whose.photos ? whose.photos[photoKey(pc)] || null : null;
    var style = whose.styles ? whose.styles[photoKey(pc)] || null : null;
    var node = el('article', 'ege-pcard ege-pcard--season');
    var face = playerCardFace(pc, pc.earned, photo, style);
    function upClose(weeks) {
      openSeasonCard(pc, { photo: photo, style: style, mine: whose.mine, whoseFirst: whose.mine ? null : whose.first,
                           weeks: weeks });
    }
    /* Yours or not, it opens up close; the calendar has its weeks. */
    pressable(face, player.name + ' ' + sc.season + ' Season Card, up close', function () { upClose(false); });
    node.appendChild(face);
    /* What it pays a season at its rank: to the diamond from its weeks
       where they are to hand (one of the six's), about otherwise. */
    var bonus = pc.rank ? pc.rank.bonus : 0;
    var year = sc.weeks ? EGE.nflCards.seasonYearPay(sc.weeks, bonus, sc.ege) : EGE.nflCards.seasonAbout(sc.pays, bonus);

    var body = el('div', 'ege-pcard__body');
    body.appendChild(el('h4', 'ege-item__name', player.name));
    body.appendChild(el('span', 'fb-meta', seasonLine(pc)));
    var meter = el('div', 'fb-meter ege-pcard__meter');
    var fill = el('div', 'fb-meter__fill');
    fill.style.width = Math.min(100, sc.thisYear / Math.max(1, year) * 100) + '%';
    fill.style.background = pc.rank ? pc.rank.color : '#8b9097';
    meter.appendChild(fill);
    body.appendChild(meter);
    var pays = el('p', 'ege-pcard__bonus');
    if (pc.earned !== null && pc.earned !== undefined) {
      pays.appendChild(document.createTextNode('Earned '));
      var amount = el('strong', 'ege-pcard__amount', whole(pc.earned));
      amount.appendChild(gem());
      pays.appendChild(amount);
      pays.appendChild(document.createTextNode('. '));
    }
    var rate = el('span', 'ege-pcard__rate', (sc.weeks ? '' : '\u2248 ') + whole(year));
    rate.appendChild(gem());
    pays.appendChild(rate);
    pays.appendChild(document.createTextNode(sc.live
      ? ' so far at ' + pc.rank.name + ', paid from ' + (sc.season + 1) + '.'
      : ' a season at ' + pc.rank.name + '.'));
    body.appendChild(pays);
    var row = el('div', 'ege-pcard__actions');
    var cal = iconButton('ege-pcard__cal', 'calendar', 'Week by week');
    cal.addEventListener('click', function () { upClose(true); });
    row.appendChild(cal);
    var playerPack = whose.mine && EGE.playerPacks ? EGE.playerPacks.forSeason(sc.season, player.slug) : null;
    if (playerPack) { row.appendChild(packButton(playerPack)); }
    if (whose.mine) { row.appendChild(editButton(pc)); }
    row.appendChild(shareButtons(function () { return playerCardFace(pc, pc.earned, photo, style); },
      player.name + ' ' + sc.season + ' season card'));
    body.appendChild(row);
    node.appendChild(body);
    return node;
  }

  /* --- a Season Card up close (Sam, 2026-11-18) ---------------------------

     The card, with its buttons: the calendar, share, and Edit and Done (or
     Cancel and Buy, from the Shop: `opts.buy`, the card it would be at the
     rank the cards you hold give it). The calendar (Sam: the week-by-week
     only for whoever asks for it) opens every week of its season beside
     the card: who he played, his FPTS and the diamonds the week pays every
     season after at the card's rank, and the season's total under them.
     Over the weeks, a button in each rank's colour shows what it would pay
     at that rank and how many more FPTS of his cards from that season it
     takes, the card drawn at that rank. `opts.weeks` opens it with the
     weeks out. */
  var SEASON_ROUNDS = { 19: 'WC', 20: 'DIV', 21: 'CONF', 22: 'SB' };

  /* A Season Card's weeks, [[week, FPTS, diamonds, opponent, at home]], as
     a Promise: a quote's own, one of the six's from the season files, an
     NFL player's from the box scores (kept for the visit, but for the
     season being played). */
  function seasonWeeks(pc) {
    var sc = pc.seasonCard;
    if (sc.weeks) { return Promise.resolve(sc.weeks); }
    if (sc.ege) {
      var q = EGE.nflCards.egeSeasonQuote(pc.player, sc.season);
      return Promise.resolve(q ? q.weeks : []);
    }
    var key = sc.season + ':' + pc.player.slug;
    state.seasonWeeks = state.seasonWeeks || {};
    if (!sc.live && state.seasonWeeks[key]) { return state.seasonWeeks[key]; }
    var got = EGE.cardStore.seasonCardWeeks({
      season: sc.season, espn: pc.player.espn, name: pc.player.name, pos: pc.player.position
    }).then(function (res) {
      if (!res.ok) { delete state.seasonWeeks[key]; throw new Error(res.message); }
      return res.weeks;
    });
    state.seasonWeeks[key] = got;
    return got;
  }

  /* Who he played: '@' on the road, the mark and the city (an NFL team)
     or the school. `simKey` says the opponent is the sim's team key. */
  function seasonOpp(opp, home, simKey) {
    var td = el('td');
    if (!opp) { td.textContent = '—'; return td; }
    var cell = td.appendChild(el('span', 'ege-seasonweeks__opp'));
    var key = simKey ? (EGE.nfl.teams[opp] ? opp : null) : EGE.nfl.keyByName(opp);
    var full = key ? EGE.nfl.teams[key].name : opp;
    if (home === false) { cell.appendChild(el('span', 'ege-seasonweeks__at', '@')); }
    var src = EGE.logoFor ? EGE.logoFor(full, 40) : null;
    if (src) {
      var logo = el('img', 'ege-seasonweeks__logo');
      logo.src = src;
      logo.alt = '';
      logo.loading = 'lazy';
      logo.addEventListener('error', function () { logo.remove(); });
      cell.appendChild(logo);
    }
    cell.appendChild(el('span', null, key ? EGE.nfl.city(key) : opp));
    return td;
  }

  function openSeasonCard(pc, opts) {
    var o = opts || {};
    var sc = pc.seasonCard;
    var player = pc.player;
    var buy = o.buy || null;
    var stage = openOverlay(player.name + ' · ' + sc.season, 'ege-rip__stage--zoom ege-rip__stage--season');
    var wrap = el('div', 'ege-seasonview');
    var holder = el('div', 'ege-zoom__card ege-seasonview__card');
    var side = el('div', 'ege-seasonview__side');
    wrap.appendChild(holder);
    wrap.appendChild(side);
    stage.appendChild(wrap);
    tiltCard(holder);

    var ladder = pc.ladder;
    var at = Math.max(0, ladder.map(function (r) { return r.key; }).indexOf(pc.rank ? pc.rank.key : 'common'));
    var shown = at;
    var open = false;
    var weeks = null;
    var failed = null;
    var asked = false;

    side.appendChild(el('p', 'ege-seasonview__line', (o.whoseFirst ? o.whoseFirst + '’s · ' : '') + seasonLine(pc)));
    var ranks = el('div', 'ege-seasonview__ranks');
    ranks.setAttribute('role', 'group');
    ranks.setAttribute('aria-label', 'What it pays at each rank');
    side.appendChild(ranks);
    var need = el('p', 'ege-seasonview__need');
    side.appendChild(need);
    var box = el('div', 'ege-seasonweeks__wrap');
    side.appendChild(box);

    /* At a rank other than its own, the card as it would be there. */
    function look() {
      if (shown === at) { return pc; }
      var rung = ladder[shown];
      return Object.assign({}, pc, { rank: rung, next: ladder[shown + 1] || null,
                                     points: Math.max(pc.points, rung.points) });
    }

    function base(w) {
      var b = Number(w[2]) || 0;
      return sc.ege ? Math.max(0, Math.min(EGE.nflCards.SEASON_CARD.egeWeekMax, b)) : b;
    }

    function paintCard() {
      holder.innerHTML = '';
      holder.appendChild(playerCardFace(look(), buy ? null : pc.earned, o.photo, o.style));
    }

    function paintWeeks() {
      ranks.innerHTML = '';
      ladder.forEach(function (rung, i) {
        var b = el('button', 'ege-seasonview__rank' + (i === shown ? ' is-shown' : '') + (i === at ? ' is-held' : ''));
        b.type = 'button';
        b.style.setProperty('--rarity', rung.color);
        b.title = rung.name + (rung.bonus ? ' · +' + pctText(rung.bonus) : '');
        b.setAttribute('aria-label', rung.name);
        b.setAttribute('aria-pressed', i === shown ? 'true' : 'false');
        b.addEventListener('click', function () { shown = i; paintCard(); paintWeeks(); });
        ranks.appendChild(b);
      });

      /* The rank shown, its bonus, and how far it is: more of his cards
         from that season to a rank above, what has it where it is. */
      var rung = ladder[shown];
      need.innerHTML = '';
      var name = el('b', 'ege-seasonview__rankname', rung.name);
      name.style.setProperty('--rarity', rung.color);
      need.appendChild(name);
      need.appendChild(document.createTextNode(' +' + pctText(rung.bonus || 0) + (
        shown > at ? ' · ' + whole(Math.ceil(rung.points - pc.points)) + ' more FPTS of his ' + sc.season + ' cards'
        : shown < at ? ''
        : pc.points > 0 ? ' · from ' + whole(pc.points) + ' FPTS of his ' + sc.season + ' cards'
        : ' · no ' + sc.season + ' cards of him yet')));

      box.innerHTML = '';
      if (failed) { box.appendChild(el('p', 'fb-meta', failed)); return; }
      if (!weeks) { box.appendChild(el('p', 'fb-meta', 'Loading…')); return; }
      if (!weeks.length) { box.appendChild(el('p', 'fb-meta', 'No games yet.')); return; }
      var table = el('table', 'ege-seasonweeks');
      var head = el('thead');
      var hr = el('tr');
      ['Week', 'Opponent', 'FPTS'].forEach(function (t) { hr.appendChild(el('th', null, t)); });
      var gemHead = el('th', 'ege-seasonweeks__pay');
      gemHead.appendChild(gem());
      gemHead.title = 'Diamonds a season';
      hr.appendChild(gemHead);
      head.appendChild(hr);
      table.appendChild(head);
      var body = el('tbody');
      var nfl = !sc.ege || (EGE.tierFor && EGE.tierFor(sc.season, player) === 'nfl');
      var fpts = 0;
      var total = 0;
      var now = 0;
      weeks.forEach(function (w) {
        var tr = el('tr');
        tr.appendChild(el('td', 'ege-seasonweeks__week', nfl && SEASON_ROUNDS[w[0]] ? SEASON_ROUNDS[w[0]] : String(w[0])));
        tr.appendChild(seasonOpp(w[3], w[4] === null || w[4] === undefined ? null : Boolean(w[4]), !sc.ege));
        tr.appendChild(el('td', null, String(Math.round((Number(w[1]) || 0) * 10) / 10)));
        var pay = EGE.nflCards.seasonWeekPay(base(w), rung.bonus);
        var cell = el('td', 'ege-seasonweeks__pay', whole(pay));
        cell.appendChild(gem());
        tr.appendChild(cell);
        body.appendChild(tr);
        fpts += Number(w[1]) || 0;
        total += pay;
        now += EGE.nflCards.seasonWeekPay(base(w), ladder[at].bonus);
      });
      table.appendChild(body);
      var foot = el('tfoot');
      var fr = el('tr');
      fr.appendChild(el('th', null, sc.live ? 'So far' : 'Season'));
      fr.appendChild(el('th', 'ege-seasonweeks__games', weeks.length + (weeks.length === 1 ? ' game' : ' games')));
      fr.appendChild(el('th', null, String(Math.round(fpts * 10) / 10)));
      var all = el('th', 'ege-seasonweeks__pay', whole(total));
      all.appendChild(gem());
      if (total !== now) { all.appendChild(el('span', 'ege-seasonweeks__more', (total > now ? '+' : '') + whole(total - now))); }
      fr.appendChild(all);
      foot.appendChild(fr);
      table.appendChild(foot);
      box.appendChild(table);
      if (sc.live) { box.appendChild(el('p', 'ege-seasonview__note', 'Pays from ' + (sc.season + 1) + '.')); }
    }

    /* The calendar: the weeks out beside the card, or put away again
       (back to its own rank). */
    var cal = iconButton('ege-seasonview__cal', 'calendar', 'Week by week');
    cal.setAttribute('aria-expanded', 'false');
    function setOpen(on) {
      open = on;
      if (!on) { shown = at; paintCard(); }
      wrap.classList.toggle('is-open', on);
      stage.classList.toggle('is-open', on);
      cal.classList.toggle('is-active', on);
      cal.setAttribute('aria-expanded', on ? 'true' : 'false');
      side.hidden = !on;
      if (!on) { return; }
      paintWeeks();
      if (asked) { return; }
      asked = true;
      seasonWeeks(pc).then(function (got) {
        weeks = got || [];
        if (stage.isConnected && open) { paintWeeks(); }
      }, function (error) {
        failed = (error && error.message) || 'The weeks could not be read.';
        if (stage.isConnected && open) { paintWeeks(); }
      });
    }
    cal.addEventListener('click', function () { setOpen(!open); });

    var status = el('p', 'ege-rip__hint');
    status.setAttribute('role', 'status');
    stage.appendChild(status);

    var actions = el('div', 'ege-rip__actions');
    actions.appendChild(cal);
    var playerPack = o.mine && !buy && EGE.playerPacks ? EGE.playerPacks.forSeason(sc.season, player.slug) : null;
    if (playerPack) {
      actions.appendChild(packButton(playerPack));
    }
    var first = null;
    if (buy) {
      var cancel = el('button', 'fb-btn', 'Cancel');
      cancel.type = 'button';
      cancel.addEventListener('click', closeRip);
      var pay = el('button', 'fb-btn fb-btn--primary ege-seasontile__buy', 'Buy ' + whole(buy.q.price));
      pay.type = 'button';
      pay.appendChild(gem());
      pay.disabled = seasonShop.busy || (typeof state.diamonds === 'number' && state.diamonds < buy.q.price);
      pay.addEventListener('click', function () {
        pay.disabled = true;
        cancel.disabled = true;
        buySeason(buy.who, buy.q).then(function (res) {
          if (res.ok) { closeRip(); return; }
          status.textContent = res.message;
          cancel.disabled = false;
        });
      });
      actions.appendChild(cancel);
      actions.appendChild(pay);
      first = pay;
    } else {
      actions.appendChild(shareButtons(function () { return playerCardFace(look(), pc.earned, o.photo, o.style); },
        player.name + ' ' + sc.season + ' season card'));
      if (o.mine) {
        var edit = EGE.icon.add(el('button', 'fb-btn', 'Edit'), 'edit');
        edit.type = 'button';
        edit.addEventListener('click', function () { openCardEditor(pc); });
        actions.appendChild(edit);
      }
      var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Done'), 'check');
      done.type = 'button';
      done.addEventListener('click', closeRip);
      actions.appendChild(done);
      first = done;
    }
    stage.appendChild(actions);

    paintCard();
    setOpen(Boolean(o.weeks));
    if (first && !first.disabled) { first.focus({ preventScroll: true }); }
  }

  /* The Shop's Season Cards: find a player, see each of his seasons (the
     one being played too) with what it pays a year and costs, and buy one
     after seeing the card it makes and what it pays week by week. One of
     the six (dearer: data/nfl-cards.js SEASON_CARD) or one of their NFL
     teammates (Sam, 2026-11-18), on a team now, a free agent or retired;
     of a season he was their teammate (nfl_season_card_quotes). */
  var seasonShop = { query: '', pick: null, quotes: null, busy: false, pool: null };

  function sixPool() {
    return EGE.players.map(function (player) {
      return { six: player, key: null, text: player.name.toLowerCase(), sim: { ovr: 1000 } };
    });
  }

  function seasonPool() {
    var R = EGE.nflRosters;
    if (!R) { return null; }
    var all = null;
    [EGE.currentSeason, EGE.currentSeason - 1].some(function (year) {
      var got = R.get ? R.get(year) : null;
      if (got && got.teams) { all = got; }
      return Boolean(all);
    });
    /* The teammates are the NFL cards' players. */
    if (!all || !EGE.nflCards || !EGE.nflCards.loaded()) { return null; }
    if (seasonShop.pool && seasonShop.pool.from === all) { return seasonShop.pool.people; }
    /* The six first, then their teammates. */
    var people = sixPool();
    var seen = {};
    function add(sim, key) {
      if (!sim || !sim.name || sim.ege) { return; }
      var slug = EGE.nflCards.slugOf(sim.name);
      if (seen[slug] || !EGE.nflCards.playerOf(slug)) { return; }
      seen[slug] = true;
      people.push({ sim: sim, key: key, text: sim.name.toLowerCase() });
    }
    Object.keys(all.teams).forEach(function (key) { (all.teams[key] || []).forEach(function (sim) { add(sim, key); }); });
    (all.freeAgents || []).forEach(function (sim) { add(sim, null); });
    (all.retired || []).forEach(function (sim) { add(sim, null); });
    seasonShop.pool = { from: all, people: people };
    return people;
  }

  function seasonWho(hit) {
    if (hit.six) {
      var p = hit.six;
      var now = EGE.teamFor(p, EGE.currentSeason);
      return { slug: p.slug, name: p.name, pos: EGE.positionFor ? EGE.positionFor(p) : p.position,
               ege: true, player: p, where: now ? now.school : null };
    }
    var sim = hit.sim;
    var slug = EGE.nflCards ? EGE.nflCards.slugOf(sim.name) : sim.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return { slug: slug, name: sim.name, pos: sim.pos || '', espn: sim.espn ? String(sim.espn) : null,
             collegePhoto: Boolean(sim.collegePhoto), key: hit.key,
             where: hit.key ? EGE.nfl.city(hit.key) : (sim.retired ? 'Retired' : 'Free agent') };
  }

  function seasonFace(who) {
    var img = el('img', 'ege-seasonshop__face');
    img.src = who.player ? who.player.headshot
      : who.espn ? EGE.espnHeadshot(who.espn, who.collegePhoto, 96, 70) : NFL_STANDIN;
    img.alt = '';
    img.loading = 'lazy';
    if (!who.player) { standIn(img, null); }
    return img;
  }

  function renderSeasonShop() {
    var holder = byId('seasonShop');
    if (!holder) { return; }
    var field = byId('seasonSearch');
    if (!field.dataset.wired) {
      field.dataset.wired = '1';
      noAutocorrect(field);
      field.addEventListener('input', function () {
        seasonShop.query = field.value;
        seasonShop.pick = null;
        seasonShop.quotes = null;
        renderSeasonShop();
      });
      if (EGE.nflRosters && EGE.nflRosters.load) {
        EGE.nflRosters.load(EGE.currentSeason).then(function (got) {
          return got ? got : EGE.nflRosters.load(EGE.currentSeason - 1);
        }).then(function () { renderSeasonShop(); }, function () {});
      }
    }
    holder.innerHTML = '';

    if (seasonShop.pick) {
      holder.appendChild(seasonQuotesEl(seasonShop.pick));
      return;
    }
    var q = seasonShop.query.trim().toLowerCase();
    if (q.length < 2) { return; }
    var pool = seasonPool();
    var hits = (pool || sixPool()).filter(function (h) { return h.text.indexOf(q) !== -1; })
      .sort(function (a, b) {
        return (a.text.indexOf(q) === 0 ? 0 : 1) - (b.text.indexOf(q) === 0 ? 0 : 1) ||
          (b.sim.ovr || 0) - (a.sim.ovr || 0);
      }).slice(0, 8);
    if (!hits.length) { holder.appendChild(el('p', 'fb-meta', pool ? 'Nobody by that name.' : 'Loading…')); return; }
    var list = el('div', 'ege-seasonshop__hits');
    hits.forEach(function (hit) {
      var who = seasonWho(hit);
      var b = el('button', 'ege-seasonshop__hit');
      b.type = 'button';
      b.appendChild(seasonFace(who));
      var words = el('span', 'ege-seasonshop__who');
      words.appendChild(el('b', null, who.name));
      words.appendChild(el('span', null, [who.pos, who.where].filter(Boolean).join(' · ')));
      b.appendChild(words);
      b.addEventListener('click', function () { pickSeasonPlayer(who); });
      list.appendChild(b);
    });
    holder.appendChild(list);
  }

  function pickSeasonPlayer(who) {
    seasonShop.pick = who;
    seasonShop.quotes = null;
    if (who.ege) {
      /* One of the six's seasons is in the season files. */
      seasonShop.quotes = EGE.nflCards.egeSeasonQuotes(who.player);
      renderSeasonShop();
      return;
    }
    renderSeasonShop();
    EGE.cardStore.seasonQuotes(who).then(function (res) {
      if (seasonShop.pick !== who) { return; }
      seasonShop.quotes = res.ok ? res.seasons : [];
      if (!res.ok) { say(res.message, true); }
      renderSeasonShop();
    });
  }

  function ownsSeason(season, slug) {
    return (state.seasonCards || []).some(function (row) { return row.season === season && row.slug === slug; });
  }

  function seasonQuotesEl(who) {
    var box = el('div', 'ege-seasonshop__pick');
    var head = el('div', 'ege-seasonshop__head');
    var back = EGE.icon.label(el('button', 'fb-btn fb-btn--sm ege-seasonshop__back'), 'back', 'Back');
    back.type = 'button';
    back.setAttribute('aria-label', 'Back to the search');
    back.addEventListener('click', function () {
      seasonShop.pick = null;
      seasonShop.quotes = null;
      renderSeasonShop();
    });
    head.appendChild(back);
    head.appendChild(seasonFace(who));
    var words = el('span', 'ege-seasonshop__who');
    words.appendChild(el('b', null, who.name));
    words.appendChild(el('span', null, [who.pos, who.where].filter(Boolean).join(' · ')));
    head.appendChild(words);
    box.appendChild(head);

    if (!seasonShop.quotes) { box.appendChild(el('p', 'fb-meta', 'Loading…')); return box; }
    if (!seasonShop.quotes.length) { box.appendChild(el('p', 'fb-meta', 'No seasons to buy.')); return box; }
    var grid = el('div', 'ege-seasonshop__seasons');
    seasonShop.quotes.forEach(function (q) {
      /* Its colour is the rank the card would have, bought now, from the
         cards you hold of him from that season (Sam, 2026-11-18), and what
         it pays a season is at that rank. */
      var pc = seasonPc(seasonRowOf(who, q), { mine: true, seasonEarned: null }, state.owned);
      var rank = pc ? pc.rank : null;
      var bonus = rank ? rank.bonus : 0;
      var tile = el('div', 'ege-seasontile');
      tile.style.setProperty('--rarity', rank ? rank.color : '#8b9097');
      if (rank) { tile.title = rank.name + (bonus ? ' \u00b7 +' + pctText(bonus) : '') + ' if you buy it now'; }
      tile.appendChild(el('span', 'ege-seasontile__year', String(q.season)));
      /* The season being played: its games so far, priced on his pace. */
      if (q.live) { tile.appendChild(el('span', 'ege-seasontile__now', 'So far')); }
      tile.appendChild(el('span', 'ege-seasontile__line', [seasonTeamName(q.team, who.ege),
        q.games + ' G', q.points + ' FPTS'].filter(Boolean).join(' · ')));
      var pays = el('span', 'ege-seasontile__pays', q.live
        ? '\u2248 ' + whole(EGE.nflCards.seasonAbout(q.pays, bonus))
        : whole(EGE.nflCards.seasonYearPay(q.weeks, bonus, Boolean(who.ege))));
      pays.appendChild(gem());
      pays.appendChild(document.createTextNode(' a season'));
      tile.appendChild(pays);
      var owned = ownsSeason(q.season, who.slug);
      var buy = el('button', 'fb-btn fb-btn--sm fb-btn--primary ege-seasontile__buy', owned ? 'Owned' : '');
      buy.type = 'button';
      if (!owned) {
        buy.appendChild(document.createTextNode('Buy ' + whole(q.price)));
        buy.appendChild(gem());
      }
      buy.disabled = owned || seasonShop.busy || (typeof state.diamonds === 'number' && state.diamonds < q.price);
      buy.addEventListener('click', function () { previewSeason(who, q); });
      tile.appendChild(buy);
      grid.appendChild(tile);
    });
    box.appendChild(grid);
    return box;
  }

  /* A quote as the nfl_season_cards row buying it would make. */
  function seasonRowOf(who, q) {
    var soFar = (q.weeks || []).reduce(function (sum, w) { return sum + (Number(w[2]) || 0); }, 0);
    return {
      season: q.season, slug: who.slug, espn: who.espn || null, name: who.name, pos: who.pos, team: q.team,
      games: q.games, points: q.points, pays: q.live ? soFar : q.pays, price: q.price,
      bought_at: new Date().toISOString(), ege: Boolean(who.ege)
    };
  }

  /* What the card will look like (Sam, 2026-11-18), at the rank the cards
     you hold of him from that season give it, and what it pays week by
     week, with Buy under it. An NFL player's waits for the NFL cards, or
     his rank would be counted without them. */
  function previewSeason(who, q) {
    var ready = who.ege || EGE.nflCards.loaded() ? Promise.resolve() : EGE.cardStore.loadNflCards();
    ready.then(function () {
      var pc = seasonPc(seasonRowOf(who, q), { mine: true, seasonEarned: null }, state.owned);
      if (!pc) { return; }
      pc.seasonCard.weeks = q.weeks || [];
      openSeasonCard(pc, { buy: { who: who, q: q } });
    });
  }

  function buySeason(who, q) {
    if (seasonShop.busy) { return Promise.resolve({ ok: false, message: 'One at a time.' }); }
    seasonShop.busy = true;
    return (who.ege ? EGE.cardStore.buyEgeSeasonCard(who.player, q)
      : EGE.cardStore.buySeasonCard(who, q.season, q.price)).then(function (res) {
      seasonShop.busy = false;
      if (!res.ok) { renderSeasonShop(); return res; }
      say('', false);
      state.seasonCards = (state.seasonCards || []).concat([seasonRowOf(who, q)])
        .sort(function (a, b) { return b.season - a.season || (a.slug < b.slug ? -1 : 1); });
      walletChanged(null, res.diamonds);
      renderSeasonShop();
      renderPlayerCards();
      return res;
    });
  }

  /* --- the Players page carousel (Sam, 2026-11-18) ---------------------------

     The cards in a row, left to right, one in the middle and its neighbours
     going back and turned away on either side. Swipe or drag them across,
     or use the arrows, the dots or the keyboard's arrows; they slide and
     turn into place. What the middle card means sits under the row. Tap
     the middle card to open it (yours in the editor); tap one at the side
     to bring it to the middle. `nodes` are Player Card articles
     (playerCardEl: the face, then what it means). */
  function renderCarousel(holder, nodes, key) {
    holder.innerHTML = '';
    if (!nodes.length) { return; }
    var count = nodes.length;
    var at = Math.max(0, Math.min(count - 1, state.pcIndex[key] || 0));
    var pos = at;

    var box = el('div', 'ege-pcarousel');
    var stage = el('div', 'ege-pcarousel__stage');
    stage.tabIndex = 0;
    stage.setAttribute('role', 'region');
    stage.setAttribute('aria-roledescription', 'carousel');
    stage.setAttribute('aria-label', 'Player Cards');
    var track = el('div', 'ege-pcarousel__track');
    stage.appendChild(track);
    box.appendChild(stage);

    var prev = el('button', 'ege-pcarousel__arrow ege-pcarousel__arrow--prev');
    prev.appendChild(EGE.icon('prev'));
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Previous card');
    var next = el('button', 'ege-pcarousel__arrow ege-pcarousel__arrow--next');
    next.appendChild(EGE.icon('next'));
    next.type = 'button';
    next.setAttribute('aria-label', 'Next card');
    box.appendChild(prev);
    box.appendChild(next);

    var dots = el('div', 'ege-pcarousel__dots');
    var dotEls = [];
    var counter = null;
    if (count > 1 && count <= 14) {
      for (var i = 0; i < count; i += 1) {
        (function (n) {
          var dot = el('button', 'ege-pcarousel__dot');
          dot.type = 'button';
          dot.setAttribute('aria-label', 'Card ' + (n + 1));
          dot.addEventListener('click', function () { go(n); });
          dots.appendChild(dot);
          dotEls.push(dot);
        })(i);
      }
    } else if (count > 14) {
      counter = el('span', 'ege-pcarousel__count');
      dots.appendChild(counter);
    }

    var detail = el('div', 'ege-pcarousel__detail');
    var dragged = false;
    var slides = nodes.map(function (node, n) {
      var slide = el('div', 'ege-pcarousel__slide');
      var face = node.firstElementChild;
      slide.appendChild(face);
      /* A tap on a card at the side brings it to the middle, and the tap
         that ends a drag does nothing. */
      slide.addEventListener('click', function (e) {
        if (dragged || n !== at) {
          e.stopPropagation();
          e.preventDefault();
          if (!dragged) { go(n); }
        }
      }, true);
      track.appendChild(slide);
      return { slide: slide, face: face, body: node.lastElementChild };
    });

    function layout(moving) {
      track.classList.toggle('is-moving', Boolean(moving));
      slides.forEach(function (s, n) {
        var d = n - pos;
        var a = Math.abs(d);
        if (a > 3.6) {
          s.slide.style.visibility = 'hidden';
          s.slide.style.transform = 'translateX(' + (d < 0 ? -160 : 160) + '%) scale(.5)';
          return;
        }
        var reach = a <= 1 ? a * 64 : 64 + (a - 1) * 34;
        var x = (d < 0 ? -1 : 1) * reach;
        var scale = 1 - Math.min(a, 3) * 0.14;
        var turn = Math.max(-38, Math.min(38, -d * 26));
        s.slide.style.visibility = '';
        s.slide.style.transform = 'translateX(' + x + '%) scale(' + scale + ') rotateY(' + turn + 'deg)';
        s.slide.style.zIndex = String(100 - Math.round(a * 10));
        s.slide.style.opacity = String(Math.max(0, 1 - Math.max(0, a - 0.6) * 0.32));
        s.slide.style.setProperty('--shade', String(Math.min(0.5, a * 0.22)));
        s.face.tabIndex = n === at ? 0 : -1;
        s.slide.classList.toggle('is-current', n === at);
        s.slide.setAttribute('aria-hidden', n === at ? 'false' : 'true');
      });
      prev.disabled = at <= 0;
      next.disabled = at >= count - 1;
      dotEls.forEach(function (dot, n) { dot.classList.toggle('is-on', n === at); });
      if (counter) { counter.textContent = (at + 1) + ' / ' + count; }
    }

    function showDetail() {
      detail.innerHTML = '';
      var body = slides[at].body;
      body.classList.remove('is-in');
      detail.appendChild(body);
      void body.offsetWidth;
      body.classList.add('is-in');
    }

    function go(n) {
      var target = Math.max(0, Math.min(count - 1, n));
      var changed = target !== at;
      at = target;
      pos = target;
      state.pcIndex[key] = target;
      layout(false);
      if (changed) { showDetail(); }
    }

    prev.addEventListener('click', function () { go(at - 1); });
    next.addEventListener('click', function () { go(at + 1); });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
    });

    /* Dragging: the row follows the finger, a card a step, and lets go to
       the nearest card, or the next one over on a flick. */
    var drag = null;
    function step() {
      var first = slides[0].slide.getBoundingClientRect().width || 200;
      return first / Math.max(0.3, 1 - Math.min(Math.abs(0 - pos), 3) * 0.14) * 0.64;
    }
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) { return; }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pos, t: Date.now(), last: e.clientX, lastT: Date.now(),
               on: false, size: step() };
      dragged = false;
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) { return; }
      var dx = e.clientX - drag.x;
      if (!drag.on) {
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) {
          if (Math.abs(e.clientY - drag.y) > 10) { drag = null; }
          return;
        }
        drag.on = true;
        dragged = true;
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* already gone */ }
      }
      var p = drag.from - dx / drag.size;
      /* Past either end it gives a little and pulls back. */
      if (p < 0) { p = p / 3; }
      if (p > count - 1) { p = count - 1 + (p - count + 1) / 3; }
      pos = p;
      drag.v = (e.clientX - drag.last) / Math.max(1, Date.now() - drag.lastT);
      drag.last = e.clientX;
      drag.lastT = Date.now();
      layout(true);
    });
    function release(e) {
      if (!drag || (e && e.pointerId !== drag.id)) { return; }
      var was = drag;
      drag = null;
      if (!was.on) { return; }
      var flick = was.v ? -was.v * 2.2 : 0;
      var target = Math.round(pos + Math.max(-1, Math.min(1, flick)));
      go(target);
      /* The click the release makes is not a tap. */
      window.setTimeout(function () { dragged = false; }, 0);
    }
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('lostpointercapture', release);

    /* A trackpad's sideways swipe moves one card at a time. */
    var wheelAt = 0;
    stage.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) { return; }
      e.preventDefault();
      if (Date.now() - wheelAt < 380) { return; }
      wheelAt = Date.now();
      go(at + (e.deltaX > 0 ? 1 : -1));
    }, { passive: false });

    box.appendChild(dots);
    holder.appendChild(box);
    holder.appendChild(detail);
    layout(false);
    showDetail();
  }

  /* --- Team Cards ---------------------------------------------------------

     Every NFL card held of one team, together (Sam, 2026-11-06;
     data/team-cards.js). The face is a Player Card's: TEAM and the cards
     held across the top, the team's mark on its own colours where the
     photo would be, its name with its division and record, what it has
     earned and pays a win, a bar to the next rank, and the rank along the
     foot. */

  /* What a Team Card has paid, every season: yours out of the awards read,
     somebody else's out of player_card_earnings ('tc:PIT'). Null when it
     is not known. */
  function teamEarned(whose, key) {
    if (whose.mine) {
      return state.tcAwards ? EGE.teamCards.earnedFrom(state.tcAwards)[key] || 0 : null;
    }
    return whose.earned && typeof whose.earned === 'object' ? whose.earned['tc:' + key] || 0 : null;
  }

  function cardsWord(n) { return whole(n) + (n === 1 ? ' card' : ' cards'); }

  /* Its owner's own name and picture for it (the card editor, Sam,
     2026-12-02: `custom` a photo, `style.nickname` a name) take the place
     of the team's mark and its nickname. */
  function teamCardFace(tc, earned, custom, style) {
    var team = tc.team;
    var rank = tc.rank;
    var key = rank ? rank.key : 'unranked';

    var outer = el('div', 'ege-tcard ege-tcard--' + key + ' ege-plcard ege-plcard--' + key + ' ege-plcard--team');
    outer.style.setProperty('--rarity', rank ? rank.color : '#8b9097');
    outer.style.setProperty('--ground', team.color);
    outer.style.setProperty('--team-accent', team.accent);
    /* The name it carries is its owner's, so the page's own nicknames
       (js/card-looks.js) leave it alone. */
    outer.setAttribute('data-realname', '');
    var node = el('div', 'ege-tcard__face ege-plcard__face');
    outer.appendChild(node);

    var top = el('div', 'ege-plcard__top');
    top.appendChild(el('span', 'ege-plcard__kind', 'Team'));
    var fpts = el('span', 'ege-plcard__fpts');
    fpts.appendChild(el('b', null, whole(tc.points)));
    fpts.appendChild(document.createTextNode(' FPTS'));
    top.appendChild(fpts);
    node.appendChild(top);

    /* The team's mark on its colour, fading into its second one, or the
       owner's photo over it (a cut-out keeps the colour behind it). */
    var frame = el('div', 'ege-plcard__photo ege-plcard__photo--team');
    if (custom) {
      var pic = el('img');
      pic.src = custom;
      pic.alt = '';
      pic.decoding = 'async';
      frame.appendChild(pic);
    } else if (team.logo) {
      var mark = el('img', 'ege-plcard__mark');
      mark.src = team.logo;
      mark.alt = '';
      mark.loading = 'lazy';
      mark.decoding = 'async';
      mark.addEventListener('error', function () { mark.remove(); });
      frame.appendChild(mark);
    }
    node.appendChild(frame);

    /* The nickname: "Tampa Bay Buccaneers" would take two lines. */
    var plate = el('div', 'ege-plcard__plate');
    var shownName = style && style.nickname ? style.nickname : team.short;
    var nameNode = el('div', 'ege-plcard__name', shownName);
    if (shownName.length > 14) { nameNode.classList.add('is-long'); }
    plate.appendChild(nameNode);
    var record = EGE.teamCards.record(tc.key);
    var where = el('div', 'ege-plcard__team');
    where.appendChild(el('span', null, [team.league, record.games.length ? EGE.teamCards.recordText(record) : null]
      .filter(Boolean).join(' · ')));
    plate.appendChild(where);

    var earn = el('div', 'ege-plcard__earn');
    earn.appendChild(document.createTextNode('Earned '));
    if (earned !== null && earned !== undefined) {
      earn.appendChild(el('b', null, whole(earned)));
      earn.appendChild(gem());
    } else {
      earn.appendChild(el('b', null, '—'));
    }
    earn.appendChild(document.createTextNode(' · '));
    earn.appendChild(el('b', 'ege-plcard__pct', String(rank ? rank.perWin : 0)));
    earn.appendChild(gem());
    earn.appendChild(document.createTextNode(' a win'));
    earn.title = rank && rank.perWin
      ? rank.perWin + ' diamonds on a 10-point win, ' + rank.perWin * 2 + ' on a win by 25 or more'
      : 'Pays for wins from Uncommon';
    plate.appendChild(earn);

    /* To the next rank in FPTS; before any card, to the first one that
       pays. */
    var next = rank ? tc.next : tc.ladder[1];
    var from = rank ? rank.points : 0;
    var bar = el('div', 'ege-plcard__bar');
    var fill = el('span', 'ege-plcard__fill');
    fill.style.width = (next
      ? Math.max(0, Math.min(100, (tc.points - from) / Math.max(1, next.points - from) * 100))
      : 100) + '%';
    bar.appendChild(fill);
    plate.appendChild(bar);
    plate.appendChild(el('div', 'ege-plcard__togo', next
      ? whole(Math.max(0, Math.ceil(next.points - tc.points))) + ' to ' + next.name
      : 'As high as it goes'));
    node.appendChild(plate);

    var foot = el('div', 'ege-plcard__foot');
    foot.appendChild(el('span', 'ege-plcard__rank', rank ? rank.name : 'Unranked'));
    foot.appendChild(el('span', null, 'Team'));
    node.appendChild(foot);

    if (key === 'goat') {
      for (var i = 1; i <= 4; i += 1) {
        outer.appendChild(el('span', 'ege-plcard__spark ege-plcard__spark--' + i));
      }
    }
    return outer;
  }

  /* What a win pays at a rank, in a few words. */
  function perWinText(rank) {
    return rank.perWin + ' a 10-point win, up to ' + rank.perWin * 2;
  }

  /* A Team Card and, beside it, what it means, as a Player Card has. */
  function teamCardEl(tc, whose) {
    var team = tc.team;
    var rank = tc.rank;
    var earned = teamEarned(whose, tc.key);
    var photo = whose.photos ? whose.photos[photoKey(tc)] || null : null;
    var style = whose.styles ? whose.styles[photoKey(tc)] || null : null;
    var node = el('article', 'ege-pcard ege-pcard--team');
    var face = teamCardFace(tc, earned, photo, style);
    pressable(face, team.name + ' Team Card, ' + (rank ? rank.name : 'unranked') + ', up close', function () {
      zoomTeam(tc, { earned: earned, photo: photo, style: style, mine: whose.mine,
                     whose: whose.mine ? null : whose.first });
    });
    node.appendChild(face);

    var body = el('div', 'ege-pcard__body');
    body.appendChild(el('h4', 'ege-item__name', team.name));
    var record = EGE.teamCards.record(tc.key);
    body.appendChild(el('span', 'fb-meta', tc.cards
      ? [whole(tc.points) + ' FPTS from ' + cardsWord(tc.cards), tc.players + (tc.players === 1 ? ' player' : ' players'),
         record.games.length ? EGE.teamCards.recordText(record) + ' this season' : null].filter(Boolean).join(' · ')
      : (whose.mine ? 'No ' + team.short + ' cards yet.' : whose.first + ' has no ' + team.short + ' cards yet.')));

    var next = rank ? tc.next : tc.ladder[1];
    var from = rank ? rank.points : 0;
    var meter = el('div', 'fb-meter ege-pcard__meter');
    var fill = el('div', 'fb-meter__fill');
    fill.style.width = (next ? Math.max(0, Math.min(100, (tc.points - from) / Math.max(1, next.points - from) * 100)) : 100) + '%';
    fill.style.background = rank ? rank.color : '#8b9097';
    meter.appendChild(fill);
    body.appendChild(meter);
    body.appendChild(el('p', 'ege-pcard__next', next
      ? whole(Math.max(0, Math.ceil(next.points - tc.points))) + ' more FPTS to ' + next.name +
        ' (' + whole(next.points) + ').'
      : rank.name + '. As high as it goes.'));

    var pays = el('p', 'ege-pcard__bonus');
    var paying = Boolean(rank && rank.perWin);
    if (earned !== null && (earned > 0 || paying)) {
      pays.appendChild(document.createTextNode('Earned '));
      var amount = el('strong', 'ege-pcard__amount', whole(earned));
      amount.appendChild(gem());
      pays.appendChild(amount);
      pays.appendChild(document.createTextNode(' so far. '));
    }
    if (paying) {
      var rate = el('span', 'ege-pcard__rate', String(rank.perWin));
      rate.appendChild(gem());
      pays.appendChild(rate);
      pays.appendChild(document.createTextNode(' a 10-point win, up to ' + rank.perWin * 2 + '.'));
    } else {
      pays.appendChild(document.createTextNode('Pays for wins from Uncommon.'));
    }
    body.appendChild(pays);

    var row = el('div', 'ege-pcard__actions');
    var see = iconButton('ege-pcard__see', 'cards', 'See the ' + team.short + ' cards');
    see.disabled = !tc.cards;
    see.addEventListener('click', function () {
      state.filter.league = 'nfl';
      state.filter.player = 'team:' + tc.key;
      setTab('cards');
      if ((state.view || null) !== (whose.mine ? null : whose.email)) {
        pickView(whose.mine ? null : whose.email);
      } else {
        renderFilters();
        renderCollection();
      }
    });
    row.appendChild(see);
    var teamPack = whose.mine && EGE.playerPacks ? EGE.playerPacks.forTeam(tc.key) : null;
    if (teamPack) { row.appendChild(packButton(teamPack)); }
    /* Your own: the card editor (a name and a photo). */
    if (whose.mine) { row.appendChild(editButton(tc)); }
    row.appendChild(shareButtons(function () { return teamCardFace(tc, earned, photo, style); }, team.short + ' team card'));
    body.appendChild(row);

    node.appendChild(body);
    return node;
  }

  /* A Team Card up close, with what it means beside it. `opts`: what it
     has earned, its owner's photo and style for it, `whose` (their first
     name, or nothing for your own) and `mine` (an Edit button). */
  function zoomTeam(tc, options) {
    var opts = options || {};
    var team = tc.team;
    var rank = tc.rank;
    var earned = opts.earned;
    var whoseFirst = opts.whose || null;
    var stage = openOverlay(team.name, 'ege-rip__stage--zoom');

    var row = el('div', 'ege-rip__cards ege-rip__cards--1');
    var holder = el('div', 'ege-zoom__card');
    holder.appendChild(teamCardFace(tc, earned, opts.photo || null, opts.style || null));
    row.appendChild(holder);
    stage.appendChild(row);
    tiltCard(holder);

    var facts = el('dl', 'ege-zoom__facts');
    function fact(label, value) {
      facts.appendChild(el('dt', null, label));
      return facts.appendChild(el('dd', null, value));
    }
    fact('Whose', (whoseFirst ? whoseFirst + '’s ' : 'Your ') + 'Team Card');
    fact('Rank', rank
      ? rank.name + (rank.perWin ? ' · ' + perWinText(rank) : ' · no pay until Uncommon')
      : 'Unranked');
    fact('Points', whole(tc.points) + ' FPTS from ' + cardsWord(tc.cards) + ' · ' +
      tc.players + (tc.players === 1 ? ' player' : ' players'));
    var next = rank ? tc.next : tc.ladder[1];
    fact('Next rank', next
      ? whole(Math.max(0, Math.ceil(next.points - tc.points))) + ' more FPTS to ' + next.name +
        ' (' + whole(next.points) + ')'
      : rank.name + '. As high as it goes.');
    if (earned !== null && earned !== undefined) {
      var paid = fact('Earned', whole(earned));
      paid.appendChild(gem());
      paid.appendChild(document.createTextNode(' from ' + team.short + ' wins, every season'));
    }
    var record = EGE.teamCards.record(tc.key);
    if (record.games.length) { fact('This season', EGE.teamCards.recordText(record)); }
    stage.appendChild(facts);
    stage.appendChild(shareButtons(function () {
      return teamCardFace(tc, earned, opts.photo || null, opts.style || null);
    }, team.short + ' team card'));

    var actions = el('div', 'ege-rip__actions');
    if (opts.mine && tc.cards) {
      var edit = EGE.icon.add(el('button', 'fb-btn', 'Edit'), 'edit');
      edit.type = 'button';
      edit.addEventListener('click', function () { openCardEditor(tc); });
      actions.appendChild(edit);
    }
    var done = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Done'), 'check');
    done.type = 'button';
    done.addEventListener('click', closeRip);
    actions.appendChild(done);
    stage.appendChild(actions);
    done.focus({ preventScroll: true });
  }

  /* --- somebody else's Player Cards ----------------------------------------

     Picked above the Player Cards. Their cards are readable by anybody
     signed in, the same as their collection; their photos are public; and
     what their cards have earned comes from player_card_earnings, since
     diamond_awards itself is theirs alone. */
  function pickPcView(email) {
    state.pcView = email || null;
    state.pcOther = null;
    renderPlayerCards();
    loadPcOther();
  }

  function loadPcOther() {
    var email = state.pcView;
    if (!email) { return Promise.resolve(); }
    return Promise.all([
      EGE.cardStore.collectionFor(email),
      EGE.cardStore.cardPhotos(email),
      EGE.cardStore.playerCardEarnings(email),
      EGE.cardStore.cardStyles(email),
      EGE.cardStore.seasonCards(email)
    ]).then(function (all) {
      if (state.pcView !== email) { return; }
      state.pcOther = { owned: all[0] ? all[0].owned : {}, failed: !all[0], photos: all[1] || {},
                        earned: all[2], styles: all[3] || {}, seasonCards: all[4] || [] };
      if (!state.hold) { renderPlayerCards(); }
    });
  }

  /* --- photos on Player Cards ---------------------------------------------

     Picked from the phone or computer, then cropped: the picture sits in a
     frame the shape of the card's photo, dragged to move it and zoomed with
     the slider, a pinch or the mouse wheel. What is in the frame is drawn
     PHOTO_W by PHOTO_H on a canvas and saved as a WebP, so a 4 MB phone
     photo goes up as about 20-50 KB, and redrawing it leaves its location
     and the rest of what the camera wrote behind. set_card_photo refuses
     anything over about 100 KB; PHOTO_MAX keeps under it. One per Player
     Card per account, 36 at most across the site.

     A Season Card has its own photo (Sam, 2026-11-18), kept under about
     60 KB (SEASON_PHOTO_MAX; set_card_photo refuses 80 KB), twelve up at
     most; its key is 's:{season}:{slug}' (photoKey). NFL players' career
     Player Cards ('n:{slug}') were taken out the same day. A Team Card's
     (Sam, 2026-12-02) is the same size, twelve up at most too, 't:{team}',
     and goes on with no circle cut from it.

     A picture with see-through parts (a PNG cut-out) keeps them, so the
     team colour shows behind it as it does behind a headshot. */
  var PHOTO_W = 480;
  var PHOTO_H = 310;          /* the card's photo is about 0.65 as tall as wide */
  var PHOTO_MAX = 130000;
  var SEASON_PHOTO_MAX = 75000;
  var ZOOM_MAX = 4;

  var SEASON_PHOTOS = 12;
  var TEAM_PHOTOS = 12;

  function photoKey(pc) {
    if (pc.isTeam) { return 't:' + pc.key; }
    return pc.seasonCard ? 's:' + pc.seasonCard.season + ':' + pc.player.slug : pc.player.slug;
  }

  /* Your Season Card photos ('s:') or Team Card photos ('t:') up, as
     set_card_photo counts them. */
  function photosUp(prefix) {
    if (!state.photos) { return 0; }
    return Object.keys(state.photos).filter(function (key) { return key.indexOf(prefix) === 0; }).length;
  }

  function loadPhoto(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { reject(new Error('That is not a picture.')); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('That picture could not be opened. Try a JPEG or PNG.'));
      };
      img.onload = function () { resolve({ img: img, url: url }); };
      img.src = url;
    });
  }

  /* Whether any of a canvas is see-through. */
  function seeThrough(canvas) {
    try {
      var data = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      for (var i = 3; i < data.length; i += 4) { if (data[i] < 250) { return true; } }
    } catch (e) { /* unreadable: treat it as solid */ }
    return false;
  }

  function drawCrop(img, view, w, h) {
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(img, view.sx, view.sy, view.sw, view.sh, 0, 0, w, h);
    return canvas;
  }

  /* The frame's part of the picture as a data URL, or null if over `max`.
     WebP keeps see-through parts; a browser that cannot write WebP (Safari
     hands back a PNG) gets a JPEG, unless the picture has see-through
     parts, which a JPEG would fill black: then a PNG, made smaller until
     it fits. */
  function cropToDataUrl(img, view, max) {
    var canvas = drawCrop(img, view, PHOTO_W, PHOTO_H);
    var out = '';
    var webp = true;
    [0.82, 0.7, 0.55, 0.4, 0.3].some(function (quality) {
      out = canvas.toDataURL('image/webp', quality);
      if (out.indexOf('data:image/webp') !== 0) { webp = false; return true; }
      return out.length <= max;
    });
    if (webp) { return out.length <= max ? out : null; }
    if (seeThrough(canvas)) {
      var fit = null;
      [1, 0.8, 0.66, 0.5, 0.4].some(function (k) {
        var png = (k === 1 ? canvas : drawCrop(img, view, Math.round(PHOTO_W * k), Math.round(PHOTO_H * k)))
          .toDataURL('image/png');
        if (png.length <= max) { fit = png; return true; }
        return false;
      });
      if (fit) { return fit; }
    }
    [0.82, 0.7, 0.55, 0.4, 0.3].some(function (quality) {
      out = canvas.toDataURL('image/jpeg', quality);
      return out.length <= max;
    });
    return out.length <= max ? out : null;
  }

  /* `draft` is the card editor's, to go back to with the new photo and the
     circle cut from it. */
  function choosePhoto(pc, draft) {
    var input = el('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) { return; }
      loadPhoto(file).then(function (loaded) { cropPhoto(pc, loaded, null, { draft: draft || draftFrom(pc) }); },
        function (error) { say(error.message, true); });
    });
    input.click();
  }

  /* The crop: the picture in a frame the card photo's shape. `start` is
     where it was left, coming back from the preview. Then, with
     `opts.circle`, the same picture again in a round frame, for the avatar
     the League page shows (Sam, 2026-11-18); `opts.only` is that circle
     alone, moved on a photo already up, straight back to the editor. */
  function cropPhoto(pc, loaded, start, options) {
    var opts = options || {};
    var round = Boolean(opts.circle);
    var img = loaded.img;
    var iw = img.naturalWidth;
    var ih = img.naturalHeight;
    var stage = openOverlay(round ? 'Cut out the circle' : 'Crop your photo', 'ege-rip__stage--zoom');
    rip.onClose = function () { if (!loaded.keep && !loaded.data) { URL.revokeObjectURL(loaded.url); } };

    var frame = el('div', 'ege-crop' + (round ? ' ege-crop--circle' : ''));
    frame.style.aspectRatio = round ? '1 / 1' : PHOTO_W + ' / ' + PHOTO_H;
    var pic = el('img', 'ege-crop__img');
    pic.src = loaded.url;
    pic.alt = '';
    pic.draggable = false;
    frame.appendChild(pic);
    stage.appendChild(frame);

    var zoomRow = el('label', 'ege-crop__zoom');
    zoomRow.appendChild(el('span', null, 'Zoom'));
    var slider = el('input');
    slider.type = 'range';
    slider.min = '1';
    slider.max = String(ZOOM_MAX);
    slider.step = '0.01';
    zoomRow.appendChild(slider);
    stage.appendChild(zoomRow);
    /* The circle stands in on the League page for a career card's player,
       and an NFL player's Season Card in its season; one of the six's
       Season Cards keeps it to itself. */
    var where = !pc.seasonCard ? 'This circle is his face on the League page.'
      : pc.nfl ? 'This circle is his face on the League page in ' + pc.seasonCard.season + '.' : '';
    stage.appendChild(el('p', 'ege-rip__hint', round ? where
      : 'Drag the picture to move it. Pinch, scroll or slide to zoom.'));

    /* The view in the picture's own pixels: the centre and the zoom, where
       zoom 1 is the whole frame filled with as much picture as fits. */
    var aspect = round ? 1 : PHOTO_W / PHOTO_H;
    var fitW = Math.min(iw, ih * aspect);         /* the frame's width at zoom 1 */
    var view = start ? { cx: start.cx, cy: start.cy, z: start.z }
      : { cx: iw / 2, cy: Math.min(ih - fitW / aspect / 2, Math.max(fitW / aspect / 2, ih * 0.38)), z: 1 };

    function rect() {
      var sw = fitW / view.z;
      var sh = sw / aspect;
      view.cx = Math.min(iw - sw / 2, Math.max(sw / 2, view.cx));
      view.cy = Math.min(ih - sh / 2, Math.max(sh / 2, view.cy));
      return { sx: view.cx - sw / 2, sy: view.cy - sh / 2, sw: sw, sh: sh };
    }

    function paint() {
      var r = rect();
      var box = frame.getBoundingClientRect();
      var k = box.width / r.sw;                    /* screen px per picture px */
      pic.style.width = (iw * k) + 'px';
      pic.style.height = (ih * k) + 'px';
      pic.style.transform = 'translate(' + (-r.sx * k) + 'px,' + (-r.sy * k) + 'px)';
      slider.value = String(view.z);
    }

    function zoomTo(z) {
      view.z = Math.min(ZOOM_MAX, Math.max(1, z));
      paint();
    }

    slider.addEventListener('input', function () { zoomTo(Number(slider.value)); });
    frame.addEventListener('wheel', function (event) {
      event.preventDefault();
      zoomTo(view.z * Math.exp(-event.deltaY / 400));
    }, { passive: false });

    /* Dragging with one finger or the mouse; pinching with two. */
    var pointers = {};
    var pinch = null;
    function spread() {
      var ps = Object.keys(pointers).map(function (id) { return pointers[id]; });
      return Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
    }
    frame.addEventListener('pointerdown', function (event) {
      frame.setPointerCapture(event.pointerId);
      pointers[event.pointerId] = { x: event.clientX, y: event.clientY };
      if (Object.keys(pointers).length === 2) { pinch = { d: spread(), z: view.z }; }
    });
    frame.addEventListener('pointermove', function (event) {
      var last = pointers[event.pointerId];
      if (!last) { return; }
      var now = { x: event.clientX, y: event.clientY };
      pointers[event.pointerId] = now;
      if (pinch && Object.keys(pointers).length === 2) {
        zoomTo(pinch.z * spread() / Math.max(1, pinch.d));
        return;
      }
      var k = frame.getBoundingClientRect().width / rect().sw;
      view.cx -= (now.x - last.x) / k;
      view.cy -= (now.y - last.y) / k;
      paint();
    });
    function lift(event) {
      delete pointers[event.pointerId];
      if (Object.keys(pointers).length < 2) { pinch = null; }
    }
    frame.addEventListener('pointerup', lift);
    frame.addEventListener('pointercancel', lift);

    var actions = el('div', 'ege-rip__actions');
    var again = el('button', 'fb-btn', opts.only ? 'Cancel' : 'Pick another');
    again.type = 'button';
    again.addEventListener('click', function () {
      closeRip();
      if (opts.only) { openCardEditor(pc, opts.draft); } else { choosePhoto(pc, opts.draft); }
    });
    var next = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Crop'), 'check');
    next.type = 'button';
    next.addEventListener('click', function () {
      var here = { cx: view.cx, cy: view.cy, z: view.z };
      if (round) {
        var avatar = circleToDataUrl(img, rect());
        if (!avatar) { say('That picture is too big. Try a smaller one.', true); return; }
        loaded.keep = true;
        closeRip();
        loaded.keep = false;
        if (opts.only) {
          opts.draft.avatar = avatar;
          openCardEditor(pc, opts.draft);
          return;
        }
        previewPhoto(pc, opts.photo, loaded, opts.rectView, { draft: opts.draft, avatar: avatar, circleView: here });
        return;
      }
      var photo = cropToDataUrl(img, rect(), pc.seasonCard || pc.isTeam ? SEASON_PHOTO_MAX : PHOTO_MAX);
      if (!photo) { say('That picture is too big. Try a smaller one.', true); return; }
      loaded.keep = true;
      closeRip();
      loaded.keep = false;
      /* A Team Card's goes straight on: it has no circle. */
      if (pc.isTeam) {
        previewPhoto(pc, photo, loaded, here, { draft: opts.draft || draftFrom(pc) });
        return;
      }
      /* Then the circle, out of the same picture. */
      cropPhoto(pc, loaded, opts.circleView || null,
        { circle: true, draft: opts.draft || draftFrom(pc), photo: photo, rectView: here });
    });
    actions.appendChild(again);
    actions.appendChild(next);
    stage.appendChild(actions);

    if (img.decode) { img.decode().then(paint, paint); } else { paint(); }
    requestAnimationFrame(paint);
    next.focus({ preventScroll: true });
  }

  /* The card with the new photo on it, and the circle beside it, before
     they are kept. */
  function previewPhoto(pc, photo, loaded, view, extra) {
    var more = extra || {};
    var draft = more.draft || draftFrom(pc);
    var stage = openOverlay((pc.isTeam ? pc.team.short + ' ' : pc.player.first + '’s ') + 'card photo',
      'ege-rip__stage--zoom');
    rip.onClose = function () { if (!loaded.keep) { URL.revokeObjectURL(loaded.url); } };
    var holder = el('div', 'ege-photoprev');
    holder.appendChild(editorFace(pc, photo, draft.nickname));
    if (more.avatar) {
      var ring = el('span', 'ege-editor__avatar ege-photoprev__avatar');
      var team = cardTeam(pc);
      ring.style.setProperty('--ground', team.ground || '#2f4a2b');
      var face = el('img');
      face.src = more.avatar;
      face.alt = '';
      ring.appendChild(face);
      holder.appendChild(ring);
    }
    stage.appendChild(holder);

    var status = el('p', 'ege-rip__hint', '');
    status.setAttribute('role', 'status');
    stage.appendChild(status);

    var actions = el('div', 'ege-rip__actions');
    var again = EGE.icon.add(el('button', 'fb-btn', 'Crop again'), 'refresh');
    again.type = 'button';
    again.addEventListener('click', function () {
      loaded.keep = true;
      closeRip();
      loaded.keep = false;
      cropPhoto(pc, loaded, view, { draft: draft, circleView: more.circleView });
    });
    var keep = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Use this photo'), 'check');
    keep.type = 'button';
    keep.addEventListener('click', function () {
      keep.disabled = true;
      again.disabled = true;
      status.textContent = 'Saving…';
      EGE.cardStore.setCardPhoto(photoKey(pc), photo).then(function (res) {
        if (!res.ok) { return res; }
        state.photos = state.photos || {};
        state.photos[photoKey(pc)] = photo;
        if (EGE.showcase) { EGE.showcase.forget(); }
        if (!more.avatar) { return res; }
        /* The circle goes up with the photo, on the card's style as it is
           saved; the rest of the editor's changes wait for its Save. */
        draft.avatar = more.avatar;
        var saved = savedStyle(pc);
        var base = { nickname: saved ? saved.nickname || '' : '', avatar: more.avatar,
                     show_name: !saved || saved.show_name !== false, show_face: !saved || saved.show_face !== false };
        return saveStyle(pc, styleOf(pc, base));
      }).then(function (res) {
        if (!res.ok) {
          status.textContent = res.message;
          keep.disabled = false;
          again.disabled = false;
          return;
        }
        loaded.keep = false;
        closeRip();
        say('', false);
        renderPlayerCards();
        openCardEditor(pc, draft);
      });
    });
    actions.appendChild(again);
    actions.appendChild(keep);
    stage.appendChild(actions);
    keep.focus({ preventScroll: true });
  }

  function renderPlayerCards() {
    var who = byId('playerCardsWho');
    if (!who.options.length) {
      who.appendChild(new Option('My Player Cards', ''));
      partners().forEach(function (p) { who.appendChild(new Option(p.first + '\u2019s Player Cards', p.email)); });
      who.addEventListener('change', function () { pickPcView(who.value); });
    }
    who.value = state.pcView || '';

    var other = state.pcView ? playerByEmail(state.pcView) : null;
    showWhoFace(other);

    renderPcKinds();
    var holder = byId('playerCards');
    holder.innerHTML = '';
    /* Somebody else's cards keep the real names (js/card-looks.js). */
    holder.toggleAttribute('data-realname', Boolean(state.pcView));
    var whose = state.pcView
      ? { mine: false, email: state.pcView, first: other ? other.first : state.pcView,
          earned: state.pcOther && state.pcOther.earned, photos: state.pcOther && state.pcOther.photos,
          styles: state.pcOther && state.pcOther.styles, seasonCards: state.pcOther && state.pcOther.seasonCards,
          seasonEarned: null }
      : { mine: true, earned: earnedTotals(), photos: state.photos, styles: state.styles,
          seasonCards: state.seasonCards, seasonEarned: state.seasonEarned };
    var spot = state.pcKind + ':' + (state.pcView || '');
    if (state.pcView && !state.pcOther) {
      holder.appendChild(el('p', 'fb-meta', 'Loading ' + whose.first + '\u2019s Player Cards\u2026'));
      return;
    }
    if (state.pcView && state.pcOther.failed) {
      holder.appendChild(el('p', 'fb-meta', whose.first + '\u2019s cards could not be loaded.'));
      return;
    }
    var owned = state.pcView ? state.pcOther.owned : state.owned;
    if (state.pcKind === 'team') {
      /* A Team Card for every team the six have played for, the highest
         rank first, then the furthest on toward the next. */
      var teams = EGE.teamCards && EGE.nflCards && EGE.nflCards.loaded() ? EGE.teamCards.teamCards(owned) : null;
      if (!teams) {
        holder.appendChild(el('p', 'fb-meta', 'Loading\u2026'));
      } else if (!teams.length) {
        holder.appendChild(el('p', 'fb-meta', 'No Team Cards yet.'));
      }
      if (teams && teams.length) {
        renderCarousel(holder, teams.map(function (tc) { return teamCardEl(tc, whose); }), spot);
      }
      return;
    }
    if (state.pcKind === 'season') {
      /* Every Season Card, the six's and NFL players', ordered the same. */
      var seasons = seasonPcs(whose, owned);
      if (!seasons.length) {
        holder.appendChild(el('p', 'fb-meta', whose.mine ? 'No Season Cards yet. They are in the Shop.'
          : whose.first + ' has no Season Cards yet.'));
        return;
      }
      renderCarousel(holder, seasons.map(function (pc) { return playerCardEl(pc, whose); }), spot);
      return;
    }
    /* The six's career Player Cards, the highest rank first and, within a
       rank, the furthest on toward the next (Sam, 2026-12-02;
       EGE.cards.byLadder). */
    renderCarousel(holder, EGE.players.map(function (player) {
      return EGE.cards.playerCard(player, owned);
    }).sort(function (a, b) {
      return EGE.cards.byLadder(a, b) || (a.player.name < b.player.name ? -1 : 1);
    }).map(function (pc) { return playerCardEl(pc, whose); }), spot);
  }

  /* The account's Season Cards, the highest rank first and, within a rank,
     the furthest on toward the next (on the cards of him from that season),
     then the bigger season. */
  function seasonPcs(whose, owned) {
    return (whose.seasonCards || []).map(function (row) { return seasonPc(row, whose, owned); }).filter(Boolean)
      .sort(function (a, b) {
        return EGE.cards.byLadder(a, b) || b.seasonCard.fpts - a.seasonCard.fpts ||
          b.seasonCard.season - a.seasonCard.season;
      });
  }

  /* The six's Player Cards, the NFL teammates' or the Team Cards, over the
     cards. */
  function renderPcKinds() {
    var holder = byId('playerCardsKind');
    if (!holder) { return; }
    holder.innerHTML = '';
    [['career', 'CAREER'], ['season', 'SEASON'], ['team', 'TEAM']].forEach(function (k) {
      var b = chip(k[1], state.pcKind === k[0], function () {
        if (state.pcKind === k[0]) { return; }
        state.pcKind = k[0];
        renderPlayerCards();
      });
      b.classList.add('ege-filterchip');
      holder.appendChild(b);
    });
  }

  /* Beside the picker while somebody else's Player Cards are up: their
     picture, popping in each time a different one is picked. */
  function showWhoFace(other) {
    var face = byId('playerCardsWhoFace');
    var shown = face.hidden ? null : face.dataset.slug;
    if (!other) {
      face.hidden = true;
      face.dataset.slug = '';
      return;
    }
    if (shown === other.slug) { return; }
    face.src = other.headshot;
    face.alt = other.name;
    face.dataset.slug = other.slug;
    face.hidden = false;
    face.classList.remove('is-popping');
    void face.offsetWidth;          /* so the pop plays again */
    face.classList.add('is-popping');
  }

  /* --- the daily spin -------------------------------------------------------

     One free spin a day on the Shop page, turning over at 7:00 AM Central
     (EGE.cards.SPIN). The database rolls the prize (spin_card_wheel) and
     the wheel only shows where it landed, so it is turned after the answer
     comes back. A card comes out face down like a pull, a pack sealed like
     a bought one (already paid for, so tearing it costs nothing), and
     diamonds go straight on the balance.

     The slices are sized for the eye, not to the odds -- at their real
     size the two jackpots would be slivers too thin to read -- and the odds
     are not shown on the page (Sam, 2026-10-16). Once today's spin is spun
     the whole panel goes until the next one opens (Sam, 2026-10-16). */
  var WHEEL = [
    { prize: 'uncommon', deg: 44 },
    { prize: 'diamonds', deg: 36 },
    { prize: 'rare', deg: 30 },
    { prize: 'legendary', deg: 15 },
    { prize: 'nfl-rare', deg: 48 },
    { prize: 'uncommon', deg: 44 },
    { prize: 'nfl', deg: 15 },
    { prize: 'base', deg: 47 },
    { prize: 'diamonds', deg: 36 },
    { prize: 'rare', deg: 30 },
    { prize: 'pro', deg: 15 }
  ];
  /* Each prize's slice and its lettering: the rarities in their own
     colours, diamonds in the diamond's, the Base Pack cream, the NFL Rare
     card the NFL's red, and the jackpots dark, the NFL Pack in the NFL's
     blue. */
  var WHEEL_LOOK = {
    uncommon:  { fill: '#3e9a4b', ink: '#fbf4e6' },
    diamonds:  { fill: '#7fdcf5', ink: '#1d2416' },
    rare:      { fill: '#e8812a', ink: '#1d2416' },
    'nfl-rare': { fill: '#d50a0a', ink: '#ffffff' },
    base:      { fill: '#fbf4e6', ink: '#1d2416' },
    legendary: { fill: '#8a4fd8', ink: '#ffffff' },
    nfl:       { fill: '#013369', ink: '#ffffff' },
    pro:       { fill: '#1d2416', ink: '#f0b82a' }
  };
  var SPIN_MS = 5200;

  /* `keep` is when the panel may go after a spin, once the wheel has shown
     where it stopped. */
  var wheel = { drawn: false, turn: 0, prize: null, keep: 0 };

  function polar(r, deg) {
    var a = deg * Math.PI / 180;
    return (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2);
  }

  /* The wheel, once: slices clockwise from the top, each prize's name along
     the middle of its slice reading out to the rim, and a peg between each
     two. Turned with a CSS transform after that, never redrawn. */
  function drawWheel() {
    var holder = byId('spinWheel');
    if (wheel.drawn || !holder) { return; }
    wheel.drawn = true;
    var R = 92;
    var at = 0;
    var svg = ['<svg viewBox="-100 -100 200 200" focusable="false">',
               '<circle r="99" class="ege-spin__rim"/>'];
    var pegs = [];
    WHEEL.forEach(function (slice) {
      var look = WHEEL_LOOK[slice.prize];
      var prize = EGE.cards.spinPrize(slice.prize);
      var jackpot = prize.jackpot ? ' ege-spin__slice--jackpot' : '';
      var mid = at + slice.deg / 2;
      svg.push('<path class="ege-spin__slice' + jackpot + '" fill="' + look.fill + '" d="M0 0 L' +
        polar(R, at) + ' A' + R + ' ' + R + ' 0 0 1 ' + polar(R, at + slice.deg) + ' Z"/>');
      svg.push('<g transform="rotate(' + mid + ')"><text class="ege-spin__label' +
        (prize.jackpot ? ' ege-spin__label--jackpot' : '') + '" transform="rotate(-90)" x="' + (R - 6) +
        '" y="0" text-anchor="end" dominant-baseline="central" fill="' + look.ink + '">' +
        prize.short.toUpperCase() + '</text></g>');
      pegs.push('<circle class="ege-spin__peg" r="2.6" cx="' + polar(95.5, at).replace(' ', '" cy="') + '"/>');
      at += slice.deg;
    });
    holder.innerHTML = svg.concat(pegs, ['</svg>']).join('');
  }

  /* Somewhere in one of the prize's slices: its middle when the wheel is
     only being put where it stopped, anywhere but its edges for a spin. */
  function sliceAngle(prize, anywhere) {
    var at = 0;
    var picks = [];
    WHEEL.forEach(function (slice) {
      if (slice.prize === prize) { picks.push({ from: at, deg: slice.deg }); }
      at += slice.deg;
    });
    if (!picks.length) { return 0; }
    var pick = picks[anywhere ? Math.floor(Math.random() * picks.length) : 0];
    return pick.from + pick.deg * (anywhere ? 0.2 + Math.random() * 0.6 : 0.5);
  }

  /* Turns the wheel so `prize` is under the pointer at the top: a long spin
     that slows to a stop, or (`spin` false) straight there. */
  function turnTo(prize, spin) {
    var node = byId('spinWheel');
    if (!spin && wheel.prize === prize) { return; }
    var rest = (360 - sliceAngle(prize, spin)) % 360;
    var turn = rest;
    if (spin) {
      turn = wheel.turn - (wheel.turn % 360) + 360 * 6 + rest;
      if (turn - wheel.turn < 360 * 5) { turn += 360; }
    }
    wheel.turn = turn;
    wheel.prize = prize;
    node.style.transition = spin && !reducedMotion()
      ? 'transform ' + SPIN_MS + 'ms cubic-bezier(.12, .7, .08, 1)' : 'none';
    node.style.transform = 'rotate(' + turn + 'deg)';
  }

  /* Where today's spin stands. The day may have turned over since it was
     read, which makes today's spin yesterday's. */
  function spinNow() {
    var s = state.spin;
    if (!s) { return null; }
    var ends = new Date(s.next_at).getTime();
    var over = !isNaN(ends) && Date.now() >= ends;
    return { spin: over ? null : s.spin, nextAt: over ? null : s.next_at };
  }

  function renderSpin() {
    drawWheel();
    if (state.spinning) { return; }
    var panel = byId('spinPanel');
    var go = byId('spinGo');
    var result = byId('spinResult');
    var resets = byId('spinResets');
    var now = spinNow();

    /* Out of sight until today's spin is known, so it never shows for a
       moment to somebody who has spun already; if it cannot be read, the
       panel says so. */
    if (!now) {
      panel.hidden = !state.loaded;
      go.disabled = true;
      EGE.icon.label(go, 'dice', 'Spin');
      resets.textContent = '';
      result.textContent = 'The daily spin could not be loaded. Run supabase/schema.sql to set it up, then reload.';
      spinReady = 0;
      shopBadge();
      return;
    }

    /* Spun: the wheel stays long enough to show where it stopped, then the
       panel goes until the next spin opens. */
    if (now.spin) {
      spinReady = 0;
      shopBadge();
      var left = wheel.keep - Date.now();
      panel.hidden = left <= 0;
      if (left > 0) { window.setTimeout(renderSpin, left + 20); }
      return;
    }

    var enough = EGE.cards.pullable(null).length >= EGE.cards.pack('pro').size;
    panel.hidden = false;
    go.disabled = !state.loaded || !enough;
    EGE.icon.label(go, 'dice', 'Spin');
    resets.textContent = enough ? 'Ready' : '';
    result.textContent = enough ? 'Your free spin is ready.' : 'The wheel opens once there are cards out.';
    spinReady = enough && state.loaded ? 1 : 0;
    shopBadge();
  }

  function doSpin() {
    var go = byId('spinGo');
    if (state.spinning || go.disabled) { return; }
    state.spinning = true;
    go.disabled = true;
    EGE.icon.label(go, 'dice', 'Spinning…');
    byId('spinResult').textContent = '';
    say('', false);

    /* New is the first of a card ever, as in a pack. */
    var seen = Object.assign({}, state.owned);
    var player = state.player;
    EGE.cardStore.spin().then(function (res) {
      if (state.player !== player) { return; }
      if (!res.ok) {
        state.spinning = false;
        /* Spun already, in another tab perhaps: read where it stands. */
        EGE.cardStore.spinToday().then(function (now) {
          if (state.player !== player) { return; }
          if (now) { state.spin = now; }
          renderSpin();
          byId('spinResult').textContent = res.message;
        });
        return;
      }

      var isNew = res.cards.map(function (card) {
        var first = !seen[card.id];
        seen[card.id] = (seen[card.id] || 0) + 1;
        return first;
      });
      /* What it won stays out of the collection until it has been shown. */
      if (res.cards.length) { state.hold = true; }
      state.spin = { next_at: res.nextAt,
                     spin: { prize: res.prize, diamonds: res.won,
                             cards: res.cards.map(function (card) { return card.id; }) } };
      spinReady = 0;
      shopBadge();
      turnTo(res.prize, true);
      window.setTimeout(function () { landed(res, isNew, player); }, reducedMotion() ? 0 : SPIN_MS + 300);
    });
  }

  function landed(res, isNew, player) {
    state.spinning = false;
    if (state.player !== player) { return; }
    var prize = EGE.cards.spinPrize(res.prize);
    var wrap = byId('spinWheel').parentNode;
    /* It glows where it stopped, then fades and goes until tomorrow. */
    var still = reducedMotion() ? 0 : 2400;
    wheel.keep = Date.now() + still;
    wrap.classList.add(prize && prize.jackpot ? 'is-jackpot' : 'is-won');
    window.setTimeout(function () { wrap.classList.add('is-leaving'); }, Math.max(0, still - 450));
    window.setTimeout(function () { wrap.classList.remove('is-won', 'is-jackpot', 'is-leaving'); }, still + 40);

    walletChanged(null, res.diamonds);
    renderSpin();
    renderPacks();

    if (!res.cards.length) {
      renderDaily();
      renderMarket();
      return;
    }
    var pack = prize && prize.pack ? EGE.cards.pack(prize.pack) : null;
    openRip({
      pack: pack, free: true, sellable: Boolean(pack), cards: res.cards, isNew: isNew,
      title: 'Daily Spin' + (pack ? ' · ' + pack.name : ''),
      onClose: function () { reveal(res.cards, isNew); }
    });
  }

  /* --- the shop's daily cards --------------------------------------------- */

  function resetsText(iso) {
    var ms = new Date(iso).getTime() - Date.now();
    if (isNaN(ms)) { return ''; }
    if (ms <= 0) { return 'New cards any minute'; }
    var mins = Math.ceil(ms / 60000);
    var hours = Math.floor(mins / 60);
    return 'New cards in ' + (hours ? hours + 'h ' : '') + (mins % 60) + 'm';
  }

  function renderDaily() {
    var holder = byId('dailyCards');
    holder.innerHTML = '';
    var shop = state.shop;
    byId('dailyResets').textContent = shop && shop.resets_at ? resetsText(shop.resets_at) : '';

    if (!shop || !shop.cards || !shop.cards.length) {
      holder.appendChild(el('p', 'fb-meta', !state.loaded ? 'Loading…'
        : shop ? 'Nothing on the shelf yet. It fills once there are cards out.'
        : 'Today’s cards could not be loaded. Run supabase/schema.sql to set up the shop, then reload.'));
      return;
    }

    var sold = shop.sold || [];
    shop.cards.forEach(function (one, slot) {
      var card = EGE.cards.byId(one.card);
      if (!card) { return; }
      var gone = sold.indexOf(slot) !== -1;
      var cost = EGE.cards.shopPrice(one.rarity);
      var tile = el('div', 'ege-daily__item' + (gone ? ' is-sold' : '') +
        (one.rarity === 'legendary' ? ' ege-daily__item--top' : ''));

      var face = cardEl(card, {});
      pressable(face, describe(card), function () { zoom(card, { owned: state.owned[card.id] || 0 }); });
      tile.appendChild(face);
      if (gone) { tile.appendChild(el('span', 'ege-daily__sold', 'Sold')); }

      var buy = el('button', 'fb-btn fb-btn--primary fb-btn--block ege-daily__buy');
      buy.type = 'button';
      if (gone) {
        buy.textContent = 'Sold';
        buy.disabled = true;
      } else {
        buy.appendChild(document.createTextNode('Buy · '));
        buy.appendChild(price(cost));
        buy.disabled = !state.loaded || state.diamonds === null || state.diamonds < cost;
        buy.addEventListener('click', function () { buyDaily(slot, card, buy); });
      }
      tile.appendChild(buy);
      holder.appendChild(tile);
    });
  }

  function buyDaily(slot, card, button) {
    button.disabled = true;
    say('', false);
    EGE.cardStore.buyShopCard(slot).then(function (res) {
      if (!res.ok) {
        say(res.message, true);
        refresh();
        return;
      }
      var isNew = !state.owned[card.id];
      if (state.shop && state.shop.sold) { state.shop.sold.push(slot); }
      state.hold = true;
      walletChanged(null, res.diamonds);
      renderPacks();
      renderDaily();
      openRip({ title: 'Bought from the shop', cards: [card], isNew: [isNew],
                onClose: function () { reveal([card], [isNew]); } });
    });
  }

  /* --- the market ---------------------------------------------------------- */

  function listingsLeft() {
    var mine = (state.market && state.market.mine) || [];
    return Math.max(0, EGE.cards.MARKET.perDay - mine.length);
  }

  function hoursLeft(iso) {
    var ms = new Date(iso).getTime() - Date.now();
    if (isNaN(ms) || ms <= 0) { return 'ending'; }
    var hours = Math.floor(ms / 3600000);
    return hours ? hours + 'h left' : Math.max(1, Math.ceil(ms / 60000)) + 'm left';
  }

  function listingEl(row) {
    var card = EGE.cards.byId(row.card_id);
    if (!card) { return null; }
    var mine = row.email.toLowerCase() === me();
    var tile = el('div', 'ege-listing' + (mine ? ' is-mine' : ''));

    var face = cardEl(card, { serials: row.serials });
    pressable(face, describe(card), function () { zoom(card, { owned: state.owned[card.id] || 0, serials: row.serials }); });
    tile.appendChild(face);

    var who = el('div', 'ege-listing__who');
    who.appendChild(el('strong', null, mine ? 'Yours' : firstName(row.email)));
    who.appendChild(el('span', 'fb-meta', hoursLeft(row.expires_at)));
    tile.appendChild(who);

    var button;
    if (mine) {
      button = actionButton('Take it down', 'fb-btn--block', function (b) { cancelListing(row, b); });
    } else {
      button = el('button', 'fb-btn fb-btn--primary fb-btn--sm fb-btn--block');
      button.type = 'button';
      button.appendChild(document.createTextNode('Buy · '));
      button.appendChild(price(row.price));
      button.disabled = state.diamonds === null || state.diamonds < row.price;
      button.addEventListener('click', function () { buyListing(row, card, button); });
    }
    if (mine) {
      var asking = el('span', 'ege-listing__price');
      asking.appendChild(document.createTextNode('Asking '));
      asking.appendChild(price(row.price));
      tile.appendChild(asking);
    }
    tile.appendChild(button);
    return tile;
  }

  function renderMarket() {
    var holder = byId('marketList');
    holder.innerHTML = '';
    var m = state.market;

    byId('marketSell').disabled = !state.loaded || !m || !listingsLeft() || !ownedIds().length;
    byId('marketCount').textContent = m ? listingsLeft() + ' of ' + EGE.cards.MARKET.perDay + ' listings left today' : '';

    if (!m) {
      holder.appendChild(el('p', 'fb-meta', state.loaded
        ? 'The market could not be loaded. Run supabase/schema.sql to set it up, then reload.'
        : 'Loading…'));
      return;
    }

    var mine = m.open.filter(function (row) { return row.email.toLowerCase() === me(); });
    var theirs = m.open.filter(function (row) { return row.email.toLowerCase() !== me(); });

    [['Your listings', mine], ['For sale', theirs]].forEach(function (group) {
      var section = el('section', 'ege-library__group');
      section.appendChild(el('h4', 'ege-library__title', group[0]));
      var grid = el('div', 'ege-market__grid');
      group[1].forEach(function (row) {
        var tile = listingEl(row);
        if (tile) { grid.appendChild(tile); }
      });
      if (!grid.children.length) {
        grid.appendChild(el('p', 'fb-meta', group[1] === mine
          ? 'Nothing of yours is up. Sell a card to put one here.'
          : 'Nobody else has anything up right now.'));
      }
      section.appendChild(grid);
      holder.appendChild(section);
    });
  }

  function cancelListing(row, button) {
    button.disabled = true;
    say('', false);
    EGE.cardStore.cancelListing(row.id).then(function (res) {
      if (!res.ok) { say(res.message, true); button.disabled = false; return; }
      refresh();
    });
  }

  function buyListing(row, card, button) {
    button.disabled = true;
    say('', false);
    EGE.cardStore.buyListing(row.id).then(function (res) {
      if (!res.ok) { say(res.message, true); refresh(); return; }
      var isNew = !state.owned[card.id];
      state.hold = true;
      walletChanged(null, res.diamonds);
      renderPacks();
      openRip({ title: 'Bought from ' + firstName(row.email), cards: [card], isNew: [isNew],
                onClose: function () { reveal([card], [isNew]); } });
    });
  }

  /* Picking a card to sell, then its price. */
  function openSellPicker() {
    var pickState = { card: null, rarity: 'all' };
    var stage = openOverlay('Sell a card', 'ege-rip__stage--trade');
    var panel = el('div', 'fb-panel ege-tradebuilder');
    stage.appendChild(panel);

    var head = el('div', 'fb-panel__head');
    head.appendChild(el('span', 'fb-meta', 'Pick a card, then your price. ' +
      listingsLeft() + ' of ' + EGE.cards.MARKET.perDay + ' listings left today.'));
    panel.appendChild(head);

    var col = el('div', 'ege-tradecol ege-sellpick');
    panel.appendChild(col);

    var foot = el('div', 'fb-panel__foot');
    var summary = el('span', 'fb-meta', 'Pick one of your cards.');
    var priceLabel = el('label', 'ege-field ege-field--inline');
    priceLabel.appendChild(el('span', 'fb-eyebrow', 'Price'));
    var input = el('input', 'fb-input ege-swap__input');
    input.type = 'number';
    input.min = String(EGE.cards.MARKET.minPrice);
    input.max = String(EGE.cards.MARKET.maxPrice);
    input.step = '1';
    input.inputMode = 'numeric';
    priceLabel.appendChild(input);
    priceLabel.appendChild(gem());
    var send = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Put it up'), 'tag');
    send.type = 'button';
    foot.appendChild(summary);
    foot.appendChild(priceLabel);
    foot.appendChild(send);
    panel.appendChild(foot);

    function amount() {
      var n = Math.floor(Number(input.value));
      return n >= EGE.cards.MARKET.minPrice && n <= EGE.cards.MARKET.maxPrice ? n : 0;
    }

    function draw() {
      col.innerHTML = '';
      var filter = el('select', 'fb-select ege-filterselect');
      filter.setAttribute('aria-label', 'Rarity');
      filter.appendChild(new Option('Every rarity', 'all'));
      EGE.cards.RARITIES.forEach(function (r) { filter.appendChild(new Option(r.name, r.key)); });
      filter.value = pickState.rarity;
      filter.addEventListener('change', function () { pickState.rarity = filter.value; draw(); });
      col.appendChild(filter);

      /* Not an event's reward card, which never sells; an event's card that
         has just been traded is there but waits to be listed. */
      var cards = ownedIds().map(EGE.cards.byId).filter(function (c) {
        return c && !c.reward && (pickState.rarity === 'all' || c.rarity === pickState.rarity);
      }).sort(EGE.cards.compare);
      var grid = el('div', 'ege-tradegrid');
      cards.forEach(function (card) {
        var on = pickState.card === card;
        var node = cardEl(card, { count: state.owned[card.id], serials: state.serials[card.id] });
        var locked = lockTag(node, state.locks, state.owned, card.id);
        if (on) { node.classList.add('is-picked'); }
        node.setAttribute('aria-pressed', on ? 'true' : 'false');
        pressable(node, describe(card), function () {
          if (locked) {
            summary.textContent = 'That ' + eventOfCard(card).name + ' card was traded in the last ' + LOCK_HOURS +
              ' hours. It can be listed again in ' + waitText(lockedOf(state.locks, card.id)[0]) + '.';
            return;
          }
          pickState.card = on ? null : card;
          /* A starting price: what the shop would charge for it. */
          if (pickState.card && !input.value) {
            input.value = String(EGE.cards.shopPrice(card.rarity) || 30);
          }
          draw();
        });
        grid.appendChild(node);
      });
      if (!cards.length) { grid.appendChild(el('p', 'fb-meta', 'No cards of yours here.')); }
      col.appendChild(grid);
      update();
    }

    function update() {
      var card = pickState.card;
      summary.textContent = card
        ? EGE.cards.rarity(card.rarity).name + ' ' + card.player.first + ', ' + card.headline +
          (amount() ? ', for ' + amount() + (amount() === 1 ? ' diamond.' : ' diamonds.') : '. Pick a price from 1 to 999.')
        : 'Pick one of your cards.';
      send.disabled = !card || !amount() || !listingsLeft();
    }

    input.addEventListener('input', update);
    send.addEventListener('click', function () {
      send.disabled = true;
      var card = pickState.card;
      EGE.cardStore.listCard(card, amount()).then(function (res) {
        if (!res.ok) { summary.textContent = res.message; send.disabled = false; return; }
        closeRip();
        say('', false);
        if (EGE.showcase) { EGE.showcase.forget(); }
        refresh();
      });
    });

    draw();
    panel.tabIndex = -1;
    panel.focus({ preventScroll: true });
  }

  /* --- drawing and loading ---------------------------------------------- */

  function renderAll() {
    renderPacks();
    renderSpin();
    if (state.hold) { return; }
    renderRecent();
    if (state.tab === 'cards') { renderCollection(); }
    renderPlayerCards();
    renderDaily();
    renderSeasonShop();
    renderMarket();
    renderTrades();
    renderWants();
    renderLibrary();
    renderEvent();
  }

  /* The NFL teammates' cards are in (or changed): the NFL Pack can open,
     and the binder, the Player Cards and the Library take them. Held over
     to the next check while something is going on. */
  function nflLanded() {
    if (!state.player || !state.loaded) { return; }
    if (refreshing || polling) { window.setTimeout(nflLanded, 400); return; }
    if (busy()) { owedFull = true; return; }
    renderPacks();
    renderFilters();
    if (state.tab === 'cards') { renderCollection(); }
    renderRecent();
    renderPlayerCards();
    renderLibrary();
    /* The Shop's Season Cards know the teammates, and their ranks, now. */
    renderSeasonShop();
    /* A teammate or a team on a Want List can be looked for now. */
    renderWants();
    loadWantHolders(false, true);
  }

  function build() {
    if (built) { return; }
    built = true;
    if (EGE.nflCards) { EGE.nflCards.onChange(nflLanded); }
    renderFilters();
    /* A tap outside the phone's Sort menu closes it. A pick inside it redraws
       the menu, so a tap on something no longer in the page was inside. */
    document.addEventListener('click', function (event) {
      if (!state.filtersOpen || !event.target.isConnected) { return; }
      if (!byId('collectionFilters').contains(event.target)) { openFilters(false); }
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && state.filtersOpen) { openFilters(false); }
    });
    byId('tradeNew').addEventListener('click', function () { openTradeBuilder(null); });
    byId('wantsAdd').addEventListener('click', openWantPicker);
    byId('marketSell').addEventListener('click', openSellPicker);
    byId('spinGo').addEventListener('click', doSpin);
    /* The countdown to the next spin, and the wheel and a pack held to so
       many a day coming free again at 7:00 AM Central with the page left
       open. */
    var packDay = EGE.cards.cardDay().start;
    window.setInterval(function () {
      if (state.player && state.loaded && !state.spinning) { renderSpin(); }
      if (state.player && state.loaded) { tickEvent(); }
      var today = EGE.cards.cardDay().start;
      if (today !== packDay) {
        packDay = today;
        if (state.player && state.loaded) { renderPacks(); }
      }
    }, 30000);
    Array.prototype.forEach.call(document.querySelectorAll('#cardTabs input'), function (input) {
      input.addEventListener('change', function () { if (input.checked) { setTab(input.value); } });
    });
    byId('swapCredits').addEventListener('input', renderSwap);
    byId('swapBuy').addEventListener('click', buySwap);
    byId('recentMore').addEventListener('click', function () {
      state.recentShown += RECENT_STEP;
      renderRecent();
    });
  }

  function refresh() {
    var player = state.player;
    if (!player) { return Promise.resolve(); }

    /* The NFL teammates' cards come on their own time, mostly out of this
       browser's own store, and redraw what they are in when they land
       (nflLanded). */
    EGE.cardStore.loadNflCards();

    refreshing += 1;
    return Promise.all([
      EGE.cardStore.collectionFor(player.email),
      EGE.cardStore.claimsFor(player.email),
      EGE.wallet.creditsFor(player.email),
      EGE.cardStore.tradesFor(player.email),
      EGE.wallet.diamondsFor(player.email),
      EGE.cardStore.recentOpens(RECENT_MAX),
      loadOther(),
      EGE.cardStore.playerCardAwards(player.email),
      EGE.cardStore.shopToday(),
      EGE.cardStore.market(player.email),
      EGE.cardStore.cardPhotos(player.email),
      loadPcOther(),
      EGE.cardStore.spinToday(),
      EGE.cardStore.events(),
      EGE.cardStore.eventClaims(player.email),
      EGE.cardStore.tradeLocks(player.email),
      EGE.cardStore.pulledFrom(player.email, EGE.cards.HALLOWEEN.pack),
      Promise.all(EGE.cards.PACKS.filter(function (p) { return p.perDay; }).map(function (p) {
        return EGE.cardStore.openedToday(player.email, p.key).then(function (times) { return [p.key, times]; });
      }).concat(EGE.playerPacks ? ['player', 'team'].map(function (day) {
        /* Every Player Pack shares one day's limit, every Team Pack another. */
        return EGE.cardStore.openedToday(player.email, day + ':%').then(function (times) { return [day, times]; });
      }) : [])),
      EGE.cardStore.gamePacks(player.email),
      EGE.cardStore.wantLists(),
      EGE.cardStore.teamCardAwards(player.email),
      EGE.cardStore.cardStyles(player.email),
      EGE.cardStore.seasonCards(player.email),
      EGE.cardStore.seasonCardEarnings(player.email)
    ]).then(function (all) {
      if (state.player !== player) { return; }
      if (all[0] === null) {
        say('Your cards could not be loaded. Run supabase/schema.sql to set up the card tables, then reload.', true);
      } else {
        state.owned = all[0].owned;
        state.first = all[0].first;
        state.serials = all[0].serials || {};
      }
      state.claims = all[1];
      state.credits = all[2];
      state.trades = all[3];
      state.diamonds = all[4];
      state.recent = all[5];
      state.pcAwards = all[7];
      state.tcAwards = all[20];
      state.shop = all[8];
      state.market = all[9];
      state.photos = all[10];
      state.styles = all[21] || {};
      state.seasonCards = all[22] || [];
      state.seasonEarned = all[23];
      state.spin = all[12];
      state.events = all[13] || {};
      state.eventClaims = all[14] || {};
      state.locks = all[15] || {};
      state.pulled = {};
      state.pulled[EGE.cards.HALLOWEEN.key] = all[16] || {};
      state.opened = {};
      (all[17] || []).forEach(function (one) { if (one[1]) { state.opened[one[0]] = one[1]; } });
      if (all[18]) { state.gamePacks = all[18]; }
      takeWantLists(all[19]);
      eventWasOn = eventsOn();
      state.loaded = all[0] !== null;
      if (all[4] === null && all[0] !== null) {
        say('Your diamonds could not be loaded. Run supabase/schema.sql to set up the diamond tables, then reload.', true);
      }
      renderAll();
      loadWantHolders(false);
      /* A Trade for it from off the Cards tab, now there is a collection
         to give from. */
      if (pendingAsk && state.loaded && !state.hold && !rip && /^#cards(\/|$)/.test(window.location.hash)) {
        var ask = pendingAsk;
        pendingAsk = null;
        setTab('trades');
        openTradeBuilder(ask);
      }
    }).then(function () { refreshing -= 1; }, function () { refreshing -= 1; });
  }

  /* --- keeping up in the background --------------------------------------

     js/app.js calls poll() every so often while a Cards page is on screen,
     so an offer, a card sold off the shelf or the market, somebody else's
     pack, or diamonds from a sale turn up without a reload. It asks for a
     little -- where each trade stands and the balance, and on the Shop page
     the shelf, the market and the recent pulls -- and redraws only the part
     that is different, so a check that finds nothing new touches nothing.

     Nothing is redrawn while it would be pulled out from under somebody: a
     pack, a card up close, the trade builder or the crop tool (anything in
     the overlay), the phone's Sort menu, a box being typed in, a refresh
     already on its way, or a tap in the last few seconds that may still be
     waiting on its answer. The next check tries again. `full` reads
     everything again, for a week just out; held over to the next check
     when now is not the moment. */
  var refreshing = 0;
  var polling = false;
  var touched = 0;
  var owedFull = false;
  var TOUCH_QUIET = 4000;

  ['pointerdown', 'keydown'].forEach(function (type) {
    document.addEventListener(type, function () { touched = Date.now(); }, true);
  });

  function busy() {
    if (state.hold || rip || state.filtersOpen || state.sell || holoAll.busy || refreshing || polling || state.spinning) { return true; }
    if (Date.now() - touched < TOUCH_QUIET) { return true; }
    var a = document.activeElement;
    return Boolean(a && (a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' ||
      (a.tagName === 'INPUT' && !/^(radio|checkbox|button|submit)$/.test(a.type))));
  }

  /* Where each trade stands, as one string: a new offer, an answer, or an
     offer seen on another device all change it. */
  function tradeSig(trades) {
    return (trades || []).map(function (t) {
      return t.id + ':' + t.status + (t.seen_at ? ':seen' : '');
    }).sort().join(',');
  }

  var pollCount = 0;
  var pulseFor = null;
  var pulseSeen = {};

  /* When each event starts and ends, as one string. */
  function eventTimes(rows) {
    return EVENTS.map(function (ev) {
      var row = rows && rows[ev.key];
      return row ? row.starts_at + '/' + row.ends_at : '';
    }).join(',');
  }

  function poll(full) {
    var player = state.player;
    if (!player || !state.loaded || !/^#cards(\/|$)/.test(window.location.hash)) { return Promise.resolve(); }
    if (full) { owedFull = true; }
    if (busy()) { return Promise.resolve(); }
    if (owedFull) {
      owedFull = false;
      return refresh();
    }

    /* The shelf, the market and the recent pulls only on the Shop page,
       and every other check: they are what changes least often. */
    pollCount += 1;
    var shop = state.tab === 'shop' && pollCount % 2 === 0;
    /* The Want Lists, and who has what yours is after, every third check
       on the Trades page: a card somebody just pulled turns up there. */
    var wants = state.tab === 'trades' && pollCount % 3 === 0;
    var other = pollCount % 2 === 0;
    polling = true;
    /* The trades, the balance, the events and the Game Packs are read only
       when their fingerprint has moved since they were last read here
       (EGE.wallet.pulse), and every time when there is none. */
    if (pulseFor !== player.email) { pulseFor = player.email; pulseSeen = {}; }
    return EGE.wallet.pulse().then(function (now) {
      var asked = {};
      function due(key, when) {
        if (!when) { return false; }
        if (!now || pulseSeen[key] === undefined || now[key] !== pulseSeen[key]) {
          if (now) { pulseSeen[key] = now[key]; }
          asked[key] = true;
          return true;
        }
        return false;
      }
      return Promise.all([
        due('cardTrades', true) ? EGE.cardStore.tradeStates(player.email) : null,
        due('diamonds', true) ? EGE.wallet.diamondsFor(player.email) : null,
        shop ? EGE.cardStore.shopToday() : null,
        shop ? EGE.cardStore.market(player.email) : null,
        shop ? EGE.cardStore.recentOpens(RECENT_MAX) : null,
        /* Whether an admin has started or ended an event, every other check. */
        due('events', other) ? EGE.cardStore.events() : null,
        /* A Game Pack won on a game that just finished. */
        due('packs', other) ? EGE.cardStore.gamePacks(player.email) : null,
        wants ? EGE.cardStore.wantLists() : null
      ]).then(function (got) {
        /* A read that failed is read again next time. */
        [['cardTrades', 0], ['diamonds', 1], ['events', 5], ['packs', 6]].forEach(function (k) {
          if (asked[k[0]] && got[k[1]] == null) { delete pulseSeen[k[0]]; }
        });
        return got;
      });
    }).then(function (got) {
      polling = false;
      if (state.player !== player || busy()) { return; }

      /* A trade moved: read them all again, and the collection with them
         when one went through, since that changed what is in it. */
      if (got[0] && tradeSig(got[0]) !== tradeSig(state.trades)) {
        var done = got[0].some(function (t) {
          return t.status === 'accepted' && !state.trades.some(function (old) {
            return old.id === t.id && old.status === 'accepted';
          });
        });
        return done ? refresh() : EGE.cardStore.tradesFor(player.email).then(function (trades) {
          /* An empty answer to a non-empty check is a read that failed. */
          if (state.player !== player || busy() || (!trades.length && got[0].length)) { return; }
          state.trades = trades;
          renderTrades();
        });
      }

      /* The balance moved on its own -- a listing sold, a game paid out:
         the nav, and every price it decides can be paid. */
      if (typeof got[1] === 'number' && got[1] !== state.diamonds) {
        walletChanged(null, got[1]);
        renderPacks();
        renderDaily();
        renderMarket();
      }

      if (got[2] && JSON.stringify(got[2]) !== JSON.stringify(state.shop)) {
        state.shop = got[2];
        renderDaily();
      }
      if (got[3] && JSON.stringify(got[3]) !== JSON.stringify(state.market)) {
        state.market = got[3];
        renderMarket();
      }
      if (got[4] && JSON.stringify(got[4]) !== JSON.stringify(state.recent)) {
        state.recent = got[4];
        renderRecent();
      }
      if (got[5] && eventTimes(got[5]) !== eventTimes(state.events)) {
        state.events = got[5];
        eventWasOn = eventsOn();
        renderPacks();
        renderEvent();
      }
      if (got[6] && got[6].map(function (r) { return r.id; }).join() !== state.gamePacks.map(function (r) { return r.id; }).join()) {
        state.gamePacks = got[6];
        renderPacks();
      }
      if (got[7]) {
        var lists = listsSig(state.wants);
        takeWantLists(got[7]);
        if (listsSig(state.wants) !== lists) { renderWants(); }
        loadWantHolders(true);
      }
    }, function () { polling = false; });
  }

  /* Called by js/app.js whenever #cards is shown; `tab` is the page from
     #cards/{tab}, or nothing to stay on the one showing. */
  function render(tab) {
    var player = EGE.auth.currentPlayer();
    byId('cardsLocked').hidden = Boolean(player);
    byId('cardsContent').hidden = !player;

    if (!player) { pendingAsk = null; reset(); return; }
    if (state.player !== player) {
      reset();
      state.player = player;
    }
    build();
    setTab(tab || state.tab, true);
    renderFilters();
    renderAll();
    owedFull = false;
    refresh();
  }

  /* Signed out: forget everything this page knew. */
  function reset() {
    closeRip();
    state.player = null;
    state.owned = {};
    state.first = {};
    state.serials = {};
    state.claims = {};
    state.credits = null;
    state.diamonds = null;
    state.loaded = false;
    state.fresh = {};
    state.newTrades = {};
    state.trades = [];
    state.hold = false;
    state.view = null;
    state.other = null;
    state.recent = null;
    state.recentShown = RECENT_STEP;
    state.pcAwards = null;
    state.tcAwards = null;
    state.shop = null;
    state.market = null;
    state.photos = null;
    state.styles = {};
    state.seasonCards = [];
    state.seasonEarned = null;
    state.pcIndex = {};
    state.pcView = null;
    state.pcOther = null;
    state.spin = null;
    state.spinning = false;
    state.events = {};
    state.eventClaims = {};
    state.pulled = {};
    state.locks = {};
    state.gamePacks = [];
    state.wants = null;
    state.wantsFailed = false;
    state.wantHas = null;
    wantAskSig = '';
    window.clearTimeout(wantSave.timer);
    wantSave.timer = null;
    eventWasOn = null;
    setsReady.library = 0;
    setsReady.event = 0;
    if (state.sell) { window.clearTimeout(state.sell.timer); }
    state.sell = null;
    var panel = byId('collectionPanel');
    if (panel) { panel.classList.remove('is-selling'); }
    var bar = byId('sellBar');
    if (bar) { bar.hidden = true; }
    wheel.prize = null;
    binder.key = null;
    binder.sig = null;
    setBadge(0);
  }

  /* --- the admin's demo packs -------------------------------------------

     A pack ripped on the admin page to try the openings out: rolled the
     way a real one is, opened in the same overlay, and nothing else --
     nothing is paid and nothing goes into anybody's collection. `best`
     makes the last card a Legendary, Mystic or Iconic, so the big pulls can
     be seen without waiting for the odds. Hands back { ok, message }. */
  function demoPack(packKey, best) {
    var pack = EGE.cards.pack(packKey);
    if (!pack) { return { ok: false, message: 'There is no such pack.' }; }
    var cards = EGE.cards.rollPack(packKey);
    if (cards.length !== pack.size) {
      return { ok: false, message: 'Not enough cards are out yet to fill a ' + pack.name + '.' };
    }

    var message = '';
    /* A costume card for the best one: a Legendary out of the pack, in
       costume. Only a pack with costumes has them. */
    var costume = best === 'costume';
    if (costume) {
      if (!pack.event || !EGE.cards.eventOf(pack.event).costumeTag) {
        return { ok: false, message: 'Only a Halloween Pack has costume cards.' };
      }
      best = 'legendary';
    }
    if (best) {
      var pool = EGE.cards.pullable(packKey).filter(function (c) { return c.rarity === best; });
      if (costume) { pool = pool.map(EGE.cards.costumeOf).filter(Boolean); }
      if (!pool.length) { pool = EGE.cards.pullable(null).filter(function (c) { return c.rarity === best; }); }
      if (pool.length) {
        /* Still one card above Legendary at most, still no more
           Legendary-or-better than the pack holds, and still worst to
           best, with the chosen one last. */
        var legend = EGE.cards.rankOf('legendary');
        var room = EGE.cards.legendaryCap(pack) - 1;
        var bigRoom = EGE.cards.rankOf(best) > legend ? 0 : 1;
        cards = cards.slice(0, -1).map(function (c) {
          var r = EGE.cards.rankOf(c.rarity);
          if (r < legend) { return c; }
          if (room > 0 && (r === legend || bigRoom > 0)) {
            room -= 1;
            if (r > legend) { bigRoom -= 1; }
            return c;
          }
          return EGE.cards.rollPack(packKey)[0];
        }).filter(Boolean);
        cards = EGE.cards.packOrder(cards).concat([pool[Math.floor(Math.random() * pool.length)]]);
      } else {
        message = 'No ' + EGE.cards.rarity(best).name + ' card is out yet, so this pack came out as it rolled.';
      }
    }

    openRip({
      pack: pack,
      cards: cards,
      isNew: cards.map(function () { return false; }),
      title: pack.name + ' (demo)',
      demo: true,
      again: function () { demoPack(packKey, costume ? 'costume' : best); }
    });
    return { ok: true, message: message };
  }

  /* What the showcase on a player page and the admin panel draw with. */
  return {
    render: render,
    reset: reset,
    poll: poll,
    refreshBadge: refreshBadge,
    cardEl: cardEl,
    playerCardFace: playerCardFace,
    seasonPc: seasonPc,
    teamCardFace: teamCardFace,
    describe: describe,
    pressable: pressable,
    zoom: zoom,
    zoomPlayer: zoomPlayer,
    openSeasonCard: openSeasonCard,
    zoomTeam: zoomTeam,
    openOverlay: openOverlay,
    closeOverlay: closeRip,
    demoPack: demoPack
  };
})();
