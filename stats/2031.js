/* ==========================================================================
   EGE Football — the 2031 season
   The whole season in one file: who each of them plays, when, and what they
   did in it. One of these per season, and nothing else holds a fixture or a
   stat line — the schedule lives here too, because a game and what happened
   in it are the same thing.

   Filling it in
   -------------
   `result` and `stats` are null until a game has been played. Put the numbers
   in by hand, or use the season editor on the admin page, which writes this
   file back out for you.

   `booster` is the performance booster that was riding on the game, as its
   shop key — 'boost-2-5', 'boost-2-0', 'boost-1-5' — or a wager,
   'wager-for' (his own team) or 'wager-against' (the other one), or null.
   A wager has `line` beside it, the point spread it was taken at from the
   side it took: -3.5 means that side had to win by 4. Once a week is
   published this is where a booster lives for good, so the row behind it
   can be cleared out of Supabase.

   Nothing here shows on the site until the admin publishes that week. The
   numbers can sit in the repository for as long as it takes.

   `bigPlays` is an optional list of the moments worth calling out, one
   string a play — '44 yard receiving touchdown bomb'. They go out under
   the stat line in the Discord post. A game with none leaves it off.

   `overtime: true` marks a game that went to overtime. The score is still
   the final one; the flag only adds the OT beside it.

   `conference: true` marks the games listed with an asterisk, and
   `scouts: true` marks a game scouts will be at — what Intel buys is the
   right to see it. In the NFL the asterisk is a division game instead,
   `division: true`, and `conference` is always false.

   `injured: true` marks a game the player missed hurt, and `injury` says
   what with — 'Bruised Shoulder'. The Discord post shows it in red, as
   DNP Injured: Bruised Shoulder, in place of his stat line. `health` is how
   healthy he is that week, 0 to 100; while the week is the one being played
   his page shows an injury report with it as a bar.

   `hurt: { injury: 'Torn ACL', weeks: 20 }` is what hurt him in a game he
   played, from the NFL sim, and for how many weeks. From 2028 it costs him
   attributes once that week is out (data/aging.js).

   `neutral: true` marks a game at a neutral site — listed as vs, and home
   is false because it is nobody's. A kickoff of null is one that has not
   been set yet; it shows as a dash until it is.

   `playoff: true` marks a postseason game: a playoff round, and in college
   a conference title game or a bowl too. `name` says which game it is —
   'SEC Championship', 'Rose Bowl — CFP Semifinal' — and shows under the
   opponent on the schedule and beside it in the Discord post. A game is
   out of sight until the week before it is published, so a bowl is not
   on anybody's schedule before the title game that sent them there.

   `trades` is the six traded in the NFL sim that season, by slug: from
   `week` on he plays for `to` (a key in EGE.teams) and his games are its
   games, and the ones before it are the ones he played for `from`.
   ========================================================================== */

window.EGE = window.EGE || {};
EGE.stats = EGE.stats || {};

