/* ==========================================================================
   EGE Football — the 2033 season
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

EGE.stats[2033] = {
  season: 2033,
  level: 'NFL',

  /* Weeks the NFL Sim tab stored, written in here, and when each was
     saved: a stored week saved after this replaces the file's. */
  stored: {
    1: '2026-12-04T17:33:04.084Z',
    2: '2026-12-04T20:37:36.806Z',
    3: '2026-12-05T04:06:31.170Z',
    4: '2026-12-05T04:29:29.994Z',
    5: '2026-12-06T03:03:21.760Z',
    6: '2026-12-06T03:39:16.632Z',
    7: '2026-12-07T22:58:51.519Z',
    8: '2026-12-08T01:19:33.928Z',
    9: '2026-12-08T02:47:56.272Z',
    10: '2026-12-08T15:58:10.414Z',
    11: '2026-12-08T19:44:39.872Z',
    12: '2026-12-08T21:21:21.540Z',
    13: '2026-12-09T01:35:02.989Z',
    14: '2026-12-11T05:54:29.994Z',
    15: '2026-12-11T06:03:50.930Z',
    16: '2026-12-11T17:12:36.630Z',
    17: '2026-12-11T17:16:19.963Z',
    18: '2026-12-12T01:09:48.794Z',
    19: '2026-12-12T01:26:04.198Z',
    20: '2026-12-12T03:44:14.301Z',
    21: '2026-12-12T03:51:03.190Z',
    22: '2026-12-12T04:39:27.269Z'
  },

  games: {

    /* Andrew Parr — Kansas City Chiefs */
    'andrew-parr': [
      { week:  1, date: '2033-09-11', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false,
        result: { teamScore: 18, opponentScore: 32 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 51, receivingYac: 13,
          receivingTd: 0, receivingLong: 15, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.3, totalYards: 51, totalTd: 0
        } },
      { week:  2, date: '2033-09-18', kickoff: null,
        opponent: 'New York Jets', home: true, conference: false,
        result: { teamScore: 41, opponentScore: 17 }, booster: 'boost-2-5',
        stats: {
          receptions: 10, receivingYards: 75, receivingYac: 20,
          receivingTd: 2, receivingLong: 20, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.5, totalYards: 75, totalTd: 2
        },
        bigPlays: [
          '10 yard receiving touchdown',
          '3 yard receiving touchdown'
        ] },
      { week:  3, date: '2033-09-25', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false,
        result: { teamScore: 45, opponentScore: 20 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 13, receivingYac: 4,
          receivingTd: 0, receivingLong: 6, targets: 3, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 4.3, totalYards: 13, totalTd: 0
        } },
      { week:  4, date: '2033-10-02', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 18, opponentScore: 24 }, booster: 'boost-2-0',
        stats: {
          receptions: 4, receivingYards: 37, receivingYac: 17,
          receivingTd: 0, receivingLong: 18, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.3, totalYards: 37, totalTd: 0
        } },
      { week:  5, date: '2033-10-09', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  6, date: '2033-10-16', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false,
        result: { teamScore: 26, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 102, receivingYac: 56,
          receivingTd: 1, receivingLong: 69, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 17, totalYards: 102, totalTd: 1
        },
        bigPlays: [
          '69 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=2|c=12:02|d=3|t=14]'
        ] },
      { week:  7, date: '2033-10-23', kickoff: null,
        opponent: 'Carolina Panthers', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 35 }, booster: 'wager-for', line: -4.5,
        stats: {
          receptions: 3, receivingYards: 29, receivingYac: 5,
          receivingTd: 1, receivingLong: 19, targets: 6, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.7, totalYards: 29, totalTd: 1
        },
        bigPlays: [
          '19 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=1|c=11:16|d=1|t=10]'
        ] },
      { week:  8, date: '2033-10-30', kickoff: null,
        opponent: 'Denver Broncos', home: false, conference: false, division: true, overtime: true,
        result: { teamScore: 26, opponentScore: 20 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 16, receivingYac: 7,
          receivingTd: 0, receivingLong: 7, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 4, totalYards: 16, totalTd: 0
        } },
      { week:  9, date: '2033-11-06', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 6 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 22, receivingYac: 6,
          receivingTd: 0, receivingLong: 10, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.3, totalYards: 22, totalTd: 0
        } },
      { week: 10, date: '2033-11-13', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false, division: true,
        result: { teamScore: 25, opponentScore: 15 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 21, receivingYac: 10,
          receivingTd: 0, receivingLong: 9, targets: 4, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7, totalYards: 21, totalTd: 0
        } },
      { week: 11, date: '2033-11-20', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false, division: true,
        result: { teamScore: 36, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 107, receivingYac: 38,
          receivingTd: 1, receivingLong: 25, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 17.8, totalYards: 107, totalTd: 1
        },
        bigPlays: [
          '7 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=1|c=1:46|d=1|t=7]'
        ] },
      { week: 12, date: '2033-11-27', kickoff: null,
        opponent: 'Los Angeles Chargers', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 16, opponentScore: 13 }, booster: 'boost-2-0',
        stats: {
          receptions: 8, receivingYards: 63, receivingYac: 16,
          receivingTd: 0, receivingLong: 19, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.9, totalYards: 63, totalTd: 0
        } },
      { week: 13, date: '2033-12-04', kickoff: null,
        opponent: 'New York Giants', home: true, conference: false,
        result: { teamScore: 41, opponentScore: 27 }, booster: 'boost-2-5',
        stats: {
          receptions: 4, receivingYards: 23, receivingYac: 6,
          receivingTd: 2, receivingLong: 10, targets: 4, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 5.8, totalYards: 23, totalTd: 2
        },
        bigPlays: [
          '3 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=1|c=5:09|d=1|t=3]',
          '7 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=2|c=4:39|d=2|t=2]'
        ] },
      { week: 14, date: '2033-12-11', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 19, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 35, receivingYac: 15,
          receivingTd: 0, receivingLong: 12, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7, totalYards: 35, totalTd: 0
        } },
      { week: 15, date: '2033-12-18', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false,
        result: { teamScore: 30, opponentScore: 16 }, booster: 'boost-1-5',
        stats: {
          receptions: 6, receivingYards: 54, receivingYac: 20,
          receivingTd: 1, receivingLong: 14, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9, totalYards: 54, totalTd: 1
        },
        bigPlays: [
          '9 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=3|c=0:52|d=2|t=6]'
        ] },
      { week: 16, date: '2033-12-25', kickoff: null,
        opponent: 'Cleveland Browns', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 64, receivingYac: 8,
          receivingTd: 2, receivingLong: 17, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 10.7, totalYards: 64, totalTd: 2
        },
        bigPlays: [
          '5 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=1|c=4:50|d=1|t=5]',
          '9 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=3|c=11:33|d=3|t=9]'
        ] },
      { week: 17, date: '2034-01-01', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false, division: true,
        result: { teamScore: 34, opponentScore: 21 }, booster: 'wager-for', line: -7.5,
        stats: {
          receptions: 7, receivingYards: 56, receivingYac: 13,
          receivingTd: 1, receivingLong: 14, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8, totalYards: 56, totalTd: 1
        },
        bigPlays: [
          '14 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=4|c=7:58|d=1|t=10]'
        ] },
      { week: 18, date: '2034-01-08', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false,
        result: { teamScore: 23, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 50, receivingYac: 25,
          receivingTd: 0, receivingLong: 10, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.3, totalYards: 50, totalTd: 0
        } },
      { week: 20, date: '2034-01-21', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Tennessee Titans', home: true, conference: false, playoff: true,
        result: { teamScore: 40, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 51, receivingYac: 5,
          receivingTd: 0, receivingLong: 16, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8.5, totalYards: 51, totalTd: 0
        } },
      { week: 21, date: '2034-01-29', kickoff: null,
        name: 'AFC Championship',
        opponent: 'Miami Dolphins', home: true, conference: false, playoff: true,
        result: { teamScore: 33, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 57, receivingYac: 19,
          receivingTd: 0, receivingLong: 20, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8.1, totalYards: 57, totalTd: 0
        } },
      { week: 22, date: '2034-02-12', kickoff: null,
        name: 'Super Bowl LXVIII',
        opponent: 'Detroit Lions', home: false, conference: false, neutral: true, playoff: true,
        result: { teamScore: 21, opponentScore: 16 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 78, receivingYac: 10,
          receivingTd: 0, receivingLong: 37, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.1, totalYards: 78, totalTd: 0
        } },
    ],

    /* Cooper Clark — New York Giants */
    'cooper-clark': [
      { week:  1, date: '2033-09-11', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 20 }, booster: null,
        stats: {
          carries: 15, rushingYards: 78, rushingTd: 1, rushingLong: 14,
          receptions: 5, receivingYards: 35, receivingYac: 19,
          receivingTd: 1, receivingLong: 14, targets: 6, fumbles: 0,
          rushingAvg: 5.2, receivingAvg: 7, totalYards: 113, totalTd: 2
        },
        bigPlays: [
          '3 yard receiving touchdown',
          '5 yard game-winning rushing touchdown'
        ] },
      { week:  2, date: '2033-09-18', kickoff: null,
        opponent: 'San Francisco 49ers', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 37 }, booster: null,
        stats: {
          carries: 19, rushingYards: 143, rushingTd: 2, rushingLong: 34,
          receptions: 4, receivingYards: 23, receivingYac: 4,
          receivingTd: 0, receivingLong: 7, targets: 6, fumbles: 0,
          rushingAvg: 7.5, receivingAvg: 5.8, totalYards: 166, totalTd: 2
        },
        bigPlays: [
          '20 yard rushing touchdown',
          '4 yard rushing touchdown'
        ] },
      { week:  3, date: '2033-09-25', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false,
        result: { teamScore: 13, opponentScore: 45 }, booster: null,
        stats: {
          carries: 15, rushingYards: 60, rushingTd: 0, rushingLong: 14,
          receptions: 7, receivingYards: 51, receivingYac: 12,
          receivingTd: 0, receivingLong: 15, targets: 8, fumbles: 0,
          rushingAvg: 4, receivingAvg: 7.3, totalYards: 111, totalTd: 0
        } },
      { week:  4, date: '2033-10-02', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 36, opponentScore: 29 }, booster: null,
        stats: {
          carries: 22, rushingYards: 83, rushingTd: 0, rushingLong: 21,
          receptions: 6, receivingYards: 32, receivingYac: 9,
          receivingTd: 2, receivingLong: 9, targets: 6, fumbles: 1,
          rushingAvg: 3.8, receivingAvg: 5.3, totalYards: 115, totalTd: 2
        },
        bigPlays: [
          '4 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=7:12|d=1|t=4]',
          '9 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=0:54|d=3|t=9]',
          'fumble lost [q=4|c=7:35|d=3|t=9]'
        ] },
      { week:  5, date: '2033-10-09', kickoff: null,
        opponent: 'Chicago Bears', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 10 }, booster: null,
        stats: {
          carries: 30, rushingYards: 160, rushingTd: 1, rushingLong: 17,
          receptions: 2, receivingYards: 15, receivingYac: 4,
          receivingTd: 0, receivingLong: 8, targets: 2, fumbles: 0,
          rushingAvg: 5.3, receivingAvg: 7.5, totalYards: 175, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=2|c=9:32|d=1|t=1]'
        ] },
      { week:  6, date: '2033-10-16', kickoff: null,
        opponent: 'Seattle Seahawks', home: false, conference: false,
        result: { teamScore: 14, opponentScore: 35 }, booster: null,
        stats: {
          carries: 8, rushingYards: 25, rushingTd: 0, rushingLong: 9,
          receptions: 3, receivingYards: 14, receivingYac: 8,
          receivingTd: 0, receivingLong: 6, targets: 5, fumbles: 0,
          rushingAvg: 3.1, receivingAvg: 4.7, totalYards: 39, totalTd: 0
        } },
      { week:  7, date: '2033-10-23', kickoff: null,
        opponent: 'Cleveland Browns', home: false, conference: false,
        result: { teamScore: 37, opponentScore: 32 }, booster: null,
        stats: {
          carries: 18, rushingYards: 112, rushingTd: 1, rushingLong: 32,
          receptions: 6, receivingYards: 35, receivingYac: 19,
          receivingTd: 0, receivingLong: 15, targets: 8, fumbles: 0,
          rushingAvg: 6.2, receivingAvg: 5.8, totalYards: 147, totalTd: 1
        },
        bigPlays: [
          '4 yard rushing touchdown [q=2|c=0:38|d=2|t=1]'
        ] },
      { week:  8, date: '2033-10-30', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 31 }, booster: null,
        stats: {
          carries: 9, rushingYards: 41, rushingTd: 1, rushingLong: 12,
          receptions: 9, receivingYards: 49, receivingYac: 30,
          receivingTd: 0, receivingLong: 16, targets: 10, fumbles: 0,
          rushingAvg: 4.6, receivingAvg: 5.4, totalYards: 90, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=4|c=14:21|d=3|t=1]'
        ] },
      { week:  9, date: '2033-11-06', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 33, opponentScore: 30 }, booster: 'boost-1-5',
        stats: {
          carries: 16, rushingYards: 65, rushingTd: 2, rushingLong: 17,
          receptions: 9, receivingYards: 57, receivingYac: 29,
          receivingTd: 0, receivingLong: 13, targets: 10, fumbles: 0,
          rushingAvg: 4.1, receivingAvg: 6.3, totalYards: 122, totalTd: 2
        },
        bigPlays: [
          '2 yard rushing touchdown [q=2|c=10:22|d=2|t=2]',
          '2 yard rushing touchdown [q=2|c=1:05|d=1|t=2]'
        ] },
      { week: 10, date: '2033-11-13', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 11, date: '2033-11-20', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 26 }, booster: null,
        stats: {
          carries: 17, rushingYards: 88, rushingTd: 1, rushingLong: 16,
          receptions: 9, receivingYards: 84, receivingYac: 65,
          receivingTd: 0, receivingLong: 36, targets: 12, fumbles: 0,
          rushingAvg: 5.2, receivingAvg: 9.3, totalYards: 172, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=1|c=2:59|d=4|t=1]'
        ] },
      { week: 12, date: '2033-11-27', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 30, opponentScore: 24 }, booster: null,
        stats: {
          carries: 14, rushingYards: 69, rushingTd: 0, rushingLong: 13,
          receptions: 2, receivingYards: 14, receivingYac: 8,
          receivingTd: 0, receivingLong: 8, targets: 7, fumbles: 0,
          rushingAvg: 4.9, receivingAvg: 7, totalYards: 83, totalTd: 0
        } },
      { week: 13, date: '2033-12-04', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 41 }, booster: 'boost-2-5',
        stats: {
          carries: 18, rushingYards: 144, rushingTd: 1, rushingLong: 40,
          receptions: 3, receivingYards: 20, receivingYac: 13,
          receivingTd: 0, receivingLong: 9, targets: 4, fumbles: 0,
          rushingAvg: 8, receivingAvg: 6.7, totalYards: 164, totalTd: 1
        },
        bigPlays: [
          '9 yard rushing touchdown [q=2|c=9:32|d=1|t=9]'
        ] },
      { week: 14, date: '2033-12-11', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true,
        result: { teamScore: 34, opponentScore: 14 }, booster: 'boost-2-0',
        stats: {
          carries: 15, rushingYards: 47, rushingTd: 3, rushingLong: 8,
          receptions: 5, receivingYards: 35, receivingYac: 27,
          receivingTd: 0, receivingLong: 33, targets: 7, fumbles: 0,
          rushingAvg: 3.1, receivingAvg: 7, totalYards: 82, totalTd: 3
        },
        bigPlays: [
          '2 yard rushing touchdown [q=1|c=3:19|d=3|t=2]',
          '1 yard rushing touchdown [q=2|c=11:06|d=1|t=1]',
          '2 yard rushing touchdown [q=3|c=11:55|d=1|t=2]'
        ] },
      { week: 15, date: '2033-12-18', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 19, opponentScore: 10 }, booster: 'boost-2-0',
        stats: {
          carries: 22, rushingYards: 152, rushingTd: 1, rushingLong: 26,
          receptions: 3, receivingYards: 22, receivingYac: 12,
          receivingTd: 1, receivingLong: 13, targets: 3, fumbles: 0,
          rushingAvg: 6.9, receivingAvg: 7.3, totalYards: 174, totalTd: 2
        },
        bigPlays: [
          '3 yard rushing touchdown [q=1|c=6:41|d=3|t=3]',
          '4 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=11:44|d=1|t=4]'
        ] },
      { week: 16, date: '2033-12-25', kickoff: null,
        opponent: 'Arizona Cardinals', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 20 }, booster: null,
        stats: {
          carries: 11, rushingYards: 36, rushingTd: 0, rushingLong: 8,
          receptions: 11, receivingYards: 30, receivingYac: 15,
          receivingTd: 2, receivingLong: 9, targets: 13, fumbles: 0,
          rushingAvg: 3.3, receivingAvg: 2.7, totalYards: 66, totalTd: 2
        },
        bigPlays: [
          '1 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=8:41|d=4|t=1]',
          '2 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=5:29|d=1|t=2]'
        ] },
      { week: 17, date: '2034-01-01', kickoff: null,
        opponent: 'Carolina Panthers', home: true, conference: false,
        result: { teamScore: 41, opponentScore: 34 }, booster: null,
        stats: {
          carries: 12, rushingYards: 94, rushingTd: 1, rushingLong: 40,
          receptions: 11, receivingYards: 67, receivingYac: 32,
          receivingTd: 1, receivingLong: 22, targets: 14, fumbles: 0,
          rushingAvg: 7.8, receivingAvg: 6.1, totalYards: 161, totalTd: 2
        },
        bigPlays: [
          '2 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=4:10|d=4|t=2]',
          '40 yard game-winning rushing touchdown [q=4|c=2:01|d=1|t=10]'
        ] },
      { week: 18, date: '2034-01-08', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 17 }, booster: 'boost-2-0',
        stats: {
          carries: 18, rushingYards: 85, rushingTd: 0, rushingLong: 15,
          receptions: 4, receivingYards: 22, receivingYac: 11,
          receivingTd: 0, receivingLong: 10, targets: 5, fumbles: 0,
          rushingAvg: 4.7, receivingAvg: 5.5, totalYards: 107, totalTd: 0
        } },
      { week: 19, date: '2034-01-14', kickoff: null,
        name: 'NFC Wild Card',
        opponent: 'Los Angeles Rams', home: true, conference: false, playoff: true,
        result: { teamScore: 20, opponentScore: 38 }, booster: null,
        stats: {
          carries: 15, rushingYards: 77, rushingTd: 1, rushingLong: 17,
          receptions: 2, receivingYards: 19, receivingYac: 19,
          receivingTd: 0, receivingLong: 21, targets: 3, fumbles: 0,
          rushingAvg: 5.1, receivingAvg: 9.5, totalYards: 96, totalTd: 1
        },
        bigPlays: [
          '2 yard rushing touchdown [q=4|c=3:28|d=2|t=2]'
        ] },
    ],

    /* Paxon Hatch — New York Giants */
    'paxon-hatch': [
      { week:  1, date: '2033-09-11', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 20 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 145, receivingYac: 55,
          receivingTd: 0, receivingLong: 47, targets: 15, carries: 1,
          rushingYards: 9, rushingTd: 0, rushingLong: 9, fumbles: 0,
          rushingAvg: 9, receivingAvg: 18.1, totalYards: 154, totalTd: 0
        } },
      { week:  2, date: '2033-09-18', kickoff: null,
        opponent: 'San Francisco 49ers', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 37 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 58, receivingYac: 12,
          receivingTd: 0, receivingLong: 37, targets: 14, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.5, totalYards: 58, totalTd: 0
        } },
      { week:  3, date: '2033-09-25', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false,
        result: { teamScore: 13, opponentScore: 45 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 53, receivingYac: 24,
          receivingTd: 1, receivingLong: 21, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.6, totalYards: 53, totalTd: 1
        },
        bigPlays: [
          '4 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=1|c=3:15|d=2|t=4]'
        ] },
      { week:  4, date: '2033-10-02', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 36, opponentScore: 29 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 46, receivingYac: 20,
          receivingTd: 2, receivingLong: 26, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.5, totalYards: 46, totalTd: 2
        },
        bigPlays: [
          '26 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=1:31|d=2|t=10]',
          '4 yard game-winning receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=0:21|d=1|t=4]'
        ] },
      { week:  5, date: '2033-10-09', kickoff: null,
        opponent: 'Chicago Bears', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 14, receivingYards: 221, receivingYac: 93,
          receivingTd: 4, receivingLong: 92, targets: 17, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 15.8, totalYards: 221, totalTd: 4
        },
        bigPlays: [
          '12 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=1|c=7:40|d=1|t=10]',
          '3 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=0:56|d=1|t=3]',
          '92 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=3:21|d=2|t=5]',
          '6 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=9:28|d=2|t=6]'
        ] },
      { week:  6, date: '2033-10-16', kickoff: null,
        opponent: 'Seattle Seahawks', home: false, conference: false,
        result: { teamScore: 14, opponentScore: 35 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 93, receivingYac: 57,
          receivingTd: 2, receivingLong: 39, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 18.6, totalYards: 93, totalTd: 2
        },
        bigPlays: [
          '6 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=1|c=3:00|d=3|t=6]',
          '18 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=7:23|d=3|t=4]'
        ] },
      { week:  7, date: '2033-10-23', kickoff: null,
        opponent: 'Cleveland Browns', home: false, conference: false,
        result: { teamScore: 37, opponentScore: 32 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 102, receivingYac: 25,
          receivingTd: 2, receivingLong: 24, targets: 11, carries: 2,
          rushingYards: 2, rushingTd: 1, rushingLong: 1, fumbles: 1,
          rushingAvg: 1, receivingAvg: 11.3, totalYards: 104, totalTd: 3
        },
        bigPlays: [
          '15 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=7:14|d=3|t=4]',
          '7 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=9:07|d=2|t=7]',
          '1 yard rushing touchdown [q=4|c=14:06|d=1|t=1]',
          'fumble lost [q=2|c=3:07|d=2|t=1]'
        ] },
      { week:  8, date: '2033-10-30', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 31 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 100, receivingYac: 34,
          receivingTd: 1, receivingLong: 30, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.3, totalYards: 100, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=4:19|d=2|t=1]'
        ] },
      { week:  9, date: '2033-11-06', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 33, opponentScore: 30 }, booster: 'boost-2-0',
        stats: {
          receptions: 9, receivingYards: 137, receivingYac: 35,
          receivingTd: 0, receivingLong: 51, targets: 13, carries: 1,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          rushingAvg: 0, receivingAvg: 15.2, totalYards: 137, totalTd: 0
        } },
      { week: 10, date: '2033-11-13', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 11, date: '2033-11-20', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 26 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 16, receivingYac: 10,
          receivingTd: 0, receivingLong: 7, targets: 7, carries: 1,
          rushingYards: 7, rushingTd: 0, rushingLong: 7, fumbles: 0,
          rushingAvg: 7, receivingAvg: 5.3, totalYards: 23, totalTd: 0
        } },
      { week: 12, date: '2033-11-27', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 30, opponentScore: 24 }, booster: 'boost-2-0',
        stats: {
          receptions: 5, receivingYards: 81, receivingYac: 29,
          receivingTd: 1, receivingLong: 46, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 16.2, totalYards: 81, totalTd: 1
        },
        bigPlays: [
          '46 yard receiving touchdown [w=Tyler Shough|p=QB|e=4360689|q=4|c=11:10|d=2|t=8]'
        ] },
      { week: 13, date: '2033-12-04', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 41 }, booster: 'boost-2-5',
        stats: {
          receptions: 7, receivingYards: 157, receivingYac: 85,
          receivingTd: 2, receivingLong: 55, targets: 11, carries: 2,
          rushingYards: 5, rushingTd: 0, rushingLong: 5, fumbles: 0,
          rushingAvg: 2.5, receivingAvg: 22.4, totalYards: 162, totalTd: 2
        },
        bigPlays: [
          '55 yard receiving touchdown [w=Tyler Shough|p=QB|e=4360689|q=4|c=8:19|d=3|t=4]',
          '23 yard receiving touchdown [w=Tyler Shough|p=QB|e=4360689|q=4|c=1:16|d=3|t=3]'
        ] },
      { week: 14, date: '2033-12-11', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true,
        result: { teamScore: 34, opponentScore: 14 }, booster: 'boost-2-0',
        stats: {
          receptions: 9, receivingYards: 129, receivingYac: 35,
          receivingTd: 0, receivingLong: 31, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.3, totalYards: 129, totalTd: 0
        } },
      { week: 15, date: '2033-12-18', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 19, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 130, receivingYac: 30,
          receivingTd: 0, receivingLong: 46, targets: 10, carries: 1,
          rushingYards: 2, rushingTd: 0, rushingLong: 2, fumbles: 0,
          rushingAvg: 2, receivingAvg: 14.4, totalYards: 132, totalTd: 0
        } },
      { week: 16, date: '2033-12-25', kickoff: null,
        opponent: 'Arizona Cardinals', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 20 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 138, receivingYac: 82,
          receivingTd: 1, receivingLong: 28, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 1,
          receivingAvg: 15.3, totalYards: 138, totalTd: 1
        },
        bigPlays: [
          '28 yard game-winning receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=2:33|d=1|t=10]',
          'fumble lost [q=3|c=11:14|d=1|t=10]'
        ] },
      { week: 17, date: '2034-01-01', kickoff: null,
        opponent: 'Carolina Panthers', home: true, conference: false,
        result: { teamScore: 41, opponentScore: 34 }, booster: 'boost-2-5',
        stats: {
          receptions: 9, receivingYards: 154, receivingYac: 64,
          receivingTd: 1, receivingLong: 40, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 17.1, totalYards: 154, totalTd: 1
        },
        bigPlays: [
          '13 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=0:10|d=3|t=13]'
        ] },
      { week: 18, date: '2034-01-08', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 99, receivingYac: 55,
          receivingTd: 2, receivingLong: 35, targets: 13, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.1, totalYards: 99, totalTd: 2
        },
        bigPlays: [
          '35 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=1|c=4:59|d=2|t=4]',
          '12 yard game-winning receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=7:34|d=3|t=10]'
        ] },
      { week: 19, date: '2034-01-14', kickoff: null,
        name: 'NFC Wild Card',
        opponent: 'Los Angeles Rams', home: true, conference: false, playoff: true,
        result: { teamScore: 20, opponentScore: 38 }, booster: 'wager-for', line: 3.5,
        stats: {
          receptions: 10, receivingYards: 117, receivingYac: 43,
          receivingTd: 0, receivingLong: 23, targets: 14, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.7, totalYards: 117, totalTd: 0
        } },
    ],

    /* Isaac Vitel — New York Jets */
    'isaac-vitel': [
      { week:  1, date: '2033-09-11', kickoff: null,
        opponent: 'Baltimore Ravens', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 20 }, booster: null,
        stats: {
          completions: 25, attempts: 34, passingYards: 284,
          passingYac: 113, passingTd: 0, interceptions: 3, carries: 3,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 11.4, rating: 61.4, rushingAvg: -1
        } },
      { week:  2, date: '2033-09-18', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 17, opponentScore: 41 }, booster: null,
        stats: {
          completions: 20, attempts: 33, passingYards: 235,
          passingYac: 102, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 10, rushingTd: 0, rushingLong: 8, sacks: 3,
          fumbles: 0, passingAvg: 11.8, rating: 102.5, rushingAvg: 5
        },
        bigPlays: [
          '75 yard passing touchdown',
          '7 yard passing touchdown'
        ] },
      { week:  3, date: '2033-09-25', kickoff: null,
        opponent: 'Tennessee Titans', home: false, conference: false,
        result: { teamScore: 28, opponentScore: 39 }, booster: 'boost-2-0',
        stats: {
          completions: 23, attempts: 40, passingYards: 317,
          passingYac: 112, passingTd: 2, interceptions: 1, carries: 2,
          rushingYards: 4, rushingTd: 0, rushingLong: 5, sacks: 3,
          fumbles: 0, passingAvg: 13.8, rating: 89.3, rushingAvg: 2
        },
        bigPlays: [
          '3 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=1|c=6:15|d=1|t=3]',
          '21 yard passing touchdown [w=Jordyn Tyson|p=WR|e=4880281|q=4|c=1:12|d=4|t=2]',
          'interception thrown [w=Chris Cole|p=LB|e=5145410|q=1|c=13:40|d=3|t=6]'
        ] },
      { week:  4, date: '2033-10-02', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false, division: true,
        result: { teamScore: 17, opponentScore: 16 }, booster: 'boost-1-5',
        stats: {
          completions: 28, attempts: 39, passingYards: 377,
          passingYac: 149, passingTd: 2, interceptions: 0, carries: 3,
          rushingYards: 12, rushingTd: 0, rushingLong: 10, sacks: 5,
          fumbles: 2, passingAvg: 13.5, rating: 119.3, rushingAvg: 4
        },
        bigPlays: [
          '6 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=3|c=3:08|d=2|t=6]',
          '19 yard game-winning passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=4|c=2:12|d=3|t=18]',
          'fumble lost [w=Zion Elee|p=EDGE|e=5209297|q=1|c=13:29|d=1|t=10]',
          'fumble lost [w=Jack Campbell|p=LB|e=4569465|q=4|c=13:51|d=1|t=10]'
        ] },
      { week:  5, date: '2033-10-09', kickoff: null,
        opponent: 'Minnesota Vikings', home: true, conference: false,
        result: { teamScore: 41, opponentScore: 6 }, booster: 'boost-1-5',
        stats: {
          completions: 31, attempts: 33, passingYards: 356,
          passingYac: 95, passingTd: 3, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 11.5, rating: 141.9
        },
        bigPlays: [
          '9 yard passing touchdown [w=Jordyn Tyson|p=WR|e=4880281|q=1|c=2:02|d=1|t=9]',
          '18 yard passing touchdown [w=Jordan Faison|p=WR|e=5150424|q=2|c=13:39|d=2|t=8]',
          '14 yard passing touchdown [w=Jordyn Tyson|p=WR|e=4880281|q=4|c=14:25|d=1|t=14]'
        ] },
      { week:  6, date: '2033-10-16', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false, division: true,
        result: { teamScore: 17, opponentScore: 31 }, booster: 'boost-1-5',
        stats: {
          completions: 16, attempts: 33, passingYards: 194,
          passingYac: 66, passingTd: 2, interceptions: 1, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 12.1, rating: 74.6
        },
        bigPlays: [
          '4 yard passing touchdown [w=Jordyn Tyson|p=WR|e=4880281|q=2|c=12:52|d=1|t=4]',
          '15 yard passing touchdown [w=Jordyn Tyson|p=WR|e=4880281|q=4|c=5:27|d=1|t=10]',
          'interception thrown [w=Mosiah Epps|p=CB|e=5122047|q=1|c=6:42|d=3|t=7]'
        ] },
      { week:  7, date: '2033-10-23', kickoff: null,
        opponent: 'Chicago Bears', home: false, conference: false,
        result: { teamScore: 31, opponentScore: 34 }, booster: 'boost-1-5',
        stats: {
          completions: 28, attempts: 40, passingYards: 462,
          passingYac: 181, passingTd: 2, interceptions: 3, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 1, passingAvg: 16.5, rating: 94, rushingAvg: -1
        },
        bigPlays: [
          '8 yard passing touchdown [w=Jordan Faison|p=WR|e=5150424|q=1|c=3:28|d=2|t=8]',
          '66 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=3|c=7:36|d=3|t=20]',
          'interception thrown [w=Brauntae Johnson|p=S|e=5218506|q=2|c=11:26|d=2|t=12]',
          'fumble lost [w=Paul Clark|p=DI|e=5193296|q=3|c=6:39|d=1|t=10]',
          'interception thrown [w=Chase House|p=CB|e=5295594|q=4|c=7:32|d=1|t=10]',
          'interception thrown [w=Kingston Lopa|p=S|e=5087950|q=4|c=1:17|d=2|t=11]'
        ] },
      { week:  8, date: '2033-10-30', kickoff: null,
        opponent: 'New England Patriots', home: false, conference: false, division: true,
        result: { teamScore: 29, opponentScore: 19 }, booster: null,
        stats: {
          completions: 27, attempts: 39, passingYards: 327,
          passingYac: 92, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 12.1, rating: 111.8, rushingAvg: -1
        },
        bigPlays: [
          '5 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=1|c=5:39|d=1|t=5]',
          '49 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=1|c=1:16|d=1|t=10]'
        ] },
      { week:  9, date: '2033-11-06', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false,
        result: { teamScore: 19, opponentScore: 24 }, booster: null,
        stats: {
          completions: 25, attempts: 41, passingYards: 320,
          passingYac: 95, passingTd: 2, interceptions: 1, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 12.8, rating: 91.5
        },
        bigPlays: [
          '6 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=2|c=1:04|d=1|t=6]',
          '8 yard passing touchdown [w=Jordyn Tyson|p=WR|e=4880281|q=3|c=0:31|d=2|t=8]',
          'interception thrown [w=Cade Yacamelli|p=LB|e=4869341|q=4|c=1:49|d=1|t=10]'
        ] },
      { week: 10, date: '2033-11-13', kickoff: null,
        opponent: 'Seattle Seahawks', home: true, conference: false,
        result: { teamScore: 33, opponentScore: 17 }, booster: null,
        stats: {
          completions: 24, attempts: 40, passingYards: 290,
          passingYac: 130, passingTd: 2, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 4,
          fumbles: 0, passingAvg: 12.1, rating: 99
        },
        bigPlays: [
          '5 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=2|c=10:53|d=2|t=5]',
          '24 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=3|c=2:42|d=2|t=6]'
        ] },
      { week: 11, date: '2033-11-20', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 12, date: '2033-11-27', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false,
        result: { teamScore: 35, opponentScore: 13 }, booster: null,
        stats: {
          completions: 22, attempts: 28, passingYards: 191,
          passingYac: 72, passingTd: 2, interceptions: 1, carries: 3,
          rushingYards: 1, rushingTd: 0, rushingLong: 0, sacks: 0,
          fumbles: 0, passingAvg: 8.7, rating: 104, rushingAvg: 0.3
        },
        bigPlays: [
          '3 yard passing touchdown [w=Sam Roush|p=TE|e=4685504|q=1|c=5:36|d=2|t=3]',
          '17 yard passing touchdown [w=Jamal Rule|p=RB|e=5290565|q=2|c=6:11|d=3|t=7]',
          'interception thrown [w=Bryce Hunter|p=LB|e=4565180|q=2|c=13:35|d=2|t=11]'
        ] },
      { week: 13, date: '2033-12-04', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false, division: true,
        result: { teamScore: 20, opponentScore: 17 }, booster: null,
        stats: {
          completions: 22, attempts: 32, passingYards: 270,
          passingYac: 63, passingTd: 0, interceptions: 1, carries: 2,
          rushingYards: 2, rushingTd: 0, rushingLong: 3, sacks: 3,
          fumbles: 0, passingAvg: 12.3, rating: 81.5, rushingAvg: 1
        },
        bigPlays: [
          'interception thrown [w=Brandon Arrington|p=CB|e=5179200|q=2|c=5:46|d=1|t=15]'
        ] },
      { week: 14, date: '2033-12-11', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false,
        result: { teamScore: 22, opponentScore: 28 }, booster: null,
        stats: {
          completions: 28, attempts: 37, passingYards: 335,
          passingYac: 135, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 1, rushingTd: 0, rushingLong: 2, sacks: 0,
          fumbles: 0, passingAvg: 12, rating: 120.9, rushingAvg: 0.5
        },
        bigPlays: [
          '4 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=2|c=2:00|d=2|t=4]',
          '48 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=3|c=12:24|d=1|t=10]'
        ] },
      { week: 15, date: '2033-12-18', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false,
        result: { teamScore: 18, opponentScore: 20 }, booster: null,
        stats: {
          completions: 23, attempts: 32, passingYards: 275,
          passingYac: 113, passingTd: 2, interceptions: 0, carries: 1,
          rushingYards: 1, rushingTd: 0, rushingLong: 1, sacks: 1,
          fumbles: 0, passingAvg: 12, rating: 118.6, rushingAvg: 1
        },
        bigPlays: [
          '12 yard passing touchdown [w=Jordan Faison|p=WR|e=5150424|q=3|c=5:34|d=3|t=11]',
          '20 yard passing touchdown [w=Jordan Faison|p=WR|e=5150424|q=4|c=6:35|d=3|t=4]'
        ] },
      { week: 16, date: '2033-12-25', kickoff: null,
        opponent: 'Detroit Lions', home: true, conference: false,
        result: { teamScore: 22, opponentScore: 39 }, booster: null,
        stats: {
          completions: 24, attempts: 33, passingYards: 263,
          passingYac: 91, passingTd: 3, interceptions: 2, carries: 1,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 11, rating: 100.9, rushingAvg: 0
        },
        bigPlays: [
          '3 yard passing touchdown [w=Jordan Faison|p=WR|e=5150424|q=1|c=9:45|d=2|t=3]',
          '3 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=2|c=5:34|d=1|t=3]',
          '29 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=3|c=6:27|d=1|t=10]',
          '95 yard pick-six thrown [w=Elias Rudolph|p=LB|e=5079588|q=3|c=5:01|d=1|t=10]',
          'interception thrown [w=Tyran Chappell|p=CB|e=5225872|q=4|c=1:32|d=1|t=10]'
        ] },
      { week: 17, date: '2034-01-01', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false, division: true,
        result: { teamScore: 49, opponentScore: 17 }, booster: null,
        stats: {
          completions: 27, attempts: 33, passingYards: 364,
          passingYac: 146, passingTd: 4, interceptions: 1, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 13.5, rating: 139.6
        },
        bigPlays: [
          '27 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=1|c=12:14|d=1|t=10]',
          '20 yard passing touchdown [w=Jamal Rule|p=RB|e=5290565|q=2|c=11:41|d=2|t=4]',
          '5 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=2|c=1:22|d=2|t=5]',
          '17 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=4|c=14:24|d=3|t=8]',
          'interception thrown [w=Jireh Edwards|p=S|e=5159008|q=2|c=0:19|d=1|t=3]'
        ] },
      { week: 18, date: '2034-01-08', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false, division: true,
        result: { teamScore: 13, opponentScore: 20 }, booster: null,
        stats: {
          completions: 16, attempts: 21, passingYards: 128,
          passingYac: 48, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 6, rushingTd: 0, rushingLong: 5, sacks: 4,
          fumbles: 0, passingAvg: 8, rating: 122.7, rushingAvg: 3
        },
        bigPlays: [
          '2 yard passing touchdown [w=Jamal Rule|p=RB|e=5290565|q=1|c=2:33|d=3|t=2]',
          '8 yard passing touchdown [w=Jordyn Tyson|p=WR|e=4880281|q=4|c=12:17|d=1|t=8]'
        ] },
    ],

    /* Sam Stogsdill — Kansas City Chiefs */
    'sam-stogsdill': [
      { week:  1, date: '2033-09-11', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, hurt: { injury: 'Knee', weeks: 1 },
        result: { teamScore: 18, opponentScore: 32 }, booster: null,
        stats: {
          carries: 9, rushingYards: 36, rushingTd: 0, rushingLong: 7,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 1, fumbles: 0,
          rushingAvg: 4, totalYards: 36, totalTd: 0
        } },
      { week:  2, date: '2033-09-18', kickoff: null,
        opponent: 'New York Jets', home: true, conference: false, injured: true, injury: 'Knee', health: 80,
        result: { teamScore: 41, opponentScore: 17 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week:  3, date: '2033-09-25', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false,
        result: { teamScore: 45, opponentScore: 20 }, booster: 'boost-2-5',
        stats: {
          carries: 22, rushingYards: 199, rushingTd: 3, rushingLong: 44,
          receptions: 3, receivingYards: 39, receivingYac: 30,
          receivingTd: 0, receivingLong: 23, targets: 3, fumbles: 0,
          rushingAvg: 9, receivingAvg: 13, totalYards: 238, totalTd: 3
        },
        bigPlays: [
          '44 yard rushing touchdown [q=1|c=9:43|d=1|t=10]',
          '1 yard rushing touchdown [q=4|c=8:12|d=2|t=1]',
          '7 yard rushing touchdown [q=4|c=6:24|d=3|t=5]'
        ] },
      { week:  4, date: '2033-10-02', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 18, opponentScore: 24 }, booster: 'boost-2-0',
        stats: {
          carries: 16, rushingYards: 54, rushingTd: 1, rushingLong: 7,
          receptions: 3, receivingYards: 72, receivingYac: 68,
          receivingTd: 1, receivingLong: 39, targets: 3, fumbles: 0,
          rushingAvg: 3.4, receivingAvg: 24, totalYards: 126, totalTd: 2
        },
        bigPlays: [
          '39 yard receiving touchdown [w=Trevor Lawrence|p=QB|e=4360310|q=4|c=14:14|d=1|t=20]',
          '1 yard rushing touchdown [q=4|c=5:58|d=3|t=1]'
        ] },
      { week:  5, date: '2033-10-09', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  6, date: '2033-10-16', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false,
        result: { teamScore: 26, opponentScore: 14 }, booster: null,
        stats: {
          carries: 12, rushingYards: 29, rushingTd: 0, rushingLong: 5,
          receptions: 1, receivingYards: 1, receivingYac: 0,
          receivingTd: 0, receivingLong: 1, targets: 1, fumbles: 1,
          rushingAvg: 2.4, receivingAvg: 1, totalYards: 30, totalTd: 0
        },
        bigPlays: [
          'fumble lost [q=3|c=5:15|d=3|t=2]'
        ] },
      { week:  7, date: '2033-10-23', kickoff: null,
        opponent: 'Carolina Panthers', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 35 }, booster: null,
        stats: {
          carries: 15, rushingYards: 58, rushingTd: 0, rushingLong: 12,
          receptions: 2, receivingYards: 10, receivingYac: 5,
          receivingTd: 0, receivingLong: 8, targets: 3, fumbles: 0,
          rushingAvg: 3.9, receivingAvg: 5, totalYards: 68, totalTd: 0
        } },
      { week:  8, date: '2033-10-30', kickoff: null,
        opponent: 'Denver Broncos', home: false, conference: false, division: true, overtime: true,
        result: { teamScore: 26, opponentScore: 20 }, booster: null,
        stats: {
          carries: 16, rushingYards: 115, rushingTd: 2, rushingLong: 27,
          receptions: 2, receivingYards: 21, receivingYac: 21,
          receivingTd: 0, receivingLong: 23, targets: 2, fumbles: 0,
          rushingAvg: 7.2, receivingAvg: 10.5, totalYards: 136, totalTd: 2
        },
        bigPlays: [
          '27 yard rushing touchdown [q=1|c=6:31|d=3|t=6]',
          '11 yard game-winning rushing touchdown [q=5|c=8:23|d=4|t=2]'
        ] },
      { week:  9, date: '2033-11-06', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 6 }, booster: null,
        stats: {
          carries: 21, rushingYards: 90, rushingTd: 2, rushingLong: 20,
          receptions: 3, receivingYards: 24, receivingYac: 16,
          receivingTd: 0, receivingLong: 15, targets: 3, fumbles: 0,
          rushingAvg: 4.3, receivingAvg: 8, totalYards: 114, totalTd: 2
        },
        bigPlays: [
          '19 yard rushing touchdown [q=1|c=9:19|d=1|t=10]',
          '1 yard rushing touchdown [q=4|c=6:00|d=1|t=1]'
        ] },
      { week: 10, date: '2033-11-13', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false, division: true,
        result: { teamScore: 25, opponentScore: 15 }, booster: null,
        stats: {
          carries: 21, rushingYards: 130, rushingTd: 2, rushingLong: 29,
          receptions: 4, receivingYards: 37, receivingYac: 18,
          receivingTd: 0, receivingLong: 15, targets: 4, fumbles: 0,
          rushingAvg: 6.2, receivingAvg: 9.3, totalYards: 167, totalTd: 2
        },
        bigPlays: [
          '16 yard rushing touchdown [q=1|c=7:41|d=2|t=7]',
          '29 yard rushing touchdown [q=4|c=14:22|d=2|t=5]'
        ] },
      { week: 11, date: '2033-11-20', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false, division: true,
        result: { teamScore: 36, opponentScore: 13 }, booster: null,
        stats: {
          carries: 20, rushingYards: 103, rushingTd: 2, rushingLong: 21,
          receptions: 3, receivingYards: 42, receivingYac: 22,
          receivingTd: 0, receivingLong: 28, targets: 3, fumbles: 0,
          rushingAvg: 5.2, receivingAvg: 14, totalYards: 145, totalTd: 2
        },
        bigPlays: [
          '1 yard rushing touchdown [q=2|c=11:19|d=2|t=1]',
          '5 yard rushing touchdown [q=4|c=2:37|d=2|t=5]'
        ] },
      { week: 12, date: '2033-11-27', kickoff: null,
        opponent: 'Los Angeles Chargers', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 16, opponentScore: 13 }, booster: 'boost-2-0',
        stats: {
          carries: 14, rushingYards: 104, rushingTd: 0, rushingLong: 40,
          receptions: 4, receivingYards: 53, receivingYac: 27,
          receivingTd: 0, receivingLong: 25, targets: 6, fumbles: 0,
          rushingAvg: 7.4, receivingAvg: 13.3, totalYards: 157, totalTd: 0
        } },
      { week: 13, date: '2033-12-04', kickoff: null,
        opponent: 'New York Giants', home: true, conference: false,
        result: { teamScore: 41, opponentScore: 27 }, booster: 'boost-2-5',
        stats: {
          carries: 23, rushingYards: 211, rushingTd: 2, rushingLong: 67,
          receptions: 4, receivingYards: 22, receivingYac: 1,
          receivingTd: 0, receivingLong: 11, targets: 5, fumbles: 0,
          rushingAvg: 9.2, receivingAvg: 5.5, totalYards: 233, totalTd: 2
        },
        bigPlays: [
          '67 yard rushing touchdown [q=2|c=14:21|d=3|t=2]',
          '3 yard rushing touchdown [q=3|c=1:31|d=2|t=3]'
        ] },
      { week: 14, date: '2033-12-11', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 19, opponentScore: 13 }, booster: null,
        stats: {
          carries: 17, rushingYards: 110, rushingTd: 1, rushingLong: 49,
          receptions: 4, receivingYards: 53, receivingYac: 31,
          receivingTd: 0, receivingLong: 38, targets: 5, fumbles: 0,
          rushingAvg: 6.5, receivingAvg: 13.3, totalYards: 163, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=2|c=2:00|d=1|t=1]'
        ] },
      { week: 15, date: '2033-12-18', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false,
        result: { teamScore: 30, opponentScore: 16 }, booster: 'boost-2-0',
        stats: {
          carries: 21, rushingYards: 69, rushingTd: 0, rushingLong: 11,
          receptions: 2, receivingYards: 5, receivingYac: 3,
          receivingTd: 0, receivingLong: 5, targets: 2, fumbles: 0,
          rushingAvg: 3.3, receivingAvg: 2.5, totalYards: 74, totalTd: 0
        } },
      { week: 16, date: '2033-12-25', kickoff: null,
        opponent: 'Cleveland Browns', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 13 }, booster: null,
        stats: {
          carries: 20, rushingYards: 85, rushingTd: 1, rushingLong: 10,
          receptions: 3, receivingYards: 61, receivingYac: 46,
          receivingTd: 0, receivingLong: 44, targets: 3, fumbles: 0,
          rushingAvg: 4.3, receivingAvg: 20.3, totalYards: 146, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=2|c=6:10|d=1|t=1]'
        ] },
      { week: 17, date: '2034-01-01', kickoff: null,
        opponent: 'Los Angeles Chargers', home: false, conference: false, division: true,
        result: { teamScore: 34, opponentScore: 21 }, booster: null,
        stats: {
          carries: 25, rushingYards: 95, rushingTd: 0, rushingLong: 14,
          receptions: 4, receivingYards: 33, receivingYac: 20,
          receivingTd: 0, receivingLong: 14, targets: 4, fumbles: 0,
          rushingAvg: 3.8, receivingAvg: 8.3, totalYards: 128, totalTd: 0
        } },
      { week: 18, date: '2034-01-08', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false,
        result: { teamScore: 23, opponentScore: 24 }, booster: null,
        stats: {
          carries: 13, rushingYards: 33, rushingTd: 0, rushingLong: 15,
          receptions: 1, receivingYards: 14, receivingYac: 11,
          receivingTd: 0, receivingLong: 14, targets: 2, fumbles: 0,
          rushingAvg: 2.5, receivingAvg: 14, totalYards: 47, totalTd: 0
        } },
      { week: 20, date: '2034-01-21', kickoff: null,
        name: 'AFC Divisional Round',
        opponent: 'Tennessee Titans', home: true, conference: false, playoff: true,
        result: { teamScore: 40, opponentScore: 13 }, booster: null,
        stats: {
          carries: 27, rushingYards: 147, rushingTd: 2, rushingLong: 15,
          receptions: 4, receivingYards: 32, receivingYac: 18,
          receivingTd: 0, receivingLong: 13, targets: 5, fumbles: 0,
          rushingAvg: 5.4, receivingAvg: 8, totalYards: 179, totalTd: 2
        },
        bigPlays: [
          '3 yard rushing touchdown [q=3|c=7:40|d=1|t=3]',
          '14 yard rushing touchdown [q=4|c=0:24|d=3|t=2]'
        ] },
      { week: 21, date: '2034-01-29', kickoff: null,
        name: 'AFC Championship',
        opponent: 'Miami Dolphins', home: true, conference: false, playoff: true,
        result: { teamScore: 33, opponentScore: 10 }, booster: null,
        stats: {
          carries: 16, rushingYards: 129, rushingTd: 0, rushingLong: 27,
          receptions: 2, receivingYards: 22, receivingYac: 14,
          receivingTd: 0, receivingLong: 22, targets: 2, fumbles: 0,
          rushingAvg: 8.1, receivingAvg: 11, totalYards: 151, totalTd: 0
        } },
      { week: 22, date: '2034-02-12', kickoff: null,
        name: 'Super Bowl LXVIII',
        opponent: 'Detroit Lions', home: false, conference: false, neutral: true, playoff: true,
        result: { teamScore: 21, opponentScore: 16 }, booster: null,
        stats: {
          carries: 11, rushingYards: 39, rushingTd: 0, rushingLong: 14,
          receptions: 4, receivingYards: 18, receivingYac: 11,
          receivingTd: 0, receivingLong: 7, targets: 4, fumbles: 0,
          rushingAvg: 3.5, receivingAvg: 4.5, totalYards: 57, totalTd: 0
        } },
    ],

    /* Jaykeb Stewart — Houston Texans */
    'jaykeb-stewart': [
      { week:  1, date: '2033-09-11', kickoff: null,
        opponent: 'Cleveland Browns', home: false, conference: false,
        result: { teamScore: 19, opponentScore: 27 }, booster: null,
        stats: {
          completions: 26, attempts: 41, passingYards: 291,
          passingYac: 116, passingTd: 2, interceptions: 0, carries: 3,
          rushingYards: 3, rushingTd: 0, rushingLong: 3, sacks: 3,
          fumbles: 0, passingAvg: 11.2, rating: 100.8, rushingAvg: 1
        },
        bigPlays: [
          '6 yard passing touchdown',
          '15 yard passing touchdown'
        ] },
      { week:  2, date: '2033-09-18', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 21 }, booster: null,
        stats: {
          completions: 29, attempts: 39, passingYards: 268,
          passingYac: 129, passingTd: 3, interceptions: 0, carries: 3,
          rushingYards: -1, rushingTd: 0, rushingLong: 1, sacks: 0,
          fumbles: 0, passingAvg: 9.2, rating: 118.3, rushingAvg: -0.3
        },
        bigPlays: [
          '2 yard passing touchdown',
          '16 yard passing touchdown',
          '12 yard passing touchdown'
        ] },
      { week:  3, date: '2033-09-25', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 37, opponentScore: 21 }, booster: null,
        stats: {
          completions: 20, attempts: 34, passingYards: 311,
          passingYac: 180, passingTd: 1, interceptions: 0, carries: 1,
          rushingYards: 7, rushingTd: 0, rushingLong: 7, sacks: 1,
          fumbles: 0, passingAvg: 15.6, rating: 99, rushingAvg: 7
        },
        bigPlays: [
          '9 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=3|c=3:37|d=1|t=9]'
        ] },
      { week:  4, date: '2033-10-02', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 18 }, booster: null,
        stats: {
          completions: 21, attempts: 27, passingYards: 214,
          passingYac: 83, passingTd: 1, interceptions: 1, carries: 3,
          rushingYards: 3, rushingTd: 0, rushingLong: 5, sacks: 3,
          fumbles: 0, passingAvg: 10.2, rating: 96.6, rushingAvg: 1
        },
        bigPlays: [
          '22 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=2|c=3:57|d=2|t=5]',
          'interception thrown [w=Elijah Satchell|p=LB|e=5289316|q=1|c=5:25|d=2|t=15]'
        ] },
      { week:  5, date: '2033-10-09', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false, division: true,
        result: { teamScore: 34, opponentScore: 14 }, booster: null,
        stats: {
          completions: 24, attempts: 32, passingYards: 299,
          passingYac: 72, passingTd: 4, interceptions: 0, carries: 2,
          rushingYards: 3, rushingTd: 0, rushingLong: 0, sacks: 0,
          fumbles: 0, passingAvg: 12.5, rating: 143.1, rushingAvg: 1.5
        },
        bigPlays: [
          '16 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=1|c=10:41|d=2|t=5]',
          '16 yard passing touchdown [w=Max Gerlich|p=WR|e=5207798|q=1|c=0:23|d=1|t=10]',
          '43 yard passing touchdown [w=George Pickens|p=WR|e=4426354|q=2|c=1:05|d=1|t=10]',
          '14 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=3|c=6:16|d=2|t=1]'
        ] },
      { week:  6, date: '2033-10-16', kickoff: null,
        opponent: 'Chicago Bears', home: true, conference: false,
        result: { teamScore: 10, opponentScore: 6 }, booster: null,
        stats: {
          completions: 26, attempts: 37, passingYards: 228,
          passingYac: 55, passingTd: 1, interceptions: 0, carries: 2,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 8.8, rating: 95.3, rushingAvg: -1
        },
        bigPlays: [
          '10 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=1|c=7:50|d=2|t=10]'
        ] },
      { week:  7, date: '2033-10-23', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  8, date: '2033-10-30', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 16 }, booster: null,
        stats: {
          completions: 30, attempts: 37, passingYards: 253,
          passingYac: 105, passingTd: 2, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 4,
          fumbles: 0, passingAvg: 8.4, rating: 113.2
        },
        bigPlays: [
          '5 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=3|c=8:39|d=1|t=5]',
          '9 yard passing touchdown [w=George Pickens|p=WR|e=4426354|q=4|c=7:53|d=2|t=3]'
        ] },
      { week:  9, date: '2033-11-06', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 15, opponentScore: 20 }, booster: null,
        stats: {
          completions: 33, attempts: 47, passingYards: 299,
          passingYac: 86, passingTd: 0, interceptions: 0, carries: 1,
          rushingYards: 6, rushingTd: 0, rushingLong: 6, sacks: 2,
          fumbles: 0, passingAvg: 9.1, rating: 87.1, rushingAvg: 6
        } },
      { week: 10, date: '2033-11-13', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 34, opponentScore: 37 }, booster: null,
        stats: {
          completions: 45, attempts: 65, passingYards: 502,
          passingYac: 155, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 4, rushingTd: 1, rushingLong: 2, sacks: 6,
          fumbles: 0, passingAvg: 11.2, rating: 102.2, rushingAvg: 2
        },
        bigPlays: [
          '2 yard rushing touchdown [q=3|c=6:42|d=3|t=2]',
          '1 yard passing touchdown [w=George Pickens|p=WR|e=4426354|q=4|c=6:46|d=2|t=1]',
          '1 yard passing touchdown [w=George Pickens|p=WR|e=4426354|q=4|c=3:26|d=1|t=1]'
        ] },
      { week: 11, date: '2033-11-20', kickoff: null,
        opponent: 'Tennessee Titans', home: false, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 30 }, booster: null,
        stats: {
          completions: 31, attempts: 43, passingYards: 346,
          passingYac: 132, passingTd: 2, interceptions: 1, carries: 1,
          rushingYards: 3, rushingTd: 0, rushingLong: 3, sacks: 3,
          fumbles: 0, passingAvg: 11.2, rating: 101.5, rushingAvg: 3
        },
        bigPlays: [
          '4 yard passing touchdown [w=Max Gerlich|p=WR|e=5207798|q=4|c=11:08|d=4|t=4]',
          '32 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=4|c=0:09|d=1|t=10]',
          'interception thrown [w=Chris Peal|p=CB|e=4870944|q=2|c=0:45|d=1|t=6]'
        ] },
      { week: 12, date: '2033-11-27', kickoff: null,
        opponent: 'Indianapolis Colts', home: false, conference: false, division: true,
        result: { teamScore: 22, opponentScore: 25 }, booster: null,
        stats: {
          completions: 35, attempts: 57, passingYards: 390,
          passingYac: 119, passingTd: 2, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 0,
          fumbles: 0, passingAvg: 11.1, rating: 93.5
        },
        bigPlays: [
          '10 yard passing touchdown [w=Luke Musgrave|p=TE|e=4428085|q=1|c=3:14|d=2|t=5]',
          '10 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=4|c=4:13|d=4|t=10]'
        ] },
      { week: 13, date: '2033-12-04', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false,
        result: { teamScore: 20, opponentScore: 24 }, booster: null,
        stats: {
          completions: 25, attempts: 34, passingYards: 233,
          passingYac: 86, passingTd: 1, interceptions: 1, carries: 2,
          rushingYards: 6, rushingTd: 0, rushingLong: 4, sacks: 1,
          fumbles: 0, passingAvg: 9.3, rating: 89.5, rushingAvg: 3
        },
        bigPlays: [
          "8 yard passing touchdown [w=Ja'Marr Chase|p=WR|e=4362628|q=4|c=11:09|d=1|t=8]",
          'interception thrown [w=Langston Lewis|p=CB|e=4869694|q=3|c=14:54|d=1|t=10]'
        ] },
      { week: 14, date: '2033-12-11', kickoff: null,
        opponent: 'Seattle Seahawks', home: false, conference: false, overtime: true,
        result: { teamScore: 24, opponentScore: 27 }, booster: 'boost-1-5',
        stats: {
          completions: 25, attempts: 33, passingYards: 307,
          passingYac: 76, passingTd: 2, interceptions: 0, carries: 1,
          rushingYards: 8, rushingTd: 0, rushingLong: 8, sacks: 1,
          fumbles: 0, passingAvg: 12.3, rating: 124.2, rushingAvg: 8
        },
        bigPlays: [
          '6 yard passing touchdown [w=George Pickens|p=WR|e=4426354|q=1|c=7:20|d=3|t=6]',
          '24 yard passing touchdown [w=Max Gerlich|p=WR|e=5207798|q=2|c=0:57|d=1|t=10]'
        ] },
      { week: 15, date: '2033-12-18', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: true, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 10 }, booster: 'boost-1-5',
        stats: {
          completions: 32, attempts: 38, passingYards: 340,
          passingYac: 96, passingTd: 2, interceptions: 0, carries: 4,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 10.6, rating: 121.5, rushingAvg: -0.7
        },
        bigPlays: [
          '1 yard passing touchdown [w=Ashton Jeanty|p=RB|e=4890973|q=2|c=6:59|d=3|t=1]',
          '5 yard passing touchdown [w=Max Gerlich|p=WR|e=5207798|q=2|c=0:29|d=3|t=1]'
        ] },
      { week: 16, date: '2033-12-25', kickoff: null,
        opponent: 'Baltimore Ravens', home: true, conference: false,
        result: { teamScore: 34, opponentScore: 10 }, booster: 'boost-1-5',
        stats: {
          completions: 28, attempts: 38, passingYards: 299,
          passingYac: 79, passingTd: 1, interceptions: 0, carries: 1,
          rushingYards: 7, rushingTd: 0, rushingLong: 7, sacks: 3,
          fumbles: 0, passingAvg: 10.7, rating: 105, rushingAvg: 7
        },
        bigPlays: [
          '17 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=3|c=1:37|d=1|t=10]'
        ] },
      { week: 17, date: '2034-01-01', kickoff: null,
        opponent: 'San Francisco 49ers', home: true, conference: false,
        result: { teamScore: 17, opponentScore: 12 }, booster: 'boost-2-0',
        stats: {
          completions: 26, attempts: 33, passingYards: 315,
          passingYac: 96, passingTd: 2, interceptions: 0, carries: 4,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 12.1, rating: 126.6, rushingAvg: -0.7
        },
        bigPlays: [
          "13 yard passing touchdown [w=Ja'Marr Chase|p=WR|e=4362628|q=1|c=8:42|d=2|t=7]",
          '9 yard passing touchdown [w=Matt Fuller|p=RB|e=5145737|q=1|c=6:26|d=3|t=5]'
        ] },
      { week: 18, date: '2034-01-08', kickoff: null,
        opponent: 'Arizona Cardinals', home: false, conference: false, hurt: { injury: 'Lisfranc Injury', weeks: 11 },
        result: { teamScore: 14, opponentScore: 31 }, booster: 'boost-2-0',
        stats: {
          completions: 9, attempts: 14, passingYards: 129, passingYac: 23,
          passingTd: 0, interceptions: 0, carries: 0, rushingYards: 0,
          rushingTd: 0, rushingLong: 0, sacks: 2, fumbles: 0,
          passingAvg: 14.3, rating: 94
        } },
    ],
  }
};
