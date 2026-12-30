// Awards for one finished game, and each player's record across all finished games.
const Stats = {
  // One entry per player: what happened to them, round by round.
  byPlayer(game) {
    const rounds = game.rounds.filter(r => r.phase === 'done'), totals = Rules.totals(game);
    return game.players.map((name, p) => {
      const line = rounds.map(r => { const bid = Rules.finalBid(r, p), won = r.won[p]; return { bid, won, hit: bid === won, points: Rules.points(game.edition, bid, won) }; });
      let run = 0, streak = 0;
      for (const l of line) { run = l.hit ? run + 1 : 0; streak = Math.max(streak, run); }
      return {
        name, line, streak, rounds: line.length, hits: line.filter(l => l.hit).length, zeros: line.filter(l => l.hit && l.bid === 0).length,
        over: Rules.sum(line.map(l => Math.max(0, l.bid - l.won))), under: Rules.sum(line.map(l => Math.max(0, l.won - l.bid))),
        led: totals.filter(t => t[p] === Math.max(...t)).length, score: totals.at(-1)?.[p] ?? 0,
        best: Math.max(...line.map(l => l.points)), worst: Math.min(...line.map(l => l.points)),
      };
    });
  },

  // [{ key, who: [names], value, round }]. An award is shared on a tie and left out when
  // everyone would get it or when nothing worth an award happened.
  awards(game) {
    const all = Stats.byPlayer(game), n = all[0].rounds, out = [];
    if (n < 2) return out;
    const give = (key, values, { least = false, from = 1 } = {}) => {
      const top = least ? Math.min(...values) : Math.max(...values), who = all.filter((_, i) => values[i] === top);
      if (who.length === all.length || (!least && top < from)) return;
      const at = key === 'moment' || key === 'crash' ? who[0].line.findIndex(l => Math.abs(l.points) === top && l.points > 0 === (key === 'moment')) + 1 : 0;
      out.push({ key, who: who.map(a => a.name), value: top, of: n, round: who.length === 1 ? at : 0 });
    };
    give('oracle', all.map(a => a.hits));
    give('clouded', all.map(a => a.hits), { least: true });
    give('streak', all.map(a => a.streak), { from: 2 });
    give('leader', all.map(a => a.led));
    give('moment', all.map(a => a.best));
    give('crash', all.map(a => Math.max(0, -a.worst)));
    give('hopes', all.map(a => a.over));
    give('modest', all.map(a => a.under));
    give('zero', all.map(a => a.zeros), { from: 2 });
    if (n >= 4) {
      const totals = Rules.totals(game), half = Rules.places(totals[Math.floor(n / 2) - 1]), end = Rules.places(totals.at(-1));
      give('comeback', half.map((h, p) => h - end[p]));
    }
    return out;
  },

  // Players are matched by name, whatever the capitals. Junior counts for everything but points,
  // because its scores are not comparable.
  records(games) {
    const map = new Map();
    for (const game of [...games].sort((a, b) => a.updated - b.updated)) {
      const all = Stats.byPlayer(game), top = Math.max(...all.map(a => a.score));
      for (const a of all) {
        const key = a.name.trim().toLowerCase();
        const r = map.get(key) ?? { games: 0, wins: 0, rounds: 0, hits: 0, streak: 0, scores: [] };
        map.set(key, r);
        r.name = a.name; r.games++; r.wins += a.score === top; r.rounds += a.rounds; r.hits += a.hits; r.streak = Math.max(r.streak, a.streak);
        if (game.edition !== 'junior') r.scores.push(a.score);
      }
    }
    return [...map.values()].map(r => ({
      ...r, rate: r.rounds ? r.hits / r.rounds : 0,
      average: r.scores.length ? Math.round(Rules.sum(r.scores) / r.scores.length) : null, best: r.scores.length ? Math.max(...r.scores) : null,
    })).sort((a, b) => b.wins - a.wins || b.rate - a.rate || a.name.localeCompare(b.name));
  },

  ICONS: {
    oracle: '<path fill="#ffd982" d="M12 37h24l4 7H8z"/><circle cx="24" cy="22" r="17" fill="#8f6ae0"/><path fill="#fff" d="M24 11l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>',
    clouded: '<path fill="#ffd982" d="M12 37h24l4 7H8z"/><circle cx="24" cy="22" r="17" fill="#6d6391"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round" d="M26 5l-6 11 8 4-7 8 4 11"/>',
    streak: '<path fill="#f0713a" d="M25 3c3 9 14 14 14 27a15 15 0 0 1-30 0c0-7 4-10 6-16 3 3 4 5 5 8 4-5 5-11 5-19Z"/><path fill="#ffd982" d="M25 23c1 5 7 7 7 13a8 8 0 0 1-16 0c0-5 6-7 9-13Z"/>',
    leader: '<path fill="#ffd982" d="M5 13l10 9 9-15 9 15 10-9-4 24H9z"/><path fill="#d9a83f" d="M9 39h30v5H9z"/><g fill="#d23c34"><circle cx="24" cy="30" r="3.4"/><circle cx="15" cy="31" r="2.4"/><circle cx="33" cy="31" r="2.4"/></g>',
    moment: '<path fill="#ffd982" d="M24 3l6.300 13.700 14.900 1.800-11 10.200 2.900 14.800L24 36.200 10.900 43.500l2.900-14.800-11-10.200 14.900-1.800z"/>',
    crash: '<path fill="#6d6391" d="M12 24a9 9 0 0 1 1-18 12 12 0 0 1 22 2 8 8 0 0 1 1 16z"/><path fill="#ffd982" d="M26 20L15 33h8l-4 12 14-16h-8l5-9z"/>',
    hopes: '<path fill="#d23c34" d="M24 3c9 0 15 7 15 15S31 32 28 35h-8C17 32 9 26 9 18S15 3 24 3Z"/><path fill="#ffd982" d="M24 3c4 4 6 9 6 15s-1 12-3 17h-6c-2-5-3-11-3-17s2-11 6-15Z"/><path fill="#b9824a" d="M19 38h10v7H19z"/>',
    modest: '<path fill="#2f9a58" d="M8 24h32v20H8z"/><path fill="#57c483" d="M5 16h38v9H5z"/><path fill="#ffd982" d="M21 16h6v28h-6zM24 16C14 16 10 5 17 4c5 0 7 7 7 12 0-5 2-12 7-12 7 1 3 12-7 12Z"/>',
    zero: '<path fill="#2f74d0" d="M24 3l17 6v13c0 11-7 19-17 23C14 41 7 33 7 22V9z"/><ellipse cx="24" cy="23" rx="6.500" ry="9.500" fill="none" stroke="#fff" stroke-width="5"/>',
    comeback: '<path fill="none" stroke="#57c483" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M5 14l11 19 9-10 16-15"/><path fill="#57c483" d="M28 4h17v17z"/>',
  },
  icon: key => `<svg class="medal" viewBox="0 0 48 48" aria-hidden="true">${Stats.ICONS[key]}</svg>`,
};
if (typeof module !== 'undefined') module.exports = Stats;
