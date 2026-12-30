// "How to play": the basic rules with drawn cards and example tricks that play themselves.
const GUIDE = {
  en: {
    title: 'How to play', open: 'How to play', letters: { w: 'W', j: 'J' }, names: { w: 'Wizard', j: 'Jester' }, seats: ['Mia', 'Jonas', 'Lena', 'Paul'],
    goal: ['Say it, then do it', 'Before each round, you predict how many tricks you will win. You score only if you win <b>exactly</b> that many. One too many is as bad as one too few.', 'A trick is one card from each player. The best card wins all of them.'],
    cards: ['The 60 cards', 'Four colors, each with the numbers 1 to 13. 13 is the highest.', '4 Wizards beat everything.', '4 Jesters lose to everything.'],
    round: ['How a round goes', [
      ['Deal', 'One card each in round 1, two in round 2, and so on.'],
      ['Turn up the trump', 'The next card from the pile shows the trump color. Trump beats the other three colors.'],
      ['Predict', 'Look at your cards and say how many tricks you will win. The player to the left of the dealer starts.'],
      ['Play', 'That same player leads the first trick. Whoever wins a trick leads the next one.'],
      ['Score', 'Compare tricks won with tricks predicted. Then the next player deals.']]],
    follow: ['Which card may you play?', 'Red was led, and you have red. So you must play red. Wizards and Jesters are always allowed.', 'Allowed', 'Not allowed', 'No card in the led color? Then play whatever you like, trump or not.'],
    trick: ['Who wins the trick?', 'Pick an example and watch. Trump is blue, and Mia leads.', 'Play again', 'wins'],
    demos: [
      ['No trump played', 'Red was led, so the highest red card wins. The green 13 is another color and does not count.'],
      ['Trump', 'Lena has no red and plays trump. Even a blue 2 beats every red card.'],
      ['Wizard', 'A Wizard beats everything, trump too. If there are several, the first one played wins.'],
      ['Jester led', 'A Jester sets no color. The next card does, so here it is green, and the highest green card wins.']],
    score: ['Points', 'Exactly right', '20 points, plus 10 for each trick', 'Wrong', 'Minus 10 for each trick you are off', (a, b) => `Said ${a}, won ${b}`],
    trump: ['When there is no clear trump', [['j', 'A Jester is turned up: no trump this round.'], ['w', 'A Wizard is turned up: the dealer picks the color.'], ['', 'Last round: all cards are dealt, so there is no trump.']]],
    end: ['The end', 'The number of rounds depends on how many of you play. Whoever has the most points at the end wins.', 'players', 'rounds'],
    special: 'Playing with special cards?', specialNote: 'The anniversary editions and some others add them. Learn the basic game first.',
  },
  de: {
    title: 'So geht Wizard', open: 'Spielregeln', letters: { w: 'Z', j: 'N' }, names: { w: 'Zauberer', j: 'Narr' }, seats: ['Mia', 'Jonas', 'Lena', 'Paul'],
    goal: ['Erst ansagen, dann schaffen', 'Vor jeder Runde sagst du voraus, wie viele Stiche du gewinnst. Punkte gibt es nur, wenn es <b>genau</b> so viele werden. Einer zu viel ist so schlecht wie einer zu wenig.', 'Ein Stich besteht aus einer Karte von jedem. Die beste Karte gewinnt sie alle.'],
    cards: ['Die 60 Karten', 'Vier Farben mit den Zahlen 1 bis 13. Die 13 ist die höchste.', '4 Zauberer schlagen alles.', '4 Narren verlieren gegen alles.'],
    round: ['So läuft eine Runde', [
      ['Geben', 'In Runde 1 bekommen alle eine Karte, in Runde 2 zwei und so weiter.'],
      ['Trumpf aufdecken', 'Die nächste Karte vom Stapel zeigt die Trumpffarbe. Trumpf schlägt die anderen drei Farben.'],
      ['Vorhersagen', 'Schau deine Karten an und sag, wie viele Stiche du gewinnst. Es beginnt, wer links neben dem Geber sitzt.'],
      ['Spielen', 'Dieselbe Person spielt zum ersten Stich aus. Wer einen Stich gewinnt, spielt zum nächsten aus.'],
      ['Werten', 'Vergleicht gewonnene und angesagte Stiche. Danach gibt die nächste Person.']]],
    follow: ['Welche Karte darfst du spielen?', 'Rot wurde ausgespielt, und du hast Rot. Also musst du Rot spielen. Zauberer und Narren sind immer erlaubt.', 'Erlaubt', 'Nicht erlaubt', 'Keine Karte in der ausgespielten Farbe? Dann spiel, was du willst, Trumpf oder nicht.'],
    trick: ['Wer gewinnt den Stich?', 'Wähle ein Beispiel und schau zu. Trumpf ist Blau, und Mia spielt aus.', 'Noch einmal', 'gewinnt'],
    demos: [
      ['Ohne Trumpf', 'Rot wurde ausgespielt, also gewinnt die höchste rote Karte. Die grüne 13 hat eine andere Farbe und zählt nicht.'],
      ['Trumpf', 'Lena hat kein Rot und spielt Trumpf. Schon eine blaue 2 schlägt jede rote Karte.'],
      ['Zauberer', 'Ein Zauberer schlägt alles, auch Trumpf. Liegen mehrere im Stich, gewinnt der zuerst gespielte.'],
      ['Narr zuerst', 'Ein Narr gibt keine Farbe vor. Das macht erst die nächste Karte, hier also Grün. Die höchste grüne Karte gewinnt.']],
    score: ['Punkte', 'Genau richtig', '20 Punkte und 10 für jeden Stich', 'Daneben', 'Minus 10 für jeden Stich Unterschied', (a, b) => `${a} angesagt, ${b} gewonnen`],
    trump: ['Wenn der Trumpf nicht klar ist', [['j', 'Ein Narr wird aufgedeckt: kein Trumpf in dieser Runde.'], ['w', 'Ein Zauberer wird aufgedeckt: Wer gibt, wählt die Farbe.'], ['', 'Letzte Runde: Alle Karten sind verteilt, also gibt es keinen Trumpf.']]],
    end: ['Das Ende', 'Wie viele Runden ihr spielt, hängt davon ab, wie viele ihr seid. Wer am Ende die meisten Punkte hat, gewinnt.', 'Personen', 'Runden'],
    special: 'Spielt ihr mit Sonderkarten?', specialNote: 'Die gibt es in den Jubiläumseditionen und einigen anderen. Lernt am besten zuerst das Grundspiel.',
  },
};

