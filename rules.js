// The rules of Wizard, kept apart from the screen so they are easy to check.
const Rules = {
  MIN_PLAYERS: 3,
  MAX_PLAYERS: 6,

  // cards: the special cards in the box. on: which of them start switched on.
  EDITIONS: {
    classic: { cards: [] },
    a30: { cards: ['shapeshifter', 'dragon', 'fairy', 'bomb', 'werewolf', 'juggler', 'cloud', 'witch', 'vampire'] },
    a25: { cards: ['shapeshifter', 'dragon', 'fairy', 'bomb', 'werewolf', 'juggler', 'cloud'] },
    a20: { cards: ['dragon', 'fairy', 'bomb', 'werewolf', 'juggler', 'cloud'] },
    dsa: { cards: ['darkeye'] },
    camelot: { cards: ['grail', 'excalibur', 'merlin', 'morgan'] },
    junior: { cards: [] },
    custom: { cards: ['shapeshifter', 'dragon', 'fairy', 'bomb', 'werewolf', 'juggler', 'cloud', 'witch', 'vampire', 'darkeye', 'grail', 'excalibur', 'merlin', 'morgan'], on: [] },
  },
  // These take the place of the 2s, so the deck does not grow.
  REPLACING: ['grail', 'excalibur', 'merlin', 'morgan'],

  startCards: edition => [...(Rules.EDITIONS[edition].on ?? Rules.EDITIONS[edition].cards)],

  // The deck is dealt out completely in the last round. Special cards don't add rounds.
  maxRounds: (edition, players) =>
    edition === 'junior' ? Math.min(8, Math.floor(36 / players)) : Math.floor(60 / players),

  // Is no card left to turn over, so that there is no trump? A special card shuffled in
  // leaves one over. The Dark Eye is the exception: its left-over card is kept for its effect.
  noCardLeft(edition, cards, players, no) {
    if (edition === 'junior') return players * no >= 36;
    const extra = cards.filter(c => !Rules.REPLACING.includes(c) && c !== 'darkeye').length;
    return players * no >= 60 + extra;
  },

  // Exact prediction: 20 points plus 10 per trick. Otherwise minus 10 per trick off.
  // Junior: one point per trick, one for a correct zero, and never minus.
  points(edition, bid, won) {
    if (edition === 'junior') return bid === won ? Math.max(1, won) : 0;
    return bid === won ? 20 + 10 * won : -10 * Math.abs(bid - won);
  },

  sum: list => list.reduce((a, b) => a + (b || 0), 0),

  // The Cloud moves the prediction of the player who won it by one.
  finalBid: (r, p) => r.bids[p] + (r.cloud?.p === p ? r.cloud.d ?? 0 : 0),

  // Running totals after each finished round: [[p1, p2, ...], ...]
  totals(game) {
    const run = Array(game.players.length).fill(0);
    return game.rounds.filter(r => r.phase === 'done').map(r => {
      r.bids.forEach((_, p) => { run[p] += Rules.points(game.edition, Rules.finalBid(r, p), r.won[p]); });
      return [...run];
    });
  },

  // Place of each player; equal scores share a place.
  places: scores => scores.map(s => 1 + scores.filter(x => x > s).length),
};
if (typeof module !== 'undefined') module.exports = Rules;
