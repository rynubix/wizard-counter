// The rules of Wizard, kept apart from the screen so they are easy to check.
const Rules = {
  CARDS: 60,
  MIN_PLAYERS: 3,
  MAX_PLAYERS: 6,

  // Every card is dealt in the last round, so 3 players play 20 rounds, 6 play 10.
  maxRounds: players => Math.floor(Rules.CARDS / players),

  // Exact prediction: 20 points plus 10 per trick. Otherwise minus 10 per trick off.
  points: (bid, won) => (bid === won ? 20 + 10 * won : -10 * Math.abs(bid - won)),

  sum: list => list.reduce((a, b) => a + (b || 0), 0),

  // Running totals after each finished round: [[p1, p2, ...], ...]
  totals(rounds, players) {
    const run = Array(players).fill(0);
    return rounds.filter(r => r.phase === 'done').map(r => {
      r.bids.forEach((b, i) => { run[i] += Rules.points(b, r.won[i]); });
      return [...run];
    });
  },

  // Place of each player; equal scores share a place.
  places: scores => scores.map(s => 1 + scores.filter(x => x > s).length),

  // No card is left to turn over, so there is no trump.
  noCardLeft: (players, roundNo) => players * roundNo === Rules.CARDS,
};
if (typeof module !== 'undefined') module.exports = Rules;