const Guide = {
  demo: 0,
  // Cards are written as color and number (r9), w for Wizard, j for Jester. Trump is blue.
  DEMOS: [['r7', 'r11', 'g13', 'r4'], ['r12', 'r5', 'b2', 'r13'], ['r10', 'w', 'b13', 'w'], ['j', 'g6', 'r12', 'g9']],

  // Who wins a trick, by the basic rules.
  winner(cards, trump) {
    const wizard = cards.indexOf('w');
    if (wizard >= 0) return wizard;
    const led = cards.find(c => c !== 'j')?.[0];
    if (!led) return 0; // only Jesters: the first one wins
    const worth = c => (c === 'j' ? -1 : c[0] === trump ? 100 + +c.slice(1) : c[0] === led ? +c.slice(1) : 0);
    return cards.reduce((best, c, i) => (worth(c) > worth(cards[best]) ? i : best), 0);
  },

  card(c, g, t, extra = '') {
    const kind = { r: 'red', b: 'blue', g: 'green', y: 'yellow' }[c[0]], label = kind ? c.slice(1) : g.letters[c];
    const art = c === 'w' ? '<svg viewBox="0 0 48 48"><path fill="#7a4fd0" d="M12 36C17 29 19 20 22 13c2-5 8-7 12-4-5 0-6 3-5 7 2 8 4 14 8 20Z"/><path fill="#7a4fd0" d="M3 38q6-5 11-2 10 5 20 0 5-3 11 2c0 5-11 6-21 6S3 43 3 38Z"/><path fill="#ffd982" d="M13 33q11 5 22 0l2 4q-13 6-26 0Z"/></svg>'
      : c === 'j' ? '<svg viewBox="0 0 48 48"><path fill="#d23c34" d="M24 34H11Q12 18 4 16q12-7 20 7Z"/><path fill="#2f9a58" d="M24 34h13Q36 18 44 16q-12-7-20 7Z"/><path fill="#f4bd1a" d="M16 34Q17 18 24 6q7 12 8 28Z"/><path fill="#1a1238" d="M10 34h28v6H10Z"/><g fill="#1a1238"><circle cx="4" cy="17" r="3"/><circle cx="44" cy="17" r="3"/><circle cx="24" cy="6" r="3"/></g></svg>' : '';
    const name = kind ? `${t.colors[kind]} ${label}` : g.names[c];
    return `<span class="pc ${kind ?? 'magic'} ${extra}" role="img" aria-label="${name}"><b>${label}</b>${art || `<em>${label}</em>`}</span>`;
  },

  table(g, t) {
    const cards = Guide.DEMOS[Guide.demo], win = Guide.winner(cards, 'b');
    return `<div class="trick" id="trick">${cards.map((c, i) => `<div class="seat4${i === win ? ' win' : ''}" style="--n:${i}">${Guide.card(c, g, t)}<span>${g.seats[i]}</span></div>`).join('')}</div>
      <p class="verdict" id="verdict"><b>${g.seats[win]} ${g.trick[3]}.</b> ${g.demos[Guide.demo][1]}</p>`;
  },

  screen(g, t, { topBar, chip, role, cardHelp, back }) {
    const c = (x, extra) => Guide.card(x, g, t, extra);
    const pips = (n, on) => Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('');
    const example = (said, won, cls) => { const p = Rules.points('classic', said, won); return `<div class="ex ${cls}"><span class="pips" aria-hidden="true">${pips(Math.max(said, won), said)}<br>${pips(Math.max(said, won), won)}</span><span>${g.score[5](said, won)}</span><b>${p > 0 ? '+' + p : '−' + -p}</b></div>`; };
    return `<header class="intro">${topBar}<h1>${g.title}</h1></header><div class="pages">
    <section class="card"><h2>${g.goal[0]}</h2><p>${g.goal[1]}</p><p>${g.goal[2]}</p></section>
    <section class="card"><h2>${g.cards[0]}</h2><div class="fan">${['r1', 'b5', 'g9', 'y13'].map(x => c(x)).join('')}</div><p>${g.cards[1]}</p>
      <div class="magic2"><div>${c('w')}<p>${g.cards[2]}</p></div><div>${c('j')}<p>${g.cards[3]}</p></div></div></section>
    <section class="card"><h2>${g.round[0]}</h2><ol class="steps">${g.round[1].map(([a, b], i) => `<li><b>${a}${i === 0 ? role('deals') : i === 2 ? role('starts') : ''}</b>${b}</li>`).join('')}</ol></section>
    <section class="card"><h2>${g.follow[0]}</h2><p>${g.follow[1]}</p><div class="hand"><div><div class="fan">${['r3', 'r10', 'w', 'j'].map(x => c(x)).join('')}</div><span>${g.follow[2]}</span></div>
      <div><div class="fan">${['b8', 'g12'].map(x => c(x, 'no')).join('')}</div><span>${g.follow[3]}</span></div></div><p>${g.follow[4]}</p></section>
    <section class="card"><h2>${g.trick[0]}</h2><div class="case">${c('b5')}<p>${g.trick[1]}</p></div><div class="chips">${g.demos.map((d, i) => chip('demo-' + i, 'demo', i, '', Guide.demo === i, d[0])).join('')}</div>
      <div aria-live="polite">${Guide.table(g, t)}</div><button class="soft" id="replay" data-act="demo" data-i="${Guide.demo}">${g.trick[2]}</button></section>
    <section class="card"><h2>${g.score[0]}</h2><h3>${g.score[1]}</h3><p>${g.score[2]}</p>${example(2, 2, 'good')}
      <h3>${g.score[3]}</h3><p>${g.score[4]}</p>${example(2, 3, 'bad')}${example(3, 1, 'bad')}</section>
    <section class="card"><h2>${g.trump[0]}</h2>${g.trump[1].map(([x, s]) => `<div class="case">${x ? c(x) : '<span class="pc empty" aria-hidden="true"></span>'}<p>${s}</p></div>`).join('')}</section>
    <section class="card"><h2>${g.end[0]}</h2><p>${g.end[1]}</p><div class="counts">${[3, 4, 5, 6].map(n => `<div><span>${n} ${g.end[2]}</span><b>${Rules.maxRounds('classic', n)}</b><span>${g.end[3]}</span></div>`).join('')}</div>
      <h3>${g.special}</h3><p>${g.specialNote}</p>${cardHelp}</section>
    <section class="card">${back}<button class="go alt" id="g-new" data-act="toSetup">${t.newGame}</button></section></div>`;
  },

  // Deals the example trick card by card. Without this, everything is simply shown.
  play() {
    for (const id of ['trick', 'verdict']) {
      const el = document.getElementById(id);
      if (el) { el.classList.remove('run'); void el.offsetWidth; el.classList.add('run'); }
    }
  },
  // The first time the example scrolls into view, it plays by itself.
  watch() {
    const el = document.getElementById('trick');
    if (!el || !('IntersectionObserver' in window)) return;
    const seen = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { seen.disconnect(); Guide.play(); } }, { threshold: 0.6 });
    seen.observe(el);
  },
};
if (typeof module !== 'undefined') module.exports = { Guide, GUIDE };