EGE.stats[2031] = {
  season: 2031,
  level: 'NFL',

  /* Weeks the NFL Sim tab stored, written in here, and when each was
     saved: a stored week saved after this replaces the file's. */
  stored: {
    1: '2026-11-23T16:34:36.222Z',
    2: '2026-11-23T20:05:09.066Z',
    3: '2026-11-23T20:08:38.291Z',
    4: '2026-11-23T21:05:10.172Z',
    5: '2026-11-24T18:07:38.798Z',
    6: '2026-11-24T18:29:45.391Z',
    7: '2026-11-24T18:57:10.081Z',
    8: '2026-11-25T05:23:20.370Z',
    9: '2026-11-25T16:19:14.322Z',
    10: '2026-11-25T21:13:04.934Z',
    11: '2026-11-25T21:23:44.044Z',
    12: '2026-11-25T22:03:40.330Z',
    13: '2026-11-26T03:52:32.798Z',
    14: '2026-11-26T18:04:57.356Z',
    15: '2026-11-27T02:02:36.737Z',
    16: '2026-11-27T03:42:53.793Z',
    17: '2026-11-27T15:03:18.756Z',
    18: '2026-11-27T18:22:12.582Z',
    19: '2026-11-27T20:42:54.351Z',
    20: '2026-11-28T07:49:12.508Z',
    21: '2026-11-29T13:04:29.158Z',
    22: '2026-11-30T02:42:26.664Z'
  },

  /* The six traded in the NFL sim: from `week` on his games are the
     games of `to`, his team then, and the ones before it are as he
     played them. */
  trades: {
    'cooper-clark': [
      { week: 1, from: 'jacksonville', to: 'newYorkGiants' }
    ],
    'sam-stogsdill': [
      { week: 7, from: 'arizona', to: 'kansasCity' }
    ]
  },

  games: {

    /* Andrew Parr — New York Jets */
    'andrew-parr': [
      { week:  1, date: '2031-09-07', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false,
        result: { teamScore: 49, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 17, receivingYac: 13,
          receivingTd: 0, receivingLong: 10, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 3.4, totalYards: 17, totalTd: 0
        } },
      { week:  2, date: '2031-09-14', kickoff: null,
        opponent: 'New England Patriots', home: false, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 25 }, booster: 'wager-for', line: -12.5,
        stats: {
          receptions: 4, receivingYards: 52, receivingYac: 5,
          receivingTd: 2, receivingLong: 37, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 13, totalYards: 52, totalTd: 2
        },
        bigPlays: [
          '14 yard receiving touchdown',
          '2 yard receiving touchdown'
        ] },
      { week:  3, date: '2031-09-21', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 38, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 42, receivingYac: 13,
          receivingTd: 0, receivingLong: 21, targets: 3, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14, totalYards: 42, totalTd: 0
        } },
      { week:  4, date: '2031-09-28', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 46, opponentScore: 23 }, booster: 'wager-for', line: -7.5,
        stats: {
          receptions: 9, receivingYards: 75, receivingYac: 11,
          receivingTd: 1, receivingLong: 17, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8.3, totalYards: 75, totalTd: 1
        },
        bigPlays: [
          '10 yard receiving touchdown'
        ] },
      { week:  5, date: '2031-10-05', kickoff: null,
        opponent: 'Los Angeles Rams', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 3 }, booster: 'boost-2-0',
        stats: {
          receptions: 11, receivingYards: 100, receivingYac: 22,
          receivingTd: 2, receivingLong: 18, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.1, totalYards: 100, totalTd: 2
        },
        bigPlays: [
          '1 yard receiving touchdown',
          '13 yard receiving touchdown'
        ] },
      { week:  6, date: '2031-10-12', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 48, receivingYac: 11,
          receivingTd: 1, receivingLong: 22, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12, totalYards: 48, totalTd: 1
        },
        bigPlays: [
          '13 yard receiving touchdown'
        ] },
      { week:  7, date: '2031-10-19', kickoff: null,
        opponent: 'Detroit Lions', home: true, conference: false,
        result: { teamScore: 21, opponentScore: 23 }, booster: 'boost-2-5',
        stats: {
          receptions: 10, receivingYards: 68, receivingYac: 19,
          receivingTd: 1, receivingLong: 19, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.8, totalYards: 68, totalTd: 1
        },
        bigPlays: [
          '6 yard receiving touchdown'
        ] },
      { week:  8, date: '2031-10-26', kickoff: null,
        opponent: 'San Francisco 49ers', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 35 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 123, receivingYac: 17,
          receivingTd: 0, receivingLong: 29, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 15.4, totalYards: 123, totalTd: 0
        } },
      { week:  9, date: '2031-11-02', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 45, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 16, receivingYards: 226, receivingYac: 81,
          receivingTd: 3, receivingLong: 34, targets: 18, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.1, totalYards: 226, totalTd: 3
        },
        bigPlays: [
          '8 yard receiving touchdown',
          '11 yard receiving touchdown',
          '7 yard receiving touchdown'
        ] },
      { week: 10, date: '2031-11-09', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false,
        result: { teamScore: 46, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 12, receivingYards: 78, receivingYac: 25,
          receivingTd: 3, receivingLong: 14, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.5, totalYards: 78, totalTd: 3
        },
        bigPlays: [
          '10 yard receiving touchdown',
          '3 yard receiving touchdown',
          '4 yard receiving touchdown'
        ] },
      { week: 11, date: '2031-11-16', kickoff: null,
        opponent: 'Seattle Seahawks', home: true, conference: false,
        result: { teamScore: 14, opponentScore: 7 }, booster: null,
        stats: {
          receptions: 12, receivingYards: 87, receivingYac: 39,
          receivingTd: 0, receivingLong: 23, targets: 16, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.3, totalYards: 87, totalTd: 0
        } },
      { week: 12, date: '2031-11-23', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 13, date: '2031-11-30', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 17 }, booster: 'boost-2-0',
        stats: {
          receptions: 16, receivingYards: 182, receivingYac: 58,
          receivingTd: 1, receivingLong: 30, targets: 18, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.4, totalYards: 182, totalTd: 1
        },
        bigPlays: [
          '4 yard receiving touchdown'
        ] },
      { week: 14, date: '2031-12-07', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 10 }, booster: 'boost-2-0',
        stats: {
          receptions: 4, receivingYards: 39, receivingYac: 7,
          receivingTd: 1, receivingLong: 15, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.8, totalYards: 39, totalTd: 1
        },
        bigPlays: [
          '15 yard receiving touchdown'
        ] },
      { week: 15, date: '2031-12-14', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 21 }, booster: 'boost-1-5',
        stats: {
          receptions: 11, receivingYards: 99, receivingYac: 20,
          receivingTd: 1, receivingLong: 22, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 1,
          receivingAvg: 9, totalYards: 99, totalTd: 1
        },
        bigPlays: [
          '10 yard receiving touchdown'
        ] },
      { week: 16, date: '2031-12-21', kickoff: null,
        opponent: 'Baltimore Ravens', home: false, conference: false,
        result: { teamScore: 26, opponentScore: 16 }, booster: null,
        stats: {
          receptions: 11, receivingYards: 95, receivingYac: 31,
          receivingTd: 0, receivingLong: 18, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8.6, totalYards: 95, totalTd: 0
        } },
      { week: 17, date: '2031-12-28', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 16 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 64, receivingYac: 23,
          receivingTd: 0, receivingLong: 22, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12.8, totalYards: 64, totalTd: 0
        } },
      { week: 18, date: '2032-01-04', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 7 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 48, receivingYac: 21,
          receivingTd: 1, receivingLong: 28, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8, totalYards: 48, totalTd: 1
        },
        bigPlays: [
          '28 yard receiving touchdown'
        ] },
      { week: 20, date: '2032-01-17', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Indianapolis Colts', home: true, conference: false, playoff: true,
        result: { teamScore: 15, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 12, receivingYards: 66, receivingYac: 29,
          receivingTd: 0, receivingLong: 18, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 1,
          receivingAvg: 5.5, totalYards: 66, totalTd: 0
        } },
      { week: 21, date: '2032-01-25', kickoff: null,
        name: 'AFC Championship',
        opponent: 'Kansas City Chiefs', home: true, conference: false, playoff: true,
        result: { teamScore: 10, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 10, receivingYards: 68, receivingYac: 17,
          receivingTd: 0, receivingLong: 15, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.8, totalYards: 68, totalTd: 0
        } },
    ],

    /* Cooper Clark — New York Giants */
    'cooper-clark': [
      { week:  1, date: '2031-09-07', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 14 }, booster: 'boost-2-0',
        stats: {
          carries: 21, rushingYards: 134, rushingTd: 2, rushingLong: 23,
          receptions: 6, receivingYards: 44, receivingYac: 28,
          receivingTd: 1, receivingLong: 22, targets: 6, fumbles: 0,
          rushingAvg: 6.4, receivingAvg: 7.3, totalYards: 178, totalTd: 3
        },
        bigPlays: [
          '3 yard rushing touchdown',
          '4 yard receiving touchdown',
          '23 yard rushing touchdown'
        ] },
      { week:  2, date: '2031-09-14', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 19, opponentScore: 20 }, booster: null,
        stats: {
          carries: 11, rushingYards: 60, rushingTd: 0, rushingLong: 12,
          receptions: 6, receivingYards: 44, receivingYac: 20,
          receivingTd: 0, receivingLong: 12, targets: 7, fumbles: 2,
          rushingAvg: 5.5, receivingAvg: 7.3, totalYards: 104, totalTd: 0
        } },
      { week:  3, date: '2031-09-21', kickoff: null,
        opponent: 'San Francisco 49ers', home: true, conference: false, hurt: { injury: 'Concussion', weeks: 1 },
        result: { teamScore: 21, opponentScore: 14 }, booster: null,
        stats: {
          carries: 2, rushingYards: 11, rushingTd: 0, rushingLong: 6,
          receptions: 1, receivingYards: 5, receivingYac: 1,
          receivingTd: 0, receivingLong: 5, targets: 1, fumbles: 0,
          rushingAvg: 5.5, receivingAvg: 5, totalYards: 16, totalTd: 0
        } },
      { week:  4, date: '2031-09-28', kickoff: null,
        opponent: 'Baltimore Ravens', home: false, conference: false, injured: true, injury: 'Concussion', health: 80,
        result: { teamScore: 38, opponentScore: 17 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week:  5, date: '2031-10-05', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 0, opponentScore: 20 }, booster: null,
        stats: {
          carries: 12, rushingYards: 33, rushingTd: 0, rushingLong: 12,
          receptions: 3, receivingYards: 14, receivingYac: 9,
          receivingTd: 0, receivingLong: 8, targets: 4, fumbles: 0,
          rushingAvg: 2.8, receivingAvg: 4.7, totalYards: 47, totalTd: 0
        } },
      { week:  6, date: '2031-10-12', kickoff: null,
        opponent: 'Green Bay Packers', home: true, conference: false,
        result: { teamScore: 34, opponentScore: 14 }, booster: null,
        stats: {
          carries: 17, rushingYards: 64, rushingTd: 0, rushingLong: 10,
          receptions: 2, receivingYards: 12, receivingYac: 5,
          receivingTd: 0, receivingLong: 7, targets: 2, fumbles: 0,
          rushingAvg: 3.8, receivingAvg: 6, totalYards: 76, totalTd: 0
        } },
      { week:  7, date: '2031-10-19', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 14, opponentScore: 22 }, booster: null,
        stats: {
          carries: 16, rushingYards: 84, rushingTd: 1, rushingLong: 12,
          receptions: 2, receivingYards: 4, receivingYac: 3,
          receivingTd: 0, receivingLong: 4, targets: 2, fumbles: 1,
          rushingAvg: 5.3, receivingAvg: 2, totalYards: 88, totalTd: 1
        },
        bigPlays: [
          '6 yard rushing touchdown'
        ] },
      { week:  8, date: '2031-10-26', kickoff: null,
        opponent: 'Chicago Bears', home: true, conference: false,
        result: { teamScore: 38, opponentScore: 10 }, booster: 'boost-1-5',
        stats: {
          carries: 21, rushingYards: 139, rushingTd: 3, rushingLong: 26,
          receptions: 3, receivingYards: 30, receivingYac: 14,
          receivingTd: 0, receivingLong: 22, targets: 4, fumbles: 0,
          rushingAvg: 6.6, receivingAvg: 10, totalYards: 169, totalTd: 3
        },
        bigPlays: [
          '1 yard rushing touchdown',
          '26 yard rushing touchdown',
          '10 yard rushing touchdown'
        ] },
      { week:  9, date: '2031-11-02', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 10, date: '2031-11-09', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 31, opponentScore: 16 }, booster: null,
        stats: {
          carries: 18, rushingYards: 130, rushingTd: 1, rushingLong: 35,
          receptions: 2, receivingYards: 26, receivingYac: 12,
          receivingTd: 0, receivingLong: 15, targets: 3, fumbles: 0,
          rushingAvg: 7.2, receivingAvg: 13, totalYards: 156, totalTd: 1
        },
        bigPlays: [
          '35 yard rushing touchdown'
        ] },
      { week: 11, date: '2031-11-16', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 47, opponentScore: 14 }, booster: null,
        stats: {
          carries: 22, rushingYards: 115, rushingTd: 0, rushingLong: 17,
          receptions: 3, receivingYards: 43, receivingYac: 30,
          receivingTd: 0, receivingLong: 26, targets: 3, fumbles: 0,
          rushingAvg: 5.2, receivingAvg: 14.3, totalYards: 158, totalTd: 0
        } },
      { week: 12, date: '2031-11-23', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 38, opponentScore: 27 }, booster: null,
        stats: {
          carries: 14, rushingYards: 73, rushingTd: 2, rushingLong: 13,
          receptions: 2, receivingYards: 16, receivingYac: 2,
          receivingTd: 0, receivingLong: 18, targets: 2, fumbles: 0,
          rushingAvg: 5.2, receivingAvg: 8, totalYards: 89, totalTd: 2
        },
        bigPlays: [
          '9 yard rushing touchdown',
          '13 yard rushing touchdown'
        ] },
      { week: 13, date: '2031-11-30', kickoff: null,
        opponent: 'Atlanta Falcons', home: false, conference: false,
        result: { teamScore: 19, opponentScore: 14 }, booster: null,
        stats: {
          carries: 18, rushingYards: 72, rushingTd: 1, rushingLong: 15,
          receptions: 5, receivingYards: 84, receivingYac: 48,
          receivingTd: 0, receivingLong: 28, targets: 5, fumbles: 0,
          rushingAvg: 4, receivingAvg: 16.8, totalYards: 156, totalTd: 1
        },
        bigPlays: [
          '15 yard rushing touchdown'
        ] },
      { week: 14, date: '2031-12-07', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 7, opponentScore: 27 }, booster: null,
        stats: {
          carries: 19, rushingYards: 135, rushingTd: 0, rushingLong: 19,
          receptions: 1, receivingYards: 6, receivingYac: 2,
          receivingTd: 0, receivingLong: 6, targets: 2, fumbles: 0,
          rushingAvg: 7.1, receivingAvg: 6, totalYards: 141, totalTd: 0
        } },
      { week: 15, date: '2031-12-14', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true,
        result: { teamScore: 21, opponentScore: 31 }, booster: 'boost-1-5',
        stats: {
          carries: 11, rushingYards: 42, rushingTd: 2, rushingLong: 8,
          receptions: 4, receivingYards: 58, receivingYac: 30,
          receivingTd: 0, receivingLong: 28, targets: 6, fumbles: 0,
          rushingAvg: 3.8, receivingAvg: 14.5, totalYards: 100, totalTd: 2
        },
        bigPlays: [
          '5 yard rushing touchdown',
          '3 yard rushing touchdown'
        ] },
      { week: 16, date: '2031-12-21', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false,
        result: { teamScore: 16, opponentScore: 17 }, booster: null,
        stats: {
          carries: 18, rushingYards: 43, rushingTd: 0, rushingLong: 9,
          receptions: 3, receivingYards: 8, receivingYac: 1,
          receivingTd: 0, receivingLong: 7, targets: 4, fumbles: 0,
          rushingAvg: 2.4, receivingAvg: 2.7, totalYards: 51, totalTd: 0
        } },
      { week: 17, date: '2031-12-28', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 19, opponentScore: 17 }, booster: 'boost-2-5',
        stats: {
          carries: 18, rushingYards: 135, rushingTd: 1, rushingLong: 49,
          receptions: 7, receivingYards: 33, receivingYac: 16,
          receivingTd: 0, receivingLong: 14, targets: 7, fumbles: 0,
          rushingAvg: 7.5, receivingAvg: 4.7, totalYards: 168, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown'
        ] },
      { week: 18, date: '2032-01-04', kickoff: null,
        opponent: 'Minnesota Vikings', home: false, conference: false,
        result: { teamScore: 13, opponentScore: 6 }, booster: 'boost-2-5',
        stats: {
          carries: 11, rushingYards: 63, rushingTd: 0, rushingLong: 14,
          receptions: 4, receivingYards: 24, receivingYac: 9,
          receivingTd: 1, receivingLong: 12, targets: 6, fumbles: 0,
          rushingAvg: 5.7, receivingAvg: 6, totalYards: 87, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown'
        ] },
      { week: 19, date: '2032-01-10', kickoff: null,
        name: 'NFC Wild Card',
        opponent: 'Detroit Lions', home: false, conference: false, playoff: true,
        result: { teamScore: 13, opponentScore: 14 }, booster: null,
        stats: {
          carries: 11, rushingYards: 60, rushingTd: 0, rushingLong: 15,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 1, fumbles: 0,
          rushingAvg: 5.5, totalYards: 60, totalTd: 0
        } },
    ],

    /* Paxon Hatch — New York Giants */
    'paxon-hatch': [
      { week:  1, date: '2031-09-07', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 10, receivingYards: 105, receivingYac: 37,
          receivingTd: 0, receivingLong: 17, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 10.5, totalYards: 105, totalTd: 0
        } },
      { week:  2, date: '2031-09-14', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 19, opponentScore: 20 }, booster: null,
        stats: {
          receptions: 12, receivingYards: 165, receivingYac: 51,
          receivingTd: 1, receivingLong: 28, targets: 17, carries: 1,
          rushingYards: 11, rushingTd: 0, rushingLong: 11, fumbles: 0,
          rushingAvg: 11, receivingAvg: 13.8, totalYards: 176, totalTd: 1
        },
        bigPlays: [
          '5 yard receiving touchdown'
        ] },
      { week:  3, date: '2031-09-21', kickoff: null,
        opponent: 'San Francisco 49ers', home: true, conference: false,
        result: { teamScore: 21, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 42, receivingYac: 15,
          receivingTd: 1, receivingLong: 15, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7, totalYards: 42, totalTd: 1
        },
        bigPlays: [
          '10 yard receiving touchdown'
        ] },
      { week:  4, date: '2031-09-28', kickoff: null,
        opponent: 'Baltimore Ravens', home: false, conference: false,
        result: { teamScore: 38, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 106, receivingYac: 31,
          receivingTd: 0, receivingLong: 25, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 15.1, totalYards: 106, totalTd: 0
        } },
      { week:  5, date: '2031-10-05', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 0, opponentScore: 20 }, booster: 'wager-for', line: -1.5,
        stats: {
          receptions: 6, receivingYards: 72, receivingYac: 19,
          receivingTd: 0, receivingLong: 30, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12, totalYards: 72, totalTd: 0
        } },
      { week:  6, date: '2031-10-12', kickoff: null,
        opponent: 'Green Bay Packers', home: true, conference: false,
        result: { teamScore: 34, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 11, receivingYards: 137, receivingYac: 58,
          receivingTd: 2, receivingLong: 26, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12.5, totalYards: 137, totalTd: 2
        },
        bigPlays: [
          '21 yard receiving touchdown',
          '13 yard receiving touchdown'
        ] },
      { week:  7, date: '2031-10-19', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 14, opponentScore: 22 }, booster: 'boost-2-0',
        stats: {
          receptions: 8, receivingYards: 91, receivingYac: 45,
          receivingTd: 0, receivingLong: 30, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.4, totalYards: 91, totalTd: 0
        } },
      { week:  8, date: '2031-10-26', kickoff: null,
        opponent: 'Chicago Bears', home: true, conference: false,
        result: { teamScore: 38, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 57, receivingYac: 31,
          receivingTd: 1, receivingLong: 28, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.4, totalYards: 57, totalTd: 1
        },
        bigPlays: [
          '12 yard receiving touchdown'
        ] },
      { week:  9, date: '2031-11-02', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 10, date: '2031-11-09', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 31, opponentScore: 16 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 124, receivingYac: 57,
          receivingTd: 1, receivingLong: 37, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 15.5, totalYards: 124, totalTd: 1
        },
        bigPlays: [
          '21 yard receiving touchdown'
        ] },
      { week: 11, date: '2031-11-16', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 47, opponentScore: 14 }, booster: 'boost-2-5',
        stats: {
          receptions: 12, receivingYards: 150, receivingYac: 48,
          receivingTd: 2, receivingLong: 24, targets: 14, carries: 4,
          rushingYards: 23, rushingTd: 0, rushingLong: 15, fumbles: 0,
          rushingAvg: 5.8, receivingAvg: 12.5, totalYards: 173, totalTd: 2
        },
        bigPlays: [
          '14 yard receiving touchdown',
          '19 yard receiving touchdown'
        ] },
      { week: 12, date: '2031-11-23', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 38, opponentScore: 27 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 93, receivingYac: 46,
          receivingTd: 1, receivingLong: 30, targets: 7, carries: 1,
          rushingYards: 45, rushingTd: 0, rushingLong: 45, fumbles: 0,
          rushingAvg: 45, receivingAvg: 18.6, totalYards: 138, totalTd: 1
        },
        bigPlays: [
          '30 yard receiving touchdown'
        ] },
      { week: 13, date: '2031-11-30', kickoff: null,
        opponent: 'Atlanta Falcons', home: false, conference: false,
        result: { teamScore: 19, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 45, receivingYac: 4,
          receivingTd: 1, receivingLong: 20, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.3, totalYards: 45, totalTd: 1
        },
        bigPlays: [
          '13 yard receiving touchdown'
        ] },
      { week: 14, date: '2031-12-07', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 7, opponentScore: 27 }, booster: 'boost-2-5',
        stats: {
          receptions: 5, receivingYards: 41, receivingYac: 12,
          receivingTd: 1, receivingLong: 20, targets: 8, carries: 1,
          rushingYards: 16, rushingTd: 0, rushingLong: 16, fumbles: 0,
          rushingAvg: 16, receivingAvg: 8.2, totalYards: 57, totalTd: 1
        },
        bigPlays: [
          '4 yard receiving touchdown'
        ] },
      { week: 15, date: '2031-12-14', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true,
        result: { teamScore: 21, opponentScore: 31 }, booster: 'boost-2-0',
        stats: {
          receptions: 7, receivingYards: 114, receivingYac: 40,
          receivingTd: 1, receivingLong: 56, targets: 8, carries: 1,
          rushingYards: 17, rushingTd: 0, rushingLong: 17, fumbles: 0,
          rushingAvg: 17, receivingAvg: 16.3, totalYards: 131, totalTd: 1
        },
        bigPlays: [
          '6 yard receiving touchdown'
        ] },
      { week: 16, date: '2031-12-21', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false,
        result: { teamScore: 16, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 67, receivingYac: 32,
          receivingTd: 0, receivingLong: 21, targets: 13, carries: 1,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, fumbles: 0,
          rushingAvg: -2, receivingAvg: 8.4, totalYards: 65, totalTd: 0
        } },
      { week: 17, date: '2031-12-28', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 19, opponentScore: 17 }, booster: 'boost-2-0',
        stats: {
          receptions: 2, receivingYards: 58, receivingYac: 14,
          receivingTd: 1, receivingLong: 38, targets: 2, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 29, totalYards: 58, totalTd: 1
        },
        bigPlays: [
          '38 yard game-winning receiving touchdown'
        ] },
      { week: 18, date: '2032-01-04', kickoff: null,
        opponent: 'Minnesota Vikings', home: false, conference: false,
        result: { teamScore: 13, opponentScore: 6 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 97, receivingYac: 72,
          receivingTd: 0, receivingLong: 36, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 16.2, totalYards: 97, totalTd: 0
        } },
      { week: 19, date: '2032-01-10', kickoff: null,
        name: 'NFC Wild Card',
        opponent: 'Detroit Lions', home: false, conference: false, playoff: true,
        result: { teamScore: 13, opponentScore: 14 }, booster: 'wager-for', line: 1.5,
        stats: {
          receptions: 11, receivingYards: 124, receivingYac: 44,
          receivingTd: 1, receivingLong: 27, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.3, totalYards: 124, totalTd: 1
        },
        bigPlays: [
          '6 yard receiving touchdown'
        ] },
    ],

    /* Isaac Vitel — New York Jets */
    'isaac-vitel': [
      { week:  1, date: '2031-09-07', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false,
        result: { teamScore: 49, opponentScore: 13 }, booster: 'boost-1-5',
        stats: {
          completions: 25, attempts: 31, passingYards: 260,
          passingYac: 96, passingTd: 3, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 0,
          fumbles: 0, passingAvg: 10.4, rating: 133.9
        },
        bigPlays: [
          '14 yard passing touchdown',
          '27 yard passing touchdown',
          '7 yard passing touchdown'
        ] },
      { week:  2, date: '2031-09-14', kickoff: null,
        opponent: 'New England Patriots', home: false, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 25 }, booster: 'boost-1-5',
        stats: {
          completions: 17, attempts: 22, passingYards: 221,
          passingYac: 51, passingTd: 5, interceptions: 0, carries: 3,
          rushingYards: 7, rushingTd: 0, rushingLong: 9, sacks: 2,
          fumbles: 1, passingAvg: 13, rating: 147.9, rushingAvg: 2.3
        },
        bigPlays: [
          '6 yard passing touchdown',
          '14 yard passing touchdown',
          '8 yard passing touchdown',
          '2 yard passing touchdown',
          '17 yard passing touchdown'
        ] },
      { week:  3, date: '2031-09-21', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 38, opponentScore: 17 }, booster: 'boost-1-5',
        stats: {
          completions: 23, attempts: 29, passingYards: 322,
          passingYac: 103, passingTd: 3, interceptions: 0, carries: 2,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 14, rating: 147.4, rushingAvg: -1
        },
        bigPlays: [
          '3 yard passing touchdown',
          '2 yard passing touchdown',
          '11 yard passing touchdown'
        ] },
      { week:  4, date: '2031-09-28', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 46, opponentScore: 23 }, booster: null,
        stats: {
          completions: 26, attempts: 37, passingYards: 292,
          passingYac: 118, passingTd: 3, interceptions: 1, carries: 1,
          rushingYards: 3, rushingTd: 0, rushingLong: 3, sacks: 2,
          fumbles: 0, passingAvg: 11.2, rating: 109.3, rushingAvg: 3
        },
        bigPlays: [
          '10 yard passing touchdown',
          '4 yard passing touchdown',
          '14 yard passing touchdown'
        ] },
      { week:  5, date: '2031-10-05', kickoff: null,
        opponent: 'Los Angeles Rams', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 3 }, booster: null,
        stats: {
          completions: 21, attempts: 28, passingYards: 250,
          passingYac: 108, passingTd: 3, interceptions: 1, carries: 1,
          rushingYards: 2, rushingTd: 0, rushingLong: 2, sacks: 1,
          fumbles: 0, passingAvg: 11.9, rating: 122.6, rushingAvg: 2
        },
        bigPlays: [
          '22 yard passing touchdown',
          '1 yard passing touchdown',
          '13 yard passing touchdown'
        ] },
      { week:  6, date: '2031-10-12', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 17 }, booster: null,
        stats: {
          completions: 24, attempts: 37, passingYards: 239,
          passingYac: 85, passingTd: 2, interceptions: 1, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 1, passingAvg: 10, rating: 89.8
        },
        bigPlays: [
          '13 yard passing touchdown',
          '8 yard passing touchdown'
        ] },
      { week:  7, date: '2031-10-19', kickoff: null,
        opponent: 'Detroit Lions', home: true, conference: false,
        result: { teamScore: 21, opponentScore: 23 }, booster: null,
        stats: {
          completions: 24, attempts: 34, passingYards: 187,
          passingYac: 36, passingTd: 3, interceptions: 0, carries: 2,
          rushingYards: 1, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 7.8, rating: 113.2, rushingAvg: 0.5
        },
        bigPlays: [
          '6 yard passing touchdown',
          '12 yard passing touchdown',
          '6 yard passing touchdown'
        ] },
      { week:  8, date: '2031-10-26', kickoff: null,
        opponent: 'San Francisco 49ers', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 35 }, booster: null,
        stats: {
          completions: 27, attempts: 39, passingYards: 366,
          passingYac: 126, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 7, rushingTd: 0, rushingLong: 6, sacks: 1,
          fumbles: 1, passingAvg: 13.6, rating: 116, rushingAvg: 3.5
        },
        bigPlays: [
          '1 yard passing touchdown',
          '13 yard passing touchdown'
        ] },
      { week:  9, date: '2031-11-02', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 45, opponentScore: 24 }, booster: 'boost-2-0',
        stats: {
          completions: 33, attempts: 42, passingYards: 467,
          passingYac: 179, passingTd: 5, interceptions: 0, carries: 3,
          rushingYards: 12, rushingTd: 0, rushingLong: 10, sacks: 0,
          fumbles: 0, passingAvg: 14.2, rating: 152.6, rushingAvg: 4
        },
        bigPlays: [
          '37 yard passing touchdown',
          '8 yard passing touchdown',
          '1 yard passing touchdown',
          '11 yard passing touchdown',
          '7 yard passing touchdown'
        ] },
      { week: 10, date: '2031-11-09', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false,
        result: { teamScore: 46, opponentScore: 10 }, booster: 'boost-1-5',
        stats: {
          completions: 35, attempts: 42, passingYards: 314,
          passingYac: 80, passingTd: 5, interceptions: 0, carries: 1,
          rushingYards: 1, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 9, rating: 137.4, rushingAvg: 1
        },
        bigPlays: [
          '12 yard passing touchdown',
          '10 yard passing touchdown',
          '3 yard passing touchdown',
          '4 yard passing touchdown',
          '12 yard passing touchdown'
        ] },
      { week: 11, date: '2031-11-16', kickoff: null,
        opponent: 'Seattle Seahawks', home: true, conference: false,
        result: { teamScore: 14, opponentScore: 7 }, booster: null,
        stats: {
          completions: 28, attempts: 39, passingYards: 245,
          passingYac: 97, passingTd: 0, interceptions: 2, carries: 2,
          rushingYards: 2, rushingTd: 0, rushingLong: 1, sacks: 5,
          fumbles: 1, passingAvg: 8.8, rating: 66.7, rushingAvg: 1
        } },
      { week: 12, date: '2031-11-23', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 13, date: '2031-11-30', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 17 }, booster: null,
        stats: {
          completions: 33, attempts: 42, passingYards: 340,
          passingYac: 138, passingTd: 1, interceptions: 1, carries: 3,
          rushingYards: 2, rushingTd: 0, rushingLong: 4, sacks: 5,
          fumbles: 1, passingAvg: 10.3, rating: 98.4, rushingAvg: 0.7
        },
        bigPlays: [
          '4 yard passing touchdown'
        ] },
      { week: 14, date: '2031-12-07', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 10 }, booster: 'wager-for', line: -18.5,
        stats: {
          completions: 20, attempts: 27, passingYards: 223,
          passingYac: 50, passingTd: 3, interceptions: 0, carries: 2,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 11.2, rating: 135.3, rushingAvg: -1
        },
        bigPlays: [
          '15 yard passing touchdown',
          '13 yard passing touchdown',
          '15 yard passing touchdown'
        ] },
      { week: 15, date: '2031-12-14', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 21 }, booster: null,
        stats: {
          completions: 27, attempts: 35, passingYards: 274,
          passingYac: 62, passingTd: 2, interceptions: 0, carries: 3,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 10.1, rating: 118, rushingAvg: -1
        },
        bigPlays: [
          '10 yard passing touchdown',
          '6 yard game-winning passing touchdown'
        ] },
      { week: 16, date: '2031-12-21', kickoff: null,
        opponent: 'Baltimore Ravens', home: false, conference: false,
        result: { teamScore: 26, opponentScore: 16 }, booster: null,
        stats: {
          completions: 28, attempts: 37, passingYards: 272,
          passingYac: 107, passingTd: 1, interceptions: 0, carries: 3,
          rushingYards: 5, rushingTd: 0, rushingLong: 7, sacks: 0,
          fumbles: 0, passingAvg: 9.7, rating: 104.8, rushingAvg: 1.7
        },
        bigPlays: [
          '7 yard passing touchdown'
        ] },
      { week: 17, date: '2031-12-28', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 16 }, booster: null,
        stats: {
          completions: 30, attempts: 38, passingYards: 371,
          passingYac: 143, passingTd: 2, interceptions: 0, carries: 3,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 12.4, rating: 124.9, rushingAvg: -1
        },
        bigPlays: [
          '28 yard passing touchdown',
          '5 yard passing touchdown'
        ] },
      { week: 18, date: '2032-01-04', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 7 }, booster: null,
        stats: {
          completions: 28, attempts: 32, passingYards: 267,
          passingYac: 141, passingTd: 1, interceptions: 0, carries: 2,
          rushingYards: 7, rushingTd: 0, rushingLong: 5, sacks: 1,
          fumbles: 0, passingAvg: 9.5, rating: 111.8, rushingAvg: 3.5
        },
        bigPlays: [
          '28 yard passing touchdown'
        ] },
      { week: 20, date: '2032-01-17', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Indianapolis Colts', home: true, conference: false, playoff: true,
        result: { teamScore: 15, opponentScore: 10 }, booster: null,
        stats: {
          completions: 31, attempts: 37, passingYards: 295,
          passingYac: 150, passingTd: 1, interceptions: 0, carries: 3,
          rushingYards: 2, rushingTd: 0, rushingLong: 0, sacks: 4,
          fumbles: 1, passingAvg: 9.5, rating: 108.9, rushingAvg: 0.7
        },
        bigPlays: [
          '2 yard game-winning passing touchdown'
        ] },
      { week: 21, date: '2032-01-25', kickoff: null,
        name: 'AFC Championship',
        opponent: 'Kansas City Chiefs', home: true, conference: false, playoff: true,
        result: { teamScore: 10, opponentScore: 24 }, booster: null,
        stats: {
          completions: 21, attempts: 27, passingYards: 160,
          passingYac: 35, passingTd: 0, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 1, passingAvg: 7.6, rating: 91.4, rushingAvg: -1
        } },
    ],

    /* Sam Stogsdill — Arizona Cardinals, then Kansas City Chiefs */
    'sam-stogsdill': [
      { week:  1, date: '2031-09-07', kickoff: null,
        opponent: 'New York Jets', home: false, conference: false,
        result: { teamScore: 13, opponentScore: 49 }, booster: 'boost-2-0',
        stats: {
          carries: 3, rushingYards: 4, rushingTd: 0, rushingLong: 3,
          receptions: 6, receivingYards: 41, receivingYac: 8,
          receivingTd: 0, receivingLong: 17, targets: 9, fumbles: 0,
          rushingAvg: 1.3, receivingAvg: 6.8, totalYards: 45, totalTd: 0
        } },
      { week:  2, date: '2031-09-14', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false, division: true,
        result: { teamScore: 14, opponentScore: 33 }, booster: 'boost-1-5',
        stats: {
          carries: 9, rushingYards: 33, rushingTd: 0, rushingLong: 8,
          receptions: 5, receivingYards: 57, receivingYac: 41,
          receivingTd: 0, receivingLong: 28, targets: 5, fumbles: 0,
          rushingAvg: 3.7, receivingAvg: 11.4, totalYards: 90, totalTd: 0
        } },
      { week:  3, date: '2031-09-21', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false,
        result: { teamScore: 7, opponentScore: 37 }, booster: null,
        stats: {
          carries: 8, rushingYards: 41, rushingTd: 0, rushingLong: 22,
          receptions: 5, receivingYards: 69, receivingYac: 36,
          receivingTd: 1, receivingLong: 21, targets: 6, fumbles: 0,
          rushingAvg: 5.1, receivingAvg: 13.8, totalYards: 110, totalTd: 1
        },
        bigPlays: [
          '20 yard receiving touchdown'
        ] },
      { week:  4, date: '2031-09-28', kickoff: null,
        opponent: 'Houston Texans', home: false, conference: false,
        result: { teamScore: 21, opponentScore: 42 }, booster: 'boost-2-0',
        stats: {
          carries: 16, rushingYards: 97, rushingTd: 1, rushingLong: 28,
          receptions: 5, receivingYards: 101, receivingYac: 92,
          receivingTd: 0, receivingLong: 65, targets: 7, fumbles: 1,
          rushingAvg: 6.1, receivingAvg: 20.2, totalYards: 198, totalTd: 1
        },
        bigPlays: [
          '3 yard rushing touchdown'
        ] },
      { week:  5, date: '2031-10-05', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false,
        result: { teamScore: 14, opponentScore: 22 }, booster: null,
        stats: {
          carries: 19, rushingYards: 100, rushingTd: 2, rushingLong: 29,
          receptions: 2, receivingYards: 14, receivingYac: 8,
          receivingTd: 0, receivingLong: 8, targets: 3, fumbles: 0,
          rushingAvg: 5.3, receivingAvg: 7, totalYards: 114, totalTd: 2
        },
        bigPlays: [
          '12 yard rushing touchdown',
          '2 yard rushing touchdown'
        ] },
      { week:  6, date: '2031-10-12', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false,
        result: { teamScore: 18, opponentScore: 30 }, booster: null,
        stats: {
          carries: 12, rushingYards: 55, rushingTd: 0, rushingLong: 14,
          receptions: 5, receivingYards: 54, receivingYac: 28,
          receivingTd: 0, receivingLong: 20, targets: 7, fumbles: 1,
          rushingAvg: 4.6, receivingAvg: 10.8, totalYards: 109, totalTd: 0
        } },
      { week:  7, date: '2031-10-19', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 27, opponentScore: 21 }, booster: 'boost-2-5',
        stats: {
          carries: 22, rushingYards: 172, rushingTd: 3, rushingLong: 66,
          receptions: 2, receivingYards: 18, receivingYac: 6,
          receivingTd: 0, receivingLong: 13, targets: 2, fumbles: 0,
          rushingAvg: 7.8, receivingAvg: 9, totalYards: 190, totalTd: 3
        },
        bigPlays: [
          '66 yard rushing touchdown',
          '2 yard rushing touchdown',
          '3 yard rushing touchdown'
        ] },
      { week:  8, date: '2031-10-26', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  9, date: '2031-11-02', kickoff: null,
        opponent: 'Tampa Bay Buccaneers', home: true, conference: false,
        result: { teamScore: 32, opponentScore: 14 }, booster: null,
        stats: {
          carries: 21, rushingYards: 125, rushingTd: 1, rushingLong: 25,
          receptions: 2, receivingYards: 13, receivingYac: 4,
          receivingTd: 0, receivingLong: 7, targets: 2, fumbles: 0,
          rushingAvg: 6, receivingAvg: 6.5, totalYards: 138, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown'
        ] },
      { week: 10, date: '2031-11-09', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false,
        result: { teamScore: 20, opponentScore: 19 }, booster: null,
        stats: {
          carries: 10, rushingYards: 63, rushingTd: 0, rushingLong: 14,
          receptions: 4, receivingYards: 24, receivingYac: 9,
          receivingTd: 1, receivingLong: 9, targets: 6, fumbles: 0,
          rushingAvg: 6.3, receivingAvg: 6, totalYards: 87, totalTd: 1
        },
        bigPlays: [
          '4 yard receiving touchdown'
        ] },
      { week: 11, date: '2031-11-16', kickoff: null,
        opponent: 'New Orleans Saints', home: false, conference: false,
        result: { teamScore: 46, opponentScore: 3 }, booster: null,
        stats: {
          carries: 22, rushingYards: 114, rushingTd: 1, rushingLong: 29,
          receptions: 4, receivingYards: 34, receivingYac: 28,
          receivingTd: 1, receivingLong: 24, targets: 4, fumbles: 0,
          rushingAvg: 5.2, receivingAvg: 8.5, totalYards: 148, totalTd: 2
        },
        bigPlays: [
          '1 yard rushing touchdown',
          '4 yard receiving touchdown'
        ] },
      { week: 12, date: '2031-11-23', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 13 }, booster: null,
        stats: {
          carries: 29, rushingYards: 186, rushingTd: 2, rushingLong: 28,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 3, fumbles: 0,
          rushingAvg: 6.4, totalYards: 186, totalTd: 2
        },
        bigPlays: [
          '15 yard rushing touchdown',
          '1 yard rushing touchdown'
        ] },
      { week: 13, date: '2031-11-30', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false, overtime: true,
        result: { teamScore: 24, opponentScore: 30 }, booster: null,
        stats: {
          carries: 24, rushingYards: 164, rushingTd: 1, rushingLong: 37,
          receptions: 3, receivingYards: 29, receivingYac: 9,
          receivingTd: 0, receivingLong: 24, targets: 5, fumbles: 0,
          rushingAvg: 6.8, receivingAvg: 9.7, totalYards: 193, totalTd: 1
        },
        bigPlays: [
          '37 yard rushing touchdown'
        ] },
      { week: 14, date: '2031-12-07', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false, division: true,
        result: { teamScore: 45, opponentScore: 3 }, booster: null,
        stats: {
          carries: 24, rushingYards: 128, rushingTd: 2, rushingLong: 30,
          receptions: 6, receivingYards: 93, receivingYac: 50,
          receivingTd: 1, receivingLong: 25, targets: 7, fumbles: 0,
          rushingAvg: 5.3, receivingAvg: 15.5, totalYards: 221, totalTd: 3
        },
        bigPlays: [
          '25 yard receiving touchdown',
          '5 yard rushing touchdown',
          '1 yard rushing touchdown'
        ] },
      { week: 15, date: '2031-12-14', kickoff: null,
        opponent: 'Denver Broncos', home: false, conference: false, division: true, overtime: true,
        result: { teamScore: 19, opponentScore: 13 }, booster: null,
        stats: {
          carries: 19, rushingYards: 120, rushingTd: 1, rushingLong: 31,
          receptions: 2, receivingYards: 30, receivingYac: 5,
          receivingTd: 0, receivingLong: 27, targets: 3, fumbles: 0,
          rushingAvg: 6.3, receivingAvg: 15, totalYards: 150, totalTd: 1
        },
        bigPlays: [
          '3 yard rushing touchdown'
        ] },
      { week: 16, date: '2031-12-21', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false, division: true,
        result: { teamScore: 22, opponentScore: 14 }, booster: null,
        stats: {
          carries: 19, rushingYards: 120, rushingTd: 1, rushingLong: 27,
          receptions: 2, receivingYards: 22, receivingYac: 17,
          receivingTd: 0, receivingLong: 22, targets: 2, fumbles: 0,
          rushingAvg: 6.3, receivingAvg: 11, totalYards: 142, totalTd: 1
        },
        bigPlays: [
          '6 yard rushing touchdown'
        ] },
      { week: 17, date: '2031-12-28', kickoff: null,
        opponent: 'Atlanta Falcons', home: true, conference: false,
        result: { teamScore: 37, opponentScore: 16 }, booster: null,
        stats: {
          carries: 25, rushingYards: 147, rushingTd: 2, rushingLong: 17,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 1, fumbles: 1,
          rushingAvg: 5.9, totalYards: 147, totalTd: 2
        },
        bigPlays: [
          '1 yard rushing touchdown',
          '2 yard rushing touchdown'
        ] },
      { week: 18, date: '2032-01-04', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false, division: true,
        result: { teamScore: 19, opponentScore: 10 }, booster: null,
        stats: {
          carries: 24, rushingYards: 111, rushingTd: 0, rushingLong: 16,
          receptions: 2, receivingYards: 19, receivingYac: 12,
          receivingTd: 0, receivingLong: 16, targets: 4, fumbles: 0,
          rushingAvg: 4.6, receivingAvg: 9.5, totalYards: 130, totalTd: 0
        } },
      { week: 19, date: '2032-01-10', kickoff: null,
        name: 'AFC Wild Card',
        opponent: 'Buffalo Bills', home: true, conference: false, playoff: true,
        result: { teamScore: 38, opponentScore: 3 }, booster: 'wager-for', line: -16.5,
        stats: {
          carries: 27, rushingYards: 166, rushingTd: 2, rushingLong: 24,
          receptions: 1, receivingYards: 6, receivingYac: 2,
          receivingTd: 1, receivingLong: 6, targets: 4, fumbles: 0,
          rushingAvg: 6.1, receivingAvg: 6, totalYards: 172, totalTd: 3
        },
        bigPlays: [
          '6 yard receiving touchdown',
          '18 yard rushing touchdown',
          '2 yard rushing touchdown'
        ] },
      { week: 20, date: '2032-01-17', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Cleveland Browns', home: true, conference: false, playoff: true,
        result: { teamScore: 49, opponentScore: 17 }, booster: null,
        stats: {
          carries: 20, rushingYards: 141, rushingTd: 2, rushingLong: 31,
          receptions: 5, receivingYards: 40, receivingYac: 14,
          receivingTd: 1, receivingLong: 16, targets: 7, fumbles: 0,
          rushingAvg: 7.1, receivingAvg: 8, totalYards: 181, totalTd: 3
        },
        bigPlays: [
          '26 yard rushing touchdown',
          '8 yard receiving touchdown',
          '31 yard rushing touchdown'
        ] },
      { week: 21, date: '2032-01-25', kickoff: null,
        name: 'AFC Championship',
        opponent: 'New York Jets', home: false, conference: false, playoff: true,
        result: { teamScore: 24, opponentScore: 10 }, booster: 'wager-for', line: 0.5,
        stats: {
          carries: 23, rushingYards: 102, rushingTd: 1, rushingLong: 32,
          receptions: 8, receivingYards: 74, receivingYac: 46,
          receivingTd: 1, receivingLong: 16, targets: 9, fumbles: 0,
          rushingAvg: 4.4, receivingAvg: 9.3, totalYards: 176, totalTd: 2
        },
        bigPlays: [
          '3 yard rushing touchdown',
          '16 yard receiving touchdown'
        ] },
      { week: 22, date: '2032-02-08', kickoff: null,
        name: 'Super Bowl LXVI',
        opponent: 'Washington Commanders', home: false, conference: false, neutral: true, playoff: true,
        result: { teamScore: 14, opponentScore: 13 }, booster: null,
        stats: {
          carries: 17, rushingYards: 52, rushingTd: 0, rushingLong: 11,
          receptions: 6, receivingYards: 45, receivingYac: 20,
          receivingTd: 1, receivingLong: 16, targets: 8, fumbles: 0,
          rushingAvg: 3.1, receivingAvg: 7.5, totalYards: 97, totalTd: 1
        },
        bigPlays: [
          '11 yard receiving touchdown'
        ] },
    ],

    /* Jaykeb Stewart — Houston Texans */
    'jaykeb-stewart': [
      { week:  1, date: '2031-09-07', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false, overtime: true,
        result: { teamScore: 27, opponentScore: 24 }, booster: 'boost-1-5',
        stats: {
          completions: 28, attempts: 48, passingYards: 309,
          passingYac: 108, passingTd: 2, interceptions: 1, carries: 4,
          rushingYards: 34, rushingTd: 0, rushingLong: 19, sacks: 2,
          fumbles: 0, passingAvg: 11, rating: 82.7, rushingAvg: 8.5
        },
        bigPlays: [
          '5 yard passing touchdown',
          '6 yard passing touchdown'
        ] },
      { week:  2, date: '2031-09-14', kickoff: null,
        opponent: 'Denver Broncos', home: false, conference: false,
        result: { teamScore: 13, opponentScore: 10 }, booster: 'boost-1-5',
        stats: {
          completions: 26, attempts: 35, passingYards: 283,
          passingYac: 106, passingTd: 0, interceptions: 1, carries: 6,
          rushingYards: 17, rushingTd: 1, rushingLong: 8, sacks: 2,
          fumbles: 0, passingAvg: 10.9, rating: 85.8, rushingAvg: 2.8
        },
        bigPlays: [
          '5 yard rushing touchdown'
        ] },
      { week:  3, date: '2031-09-21', kickoff: null,
        opponent: 'Minnesota Vikings', home: true, conference: false,
        result: { teamScore: 21, opponentScore: 9 }, booster: 'boost-1-5',
        stats: {
          completions: 24, attempts: 27, passingYards: 290,
          passingYac: 112, passingTd: 2, interceptions: 0, carries: 8,
          rushingYards: 22, rushingTd: 0, rushingLong: 9, sacks: 0,
          fumbles: 0, passingAvg: 12.1, rating: 136.1, rushingAvg: 2.8
        },
        bigPlays: [
          '20 yard passing touchdown',
          '16 yard passing touchdown'
        ] },
      { week:  4, date: '2031-09-28', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false,
        result: { teamScore: 42, opponentScore: 21 }, booster: 'boost-1-5',
        stats: {
          completions: 30, attempts: 38, passingYards: 422,
          passingYac: 189, passingTd: 5, interceptions: 0, carries: 4,
          rushingYards: 14, rushingTd: 0, rushingLong: 6, sacks: 2,
          fumbles: 1, passingAvg: 14.1, rating: 152.5, rushingAvg: 3.5
        },
        bigPlays: [
          '4 yard passing touchdown',
          '10 yard passing touchdown',
          '72 yard passing touchdown',
          '3 yard passing touchdown',
          '13 yard passing touchdown'
        ] },
      { week:  5, date: '2031-10-05', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false,
        result: { teamScore: 47, opponentScore: 3 }, booster: null,
        stats: {
          completions: 28, attempts: 38, passingYards: 274,
          passingYac: 117, passingTd: 5, interceptions: 0, carries: 3,
          rushingYards: 37, rushingTd: 0, rushingLong: 17, sacks: 2,
          fumbles: 0, passingAvg: 9.8, rating: 133.1, rushingAvg: 12.3
        },
        bigPlays: [
          '3 yard passing touchdown',
          '16 yard passing touchdown',
          '8 yard passing touchdown',
          '6 yard passing touchdown',
          '7 yard passing touchdown'
        ] },
      { week:  6, date: '2031-10-12', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  7, date: '2031-10-19', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 21, opponentScore: 27 }, booster: null,
        stats: {
          completions: 29, attempts: 41, passingYards: 301,
          passingYac: 84, passingTd: 3, interceptions: 2, carries: 5,
          rushingYards: 60, rushingTd: 0, rushingLong: 25, sacks: 1,
          fumbles: 0, passingAvg: 10.4, rating: 95.7, rushingAvg: 12
        },
        bigPlays: [
          '12 yard passing touchdown',
          '2 yard passing touchdown',
          '14 yard passing touchdown'
        ] },
      { week:  8, date: '2031-10-26', kickoff: null,
        opponent: 'Tennessee Titans', home: false, conference: false, division: true,
        result: { teamScore: 15, opponentScore: 30 }, booster: null,
        stats: {
          completions: 35, attempts: 59, passingYards: 317,
          passingYac: 189, passingTd: 1, interceptions: 3, carries: 9,
          rushingYards: 33, rushingTd: 0, rushingLong: 12, sacks: 2,
          fumbles: 0, passingAvg: 9.1, rating: 58.4, rushingAvg: 3.7
        },
        bigPlays: [
          '1 yard passing touchdown'
        ] },
      { week:  9, date: '2031-11-02', kickoff: null,
        opponent: 'New York Jets', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 45 }, booster: null,
        stats: {
          completions: 24, attempts: 32, passingYards: 325,
          passingYac: 118, passingTd: 2, interceptions: 1, carries: 9,
          rushingYards: 43, rushingTd: 0, rushingLong: 10, sacks: 2,
          fumbles: 0, passingAvg: 13.5, rating: 114.7, rushingAvg: 4.8
        },
        bigPlays: [
          '62 yard passing touchdown',
          '7 yard passing touchdown'
        ] },
      { week: 10, date: '2031-11-09', kickoff: null,
        opponent: 'Detroit Lions', home: true, conference: false,
        result: { teamScore: 27, opponentScore: 13 }, booster: null,
        stats: {
          completions: 20, attempts: 24, passingYards: 177,
          passingYac: 73, passingTd: 1, interceptions: 1, carries: 12,
          rushingYards: 61, rushingTd: 0, rushingLong: 27, sacks: 1,
          fumbles: 0, passingAvg: 8.9, rating: 93.9, rushingAvg: 5.1
        },
        bigPlays: [
          '19 yard passing touchdown'
        ] },
      { week: 11, date: '2031-11-16', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false, division: true,
        result: { teamScore: 34, opponentScore: 28 }, booster: null,
        stats: {
          completions: 36, attempts: 46, passingYards: 308,
          passingYac: 118, passingTd: 4, interceptions: 0, carries: 7,
          rushingYards: 11, rushingTd: 0, rushingLong: 6, sacks: 1,
          fumbles: 0, passingAvg: 8.6, rating: 123.6, rushingAvg: 1.6
        },
        bigPlays: [
          '25 yard passing touchdown',
          '2 yard passing touchdown',
          '3 yard passing touchdown',
          '6 yard passing touchdown'
        ] },
      { week: 12, date: '2031-11-23', kickoff: null,
        opponent: 'Indianapolis Colts', home: false, conference: false, division: true,
        result: { teamScore: 18, opponentScore: 33 }, booster: null,
        stats: {
          completions: 28, attempts: 39, passingYards: 278,
          passingYac: 101, passingTd: 1, interceptions: 0, carries: 4,
          rushingYards: 11, rushingTd: 0, rushingLong: 5, sacks: 1,
          fumbles: 0, passingAvg: 9.9, rating: 100.2, rushingAvg: 2.8
        },
        bigPlays: [
          '1 yard passing touchdown'
        ] },
      { week: 13, date: '2031-11-30', kickoff: null,
        opponent: 'Chicago Bears', home: false, conference: false,
        result: { teamScore: 20, opponentScore: 17 }, booster: null,
        stats: {
          completions: 20, attempts: 27, passingYards: 204,
          passingYac: 75, passingTd: 1, interceptions: 0, carries: 7,
          rushingYards: 13, rushingTd: 0, rushingLong: 6, sacks: 1,
          fumbles: 0, passingAvg: 10.2, rating: 107.6, rushingAvg: 1.9
        },
        bigPlays: [
          '20 yard passing touchdown'
        ] },
      { week: 14, date: '2031-12-07', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false, division: true,
        result: { teamScore: 26, opponentScore: 10 }, booster: null,
        stats: {
          completions: 29, attempts: 32, passingYards: 317,
          passingYac: 101, passingTd: 1, interceptions: 0, carries: 7,
          rushingYards: 2, rushingTd: 0, rushingLong: 3, sacks: 1,
          fumbles: 0, passingAvg: 10.9, rating: 118.4, rushingAvg: 0.3
        },
        bigPlays: [
          '24 yard passing touchdown'
        ] },
      { week: 15, date: '2031-12-14', kickoff: null,
        opponent: 'Los Angeles Chargers', home: true, conference: false,
        result: { teamScore: 37, opponentScore: 16 }, booster: null,
        stats: {
          completions: 29, attempts: 33, passingYards: 320,
          passingYac: 107, passingTd: 2, interceptions: 0, carries: 4,
          rushingYards: -1, rushingTd: 0, rushingLong: 2, sacks: 0,
          fumbles: 0, passingAvg: 11, rating: 127.3, rushingAvg: -0.2
        },
        bigPlays: [
          '2 yard passing touchdown',
          '10 yard passing touchdown'
        ] },
      { week: 16, date: '2031-12-21', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false, division: true,
        result: { teamScore: 16, opponentScore: 23 }, booster: null,
        stats: {
          completions: 16, attempts: 23, passingYards: 170,
          passingYac: 81, passingTd: 0, interceptions: 0, carries: 6,
          rushingYards: 29, rushingTd: 0, rushingLong: 12, sacks: 3,
          fumbles: 0, passingAvg: 10.6, rating: 90.9, rushingAvg: 4.8
        } },
      { week: 17, date: '2031-12-28', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: true, conference: false, division: true,
        result: { teamScore: 33, opponentScore: 12 }, booster: null,
        stats: {
          completions: 29, attempts: 35, passingYards: 342,
          passingYac: 118, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 17, rushingTd: 0, rushingLong: 16, sacks: 2,
          fumbles: 0, passingAvg: 11.8, rating: 126.4, rushingAvg: 8.5
        },
        bigPlays: [
          '2 yard passing touchdown',
          '9 yard passing touchdown'
        ] },
      { week: 18, date: '2032-01-04', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 17, opponentScore: 20 }, booster: null,
        stats: {
          completions: 22, attempts: 29, passingYards: 242,
          passingYac: 75, passingTd: 2, interceptions: 1, carries: 5,
          rushingYards: 17, rushingTd: 0, rushingLong: 6, sacks: 0,
          fumbles: 0, passingAvg: 11, rating: 108.7, rushingAvg: 3.4
        },
        bigPlays: [
          '5 yard passing touchdown',
          '5 yard passing touchdown'
        ] },
      { week: 19, date: '2032-01-10', kickoff: null,
        name: 'AFC Wild Card',
        opponent: 'Indianapolis Colts', home: true, conference: false, playoff: true,
        result: { teamScore: 21, opponentScore: 24 }, booster: null,
        stats: {
          completions: 30, attempts: 38, passingYards: 361,
          passingYac: 128, passingTd: 3, interceptions: 0, carries: 2,
          rushingYards: 19, rushingTd: 0, rushingLong: 15, sacks: 0,
          fumbles: 0, passingAvg: 12, rating: 132.6, rushingAvg: 9.5
        },
        bigPlays: [
          '4 yard passing touchdown',
          '18 yard passing touchdown',
          '47 yard passing touchdown'
        ] },
    ],
  }
};
