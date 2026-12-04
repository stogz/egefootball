/* ==========================================================================
   EGE Football — the 2032 season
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

EGE.stats[2032] = {
  season: 2032,
  level: 'NFL',

  /* Weeks the NFL Sim tab stored, written in here, and when each was
     saved: a stored week saved after this replaces the file's. */
  stored: {
    1: '2026-11-30T05:12:13.066Z',
    2: '2026-11-30T16:17:23.986Z',
    3: '2026-12-01T03:50:24.389Z',
    4: '2026-12-01T03:56:25.138Z',
    5: '2026-12-01T05:31:50.897Z',
    6: '2026-12-01T05:45:39.041Z',
    7: '2026-12-01T16:59:07.501Z',
    8: '2026-12-01T23:38:42.779Z',
    9: '2026-12-02T02:57:02.491Z',
    10: '2026-12-02T03:48:53.935Z',
    11: '2026-12-02T17:57:27.951Z',
    12: '2026-12-02T18:14:02.649Z',
    13: '2026-12-02T18:55:40.653Z',
    14: '2026-12-02T22:29:23.754Z',
    15: '2026-12-03T04:19:02.512Z',
    16: '2026-12-03T04:37:39.197Z',
    17: '2026-12-03T15:48:00.849Z',
    18: '2026-12-03T16:23:49.420Z',
    19: '2026-12-03T16:50:11.063Z',
    20: '2026-12-04T02:23:20.250Z',
    21: '2026-12-04T03:14:28.070Z',
    22: '2026-12-04T03:20:28.554Z'
  },

  /* The six traded in the NFL sim: from `week` on his games are the
     games of `to`, his team then, and the ones before it are as he
     played them. */
  trades: {
    'andrew-parr': [
      { week: 1, from: 'newYorkJets', to: 'kansasCity' }
    ]
  },

  games: {

    /* Andrew Parr — Kansas City Chiefs */
    'andrew-parr': [
      { week:  1, date: '2032-09-12', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 22 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 32, receivingYac: 2,
          receivingTd: 0, receivingLong: 13, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.4, totalYards: 32, totalTd: 0
        } },
      { week:  2, date: '2032-09-19', kickoff: null,
        opponent: 'Houston Texans', home: false, conference: false,
        result: { teamScore: 20, opponentScore: 13 }, booster: 'boost-2-0',
        stats: {
          receptions: 5, receivingYards: 43, receivingYac: 7,
          receivingTd: 1, receivingLong: 15, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8.6, totalYards: 43, totalTd: 1
        },
        bigPlays: [
          '13 yard receiving touchdown'
        ] },
      { week:  3, date: '2032-09-26', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 42, opponentScore: 17 }, booster: 'boost-2-0',
        stats: {
          receptions: 7, receivingYards: 89, receivingYac: 10,
          receivingTd: 2, receivingLong: 19, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12.7, totalYards: 89, totalTd: 2
        },
        bigPlays: [
          '16 yard receiving touchdown',
          '10 yard receiving touchdown'
        ] },
      { week:  4, date: '2032-10-03', kickoff: null,
        opponent: 'Seattle Seahawks', home: false, conference: false,
        result: { teamScore: 14, opponentScore: 12 }, booster: 'wager-for', line: -2.5,
        stats: {
          receptions: 3, receivingYards: 35, receivingYac: 12,
          receivingTd: 0, receivingLong: 20, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.7, totalYards: 35, totalTd: 0
        } },
      { week:  5, date: '2032-10-10', kickoff: null,
        opponent: 'Baltimore Ravens', home: false, conference: false,
        result: { teamScore: 45, opponentScore: 19 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 33, receivingYac: 7,
          receivingTd: 0, receivingLong: 17, targets: 6, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8.3, totalYards: 33, totalTd: 0
        } },
      { week:  6, date: '2032-10-17', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 49, receivingYac: 6,
          receivingTd: 2, receivingLong: 19, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.8, totalYards: 49, totalTd: 2
        },
        bigPlays: [
          '16 yard receiving touchdown',
          '10 yard receiving touchdown'
        ] },
      { week:  7, date: '2032-10-24', kickoff: null,
        opponent: 'New York Jets', home: true, conference: false,
        result: { teamScore: 43, opponentScore: 6 }, booster: 'boost-2-5',
        stats: {
          receptions: 7, receivingYards: 76, receivingYac: 20,
          receivingTd: 1, receivingLong: 21, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 10.9, totalYards: 76, totalTd: 1
        },
        bigPlays: [
          '18 yard receiving touchdown'
        ] },
      { week:  8, date: '2032-10-31', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 23, opponentScore: 36 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 16, receivingYac: 9,
          receivingTd: 0, receivingLong: 6, targets: 4, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 5.3, totalYards: 16, totalTd: 0
        } },
      { week:  9, date: '2032-11-07', kickoff: null,
        opponent: 'Denver Broncos', home: false, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 28 }, booster: 'boost-2-0',
        stats: {
          receptions: 5, receivingYards: 60, receivingYac: 18,
          receivingTd: 0, receivingLong: 23, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12, totalYards: 60, totalTd: 0
        } },
      { week: 10, date: '2032-11-14', kickoff: null,
        opponent: 'San Francisco 49ers', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 19, receivingYac: 13,
          receivingTd: 0, receivingLong: 15, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.3, totalYards: 19, totalTd: 0
        } },
      { week: 11, date: '2032-11-21', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false,
        result: { teamScore: 56, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 78, receivingYac: 9,
          receivingTd: 1, receivingLong: 16, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.1, totalYards: 78, totalTd: 1
        },
        bigPlays: [
          '3 yard receiving touchdown'
        ] },
      { week: 12, date: '2032-11-28', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 10, opponentScore: 33 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 46, receivingYac: 14,
          receivingTd: 0, receivingLong: 21, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.7, totalYards: 46, totalTd: 0
        } },
      { week: 13, date: '2032-12-05', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 14, date: '2032-12-12', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false,
        result: { teamScore: 38, opponentScore: 33 }, booster: 'wager-for', line: -2.5,
        stats: {
          receptions: 8, receivingYards: 74, receivingYac: 16,
          receivingTd: 0, receivingLong: 26, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.3, totalYards: 74, totalTd: 0
        } },
      { week: 15, date: '2032-12-19', kickoff: null,
        opponent: 'Los Angeles Chargers', home: true, conference: false, division: true,
        result: { teamScore: 14, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 37, receivingYac: 8,
          receivingTd: 0, receivingLong: 15, targets: 6, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.4, totalYards: 37, totalTd: 0
        } },
      { week: 16, date: '2032-12-26', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 38, receivingYac: 10,
          receivingTd: 0, receivingLong: 17, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12.7, totalYards: 38, totalTd: 0
        } },
      { week: 17, date: '2033-01-02', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false, division: true,
        result: { teamScore: 25, opponentScore: 23 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 59, receivingYac: 13,
          receivingTd: 1, receivingLong: 15, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.8, totalYards: 59, totalTd: 1
        },
        bigPlays: [
          '11 yard receiving touchdown'
        ] },
      { week: 18, date: '2033-01-09', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 12 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 87, receivingYac: 17,
          receivingTd: 0, receivingLong: 21, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.7, totalYards: 87, totalTd: 0
        } },
      { week: 19, date: '2033-01-15', kickoff: null,
        name: 'AFC Wild Card',
        opponent: 'Tennessee Titans', home: true, conference: false, playoff: true,
        result: { teamScore: 37, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 39, receivingYac: 14,
          receivingTd: 0, receivingLong: 24, targets: 3, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 13, totalYards: 39, totalTd: 0
        } },
      { week: 20, date: '2033-01-22', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Houston Texans', home: true, conference: false, playoff: true,
        result: { teamScore: 29, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 32, receivingYac: 10,
          receivingTd: 0, receivingLong: 14, targets: 4, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 10.7, totalYards: 32, totalTd: 0
        } },
      { week: 21, date: '2033-01-30', kickoff: null,
        name: 'AFC Championship',
        opponent: 'Los Angeles Chargers', home: true, conference: false, playoff: true,
        result: { teamScore: 30, opponentScore: 6 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 31, receivingYac: 1,
          receivingTd: 1, receivingLong: 12, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 5.2, totalYards: 31, totalTd: 1
        },
        bigPlays: [
          '4 yard receiving touchdown'
        ] },
      { week: 22, date: '2033-02-13', kickoff: null,
        name: 'Super Bowl LXVII',
        opponent: 'Carolina Panthers', home: false, conference: false, neutral: true, playoff: true,
        result: { teamScore: 26, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 49, receivingYac: 13,
          receivingTd: 0, receivingLong: 19, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12.3, totalYards: 49, totalTd: 0
        } },
    ],

    /* Cooper Clark — New York Giants */
    'cooper-clark': [
      { week:  1, date: '2032-09-12', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false,
        result: { teamScore: 16, opponentScore: 21 }, booster: null,
        stats: {
          carries: 8, rushingYards: 42, rushingTd: 1, rushingLong: 9,
          receptions: 4, receivingYards: 30, receivingYac: 15,
          receivingTd: 0, receivingLong: 11, targets: 5, fumbles: 1,
          rushingAvg: 5.3, receivingAvg: 7.5, totalYards: 72, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown'
        ] },
      { week:  2, date: '2032-09-19', kickoff: null,
        opponent: 'New Orleans Saints', home: true, conference: false,
        result: { teamScore: 28, opponentScore: 10 }, booster: null,
        stats: {
          carries: 16, rushingYards: 44, rushingTd: 0, rushingLong: 11,
          receptions: 7, receivingYards: 88, receivingYac: 25,
          receivingTd: 0, receivingLong: 36, targets: 7, fumbles: 0,
          rushingAvg: 2.8, receivingAvg: 12.6, totalYards: 132, totalTd: 0
        } },
      { week:  3, date: '2032-09-26', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false,
        result: { teamScore: 51, opponentScore: 10 }, booster: null,
        stats: {
          carries: 19, rushingYards: 132, rushingTd: 0, rushingLong: 17,
          receptions: 7, receivingYards: 120, receivingYac: 19,
          receivingTd: 2, receivingLong: 36, targets: 8, fumbles: 0,
          rushingAvg: 6.9, receivingAvg: 17.1, totalYards: 252, totalTd: 2
        },
        bigPlays: [
          '14 yard receiving touchdown',
          '9 yard receiving touchdown'
        ] },
      { week:  4, date: '2032-10-03', kickoff: null,
        opponent: 'New York Jets', home: false, conference: false, overtime: true,
        result: { teamScore: 33, opponentScore: 27 }, booster: 'boost-2-5',
        stats: {
          carries: 15, rushingYards: 63, rushingTd: 2, rushingLong: 12,
          receptions: 6, receivingYards: 28, receivingYac: 14,
          receivingTd: 0, receivingLong: 8, targets: 6, fumbles: 0,
          rushingAvg: 4.2, receivingAvg: 4.7, totalYards: 91, totalTd: 2
        },
        bigPlays: [
          '5 yard rushing touchdown',
          '4 yard game-winning rushing touchdown'
        ] },
      { week:  5, date: '2032-10-10', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 15, opponentScore: 3 }, booster: null,
        stats: {
          carries: 23, rushingYards: 181, rushingTd: 1, rushingLong: 20,
          receptions: 3, receivingYards: 15, receivingYac: 4,
          receivingTd: 0, receivingLong: 9, targets: 4, fumbles: 0,
          rushingAvg: 7.9, receivingAvg: 5, totalYards: 196, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown'
        ] },
      { week:  6, date: '2032-10-17', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false,
        result: { teamScore: 33, opponentScore: 22 }, booster: null,
        stats: {
          carries: 19, rushingYards: 72, rushingTd: 0, rushingLong: 12,
          receptions: 5, receivingYards: 26, receivingYac: 16,
          receivingTd: 1, receivingLong: 15, targets: 5, fumbles: 0,
          rushingAvg: 3.8, receivingAvg: 5.2, totalYards: 98, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown'
        ] },
      { week:  7, date: '2032-10-24', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false, overtime: true,
        result: { teamScore: 24, opponentScore: 30 }, booster: null,
        stats: {
          carries: 11, rushingYards: 70, rushingTd: 1, rushingLong: 22,
          receptions: 4, receivingYards: 12, receivingYac: 9,
          receivingTd: 0, receivingLong: 5, targets: 10, fumbles: 0,
          rushingAvg: 6.4, receivingAvg: 3, totalYards: 82, totalTd: 1
        },
        bigPlays: [
          '2 yard rushing touchdown'
        ] },
      { week:  8, date: '2032-10-31', kickoff: null,
        opponent: 'Tampa Bay Buccaneers', home: false, conference: false,
        result: { teamScore: 37, opponentScore: 26 }, booster: null,
        stats: {
          carries: 18, rushingYards: 97, rushingTd: 1, rushingLong: 30,
          receptions: 5, receivingYards: 42, receivingYac: 17,
          receivingTd: 1, receivingLong: 16, targets: 6, fumbles: 0,
          rushingAvg: 5.4, receivingAvg: 8.4, totalYards: 139, totalTd: 2
        },
        bigPlays: [
          '6 yard receiving touchdown',
          '4 yard rushing touchdown'
        ] },
      { week:  9, date: '2032-11-07', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 42, opponentScore: 19 }, booster: null,
        stats: {
          carries: 26, rushingYards: 175, rushingTd: 1, rushingLong: 37,
          receptions: 4, receivingYards: 41, receivingYac: 33,
          receivingTd: 1, receivingLong: 19, targets: 4, fumbles: 0,
          rushingAvg: 6.7, receivingAvg: 10.3, totalYards: 216, totalTd: 2
        },
        bigPlays: [
          '2 yard rushing touchdown',
          '4 yard receiving touchdown'
        ] },
      { week: 10, date: '2032-11-14', kickoff: null,
        opponent: 'Carolina Panthers', home: true, conference: false, hurt: { injury: 'Hamstring', weeks: 2 },
        result: { teamScore: 19, opponentScore: 23 }, booster: null,
        stats: {
          carries: 8, rushingYards: 14, rushingTd: 0, rushingLong: 6,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          rushingAvg: 1.8, totalYards: 14, totalTd: 0
        } },
      { week: 11, date: '2032-11-21', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 12, date: '2032-11-28', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true, injured: true, injury: 'Hamstring', health: 80,
        result: { teamScore: 28, opponentScore: 14 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week: 13, date: '2032-12-05', kickoff: null,
        opponent: 'Atlanta Falcons', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 13 }, booster: null,
        stats: {
          carries: 25, rushingYards: 159, rushingTd: 1, rushingLong: 19,
          receptions: 3, receivingYards: 15, receivingYac: 1,
          receivingTd: 1, receivingLong: 6, targets: 4, fumbles: 0,
          rushingAvg: 6.4, receivingAvg: 5, totalYards: 174, totalTd: 2
        },
        bigPlays: [
          '9 yard rushing touchdown',
          '4 yard receiving touchdown'
        ] },
      { week: 14, date: '2032-12-12', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 31, opponentScore: 30 }, booster: null,
        stats: {
          carries: 13, rushingYards: 47, rushingTd: 1, rushingLong: 15,
          receptions: 10, receivingYards: 78, receivingYac: 34,
          receivingTd: 1, receivingLong: 14, targets: 13, fumbles: 1,
          rushingAvg: 3.6, receivingAvg: 7.8, totalYards: 125, totalTd: 2
        },
        bigPlays: [
          '7 yard receiving touchdown',
          '6 yard rushing touchdown'
        ] },
      { week: 15, date: '2032-12-19', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false,
        result: { teamScore: 13, opponentScore: 6 }, booster: null,
        stats: {
          carries: 16, rushingYards: 96, rushingTd: 1, rushingLong: 30,
          receptions: 1, receivingYards: 3, receivingYac: 2,
          receivingTd: 0, receivingLong: 3, targets: 3, fumbles: 0,
          rushingAvg: 6, receivingAvg: 3, totalYards: 99, totalTd: 1
        },
        bigPlays: [
          '2 yard game-winning rushing touchdown'
        ] },
      { week: 16, date: '2032-12-26', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true, overtime: true,
        result: { teamScore: 36, opponentScore: 30 }, booster: 'boost-1-5',
        stats: {
          carries: 14, rushingYards: 92, rushingTd: 1, rushingLong: 18,
          receptions: 2, receivingYards: 8, receivingYac: 2,
          receivingTd: 0, receivingLong: 7, targets: 4, fumbles: 0,
          rushingAvg: 6.6, receivingAvg: 4, totalYards: 100, totalTd: 1
        },
        bigPlays: [
          '3 yard rushing touchdown'
        ] },
      { week: 17, date: '2033-01-02', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 10 }, booster: 'boost-1-5',
        stats: {
          carries: 19, rushingYards: 110, rushingTd: 1, rushingLong: 19,
          receptions: 4, receivingYards: 51, receivingYac: 43,
          receivingTd: 0, receivingLong: 22, targets: 4, fumbles: 2,
          rushingAvg: 5.8, receivingAvg: 12.8, totalYards: 161, totalTd: 1
        },
        bigPlays: [
          '11 yard rushing touchdown'
        ] },
      { week: 18, date: '2033-01-09', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 36, opponentScore: 16 }, booster: 'boost-1-5',
        stats: {
          carries: 32, rushingYards: 143, rushingTd: 0, rushingLong: 17,
          receptions: 2, receivingYards: 7, receivingYac: 1,
          receivingTd: 0, receivingLong: 6, targets: 3, fumbles: 0,
          rushingAvg: 4.5, receivingAvg: 3.5, totalYards: 150, totalTd: 0
        } },
      { week: 20, date: '2033-01-22', kickoff: null,
        name: 'NFC Divisional Round',
        opponent: 'Carolina Panthers', home: true, conference: false, playoff: true,
        result: { teamScore: 25, opponentScore: 35 }, booster: null,
        stats: {
          carries: 12, rushingYards: 59, rushingTd: 0, rushingLong: 18,
          receptions: 5, receivingYards: 41, receivingYac: 16,
          receivingTd: 0, receivingLong: 24, targets: 5, fumbles: 1,
          rushingAvg: 4.9, receivingAvg: 8.2, totalYards: 100, totalTd: 0
        } },
    ],

    /* Paxon Hatch — New York Giants */
    'paxon-hatch': [
      { week:  1, date: '2032-09-12', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false,
        result: { teamScore: 16, opponentScore: 21 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 50, receivingYac: 16,
          receivingTd: 0, receivingLong: 18, targets: 6, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 16.7, totalYards: 50, totalTd: 0
        } },
      { week:  2, date: '2032-09-19', kickoff: null,
        opponent: 'New Orleans Saints', home: true, conference: false,
        result: { teamScore: 28, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 119, receivingYac: 65,
          receivingTd: 2, receivingLong: 40, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 13.2, totalYards: 119, totalTd: 2
        },
        bigPlays: [
          '40 yard receiving touchdown',
          '20 yard receiving touchdown'
        ] },
      { week:  3, date: '2032-09-26', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false,
        result: { teamScore: 51, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 103, receivingYac: 26,
          receivingTd: 2, receivingLong: 23, targets: 12, carries: 1,
          rushingYards: 2, rushingTd: 0, rushingLong: 2, fumbles: 0,
          rushingAvg: 2, receivingAvg: 11.4, totalYards: 105, totalTd: 2
        },
        bigPlays: [
          '23 yard receiving touchdown',
          '12 yard receiving touchdown'
        ] },
      { week:  4, date: '2032-10-03', kickoff: null,
        opponent: 'New York Jets', home: false, conference: false, overtime: true,
        result: { teamScore: 33, opponentScore: 27 }, booster: 'boost-2-0',
        stats: {
          receptions: 9, receivingYards: 153, receivingYac: 60,
          receivingTd: 0, receivingLong: 43, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 17, totalYards: 153, totalTd: 0
        } },
      { week:  5, date: '2032-10-10', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 15, opponentScore: 3 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 32, receivingYac: 15,
          receivingTd: 0, receivingLong: 15, targets: 5, carries: 1,
          rushingYards: 9, rushingTd: 0, rushingLong: 9, fumbles: 0,
          rushingAvg: 9, receivingAvg: 8, totalYards: 41, totalTd: 0
        } },
      { week:  6, date: '2032-10-17', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false,
        result: { teamScore: 33, opponentScore: 22 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 109, receivingYac: 38,
          receivingTd: 1, receivingLong: 30, targets: 11, carries: 1,
          rushingYards: 3, rushingTd: 0, rushingLong: 3, fumbles: 1,
          rushingAvg: 3, receivingAvg: 13.6, totalYards: 112, totalTd: 1
        },
        bigPlays: [
          '20 yard receiving touchdown'
        ] },
      { week:  7, date: '2032-10-24', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false, overtime: true,
        result: { teamScore: 24, opponentScore: 30 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 201, receivingYac: 149,
          receivingTd: 1, receivingLong: 53, targets: 14, carries: 2,
          rushingYards: 14, rushingTd: 0, rushingLong: 9, fumbles: 0,
          rushingAvg: 7, receivingAvg: 25.1, totalYards: 215, totalTd: 1
        },
        bigPlays: [
          '30 yard receiving touchdown'
        ] },
      { week:  8, date: '2032-10-31', kickoff: null,
        opponent: 'Tampa Bay Buccaneers', home: false, conference: false,
        result: { teamScore: 37, opponentScore: 26 }, booster: null,
        stats: {
          receptions: 10, receivingYards: 111, receivingYac: 40,
          receivingTd: 1, receivingLong: 23, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.1, totalYards: 111, totalTd: 1
        },
        bigPlays: [
          '7 yard receiving touchdown'
        ] },
      { week:  9, date: '2032-11-07', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 42, opponentScore: 19 }, booster: 'boost-2-0',
        stats: {
          receptions: 6, receivingYards: 111, receivingYac: 32,
          receivingTd: 1, receivingLong: 31, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 18.5, totalYards: 111, totalTd: 1
        },
        bigPlays: [
          '8 yard receiving touchdown'
        ] },
      { week: 10, date: '2032-11-14', kickoff: null,
        opponent: 'Carolina Panthers', home: true, conference: false,
        result: { teamScore: 19, opponentScore: 23 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 116, receivingYac: 39,
          receivingTd: 0, receivingLong: 43, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.5, totalYards: 116, totalTd: 0
        } },
      { week: 11, date: '2032-11-21', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 12, date: '2032-11-28', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 12, receivingYards: 142, receivingYac: 65,
          receivingTd: 0, receivingLong: 27, targets: 13, carries: 1,
          rushingYards: 18, rushingTd: 0, rushingLong: 18, fumbles: 0,
          rushingAvg: 18, receivingAvg: 11.8, totalYards: 160, totalTd: 0
        } },
      { week: 13, date: '2032-12-05', kickoff: null,
        opponent: 'Atlanta Falcons', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 98, receivingYac: 25,
          receivingTd: 1, receivingLong: 23, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12.3, totalYards: 98, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown'
        ] },
      { week: 14, date: '2032-12-12', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 31, opponentScore: 30 }, booster: null,
        stats: {
          receptions: 12, receivingYards: 160, receivingYac: 45,
          receivingTd: 0, receivingLong: 41, targets: 14, carries: 3,
          rushingYards: 22, rushingTd: 0, rushingLong: 16, fumbles: 0,
          rushingAvg: 7.3, receivingAvg: 13.3, totalYards: 182, totalTd: 0
        } },
      { week: 15, date: '2032-12-19', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false,
        result: { teamScore: 13, opponentScore: 6 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 127, receivingYac: 42,
          receivingTd: 0, receivingLong: 44, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 18.1, totalYards: 127, totalTd: 0
        } },
      { week: 16, date: '2032-12-26', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true, overtime: true,
        result: { teamScore: 36, opponentScore: 30 }, booster: 'boost-2-5',
        stats: {
          receptions: 12, receivingYards: 241, receivingYac: 143,
          receivingTd: 1, receivingLong: 53, targets: 12, carries: 1,
          rushingYards: 9, rushingTd: 0, rushingLong: 9, fumbles: 0,
          rushingAvg: 9, receivingAvg: 20.1, totalYards: 250, totalTd: 1
        },
        bigPlays: [
          '23 yard game-winning receiving touchdown'
        ] },
      { week: 17, date: '2033-01-02', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 10 }, booster: 'boost-2-5',
        stats: {
          receptions: 11, receivingYards: 157, receivingYac: 55,
          receivingTd: 3, receivingLong: 21, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.3, totalYards: 157, totalTd: 3
        },
        bigPlays: [
          '14 yard receiving touchdown',
          '18 yard receiving touchdown',
          '9 yard receiving touchdown'
        ] },
      { week: 18, date: '2033-01-09', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 36, opponentScore: 16 }, booster: 'boost-2-0',
        stats: {
          receptions: 8, receivingYards: 182, receivingYac: 39,
          receivingTd: 2, receivingLong: 49, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 22.8, totalYards: 182, totalTd: 2
        },
        bigPlays: [
          '27 yard receiving touchdown',
          '38 yard receiving touchdown'
        ] },
      { week: 20, date: '2033-01-22', kickoff: null,
        name: 'NFC Divisional Round',
        opponent: 'Carolina Panthers', home: true, conference: false, playoff: true,
        result: { teamScore: 25, opponentScore: 35 }, booster: null,
        stats: {
          receptions: 11, receivingYards: 120, receivingYac: 29,
          receivingTd: 3, receivingLong: 23, targets: 15, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 10.9, totalYards: 120, totalTd: 3
        },
        bigPlays: [
          '10 yard receiving touchdown',
          '2 yard receiving touchdown',
          '6 yard receiving touchdown'
        ] },
    ],

    /* Isaac Vitel — New York Jets */
    'isaac-vitel': [
      { week:  1, date: '2032-09-12', kickoff: null,
        opponent: 'Tennessee Titans', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 28 }, booster: 'boost-1-5',
        stats: {
          completions: 29, attempts: 46, passingYards: 327,
          passingYac: 121, passingTd: 2, interceptions: 2, carries: 2,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 11.3, rating: 80.6, rushingAvg: -0.5
        },
        bigPlays: [
          '5 yard passing touchdown',
          '23 yard passing touchdown'
        ] },
      { week:  2, date: '2032-09-19', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false,
        result: { teamScore: 33, opponentScore: 41 }, booster: null,
        stats: {
          completions: 24, attempts: 44, passingYards: 269,
          passingYac: 91, passingTd: 2, interceptions: 1, carries: 1,
          rushingYards: 8, rushingTd: 0, rushingLong: 8, sacks: 4,
          fumbles: 0, passingAvg: 11.2, rating: 78.7, rushingAvg: 8
        },
        bigPlays: [
          '2 yard passing touchdown',
          '18 yard passing touchdown'
        ] },
      { week:  3, date: '2032-09-26', kickoff: null,
        opponent: 'Houston Texans', home: false, conference: false,
        result: { teamScore: 23, opponentScore: 41 }, booster: 'boost-1-5',
        stats: {
          completions: 25, attempts: 37, passingYards: 273,
          passingYac: 93, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 6, rushingTd: 0, rushingLong: 4, sacks: 1,
          fumbles: 1, passingAvg: 10.9, rating: 107.2, rushingAvg: 3
        },
        bigPlays: [
          '5 yard passing touchdown',
          '34 yard passing touchdown'
        ] },
      { week:  4, date: '2032-10-03', kickoff: null,
        opponent: 'New York Giants', home: true, conference: false, overtime: true,
        result: { teamScore: 27, opponentScore: 33 }, booster: 'boost-1-5',
        stats: {
          completions: 27, attempts: 41, passingYards: 360,
          passingYac: 126, passingTd: 3, interceptions: 1, carries: 3,
          rushingYards: 0, rushingTd: 0, rushingLong: 1, sacks: 1,
          fumbles: 1, passingAvg: 13.3, rating: 107.8, rushingAvg: 0
        },
        bigPlays: [
          '33 yard passing touchdown',
          '5 yard passing touchdown',
          '34 yard passing touchdown'
        ] },
      { week:  5, date: '2032-10-10', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  6, date: '2032-10-17', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false,
        result: { teamScore: 22, opponentScore: 3 }, booster: 'boost-2-0',
        stats: {
          completions: 25, attempts: 35, passingYards: 238,
          passingYac: 88, passingTd: 1, interceptions: 0, carries: 1,
          rushingYards: 8, rushingTd: 0, rushingLong: 8, sacks: 2,
          fumbles: 0, passingAvg: 9.5, rating: 99.5, rushingAvg: 8
        },
        bigPlays: [
          '2 yard passing touchdown'
        ] },
      { week:  7, date: '2032-10-24', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 6, opponentScore: 43 }, booster: 'boost-2-0',
        stats: {
          completions: 27, attempts: 48, passingYards: 248,
          passingYac: 104, passingTd: 0, interceptions: 2, carries: 2,
          rushingYards: 0, rushingTd: 0, rushingLong: 1, sacks: 4,
          fumbles: 0, passingAvg: 9.2, rating: 53.1, rushingAvg: 0
        } },
      { week:  8, date: '2032-10-31', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false, division: true,
        result: { teamScore: 12, opponentScore: 10 }, booster: null,
        stats: {
          completions: 28, attempts: 36, passingYards: 325,
          passingYac: 128, passingTd: 0, interceptions: 1, carries: 6,
          rushingYards: 2, rushingTd: 0, rushingLong: 3, sacks: 4,
          fumbles: 0, passingAvg: 11.6, rating: 92.7, rushingAvg: 0.3
        } },
      { week:  9, date: '2032-11-07', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 14 }, booster: null,
        stats: {
          completions: 27, attempts: 30, passingYards: 292,
          passingYac: 132, passingTd: 2, interceptions: 1, carries: 3,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 1, passingAvg: 10.8, rating: 115.6, rushingAvg: -1
        },
        bigPlays: [
          '3 yard passing touchdown',
          '4 yard passing touchdown'
        ] },
      { week: 10, date: '2032-11-14', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false, division: true,
        result: { teamScore: 20, opponentScore: 13 }, booster: null,
        stats: {
          completions: 25, attempts: 37, passingYards: 260,
          passingYac: 104, passingTd: 1, interceptions: 0, carries: 4,
          rushingYards: 0, rushingTd: 0, rushingLong: 3, sacks: 1,
          fumbles: 0, passingAvg: 10.4, rating: 96.7, rushingAvg: 0
        },
        bigPlays: [
          '1 yard game-winning passing touchdown'
        ] },
      { week: 11, date: '2032-11-21', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 34, opponentScore: 24 }, booster: null,
        stats: {
          completions: 24, attempts: 35, passingYards: 263,
          passingYac: 108, passingTd: 1, interceptions: 1, carries: 2,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 11, rating: 88.2, rushingAvg: -1
        },
        bigPlays: [
          '2 yard passing touchdown'
        ] },
      { week: 12, date: '2032-11-28', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 36 }, booster: null,
        stats: {
          completions: 32, attempts: 41, passingYards: 284,
          passingYac: 126, passingTd: 3, interceptions: 1, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 8.9, rating: 109.8, rushingAvg: -1
        },
        bigPlays: [
          '16 yard passing touchdown',
          '2 yard passing touchdown',
          '13 yard passing touchdown'
        ] },
      { week: 13, date: '2032-12-05', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false, division: true,
        result: { teamScore: 17, opponentScore: 22 }, booster: null,
        stats: {
          completions: 22, attempts: 27, passingYards: 271,
          passingYac: 71, passingTd: 1, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 4,
          fumbles: 0, passingAvg: 12.3, rating: 120.8
        },
        bigPlays: [
          '4 yard passing touchdown'
        ] },
      { week: 14, date: '2032-12-12', kickoff: null,
        opponent: 'New England Patriots', home: false, conference: false, division: true,
        result: { teamScore: 18, opponentScore: 0 }, booster: null,
        stats: {
          completions: 24, attempts: 29, passingYards: 304,
          passingYac: 106, passingTd: 1, interceptions: 0, carries: 3,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 12.7, rating: 121.8, rushingAvg: -1
        },
        bigPlays: [
          '10 yard passing touchdown'
        ] },
      { week: 15, date: '2032-12-19', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false,
        result: { teamScore: 20, opponentScore: 25 }, booster: null,
        stats: {
          completions: 31, attempts: 49, passingYards: 384,
          passingYac: 145, passingTd: 1, interceptions: 1, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 5,
          fumbles: 0, passingAvg: 12.4, rating: 85.8, rushingAvg: -1
        },
        bigPlays: [
          '21 yard passing touchdown'
        ] },
      { week: 16, date: '2032-12-26', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: true, conference: false,
        result: { teamScore: 17, opponentScore: 22 }, booster: null,
        stats: {
          completions: 22, attempts: 30, passingYards: 186,
          passingYac: 75, passingTd: 2, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 8.5, rating: 111.3, rushingAvg: -1
        },
        bigPlays: [
          '4 yard passing touchdown',
          '12 yard passing touchdown'
        ] },
      { week: 17, date: '2033-01-02', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false,
        result: { teamScore: 32, opponentScore: 24 }, booster: null,
        stats: {
          completions: 22, attempts: 29, passingYards: 258,
          passingYac: 102, passingTd: 1, interceptions: 1, carries: 3,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 11.7, rating: 99.5, rushingAvg: -1
        },
        bigPlays: [
          '56 yard passing touchdown'
        ] },
      { week: 18, date: '2033-01-09', kickoff: null,
        opponent: 'Carolina Panthers', home: false, conference: false,
        result: { teamScore: 14, opponentScore: 34 }, booster: null,
        stats: {
          completions: 22, attempts: 35, passingYards: 259,
          passingYac: 128, passingTd: 1, interceptions: 1, carries: 2,
          rushingYards: 0, rushingTd: 0, rushingLong: 1, sacks: 4,
          fumbles: 0, passingAvg: 11.8, rating: 82.9, rushingAvg: 0
        },
        bigPlays: [
          '14 yard passing touchdown'
        ] },
    ],

    /* Sam Stogsdill — Kansas City Chiefs */
    'sam-stogsdill': [
      { week:  1, date: '2032-09-12', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 22 }, booster: null,
        stats: {
          carries: 14, rushingYards: 113, rushingTd: 2, rushingLong: 29,
          receptions: 4, receivingYards: 28, receivingYac: 21,
          receivingTd: 0, receivingLong: 10, targets: 5, fumbles: 0,
          rushingAvg: 8.1, receivingAvg: 7, totalYards: 141, totalTd: 2
        },
        bigPlays: [
          '6 yard rushing touchdown',
          '3 yard rushing touchdown'
        ] },
      { week:  2, date: '2032-09-19', kickoff: null,
        opponent: 'Houston Texans', home: false, conference: false,
        result: { teamScore: 20, opponentScore: 13 }, booster: 'boost-2-5',
        stats: {
          carries: 23, rushingYards: 135, rushingTd: 1, rushingLong: 30,
          receptions: 3, receivingYards: 29, receivingYac: 21,
          receivingTd: 0, receivingLong: 13, targets: 5, fumbles: 0,
          rushingAvg: 5.9, receivingAvg: 9.7, totalYards: 164, totalTd: 1
        },
        bigPlays: [
          '3 yard rushing touchdown'
        ] },
      { week:  3, date: '2032-09-26', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 42, opponentScore: 17 }, booster: null,
        stats: {
          carries: 21, rushingYards: 166, rushingTd: 3, rushingLong: 31,
          receptions: 4, receivingYards: 26, receivingYac: 18,
          receivingTd: 0, receivingLong: 10, targets: 4, fumbles: 0,
          rushingAvg: 7.9, receivingAvg: 6.5, totalYards: 192, totalTd: 3
        },
        bigPlays: [
          '1 yard rushing touchdown',
          '1 yard rushing touchdown',
          '16 yard rushing touchdown'
        ] },
      { week:  4, date: '2032-10-03', kickoff: null,
        opponent: 'Seattle Seahawks', home: false, conference: false,
        result: { teamScore: 14, opponentScore: 12 }, booster: null,
        stats: {
          carries: 17, rushingYards: 65, rushingTd: 0, rushingLong: 13,
          receptions: 2, receivingYards: 18, receivingYac: 7,
          receivingTd: 1, receivingLong: 9, targets: 2, fumbles: 1,
          rushingAvg: 3.8, receivingAvg: 9, totalYards: 83, totalTd: 1
        },
        bigPlays: [
          '9 yard receiving touchdown'
        ] },
      { week:  5, date: '2032-10-10', kickoff: null,
        opponent: 'Baltimore Ravens', home: false, conference: false,
        result: { teamScore: 45, opponentScore: 19 }, booster: null,
        stats: {
          carries: 26, rushingYards: 121, rushingTd: 3, rushingLong: 25,
          receptions: 1, receivingYards: 6, receivingYac: 1,
          receivingTd: 0, receivingLong: 6, targets: 1, fumbles: 1,
          rushingAvg: 4.7, receivingAvg: 6, totalYards: 127, totalTd: 3
        },
        bigPlays: [
          '16 yard rushing touchdown',
          '4 yard rushing touchdown',
          '1 yard rushing touchdown'
        ] },
      { week:  6, date: '2032-10-17', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 13 }, booster: null,
        stats: {
          carries: 25, rushingYards: 87, rushingTd: 1, rushingLong: 23,
          receptions: 3, receivingYards: 12, receivingYac: 8,
          receivingTd: 0, receivingLong: 9, targets: 3, fumbles: 0,
          rushingAvg: 3.5, receivingAvg: 4, totalYards: 99, totalTd: 1
        },
        bigPlays: [
          '3 yard rushing touchdown'
        ] },
      { week:  7, date: '2032-10-24', kickoff: null,
        opponent: 'New York Jets', home: true, conference: false,
        result: { teamScore: 43, opponentScore: 6 }, booster: 'boost-2-5',
        stats: {
          carries: 21, rushingYards: 123, rushingTd: 2, rushingLong: 17,
          receptions: 3, receivingYards: 53, receivingYac: 41,
          receivingTd: 0, receivingLong: 35, targets: 5, fumbles: 0,
          rushingAvg: 5.9, receivingAvg: 17.7, totalYards: 176, totalTd: 2
        },
        bigPlays: [
          '17 yard rushing touchdown',
          '5 yard rushing touchdown'
        ] },
      { week:  8, date: '2032-10-31', kickoff: null,
        opponent: 'Cleveland Browns', home: true, conference: false,
        result: { teamScore: 23, opponentScore: 36 }, booster: null,
        stats: {
          carries: 12, rushingYards: 167, rushingTd: 0, rushingLong: 44,
          receptions: 4, receivingYards: 35, receivingYac: 29,
          receivingTd: 0, receivingLong: 13, targets: 4, fumbles: 0,
          rushingAvg: 13.9, receivingAvg: 8.8, totalYards: 202, totalTd: 0
        } },
      { week:  9, date: '2032-11-07', kickoff: null,
        opponent: 'Denver Broncos', home: false, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 28 }, booster: null,
        stats: {
          carries: 21, rushingYards: 141, rushingTd: 2, rushingLong: 31,
          receptions: 6, receivingYards: 37, receivingYac: 27,
          receivingTd: 0, receivingLong: 16, targets: 9, fumbles: 0,
          rushingAvg: 6.7, receivingAvg: 6.2, totalYards: 178, totalTd: 2
        },
        bigPlays: [
          '11 yard rushing touchdown',
          '14 yard rushing touchdown'
        ] },
      { week: 10, date: '2032-11-14', kickoff: null,
        opponent: 'San Francisco 49ers', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 17 }, booster: null,
        stats: {
          carries: 18, rushingYards: 92, rushingTd: 2, rushingLong: 21,
          receptions: 3, receivingYards: 31, receivingYac: 18,
          receivingTd: 0, receivingLong: 19, targets: 4, fumbles: 0,
          rushingAvg: 5.1, receivingAvg: 10.3, totalYards: 123, totalTd: 2
        },
        bigPlays: [
          '7 yard rushing touchdown',
          '4 yard rushing touchdown'
        ] },
      { week: 11, date: '2032-11-21', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false,
        result: { teamScore: 56, opponentScore: 17 }, booster: 'boost-1-5',
        stats: {
          carries: 25, rushingYards: 162, rushingTd: 3, rushingLong: 32,
          receptions: 7, receivingYards: 47, receivingYac: 26,
          receivingTd: 0, receivingLong: 12, targets: 9, fumbles: 0,
          rushingAvg: 6.5, receivingAvg: 6.7, totalYards: 209, totalTd: 3
        },
        bigPlays: [
          '1 yard rushing touchdown',
          '7 yard rushing touchdown',
          '3 yard rushing touchdown'
        ] },
      { week: 12, date: '2032-11-28', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 10, opponentScore: 33 }, booster: null,
        stats: {
          carries: 14, rushingYards: 63, rushingTd: 0, rushingLong: 14,
          receptions: 4, receivingYards: 40, receivingYac: 33,
          receivingTd: 0, receivingLong: 35, targets: 6, fumbles: 0,
          rushingAvg: 4.5, receivingAvg: 10, totalYards: 103, totalTd: 0
        } },
      { week: 13, date: '2032-12-05', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 14, date: '2032-12-12', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false,
        result: { teamScore: 38, opponentScore: 33 }, booster: null,
        stats: {
          carries: 17, rushingYards: 143, rushingTd: 2, rushingLong: 52,
          receptions: 5, receivingYards: 60, receivingYac: 60,
          receivingTd: 0, receivingLong: 47, targets: 5, fumbles: 0,
          rushingAvg: 8.4, receivingAvg: 12, totalYards: 203, totalTd: 2
        },
        bigPlays: [
          '2 yard rushing touchdown',
          '52 yard rushing touchdown'
        ] },
      { week: 15, date: '2032-12-19', kickoff: null,
        opponent: 'Los Angeles Chargers', home: true, conference: false, division: true,
        result: { teamScore: 14, opponentScore: 24 }, booster: 'boost-1-5',
        stats: {
          carries: 13, rushingYards: 32, rushingTd: 0, rushingLong: 9,
          receptions: 5, receivingYards: 44, receivingYac: 39,
          receivingTd: 0, receivingLong: 18, targets: 6, fumbles: 0,
          rushingAvg: 2.5, receivingAvg: 8.8, totalYards: 76, totalTd: 0
        } },
      { week: 16, date: '2032-12-26', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 13 }, booster: null,
        stats: {
          carries: 23, rushingYards: 180, rushingTd: 2, rushingLong: 49,
          receptions: 3, receivingYards: 80, receivingYac: 73,
          receivingTd: 0, receivingLong: 57, targets: 4, fumbles: 0,
          rushingAvg: 7.8, receivingAvg: 26.7, totalYards: 260, totalTd: 2
        },
        bigPlays: [
          '6 yard rushing touchdown',
          '19 yard rushing touchdown'
        ] },
      { week: 17, date: '2033-01-02', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false, division: true,
        result: { teamScore: 25, opponentScore: 23 }, booster: null,
        stats: {
          carries: 17, rushingYards: 73, rushingTd: 0, rushingLong: 19,
          receptions: 3, receivingYards: 36, receivingYac: 23,
          receivingTd: 0, receivingLong: 21, targets: 3, fumbles: 0,
          rushingAvg: 4.3, receivingAvg: 12, totalYards: 109, totalTd: 0
        } },
      { week: 18, date: '2033-01-09', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 12 }, booster: 'boost-1-5',
        stats: {
          carries: 11, rushingYards: 21, rushingTd: 1, rushingLong: 6,
          receptions: 3, receivingYards: 64, receivingYac: 45,
          receivingTd: 0, receivingLong: 38, targets: 3, fumbles: 0,
          rushingAvg: 1.9, receivingAvg: 21.3, totalYards: 85, totalTd: 1
        },
        bigPlays: [
          '4 yard rushing touchdown'
        ] },
      { week: 19, date: '2033-01-15', kickoff: null,
        name: 'AFC Wild Card',
        opponent: 'Tennessee Titans', home: true, conference: false, playoff: true,
        result: { teamScore: 37, opponentScore: 14 }, booster: null,
        stats: {
          carries: 25, rushingYards: 162, rushingTd: 3, rushingLong: 67,
          receptions: 3, receivingYards: 42, receivingYac: 23,
          receivingTd: 0, receivingLong: 24, targets: 3, fumbles: 0,
          rushingAvg: 6.5, receivingAvg: 14, totalYards: 204, totalTd: 3
        },
        bigPlays: [
          '2 yard rushing touchdown',
          '1 yard rushing touchdown',
          '37 yard rushing touchdown'
        ] },
      { week: 20, date: '2033-01-22', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Houston Texans', home: true, conference: false, playoff: true,
        result: { teamScore: 29, opponentScore: 13 }, booster: null,
        stats: {
          carries: 20, rushingYards: 131, rushingTd: 2, rushingLong: 21,
          receptions: 6, receivingYards: 47, receivingYac: 23,
          receivingTd: 1, receivingLong: 12, targets: 6, fumbles: 0,
          rushingAvg: 6.6, receivingAvg: 7.8, totalYards: 178, totalTd: 3
        },
        bigPlays: [
          '21 yard rushing touchdown',
          '3 yard receiving touchdown',
          '14 yard rushing touchdown'
        ] },
      { week: 21, date: '2033-01-30', kickoff: null,
        name: 'AFC Championship',
        opponent: 'Los Angeles Chargers', home: true, conference: false, playoff: true,
        result: { teamScore: 30, opponentScore: 6 }, booster: null,
        stats: {
          carries: 23, rushingYards: 161, rushingTd: 0, rushingLong: 51,
          receptions: 1, receivingYards: 2, receivingYac: 2,
          receivingTd: 0, receivingLong: 2, targets: 1, fumbles: 0,
          rushingAvg: 7, receivingAvg: 2, totalYards: 163, totalTd: 0
        } },
      { week: 22, date: '2033-02-13', kickoff: null,
        name: 'Super Bowl LXVII',
        opponent: 'Carolina Panthers', home: false, conference: false, neutral: true, playoff: true,
        result: { teamScore: 26, opponentScore: 17 }, booster: null,
        stats: {
          carries: 16, rushingYards: 103, rushingTd: 1, rushingLong: 19,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 1, fumbles: 0,
          rushingAvg: 6.4, totalYards: 103, totalTd: 1
        },
        bigPlays: [
          '8 yard rushing touchdown'
        ] },
    ],

    /* Jaykeb Stewart — Houston Texans */
    'jaykeb-stewart': [
      { week:  1, date: '2032-09-12', kickoff: null,
        opponent: 'Cleveland Browns', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 10 }, booster: null,
        stats: {
          completions: 20, attempts: 26, passingYards: 229,
          passingYac: 105, passingTd: 2, interceptions: 1, carries: 4,
          rushingYards: 30, rushingTd: 0, rushingLong: 23, sacks: 1,
          fumbles: 0, passingAvg: 11.5, rating: 112.5, rushingAvg: 7.5
        },
        bigPlays: [
          '38 yard passing touchdown',
          '5 yard passing touchdown'
        ] },
      { week:  2, date: '2032-09-19', kickoff: null,
        opponent: 'Kansas City Chiefs', home: true, conference: false,
        result: { teamScore: 13, opponentScore: 20 }, booster: null,
        stats: {
          completions: 24, attempts: 35, passingYards: 294,
          passingYac: 144, passingTd: 0, interceptions: 1, carries: 7,
          rushingYards: 14, rushingTd: 0, rushingLong: 10, sacks: 1,
          fumbles: 1, passingAvg: 12.3, rating: 82.3, rushingAvg: 2
        } },
      { week:  3, date: '2032-09-26', kickoff: null,
        opponent: 'New York Jets', home: true, conference: false,
        result: { teamScore: 41, opponentScore: 23 }, booster: null,
        stats: {
          completions: 28, attempts: 33, passingYards: 418,
          passingYac: 114, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 2, rushingTd: 1, rushingLong: 2, sacks: 0,
          fumbles: 0, passingAvg: 14.9, rating: 139, rushingAvg: 1
        },
        bigPlays: [
          '18 yard passing touchdown',
          '33 yard passing touchdown',
          '2 yard rushing touchdown'
        ] },
      { week:  4, date: '2032-10-03', kickoff: null,
        opponent: 'Indianapolis Colts', home: false, conference: false, division: true,
        result: { teamScore: 41, opponentScore: 27 }, booster: null,
        stats: {
          completions: 22, attempts: 26, passingYards: 370,
          passingYac: 196, passingTd: 4, interceptions: 0, carries: 7,
          rushingYards: 18, rushingTd: 0, rushingLong: 11, sacks: 1,
          fumbles: 0, passingAvg: 16.8, rating: 158.3, rushingAvg: 2.6
        },
        bigPlays: [
          '24 yard passing touchdown',
          '41 yard passing touchdown',
          '73 yard passing touchdown',
          '13 yard passing touchdown'
        ] },
      { week:  5, date: '2032-10-10', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 10 }, booster: null,
        stats: {
          completions: 18, attempts: 28, passingYards: 207,
          passingYac: 59, passingTd: 2, interceptions: 0, carries: 5,
          rushingYards: 12, rushingTd: 0, rushingLong: 6, sacks: 2,
          fumbles: 0, passingAvg: 11.5, rating: 110.3, rushingAvg: 2.4
        },
        bigPlays: [
          '9 yard passing touchdown',
          '7 yard passing touchdown'
        ] },
      { week:  6, date: '2032-10-17', kickoff: null,
        opponent: 'New England Patriots', home: false, conference: false,
        result: { teamScore: 38, opponentScore: 35 }, booster: null,
        stats: {
          completions: 32, attempts: 39, passingYards: 366,
          passingYac: 126, passingTd: 5, interceptions: 1, carries: 5,
          rushingYards: 24, rushingTd: 0, rushingLong: 15, sacks: 2,
          fumbles: 0, passingAvg: 11.4, rating: 134.7, rushingAvg: 4.8
        },
        bigPlays: [
          '14 yard passing touchdown',
          '10 yard passing touchdown',
          '2 yard passing touchdown',
          '17 yard passing touchdown',
          '2 yard passing touchdown'
        ] },
      { week:  7, date: '2032-10-24', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  8, date: '2032-10-31', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: true, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 18 }, booster: null,
        stats: {
          completions: 21, attempts: 36, passingYards: 254,
          passingYac: 125, passingTd: 1, interceptions: 0, carries: 7,
          rushingYards: 11, rushingTd: 0, rushingLong: 13, sacks: 1,
          fumbles: 0, passingAvg: 12.1, rating: 89.4, rushingAvg: 1.6
        },
        bigPlays: [
          '5 yard passing touchdown'
        ] },
      { week:  9, date: '2032-11-07', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false, division: true,
        result: { teamScore: 20, opponentScore: 41 }, booster: null,
        stats: {
          completions: 29, attempts: 47, passingYards: 227,
          passingYac: 97, passingTd: 2, interceptions: 4, carries: 3,
          rushingYards: 10, rushingTd: 0, rushingLong: 8, sacks: 0,
          fumbles: 0, passingAvg: 7.8, rating: 52.3, rushingAvg: 3.3
        },
        bigPlays: [
          '9 yard passing touchdown',
          '15 yard passing touchdown'
        ] },
      { week: 10, date: '2032-11-14', kickoff: null,
        opponent: 'Tampa Bay Buccaneers', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 7 }, booster: null,
        stats: {
          completions: 25, attempts: 31, passingYards: 319,
          passingYac: 90, passingTd: 2, interceptions: 0, carries: 3,
          rushingYards: 6, rushingTd: 0, rushingLong: 5, sacks: 2,
          fumbles: 0, passingAvg: 12.8, rating: 131, rushingAvg: 2
        },
        bigPlays: [
          '9 yard passing touchdown',
          '36 yard passing touchdown'
        ] },
      { week: 11, date: '2032-11-21', kickoff: null,
        opponent: 'Carolina Panthers', home: false, conference: false,
        result: { teamScore: 37, opponentScore: 34 }, booster: null,
        stats: {
          completions: 28, attempts: 36, passingYards: 420,
          passingYac: 127, passingTd: 4, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 6, sacks: 1,
          fumbles: 0, passingAvg: 15, rating: 152.3, rushingAvg: -1
        },
        bigPlays: [
          '34 yard passing touchdown',
          '62 yard passing touchdown',
          '7 yard passing touchdown',
          '17 yard passing touchdown'
        ] },
      { week: 12, date: '2032-11-28', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false,
        result: { teamScore: 26, opponentScore: 27 }, booster: null,
        stats: {
          completions: 24, attempts: 31, passingYards: 307,
          passingYac: 111, passingTd: 1, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 0,
          fumbles: 0, passingAvg: 12.8, rating: 118.6
        },
        bigPlays: [
          '2 yard passing touchdown'
        ] },
      { week: 13, date: '2032-12-05', kickoff: null,
        opponent: 'Tennessee Titans', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 10 }, booster: null,
        stats: {
          completions: 27, attempts: 39, passingYards: 320,
          passingYac: 120, passingTd: 3, interceptions: 0, carries: 2,
          rushingYards: 13, rushingTd: 0, rushingLong: 12, sacks: 0,
          fumbles: 0, passingAvg: 11.9, rating: 119.6, rushingAvg: 6.5
        },
        bigPlays: [
          '1 yard passing touchdown',
          '7 yard passing touchdown',
          '1 yard passing touchdown'
        ] },
      { week: 14, date: '2032-12-12', kickoff: null,
        opponent: 'Atlanta Falcons', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 17 }, booster: null,
        stats: {
          completions: 24, attempts: 32, passingYards: 216,
          passingYac: 114, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 2, rushingTd: 0, rushingLong: 3, sacks: 2,
          fumbles: 0, passingAvg: 9, rating: 113.5, rushingAvg: 1
        },
        bigPlays: [
          '30 yard passing touchdown',
          '21 yard passing touchdown'
        ] },
      { week: 15, date: '2032-12-19', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false,
        result: { teamScore: 10, opponentScore: 31 }, booster: null,
        stats: {
          completions: 17, attempts: 30, passingYards: 168,
          passingYac: 46, passingTd: 1, interceptions: 0, carries: 4,
          rushingYards: 12, rushingTd: 0, rushingLong: 8, sacks: 2,
          fumbles: 0, passingAvg: 9.9, rating: 83.8, rushingAvg: 3
        },
        bigPlays: [
          '5 yard passing touchdown'
        ] },
      { week: 16, date: '2032-12-26', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false, division: true,
        result: { teamScore: 17, opponentScore: 40 }, booster: null,
        stats: {
          completions: 24, attempts: 38, passingYards: 274,
          passingYac: 95, passingTd: 1, interceptions: 0, carries: 4,
          rushingYards: 14, rushingTd: 0, rushingLong: 7, sacks: 1,
          fumbles: 0, passingAvg: 11.4, rating: 93.5, rushingAvg: 3.5
        },
        bigPlays: [
          '18 yard passing touchdown'
        ] },
      { week: 17, date: '2033-01-02', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false,
        result: { teamScore: 53, opponentScore: 17 }, booster: null,
        stats: {
          completions: 32, attempts: 38, passingYards: 371,
          passingYac: 98, passingTd: 5, interceptions: 0, carries: 3,
          rushingYards: 10, rushingTd: 1, rushingLong: 7, sacks: 1,
          fumbles: 0, passingAvg: 11.6, rating: 146.9, rushingAvg: 3.3
        },
        bigPlays: [
          '5 yard passing touchdown',
          '4 yard passing touchdown',
          '7 yard rushing touchdown',
          '5 yard passing touchdown',
          '14 yard passing touchdown',
          '23 yard passing touchdown'
        ] },
      { week: 18, date: '2033-01-09', kickoff: null,
        opponent: 'New Orleans Saints', home: false, conference: false,
        result: { teamScore: 17, opponentScore: 16 }, booster: null,
        stats: {
          completions: 21, attempts: 24, passingYards: 209,
          passingYac: 77, passingTd: 0, interceptions: 1, carries: 7,
          rushingYards: 7, rushingTd: 1, rushingLong: 4, sacks: 2,
          fumbles: 0, passingAvg: 10, rating: 85.6, rushingAvg: 1
        },
        bigPlays: [
          '4 yard rushing touchdown'
        ] },
      { week: 19, date: '2033-01-15', kickoff: null,
        name: 'AFC Wild Card',
        opponent: 'Las Vegas Raiders', home: true, conference: false, playoff: true, overtime: true,
        result: { teamScore: 35, opponentScore: 32 }, booster: null,
        stats: {
          completions: 41, attempts: 58, passingYards: 400,
          passingYac: 154, passingTd: 4, interceptions: 2, carries: 2,
          rushingYards: 1, rushingTd: 0, rushingLong: 2, sacks: 0,
          fumbles: 0, passingAvg: 9.8, rating: 98.3, rushingAvg: 0.5
        },
        bigPlays: [
          '16 yard passing touchdown',
          '7 yard passing touchdown',
          '13 yard passing touchdown',
          '8 yard passing touchdown'
        ] },
      { week: 20, date: '2033-01-22', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Kansas City Chiefs', home: false, conference: false, playoff: true,
        result: { teamScore: 13, opponentScore: 29 }, booster: null,
        stats: {
          completions: 24, attempts: 32, passingYards: 253,
          passingYac: 97, passingTd: 0, interceptions: 1, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 0,
          fumbles: 0, passingAvg: 10.5, rating: 84.5
        } },
    ],
  }
};
