/* ==========================================================================
   EGE Football — the 2034 season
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
   games, and the ones before it are the ones he played for `from`. `to`
   is null while he is nobody's, with `retired: true` once he has retired.
   ========================================================================== */

window.EGE = window.EGE || {};
EGE.stats = EGE.stats || {};

EGE.stats[2034] = {
  season: 2034,
  level: 'NFL',

  /* Weeks the NFL Sim tab stored, written in here, and when each was
     saved: a stored week saved after this replaces the file's. */
  stored: {
    1: '2026-12-14T02:19:02.764Z',
    2: '2026-12-14T03:33:21.662Z',
    3: '2026-12-14T16:56:05.399Z',
    4: '2026-12-14T22:26:59.915Z',
    5: '2026-12-15T02:17:10.561Z',
    6: '2026-12-15T23:06:12.317Z',
    7: '2026-12-16T02:27:27.665Z',
    8: '2026-12-16T19:30:16.564Z',
    9: '2026-12-16T21:17:09.528Z',
    10: '2026-12-17T14:49:18.114Z',
    11: '2026-12-17T15:57:32.656Z',
    12: '2026-12-17T17:51:14.588Z',
    13: '2026-12-19T19:05:43.464Z',
    14: '2026-12-19T23:53:24.250Z',
    15: '2026-12-20T18:05:32.397Z',
    16: '2026-12-21T15:30:44.911Z',
    17: '2026-12-21T15:31:54.571Z',
    18: '2026-12-21T16:53:34.230Z',
    19: '2026-12-21T23:02:07.751Z',
    20: '2026-12-22T15:32:52.818Z',
    21: '2026-12-23T00:54:22.028Z',
    22: '2026-12-23T02:12:19.135Z'
  },

  /* The six traded in the NFL sim: from `week` on his games are the
     games of `to`, his team then, and the ones before it are as he
     played them. */
  trades: {
    'sam-stogsdill': [
      { week: 1, from: 'kansasCity', to: 'newYorkGiants' }
    ],
    'andrew-parr': [
      { week: 2, from: 'kansasCity', to: 'chicago' }
    ]
  },

  games: {

    /* Andrew Parr — Kansas City Chiefs, then Chicago Bears */
    'andrew-parr': [
      { week:  1, date: '2034-09-10', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false,
        result: { teamScore: 7, opponentScore: 21 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 44, receivingYac: 2,
          receivingTd: 0, receivingLong: 16, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.3, totalYards: 44, totalTd: 0
        } },
      { week:  2, date: '2034-09-17', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false,
        result: { teamScore: 20, opponentScore: 23 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 23, receivingYac: 5,
          receivingTd: 0, receivingLong: 11, targets: 4, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 5.8, totalYards: 23, totalTd: 0
        } },
      { week:  3, date: '2034-09-24', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false,
        result: { teamScore: 31, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 2, receivingYards: 43, receivingYac: 22,
          receivingTd: 1, receivingLong: 39, targets: 3, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 21.5, totalYards: 43, totalTd: 1
        },
        bigPlays: [
          '4 yard receiving touchdown [w=Jayden Daniels|p=QB|e=4426348|q=4|c=10:17|d=1|t=4]'
        ] },
      { week:  4, date: '2034-10-01', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false, division: true,
        result: { teamScore: 23, opponentScore: 17 }, booster: 'wager-for', line: -1.5,
        stats: {
          receptions: 4, receivingYards: 31, receivingYac: 10,
          receivingTd: 0, receivingLong: 11, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.8, totalYards: 31, totalTd: 0
        } },
      { week:  5, date: '2034-10-08', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  6, date: '2034-10-15', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 37, opponentScore: 17 }, booster: 'boost-2-5',
        stats: {
          receptions: 10, receivingYards: 171, receivingYac: 69,
          receivingTd: 2, receivingLong: 55, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 17.1, totalYards: 171, totalTd: 2
        },
        bigPlays: [
          '55 yard receiving touchdown [w=Jayden Daniels|p=QB|e=4426348|q=3|c=8:37|d=1|t=10]',
          '9 yard receiving touchdown [w=Jayden Daniels|p=QB|e=4426348|q=3|c=6:12|d=3|t=9]'
        ] },
      { week:  7, date: '2034-10-22', kickoff: null,
        opponent: 'New York Giants', home: false, conference: false,
        result: { teamScore: 10, opponentScore: 17 }, booster: 'boost-2-5',
        stats: {
          receptions: 8, receivingYards: 64, receivingYac: 22,
          receivingTd: 0, receivingLong: 20, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8, totalYards: 64, totalTd: 0
        } },
      { week:  8, date: '2034-10-29', kickoff: null,
        opponent: 'Los Angeles Chargers', home: true, conference: false,
        result: { teamScore: 24, opponentScore: 3 }, booster: 'wager-for', line: -5.5,
        stats: {
          receptions: 7, receivingYards: 46, receivingYac: 3,
          receivingTd: 0, receivingLong: 12, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.6, totalYards: 46, totalTd: 0
        } },
      { week:  9, date: '2034-11-05', kickoff: null,
        opponent: 'Los Angeles Rams', home: true, conference: false,
        result: { teamScore: 6, opponentScore: 34 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 59, receivingYac: 20,
          receivingTd: 0, receivingLong: 15, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.6, totalYards: 59, totalTd: 0
        } },
      { week: 10, date: '2034-11-12', kickoff: null,
        opponent: 'Atlanta Falcons', home: false, conference: false,
        result: { teamScore: 17, opponentScore: 14 }, booster: null,
        stats: {
          receptions: 2, receivingYards: 22, receivingYac: 1,
          receivingTd: 0, receivingLong: 19, targets: 2, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11, totalYards: 22, totalTd: 0
        } },
      { week: 11, date: '2034-11-19', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, overtime: true,
        result: { teamScore: 13, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 82, receivingYac: 33,
          receivingTd: 0, receivingLong: 29, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 10.3, totalYards: 82, totalTd: 0
        } },
      { week: 12, date: '2034-11-26', kickoff: null,
        opponent: 'Minnesota Vikings', home: false, conference: false, division: true,
        result: { teamScore: 17, opponentScore: 27 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 33, receivingYac: 5,
          receivingTd: 1, receivingLong: 20, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 4.7, totalYards: 33, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown [w=Jayden Daniels|p=QB|e=4426348|q=4|c=6:25|d=1|t=1]'
        ] },
      { week: 13, date: '2034-12-03', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false,
        result: { teamScore: 10, opponentScore: 20 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 21, receivingYac: 4,
          receivingTd: 0, receivingLong: 6, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 5.3, totalYards: 21, totalTd: 0
        } },
      { week: 14, date: '2034-12-10', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false, division: true, overtime: true,
        result: { teamScore: 16, opponentScore: 19 }, booster: null,
        stats: {
          receptions: 1, receivingYards: 6, receivingYac: 0,
          receivingTd: 0, receivingLong: 6, targets: 4, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6, totalYards: 6, totalTd: 0
        } },
      { week: 15, date: '2034-12-17', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 11, opponentScore: 16 }, booster: null,
        stats: {
          receptions: 1, receivingYards: 6, receivingYac: 3,
          receivingTd: 0, receivingLong: 6, targets: 3, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6, totalYards: 6, totalTd: 0
        } },
      { week: 16, date: '2034-12-24', kickoff: null,
        opponent: 'Detroit Lions', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 30, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 73, receivingYac: 19,
          receivingTd: 0, receivingLong: 21, targets: 11, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 9.1, totalYards: 73, totalTd: 0
        } },
      { week: 17, date: '2034-12-31', kickoff: null,
        opponent: 'Minnesota Vikings', home: true, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 2, receivingYards: 16, receivingYac: 8,
          receivingTd: 0, receivingLong: 12, targets: 3, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8, totalYards: 16, totalTd: 0
        } },
      { week: 18, date: '2035-01-07', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false,
        result: { teamScore: 20, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 11, receivingYards: 88, receivingYac: 42,
          receivingTd: 1, receivingLong: 27, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 8, totalYards: 88, totalTd: 1
        },
        bigPlays: [
          '27 yard receiving touchdown [w=Jayden Daniels|p=QB|e=4426348|q=2|c=10:12|d=1|t=10]'
        ] },
      { week: 19, date: '2035-01-13', kickoff: null,
        name: 'NFC Wild Card',
        opponent: 'Los Angeles Rams', home: true, conference: false, playoff: true,
        result: { teamScore: 19, opponentScore: 9 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 52, receivingYac: 22,
          receivingTd: 0, receivingLong: 13, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.4, totalYards: 52, totalTd: 0
        } },
      { week: 20, date: '2035-01-20', kickoff: null,
        name: 'NFC Divisional Round',
        opponent: 'New York Giants', home: false, conference: false, playoff: true,
        result: { teamScore: 46, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 2, receivingYards: 22, receivingYac: 8,
          receivingTd: 0, receivingLong: 12, targets: 6, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11, totalYards: 22, totalTd: 0
        } },
      { week: 21, date: '2035-01-28', kickoff: null,
        name: 'NFC Championship',
        opponent: 'Arizona Cardinals', home: false, conference: false, playoff: true,
        result: { teamScore: 16, opponentScore: 45 }, booster: null,
        stats: {
          receptions: 4, receivingYards: 25, receivingYac: 6,
          receivingTd: 0, receivingLong: 11, targets: 6, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 6.3, totalYards: 25, totalTd: 0
        } },
    ],

    /* Cooper Clark — New York Giants */
    'cooper-clark': [
      { week:  1, date: '2034-09-10', kickoff: null,
        opponent: 'Minnesota Vikings', home: true, conference: false,
        result: { teamScore: 34, opponentScore: 10 }, booster: null,
        stats: {
          carries: 9, rushingYards: 47, rushingTd: 1, rushingLong: 19,
          receptions: 2, receivingYards: 12, receivingYac: 11,
          receivingTd: 0, receivingLong: 10, targets: 2, fumbles: 0,
          rushingAvg: 5.2, receivingAvg: 6, totalYards: 59, totalTd: 1
        },
        bigPlays: [
          '19 yard rushing touchdown [q=4|c=4:50|d=2|t=5]'
        ] },
      { week:  2, date: '2034-09-17', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false,
        result: { teamScore: 40, opponentScore: 13 }, booster: null,
        stats: {
          carries: 7, rushingYards: 36, rushingTd: 1, rushingLong: 9,
          receptions: 1, receivingYards: 10, receivingYac: 1,
          receivingTd: 0, receivingLong: 10, targets: 1, fumbles: 0,
          rushingAvg: 5.1, receivingAvg: 10, totalYards: 46, totalTd: 1
        },
        bigPlays: [
          '4 yard rushing touchdown [q=1|c=4:55|d=3|t=4]'
        ] },
      { week:  3, date: '2034-09-24', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 25 }, booster: null,
        stats: {
          carries: 12, rushingYards: 58, rushingTd: 1, rushingLong: 17,
          receptions: 6, receivingYards: 36, receivingYac: 27,
          receivingTd: 0, receivingLong: 12, targets: 6, fumbles: 0,
          rushingAvg: 4.8, receivingAvg: 6, totalYards: 94, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=3|c=6:43|d=3|t=1]'
        ] },
      { week:  4, date: '2034-10-01', kickoff: null,
        opponent: 'Carolina Panthers', home: false, conference: false,
        result: { teamScore: 28, opponentScore: 24 }, booster: null,
        stats: {
          carries: 8, rushingYards: 30, rushingTd: 1, rushingLong: 11,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 1, fumbles: 0,
          rushingAvg: 3.8, totalYards: 30, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=3|c=3:48|d=3|t=1]'
        ] },
      { week:  5, date: '2034-10-08', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 35, opponentScore: 21 }, booster: 'boost-2-5',
        stats: {
          carries: 10, rushingYards: 45, rushingTd: 0, rushingLong: 13,
          receptions: 4, receivingYards: 32, receivingYac: 21,
          receivingTd: 0, receivingLong: 10, targets: 4, fumbles: 0,
          rushingAvg: 4.5, receivingAvg: 8, totalYards: 77, totalTd: 0
        } },
      { week:  6, date: '2034-10-15', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false,
        result: { teamScore: 28, opponentScore: 29 }, booster: null,
        stats: {
          carries: 7, rushingYards: 69, rushingTd: 0, rushingLong: 38,
          receptions: 4, receivingYards: 43, receivingYac: 10,
          receivingTd: 1, receivingLong: 19, targets: 4, fumbles: 0,
          rushingAvg: 9.9, receivingAvg: 10.8, totalYards: 112, totalTd: 1
        },
        bigPlays: [
          '19 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=12:04|d=3|t=3]'
        ] },
      { week:  7, date: '2034-10-22', kickoff: null,
        opponent: 'Chicago Bears', home: true, conference: false,
        result: { teamScore: 17, opponentScore: 10 }, booster: null,
        stats: {
          carries: 2, rushingYards: -1, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          rushingAvg: -0.5, totalYards: -1, totalTd: 0
        } },
      { week:  8, date: '2034-10-29', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false,
        result: { teamScore: 44, opponentScore: 21 }, booster: null,
        stats: {
          carries: 8, rushingYards: 31, rushingTd: 1, rushingLong: 12,
          receptions: 3, receivingYards: 20, receivingYac: 7,
          receivingTd: 0, receivingLong: 10, targets: 3, fumbles: 0,
          rushingAvg: 3.9, receivingAvg: 6.7, totalYards: 51, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=3|c=2:46|d=2|t=1]'
        ] },
      { week:  9, date: '2034-11-05', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 43, opponentScore: 11 }, booster: null,
        stats: {
          carries: 12, rushingYards: 51, rushingTd: 2, rushingLong: 12,
          receptions: 2, receivingYards: 7, receivingYac: 2,
          receivingTd: 0, receivingLong: 5, targets: 3, fumbles: 0,
          rushingAvg: 4.3, receivingAvg: 3.5, totalYards: 58, totalTd: 2
        },
        bigPlays: [
          '3 yard rushing touchdown [q=4|c=2:56|d=2|t=3]',
          '12 yard rushing touchdown [q=4|c=0:49|d=2|t=5]'
        ] },
      { week: 10, date: '2034-11-12', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false, hurt: { injury: 'High Ankle Sprain', weeks: 7 },
        result: { teamScore: 41, opponentScore: 20 }, booster: null,
        stats: {
          carries: 1, rushingYards: 3, rushingTd: 0, rushingLong: 3,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          rushingAvg: 3, totalYards: 3, totalTd: 0
        } },
      { week: 11, date: '2034-11-19', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false, injured: true, injury: 'High Ankle Sprain', health: 80,
        result: { teamScore: 16, opponentScore: 21 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week: 12, date: '2034-11-26', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true, injured: true, injury: 'High Ankle Sprain', health: 80,
        result: { teamScore: 27, opponentScore: 25 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week: 13, date: '2034-12-03', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true, injured: true, injury: 'High Ankle Sprain', health: 80,
        result: { teamScore: 27, opponentScore: 20 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week: 14, date: '2034-12-10', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 15, date: '2034-12-17', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true, injured: true, injury: 'High Ankle Sprain', health: 80, overtime: true,
        result: { teamScore: 36, opponentScore: 30 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week: 16, date: '2034-12-24', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false, injured: true, injury: 'High Ankle Sprain', health: 80,
        result: { teamScore: 20, opponentScore: 7 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week: 17, date: '2034-12-31', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true, injured: true, injury: 'High Ankle Sprain', health: 80,
        result: { teamScore: 44, opponentScore: 7 }, booster: null,
        stats: {
          carries: 0, rushingYards: 0, rushingTd: 0, rushingLong: 0,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          totalYards: 0, totalTd: 0
        } },
      { week: 18, date: '2035-01-07', kickoff: null,
        opponent: 'Indianapolis Colts', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 17 }, booster: 'boost-2-5',
        stats: {
          carries: 9, rushingYards: 41, rushingTd: 0, rushingLong: 11,
          receptions: 5, receivingYards: 37, receivingYac: 19,
          receivingTd: 1, receivingLong: 15, targets: 5, fumbles: 0,
          rushingAvg: 4.6, receivingAvg: 7.4, totalYards: 78, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=12:15|d=2|t=1]'
        ] },
      { week: 20, date: '2035-01-20', kickoff: null,
        name: 'NFC Divisional Round',
        opponent: 'Chicago Bears', home: true, conference: false, playoff: true,
        result: { teamScore: 24, opponentScore: 46 }, booster: null,
        stats: {
          carries: 2, rushingYards: 7, rushingTd: 0, rushingLong: 4,
          receptions: 5, receivingYards: 21, receivingYac: 7,
          receivingTd: 0, receivingLong: 10, targets: 6, fumbles: 1,
          rushingAvg: 3.5, receivingAvg: 4.2, totalYards: 28, totalTd: 0
        },
        bigPlays: [
          'fumble lost [q=1|c=9:21|d=2|t=10]'
        ] },
    ],

    /* Paxon Hatch — New York Giants */
    'paxon-hatch': [
      { week:  1, date: '2034-09-10', kickoff: null,
        opponent: 'Minnesota Vikings', home: true, conference: false,
        result: { teamScore: 34, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 54, receivingYac: 30,
          receivingTd: 0, receivingLong: 20, targets: 7, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 10.8, totalYards: 54, totalTd: 0
        } },
      { week:  2, date: '2034-09-17', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false,
        result: { teamScore: 40, opponentScore: 13 }, booster: null,
        stats: {
          receptions: 6, receivingYards: 141, receivingYac: 51,
          receivingTd: 1, receivingLong: 88, targets: 9, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 23.5, totalYards: 141, totalTd: 1
        },
        bigPlays: [
          '88 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=1:32|d=2|t=7]'
        ] },
      { week:  3, date: '2034-09-24', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 25 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 81, receivingYac: 33,
          receivingTd: 1, receivingLong: 19, targets: 10, carries: 1,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          rushingAvg: 0, receivingAvg: 9, totalYards: 81, totalTd: 1
        },
        bigPlays: [
          '13 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=1:19|d=1|t=10]'
        ] },
      { week:  4, date: '2034-10-01', kickoff: null,
        opponent: 'Carolina Panthers', home: false, conference: false,
        result: { teamScore: 28, opponentScore: 24 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 114, receivingYac: 36,
          receivingTd: 2, receivingLong: 38, targets: 7, carries: 2,
          rushingYards: 2, rushingTd: 0, rushingLong: 4, fumbles: 0,
          rushingAvg: 1, receivingAvg: 16.3, totalYards: 116, totalTd: 2
        },
        bigPlays: [
          '19 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=11:21|d=3|t=5]',
          '38 yard game-winning receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=7:00|d=1|t=10]'
        ] },
      { week:  5, date: '2034-10-08', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 35, opponentScore: 21 }, booster: 'boost-2-5',
        stats: {
          receptions: 3, receivingYards: 43, receivingYac: 2,
          receivingTd: 2, receivingLong: 16, targets: 3, carries: 2,
          rushingYards: 2, rushingTd: 0, rushingLong: 9, fumbles: 1,
          rushingAvg: 1, receivingAvg: 14.3, totalYards: 45, totalTd: 2
        },
        bigPlays: [
          '16 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=12:53|d=3|t=10]',
          '11 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=12:18|d=2|t=6]',
          'fumble lost [q=4|c=7:44|d=2|t=4]'
        ] },
      { week:  6, date: '2034-10-15', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false,
        result: { teamScore: 28, opponentScore: 29 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 146, receivingYac: 24,
          receivingTd: 2, receivingLong: 75, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 20.9, totalYards: 146, totalTd: 2
        },
        bigPlays: [
          '33 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=1:48|d=2|t=15]',
          '75 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=2:18|d=2|t=10]'
        ] },
      { week:  7, date: '2034-10-22', kickoff: null,
        opponent: 'Chicago Bears', home: true, conference: false,
        result: { teamScore: 17, opponentScore: 10 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 99, receivingYac: 35,
          receivingTd: 1, receivingLong: 30, targets: 10, carries: 1,
          rushingYards: 2, rushingTd: 0, rushingLong: 2, fumbles: 0,
          rushingAvg: 2, receivingAvg: 14.1, totalYards: 101, totalTd: 1
        },
        bigPlays: [
          '30 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=14:55|d=1|t=10]'
        ] },
      { week:  8, date: '2034-10-29', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false,
        result: { teamScore: 44, opponentScore: 21 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 120, receivingYac: 35,
          receivingTd: 0, receivingLong: 59, targets: 10, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 17.1, totalYards: 120, totalTd: 0
        } },
      { week:  9, date: '2034-11-05', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 43, opponentScore: 11 }, booster: 'boost-1-5',
        stats: {
          receptions: 10, receivingYards: 135, receivingYac: 24,
          receivingTd: 1, receivingLong: 27, targets: 11, carries: 1,
          rushingYards: 3, rushingTd: 0, rushingLong: 3, fumbles: 1,
          rushingAvg: 3, receivingAvg: 13.5, totalYards: 138, totalTd: 1
        },
        bigPlays: [
          '19 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=13:41|d=1|t=10]',
          'fumble lost [q=2|c=1:51|d=2|t=4]'
        ] },
      { week: 10, date: '2034-11-12', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false,
        result: { teamScore: 41, opponentScore: 20 }, booster: null,
        stats: {
          receptions: 8, receivingYards: 101, receivingYac: 31,
          receivingTd: 1, receivingLong: 45, targets: 8, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 12.6, totalYards: 101, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=1|c=9:13|d=3|t=1]'
        ] },
      { week: 11, date: '2034-11-19', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 21 }, booster: null,
        stats: {
          receptions: 9, receivingYards: 65, receivingYac: 19,
          receivingTd: 1, receivingLong: 24, targets: 12, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 7.2, totalYards: 65, totalTd: 1
        },
        bigPlays: [
          '2 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=5:14|d=1|t=2]'
        ] },
      { week: 12, date: '2034-11-26', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 25 }, booster: null,
        stats: {
          receptions: 3, receivingYards: 50, receivingYac: 25,
          receivingTd: 0, receivingLong: 24, targets: 5, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 16.7, totalYards: 50, totalTd: 0
        } },
      { week: 13, date: '2034-12-03', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 20 }, booster: 'boost-2-5',
        stats: {
          receptions: 9, receivingYards: 100, receivingYac: 71,
          receivingTd: 0, receivingLong: 27, targets: 10, carries: 4,
          rushingYards: 27, rushingTd: 0, rushingLong: 8, fumbles: 0,
          rushingAvg: 6.8, receivingAvg: 11.1, totalYards: 127, totalTd: 0
        } },
      { week: 14, date: '2034-12-10', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 15, date: '2034-12-17', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 36, opponentScore: 30 }, booster: 'boost-2-0',
        stats: {
          receptions: 13, receivingYards: 241, receivingYac: 115,
          receivingTd: 1, receivingLong: 41, targets: 15, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, fumbles: 0,
          rushingAvg: -1, receivingAvg: 18.5, totalYards: 240, totalTd: 1
        },
        bigPlays: [
          '37 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=0:23|d=2|t=10]'
        ] },
      { week: 16, date: '2034-12-24', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false,
        result: { teamScore: 20, opponentScore: 7 }, booster: null,
        stats: {
          receptions: 5, receivingYards: 59, receivingYac: 21,
          receivingTd: 0, receivingLong: 31, targets: 5, carries: 1,
          rushingYards: 7, rushingTd: 0, rushingLong: 7, fumbles: 0,
          rushingAvg: 7, receivingAvg: 11.8, totalYards: 66, totalTd: 0
        } },
      { week: 17, date: '2034-12-31', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true,
        result: { teamScore: 44, opponentScore: 7 }, booster: 'boost-2-0',
        stats: {
          receptions: 13, receivingYards: 145, receivingYac: 76,
          receivingTd: 2, receivingLong: 28, targets: 14, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 11.2, totalYards: 145, totalTd: 2
        },
        bigPlays: [
          '16 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=1|c=10:46|d=1|t=10]',
          '3 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=7:44|d=2|t=3]'
        ] },
      { week: 18, date: '2035-01-07', kickoff: null,
        opponent: 'Indianapolis Colts', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 17 }, booster: null,
        stats: {
          receptions: 7, receivingYards: 97, receivingYac: 59,
          receivingTd: 1, receivingLong: 52, targets: 8, carries: 2,
          rushingYards: 7, rushingTd: 1, rushingLong: 5, fumbles: 0,
          rushingAvg: 3.5, receivingAvg: 13.9, totalYards: 104, totalTd: 2
        },
        bigPlays: [
          '5 yard rushing touchdown [q=4|c=12:28|d=2|t=5]',
          '12 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=4|c=4:20|d=1|t=10]'
        ] },
      { week: 20, date: '2035-01-20', kickoff: null,
        name: 'NFC Divisional Round',
        opponent: 'Chicago Bears', home: true, conference: false, playoff: true,
        result: { teamScore: 24, opponentScore: 46 }, booster: null,
        stats: {
          receptions: 11, receivingYards: 157, receivingYac: 52,
          receivingTd: 1, receivingLong: 39, targets: 15, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, fumbles: 0,
          receivingAvg: 14.3, totalYards: 157, totalTd: 1
        },
        bigPlays: [
          '1 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=2|c=4:33|d=3|t=1]'
        ] },
    ],

    /* Isaac Vitel — New York Jets */
    'isaac-vitel': [
      { week:  1, date: '2034-09-10', kickoff: null,
        opponent: 'Las Vegas Raiders', home: true, conference: false,
        result: { teamScore: 30, opponentScore: 17 }, booster: 'boost-1-5',
        stats: {
          completions: 30, attempts: 38, passingYards: 378,
          passingYac: 188, passingTd: 2, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 1, passingAvg: 12.6, rating: 125.7, rushingAvg: -1
        },
        bigPlays: [
          '17 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=3|c=6:10|d=1|t=10]',
          '23 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=4|c=10:24|d=3|t=17]',
          'fumble lost [w=Kaden Moreau|p=DI|e=4917498|q=1|c=5:16|d=1|t=6]'
        ] },
      { week:  2, date: '2034-09-17', kickoff: null,
        opponent: 'Houston Texans', home: false, conference: false, overtime: true,
        result: { teamScore: 23, opponentScore: 20 }, booster: 'boost-1-5',
        stats: {
          completions: 30, attempts: 52, passingYards: 368,
          passingYac: 164, passingTd: 1, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 12.3, rating: 86.1, rushingAvg: -1
        },
        bigPlays: [
          '12 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=4|c=1:18|d=4|t=10]'
        ] },
      { week:  3, date: '2034-09-24', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, overtime: true,
        result: { teamScore: 17, opponentScore: 23 }, booster: 'boost-1-5',
        stats: {
          completions: 22, attempts: 31, passingYards: 234,
          passingYac: 80, passingTd: 0, interceptions: 0, carries: 2,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 5,
          fumbles: 0, passingAvg: 10.6, rating: 92.7, rushingAvg: -0.5
        } },
      { week:  4, date: '2034-10-01', kickoff: null,
        opponent: 'New England Patriots', home: false, conference: false, division: true,
        result: { teamScore: 25, opponentScore: 20 }, booster: 'boost-1-5',
        stats: {
          completions: 29, attempts: 40, passingYards: 259,
          passingYac: 133, passingTd: 3, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 8.9, rating: 114.5, rushingAvg: -1
        },
        bigPlays: [
          '1 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=2|c=0:37|d=1|t=1]',
          '3 yard game-winning passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=4|c=2:12|d=3|t=3]',
          '16 yard passing touchdown [w=Dontae Burch|p=WR|e=5220542|q=4|c=1:29|d=2|t=3]'
        ] },
      { week:  5, date: '2034-10-08', kickoff: null,
        opponent: 'Atlanta Falcons', home: true, conference: false,
        result: { teamScore: 12, opponentScore: 13 }, booster: null,
        stats: {
          completions: 30, attempts: 43, passingYards: 253,
          passingYac: 126, passingTd: 0, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 5,
          fumbles: 0, passingAvg: 8.4, rating: 84.7
        } },
      { week:  6, date: '2034-10-15', kickoff: null,
        opponent: 'Pittsburgh Steelers', home: true, conference: false,
        result: { teamScore: 27, opponentScore: 31 }, booster: null,
        stats: {
          completions: 31, attempts: 40, passingYards: 379,
          passingYac: 129, passingTd: 3, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 12.2, rating: 131.1
        },
        bigPlays: [
          '8 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=1|c=12:15|d=1|t=8]',
          '3 yard passing touchdown [w=Jamal Rule|p=RB|e=5290565|q=3|c=5:24|d=2|t=3]',
          '7 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=4|c=7:59|d=1|t=7]'
        ] },
      { week:  7, date: '2034-10-22', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 26, opponentScore: 21 }, booster: null,
        stats: {
          completions: 27, attempts: 35, passingYards: 312,
          passingYac: 95, passingTd: 2, interceptions: 0, carries: 1,
          rushingYards: 2, rushingTd: 0, rushingLong: 2, sacks: 5,
          fumbles: 0, passingAvg: 11.6, rating: 122.6, rushingAvg: 2
        },
        bigPlays: [
          '43 yard passing touchdown [w=Dontae Burch|p=WR|e=5220542|q=3|c=5:00|d=2|t=9]',
          '10 yard game-winning passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=4|c=0:32|d=3|t=10]'
        ] },
      { week:  8, date: '2034-10-29', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week:  9, date: '2034-11-05', kickoff: null,
        opponent: 'New England Patriots', home: true, conference: false, division: true,
        result: { teamScore: 19, opponentScore: 27 }, booster: null,
        stats: {
          completions: 27, attempts: 36, passingYards: 245,
          passingYac: 79, passingTd: 1, interceptions: 1, carries: 3,
          rushingYards: 2, rushingTd: 0, rushingLong: 2, sacks: 1,
          fumbles: 0, passingAvg: 9.1, rating: 90.6, rushingAvg: 0.7
        },
        bigPlays: [
          '3 yard passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=2|c=4:29|d=1|t=3]',
          'interception thrown [w=Brandon Arrington|p=CB|e=5179200|q=3|c=14:14|d=1|t=10]'
        ] },
      { week: 10, date: '2034-11-12', kickoff: null,
        opponent: 'Carolina Panthers', home: false, conference: false,
        result: { teamScore: 14, opponentScore: 30 }, booster: null,
        stats: {
          completions: 27, attempts: 46, passingYards: 191,
          passingYac: 93, passingTd: 0, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 7.1, rating: 68.3, rushingAvg: -1
        } },
      { week: 11, date: '2034-11-19', kickoff: null,
        opponent: 'Cleveland Browns', home: false, conference: false,
        result: { teamScore: 36, opponentScore: 3 }, booster: null,
        stats: {
          completions: 29, attempts: 38, passingYards: 377,
          passingYac: 100, passingTd: 3, interceptions: 0, carries: 1,
          rushingYards: 5, rushingTd: 0, rushingLong: 5, sacks: 4,
          fumbles: 0, passingAvg: 13, rating: 133.3, rushingAvg: 5
        },
        bigPlays: [
          '16 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=1|c=7:54|d=1|t=10]',
          '23 yard passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=3|c=9:49|d=2|t=5]',
          '17 yard passing touchdown [w=Jamal Rule|p=RB|e=5290565|q=4|c=6:19|d=1|t=10]'
        ] },
      { week: 12, date: '2034-11-26', kickoff: null,
        opponent: 'New Orleans Saints', home: false, conference: false,
        result: { teamScore: 7, opponentScore: 24 }, booster: null,
        stats: {
          completions: 23, attempts: 35, passingYards: 246,
          passingYac: 82, passingTd: 1, interceptions: 0, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 10.7, rating: 95.7, rushingAvg: -1
        },
        bigPlays: [
          '6 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=4|c=2:40|d=2|t=6]'
        ] },
      { week: 13, date: '2034-12-03', kickoff: null,
        opponent: 'Tampa Bay Buccaneers', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 27 }, booster: null,
        stats: {
          completions: 22, attempts: 36, passingYards: 180,
          passingYac: 104, passingTd: 1, interceptions: 1, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 8.2, rating: 71.5, rushingAvg: -1
        },
        bigPlays: [
          '5 yard passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=4|c=4:15|d=1|t=5]',
          'interception thrown [w=Jerome Carter III|p=S|e=5194806|q=4|c=10:54|d=3|t=4]'
        ] },
      { week: 14, date: '2034-12-10', kickoff: null,
        opponent: 'Baltimore Ravens', home: true, conference: false,
        result: { teamScore: 37, opponentScore: 18 }, booster: null,
        stats: {
          completions: 28, attempts: 37, passingYards: 294,
          passingYac: 79, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 1, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 10.5, rating: 116.3, rushingAvg: 0.5
        },
        bigPlays: [
          '13 yard passing touchdown [w=Kewan Lacy|p=RB|e=5086388|q=2|c=9:34|d=3|t=10]',
          '1 yard passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=2|c=1:43|d=3|t=1]'
        ] },
      { week: 15, date: '2034-12-17', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 33, opponentScore: 27 }, booster: null,
        stats: {
          completions: 25, attempts: 30, passingYards: 317,
          passingYac: 115, passingTd: 3, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 4,
          fumbles: 0, passingAvg: 12.7, rating: 144
        },
        bigPlays: [
          '30 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=2|c=12:50|d=1|t=10]',
          '8 yard passing touchdown [w=Dontae Burch|p=WR|e=5220542|q=3|c=5:37|d=1|t=8]',
          '29 yard game-winning passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=5|c=7:57|d=3|t=18]'
        ] },
      { week: 16, date: '2034-12-24', kickoff: null,
        opponent: 'Buffalo Bills', home: false, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 40 }, booster: null,
        stats: {
          completions: 32, attempts: 43, passingYards: 372,
          passingYac: 183, passingTd: 3, interceptions: 2, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 11.6, rating: 104, rushingAvg: -1
        },
        bigPlays: [
          '18 yard passing touchdown [w=Dontae Burch|p=WR|e=5220542|q=2|c=9:02|d=1|t=10]',
          '40 yard passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=4|c=10:21|d=1|t=10]',
          '22 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=4|c=4:20|d=2|t=10]',
          'interception thrown [w=Tyler Atkinson|p=LB|e=5158937|q=3|c=11:21|d=2|t=9]',
          '87 yard pick-six thrown [w=Mosiah Epps|p=CB|e=5122047|q=4|c=1:02|d=1|t=10]'
        ] },
      { week: 17, date: '2034-12-31', kickoff: null,
        opponent: 'Miami Dolphins', home: false, conference: false, division: true,
        result: { teamScore: 14, opponentScore: 47 }, booster: null,
        stats: {
          completions: 24, attempts: 35, passingYards: 260,
          passingYac: 80, passingTd: 2, interceptions: 0, carries: 1,
          rushingYards: 1, rushingTd: 0, rushingLong: 1, sacks: 3,
          fumbles: 1, passingAvg: 10.8, rating: 109.2, rushingAvg: 1
        },
        bigPlays: [
          '19 yard passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=1|c=3:43|d=3|t=10]',
          '28 yard passing touchdown [w=Malachi Toney|p=WR|e=5159175|q=4|c=5:47|d=1|t=10]',
          'fumble lost [w=Brendan Bett|p=DI|e=5086808|q=2|c=11:32|d=3|t=3]'
        ] },
      { week: 18, date: '2035-01-07', kickoff: null,
        opponent: 'Buffalo Bills', home: true, conference: false, division: true,
        result: { teamScore: 35, opponentScore: 23 }, booster: null,
        stats: {
          completions: 26, attempts: 33, passingYards: 242,
          passingYac: 117, passingTd: 3, interceptions: 1, carries: 2,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 9.3, rating: 114.9, rushingAvg: 0
        },
        bigPlays: [
          '15 yard passing touchdown [w=Carnell Tate|p=WR|e=4871023|q=1|c=7:32|d=2|t=5]',
          '10 yard passing touchdown [w=Kaleb Edwards|p=TE|e=5142591|q=2|c=4:34|d=2|t=2]',
          '6 yard passing touchdown [w=Dontae Burch|p=WR|e=5220542|q=4|c=5:55|d=1|t=6]',
          'interception thrown [w=Vaughn Blue|p=S|e=5122147|q=3|c=5:26|d=3|t=22]'
        ] },
      { week: 19, date: '2035-01-13', kickoff: null,
        name: 'AFC Wild Card',
        opponent: 'Tennessee Titans', home: false, conference: false, playoff: true,
        result: { teamScore: 20, opponentScore: 30 }, booster: null,
        stats: {
          completions: 30, attempts: 47, passingYards: 372,
          passingYac: 160, passingTd: 1, interceptions: 2, carries: 1,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 12.4, rating: 77.6, rushingAvg: -2
        },
        bigPlays: [
          '6 yard passing touchdown [w=Shawn Griffin|p=TE|e=4570263|q=4|c=4:08|d=2|t=6]',
          'interception thrown [w=Arvell Reese|p=LB|e=4950400|q=2|c=0:44|d=1|t=8]',
          'interception thrown [w=Arvell Reese|p=LB|e=4950400|q=4|c=10:31|d=3|t=4]'
        ] },
    ],

    /* Sam Stogsdill — New York Giants */
    'sam-stogsdill': [
      { week:  1, date: '2034-09-10', kickoff: null,
        opponent: 'Minnesota Vikings', home: true, conference: false,
        result: { teamScore: 34, opponentScore: 10 }, booster: null,
        stats: {
          carries: 20, rushingYards: 104, rushingTd: 1, rushingLong: 18,
          receptions: 0, receivingYards: 0, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 0, fumbles: 0,
          rushingAvg: 5.2, totalYards: 104, totalTd: 1
        },
        bigPlays: [
          '18 yard rushing touchdown [q=2|c=11:28|d=2|t=9]'
        ] },
      { week:  2, date: '2034-09-17', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false,
        result: { teamScore: 40, opponentScore: 13 }, booster: null,
        stats: {
          carries: 19, rushingYards: 149, rushingTd: 1, rushingLong: 31,
          receptions: 2, receivingYards: 22, receivingYac: 21,
          receivingTd: 0, receivingLong: 20, targets: 2, fumbles: 0,
          rushingAvg: 7.8, receivingAvg: 11, totalYards: 171, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=3|c=5:27|d=2|t=1]'
        ] },
      { week:  3, date: '2034-09-24', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false, division: true,
        result: { teamScore: 28, opponentScore: 25 }, booster: 'boost-2-0',
        stats: {
          carries: 21, rushingYards: 82, rushingTd: 1, rushingLong: 15,
          receptions: 1, receivingYards: -1, receivingYac: 0,
          receivingTd: 0, receivingLong: 0, targets: 2, fumbles: 0,
          rushingAvg: 3.9, receivingAvg: -1, totalYards: 81, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=4|c=3:56|d=1|t=1]'
        ] },
      { week:  4, date: '2034-10-01', kickoff: null,
        opponent: 'Carolina Panthers', home: false, conference: false,
        result: { teamScore: 28, opponentScore: 24 }, booster: null,
        stats: {
          carries: 18, rushingYards: 77, rushingTd: 0, rushingLong: 15,
          receptions: 1, receivingYards: 6, receivingYac: 2,
          receivingTd: 0, receivingLong: 6, targets: 2, fumbles: 0,
          rushingAvg: 4.3, receivingAvg: 6, totalYards: 83, totalTd: 0
        } },
      { week:  5, date: '2034-10-08', kickoff: null,
        opponent: 'Houston Texans', home: true, conference: false,
        result: { teamScore: 35, opponentScore: 21 }, booster: 'boost-2-5',
        stats: {
          carries: 20, rushingYards: 96, rushingTd: 0, rushingLong: 23,
          receptions: 3, receivingYards: 10, receivingYac: 6,
          receivingTd: 0, receivingLong: 5, targets: 4, fumbles: 0,
          rushingAvg: 4.8, receivingAvg: 3.3, totalYards: 106, totalTd: 0
        } },
      { week:  6, date: '2034-10-15', kickoff: null,
        opponent: 'Miami Dolphins', home: true, conference: false,
        result: { teamScore: 28, opponentScore: 29 }, booster: null,
        stats: {
          carries: 10, rushingYards: 35, rushingTd: 0, rushingLong: 10,
          receptions: 4, receivingYards: 20, receivingYac: 13,
          receivingTd: 0, receivingLong: 10, targets: 4, fumbles: 0,
          rushingAvg: 3.5, receivingAvg: 5, totalYards: 55, totalTd: 0
        } },
      { week:  7, date: '2034-10-22', kickoff: null,
        opponent: 'Chicago Bears', home: true, conference: false,
        result: { teamScore: 17, opponentScore: 10 }, booster: null,
        stats: {
          carries: 14, rushingYards: 45, rushingTd: 1, rushingLong: 26,
          receptions: 1, receivingYards: 3, receivingYac: 1,
          receivingTd: 0, receivingLong: 3, targets: 1, fumbles: 0,
          rushingAvg: 3.2, receivingAvg: 3, totalYards: 48, totalTd: 1
        },
        bigPlays: [
          '8 yard game-winning rushing touchdown [q=4|c=3:33|d=1|t=8]'
        ] },
      { week:  8, date: '2034-10-29', kickoff: null,
        opponent: 'Green Bay Packers', home: false, conference: false,
        result: { teamScore: 44, opponentScore: 21 }, booster: null,
        stats: {
          carries: 18, rushingYards: 80, rushingTd: 1, rushingLong: 15,
          receptions: 2, receivingYards: 27, receivingYac: 11,
          receivingTd: 0, receivingLong: 18, targets: 3, fumbles: 0,
          rushingAvg: 4.4, receivingAvg: 13.5, totalYards: 107, totalTd: 1
        },
        bigPlays: [
          '2 yard rushing touchdown [q=3|c=10:33|d=1|t=2]'
        ] },
      { week:  9, date: '2034-11-05', kickoff: null,
        opponent: 'Philadelphia Eagles', home: false, conference: false, division: true,
        result: { teamScore: 43, opponentScore: 11 }, booster: 'boost-2-0',
        stats: {
          carries: 20, rushingYards: 133, rushingTd: 3, rushingLong: 24,
          receptions: 3, receivingYards: 37, receivingYac: 31,
          receivingTd: 0, receivingLong: 20, targets: 4, fumbles: 0,
          rushingAvg: 6.7, receivingAvg: 12.3, totalYards: 170, totalTd: 3
        },
        bigPlays: [
          '5 yard rushing touchdown [q=1|c=7:43|d=2|t=5]',
          '9 yard rushing touchdown [q=2|c=11:46|d=2|t=4]',
          '12 yard rushing touchdown [q=4|c=2:00|d=2|t=6]'
        ] },
      { week: 10, date: '2034-11-12', kickoff: null,
        opponent: 'Detroit Lions', home: false, conference: false,
        result: { teamScore: 41, opponentScore: 20 }, booster: null,
        stats: {
          carries: 17, rushingYards: 111, rushingTd: 2, rushingLong: 32,
          receptions: 4, receivingYards: 77, receivingYac: 70,
          receivingTd: 1, receivingLong: 40, targets: 4, fumbles: 0,
          rushingAvg: 6.5, receivingAvg: 19.3, totalYards: 188, totalTd: 3
        },
        bigPlays: [
          '3 yard rushing touchdown [q=2|c=11:31|d=4|t=3]',
          '40 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=5:27|d=1|t=10]',
          '2 yard rushing touchdown [q=4|c=3:37|d=1|t=2]'
        ] },
      { week: 11, date: '2034-11-19', kickoff: null,
        opponent: 'Arizona Cardinals', home: true, conference: false,
        result: { teamScore: 16, opponentScore: 21 }, booster: null,
        stats: {
          carries: 13, rushingYards: 38, rushingTd: 1, rushingLong: 13,
          receptions: 3, receivingYards: 15, receivingYac: 9,
          receivingTd: 0, receivingLong: 11, targets: 3, fumbles: 0,
          rushingAvg: 2.9, receivingAvg: 5, totalYards: 53, totalTd: 1
        },
        bigPlays: [
          '1 yard rushing touchdown [q=4|c=1:23|d=1|t=1]'
        ] },
      { week: 12, date: '2034-11-26', kickoff: null,
        opponent: 'Dallas Cowboys', home: true, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 25 }, booster: 'boost-2-0',
        stats: {
          carries: 16, rushingYards: 90, rushingTd: 1, rushingLong: 19,
          receptions: 5, receivingYards: 30, receivingYac: 20,
          receivingTd: 1, receivingLong: 20, targets: 5, fumbles: 0,
          rushingAvg: 5.6, receivingAvg: 6, totalYards: 120, totalTd: 2
        },
        bigPlays: [
          '5 yard rushing touchdown [q=2|c=3:15|d=1|t=5]',
          '4 yard receiving touchdown [w=Drake Maye|p=QB|e=4431452|q=3|c=4:11|d=3|t=4]'
        ] },
      { week: 13, date: '2034-12-03', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 20 }, booster: null,
        stats: {
          carries: 15, rushingYards: 85, rushingTd: 1, rushingLong: 29,
          receptions: 1, receivingYards: 11, receivingYac: 5,
          receivingTd: 0, receivingLong: 11, targets: 3, fumbles: 1,
          rushingAvg: 5.7, receivingAvg: 11, totalYards: 96, totalTd: 1
        },
        bigPlays: [
          '4 yard rushing touchdown [q=1|c=4:41|d=3|t=3]',
          'fumble lost [q=4|c=5:29|d=1|t=10]'
        ] },
      { week: 14, date: '2034-12-10', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 15, date: '2034-12-17', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false, division: true, overtime: true,
        result: { teamScore: 36, opponentScore: 30 }, booster: 'boost-2-5',
        stats: {
          carries: 19, rushingYards: 91, rushingTd: 2, rushingLong: 15,
          receptions: 2, receivingYards: 5, receivingYac: 5,
          receivingTd: 0, receivingLong: 6, targets: 4, fumbles: 0,
          rushingAvg: 4.8, receivingAvg: 2.5, totalYards: 96, totalTd: 2
        },
        bigPlays: [
          '5 yard rushing touchdown [q=2|c=13:36|d=1|t=5]',
          '2 yard game-winning rushing touchdown [q=5|c=8:00|d=2|t=2]'
        ] },
      { week: 16, date: '2034-12-24', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false,
        result: { teamScore: 20, opponentScore: 7 }, booster: null,
        stats: {
          carries: 34, rushingYards: 199, rushingTd: 1, rushingLong: 35,
          receptions: 3, receivingYards: 18, receivingYac: 7,
          receivingTd: 0, receivingLong: 9, targets: 3, fumbles: 2,
          rushingAvg: 5.9, receivingAvg: 6, totalYards: 217, totalTd: 1
        },
        bigPlays: [
          '35 yard rushing touchdown [q=2|c=2:00|d=1|t=10]',
          'fumble lost [q=2|c=14:22|d=2|t=6]',
          'fumble lost [q=4|c=11:30|d=2|t=16]'
        ] },
      { week: 17, date: '2034-12-31', kickoff: null,
        opponent: 'Washington Commanders', home: false, conference: false, division: true,
        result: { teamScore: 44, opponentScore: 7 }, booster: null,
        stats: {
          carries: 24, rushingYards: 86, rushingTd: 2, rushingLong: 12,
          receptions: 2, receivingYards: 16, receivingYac: 4,
          receivingTd: 0, receivingLong: 10, targets: 2, fumbles: 0,
          rushingAvg: 3.6, receivingAvg: 8, totalYards: 102, totalTd: 2
        },
        bigPlays: [
          '7 yard rushing touchdown [q=3|c=4:55|d=3|t=7]',
          '1 yard rushing touchdown [q=4|c=6:45|d=1|t=1]'
        ] },
      { week: 18, date: '2035-01-07', kickoff: null,
        opponent: 'Indianapolis Colts', home: false, conference: false,
        result: { teamScore: 34, opponentScore: 17 }, booster: null,
        stats: {
          carries: 13, rushingYards: 148, rushingTd: 1, rushingLong: 67,
          receptions: 3, receivingYards: 18, receivingYac: 13,
          receivingTd: 0, receivingLong: 10, targets: 4, fumbles: 0,
          rushingAvg: 11.4, receivingAvg: 6, totalYards: 166, totalTd: 1
        },
        bigPlays: [
          '17 yard rushing touchdown [q=3|c=10:56|d=3|t=4]'
        ] },
      { week: 20, date: '2035-01-20', kickoff: null,
        name: 'NFC Divisional Round',
        opponent: 'Chicago Bears', home: true, conference: false, playoff: true,
        result: { teamScore: 24, opponentScore: 46 }, booster: 'wager-for', line: -11.5,
        stats: {
          carries: 11, rushingYards: 40, rushingTd: 1, rushingLong: 8,
          receptions: 4, receivingYards: 46, receivingYac: 19,
          receivingTd: 0, receivingLong: 19, targets: 4, fumbles: 0,
          rushingAvg: 3.6, receivingAvg: 11.5, totalYards: 86, totalTd: 1
        },
        bigPlays: [
          '2 yard rushing touchdown [q=3|c=12:11|d=1|t=2]'
        ] },
    ],

    /* Jaykeb Stewart — Houston Texans */
    'jaykeb-stewart': [
      { week:  1, date: '2034-09-10', kickoff: null,
        opponent: 'Dallas Cowboys', home: false, conference: false,
        result: { teamScore: 24, opponentScore: 16 }, booster: null,
        stats: {
          completions: 24, attempts: 32, passingYards: 215,
          passingYac: 58, passingTd: 2, interceptions: 2, carries: 5,
          rushingYards: -4, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 9, rating: 87.4, rushingAvg: -0.8
        },
        bigPlays: [
          '12 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=1|c=2:06|d=2|t=8]',
          '0 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=4|c=9:26|d=1|t=0]',
          'interception thrown [w=Ty Redmond|p=S|e=5141645|q=1|c=12:50|d=2|t=5]',
          'interception thrown [w=Nick Martin|p=LB|e=4573188|q=3|c=2:18|d=2|t=24]'
        ] },
      { week:  2, date: '2034-09-17', kickoff: null,
        opponent: 'New York Jets', home: true, conference: false, overtime: true,
        result: { teamScore: 20, opponentScore: 23 }, booster: null,
        stats: {
          completions: 40, attempts: 46, passingYards: 345,
          passingYac: 82, passingTd: 2, interceptions: 0, carries: 2,
          rushingYards: 3, rushingTd: 0, rushingLong: 2, sacks: 2,
          fumbles: 0, passingAvg: 8.6, rating: 112.4, rushingAvg: 1.5
        },
        bigPlays: [
          '3 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=2|c=9:46|d=2|t=3]',
          '1 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=4|c=3:21|d=1|t=1]'
        ] },
      { week:  3, date: '2034-09-24', kickoff: null,
        opponent: 'Kansas City Chiefs', home: false, conference: false,
        result: { teamScore: 21, opponentScore: 10 }, booster: null,
        stats: {
          completions: 31, attempts: 39, passingYards: 330,
          passingYac: 61, passingTd: 1, interceptions: 0, carries: 3,
          rushingYards: -3, rushingTd: 0, rushingLong: 0, sacks: 4,
          fumbles: 0, passingAvg: 10.6, rating: 110.5, rushingAvg: -1
        },
        bigPlays: [
          '1 yard passing touchdown [w=Marvin Harrison Jr.|p=WR|e=4432708|q=2|c=0:12|d=1|t=1]'
        ] },
      { week:  4, date: '2034-10-01', kickoff: null,
        opponent: 'Los Angeles Chargers', home: true, conference: false,
        result: { teamScore: 28, opponentScore: 24 }, booster: null,
        stats: {
          completions: 27, attempts: 41, passingYards: 341,
          passingYac: 132, passingTd: 3, interceptions: 0, carries: 2,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 5,
          fumbles: 0, passingAvg: 12.6, rating: 116, rushingAvg: -1
        },
        bigPlays: [
          '21 yard passing touchdown [w=Tyler Ayers|p=WR|e=5385761|q=4|c=9:41|d=1|t=10]',
          '3 yard passing touchdown [w=Tyler Ayers|p=WR|e=5385761|q=4|c=4:42|d=2|t=3]',
          '15 yard game-winning passing touchdown [w=Luke Musgrave|p=TE|e=4428085|q=4|c=2:03|d=2|t=6]'
        ] },
      { week:  5, date: '2034-10-08', kickoff: null,
        opponent: 'New York Giants', home: false, conference: false,
        result: { teamScore: 21, opponentScore: 35 }, booster: null,
        stats: {
          completions: 23, attempts: 34, passingYards: 330,
          passingYac: 111, passingTd: 3, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 14.3, rating: 128.3
        },
        bigPlays: [
          '9 yard passing touchdown [w=Marvin Harrison Jr.|p=WR|e=4432708|q=1|c=6:33|d=3|t=9]',
          '2 yard passing touchdown [w=Marvin Harrison Jr.|p=WR|e=4432708|q=2|c=1:28|d=3|t=1]',
          '44 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=4|c=0:18|d=1|t=10]'
        ] },
      { week:  6, date: '2034-10-15', kickoff: null,
        opponent: 'Cincinnati Bengals', home: false, conference: false,
        result: { teamScore: 27, opponentScore: 31 }, booster: null,
        stats: {
          completions: 29, attempts: 46, passingYards: 350,
          passingYac: 134, passingTd: 2, interceptions: 1, carries: 2,
          rushingYards: 16, rushingTd: 0, rushingLong: 17, sacks: 5,
          fumbles: 1, passingAvg: 12.1, rating: 91.8, rushingAvg: 8
        },
        bigPlays: [
          '34 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=4|c=4:56|d=1|t=10]',
          '11 yard passing touchdown [w=Max Gerlich|p=WR|e=5207798|q=4|c=1:04|d=1|t=10]',
          'fumble lost [w=William Hathcock|p=DI|e=5382837|q=2|c=1:51|d=1|t=5]',
          'interception thrown [w=Malik Brooks|p=CB|e=5079628|q=3|c=3:48|d=3|t=3]'
        ] },
      { week:  7, date: '2034-10-22', kickoff: null,
        opponent: 'Washington Commanders', home: true, conference: false,
        result: { teamScore: 10, opponentScore: 17 }, booster: null,
        stats: {
          completions: 23, attempts: 37, passingYards: 221,
          passingYac: 93, passingTd: 1, interceptions: 0, carries: 2,
          rushingYards: 6, rushingTd: 0, rushingLong: 4, sacks: 5,
          fumbles: 0, passingAvg: 9.6, rating: 87.8, rushingAvg: 3
        },
        bigPlays: [
          '12 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=4|c=0:16|d=2|t=12]'
        ] },
      { week:  8, date: '2034-10-29', kickoff: null,
        opponent: 'Tennessee Titans', home: false, conference: false, division: true,
        result: { teamScore: 10, opponentScore: 21 }, booster: null,
        stats: {
          completions: 36, attempts: 49, passingYards: 295,
          passingYac: 112, passingTd: 1, interceptions: 1, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 8.2, rating: 86.7
        },
        bigPlays: [
          '1 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=2|c=1:32|d=1|t=1]',
          'interception thrown [w=Greg Smith|p=S|e=5181309|q=4|c=6:29|d=3|t=4]'
        ] },
      { week:  9, date: '2034-11-05', kickoff: null,
        opponent: null, home: false, conference: false, bye: true,
        result: null, booster: null, stats: null },
      { week: 10, date: '2034-11-12', kickoff: null,
        opponent: 'Tennessee Titans', home: true, conference: false, division: true,
        result: { teamScore: 27, opponentScore: 24 }, booster: null,
        stats: {
          completions: 28, attempts: 49, passingYards: 296,
          passingYac: 90, passingTd: 1, interceptions: 0, carries: 2,
          rushingYards: 3, rushingTd: 0, rushingLong: 1, sacks: 1,
          fumbles: 0, passingAvg: 10.6, rating: 81.7, rushingAvg: 1.5
        },
        bigPlays: [
          '8 yard passing touchdown [w=Marvin Harrison Jr.|p=WR|e=4432708|q=3|c=2:04|d=1|t=8]'
        ] },
      { week: 11, date: '2034-11-19', kickoff: null,
        opponent: 'New Orleans Saints', home: false, conference: false,
        result: { teamScore: 13, opponentScore: 17 }, booster: null,
        stats: {
          completions: 21, attempts: 29, passingYards: 168,
          passingYac: 44, passingTd: 1, interceptions: 0, carries: 1,
          rushingYards: 1, rushingTd: 0, rushingLong: 1, sacks: 2,
          fumbles: 0, passingAvg: 8, rating: 98.1, rushingAvg: 1
        },
        bigPlays: [
          '8 yard passing touchdown [w=Luke Musgrave|p=TE|e=4428085|q=1|c=1:02|d=3|t=2]'
        ] },
      { week: 12, date: '2034-11-26', kickoff: null,
        opponent: 'Denver Broncos', home: true, conference: false,
        result: { teamScore: 30, opponentScore: 17 }, booster: null,
        stats: {
          completions: 20, attempts: 32, passingYards: 216,
          passingYac: 47, passingTd: 2, interceptions: 0, carries: 3,
          rushingYards: 0, rushingTd: 0, rushingLong: 2, sacks: 1,
          fumbles: 0, passingAvg: 10.8, rating: 103.1, rushingAvg: 0
        },
        bigPlays: [
          '4 yard passing touchdown [w=Junior Sherrill|p=WR|e=5078165|q=1|c=9:18|d=1|t=4]',
          '2 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=2|c=5:00|d=1|t=2]'
        ] },
      { week: 13, date: '2034-12-03', kickoff: null,
        opponent: 'Indianapolis Colts', home: true, conference: false, division: true,
        result: { teamScore: 37, opponentScore: 17 }, booster: null,
        stats: {
          completions: 40, attempts: 52, passingYards: 378,
          passingYac: 110, passingTd: 3, interceptions: 1, carries: 4,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 9.5, rating: 107.7, rushingAvg: -0.5
        },
        bigPlays: [
          '12 yard passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=3|c=7:15|d=1|t=10]',
          '7 yard game-winning passing touchdown [w=Jalen Royals|p=WR|e=5082630|q=4|c=13:07|d=1|t=7]',
          '21 yard passing touchdown [w=Max Gerlich|p=WR|e=5207798|q=4|c=6:13|d=1|t=10]',
          'interception thrown [w=Chris Johnson|p=CB|e=4869579|q=2|c=4:53|d=3|t=12]'
        ] },
      { week: 14, date: '2034-12-10', kickoff: null,
        opponent: 'Philadelphia Eagles', home: true, conference: false,
        result: { teamScore: 14, opponentScore: 17 }, booster: null,
        stats: {
          completions: 31, attempts: 42, passingYards: 240,
          passingYac: 66, passingTd: 1, interceptions: 0, carries: 1,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 3,
          fumbles: 0, passingAvg: 7.7, rating: 95.3, rushingAvg: 0
        },
        bigPlays: [
          '24 yard passing touchdown [w=Junior Sherrill|p=WR|e=5078165|q=4|c=13:52|d=2|t=4]'
        ] },
      { week: 15, date: '2034-12-17', kickoff: null,
        opponent: 'Las Vegas Raiders', home: false, conference: false,
        result: { teamScore: 3, opponentScore: 37 }, booster: null,
        stats: {
          completions: 31, attempts: 47, passingYards: 283,
          passingYac: 87, passingTd: 0, interceptions: 2, carries: 1,
          rushingYards: -1, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 9.1, rating: 64.4, rushingAvg: -1
        },
        bigPlays: [
          'interception thrown [w=Nick Cross|p=S|e=4426403|q=2|c=10:19|d=2|t=12]',
          'interception thrown [w=Nick Cross|p=S|e=4426403|q=2|c=1:20|d=1|t=20]'
        ] },
      { week: 16, date: '2034-12-24', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: true, conference: false, division: true,
        result: { teamScore: 20, opponentScore: 14 }, booster: null,
        stats: {
          completions: 24, attempts: 28, passingYards: 213,
          passingYac: 76, passingTd: 1, interceptions: 0, carries: 4,
          rushingYards: -2, rushingTd: 0, rushingLong: 0, sacks: 2,
          fumbles: 0, passingAvg: 8.9, rating: 110.3, rushingAvg: -0.5
        },
        bigPlays: [
          '8 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=1|c=9:19|d=1|t=8]'
        ] },
      { week: 17, date: '2034-12-31', kickoff: null,
        opponent: 'Indianapolis Colts', home: false, conference: false, division: true,
        result: { teamScore: 16, opponentScore: 19 }, booster: null,
        stats: {
          completions: 20, attempts: 36, passingYards: 143,
          passingYac: 53, passingTd: 1, interceptions: 0, carries: 0,
          rushingYards: 0, rushingTd: 0, rushingLong: 0, sacks: 1,
          fumbles: 0, passingAvg: 7.2, rating: 74.2
        },
        bigPlays: [
          '5 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=2|c=1:07|d=2|t=5]'
        ] },
      { week: 18, date: '2035-01-07', kickoff: null,
        opponent: 'Jacksonville Jaguars', home: false, conference: false, division: true,
        result: { teamScore: 24, opponentScore: 6 }, booster: null,
        stats: {
          completions: 24, attempts: 35, passingYards: 229,
          passingYac: 74, passingTd: 2, interceptions: 1, carries: 6,
          rushingYards: 5, rushingTd: 0, rushingLong: 5, sacks: 4,
          fumbles: 0, passingAvg: 9.5, rating: 93.6, rushingAvg: 0.8
        },
        bigPlays: [
          '1 yard passing touchdown [w=Junior Sherrill|p=WR|e=5078165|q=2|c=4:35|d=2|t=1]',
          '6 yard passing touchdown [w=Colston Loveland|p=TE|e=4723086|q=2|c=0:21|d=1|t=5]',
          'interception thrown [w=Jorden Edmonds|p=CB|e=5209375|q=1|c=14:16|d=2|t=7]'
        ] },
    ],
  }
};
