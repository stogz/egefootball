/* ==========================================================================
   EGE Football — season exports
   Turns what is in Supabase into files for the repository, which is where
   anything permanent has to end up: Supabase holds a season in progress, and
   git holds what a season came to.

   Three of them, all built here and downloaded from the admin portal:

     data/ratings.js        every player's ratings with the season's
                            purchases folded into the base numbers, so the
                            improvements are hardcoded and the shop rows
                            behind them can go
     data/logs/season-N.js  what happened: the stats posted in each game,
                            which booster was riding on it, and every credit
                            earned or spent
     data/season.js         the season pointer, moved on a year

   Nothing here writes to Supabase. Building a file and clearing the rows it
   replaces are deliberately two separate actions, in that order, with the
   commit in between — see the portal.
   ========================================================================== */

window.EGE = window.EGE || {};

EGE.exports = (function () {
  'use strict';

  var RATINGS_FILE = 'data/ratings.js';
  var START = '/* ege:ratings:start */';
  var END = '/* ege:ratings:end */';

  /* --- writing javascript ------------------------------------------------- */

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  /* Runs of `key: value,` wrapped the same width the file already wraps them
     at, so a player nobody spent anything on comes out byte for byte as they
     went in and the diff is only the players who changed. */
  var WRAP = 74;

  function wrapPairs(pairs, indent) {
    var lines = [];
    var line = '';

    pairs.forEach(function (pair) {
      var next = line ? line + ' ' + pair : pair;
      if (line && (indent + next).length > WRAP) {
        lines.push(indent + line);
        line = pair;
      } else {
        line = next;
      }
    });
    if (line) { lines.push(indent + line); }
    return lines;
  }

  /* One player's attributes, grouped and commented the way the file already
     does it, so a season lock reads as a diff of numbers rather than a
     rewrite of everything. */
  function ratingsBlock(player, values) {
    var lines = ["  '" + player.slug + "': {"];

    EGE.ratingGroups.forEach(function (group) {
      var pairs = group.attributes.filter(function (attr) {
        return typeof values[attr.key] === 'number';
      }).map(function (attr) {
        return attr.key + ': ' + values[attr.key] + ',';
      });
      if (!pairs.length) { return; }

      lines.push('    /* ' + group.label + ' */');
      wrapPairs(pairs, '    ').forEach(function (line) { lines.push(line); });
    });

    lines.push('  },');
    return lines.join('\n');
  }

  /* The replacement for everything between the markers: the same object, with
     every base number moved up to what the player actually has now. */
  function ratingsSource(season) {
    var lines = [
      START,
      '/* Locked on ' + today() + ', at the end of the ' + season + ' season. Every rating',
      '   point and every offseason workout bought during that season is part of',
      '   these numbers now, and the shop rows behind them have been cleared. */',
      'EGE.ratings = {'
    ];

    Object.keys(EGE.ratings).forEach(function (slug) {
      var player = EGE.playerBySlug(slug);
      if (!player) { return; }
      lines.push(ratingsBlock(player, EGE.valuesFor(player)));
    });

    lines.push('};');
    /* What tells the portal this season is already in the numbers above, so
       the shop rows can be cleared on a later visit and the season can never
       be folded in twice. */
    lines.push('EGE.ratingsLockedSeason = ' + season + ';');
    seasonStartLines(season).forEach(function (line) { lines.push(line); });
    lines.push(END);
    return lines.join('\n');
  }

  /* The numbers the base is about to overwrite, kept so the player page can
     still show how far the season moved everybody once the purchases are
     folded in. Only what moved; everything else started where it ends. */
  function seasonStartLines(season) {
    var lines = [
      '/* Where the numbers above stood when that season kicked off: only the',
      '   attributes that moved, at their old values. It is what the ticker on a',
      '   player\'s ratings measures the season\'s climb from. */',
      'EGE.ratingsSeasonStart = {',
      '  season: ' + season + ',',
      '  changes: {'
    ];

    Object.keys(EGE.ratings).forEach(function (slug) {
      var player = EGE.playerBySlug(slug);
      if (!player) { return; }
      var start = EGE.seasonStartValuesFor(player);
      var values = EGE.valuesFor(player);
      var pairs = Object.keys(start).filter(function (key) {
        return values[key] !== start[key];
      }).map(function (key) {
        return key + ': ' + start[key] + ',';
      });
      if (!pairs.length) { return; }

      lines.push("    '" + slug + "': {");
      wrapPairs(pairs, '      ').forEach(function (line) { lines.push(line); });
      lines.push('    },');
    });

    lines.push('  }');
    lines.push('};');
    return lines;
  }

  /* What the lock will change, so the portal can say so before it is done. */
  function ratingsDiff(season) {
    return EGE.players.filter(function (player) {
      return EGE.ratings[player.slug];
    }).map(function (player) {
      var base = EGE.ratings[player.slug];
      var values = EGE.valuesFor(player);
      var moved = Object.keys(base).filter(function (key) {
        return values[key] !== base[key];
      });

      /* The overall the file would carry afterwards is the one showing now:
         locking changes where the numbers live, never what they are. */
      return {
        player: player,
        attributes: moved.length,
        points: moved.reduce(function (sum, key) {
          return sum + (values[key] - base[key]);
        }, 0),
        overall: EGE.overallFor(player)
      };
    });
  }

  /* The current file with a new ratings block spliced into it. Read rather
     than rebuilt, so every comment, weight and helper in it survives
     untouched — this replaces the numbers and nothing else.

     It needs the file over http, which the deployed site is. Opened straight
     off a disk it cannot read its own source, and says so rather than
     handing over half a file. */
  function ratingsFile(season) {
    return fetch(RATINGS_FILE, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      return res.text();
    }).then(function (source) {
      var from = source.indexOf(START);
      var to = source.indexOf(END);
      if (from === -1 || to === -1 || to < from) {
        throw new Error('The markers in ' + RATINGS_FILE + ' are missing.');
      }

      var out = source.slice(0, from) + ratingsSource(season) +
                source.slice(to + END.length);

      /* Never hand over a file that would not load. */
      /* eslint-disable no-new-func */
      new Function('window', out);
      /* eslint-enable no-new-func */

      Object.keys(EGE.ratings).forEach(function (slug) {
        if (out.indexOf("'" + slug + "'") === -1) {
          throw new Error(slug + ' went missing from the export.');
        }
      });

      return out;
    }).catch(function (error) {
      throw new Error('Could not rebuild ' + RATINGS_FILE + ': ' + error.message +
                      '. This needs the site open over http, not from a file.');
    });
  }

  /* --- the season log ---------------------------------------------------- */

  function jsonBlock(value, indent) {
    return JSON.stringify(value, null, 2).split('\n').map(function (line, at) {
      return at === 0 ? line : indent + line;
    }).join('\n');
  }

  /* One player's season: every game with what was posted in it and what was
     riding on it, every credit in, and everything bought. */
  function playerLog(player, season, inventory, awards) {
    var mine = inventory.filter(function (row) {
      return player.email && row.email &&
             row.email.toLowerCase() === player.email.toLowerCase();
    });
    var paid = awards.filter(function (row) {
      return player.email && row.email &&
             row.email.toLowerCase() === player.email.toLowerCase();
    });
    return {
      name: player.name,
      position: player.position,
      team: EGE.teamKeyFor(player, season),
      record: EGE.recordFor(player, season).text,

      /* The overall as the file had it going in, and as it ended up. The
         difference is the season's shopping. */
      overall: {
        start: baseOverall(player),
        end: EGE.overallFor(player)
      },

      games: EGE.gamesFor(player, season).map(function (game) {
        var booster = EGE.boosterOn(player, game);
        var wager = EGE.wagerOn(player, game);
        return {
          week: game.week,
          date: game.date,
          opponent: game.opponent,
          home: game.home,
          neutral: Boolean(game.neutral),
          conference: Boolean(game.conference),
          division: Boolean(game.division),
          scouts: Boolean(game.scouts),
          injured: Boolean(game.injured),
          injury: game.injured ? (game.injury || null) : null,
          health: game.injured && typeof game.health === 'number' ? game.health : null,
          published: EGE.isPublished(season, game.week),
          result: game.result || null,
          stats: game.stats || null,
          booster: booster ? {
            key: booster.key,
            name: booster.name,
            multiplier: booster.multiplier
          } : null,
          wager: wager ? { side: wager.side, team: wager.team, line: wager.line, outcome: wager.outcome } : null,
          touchdowns: EGE.economy.touchdownsIn(game.stats),
          fantasyPoints: EGE.economy.fantasyPoints(game.stats),
          creditsEarned: EGE.wageredCredits(
            EGE.economy.gameCredits(player, game.stats, season, game.playoff, game.injured), wager),
          diamondsEarned: EGE.economy.gameDiamonds(player, game.stats, season,
                                                   booster && booster.multiplier, game.playoff,
                                                   game.injured)
        };
      }),

      credits: {
        earned: paid.reduce(function (sum, row) { return sum + row.credits; }, 0),
        spent: mine.reduce(function (sum, row) { return sum + (row.credits || 0); }, 0),
        awards: paid.map(function (row) {
          return { key: row.award_key, credits: row.credits, note: row.note };
        })
      },

      bought: mine.map(function (row) {
        return {
          key: row.item_key,
          name: row.item_name,
          target: row.target || null,
          quantity: EGE.wallet.quantityOf(row),
          credits: row.credits || 0,
          effects: row.effects || {}
        };
      })
    };
  }

  /* The overall the ratings file carries on its own, before anything bought
     this season is added to it. */
  function baseOverall(player) {
    var boosts = EGE.appliedBoosts;
    EGE.appliedBoosts = {};
    var overall = EGE.overallFor(player);
    EGE.appliedBoosts = boosts;
    return overall;
  }

  function seasonLogSource(season, inventory, awards) {
    var log = {
      season: season,
      level: (EGE.seasons.filter(function (s) { return s.year === season; })[0] || {}).level || null,
      loggedOn: today(),
      players: {}
    };

    /* All six, including anyone who had no schedule that season. An empty
       entry is part of the record too — it says they played nothing. */
    EGE.players.forEach(function (player) {
      log.players[player.slug] = playerLog(player, season, inventory, awards);
    });

    return [
      '/* ==========================================================================',
      '   EGE Football — the ' + season + ' season, as it happened',
      '   Written by the admin portal at the end of the season. Every game with the',
      '   stats posted in it and the booster that was riding on it, every credit',
      '   earned, and everything bought with them.',
      '',
      '   A record, not a source: nothing on the site reads this to work anything',
      '   out. It is here so a season that has been cleared out of Supabase is',
      '   still on the record afterwards.',
      '   ========================================================================== */',
      '',
      'window.EGE = window.EGE || {};',
      'EGE.seasonLogs = EGE.seasonLogs || {};',
      '',
      'EGE.seasonLogs[' + season + '] = ' + jsonBlock(log, '') + ';',
      ''
    ].join('\n');
  }

  /* Everything the log needs, read in one go. Only an admin's policies return
     more than one account's worth of any of it. */
  function seasonLogFile(season) {
    var year = season || EGE.currentSeason;

    return Promise.all([
      EGE.wallet.allInventory(),
      EGE.wallet.allAwards(year),
      EGE.wallet.loadGameBoosters(year)
    ]).then(function (all) {
      return seasonLogSource(year, all[0], all[1]);
    });
  }

  /* --- the season file ------------------------------------------------------ */

  /* Writes stats/{year}.js back out: the same fixtures it went in with, and
     whatever the editor has changed on top.

     The whole file is regenerated rather than spliced, because unlike
     data/ratings.js it is data all the way down — there is no hand-written
     helper in it to preserve. What it keeps is the shape: a comment per
     player, one line per game, and the numbers in the order a reader expects.

     The worked-out numbers — averages, totals, a passer rating — are filled
     in here from the ones that were typed, so a file written by the editor
     and a file typed by hand come out the same. */
  function seasonFile(season, edits) {
    var forSeason = EGE.stats[season];
    if (!forSeason) { throw new Error('There is no ' + season + ' season file.'); }

    /* Every week that was opened in the editor, not only the one on screen. */
    var changed = (edits && edits.season === season) ? (edits.weeks || {}) : {};

    var lines = seasonHeader(season);
    lines.push('window.EGE = window.EGE || {};');
    lines.push('EGE.stats = EGE.stats || {};');
    lines.push('');
    lines.push('EGE.stats[' + season + '] = {');
    lines.push('  season: ' + season + ',');
    lines.push('  level: ' + quote(forSeason.level || '') + ',');
    lines.push('');
    storedLines(forSeason.stored).forEach(function (line) { lines.push(line); });
    tradeLines(forSeason.trades).forEach(function (line) { lines.push(line); });
    playoffLines(forSeason).forEach(function (line) { lines.push(line); });
    lines.push('  games: {');

    /* Nobody who sat the season out in retirement: it is not one of his. */
    var inIt = EGE.players.filter(function (player) { return !EGE.retiredAllSeason(player, season); });
    inIt.forEach(function (player) {
      var games = forSeason.games[player.slug] || [];
      var team = EGE.teamFor(player, season);
      /* Every team his games were for, in order: more than one after a
         trade. */
      var teams = [];
      games.forEach(function (game) {
        var one = EGE.teamFor(player, season, game.week);
        if (one && teams[teams.length - 1] !== one.school) { teams.push(one.school); }
      });
      lines.push('');

      if (!games.length) {
        lines.push('    /* ' + player.name + (team && team.tier === 'nfl' ? ' — no fixtures yet. */' : ' — no school yet, so no fixtures. */'));
        lines.push('    ' + quote(player.slug) + ': [],');
        return;
      }

      lines.push('    /* ' + player.name + ' — ' + (teams.length > 1 ? teams.join(', then ') : team ? team.school : 'school TBD') + ' */');
      lines.push('    ' + quote(player.slug) + ': [');

      games.forEach(function (game) {
        /* A week the editor has open is taken from there; every other week is
           written back exactly as it was read. */
        var edited = (changed[game.week] || {})[player.slug] || null;
        gameLines(player, game, edited).forEach(function (line) { lines.push(line); });
      });

      lines.push('    ],');
    });

    lines.push('  }');
    lines.push('};');
    lines.push('');

    var out = lines.join('\n');

    /* Never hand over a file that would not load, or one that has lost a
       player on the way through. */
    /* eslint-disable no-new-func */
    new Function('window', out);
    /* eslint-enable no-new-func */
    inIt.forEach(function (player) {
      if (out.indexOf(quote(player.slug)) === -1) {
        throw new Error(player.name + ' went missing from the file.');
      }
    });

    return Promise.resolve(out);
  }

  /* Null writes as the literal, not as the four letters in quotes. A bye has
     no opponent and no kickoff, and 'null' in that slot would read back in as
     a team called null. */
  function quote(text) {
    if (text === null || text === undefined) { return 'null'; }
    return !/['\\]/.test(String(text))
      ? "'" + text + "'"
      : JSON.stringify(text);
  }

  function pad(number) {
    return String(number).length < 2 ? ' ' + number : String(number);
  }

  /* The draws, written back out as they were read.

     The editor never touches these -- there is nothing in it that edits a
     game somebody else played -- but the file is rewritten whole, so
     anything not written here is dropped. That is how the playoff flags were
     nearly lost, and thirty results a bracket is a worse thing to lose. */
  function playoffLines(forSeason) {
    var draws = forSeason.playoffs;
    if (!draws || !Object.keys(draws).length) { return []; }

    var out = ['  /* How the rest of each draw went. See data/brackets.js for the',
               '     order: the whole left half top to bottom, then the whole right.',
               '     [winner, winner\'s score, loser\'s score], or null for a bye and',
               '     for the one matchup his own school is in. */',
               '  playoffs: {'];

    Object.keys(draws).forEach(function (key, at) {
      if (at) { out.push(''); }
      out.push('    ' + key + ': [');
      (draws[key] || []).forEach(function (round) {
        var results = round.results || [];
        if (!results.length) {
          out.push('      { week: ' + round.week + ', results: [] },');
          return;
        }
        out.push('      { week: ' + round.week + ', results: [');
        results.forEach(function (row) {
          out.push('        ' + (row
            ? '[' + quote(row[0]) + ', ' + scoreText(row[1]) + ', ' + scoreText(row[2]) + '],'
            : 'null,'));
        });
        out.push('      ] },');
      });
      out.push('    ],');
    });

    out.push('  },');
    out.push('');
    return out;
  }

  /* The weeks the NFL sim stored that are written into the file, and when
     each was saved (js/stored-weeks.js). A file with none writes nothing,
     so every season before them comes out as it went in. */
  function storedLines(stored) {
    var weeks = Object.keys(stored || {}).map(Number).sort(function (a, b) { return a - b; });
    if (!weeks.length) { return []; }
    var out = ['  /* Weeks the NFL Sim tab stored, written in here, and when each was',
               '     saved: a stored week saved after this replaces the file\'s. */',
               '  stored: {'];
    weeks.forEach(function (week, at) {
      out.push('    ' + week + ': ' + quote(stored[week]) + (at < weeks.length - 1 ? ',' : ''));
    });
    out.push('  },');
    out.push('');
    return out;
  }

  /* The six traded in the NFL sim, by slug, each { week, from, to }: from
     that week on his games are `to`'s (EGE.tradesFor), or nobody's, with
     `retired` on one who has retired. A file with none writes nothing, so
     every season before them comes out as it went in. */
  function tradeLines(trades) {
    var slugs = Object.keys(trades || {}).filter(function (slug) { return (trades[slug] || []).length; });
    if (!slugs.length) { return []; }
    var out = ['  /* The six traded in the NFL sim: from `week` on his games are the',
               '     games of `to`, his team then, and the ones before it are as he',
               '     played them. */',
               '  trades: {'];
    slugs.forEach(function (slug, at) {
      out.push('    ' + quote(slug) + ': [');
      trades[slug].forEach(function (trade, n) {
        out.push('      { week: ' + trade.week + ', from: ' + quote(trade.from || null) + ', to: ' + quote(trade.to) +
          (trade.retired ? ', retired: true' : '') + ' }' +
          (n < trades[slug].length - 1 ? ',' : ''));
      });
      out.push('    ]' + (at < slugs.length - 1 ? ',' : ''));
    });
    out.push('  },');
    out.push('');
    return out;
  }

  /* A score in a result, or null for a team that went through without a
     game -- written as the literal either way, never as `undefined` for a
     row somebody typed with the scores left off. */
  function scoreText(score) {
    return typeof score === 'number' ? String(score) : 'null';
  }

  /* One game, as the two or three lines the file writes it on. */
  function gameLines(player, game, edited) {
    var result = edited ? edited.result : game.result;
    var booster = edited ? edited.booster : game.booster;
    /* A wager's line, which only a wager has. An edit that never heard of
       lines (the NFL sim writing its weeks in) keeps the file's. */
    var line = edited && 'line' in edited ? edited.line : game.line;
    if (!EGE.isWagerKey || !EGE.isWagerKey(booster) || typeof line !== 'number') { line = null; }
    var typed = edited ? edited.stats : game.stats;
    var plays = bigPlaysOf(edited ? edited.bigPlays : game.bigPlays);
    var overtime = edited ? edited.overtime : game.overtime;
    var injured = edited ? edited.injured : game.injured;
    var injury = edited ? edited.injury : game.injury;
    var health = edited ? edited.health : game.health;
    /* What hurt him in the game, from the NFL sim (data/aging.js). An edit
       that never heard of it (the season editor) keeps the file's. */
    var hurt = edited && 'hurt' in edited ? edited.hurt : game.hurt;

    /* A score is only a score with both halves of it. */
    var scored = result &&
      typeof result.teamScore === 'number' &&
      typeof result.opponentScore === 'number';

    var stats = scored ? EGE.statline.complete(player.position, typed) : null;

    /* Every flag the file can carry, or the editor writing a season back out
       would quietly drop the ones it does not know about -- a playoff game
       would come back as a regular one the first time anybody saved. */
    var flags = ['home: ' + (game.home ? 'true' : 'false'),
                 'conference: ' + (game.conference ? 'true' : 'false')];
    if (game.division) { flags.push('division: true'); }
    if (game.neutral) { flags.push('neutral: true'); }
    if (game.playoff) { flags.push('playoff: true'); }
    if (game.bye) { flags.push('bye: true'); }
    if (game.scouts) { flags.push('scouts: true'); }
    if (injured) {
      flags.push('injured: true');
      if (injury && String(injury).trim()) { flags.push('injury: ' + quote(String(injury).trim())); }
      if (typeof health === 'number') {
        flags.push('health: ' + Math.max(0, Math.min(100, Math.round(health))));
      }
    }
    /* Overtime needs a score to have gone to overtime in. */
    if (overtime && scored) { flags.push('overtime: true'); }
    if (hurt && hurt.injury) {
      flags.push('hurt: { injury: ' + quote(String(hurt.injury)) + ', weeks: ' +
                 Math.max(1, Math.round(Number(hurt.weeks) || 1)) + ' }');
    }

    var out = [
      '      { week: ' + pad(game.week) + ', date: ' + quote(game.date) +
        ', kickoff: ' + quote(game.kickoff) + ','
    ];
    /* A postseason game's name gets a line of its own: 'Sugar Bowl — CFP
       Semifinal' on the end of the flags would run the line off the page. */
    if (game.name) { out.push('        name: ' + quote(game.name) + ','); }
    out.push('        opponent: ' + quote(game.opponent) + ', ' + flags.join(', ') + ',');

    var resultText = scored
      ? '{ teamScore: ' + result.teamScore + ', opponentScore: ' + result.opponentScore + ' }'
      : 'null';
    var boosterText = booster ? quote(booster) : 'null';
    if (line !== null) { boosterText += ', line: ' + line; }

    if (!stats) {
      out.push('        result: ' + resultText + ', booster: ' + boosterText + ', stats: null },');
      return out;
    }

    out.push('        result: ' + resultText + ', booster: ' + boosterText + ',');
    out.push('        stats: {');
    statLines(player, stats).forEach(function (line) { out.push(line); });

    /* Only a game with big plays gets the line, so every game that has none
       comes back out exactly as it went in. */
    if (!plays.length) {
      out.push('        } },');
      return out;
    }

    out.push('        },');
    out.push('        bigPlays: [');
    plays.forEach(function (play, at) {
      out.push('          ' + quote(play) + (at < plays.length - 1 ? ',' : ''));
    });
    out.push('        ] },');
    return out;
  }

  /* The big plays as a clean list: one play a string, trimmed, and nothing
     blank. The editor hands over whatever was in the box, one play a line. */
  function bigPlaysOf(plays) {
    var list = typeof plays === 'string' ? plays.split('\n') : (plays || []);
    return list.map(function (play) {
      return String(play).replace(/\s+/g, ' ').trim();
    }).filter(Boolean);
  }

  /* The stat line, wrapped so it reads as a line rather than a column. */
  function statLines(player, stats) {
    var pairs = Object.keys(stats).filter(function (key) {
      return stats[key] !== null && stats[key] !== undefined;
    }).map(function (key) {
      return key + ': ' + stats[key] + ',';
    });

    /* The last one loses its comma, which is the only thing that would look
       hand-written if it were wrong. */
    if (pairs.length) { pairs[pairs.length - 1] = pairs[pairs.length - 1].replace(/,$/, ''); }
    return wrapPairs(pairs, '          ');
  }

  function seasonHeader(season) {
    return [
      '/* ==========================================================================',
      '   EGE Football — the ' + season + ' season',
      '   The whole season in one file: who each of them plays, when, and what they',
      '   did in it. One of these per season, and nothing else holds a fixture or a',
      '   stat line — the schedule lives here too, because a game and what happened',
      '   in it are the same thing.',
      '',
      '   Filling it in',
      '   -------------',
      '   `result` and `stats` are null until a game has been played. Put the numbers',
      '   in by hand, or use the season editor on the admin page, which writes this',
      '   file back out for you.',
      '',
      '   `booster` is the performance booster that was riding on the game, as its',
      "   shop key — 'boost-2-5', 'boost-2-0', 'boost-1-5' — or a wager,",
      "   'wager-for' (his own team) or 'wager-against' (the other one), or null.",
      '   A wager has `line` beside it, the point spread it was taken at from the',
      '   side it took: -3.5 means that side had to win by 4. Once a week is',
      '   published this is where a booster lives for good, so the row behind it',
      '   can be cleared out of Supabase.',
      '',
      '   Nothing here shows on the site until the admin publishes that week. The',
      '   numbers can sit in the repository for as long as it takes.',
      '',
      '   `bigPlays` is an optional list of the moments worth calling out, one',
      "   string a play — '44 yard receiving touchdown bomb'. They go out under",
      '   the stat line in the Discord post. A game with none leaves it off.',
      '',
      '   `overtime: true` marks a game that went to overtime. The score is still',
      '   the final one; the flag only adds the OT beside it.',
      '',
      '   `conference: true` marks the games listed with an asterisk, and',
      '   `scouts: true` marks a game scouts will be at — what Intel buys is the',
      '   right to see it. In the NFL the asterisk is a division game instead,',
      '   `division: true`, and `conference` is always false.',
      '',
      '   `injured: true` marks a game the player missed hurt, and `injury` says',
      "   what with — 'Bruised Shoulder'. The Discord post shows it in red, as",
      '   DNP Injured: Bruised Shoulder, in place of his stat line. `health` is how',
      '   healthy he is that week, 0 to 100; while the week is the one being played',
      '   his page shows an injury report with it as a bar.',
      '',
      "   `hurt: { injury: 'Torn ACL', weeks: 20 }` is what hurt him in a game he",
      '   played, from the NFL sim, and for how many weeks. From 2028 it costs him',
      '   attributes once that week is out (data/aging.js).',
      '',
      '   `neutral: true` marks a game at a neutral site — listed as vs, and home',
      '   is false because it is nobody\'s. A kickoff of null is one that has not',
      '   been set yet; it shows as a dash until it is.',
      '',
      '   `playoff: true` marks a postseason game: a playoff round, and in college',
      '   a conference title game or a bowl too. `name` says which game it is —',
      "   'SEC Championship', 'Rose Bowl — CFP Semifinal' — and shows under the",
      '   opponent on the schedule and beside it in the Discord post. A game is',
      '   out of sight until the week before it is published, so a bowl is not',
      '   on anybody\'s schedule before the title game that sent them there.',
      '',
      '   `trades` is the six traded in the NFL sim that season, by slug: from',
      "   `week` on he plays for `to` (a key in EGE.teams) and his games are its",
      '   games, and the ones before it are the ones he played for `from`. `to`',
      '   is null while he is nobody\'s, with `retired: true` once he has retired.',
      '   ========================================================================== */',
      ''
    ];
  }

  /* --- the season pointer ------------------------------------------------- */

  function seasonFileSource(current, locked) {
    return fetch('data/season.js', { cache: 'no-store' }).then(function (res) {
      if (!res.ok) { throw new Error('HTTP ' + res.status); }
      return res.text();
    }).then(function (source) {
      var out = source
        .replace(/EGE\.currentSeason = \d+;/, 'EGE.currentSeason = ' + current + ';')
        .replace(/EGE\.lockedSeasons = \[[^\]]*\];/,
                 'EGE.lockedSeasons = [' + locked.join(', ') + '];');

      if (out.indexOf('EGE.currentSeason = ' + current + ';') === -1) {
        throw new Error('data/season.js does not look the way it should.');
      }
      /* eslint-disable no-new-func */
      new Function('window', out);
      /* eslint-enable no-new-func */
      return out;
    }).catch(function (error) {
      throw new Error('Could not rebuild data/season.js: ' + error.message +
                      '. This needs the site open over http, not from a file.');
    });
  }

  /* --- several files at once, in their folders --------------------------

     One .zip with each file at its place in the repository (stats/2029.js,
     data/ratings.js, data/logs/season-2028.js...), so the end of a season
     is one upload rather than one a file: unzipped, its folders dragged
     onto GitHub's upload page land every file where it goes (Sam,
     2026-11-05). Stored, not compressed -- a few hundred KB of text, and
     nothing to load. `files` is [{ path, text }]. */

  var CRC_TABLE = null;

  function crc32(bytes) {
    if (!CRC_TABLE) {
      CRC_TABLE = [];
      for (var n = 0; n < 256; n += 1) {
        var c = n;
        for (var k = 0; k < 8; k += 1) { c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; }
        CRC_TABLE[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i += 1) { crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8); }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function zip(files) {
    var encoder = new TextEncoder();
    var now = new Date();
    var time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
    var date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    var parts = [];
    var central = [];
    var offset = 0;

    files.forEach(function (file) {
      var name = encoder.encode(file.path);
      var data = encoder.encode(file.text);
      var crc = crc32(data);

      var local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034B50, true);
      local.setUint16(4, 20, true);              /* version needed */
      local.setUint16(6, 0x0800, true);          /* names in UTF-8 */
      local.setUint16(8, 0, true);               /* stored */
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, name.length, true);
      local.setUint16(28, 0, true);
      parts.push(local.buffer, name, data);

      var entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014B50, true);
      entry.setUint16(4, 20, true);
      entry.setUint16(6, 20, true);
      entry.setUint16(8, 0x0800, true);
      entry.setUint16(10, 0, true);
      entry.setUint16(12, time, true);
      entry.setUint16(14, date, true);
      entry.setUint32(16, crc, true);
      entry.setUint32(20, data.length, true);
      entry.setUint32(24, data.length, true);
      entry.setUint16(28, name.length, true);
      entry.setUint32(42, offset, true);
      central.push(entry.buffer, name);

      offset += 30 + name.length + data.length;
    });

    var size = central.reduce(function (sum, part) { return sum + part.byteLength; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054B50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, size, true);
    end.setUint32(16, offset, true);

    return new Blob(parts.concat(central, [end.buffer]), { type: 'application/zip' });
  }

  /* --- handing the file over ---------------------------------------------- */

  function download(name, text) {
    saveBlob(name, text instanceof Blob ? text : new Blob([text], { type: 'text/javascript' }));
  }

  function saveBlob(name, blob) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    /* Revoked late: Safari has been known to cancel a download whose blob
       goes away in the same tick. */
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  return {
    seasonFile: seasonFile,
    ratingsFile: ratingsFile,
    ratingsSource: ratingsSource,
    ratingsDiff: ratingsDiff,
    seasonLogFile: seasonLogFile,
    seasonLogSource: seasonLogSource,
    seasonFileSource: seasonFileSource,
    baseOverall: baseOverall,
    zip: zip,
    download: download
  };
})();
