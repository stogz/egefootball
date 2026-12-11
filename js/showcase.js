/* ==========================================================================
   EGE Football — the showcase on a player page
   Up to twelve cards, two rows of six (Sam, 2026-11-06), a player picks
   out of their collection to show off on their own page; any of them can
   be one of their Player Cards instead ('pc:{slug}' among the ids; NFL
   Player Cards, 'npc:{slug}', were taken out on 2026-11-18), or one of
   their Season Cards ('sc:{season}:{slug}') or Team Cards ('tc:{team}',
   Sam, 2026-12-02). Anybody can see it, signed in or not; only the player
   can change it, and only with cards they own. A card traded away comes
   down on its own (supabase/schema.sql prunes it when the trade goes
   through); a Team Card with no card of its team left is left out here.

   js/app.js calls render() every time it draws a player page. The picker
   (pick) reads the collection once while editing and draws it a few rows
   at a time as it is scrolled, like the Cards page's binder.

   place(id) is Add to showcase in a card's details (Sam, 2026-12-05): it
   goes to the player's own page, where every one of the twelve spots is
   tapped to put the card there, in place of what is in it or in an empty
   one, and saved at once.

   Depends on: data/cards.js, js/cards.js, js/cards-view.js, js/auth.js.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.showcase = (function () {
  'use strict';

  var SIZE = 12;                    /* set_card_showcase holds to the same */
  var STALE_AFTER = 20 * 1000;

  var cache = {};                   /* email -> { ids, players, at } */
  var shown = null;                 /* the player on screen */
  var editing = null;               /* the ids being arranged, while editing */
  var placing = null;               /* a card's id to put in a spot: { id, scrolled } */
  var ownCards = null;              /* the editor's own collection, once read */
  var ownSerials = null;            /* and its serials */
  var ownFirst = null;              /* and when each card was first pulled */
  var ownPhotos = null;             /* and their card photos */
  var ownEarned = null;             /* and what their Player and Team Cards have earned */
  var ownSeasons = null;            /* and their Season Cards */
  var ownSeasonEarned = null;       /* and what those have earned: { all, now } */
  var PC = 'pc:';                   /* a slot holding a Player Card: 'pc:{slug}' */
  var NPC = 'npc:';                 /* or an NFL teammate's: 'npc:{slug}' */
  var SC = 'sc:';                   /* a Season Card: 'sc:{season}:{slug}' */
  var TC = 'tc:';                   /* a Team Card: 'tc:{team}' */
  var message = '';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text != null) { node.textContent = text; }
    return node;
  }

  function byId(id) { return document.getElementById(id); }

  function isMine(player) {
    var me = EGE.auth.currentPlayer();
    return Boolean(me && player && me.slug === player.slug);
  }

  function nflReady() { return Boolean(EGE.nflCards && EGE.nflCards.loaded()); }

  /* A slot drawn out of the NFL cards: an NFL card, a Team Card or an NFL
     player's Season Card. */
  function isNfl(id) {
    if (id.indexOf(NPC) === 0 || id.indexOf(TC) === 0) { return true; }
    var m = /^sc:\d{4}:(.+)$/.exec(id);
    if (m) { return !EGE.playerBySlug(m[1]); }
    return Boolean(EGE.nflCards && EGE.nflCards.isNflId(id));
  }

  function savedIds(player) {
    var hit = cache[player.email];
    return hit ? hit.ids : [];
  }

  /* What showcased_player_cards handed over for the player on screen. */
  function saved() { return (cache[shown.email] || {}).players || {}; }

  /* A showcased card's serials: the editor's own once read, else what
     showcased_player_cards handed over. */
  function serialsOf(id) {
    return (editing && ownSerials && ownSerials[id]) || (saved().serials || {})[id] || null;
  }

  /* The cards a slot's rank is worked out from: the editor's own
     collection once read, else what showcased_player_cards handed over. */
  function slotCards() { return (editing && ownCards) || saved().cards || {}; }

  /* A card's photo and its name from the card editor (js/card-looks.js),
     by its key there: the slug, 's:{season}:{slug}' or 't:{team}'. */
  function looksOf(key) {
    var photos = editing && ownPhotos ? ownPhotos : saved().photos || {};
    var styles = editing && EGE.cardLooks ? EGE.cardLooks.all() : saved().styles || {};
    return { photo: photos[key] || null, style: styles[key] || null };
  }

  /* A slot's Player Card: 'pc:{slug}' worked out from the cards of that
     player the owner holds, with what it has earned and its photo. Null
     for anything else, or a player with no cards behind it. An NFL
     teammate's career Player Card ('npc:{slug}') was taken out on
     2026-11-18 (Sam): a slot that still holds one shows nothing. */
  function slotPlayerCard(id) {
    if (id.indexOf(PC) !== 0) { return null; }
    var p = EGE.playerBySlug(id.slice(PC.length));
    if (!p) { return null; }
    var pc = EGE.cards.playerCard(p, slotCards());
    if (!pc.copies) { return null; }
    var earned = (editing && ownEarned) || saved().earned;
    pc.earned = earned ? (earned[p.slug] || 0) : null;
    var look = looksOf(p.slug);
    pc.photo = look.photo;
    pc.style = look.style;
    return pc;
  }

  /* A slot's Season Card, 'sc:{season}:{slug}', at the rank the cards of
     him from that season give it. An NFL player's waits for the NFL cards
     (render reads them). */
  function slotSeasonCard(id) {
    var m = /^sc:(\d{4}):(.+)$/.exec(id);
    if (!m) { return null; }
    var rows = (editing && ownSeasons) || saved().seasons || [];
    var row = rows.filter(function (r) { return String(r.season) === m[1] && r.slug === m[2]; })[0];
    if (!row || (!row.ege && !nflReady())) { return null; }
    var earned = editing && ownSeasonEarned ? ownSeasonEarned
      : saved().seasonEarned ? { all: saved().seasonEarned, now: {} } : null;
    var pc = EGE.cardsView.seasonPc(row, { seasonEarned: earned }, slotCards());
    if (!pc) { return null; }
    var look = looksOf('s:' + m[1] + ':' + m[2]);
    pc.photo = look.photo;
    pc.style = look.style;
    return pc;
  }

  /* A slot's Team Card, 'tc:{team}', out of the owner's NFL cards of that
     team (data/team-cards.js); none once they hold no card of it. */
  function slotTeamCard(id) {
    if (id.indexOf(TC) !== 0 || !EGE.teamCards || !nflReady()) { return null; }
    var key = id.slice(TC.length);
    var tc = EGE.teamCards.teamCard(key, slotCards());
    if (!tc.cards) { return null; }
    var earned = (editing && ownEarned) || saved().earned;
    tc.earned = earned ? (earned[TC + key] || 0) : null;
    var look = looksOf('t:' + key);
    tc.photo = look.photo;
    tc.style = look.style;
    return tc;
  }

  function rankText(card) {
    return (card.rank ? card.rank.name : 'unranked') + ', ' + Math.round(card.points) + ' fantasy points collected';
  }

  /* What a slot holds, drawn and opened up close: { face(), label, open(),
     card }, or null when it holds nothing to show (a card no longer held,
     or one of the NFL cards before they are read). Each opens with what it
     stands for: a card with who else has it and, on somebody else's page,
     a Trade for it. */
  function slotItem(id, mine) {
    var whose = mine ? null : shown.first;
    var pc = slotPlayerCard(id);
    if (pc) {
      return {
        face: function () { return EGE.cardsView.playerCardFace(pc, pc.earned, pc.photo, pc.style); },
        label: pc.player.name + ' Player Card, ' + rankText(pc),
        open: function () { EGE.cardsView.zoomPlayer(pc, { whose: whose }); }
      };
    }
    var sc = slotSeasonCard(id);
    if (sc) {
      return {
        face: function () { return EGE.cardsView.playerCardFace(sc, sc.earned, sc.photo, sc.style); },
        label: sc.player.name + ' ' + sc.seasonCard.season + ' Season Card, ' + rankText(sc),
        open: function () {
          EGE.cardsView.openSeasonCard(sc, { photo: sc.photo, style: sc.style, whoseFirst: whose });
        }
      };
    }
    var tc = slotTeamCard(id);
    if (tc) {
      return {
        face: function () { return EGE.cardsView.teamCardFace(tc, tc.earned, tc.photo, tc.style); },
        label: tc.team.name + ' Team Card, ' + rankText(tc),
        open: function () {
          EGE.cardsView.zoomTeam(tc, { earned: tc.earned, photo: tc.photo, style: tc.style, whose: whose });
        }
      };
    }
    var card = EGE.cards.byId(id);
    if (!card) { return null; }
    var viewer = EGE.auth.currentPlayer();
    return {
      card: card,
      face: function () { return EGE.cardsView.cardEl(card, { serials: serialsOf(id) }); },
      label: EGE.cardsView.describe(card),
      open: function () { EGE.cardsView.zoom(card, { tradeWith: viewer && !mine ? shown.email : null, serials: serialsOf(id) }); }
    };
  }

  /* --- drawing ----------------------------------------------------------- */

  function draw() {
    var player = shown;
    var panel = byId('showcasePanel');
    if (!player || !player.email) { panel.hidden = true; return; }

    var mine = isMine(player);
    if (!mine) { editing = null; }
    var loaded = Boolean(cache[player.email]);
    var ids = editing || savedIds(player);
    /* Cards, Player Cards, Season Cards and Team Cards share the slots, in
       the order picked. */
    var items = ids.map(function (id) { return slotItem(id, mine); }).filter(Boolean);

    /* Somebody else's page with nothing up has no panel at all. */
    panel.hidden = !mine && !items.length;
    if (panel.hidden) { return; }

    if (!mine) { placing = null; }
    var place = mine && placing && !editing ? placing : null;
    /* Placing waits for the NFL cards too, so no spot looks empty that
       holds one. */
    var ready = loaded && !(savedIds(player).some(isNfl) && !nflReady());

    var note = byId('showcaseNote');
    note.textContent = message || (place ? (ready ? 'Tap a spot for this card.' : 'Loading\u2026')
      : editing ? 'Pick up to ' + SIZE + ' of your cards.'
      : mine && !items.length ? '' : items.length + ' of ' + SIZE);

    var edit = byId('showcaseEdit');
    edit.hidden = !mine || Boolean(editing) || Boolean(place) || !loaded;

    var holder = byId('showcaseCards');
    holder.innerHTML = '';
    var grid = el('div', 'ege-showcase__grid');
    /* Somebody else's cards keep the real names (js/card-looks.js). */
    if (!mine) { grid.setAttribute('data-realname', ''); }

    if (editing) {
      for (var i = 0; i < SIZE; i += 1) { grid.appendChild(editSlot(i)); }
      holder.appendChild(grid);
      holder.appendChild(editActions());
      return;
    }

    if (place) {
      if (!ready) { return; }
      /* A folded showcase opens for it. */
      var fold = panel.querySelector('.ege-collapse');
      if (panel.classList.contains('is-collapsed') && fold) { fold.click(); }
      var spots = savedIds(player);
      for (var at = 0; at < SIZE; at += 1) { grid.appendChild(placeSlot(spots, at)); }
      holder.appendChild(grid);
      holder.appendChild(placeActions());
      if (!place.scrolled) {
        place.scrolled = true;
        window.requestAnimationFrame(function () { panel.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
      }
      return;
    }

    if (!items.length) {
      var empty = el('div', 'ege-showcase__empty');
      empty.appendChild(el('p', 'fb-meta', loaded
        ? 'Put your favourite cards here for everybody to see on your page.'
        : 'Loading\u2026'));
      if (loaded) {
        var start = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Pick your cards'), 'cards');
        start.type = 'button';
        start.addEventListener('click', startEditing);
        empty.appendChild(start);
      }
      holder.appendChild(empty);
      return;
    }

    /* Every kind opens up close on a tap. */
    items.forEach(function (item) {
      var node = item.face();
      EGE.cardsView.pressable(node, item.label, item.open);
      grid.appendChild(node);
    });
    holder.appendChild(grid);
  }

  function editSlot(at) {
    var id = editing[at];
    var item = id ? slotItem(id, true) : null;
    var slot = el('div', 'ege-showcase__slot');

    if (!item) {
      var add = el('button', 'ege-showcase__add');
      add.appendChild(EGE.icon('add'));
      add.appendChild(el('span', null, 'Add a card'));
      add.type = 'button';
      add.addEventListener('click', function () { pick(at); });
      slot.appendChild(add);
      return slot;
    }

    var node = item.face();
    if (!item.card) {
      node.setAttribute('role', 'img');
      node.setAttribute('aria-label', item.label);
    }
    slot.appendChild(node);
    var row = el('div', 'ege-showcase__slotactions');
    /* Two icons under the card: another card in its place, or none. */
    var swap = EGE.icon.label(el('button', 'fb-btn fb-btn--sm'), 'refresh', '', 'Replace');
    swap.type = 'button';
    swap.addEventListener('click', function () { pick(at); });
    var drop = EGE.icon.label(el('button', 'fb-btn fb-btn--sm'), 'delete', '', 'Remove');
    drop.type = 'button';
    drop.addEventListener('click', function () {
      editing.splice(at, 1);
      draw();
    });
    row.appendChild(swap);
    row.appendChild(drop);
    slot.appendChild(row);
    return slot;
  }

  /* --- Add to showcase from a card's details ----------------------------- */

  /* One of the twelve spots while a card is being placed: what is in it,
     or an empty spot, either of them a button that puts the card there. */
  function placeSlot(spots, at) {
    var id = spots[at];
    var item = id ? slotItem(id, true) : null;
    var slot = el('div', 'ege-showcase__slot ege-showcase__slot--place');
    var here = el('button', item ? 'ege-showcase__here' : 'ege-showcase__add');
    here.type = 'button';
    if (item) {
      var face = item.face();
      face.setAttribute('aria-hidden', 'true');
      here.appendChild(face);
      var mark = el('span', 'ege-showcase__heremark');
      mark.appendChild(EGE.icon('refresh'));
      here.appendChild(mark);
      here.setAttribute('aria-label', 'Put it here, in place of ' + item.label);
      here.title = 'Replace';
    } else {
      here.appendChild(EGE.icon('add'));
      here.appendChild(el('span', null, 'Put it here'));
    }
    here.addEventListener('click', function () { putAt(spots, at, here); });
    slot.appendChild(here);
    return slot;
  }

  /* The card in spot `at`, out of any other spot it was in, saved. */
  function putAt(spots, at, button) {
    var id = placing.id;
    var ids = spots.slice();
    var target = at < ids.length ? at : ids.length;
    ids[target] = id;
    ids = ids.filter(function (one, i) { return one !== id || i === target; });
    button.disabled = true;
    EGE.cardStore.setShowcase(ids).then(function (res) {
      if (!res.ok) {
        message = res.message;
        button.disabled = false;
        draw();
        return;
      }
      placing = null;
      message = '';
      delete cache[shown.email];
      render(shown);
    });
  }

  function placeActions() {
    var row = el('div', 'fb-row fb-row--wrap ege-showcase__actions');
    var cancel = el('button', 'fb-btn', 'Cancel');
    cancel.type = 'button';
    cancel.addEventListener('click', function () {
      placing = null;
      message = '';
      draw();
    });
    row.appendChild(cancel);
    return row;
  }

  /* From a card's details: to the player's own page, its showcase ready to
     take the card. */
  function place(id) {
    var me = EGE.auth.currentPlayer();
    if (!me) { return; }
    placing = { id: id, scrolled: false };
    editing = null;
    message = '';
    if (shown && shown.slug === me.slug && window.location.hash === '#' + me.slug) {
      draw();
      return;
    }
    window.location.hash = '#' + me.slug;
  }

  function editActions() {
    var row = el('div', 'fb-row fb-row--wrap ege-showcase__actions');
    var save = EGE.icon.add(el('button', 'fb-btn fb-btn--primary', 'Save'), 'save');
    save.type = 'button';
    save.addEventListener('click', function () {
      save.disabled = true;
      EGE.cardStore.setShowcase(editing.slice()).then(function (res) {
        if (!res.ok) {
          message = res.message;
          save.disabled = false;
          draw();
          return;
        }
        editing = null;
        message = '';
        /* Read back, so the Player, Season and Team Cards come with their
           earnings and photos. */
        delete cache[shown.email];
        render(shown);
      });
    });
    var cancel = el('button', 'fb-btn', 'Cancel');
    cancel.type = 'button';
    cancel.addEventListener('click', function () {
      editing = null;
      message = '';
      draw();
    });
    row.appendChild(save);
    row.appendChild(cancel);
    return row;
  }

  function startEditing() {
    editing = savedIds(shown).slice();
    ownLoad = null;
    ownCards = null;
    ownSerials = null;
    ownFirst = null;
    ownPhotos = null;
    ownEarned = null;
    ownSeasons = null;
    ownSeasonEarned = null;
    message = '';
    draw();
  }

  /* --- picking a card ----------------------------------------------------- */

  var ownLoad = null;               /* the editor's own collection being read */
  var picking = null;               /* the open picker's watch on its last row */

  /* The editor's collection, card photos, earnings, Season Cards and the
     NFL cards, read once while editing: every slot's picker opens on what
     the first one read, rather than reading it all again on each tap.
     Resolves whether the collection could be read; a read that failed is
     tried again on the next tap. */
  function loadOwn(player) {
    if (ownCards) { return Promise.resolve(true); }
    if (ownLoad) { return ownLoad; }
    var asked = Promise.all([
      EGE.cardStore.collectionFor(player.email), EGE.cardStore.cardPhotos(player.email),
      EGE.cardStore.playerCardEarnings(player.email), EGE.cardStore.loadNflCards(),
      EGE.cardStore.seasonCards(player.email), EGE.cardStore.seasonCardEarnings(player.email)
    ]).then(function (all) {
      if (ownLoad === asked) { ownLoad = null; }
      if (!all[0] || !editing || shown !== player) { return false; }
      ownCards = all[0].owned;
      ownSerials = all[0].serials || {};
      ownFirst = all[0].first || {};
      ownPhotos = all[1] || {};
      ownEarned = all[2];
      ownSeasons = all[4] || [];
      ownSeasonEarned = all[5];
      return true;
    }, function () {
      if (ownLoad === asked) { ownLoad = null; }
      return false;
    });
    ownLoad = asked;
    return asked;
  }

  /* What the picker offers, in its order: every card the player owns that
     is not already up. Their Player Cards, Season Cards and Team Cards
     first, each in the Players page's order (the highest rank, then the
     furthest on), then their cards, rarest first, each kind under its
     heading. Each is { card, node() }, and its face is made only once it
     is drawn. `put` puts one in the slot. `find` is the picker's sort,
     filter and search bar (js/card-finder.js, Sam 2026-12-11): the cards
     come in its order, and the Player, Season and Team Cards stay while it
     leaves them (a player, a team, the search). */
  function pickList(put, find) {
    var owned = ownCards || {};
    var photos = ownPhotos || {};
    var earned = ownEarned;
    function isUp(id) { return editing.indexOf(id) !== -1; }
    function styleFor(key) { return EGE.cardLooks ? EGE.cardLooks.styleFor(key) : null; }

    function offer(id, label, face) {
      return {
        card: true,
        node: function () {
          var node = face();
          EGE.cardsView.pressable(node, 'Put up ' + label(), function () { put(id); });
          return node;
        }
      };
    }
    function line(tag, className, text) {
      return { card: false, node: function () { return el(tag, className, text); } };
    }

    var players = EGE.players.map(function (p) { return EGE.cards.playerCard(p, owned); })
      .filter(function (pc) { return pc.copies > 0 && !isUp(PC + pc.player.slug); })
      .filter(function (pc) {
        return find.fitsItem({ nfl: false, slug: pc.player.slug, teamKey: EGE.teamKeyFor(pc.player),
                               words: pc.player.name + ' player card' });
      })
      .sort(EGE.cards.byLadder)
      .map(function (pc) {
        var slug = pc.player.slug;
        return offer(PC + slug, function () { return pc.player.name + '’s Player Card'; }, function () {
          return EGE.cardsView.playerCardFace(pc, earned ? earned[slug] || 0 : null, photos[slug] || null,
            styleFor(slug));
        });
      });
    /* As the SEASON tab has them: then the bigger season, the later one. */
    var seasonCards = (ownSeasons || [])
      .map(function (row) { return EGE.cardsView.seasonPc(row, { seasonEarned: ownSeasonEarned }, owned); })
      .filter(function (pc) { return pc && !isUp(SC + pc.seasonCard.season + ':' + pc.player.slug); })
      .filter(function (pc) {
        var season = pc.seasonCard.season;
        return find.fitsItem({ nfl: Boolean(pc.player.nfl), slug: pc.player.slug,
                               teamKey: pc.player.nfl ? pc.player.site : EGE.teamKeyFor(pc.player, season),
                               words: pc.player.name + ' ' + season + ' season card' });
      })
      .sort(function (a, b) {
        return EGE.cards.byLadder(a, b) || b.seasonCard.fpts - a.seasonCard.fpts ||
          b.seasonCard.season - a.seasonCard.season;
      })
      .map(function (pc) {
        var key = pc.seasonCard.season + ':' + pc.player.slug;
        return offer(SC + key, function () { return pc.player.name + '’s ' + pc.seasonCard.season + ' Season Card'; },
          function () {
            return EGE.cardsView.playerCardFace(pc, pc.earned, photos['s:' + key] || null, styleFor('s:' + key));
          });
      });
    /* Only the teams you hold cards of. */
    var teams = (EGE.teamCards && nflReady() ? EGE.teamCards.teamCards(owned) : [])
      .filter(function (tc) { return tc.cards > 0 && !isUp(TC + tc.key); })
      .filter(function (tc) {
        var nfl = EGE.nfl.teams[tc.key];
        return find.fitsItem({ nfl: true, slug: null, teamKey: nfl ? nfl.site : null,
                               words: (nfl ? nfl.name + ' ' + tc.key + ' ' + EGE.nfl.city(tc.key) : tc.key) + ' team card' });
      })
      .map(function (tc) {
        return offer(TC + tc.key, function () { return 'the ' + tc.team.name + ' Team Card'; }, function () {
          return EGE.cardsView.teamCardFace(tc, earned ? earned[TC + tc.key] || 0 : null,
            photos['t:' + tc.key] || null, styleFor('t:' + tc.key));
        });
      });
    var cards = find.apply(pickPool()).map(function (card) {
      return offer(card.id, function () { return EGE.cardsView.describe(card); }, function () {
        return EGE.cardsView.cardEl(card, { count: owned[card.id], serials: (ownSerials || {})[card.id] });
      });
    });

    var list = [];
    var kinds = [['Player Cards', players], ['Season Cards', seasonCards], ['Team Cards', teams]]
      .filter(function (kind) { return kind[1].length; });
    kinds.forEach(function (kind) { list = list.concat([line('h4', 'ege-showcase__pickhead', kind[0])], kind[1]); });
    if (!kinds.length) { return cards; }
    list.push(line('h4', 'ege-showcase__pickhead', 'Cards'));
    return list.concat(cards.length ? cards
      : [line('p', 'fb-meta ege-showcase__picknote', find.changed() ? 'No cards match that.'
        : 'Nothing else in your collection to put up. Rip a pack on the Cards tab.')]);
  }

  /* The cards the picker can offer: every one owned that is not up. */
  function pickPool() {
    var owned = ownCards || {};
    return Object.keys(owned).map(EGE.cards.byId).filter(function (card) {
      return card && !(editing && editing.indexOf(card.id) !== -1);
    });
  }

  /* The picker draws the way the Cards page's binder does (Sam,
     2026-12-02): its first few rows, then a few more each time the end of
     what is drawn comes within reach of the bottom of the screen as it is
     scrolled, rather than every card in the collection at once. */
  function perRow(grid) {
    var cols = window.getComputedStyle(grid).gridTemplateColumns;
    var n = cols && cols !== 'none' ? cols.trim().split(/\s+/).length : 0;
    return n || 5;
  }

  function stopPicking() {
    if (picking) { picking.disconnect(); picking = null; }
  }

  /* `scroller` is what scrolls: the overlay the picker is open in. */
  function drawPicks(grid, list, scroller) {
    var drawn = 0;
    var marker = el('div', 'ege-binder__more');
    marker.setAttribute('aria-hidden', 'true');

    /* Another `rows` rows of cards; a heading takes none of them. */
    function more(rows) {
      var left = perRow(grid) * rows;
      var batch = document.createDocumentFragment();
      while (drawn < list.length && left > 0) {
        var one = list[drawn];
        drawn += 1;
        batch.appendChild(one.node());
        if (one.card) { left -= 1; }
      }
      marker.remove();
      grid.appendChild(batch);
      if (drawn >= list.length) { stopPicking(); return; }
      if (!picking) { more(list.length); return; }
      /* Watched afresh each time it moves, so it is checked again straight
         away: still in reach means another few rows. */
      grid.appendChild(marker);
      picking.unobserve(marker);
      picking.observe(marker);
    }

    stopPicking();
    if (window.IntersectionObserver) {
      picking = new window.IntersectionObserver(function (entries) {
        var near = entries.some(function (e) { return e.isIntersecting; });
        if (near && marker.isConnected) { more(3); }
      }, { root: scroller, rootMargin: '0px 0px 600px 0px' });
    }
    more(4);
  }

  function pick(at) {
    var player = shown;
    var stage = EGE.cardsView.openOverlay(editing[at] ? 'Replace a card' : 'Add a card',
      'ege-rip__stage--picker');
    var panel = el('div', 'fb-panel ege-tradebuilder');
    var body = el('div', 'fb-panel__body');
    if (!ownCards) { body.appendChild(el('p', 'fb-meta', 'Loading your collection…')); }
    panel.appendChild(body);
    stage.appendChild(panel);
    stopPicking();

    function put(id) {
      stopPicking();
      if (at < editing.length) { editing[at] = id; } else { editing.push(id); }
      EGE.cardsView.closeOverlay();
      draw();
    }

    loadOwn(player).then(function (ok) {
      /* Shut by now, or another slot's picker open in its place. */
      if (!editing || shown !== player || !stage.isConnected) { return; }
      body.innerHTML = '';
      /* Nothing at all to offer, whichever league: say so, with no bar. */
      var everything = ok ? pickList(put, EGE.cardFinder.create({ pool: pickPool, start: { league: 'all' } })) : [];
      if (!everything.length) {
        body.appendChild(el('p', 'fb-meta', ok
          ? 'Nothing else in your collection to put up. Rip a pack on the Cards tab.'
          : 'Your collection could not be loaded.'));
        return;
      }
      /* The bar over the cards, the same as the Library's. A change draws
         the picks again from the top. */
      var grid = el('div', 'ege-tradegrid ege-tradegrid--tall');
      var find = EGE.cardFinder.create({
        pool: pickPool,
        first: function () { return ownFirst || {}; },
        serials: function () { return ownSerials || {}; },
        onChange: function () {
          grid.innerHTML = '';
          var list = pickList(put, find);
          if (!list.length) { grid.appendChild(el('p', 'fb-meta ege-showcase__picknote', 'No cards match that.')); return; }
          drawPicks(grid, list, stage.parentNode);
        }
      });
      body.appendChild(find.node);
      body.appendChild(grid);
      drawPicks(grid, pickList(put, find), stage.parentNode);
    });
  }

  /* --- loading ------------------------------------------------------------ */

  function render(player) {
    if (!shown || !player || shown.slug !== player.slug) {
      editing = null;
      message = '';
    }
    if (placing && !isMine(player)) { placing = null; }
    shown = player;
    if (!player || !player.email) { draw(); return; }

    draw();
    var hit = cache[player.email];
    if (hit && Date.now() - hit.at < STALE_AFTER) { return; }

    Promise.all([
      EGE.cardStore.showcaseFor(player.email),
      EGE.cardStore.showcasePlayersFor(player.email)
    ]).then(function (both) {
      cache[player.email] = { ids: both[0], players: both[1], at: Date.now() };
      if (shown === player) { draw(); }
      /* An NFL teammate's card, a Team Card or an NFL player's Season Card
         up there is drawn once the NFL cards are read. */
      if ((both[0] || []).some(isNfl) && !nflReady()) {
        EGE.cardStore.loadNflCards().then(function () { if (shown === player) { draw(); } });
      }
    });
  }

  /* After a trade the showcase may have lost a card. */
  function forget() { cache = {}; }

  document.addEventListener('DOMContentLoaded', function () {
    var edit = byId('showcaseEdit');
    if (edit) { edit.addEventListener('click', startEditing); }
  });

  return { render: render, forget: forget, place: place };
})();
