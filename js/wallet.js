/* ==========================================================================
   EGE Football — credits, diamonds and inventory
   Two balances per player and a row per thing they own, all in Supabase (see
   supabase/schema.sql). Credits are the simulation's money; diamonds are the
   card game's, and only ever move one way: credits buy diamonds, nothing
   buys credits back. The table's policies do the real enforcing: a player
   reads and writes only their own, an admin reads and writes everyone's.
   Nothing here is a security boundary — it is the shape of the UI.

   Depends on: js/auth.js.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.wallet = (function () {
  'use strict';

  var CREDITS = 'player_credits';
  var INVENTORY = 'player_inventory';
  var ADMINS = 'admins';
  var GAME_BOOSTERS = 'game_boosters';
  var AWARDS = 'credit_awards';
  var DIAMONDS = 'player_diamonds';
  var DIAMOND_AWARDS = 'diamond_awards';
  var PUBLISHED = 'published_weeks';

  var isAdmin = false;

  function client() {
    return EGE.auth.supabaseClient ? EGE.auth.supabaseClient() : null;
  }

  function fail(message) { return Promise.resolve({ ok: false, message: message }); }

  function offline() {
    return 'The shop cannot reach Supabase. Run supabase/schema.sql and check js/supabase-config.js.';
  }

  /* --- who is an admin --------------------------------------------------- */

  function refreshAdmin(email) {
    var c = client();
    isAdmin = false;
    if (!c || !email) { return Promise.resolve(false); }

    return c.from(ADMINS).select('email').eq('email', email).maybeSingle()
      .then(function (res) {
        isAdmin = Boolean(!res.error && res.data);
        return isAdmin;
      })
      .catch(function () { return false; });
  }

  /* Client viewer mode: an admin seeing the site the way a player does,
     switched on from the player portal and kept on this device until it
     is switched off. While it is on, admin() says no everywhere the page
     asks, so nothing only an admin gets is drawn; realAdmin() is still the
     truth, for the switch itself. The database's policies are not touched:
     this is what the page shows, not what the account may do. */
  var VIEWER_KEY = 'ege.viewerMode';

  function viewerMode() {
    try { return window.localStorage.getItem(VIEWER_KEY) === 'on'; } catch (e) { return false; }
  }

  function setViewerMode(on) {
    try {
      if (on) { window.localStorage.setItem(VIEWER_KEY, 'on'); } else { window.localStorage.removeItem(VIEWER_KEY); }
    } catch (e) { /* private browsing: it lasts as long as the page */ }
  }

  function realAdmin() { return isAdmin; }

  function admin() { return isAdmin && !viewerMode(); }

  /* --- credits ----------------------------------------------------------- */

  function creditsFor(email) {
    var c = client();
    if (!c) { return Promise.resolve(null); }

    return c.from(CREDITS).select('credits').eq('email', email).maybeSingle()
      .then(function (res) {
        if (res.error) { return null; }
        return res.data ? res.data.credits : EGE.shop.startingCredits;
      })
      .catch(function () { return null; });
  }

  function setCredits(email, credits) {
    var c = client();
    if (!c) { return fail(offline()); }

    var amount = Math.max(0, Math.round(Number(credits) || 0));
    return c.from(CREDITS)
      .upsert({ email: email, credits: amount, updated_at: new Date().toISOString() },
              { onConflict: 'email' })
      .then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message }; }
        return { ok: true, credits: amount };
      });
  }

  /* --- diamonds ----------------------------------------------------------

     Read like credits, but not written like them: a player's diamonds only
     move through database functions (paying a game, buying diamonds, opening
     a pack, claiming a set), so the one straight write here is the admin's.
     Null when the balance could not be read, so a page never mistakes
     "unreachable" for "has none". */
  function diamondsFor(email) {
    var c = client();
    if (!c || !email) { return Promise.resolve(null); }

    return c.from(DIAMONDS).select('diamonds').eq('email', email).maybeSingle()
      .then(function (res) {
        if (res.error) { return null; }
        return res.data ? res.data.diamonds : 0;
      })
      .catch(function () { return null; });
  }

  function allDiamonds() {
    var c = client();
    if (!c) { return Promise.resolve([]); }

    return c.from(DIAMONDS).select('*')
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  /* Admin only: the table's policies refuse anybody else. */
  function setDiamonds(email, diamonds) {
    var c = client();
    if (!c) { return fail(offline()); }

    var amount = Math.max(0, Math.round(Number(diamonds) || 0));
    return c.from(DIAMONDS)
      .upsert({ email: email, diamonds: amount, updated_at: new Date().toISOString() },
              { onConflict: 'email' })
      .then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message }; }
        return { ok: true, diamonds: amount };
      });
  }

  /* Credits into diamonds, at EGE.economy.DIAMONDS_PER_CREDIT. Both balances
     move in one transaction in buy_diamonds (supabase/schema.sql), which
     also charges the rate, so the page is only asking. */
  function buyDiamonds(credits) {
    var c = client();
    if (!c) { return fail(offline()); }

    var spend = Math.round(Number(credits) || 0);
    if (spend < 1) { return fail('Spend at least one credit.'); }

    return c.rpc('buy_diamonds', { p_credits: spend }).then(function (res) {
      if (res.error) {
        return { ok: false, message: String(res.error.message || '').replace(/\s*CONTEXT:.*$/, '') };
      }
      var after = res.data || {};
      var got = spend * EGE.economy.DIAMONDS_PER_CREDIT;
      return {
        ok: true,
        credits: Number(after.credits),
        diamonds: Number(after.diamonds),
        message: got + ' diamonds for ' + spend + (spend === 1 ? ' credit.' : ' credits.')
      };
    }).catch(function (error) {
      return { ok: false, message: error.message };
    });
  }

  /* --- inventory --------------------------------------------------------- */

  function inventoryFor(email) {
    var c = client();
    if (!c) { return Promise.resolve([]); }

    return c.from(INVENTORY).select('*').eq('email', email)
      .order('purchased_at', { ascending: false })
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  /* Every account at once — only an admin's policies will return more than
     their own rows. */
  function allInventory() {
    var c = client();
    if (!c) { return Promise.resolve([]); }

    return c.from(INVENTORY).select('*').order('purchased_at', { ascending: false })
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  function allCredits() {
    var c = client();
    if (!c) { return Promise.resolve([]); }

    return c.from(CREDITS).select('*')
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  /* --- what a purchase does to the ratings -------------------------------- */

  /* Training rolls its downside once, when it is bought, and the result is
     stored: nobody gets to re-roll by reloading the page.

     One twelve-sided die for the whole purchase. On a 1, 2 or 3 the downside
     lands, all of it; on 4 and up, none of it. Rolling each risk separately
     is what made three coin flips add up to a debuff nearly every time. */
  function rollEffects(item) {
    var effects = {};
    Object.keys(item.effects || {}).forEach(function (key) {
      effects[key] = item.effects[key];
    });

    if (item.needsTarget || !(item.risks || []).length) { return effects; }

    /* The roll is worth telling the player about, but it is not an attribute,
       so it is handed back beside the effects rather than stored among them —
       a `__roll` key in there would turn up in his boost summary as a rating
       he had bought. */
    var roll = 1 + Math.floor(Math.random() * EGE.shop.riskDie);
    lastRoll = roll;

    if (roll <= EGE.shop.riskFailsOn) {
      item.risks.forEach(function (risk) {
        effects[risk.attribute] = (effects[risk.attribute] || 0) + risk.amount;
      });
    }
    return effects;
  }

  /* What the last training die came up, for the message that follows it. */
  var lastRoll = null;

  function rollMessage(item) {
    if (!(item.risks || []).length || lastRoll === null) { return ''; }
    var bad = lastRoll <= EGE.shop.riskFailsOn;
    var said = ' Rolled a ' + lastRoll + ' on a d' + EGE.shop.riskDie + ' \u2014 ' +
               (bad ? 'the downside landed.' : 'no downside.');
    lastRoll = null;
    return said;
  }

  function effectsForTarget(item, target) {
    var effects = {};
    if (item.needsTarget && target) { effects[target] = item.boost || 1; }
    return effects;
  }

  /* How many of this item a player already owns, which is what makes the
     next one dearer. */
  function ownedCount(rows, key) {
    return (rows || []).filter(function (row) { return row.item_key === key; }).length;
  }

  /* Everything bought, everywhere, summed per attribute per account, so a
     boosted overall shows on every page. Intel rows are invisible to anyone
     but their owner, and carry no effects anyway. */
  function loadBoosts() {
    var c = client();
    if (!c) { return Promise.resolve({}); }

    return c.from(INVENTORY).select('email, item_key, quantity, effects, active, season')
      .then(function (res) {
        /* A request that failed says nothing about what has been bought, so
           whatever was there already stays -- nothing on the first load, and
           the last good answer on a refresh, rather than every overall on
           the page dropping back to its base number for one bad request. */
        if (res.error) { return EGE.appliedBoosts || {}; }
        var boosts = {};
        /* Hyperbaric Chambers owned, which take 7.5% each off the
           offseason's regression (data/aging.js). Every chamber row has
           effects, so everybody's are public. */
        var chambers = {};

        (res.data || []).forEach(function (row) {
          if (row.item_key === 'hyperbaric') {
            var owner = EGE.players.filter(function (p) {
              return p.email && row.email && p.email.toLowerCase() === row.email.toLowerCase();
            })[0];
            if (owner) {
              chambers[owner.slug] = (chambers[owner.slug] || 0) +
                (typeof row.quantity === 'number' ? row.quantity : 1);
            }
          }

          /* A row with effects is a workout or rating points, and those are in
             the ratings for good once bought -- there is no switch for them,
             so a row left switched off from before still counts. Only what
             the row itself carries: the same for its owner as for everybody
             else, who cannot see a row that carries nothing. */
          var effects = EGE.rowEffects({ effects: row.effects });
          if (lapsed(row) || !effects) { return; }

          /* Rows are owned by an email; ratings are keyed by player. */
          var player = EGE.players.filter(function (p) {
            return p.email && row.email && p.email.toLowerCase() === row.email.toLowerCase();
          })[0];
          if (!player) { return; }

          var forPlayer = boosts[player.slug] || (boosts[player.slug] = {});
          Object.keys(effects).forEach(function (attr) {
            forPlayer[attr] = (forPlayer[attr] || 0) + effects[attr];
          });
        });

        EGE.appliedBoosts = boosts;
        EGE.appliedChambers = chambers;
        return boosts;
      })
      .catch(function () { return EGE.appliedBoosts || {}; });
  }

  /* --- buying ------------------------------------------------------------ */

  /* Six players and one shop, so the balance is read, checked and written
     in sequence rather than locked. The worst case is a double spend from
     two tabs at once, which an admin can put right. */
  function buy(email, item, target, player) {
    var c = client();
    if (!c) { return fail(offline()); }
    if (!item) { return fail('That item is not in the shop.'); }
    if (item.needsTarget && !target) { return fail('Choose which attribute to raise.'); }

    /* An NFL quarterback room is the sim's, so its rosters have to be in
       before the quarterback is checked against it. */
    var teamKey = player ? EGE.teamKeyFor(player, EGE.currentSeason) : null;
    if (EGE.needsQuarterback(item, player) && teamKey && EGE.nfl.keyForSite(teamKey) &&
        EGE.nflRosters.get(EGE.currentSeason) === undefined) {
      return EGE.nflRosters.load(EGE.currentSeason).then(function () { return buy(email, item, target, player); });
    }

    /* A connection is with somebody. The page will not let the button go
       without one picked, and it has to be a quarterback on his own team. */
    var quarterback = null;
    if (EGE.needsQuarterback(item, player)) {
      if (!target) { return fail('Choose which quarterback the connection is with.'); }
      if (EGE.quarterbacksFor(player, EGE.currentSeason).indexOf(target) === -1) {
        return fail(target + ' is not a quarterback on your team.');
      }
      quarterback = target;
    }

    /* The button is disabled too, but a disabled button is a suggestion. */
    var allowed = EGE.itemAvailable(item, EGE.currentSeason, player);
    if (!allowed.ok) { return fail(allowed.reason); }

    /* Both up front, because a stacking price depends on what is already
       owned: asking for the balance, pricing it, and only then reading the
       inventory would price the fourth workout as though it were the first.
       And it is priced here rather than taken from the page, which is the
       whole reason this runs on what the server says. */
    return Promise.all([creditsFor(email), inventoryFor(email)]).then(function (both) {
      var balance = both[0];
      var rows = both[1];
      if (balance === null) { return { ok: false, message: offline() }; }

      /* A level-based connection is priced off how far it already is with
         this quarterback, not off everything the player has ever bought. */
      var held = item.levels ? stackedRow(rows, item.key, quarterback) : null;
      if (held && !held.active) {
        return { ok: false, message: 'An admin turned that connection off, so it cannot be built up.' };
      }
      var level = held ? quantityOf(held) : 0;
      var price = EGE.priceFor(item, item.levels ? level : EGE.timesBought(rows, item.key));
      if (balance < price) {
        return { ok: false, message: 'Not enough credits — that costs ' + price + ', you have ' + balance + '.' };
      }

      var effects = item.needsTarget ? effectsForTarget(item, target) : rollEffects(item);

      return Promise.resolve().then(function () {
        var existing = item.levels ? held
                     : (item.consumable ? stackedRow(rows, item.key, null) : null);

        var write = existing
          ? c.from(INVENTORY).update(item.levels ? {
              quantity: level + 1,
              credits: (existing.credits || 0) + price,
              item_name: EGE.connectionName(item, player, quarterback, level + 1)
            } : {
              quantity: quantityOf(existing) + 1,
              credits: (existing.credits || 0) + price
            }).eq('id', existing.id)
          : c.from(INVENTORY).insert({
              email: email,
              item_key: item.key,
              item_name: EGE.connectionName(item, player, quarterback),
              target: target || null,
              quantity: 1,
              credits: price,
              effects: effects,
              consumable: Boolean(item.consumable),
              season: item.seasonBound ? EGE.currentSeason : null,
              active: !item.consumable   /* a booster is in effect only once used */
            });

        return write.then(function (res) {
          if (res.error) { return { ok: false, message: res.error.message }; }
          return setCredits(email, balance - price).then(function (spent) {
            if (!spent.ok) { return spent; }
            return {
              ok: true,
              effects: effects,
              message: 'Bought ' + EGE.connectionName(item, player, quarterback, level + 1) + ' for ' + price +
                       ' credits.' + rollMessage(item),
              credits: spent.credits
            };
          });
        });
      });
    });
  }

  /* Things bought over and over stack onto one row: rating points and
     performance boosters both keep a quantity rather than a row apiece. */
  function stackedRow(rows, itemKey, target) {
    return (rows || []).filter(function (row) {
      return row.item_key === itemKey && (row.target || null) === (target || null);
    })[0] || null;
  }

  function quantityOf(row) {
    return typeof row.quantity === 'number' ? row.quantity : 1;
  }

  /* Buys one point on one attribute. The price comes from what the attribute
     is at right now, so it is worked out here rather than trusted from the
     page that asked. */
  function buyUpgrade(email, player, attributeKey, points) {
    var c = client();
    if (!c) { return fail(offline()); }

    var wanted = points || 1;
    var attribute = EGE.economy.upgradePlan(player).filter(function (row) {
      return row.key === attributeKey;
    })[0];

    if (!attribute) {
      var known = EGE.boostableFor(player).filter(function (row) {
        return row.key === attributeKey;
      })[0];
      if (known && EGE.economy.TRAINING_ONLY_GROUPS.indexOf(known.groupKey) !== -1) {
        return fail(known.label + ' moves through offseason training, not credits.');
      }
      return fail('That attribute is not one this position is judged on.');
    }
    if (attribute.cost === null) {
      return fail(attribute.label + ' is already at ' + EGE.economy.MAX_RATING + '.');
    }

    /* Never sell more than there is room for below 99. */
    var buying = EGE.economy.pointsAvailable(attribute.value, wanted);
    if (!buying) {
      return fail(attribute.label + ' is already at ' + EGE.economy.MAX_RATING + '.');
    }

    var price = EGE.economy.bulkCost(attribute.value, buying);

    return creditsFor(email).then(function (balance) {
      if (balance === null) { return { ok: false, message: offline() }; }
      if (balance < price) {
        return {
          ok: false,
          message: 'Not enough credits — that costs ' + price + ', you have ' + balance + '.'
        };
      }

      return inventoryFor(email).then(function (rows) {
        var existing = stackedRow(rows, 'upgrade', attributeKey);
        var owned = existing ? quantityOf(existing) + buying : buying;
        var effects = {};
        effects[attributeKey] = owned;

        var write = existing
          ? c.from(INVENTORY).update({
              quantity: owned,
              effects: effects,
              credits: (existing.credits || 0) + price
            }).eq('id', existing.id)
          : c.from(INVENTORY).insert({
              email: email,
              item_key: 'upgrade',
              item_name: attribute.label,
              target: attributeKey,
              quantity: buying,
              credits: price,
              effects: effects,
              consumable: false,
              season: null,
              active: true
            });

        return write.then(function (res) {
          if (res.error) { return { ok: false, message: res.error.message }; }
          return setCredits(email, balance - price).then(function (spent) {
            if (!spent.ok) { return spent; }
            return {
              ok: true,
              message: attribute.label + ' ' + attribute.value + ' \u2192 ' + (attribute.value + buying) +
                       ' for ' + price + ' credits.',
              credits: spent.credits
            };
          });
        });
      });
    });
  }

  /* --- credits earned ---------------------------------------------------- */

  /* What a player has been paid this season, newest first. */
  function awardsFor(email, season) {
    var c = client();
    if (!c || !email) { return Promise.resolve([]); }

    return c.from(AWARDS).select('*')
      .eq('email', email).eq('season', season || EGE.currentSeason)
      .order('awarded_at', { ascending: false })
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  /* Every award for a season, across every account. An admin's policies are
     what make this return more than one player's worth. */
  function allAwards(season) {
    var c = client();
    if (!c) { return Promise.resolve([]); }

    var query = c.from(AWARDS).select('*');
    if (season) { query = query.eq('season', season); }

    return query.order('awarded_at', { ascending: false })
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  /* Pays whatever the season data says this player is owed and has not had
     yet: the offseason allowance on the way into a season, and the credits
     for each touchdown as the results are posted.

     Nothing is worked out here — data/economy.js decides what is owed, and
     Postgres decides what is new, in one transaction, so calling this on
     every page load is both safe and the whole point. A result committed
     with two touchdowns in it turns into twenty credits the next time the
     player opens the site. */
  /* A wager on a game doubles its credits or takes them away, and the
     ledger only ever tops an award up -- so the stickers have to be in
     before anything is paid, or a lost wager would be paid in full and
     never taken back. Pass `boostersLoaded` when they already are, as
     syncDiamonds takes it. */
  function syncAwards(player, season, boostersLoaded) {
    var c = client();
    if (!c || !player || !player.email) { return Promise.resolve({ paid: 0 }); }

    var year = season || EGE.currentSeason;
    var ready = boostersLoaded || year !== EGE.currentSeason
      ? Promise.resolve()
      : loadGameBoosters(year);

    return ready.then(function () {
      var owed = EGE.economy.awardsEarned(player, year);
      if (!owed.length) { return { paid: 0 }; }

      return c.rpc('pay_credit_awards', {
        p_email: player.email,
        p_season: year,
        p_awards: owed
      }).then(function (res) {
        if (res.error) { return { paid: 0, message: res.error.message }; }
        return { paid: Number(res.data) || 0 };
      });
    }).catch(function () { return { paid: 0 }; });
  }

  /* Every game's diamonds this player is owed and has not had yet: the same
     games the credits are paid for, times the booster on each.

     The stickers have to be in before the sums are done, or a boosted game
     would be paid as a plain one until the next visit (the ledger would top
     it up then, but there is no reason to wait). A week already written up
     carries its booster in the season file; one still to be written up has
     it in Supabase, which is what loading them for the live season is for.
     Pass `boostersLoaded` when they already are -- the admin paying all six
     loads them once. */
  function syncDiamonds(player, season, boostersLoaded) {
    var c = client();
    if (!c || !player || !player.email) { return Promise.resolve({ paid: 0 }); }

    var year = season || EGE.currentSeason;
    if (!EGE.economy.paysDiamonds(year)) { return Promise.resolve({ paid: 0 }); }

    var ready = boostersLoaded || year !== EGE.currentSeason
      ? Promise.resolve()
      : loadGameBoosters(year);

    return ready.then(function () {
      var owed = EGE.economy.diamondAwardsEarned(player, year);
      if (!owed.length) { return { paid: 0 }; }

      return c.rpc('pay_diamond_awards', {
        p_email: player.email,
        p_season: year,
        p_awards: owed
      }).then(function (res) {
        if (res.error) { return { paid: 0, message: res.error.message }; }
        return { paid: Number(res.data) || 0 };
      });
    }).catch(function () { return { paid: 0 }; });
  }

  /* Every game's diamonds for a season, across every account an admin can
     see. */
  function allDiamondAwards(season) {
    var c = client();
    if (!c) { return Promise.resolve([]); }

    var query = c.from(DIAMOND_AWARDS).select('*');
    if (season) { query = query.eq('season', season); }

    return query.order('awarded_at', { ascending: false })
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  /* Every row of a query, a thousand at a time: Supabase hands back at most
     1000 rows a request and quietly leaves the rest off (allRows in
     js/cards.js does the same for the collection). `query` makes the
     request afresh each time, asked with count: 'exact'; `order` is the
     columns that keep the pages in the same order. */
  var PAGE = 1000;

  function pagedRows(query, order) {
    var rows = [];
    function page() {
      var q = query();
      order.forEach(function (col) { q = q.order(col, { ascending: true }); });
      return q.range(rows.length, rows.length + PAGE - 1).then(function (res) {
        if (res.error) { return { data: null, error: res.error }; }
        var got = res.data || [];
        rows = rows.concat(got);
        var more = typeof res.count === 'number' ? rows.length < res.count : got.length === PAGE;
        return got.length && more ? page() : { data: rows, error: null };
      });
    }
    return page();
  }

  /* A ledger that only ever grows (diamond_awards, live_bet_log), kept in
     this browser (EGE.localCache) so the diamonds page reads only the rows
     added since it last did, not all of them every time: the free plan
     counts every byte Supabase sends. `read(since)` asks for the rows
     stamped at or after `since` (an ISO time; null for every row), `at`
     is a row's stamp and `id` what makes it that row. A row is asked for
     again for ten minutes after the newest one kept, so one written by
     somebody else's slower transaction a moment before is not missed, and
     the whole ledger is read again once a week whatever happens. Null
     when it could not be read. */
  var LEDGER_VERSION = 1;
  var LEDGER_OVERLAP = 10 * 60000;
  var LEDGER_FULL = 7 * 86400000;

  function keptLedger(key, read, at, id) {
    var store = EGE.localCache;
    return (store ? store.get(key) : Promise.resolve(undefined)).then(function (kept) {
      var good = kept && kept.version === LEDGER_VERSION && Array.isArray(kept.rows) &&
        typeof kept.full === 'number' && Date.now() - kept.full < LEDGER_FULL;
      return read(good ? kept.since : null).then(function (res) {
        if (!res || res.error) { return null; }
        var rows = good ? kept.rows.slice() : [];
        var where = {};
        rows.forEach(function (row, i) { where[id(row)] = i; });
        (res.data || []).forEach(function (row) {
          var k = id(row);
          if (where[k] == null) { where[k] = rows.length; rows.push(row); }
          else { rows[where[k]] = row; }
        });
        var newest = rows.reduce(function (n, row) {
          var t = Date.parse(at(row));
          return isNaN(t) ? n : Math.max(n, t);
        }, 0);
        if (store) {
          store.set(key, {
            version: LEDGER_VERSION,
            full: good ? kept.full : Date.now(),
            since: newest ? new Date(newest - LEDGER_OVERLAP).toISOString() : null,
            rows: rows
          });
        }
        return rows;
      });
    }).catch(function () { return null; });
  }

  /* Every diamond_awards row of one account that paid anything, every
     season. */
  function diamondAwardRows(c, email) {
    return keptLedger('diamond-awards:' + email.toLowerCase(), function (since) {
      return pagedRows(function () {
        var q = c.from(DIAMOND_AWARDS).select('season, award_key, diamonds, note, awarded_at', { count: 'exact' })
          .eq('email', email).gt('diamonds', 0);
        return since ? q.gte('awarded_at', since) : q;
      }, ['season', 'award_key']);
    }, function (row) { return row.awarded_at; }, function (row) { return row.season + '|' + row.award_key; });
  }

  /* Every live bet of one account that has been settled (live_bet_log:
     the bet, the game it was on, the stake and what it paid). Null when
     it could not be read: before the schema has the log, or offline. */
  function betRows(c, email) {
    return keptLedger('bet-log:' + email.toLowerCase(), function (since) {
      return pagedRows(function () {
        var q = c.from('live_bet_log')
          .select('bet_id, game_id, season, week, home, away, market, pick, bet, stake, x, payout, settled_at',
                  { count: 'exact' })
          .eq('email', email);
        return since ? q.gte('settled_at', since) : q;
      }, ['bet_id']);
    }, function (row) { return row.settled_at; }, function (row) { return String(row.bet_id); });
  }

  /* Where one account's diamonds came from, for the diamonds page: every
     diamond_awards row that paid anything -- its own games (game-w{week}),
     its Player Cards' bonuses (pc-{slug}-w{week}), its Team Cards' wins,
     its Season Cards' weeks, every season -- and the rest, each read from
     where it is already kept: the holo merges that paid
     (card_merges.diamonds), the Library sets and Gold Rush sets claimed
     (card_set_claims and card_event_claims, whose `reward` says the
     diamonds), its cards sold on the market (card_listings, status 'sold',
     for their price) and its settled live bets (live_bet_log). Null when
     the awards could not be read; any of the rest that cannot be read -- a
     table the schema has not got yet -- comes back as none rather than
     failing the page (the bets as null: not read, rather than none). */
  function diamondHistory(email) {
    var c = client();
    if (!c || !email) { return Promise.resolve(null); }

    function rows(res) { return res && !res.error ? (res.data || []) : []; }

    return Promise.all([
      diamondAwardRows(c, email),
      c.from('card_merges').select('card_id, diamonds, merged_at')
        .eq('email', email).gt('diamonds', 0)
        .order('merged_at', { ascending: false }).limit(100),
      c.from('card_set_claims').select('set_key, reward, claimed_at').eq('email', email),
      c.from('card_event_claims').select('event_key, set_key, reward, claimed_at').eq('email', email),
      c.from('card_listings').select('card_id, rarity, price, buyer_email, resolved_at')
        .eq('email', email).eq('status', 'sold')
        .order('resolved_at', { ascending: false }).limit(100),
      betRows(c, email)
    ]).then(function (all) {
      if (!all[0]) { return null; }
      return {
        awards: all[0],
        merges: rows(all[1]),
        sets: rows(all[2]),
        eventSets: rows(all[3]),
        sales: rows(all[4]),
        bets: all[5]
      };
    }).catch(function () { return null; });
  }

  /* Hands out credits an admin has decided on — a salary, a Pro Bowl,
     whatever the earnings table calls it. Added straight onto the balance
     and not logged anywhere: the credits are the point, not a record of
     them.

     Read, then written. A balance that cannot be read is never treated as
     nothing, or awarding 30 would set it to 30. */
  function awardCredits(email, credits) {
    var c = client();
    if (!c) { return fail(offline()); }

    var amount = Math.round(Number(credits) || 0);
    if (amount <= 0) { return fail('An award has to be worth something.'); }

    return creditsFor(email).then(function (have) {
      if (have === null) {
        return { ok: false, message: 'Could not read the balance \u2014 nothing was added.' };
      }
      return setCredits(email, have + amount).then(function (res) {
        if (!res.ok) { return res; }
        return { ok: true, credits: res.credits,
                 message: amount + ' credits added \u2014 ' + res.credits + ' now.' };
      });
    });
  }

  /* Everybody's balance at once, from the admin page: `add` puts the amount
     on top of what each player has (a negative amount takes it off, never
     below nothing), `set` makes every balance that number. Credits or
     diamonds, every player with a sign-in.

     One player at a time, read then written, like an award. A balance that
     cannot be read is left alone rather than treated as nothing, and is
     named in what comes back. */
  function adjustEveryone(currency, mode, amount) {
    var diamonds = currency === 'diamonds';
    var read = diamonds ? diamondsFor : creditsFor;
    var write = diamonds ? setDiamonds : setCredits;
    var word = diamonds ? 'diamonds' : 'credits';

    var value = Math.round(Number(amount));
    if (isNaN(value)) { return fail('Type a number first.'); }
    if (mode === 'set' && value < 0) { return fail('A balance cannot go below nothing.'); }
    if (mode !== 'set' && !value) { return fail('Adding nothing changes nothing.'); }

    return Promise.all(EGE.playersWithAccounts().map(function (player) {
      var next = mode === 'set'
        ? Promise.resolve(value)
        : read(player.email).then(function (have) {
            return have === null ? null : Math.max(0, have + value);
          });
      return next.then(function (to) {
        if (to === null) { return { player: player, ok: false }; }
        return write(player.email, to).then(function (res) {
          return { player: player, ok: res.ok };
        });
      });
    })).then(function (all) {
      var missed = all.filter(function (one) { return !one.ok; })
                      .map(function (one) { return one.player.first; });
      var done = all.length - missed.length;
      var what = mode === 'set'
        ? 'Everybody now has ' + value + ' ' + word + '.'
        : (value > 0 ? value + ' ' + word + ' added to' : (-value) + ' ' + word + ' taken off') +
          ' every balance.';
      if (!done) { return { ok: false, message: 'No balance could be changed.' }; }
      return {
        ok: !missed.length,
        message: what + (missed.length ? ' ' + missed.join(', ') + ' could not be changed.' : '')
      };
    });
  }

  /* --- weeks that are out -------------------------------------------------- */

  /* Which weeks the admin has published, as { season: [week, ...] }. Read by
     everyone, signed in or not: it is what decides whether a visitor sees a
     score at all.

     Until this has loaded the site shows fixtures, never results, so a page
     that cannot reach Supabase is behind rather than wrong. */
  /* One at a time, like the stored weeks below, so the second of two
     asks at once can find the first's answer still good. */
  var publishing = Promise.resolve();

  function loadPublishedWeeks() {
    var next = publishing.then(readWeeksOut, readWeeksOut);
    publishing = next.then(function () {}, function () {});
    return next;
  }

  function readWeeksOut() {
    var c = client();
    if (!c) { EGE.publishedWeeks = {}; return Promise.resolve({}); }

    /* Then the weeks the NFL sim has stored, which nobody but an admin can
       read until a week is out: read after the list, so a week that has
       just gone out is never on it without its games.

       Neither is read again when its fingerprint (pulse, asked now) is
       the one it had when this page last read it: a page load asks twice
       (the first draw, and signing in), and the minute's check asks when
       anything at all has moved. */
    return pulse(true).then(function (now) {
      var same = now && publishedSeen !== null && now.published === publishedSeen;
      return (same ? Promise.resolve(EGE.publishedWeeks) : readPublished(c, now)).then(function (weeks) {
        return loadStoredWeeks(now).then(function () { return weeks; });
      });
    });
  }

  /* The fingerprint the published list had when it was last read here. */
  var publishedSeen = null;

  function readPublished(c, now) {
    return c.from(PUBLISHED).select('season, week')
      .then(function (res) {
        /* Same rule as the boosts: a failed request keeps what was already
           out, rather than taking every score off the page. */
        if (res.error) { return EGE.publishedWeeks || {}; }
        publishedSeen = now ? now.published : null;
        var bySeason = {};

        (res.data || []).forEach(function (row) {
          var weeks = bySeason[row.season] || (bySeason[row.season] = []);
          weeks.push(row.week);
        });
        Object.keys(bySeason).forEach(function (season) {
          bySeason[season].sort(function (a, b) { return a - b; });
        });

        EGE.publishedWeeks = bySeason;
        return bySeason;
      })
      .catch(function () { return EGE.publishedWeeks || {}; });
  }

  /* The weeks the NFL Sim tab played and stored (sim_weeks), laid over the
     season files (js/stored-weeks.js): every row this visitor may read,
     which is the published weeks' for everybody and all of them for an
     admin. Under them, the six's trades (sim_trades), which everybody
     reads. Whether anything changed. A failed read, or a database without
     the table yet, keeps what was laid over already. */
  var STORED = 'sim_weeks';
  var SIM_TRADES = 'sim_trades';

  /* One at a time: a page load asks twice at once (the first draw, and
     signing in), and the second should find the first's rows, not read
     them all again beside it. */
  var storing = Promise.resolve();

  /* `now`: a pulse asked just before, or one is asked here. */
  function loadStoredWeeks(now) {
    var ask = now !== undefined ? Promise.resolve(now) : pulse(true);
    var next = storing.then(function () { return ask; }).then(readStoredWeeks, function () { return readStoredWeeks(null); });
    storing = next.then(function () {}, function () {});
    return next;
  }

  /* The fingerprints the stored weeks and trades had when what is laid
     over was last checked against Supabase. */
  var storedSeen = null;

  var WEEK_COLUMNS = 'season, week, part, games, scores, saved_at';
  var TRADE_COLUMNS = 'season, slug, week, from_team, to_team, games, saved_at';

  function readStoredWeeks(now) {
    var c = client();
    if (!c || !EGE.storedWeeks) { return Promise.resolve(false); }
    if (now && storedSeen && now.weeks === storedSeen.weeks && now.trades === storedSeen.trades) {
      return Promise.resolve(false);
    }
    var mark = function () { storedSeen = now ? { weeks: now.weeks, trades: now.trades } : null; };
    /* First which rows there are and when each was saved, a few bytes a
       row: every page asks again every minute, and whole rows (games and
       scores) come down only for what has been stored, undone or
       published since -- since this browser last read them, too
       (keptWeeks), not just since this page did. */
    return Promise.all([
      c.from(STORED).select('season, week, part, saved_at'),
      c.from(SIM_TRADES).select('season, slug, week, saved_at')
    ]).then(function (res) {
      if (res[0].error || res[1].error) {
        return Promise.all([c.from(STORED).select(WEEK_COLUMNS), c.from(SIM_TRADES).select(TRADE_COLUMNS)])
          .then(function (whole) {
            return whole[0].error ? null : { weeks: whole[0].data || [], trades: whole[1].error ? undefined : whole[1].data || [] };
          });
      }
      if (EGE.storedWeeks.unchanged(res[0].data || [], res[1].data || [])) { mark(); return null; }
      return storedRows(c, res[0].data || [], res[1].data || []).then(function (got) {
        if (got && got.trades !== undefined) { mark(); }
        return got;
      });
    }).then(function (got) {
      if (!got) { return false; }
      return EGE.storedWeeks.apply(got.weeks, got.trades);
    }).catch(function () { return false; });
  }

  /* --- what has moved ----------------------------------------------------

     site_pulse() (supabase/schema.sql): a fingerprint of every list the
     page checks in on -- the weeks out, the stored weeks and trades, what
     has been bought, the trades on the Cards pages, the events and Game
     Packs -- and this account's credits and diamonds, in one small answer,
     so the minute's check reads a list again only when its fingerprint has
     moved. Null when there is none to be had (the schema not run again
     yet, or no connection), and the page reads every list as before. The
     checks made in the same few seconds share one answer. */
  var pulseAsk = null;
  var pulseAt = 0;
  var pulseWho = null;
  var noPulse = false;

  /* `fresh`: asked now, never an answer from before -- for what has to see
     a change this page has only just made. */
  function pulse(fresh) {
    var c = client();
    if (!c || noPulse) { return Promise.resolve(null); }
    /* What a visitor may see depends on who they are signed in as. */
    var player = EGE.auth.currentPlayer ? EGE.auth.currentPlayer() : null;
    var who = player && player.email ? player.email.toLowerCase() : '';
    if (!fresh && pulseAsk && pulseWho === who && Date.now() - pulseAt < 5000) { return pulseAsk; }
    pulseAt = Date.now();
    pulseWho = who;
    pulseAsk = c.rpc('site_pulse').then(function (res) {
      if (res.error) {
        /* No such function yet: not asked again until the next load. */
        if (res.error.code === 'PGRST202' || res.status === 404) { noPulse = true; }
        return null;
      }
      return res.data && typeof res.data === 'object' ? res.data : null;
    }, function () { return null; });
    return pulseAsk;
  }

  /* --- the stored weeks this browser has read ---------------------------- */

  var KEPT_WEEKS = 'sim-weeks';
  var keptWeeks = null;

  function weekKey(row) { return row.season + '|' + row.week + '|' + row.part; }
  function tradeKey(row) { return row.season + '|' + row.slug + '|' + row.week; }

  function keptRows() {
    if (keptWeeks) { return Promise.resolve(keptWeeks); }
    var store = EGE.localCache;
    return (store ? store.get(KEPT_WEEKS) : Promise.resolve(undefined)).then(function (got) {
      if (!keptWeeks) {
        keptWeeks = got && got.weeks && got.trades ? got : { weeks: {}, trades: {} };
      }
      return keptWeeks;
    });
  }

  /* Every row in the lists, each from what this browser has under the same
     saved_at or read now: the weeks by season, only the ones missing, and
     the trades (a handful of rows) all again if any one is. Null when a
     read failed, so what is laid over already stays. */
  function storedRows(c, weekList, tradeList) {
    return keptRows().then(function (kept) {
      var gone = {};
      var missing = weekList.filter(function (row) {
        var had = kept.weeks[weekKey(row)];
        if (had && had.saved_at === row.saved_at) { return false; }
        gone[weekKey(row)] = true;
        return true;
      });
      var tradesMissing = tradeList.some(function (row) {
        var had = kept.trades[tradeKey(row)];
        return !had || had.saved_at !== row.saved_at;
      });

      var bySeason = {};
      missing.forEach(function (row) {
        var weeks = bySeason[row.season] || (bySeason[row.season] = []);
        if (weeks.indexOf(row.week) === -1) { weeks.push(row.week); }
      });
      var seasons = Object.keys(bySeason);
      /* Most of them missing (a first visit): one read of the lot. */
      var reads = missing.length > weekList.length / 2
        ? [c.from(STORED).select(WEEK_COLUMNS)]
        : seasons.map(function (season) {
          return c.from(STORED).select(WEEK_COLUMNS).eq('season', Number(season)).in('week', bySeason[season]);
        });

      return Promise.all([
        Promise.all(reads),
        tradesMissing ? c.from(SIM_TRADES).select(TRADE_COLUMNS) : null
      ]).then(function (got) {
        var fresh = {};
        for (var i = 0; i < got[0].length; i += 1) {
          if (got[0][i].error) { return null; }
          (got[0][i].data || []).forEach(function (row) { fresh[weekKey(row)] = row; });
        }
        var weeks = {};
        var rows = [];
        weekList.forEach(function (row) {
          var key = weekKey(row);
          var had = fresh[key] || (gone[key] ? null : kept.weeks[key]);
          if (!had) { return; }
          weeks[key] = had;
          rows.push(had);
        });

        var trades = {};
        var tradeRows;
        if (got[1] && got[1].error) {
          /* As before: the trades already laid stay. */
          tradeRows = undefined;
          trades = kept.trades;
        } else {
          var source = {};
          if (got[1]) {
            (got[1].data || []).forEach(function (row) { source[tradeKey(row)] = row; });
          } else {
            source = kept.trades;
          }
          tradeRows = [];
          tradeList.forEach(function (row) {
            var had = source[tradeKey(row)];
            if (!had) { return; }
            trades[tradeKey(row)] = had;
            tradeRows.push(had);
          });
        }

        keptWeeks = { weeks: weeks, trades: trades };
        if (EGE.localCache && (missing.length || tradesMissing ||
            Object.keys(kept.weeks).length !== rows.length || Object.keys(kept.trades).length !== Object.keys(trades).length)) {
          EGE.localCache.set(KEPT_WEEKS, keptWeeks);
        }
        return { weeks: rows, trades: tradeRows };
      });
    });
  }

  /* Every published week with when it went out and whether Discord has had
     it, newest first. The admin page's list. */
  function publishedRows(season) {
    var c = client();
    if (!c) { return Promise.resolve([]); }

    var query = c.from(PUBLISHED).select('*');
    if (season) { query = query.eq('season', season); }

    return query.order('week', { ascending: false })
      .then(function (res) { return res.error ? [] : (res.data || []); })
      .catch(function () { return []; });
  }

  /* Puts a week out. Everything else follows from the row landing: the
     schedule shows the score, the game log fills in, the record moves, and
     the touchdown credits become owed. */
  function publishWeek(season, week) {
    var c = client();
    if (!c) { return fail(offline()); }

    return c.from(PUBLISHED)
      .upsert({ season: season, week: week, published_at: new Date().toISOString() },
              { onConflict: 'season,week' })
      .then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message }; }
        return loadPublishedWeeks().then(function () {
          return { ok: true, message: 'Week ' + week + ' is out.' };
        });
      });
  }

  /* Takes it back. Testing this means publishing and unpublishing the same
     week over and over, so it is one call and no confirmation.

     Credits already paid for it stay paid — an award is a ledger entry, not
     a view of the schedule. Publishing it again pays nothing twice. */
  function unpublishWeek(season, week) {
    var c = client();
    if (!c) { return fail(offline()); }

    return c.from(PUBLISHED).delete().eq('season', season).eq('week', week)
      .then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message }; }
        return loadPublishedWeeks().then(function () {
          return { ok: true, message: 'Week ' + week + ' pulled back.' };
        });
      });
  }

  /* Which leagues' posts have gone out for a week, and, once every one of
     them has, when. A week with the NFL and college both in it is two
     messages to two channels, and one can land while the other does not:
     `posted_leagues` is what lets Post again, and the bot, send only the one
     that is missing rather than the whole week twice.

     A database that has not had the column added yet (schema.sql not re-run)
     still gets `posted_at`, so a week is never posted over and over. */
  function markPosted(season, week, leagues, done) {
    var c = client();
    if (!c) { return Promise.resolve({ ok: false }); }

    var change = { posted_leagues: leagues || [] };
    if (done !== false) { change.posted_at = new Date().toISOString(); }
    function write(values) {
      return c.from(PUBLISHED).update(values).eq('season', season).eq('week', week);
    }
    return write(change)
      .then(function (res) {
        if (!res.error || !change.posted_at) { return { ok: !res.error }; }
        return write({ posted_at: change.posted_at }).then(function (again) { return { ok: !again.error }; });
      })
      .catch(function () { return { ok: false }; });
  }

  /* --- the Discord channels ------------------------------------------------

     One bot per league: the colleges' channel and the NFL's. And a third,
     the trades bot, in a channel of its own: every trade an admin puts
     through in the NFL sim (Sam, 2026-10-22). And a fourth for Live Mode
     (js/live.js), under 'live'. Their webhook URLs are pasted
     into the admin page once and kept in Supabase's discord_webhooks table
     (the trades bot's under 'trades'), which only an admin can read or
     write -- never in this repository, which is public, so anyone could
     read a URL in it and post to the channel as the bot. */
  var WEBHOOKS = 'discord_webhooks';
  var WEBHOOK_PATTERN = /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+$/;
  var TRADES = 'trades';
  var LIVE = 'live';

  /* { college: url, nfl: url, trades: url }, with whichever have been
     saved. An empty object for anybody who is not an admin, or before the
     table exists. */
  function loadWebhooks() {
    var c = client();
    if (!c) { return Promise.resolve({}); }
    return c.from(WEBHOOKS).select('league, url')
      .then(function (res) {
        var out = {};
        if (res.error) { return out; }
        (res.data || []).forEach(function (row) { out[row.league] = row.url; });
        return out;
      })
      .catch(function () { return {}; });
  }

  function saveWebhook(league, url) {
    var c = client();
    if (!c) { return fail(offline()); }
    if (EGE.LEAGUES.indexOf(league) === -1 && league !== TRADES && league !== LIVE) { return fail('No such league: ' + league + '.'); }
    var clean = String(url || '').trim();
    if (!WEBHOOK_PATTERN.test(clean)) {
      return fail('That is not a Discord webhook URL. Copy it from the channel\u2019s ' +
                  'Integrations \u2192 Webhooks \u2192 Copy Webhook URL.');
    }
    return c.from(WEBHOOKS)
      .upsert({ league: league, url: clean, updated_at: new Date().toISOString() },
              { onConflict: 'league' })
      .then(function (res) {
        if (res.error) {
          return { ok: false, message: res.error.message +
            (/discord_webhooks/.test(res.error.message) ? ' Run supabase/schema.sql again first.' : '') };
        }
        return { ok: true };
      });
  }

  /* --- the headshots in the Discord posts ----------------------------------

     Discord keeps its own copy of every picture for good and goes by its
     address, so a headshot replaced under the same name never reached a new
     post until EGE.headshotVersion (data/players.js), which is on the end
     of the address, was changed in the code. "Update headshots" on the
     admin page changes it now (Sam, 2026-12-25): the version is the moment
     it was pressed, kept in Supabase's site_settings for every browser and
     the scheduled bot (bot/post-week.js) to read before they build a post. */
  var SETTINGS = 'site_settings';

  /* The later of the saved version and the one in the code: both start with
     the day, so they compare as they are written. */
  function useHeadshots(version) {
    if (version && String(version) > String(EGE.headshotVersion || '')) { EGE.headshotVersion = String(version); }
  }

  /* Before building a post. Nothing saved, or nowhere to save it yet, and
     the code's version stands. */
  function loadHeadshotVersion() {
    var c = client();
    if (!c) { return Promise.resolve(); }
    return c.from(SETTINGS).select('value').eq('key', 'headshots').maybeSingle()
      .then(function (res) { if (!res.error && res.data) { useHeadshots(res.data.value); } })
      .catch(function () { return null; });
  }

  /* The live games' posts still waiting to go were built when the game was
     put on, so they are given the new addresses one by one. Resolves with
     how many. */
  function updateWaitingPosts() {
    var c = client();
    return c.from('live_posts').select('id, game_id, payload').is('sent_at', null).then(function (res) {
      if (res.error) { throw new Error(res.error.message); }
      var due = (res.data || []).map(function (row) {
        /* '2035-8-nyg-phi': the season and the week. */
        var at = String(row.game_id).split('-');
        return { id: row.id, payload: EGE.discordPost.withHeadshots(row.payload, Number(at[0]), Number(at[1])) };
      }).filter(function (row) { return row.payload; });
      return Promise.all(due.map(function (row) {
        return c.from('live_posts').update({ payload: row.payload }).eq('id', row.id).is('sent_at', null)
          .then(function (done) { if (done.error) { throw new Error(done.error.message); } });
      })).then(function () { return due.length; });
    });
  }

  /* Every headshot a new address, in every post from now on. The posts
     waiting on a live game get theirs even where the version has nowhere
     to be kept yet. */
  function updateHeadshots() {
    var c = client();
    if (!c) { return fail(offline()); }
    var version = new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-');
    return c.from(SETTINGS)
      .upsert({ key: 'headshots', value: version, updated_at: new Date().toISOString() }, { onConflict: 'key' })
      .then(function (res) {
        useHeadshots(version);
        return updateWaitingPosts().then(function (n) {
          var live = n ? ' ' + n + ' waiting live post' + (n === 1 ? '' : 's') + ' changed too.' : '';
          if (res.error) {
            return { ok: false, message: (/site_settings/.test(res.error.message)
              ? 'Discord uses the new headshots only until you reload this page. To keep them, run ' +
                'supabase/schema.sql again and press Update headshots once more.'
              : 'The new headshots could not be saved: ' + res.error.message) + live };
          }
          return { ok: true, message: 'Headshots updated. Discord uses them from the next post.' + live };
        });
      })
      .catch(function (error) { return { ok: false, message: error.message }; });
  }

  /* Sends a built week to one league's channel.

     Straight to that league's webhook when one has been saved on the admin
     page: nothing to deploy and the message lands on the click.

     Failing that, the edge function, which keeps the URLs as Supabase
     secrets (or reads the same table with the admin's own sign-in).

     Whichever it is, the week is already published by the time this runs — a
     post that does not land is a message missing from a channel, not a week
     missing from the site, and the scheduled bot picks it up if it is set up. */
  function postWeekToDiscord(payload, league) {
    var which = league || 'college';
    return loadWebhooks().then(function (hooks) {
      if (hooks[which]) { return postToWebhook(hooks[which], payload); }
      return postThroughFunction(payload, which);
    });
  }

  /* Sends one of a live game's posts (js/live.js) from the admin's browser,
     when Supabase has no clock to send them itself: to the live bot's
     channel, or the NFL's when there is no live bot. */
  function postLiveToDiscord(payload) {
    return loadWebhooks().then(function (hooks) {
      var url = hooks[LIVE] || hooks.nfl;
      if (!url) { return { ok: true, skipped: true }; }
      return postToWebhook(url, payload);
    });
  }

  /* A tweet from the Media page (js/media.js), from an admin's browser --
     the league's own accounts, or any tweet when the database has no
     pg_net to send it through post_tweet -- to the trades bot's channel,
     where tweets go (Sam, 2026-11-10). Its Reply button is a link button,
     which Discord takes from a webhook only with ?with_components=true. */
  function postMediaToDiscord(payload) {
    return loadWebhooks().then(function (hooks) {
      var url = hooks[TRADES];
      if (!url) { return { ok: true, skipped: true }; }
      if (payload && payload.components) { url += (url.indexOf('?') === -1 ? '?' : '&') + 'with_components=true'; }
      return postToWebhook(url, payload);
    });
  }

  function postThroughFunction(payload, league) {
    var c = client();
    if (!c) { return fail(offline()); }

    return c.functions.invoke('post-week', { body: Object.assign({ league: league }, payload) })
      .then(function (res) {
        if (res.error) {
          return {
            ok: false,
            message: 'the post-week function said no (' +
                     (res.error.message || 'no reason given') + ')'
          };
        }
        return { ok: true };
      })
      .catch(function (error) {
        return { ok: false, message: error.message };
      });
  }

  /* Discord's own endpoint, from the browser.

     There is deliberately no falling back to the edge function when this
     fails. A request that reached Discord but whose reply the browser could
     not read looks identical to one that never arrived, and trying the other
     route would post the week twice. Better to say so and let the admin look
     at the channel — Post again is one click. */
  function postToWebhook(url, payload) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (response.ok) { return { ok: true }; }
      return response.text().then(function (body) {
        return {
          ok: false,
          message: 'Discord replied ' + response.status +
                   (body ? ': ' + body.slice(0, 200) : '')
        };
      });
    }).catch(function (error) {
      return {
        ok: false,
        message: 'the webhook could not be reached (' + error.message + '). ' +
                 'Check the channel before posting again \u2014 it may have landed anyway.'
      };
    });
  }

  /* --- clearing out the boosters -------------------------------------------- */

  /* A sticker on a game that has been published is written into
     stats/{year}.js, and that is where it lives from then on. This drops the
     rows behind those weeks, so the table only ever carries the games still
     to come and a season's worth of stickers does not pile up.

     Only published weeks, so a sticker on a fixture nobody has played is
     never taken off a player. */
  function clearPublishedBoosters(season) {
    var c = client();
    if (!c) { return fail(offline()); }

    var weeks = (EGE.publishedWeeks[season] || []).slice();
    if (!weeks.length) {
      return Promise.resolve({ ok: false, message: 'No published weeks to clear.' });
    }

    return c.from(GAME_BOOSTERS).delete().eq('season', season).in('week', weeks)
      .then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message }; }
        return loadGameBoosters(season).then(function () {
          return {
            ok: true,
            message: 'Cleared the stickers on ' + weeks.length +
                     (weeks.length === 1 ? ' published week.' : ' published weeks.')
          };
        });
      });
  }

  /* --- the end of a season ----------------------------------------------- */

  /* Rating points and training are what the season lock folds into
     data/ratings.js, so once that file is in the repository these rows are
     saying it twice. Everything else stays: an unused performance booster is
     still unused next season, and Intel lapses on its own. A Hyperbaric
     Chamber stays too, since it prices the next one, but what it added is
     in the file now, so its effects go to zero.

     Admin only in practice \u2014 the delete policy allows a player their own
     rows, which is no more than the inventory already lets them do. */
  function clearLockedRows(email) {
    var c = client();
    if (!c) { return fail(offline()); }

    var query = c.from(INVENTORY).delete()
      .or('item_key.eq.upgrade,item_key.like.train-%');
    if (email) { query = query.eq('email', email); }

    return query.then(function (res) {
      if (res.error) { return { ok: false, message: res.error.message }; }
      var chamber = EGE.shopItem('hyperbaric');
      var zero = {};
      Object.keys((chamber && chamber.effects) || {}).forEach(function (key) { zero[key] = 0; });
      var folded = c.from(INVENTORY).update({ effects: zero }).eq('item_key', 'hyperbaric');
      if (email) { folded = folded.eq('email', email); }
      return folded;
    }).then(function (res) {
      if (res.ok === false) { return res; }
      if (res.error) { return { ok: false, message: res.error.message }; }
      return { ok: true, message: 'Rating points and training cleared.' };
    });
  }

  /* --- boosters stuck on games ------------------------------------------- */

  /* The games put on live that season (live_games), which lock the
     boosters of the six playing in them (Sam, 2026-11-09), and their
     wagers once they kick off (Sam, 2026-11-14). */
  var liveLocks = [];

  function loadLiveLocks(season) {
    var c = client();
    if (!c) { liveLocks = []; return Promise.resolve(liveLocks); }
    return c.from('live_games').select('season, week, home, away, six, starts_at').eq('season', season)
      .then(function (res) {
        if (!res.error) { liveLocks = res.data || []; }
        return liveLocks;
      }, function () { return liveLocks; });
  }

  /* His game that week on live, or that has been, and is not taken off
     yet -- cancelled, or the week played again or undone. A game put on
     before live_games kept the six is matched by his team. */
  function liveRow(player, game) {
    if (!player || !game || game.bye) { return null; }
    return liveLocks.filter(function (row) {
      if (row.season !== game.season || row.week !== game.week) { return false; }
      if (Array.isArray(row.six)) { return row.six.indexOf(player.slug) !== -1; }
      var site = EGE.teamKeyFor ? EGE.teamKeyFor(player, game.season, game.week) : null;
      var key = site && EGE.nfl && EGE.nfl.keyForSite ? EGE.nfl.keyForSite(site) : null;
      return Boolean(key) && (key === row.home || key === row.away);
    })[0] || null;
  }

  /* No booster goes on such a game or comes off it: it was played with
     them as they were. */
  function liveLocked(player, game) { return Boolean(liveRow(player, game)); }

  /* A wager changes nothing in the game, so it goes on and comes off until
     an admin kicks the game off, or the time one set for it comes (Sam,
     2026-11-14). */
  function liveKickedOff(player, game) {
    var row = liveRow(player, game);
    return Boolean(row && row.starts_at && Date.parse(row.starts_at) <= Date.now());
  }

  /* Every sticker on every game, keyed by player slug and then by week, so a
     schedule can draw them without asking per row. The live games come
     with them. */
  function loadGameBoosters(season) {
    var c = client();
    if (!c) { EGE.gameBoosters = {}; return Promise.resolve({}); }

    var year = season || EGE.currentSeason;
    return Promise.all([c.from(GAME_BOOSTERS).select('*').eq('season', year), loadLiveLocks(year)])
      .then(function (both) {
        var res = both[0];
        var byPlayer = {};
        if (res.error) { EGE.gameBoosters = byPlayer; return byPlayer; }

        (res.data || []).forEach(function (row) {
          var player = EGE.players.filter(function (p) {
            return p.email && row.email && p.email.toLowerCase() === row.email.toLowerCase();
          })[0];
          if (!player) { return; }
          var weeks = byPlayer[player.slug] || (byPlayer[player.slug] = {});
          weeks[row.week] = row;
        });

        EGE.gameBoosters = byPlayer;
        return byPlayer;
      })
      .catch(function () { EGE.gameBoosters = {}; return {}; });
  }

  /* Sticks one on a game: the sticker leaves the inventory, because it is on
     the schedule now rather than in a drawer. */
  function applyBooster(email, item, season, week) {
    var c = client();
    if (!c) { return fail(offline()); }

    /* The page offers no booster on a playoff game (a wager, yes), but the
       page is not what decides. A booster is spent on planning a regular
       season, and the postseason is not planned -- so the week is checked
       here as well, where the sticker actually leaves the drawer. */
    var owner = EGE.players.filter(function (p) {
      return p.email && email && p.email.toLowerCase() === String(email).toLowerCase();
    })[0];
    var target = owner ? EGE.gameInWeek(owner, week, season) : null;
    if (target && target.playoff) {
      return fail('No boosters in the playoffs \u2014 that one is a postseason game.');
    }
    if (target && target.bye) { return fail('That is a bye week \u2014 there is no game to boost.'); }
    if (target && EGE.outInjured(owner, target)) {
      return fail('He is out injured that week, so no booster \u2014 a wager can still go on it.');
    }

    /* Five a season, and only so many of each kind. Counted from what the
       server holds right now -- the stickers reloaded first -- plus what the
       season file already has written in, not from whatever this page last
       drew. supabase/schema.sql refuses the row as well. */
    return loadGameBoosters(season).then(function () {
      return owner ? EGE.boosterRoom(owner, item.key, season) : { ok: true };
    }).then(function (room) {
      if (!room.ok) { return { ok: false, message: room.reason }; }
      if (liveLocked(owner, target)) { return { ok: false, message: 'That game is live.' }; }
      return inventoryFor(email);
    }).then(function (rows) {
      if (rows && rows.ok === false) { return rows; }
      var owned = stackedRow(rows, item.key, null);
      if (!owned || quantityOf(owned) < 1) { return { ok: false, message: 'You do not own one of those.' }; }

      return c.from(GAME_BOOSTERS).insert({
        email: email,
        season: season,
        week: week,
        item_key: item.key,
        item_name: item.name
      }).then(function (res) {
        if (res.error) {
          return {
            ok: false,
            message: /duplicate|unique/i.test(res.error.message || '')
              ? 'That game already has a sticker on it.'
              : res.error.message.replace(/^.*?(Season limit|That game is live)/, '$1')
          };
        }

        var left = quantityOf(owned) - 1;
        var write = left > 0
          ? c.from(INVENTORY).update({ quantity: left }).eq('id', owned.id)
          : c.from(INVENTORY).delete().eq('id', owned.id);

        return write.then(function () {
          return { ok: true, message: item.name + ' stuck on week ' + week + '.' };
        });
      });
    });
  }

  /* Puts a wager on a game: `side` is 'for' (his own team) or 'against'
     (the other one), at the line on it right now (EGE.gameLine), which the
     wager keeps whatever the line does after. `shown` is the line the page
     offered: if the line has moved since, nothing goes on and the page is
     told, so nobody takes a number they were not shown. Nothing comes out
     of the inventory -- a wager is a pick, not a thing bought -- but it
     takes the game's sticker slot, so a game carries a booster or a wager
     and never both. Two a season, playoffs and all, and only on a game not
     yet out; the schema refuses the row past any of those as well. */
  function applyWager(email, season, week, side, shown) {
    var c = client();
    if (!c) { return fail(offline()); }

    var owner = EGE.players.filter(function (p) {
      return p.email && email && p.email.toLowerCase() === String(email).toLowerCase();
    })[0];
    var target = owner ? EGE.gameInWeek(owner, week, season) : null;
    if (!owner || !target || target.bye) { return fail('There is no game that week to wager on.'); }
    if (EGE.isPublished(season, week)) { return fail('That game is already out.'); }
    var key = side === 'against' ? 'wager-against' : 'wager-for';

    return Promise.all([loadGameBoosters(season), EGE.lineReady(owner, season)]).then(function () {
      var room = EGE.wagerRoom(owner, season);
      if (!room.ok) { return { ok: false, message: room.reason }; }
      if (liveKickedOff(owner, target)) { return { ok: false, message: 'That game has kicked off.' }; }
      var odds = EGE.gameLine(owner, target);
      if (!odds) { return { ok: false, message: 'There is no line on that game.' }; }
      var line = odds[EGE.WAGER_SIDES[key]];
      if (typeof shown === 'number' && shown !== line) {
        return { ok: false, moved: true,
                 message: 'The line just moved to ' + EGE.lineText(line) + ' \u2014 have another look.' };
      }
      var name = EGE.wagerName(EGE.wagerSides(owner, target)[EGE.WAGER_SIDES[key]], line);

      return c.from(GAME_BOOSTERS).insert({
        email: email,
        season: season,
        week: week,
        item_key: key,
        item_name: name,
        line: line
      }).then(function (res) {
        if (res.error) {
          return {
            ok: false,
            message: /duplicate|unique/i.test(res.error.message || '')
              ? 'That game already has a sticker on it.'
              : res.error.message.replace(/^.*?(Season limit|That week|A wager|That game is live|That game has kicked off)/, '$1')
          };
        }
        return { ok: true, message: name + ' in week ' + week + '.' };
      });
    });
  }

  /* One of a booster back in the drawer it came out of. */
  function backInDrawer(email, item) {
    var c = client();
    return inventoryFor(email).then(function (rows) {
      var owned = stackedRow(rows, item.key, null);
      return owned
        ? c.from(INVENTORY).update({ quantity: quantityOf(owned) + 1 }).eq('id', owned.id)
        : c.from(INVENTORY).insert({
            email: email,
            item_key: item.key,
            item_name: item.name,
            target: null,
            quantity: 1,
            credits: 0,
            effects: {},
            consumable: true,
            season: null,
            active: false
          });
    });
  }

  /* Peels one off and puts it back in the drawer. A wager just comes off:
     it never came out of one. */
  function peelBooster(email, sticker) {
    var c = client();
    if (!c) { return fail(offline()); }

    if (EGE.isWagerKey(sticker.item_key)) {
      return c.from(GAME_BOOSTERS).delete().eq('id', sticker.id).then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message.replace(/^.*?(That game has kicked off)/, '$1') }; }
        return { ok: true, message: (sticker.item_name || 'The wager') + ' is off.' };
      });
    }

    var item = EGE.shopItem(sticker.item_key);
    if (!item) { return fail('That sticker is not in the shop any more.'); }

    return c.from(GAME_BOOSTERS).delete().eq('id', sticker.id).then(function (res) {
      if (res.error) { return { ok: false, message: res.error.message }; }

      return backInDrawer(email, item).then(function () {
        return { ok: true, message: item.name + ' back in your inventory.' };
      });
    });
  }

  /* Once a player is known to be hurt -- the week he went down is out --
     every booster on a game he will miss comes off it and goes back in his
     drawer (Sam, 2026-10-20). Wagers stay where they are. Run by the
     player's own page and by the admin's publishing a week; the row is
     only handed back by whoever actually deleted it, so the two can never
     both put the same booster back. Pass `boostersLoaded` when they are. */
  function returnInjuredBoosters(player, season, boostersLoaded) {
    var c = client();
    var year = season || EGE.currentSeason;
    if (!c || !player || !player.email || year !== EGE.currentSeason) {
      return Promise.resolve({ returned: 0 });
    }
    var ready = boostersLoaded ? Promise.resolve() : loadGameBoosters(year);

    return ready.then(function () {
      var due = EGE.gamesFor(player, year).map(function (game) {
        var booster = EGE.boosterOn(player, game);
        return booster && !booster.hardcoded && EGE.outInjured(player, game) ? booster : null;
      }).filter(Boolean);

      return due.reduce(function (chain, booster) {
        return chain.then(function (returned) {
          var item = EGE.shopItem(booster.key);
          if (!item) { return returned; }
          return c.from(GAME_BOOSTERS).delete().eq('id', booster.id).select('id').then(function (res) {
            if (res.error || !res.data || !res.data.length) { return returned; }
            return backInDrawer(player.email, item).then(function () { return returned + 1; });
          });
        });
      }, Promise.resolve(0)).then(function (returned) {
        return (returned ? loadGameBoosters(year) : Promise.resolve()).then(function () {
          return { returned: returned };
        });
      });
    }).catch(function () { return { returned: 0 }; });
  }

  /* One of the six traded on the NFL Sim tab: his games from `week` of
     `season` on are his new team's, `games`. A wager on one of those weeks
     was taken at the old game's line, so it comes off; a booster stays on
     its week unless he has no game that week now -- his bye, or every week
     once he is waived (no games at all) -- and then goes back in his
     drawer. A week already out is left alone. Run by the admin. */
  function clearTradedStickers(player, season, week, games) {
    var c = client();
    if (!c || !player || !player.email) { return Promise.resolve({ cleared: 0 }); }
    var plays = {};
    (games || []).forEach(function (game) { if (!game.bye) { plays[game.week] = true; } });

    return c.from(GAME_BOOSTERS).select('*').eq('email', player.email).eq('season', season).then(function (res) {
      var due = (res.error ? [] : res.data || []).filter(function (row) {
        return row.week >= week && !EGE.isPublished(season, row.week) && (EGE.isWagerKey(row.item_key) || !plays[row.week]);
      });
      return due.reduce(function (chain, row) {
        return chain.then(function (cleared) {
          var item = EGE.isWagerKey(row.item_key) ? null : EGE.shopItem(row.item_key);
          return c.from(GAME_BOOSTERS).delete().eq('id', row.id).select('id').then(function (gone) {
            if (gone.error || !gone.data || !gone.data.length) { return cleared; }
            return (item ? backInDrawer(player.email, item) : Promise.resolve()).then(function () { return cleared + 1; });
          });
        });
      }, Promise.resolve(0));
    }).then(function (cleared) {
      return (cleared && season === EGE.currentSeason ? loadGameBoosters(season) : Promise.resolve()).then(function () {
        return { cleared: cleared };
      });
    }).catch(function () { return { cleared: 0 }; });
  }

  /* --- using and toggling ------------------------------------------------ */

  /* A performance booster is spent the moment it is used: one comes off the
     pile, and the row goes when the last one does. The inventory is what a
     player still has, not a receipt book. */
  function useItem(row) {
    var c = client();
    if (!c) { return fail(offline()); }
    if (!row.consumable) { return fail('That one is not used up.'); }

    var left = quantityOf(row) - 1;
    var write = left > 0
      ? c.from(INVENTORY).update({ quantity: left }).eq('id', row.id)
      : c.from(INVENTORY).delete().eq('id', row.id);

    return write.then(function (res) {
      if (res.error) { return { ok: false, message: res.error.message }; }
      return {
        ok: true,
        message: row.item_name + ' used' + (left > 0 ? ' \u2014 ' + left + ' left.' : '.')
      };
    });
  }

  function setActive(row, active) {
    var c = client();
    if (!c) { return fail(offline()); }

    /* A QB Connection ends when the quarterback is traded or retires, which
       only an admin decides. The database refuses a player's change too (see
       supabase/schema.sql); this just says so before asking. */
    if (row.item_key === 'qb-connection' && !isAdmin) {
      return fail('Only an admin can turn a QB Connection on or off.');
    }

    return c.from(INVENTORY).update({ active: Boolean(active) }).eq('id', row.id)
      .then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message }; }
        return { ok: true, message: row.item_name + (active ? ' is in effect.' : ' is off.') };
      });
  }

  /* Admin only in practice: the delete policy allows a player their own rows
     too, which is the same thing as using one up. */
  function removeItem(row) {
    var c = client();
    if (!c) { return fail(offline()); }

    return c.from(INVENTORY).delete().eq('id', row.id).then(function (res) {
      if (res.error) { return { ok: false, message: res.error.message }; }
      return { ok: true, message: row.item_name + ' removed.' };
    });
  }

  /* Takes one off a stack, keeping the row until it empties. */
  function decrement(row) {
    var c = client();
    if (!c) { return fail(offline()); }

    var left = quantityOf(row) - 1;
    if (left <= 0) { return removeItem(row); }

    var patch = { quantity: left };
    if (row.item_key === 'upgrade' && row.target) {
      patch.effects = {};
      patch.effects[row.target] = left;
    }
    var leveled = EGE.shopItem(row.item_key);
    if (leveled && leveled.levels) {
      patch.item_name = EGE.connectionName(leveled, playerByEmail(row.email), row.target, left);
    }

    return c.from(INVENTORY).update(patch).eq('id', row.id).then(function (res) {
      if (res.error) { return { ok: false, message: res.error.message }; }
      return { ok: true, message: row.item_name + ' down to ' + left + '.' };
    });
  }

  function playerByEmail(email) {
    return EGE.players.filter(function (p) {
      return p.email && email && p.email.toLowerCase() === String(email).toLowerCase();
    })[0];
  }

  /* Hands an item over without charging for it. A level-based connection
     that is already there goes up `levels` levels (one unless asked)
     instead of doubling; a new one starts at that many. */
  function grant(email, item, target, levels) {
    var c = client();
    if (!c) { return fail(offline()); }
    var add = item && item.levels ? Math.max(1, Math.floor(Number(levels) || 1)) : 1;

    var player = playerByEmail(email);
    var quarterback = EGE.needsQuarterback(item, player) ? (target || null) : null;
    if (EGE.needsQuarterback(item, player) && !quarterback) {
      return fail('Choose which quarterback the connection is with.');
    }

    function insert(rows) {
      var held = item.levels ? stackedRow(rows, item.key, quarterback) : null;
      if (held) {
        var next = quantityOf(held) + add;
        return c.from(INVENTORY).update({
          quantity: next,
          item_name: EGE.connectionName(item, player, quarterback, next)
        }).eq('id', held.id);
      }
      return c.from(INVENTORY).insert({
        email: email,
        item_key: item.key,
        quantity: add,
        item_name: item.levels ? EGE.connectionName(item, player, quarterback, add) : item.name,
        target: target || null,
        effects: item.needsTarget ? effectsForTarget(item, target) : rollEffects(item),
        credits: 0,
        consumable: Boolean(item.consumable),
        season: item.seasonBound ? EGE.currentSeason : null,
        active: !item.consumable
      });
    }

    return (item.levels ? inventoryFor(email) : Promise.resolve([])).then(insert)
      .then(function (res) {
        if (res.error) { return { ok: false, message: res.error.message }; }
        return { ok: true, message: item.name + (add > 1 ? ' +' + add + ' levels' : '') + ' granted.' };
      });
  }

  /* An admin sets a level-based connection to any level at all. */
  function setLevel(row, level) {
    var c = client();
    if (!c) { return fail(offline()); }
    var item = EGE.shopItem(row.item_key);
    var n = Math.floor(Number(level));
    if (!item || !item.levels) { return fail('Only a connection has levels.'); }
    if (!(n >= 1)) { return fail('A level is 1 or more.'); }
    var name = EGE.connectionName(item, playerByEmail(row.email), row.target, n);
    return c.from(INVENTORY).update({ quantity: n, item_name: name }).eq('id', row.id).then(function (res) {
      if (res.error) { return { ok: false, message: res.error.message }; }
      return { ok: true, message: name + '.' };
    });
  }

  /* A season-bound row is spent the moment the season turns over. */
  function lapsed(row) {
    return typeof row.season === 'number' && row.season !== EGE.currentSeason;
  }

  /* Does this inventory hold live Intel for the season on show? */
  function hasIntel(rows) {
    return (rows || []).some(function (row) {
      return row.item_key === 'intel' && row.active && !lapsed(row);
    });
  }

  return {
    pulse: pulse,
    loadBoosts: loadBoosts,
    ownedCount: ownedCount,
    lapsed: lapsed,
    hasIntel: hasIntel,
    refreshAdmin: refreshAdmin,
    admin: admin,
    realAdmin: realAdmin,
    viewerMode: viewerMode,
    setViewerMode: setViewerMode,
    creditsFor: creditsFor,
    setCredits: setCredits,
    diamondsFor: diamondsFor,
    allDiamonds: allDiamonds,
    setDiamonds: setDiamonds,
    buyDiamonds: buyDiamonds,
    syncDiamonds: syncDiamonds,
    allDiamondAwards: allDiamondAwards,
    diamondHistory: diamondHistory,
    adjustEveryone: adjustEveryone,
    inventoryFor: inventoryFor,
    allInventory: allInventory,
    allCredits: allCredits,
    buy: buy,
    buyUpgrade: buyUpgrade,
    loadGameBoosters: loadGameBoosters,
    liveLocked: liveLocked,
    liveKickedOff: liveKickedOff,
    applyBooster: applyBooster,
    applyWager: applyWager,
    peelBooster: peelBooster,
    returnInjuredBoosters: returnInjuredBoosters,
    useItem: useItem,
    setActive: setActive,
    removeItem: removeItem,
    decrement: decrement,
    quantityOf: quantityOf,
    grant: grant,
    setLevel: setLevel,
    awardsFor: awardsFor,
    allAwards: allAwards,
    syncAwards: syncAwards,
    awardCredits: awardCredits,
    clearLockedRows: clearLockedRows,
    loadPublishedWeeks: loadPublishedWeeks,
    loadStoredWeeks: loadStoredWeeks,
    clearTradedStickers: clearTradedStickers,
    publishedRows: publishedRows,
    publishWeek: publishWeek,
    unpublishWeek: unpublishWeek,
    markPosted: markPosted,
    loadWebhooks: loadWebhooks,
    saveWebhook: saveWebhook,
    loadHeadshotVersion: loadHeadshotVersion,
    updateHeadshots: updateHeadshots,
    postWeekToDiscord: postWeekToDiscord,
    postMediaToDiscord: postMediaToDiscord,
    postLiveToDiscord: postLiveToDiscord,
    clearPublishedBoosters: clearPublishedBoosters
  };
})();
