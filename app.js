{
  const KEY = 'wizard-score-v2', OLD_KEY = 'wizard-score-v1', LANG_KEY = 'wizard-lang';
  // The color of the moon for each trump.
  const COLORS = { red: '#d23c34', blue: '#2f74d0', green: '#2f9a58', yellow: '#f4bd1a', none: '#8d8996' };
  const UNSET = '#efe4c8';
  const app = document.getElementById('app'), dlg = document.getElementById('dlg');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const num = n => (n < 0 ? '−' + -n : '' + n), signed = n => (n > 0 ? '+' : '') + num(n);
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };

  const isDone = g => g.rounds.at(-1).phase === 'done';

  let lang = read(LANG_KEY) ?? (navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en');
  if (!TEXT[lang]) lang = 'en';
  let t = TEXT[lang];
  const store = load();                 // { games: [...], current: id }
  let game = store.games.find(g => g.id === store.current) ?? null;
  let saveFailed = false;
  // Reopening the app in the middle of a game goes straight back to it; otherwise it starts at home.
  const JUST_NOW = 30 * 60 * 1000;
  let view = game && !isDone(game) && Date.now() - game.updated < JUST_NOW ? 'game' : 'home';
  let setup = newSetup();
  let dialog = null;                    // { kind: 'menu' | 'edit' | 'remove', ... }

  // ---- storage ------------------------------------------------------------
  function load() {
    try { const s = JSON.parse(read(KEY)); if (Array.isArray(s?.games)) return s; } catch { /* start fresh */ }
    try { // the first version kept a single game
      const o = JSON.parse(read(OLD_KEY));
      if (o?.players && o.rounds) {
        const now = Date.now();
        return { games: [{ ...o, id: 'g' + now, started: now, updated: now, edition: 'classic', cards: [] }], current: 'g' + now };
      }
    } catch { /* start fresh */ }
    return { games: [], current: null };
  }
  const save = () => { store.current = game?.id ?? null; saveFailed = !write(KEY, JSON.stringify(store)); };

  function newSetup() {
    const old = game ?? store.games.reduce((a, g) => (!a || g.updated > a.updated ? g : a), null);
    return {
      names: old ? [...old.players] : ['', '', '', ''], dealer: 0, edition: old?.edition ?? 'classic', cards: old ? [...old.cards] : [],
      rounds: old?.cut?.total ?? old?.total ?? 15, hook: old?.hook ?? false, error: '',
    };
  }
  const newRound = (g, no) => ({
    trump: Rules.noCardLeft(g.edition, g.cards, g.players.length, no) ? 'none' : null,
    bids: Array(g.players.length).fill(null), won: Array(g.players.length).fill(0), voids: 0, cloud: null, phase: 'bid',
  });
  const scoresOf = g => Rules.totals(g).at(-1) ?? g.players.map(() => 0);
  const bombs = () => game.cards.includes('bomb'), grails = () => game.cards.includes('grail') && game.cards.includes('excalibur');
  const canVoid = () => bombs() || grails();

  // ---- pieces -------------------------------------------------------------
  // Everything that belongs to a player wears the color of their line in the graph.
  const hue = p => `class="pl" style="--p:${Chart.COLORS[p]}"`;
  const trumpPicker = (current, act) => `<div class="trumps" role="group" aria-label="${t.trump}">${
    Object.keys(COLORS).map(k => `<button id="${act}-${k}" class="t ${k}" data-act="${act}" data-v="${k}" aria-pressed="${current === k}"><i></i>${t.colors[k]}</button>`).join('')}</div>`;

  const stepper = (id, act, i, value, min, max, name, what) => `<div class="step">
    <button type="button" id="${id}-m" data-act="${act}" data-i="${i}" data-v="-1" aria-label="${esc(t.fewer(name, what))}" ${value !== null && value <= min ? 'disabled' : ''}>−</button>
    <output aria-label="${esc(name)}, ${what}">${value ?? '–'}</output>
    <button type="button" id="${id}-p" data-act="${act}" data-i="${i}" data-v="1" aria-label="${esc(t.more(name, what))}" ${value !== null && value >= max ? 'disabled' : ''}>+</button></div>`;

  const chip = (id, act, i, v, on, label, off) => `<button type="button" id="${id}" class="chip" data-act="${act}" data-i="${i}" data-v="${v}" aria-pressed="${on}" ${off ? 'disabled' : ''}>${esc(label)}</button>`;

  const cardHelp = cards => !cards.length ? '' : `<details id="help"><summary>${t.whatCards}</summary><dl>${cards.map(c => {
    const [name, played, turned] = t.cards[c];
    return `<dt>${name}</dt><dd>${played}${turned ? `<small>${t.turned}${turned}</small>` : ''}</dd>`;
  }).join('')}</dl></details>`;

  // Who deals (a fan of cards) and who starts (a magic wand).
  const ROLES = {
    deals: '<g stroke="#1a1238" stroke-width="2.500" stroke-linejoin="round"><rect x="15" y="9" width="18" height="27" rx="3" fill="#d23c34" transform="rotate(-28 24 44)"/><rect x="15" y="9" width="18" height="27" rx="3" fill="#f4bd1a" transform="rotate(28 24 44)"/><rect x="15" y="6" width="18" height="29" rx="3" fill="#fff"/></g><path fill="#7a4fd0" d="M24 12l2.400 5.600 6 .5-4.600 4 1.400 5.900-5.200-3.100-5.200 3.100 1.400-5.900-4.600-4 6-.5z"/>',
    starts: '<path stroke="#1a1238" stroke-width="9" stroke-linecap="round" d="M8 41L27 21"/><path stroke="#fff" stroke-width="3" stroke-linecap="round" d="M8 41l4-4"/><path fill="#7a4fd0" stroke="#1a1238" stroke-width="2.500" stroke-linejoin="round" d="M31 3l3.600 9 9.700.7-7.500 6.200 2.400 9.400-8.200-5.200-8.200 5.200 2.400-9.400-7.500-6.200 9.700-.7z"/><path fill="#7a4fd0" d="M12 8l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500zM39 32l1.300 3.200 3.200 1.300-3.200 1.300L39 41l-1.300-3.200-3.200-1.300 3.200-1.300z"/>',
  };
  const roleIcon = k => `<svg viewBox="0 0 48 48" aria-hidden="true">${ROLES[k]}</svg>`;
  const role = k => `<span class="role ${k}">${roleIcon(k)}${t[k]}</span>`;

  const langPicker = () => `<div class="langs" role="group" aria-label="${t.language}">${
    [['en', 'English'], ['de', 'Deutsch']].map(([k, n]) => `<button type="button" lang="${k}" id="lang-${k}" class="chip" data-act="lang" data-v="${k}" aria-pressed="${lang === k}">${n}</button>`).join('')}</div>`;

  // What the Bomb and the Cloud did in a round. p is the id and action prefix.
  const extras = (r, no, p) => (canVoid() ? `<div class="row"><div class="who"><b>${t.voids}</b><small>${[bombs() && t.voidsBomb, grails() && t.voidsGrail].filter(Boolean).join(' · ')}</small></div>
      ${stepper(p + 'void', p + 'void', 0, r.voids, 0, r.voids + Math.max(0, no - Rules.sum(r.won) - r.voids), t.voids, '')}</div>` : '')
    + (game.cards.includes('cloud') ? `<div class="cloud"><b>${t.cloud}</b><div class="chips">${chip(p + 'cl-x', p + 'cloud', -1, '', !r.cloud, t.nobody)}${
      game.players.map((n, i) => chip(p + 'cl-' + i, p + 'cloud', i, '', r.cloud?.p === i, n)).join('')}</div>${
      r.cloud ? `<div class="chips"><span>${esc(t.cloudBy(game.players[r.cloud.p]))}</span><span class="pm">${[-1, 1].map(d => chip(p + 'cd' + d, p + 'cloudby', 0, d, r.cloud.d === d, signed(d), r.bids[r.cloud.p] + d < 0)).join('')}</span></div>` : ''}</div>` : '');

  // What still stops a round from moving on; '' when it is ready.
  function bidProblem(r, no) {
    if (!r.trump) return t.needTrump;
    const open = game.players.filter((_, i) => r.bids[i] === null);
    if (open.length) return t.toPredict(open);
    return game.hook && Rules.sum(r.bids) === no ? t.hookBroken(no) : '';
  }
  function wonProblem(r, no) {
    const left = no - Rules.sum(r.won) - r.voids;
    if (left) return left > 0 ? t.left(left) : t.over(-left);
    return r.cloud && !r.cloud.d ? t.cloudOpen(game.players[r.cloud.p]) : '';
  }

  // The logo and name lead home from every screen.
  const topBar = () => `<div class="bar"><button id="brand" class="brand" data-act="toHome"><img src="logo.svg" alt="" width="40" height="38"><span>${t.title}</span></button><button id="menu" class="ghost" data-act="menu">${t.menu}</button></div>`;

  // ---- screens ------------------------------------------------------------
  function setupScreen() {
    const s = setup, ed = Rules.EDITIONS[s.edition], max = Rules.maxRounds(s.edition, s.names.length);
    return `<header class="intro">${topBar()}<h1>${t.newGame}</h1></header>
    <form class="card" id="setup" autocomplete="off"><div>
      <label class="field" for="edition">${t.edition}</label>
      <select id="edition">${Object.keys(Rules.EDITIONS).map(k => `<option value="${k}" ${k === s.edition ? 'selected' : ''}>${t.editions[k]}</option>`).join('')}</select>
      ${s.edition === 'junior' ? `<p class="note">${t.juniorNote}</p>` : ''}
      ${ed.cards.length ? `<fieldset><legend>${t.special}</legend><p class="note">${t.specialNote}</p><div class="chips">${ed.cards.map(c => chip('card-' + c, 'card', 0, c, s.cards.includes(c), t.cards[c][0])).join('')}</div>
        ${s.cards.includes('dragon') !== s.cards.includes('fairy') ? `<p class="note">${t.pairNote}</p>` : ''}${cardHelp(ed.cards)}</fieldset>` : ''}
      </div><div><p class="lead">${t.intro}</p>
      ${s.names.map((n, i) => `<div class="seat"><label for="name-${i}">${t.player(i + 1)}</label>
        <input id="name-${i}" ${hue(i)} data-name="${i}" maxlength="14" value="${esc(n)}">
        ${chip('deal-' + i, 'dealer', i, '', s.dealer === i, t.dealsFirst)}
        ${s.names.length > Rules.MIN_PLAYERS ? `<button type="button" id="rm-${i}" class="x" data-act="drop" data-i="${i}" aria-label="${t.removePlayer(i + 1)}">×</button>` : ''}</div>`).join('')}
      ${s.names.length < Rules.MAX_PLAYERS ? `<button type="button" id="add" class="soft" data-act="add">${t.addPlayer}</button>` : ''}
      </div><div><div class="opt"><span>${t.rounds}<small>${t.fullGame(max)}</small></span>${stepper('rounds', 'rounds', 0, s.rounds, 1, max, t.rounds, '')}</div>
      <label class="opt" for="hook"><span>${t.hook}<small>${t.hookNote}</small></span><input type="checkbox" id="hook" ${s.hook ? 'checked' : ''}></label>
      <p class="hint" role="status">${esc(s.error)}</p>
      <button class="go" id="start">${t.start}</button>
      ${game ? `<button type="button" id="back" class="soft" data-act="toGame">${t.back}</button>` : ''}
    </div></form>`;
  }

  function roundScreen(scores, rest) {
    const i = game.rounds.length - 1, no = i + 1, r = game.rounds[i], bidding = r.phase === 'bid', count = game.players.length;
    const d = (game.dealer + i) % count, first = (d + 1) % count, places = Rules.places(scores), free = no - Rules.sum(r.won) - r.voids;
    const problem = bidding ? bidProblem(r, no) : wonProblem(r, no);
    return `<header class="table"><div class="hero">${topBar()}
      <h1 id="round" aria-label="${t.progress(no, game.total)}">${t.roundNo(no)}</h1>
      <p class="now-trump${r.trump ? '' : ' open'}">${r.trump ? (r.trump === 'none' ? t.noTrump : `${t.trump}: ${t.colors[r.trump]}`) : t.pickTrump}</p>
      <div class="way" aria-hidden="true">${Array.from({ length: game.total }, (_, k) => `<i class="${k < i ? 'done' : k === i ? 'here' : ''}"></i>`).join('')}<b>${no}/${game.total}</b></div></div>${trumpPicker(r.trump, 'trump')}</header>
    <div class="board"><section class="card play"><h2 class="with-round">${bidding ? t.predictions : t.tricksWon}<span>${t.roundNo(no)}</span></h2>
      ${game.players.map((n, p) => { const said = Rules.finalBid(r, p); return `<div class="row"><div class="who"><b ${hue(p)}>${esc(n)}</b>
        <small>${[`<span ${hue(p)}>${t.points(num(scores[p]))}</span>`, i && `<span class="spot">${t.place(places[p])}</span>`].filter(Boolean).join(' · ')}</small>${p === d ? role('deals') : p === first ? role('starts') : ''}</div>
        ${bidding ? '' : `<span class="said ${r.won[p] === said ? 'hit' : ''}"><small>${t.said}</small> ${said}</span>`}
        ${bidding ? stepper('p' + p, 'bid', p, r.bids[p], 0, no, n, t.predicted) : stepper('p' + p, 'won', p, r.won[p], 0, r.won[p] + Math.max(0, free), n, t.won)}</div>`; }).join('')}
      ${bidding ? '' : extras(r, no, '')}
      <p class="hint" role="status">${esc(problem || (bidding ? t.total(Rules.sum(r.bids), no) : t.allOut))}</p>
      <button class="go" id="next" data-act="next" ${problem ? 'disabled' : ''}>${bidding ? t.lock : no === game.total ? t.finish : t.scoreRound}</button>
      ${bidding ? '' : `<button class="soft" id="rebid" data-act="rebid">${t.rebid}</button>`}${cardHelp(game.cards)}
    </section>${rest}</div>`;
  }

  const leaders = (g, scores) => g.players.filter((_, i) => scores[i] === Math.max(...scores));

  function endScreen(scores, rest) {
    const places = Rules.places(scores), order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a]);
    return `<header class="intro">${topBar()}<h1>${esc(t.wins(leaders(game, scores)))}</h1>${game.cut ? `<p>${t.stopped(game.total, game.cut.total)}</p>` : ''}</header>
      <div class="board ended"><section class="card play"><h2>${t.final}</h2>${order.map(p => `<div class="row"><span class="place">${places[p]}</span><div class="who"><b ${hue(p)}>${esc(game.players[p])}</b></div><span class="big pl" style="--p:${Chart.COLORS[p]}">${num(scores[p])}</span></div>`).join('')}
      <button class="go" id="again" data-act="toSetup">${t.again}</button>${game.cut ? `<button class="soft" id="resume" data-act="resume">${t.resume}</button>` : ''}</section>${rest}</div>`;
  }

  // One window next to the round. Its button turns it over to the next of its sides.
  const PANEL_KEY = 'wizard-panel';
  let side = read(PANEL_KEY) === 'sheet' ? 'sheet' : 'graph', endSide = 'awards', turned = null;
  const sideTitle = (title, next) => `<h2 class="with-round" id="side">${title}${next ? `<button id="flip" class="turn" data-act="flip" data-v="${next}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 0 1 14.5-3M20 14a8 8 0 0 1-14.5 3M19 2v5.5h-5.5M5 22v-5.5h5.5"/></svg>${t[next]}</button>` : ''}</h2>`;
  function panel(totals) {
    const sides = { ...(isDone(game) && Stats.awards(game).length ? { awards } : {}), ...(totals.length > 1 ? { graph } : {}), ...(totals.length ? { sheet } : {}) };
    const keys = Object.keys(sides), wanted = isDone(game) ? endSide : side, at = Math.max(0, keys.indexOf(wanted));
    return keys.length ? `<div class="flip">${sides[keys[at]](totals, keys.length > 1 ? keys[(at + 1) % keys.length] : '')}</div>` : '';
  }
  // Lays the old side on the back of the window and turns the window round.
  function turnOver() {
    const old = turned, box = app.querySelector('.flip'); turned = null;
    if (!old || !box || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    old.querySelectorAll('[id]').forEach(e => { if (e.id !== 'chart' && e.id !== 'readout') e.removeAttribute('id'); });
    old.classList.remove('reveal'); old.classList.add('back'); old.inert = true;
    box.append(old); box.classList.add('turning');
    setTimeout(() => { old.remove(); box.classList.remove('turning'); }, 720);
  }

  const awards = (_, next) => { const list = Stats.awards(game); return !list.length ? '' : `<section class="card prizes" id="awards">${sideTitle(t.awards, next)}<ul class="awards">${list.map((a, i) => {
    const [name, why] = t.award[a.key];
    return `<li style="--n:${i}">${Stats.icon(a.key)}<div><small>${name}</small><b>${a.who.map(n => `<span ${hue(game.players.indexOf(n))}>${esc(n)}</span>`).join(', ')}</b><span>${why(a)}</span></div></li>`;
  }).join('')}</ul></section>`; };

  function statsScreen() {
    const games = store.games.filter(isDone), show = v => (v === null ? '–' : num(v));
    return `<header class="intro">${topBar()}<h1>${t.stats}</h1></header>
      <section class="card"><p class="note">${games.length ? t.statsNote(games.length) : t.noStats}</p>
      <div class="records">${Stats.records(games).map(r => { const pct = Math.round(r.rate * 100); return `<article class="record"><h3>${esc(r.name)}</h3><p>${t.wins2(r.wins, r.games)}</p>
        <div class="rate"><span>${t.rate}</span><b>${pct}${lang === 'de' ? ' ' : ''}%</b><div class="meter"><i style="width:${pct}%"></i></div><small>${t.hitsOf(r.hits, r.rounds)}</small></div>
        <dl class="nums"><div><dd>${show(r.average)}</dd><dt>${t.average}</dt></div><div><dd>${show(r.best)}</dd><dt>${t.best}</dt></div><div><dd>${r.streak}</dd><dt>${t.streakLong}</dt></div></dl></article>`; }).join('')}</div>
      <button class="go" id="s-back" data-act="goBack">${t.back}</button></section>`;
  }

  // Small buttons that the homepage and the menu share.
  const quick = p => `<div class="quick">${view === 'guide' ? '' : `<button class="go alt" id="${p}guide" data-act="toGuide">${GUIDE[lang].open}</button>`}
    ${view === 'stats' ? '' : `<button class="go alt" id="${p}stats" data-act="toStats">${t.stats}</button>`}<button class="go alt" id="${p}share" data-act="share">${t.share}</button></div>
    <p class="shared" role="status">${shared}</p>`;

  const graph = (_, next) => `<section class="card graph">${sideTitle(t.graph, next)}<p class="note">${t.graphNote}</p>
    <svg id="chart" role="slider" tabindex="0" aria-label="${t.graph}" aria-valuemin="0"></svg><div id="readout"></div></section>`;
  function drawGraph() {
    const svg = document.getElementById('chart');
    if (svg) Chart.draw(svg, document.getElementById('readout'), game.players, Rules.totals(game), t, esc, num);
  }

  function sheet(totals, next) {
    return `<section class="card sheet">${sideTitle(t.sheet, next)}<p class="note">${t.sheetNote}</p><div class="scroll"><table>
      <thead><tr><th scope="col">${t.rounds}</th>${game.players.map((n, p) => `<th scope="col" ${hue(p)}>${esc(n)}</th>`).join('')}</tr></thead>
      <tbody>${totals.map((row, i) => { const r = game.rounds[i]; return `<tr><th scope="row"><button id="ed-${i}" class="rn" data-act="edit" data-i="${i}" aria-label="${t.correct(i + 1)}, ${t.trump}: ${t.colors[r.trump]}"><i class="${r.trump}"></i>${i + 1}</button></th>${
        row.map((x, p) => { const bid = Rules.finalBid(r, p), g = Rules.points(game.edition, bid, r.won[p]); return `<td><b ${hue(p)}>${num(x)}</b><small class="${bid === r.won[p] ? 'up' : 'down'}">${signed(g)}</small><small>${t.of(r.won[p], bid)}</small></td>`; }).join('')}</tr>`; }).reverse().join('')}</tbody></table>
      <p class="note">${t.sheetKey}</p></div></section>`;
  }

  let cameFrom = 'home'; // where Back leads from the rules and the stats
  let shared = '';       // what the share button has to say, if anything
  const guideScreen = () => Guide.screen(GUIDE[lang], t, {
    topBar: topBar(), chip, role, cardHelp: cardHelp(Rules.EDITIONS.a30.cards),
    back: `<button class="go" id="g-back" data-act="goBack">${t.back}</button>`,
  });

  function homeScreen() {
    const date = new Intl.DateTimeFormat(t.locale, { dateStyle: 'medium', timeStyle: 'short' });
    const all = [...store.games].sort((a, b) => b.updated - a.updated), last = all.find(g => !isDone(g));
    return `<header class="intro home"><img src="logo.svg" alt="" width="112" height="105"><h1>${t.title}</h1></header>
      <div class="board"><section class="card play">${last ? `<button class="go two" id="carry-on" data-act="open" data-v="${last.id}">${t.carryOn}<small>${esc(last.players.join(', '))} · ${t.progress(last.rounds.length, last.total)}</small></button>` : ''}
        <button class="go${last ? ' alt' : ''}" id="new" data-act="toSetup">${t.newGame}</button>${quick('')}${langPicker()}</section>
      ${all.length ? `<section class="card"><h2>${t.saved}</h2><p class="note">${t.savedNote}</p>
      ${all.map(g => { const s = scoresOf(g), done = isDone(g), top = t.points(num(Math.max(...s))); return `<div class="saved"><button id="open-${g.id}" class="open" data-act="open" data-v="${g.id}">
        <b>${esc(g.players.join(', '))}</b><small>${date.format(g.updated)} · ${t.editions[g.edition]}</small>
        <span>${esc(done ? t.won2(leaders(g, s), top) : t.progress(g.rounds.length, g.total) + (g.rounds.length > 1 ? ' · ' + t.leads(leaders(g, s), top) : ''))}</span></button>
        <button id="del-${g.id}" class="x" data-act="askRemove" data-v="${g.id}" aria-label="${esc(t.remove + ': ' + g.players.join(', '))}">×</button></div>`; }).join('')}</section>` : ''}</div>`;
  }

  // A game can end early once a round is scored.
  const canStop = () => view === 'game' && game && !isDone(game) && game.rounds.length > 1;

  // ---- dialogs ------------------------------------------------------------
  const dialogs = {
    menu: () => `<h2 id="dlg-title">${t.menu}</h2>${langPicker()}${canStop() ? `<button class="go alt" id="m-stop" data-act="askStop">${t.stop}</button>` : ''}<button class="go" id="m-home" data-act="toHome">${t.home}</button>
      ${view === 'setup' ? '' : `<button class="go alt" id="m-new" data-act="toSetup">${t.newGame}</button>`}${quick('m-')}<button class="soft" id="m-close" data-act="close">${t.close}</button>`,
    stop: () => `<h2 id="dlg-title">${t.stopAsk}</h2><p>${t.stopNote(game.rounds.length - 1, game.rounds.length)}</p>
      <button class="go" id="st-yes" data-act="stop">${t.stopYes}</button><button class="soft" id="st-no" data-act="close">${t.cancel}</button>`,
    remove: () => `<h2 id="dlg-title">${t.removeAsk}</h2><p><b>${esc(store.games.find(g => g.id === dialog.id).players.join(', '))}</b><br>${t.removeNote}</p>
      <button class="go" id="r-yes" data-act="remove">${t.removeYes}</button><button class="soft" id="r-no" data-act="close">${t.cancel}</button>`,
    edit() {
      const { i, round: r } = dialog, no = i + 1, problem = bidProblem(r, no) || wonProblem(r, no);
      return `<h2 id="dlg-title">${t.correct(no)}</h2>${trumpPicker(r.trump, 'e-trump')}
        <div class="pair head"><span>${t.predicted}</span><span>${t.won}</span></div>
        ${game.players.map((n, p) => `<div class="pair"><b ${hue(p)}>${esc(n)}</b>${stepper('eb' + p, 'e-bid', p, r.bids[p], 0, no, n, t.predicted)}${stepper('ew' + p, 'e-won', p, r.won[p], 0, no, n, t.won)}</div>`).join('')}
        ${extras(r, no, 'e-')}<p class="hint" role="status">${esc(problem)}</p>
        <button class="go" id="e-save" data-act="e-save" ${problem ? 'disabled' : ''}>${t.saveRound(no)}</button><button class="soft" id="e-close" data-act="close">${t.cancel}</button>`;
    },
  };

  function render() {
    const focus = document.activeElement?.id, helpOpen = document.getElementById('help')?.open;
    let color = UNSET;
    if (view === 'game' && game) {
      const totals = Rules.totals(game), scores = totals.at(-1) ?? game.players.map(() => 0), r = game.rounds.at(-1);
      const rest = panel(totals);
      app.innerHTML = isDone(game) ? endScreen(scores, rest) : roundScreen(scores, rest);
      if (!isDone(game) && r.trump) color = COLORS[r.trump];
    } else app.innerHTML = view === 'setup' ? setupScreen() : view === 'guide' ? guideScreen() : view === 'stats' ? statsScreen() : homeScreen();
    app.dataset.view = view;
    drawGraph(); turnOver();
    if (saveFailed) app.insertAdjacentHTML('beforeend', `<p class="warn" role="alert">${t.notSaving}</p>`);
    if (helpOpen && document.getElementById('help')) document.getElementById('help').open = true;
    if (dialog) dlg.innerHTML = dialogs[dialog.kind]();
    if (dialog && !dlg.open) dlg.showModal();
    if (!dialog && dlg.open) dlg.close();
    document.documentElement.lang = lang;
    document.title = t.title;
    document.documentElement.style.setProperty('--moon', color);
    if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  }

  // ---- actions ------------------------------------------------------------
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  // From "not said yet", minus means 0 and plus means 1.
  const bump = (v, by, max) => (v === null ? (by > 0 ? 1 : 0) : clamp(v + by, 0, max));
  const go = to => { shared = ''; view = to; dialog = null; scrollTo(0, 0); };
  const visit = to => { if (view !== 'guide' && view !== 'stats') cameFrom = view; go(to); };
  const now = () => game.rounds.at(-1);
  // Runs a setup change and keeps a full-length game full-length.
  function refit(change) {
    const max = () => Rules.maxRounds(setup.edition, setup.names.length), full = setup.rounds === max();
    change();
    setup.rounds = full ? max() : Math.min(setup.rounds, max());
  }
  // The same changes work on the round being played and on the one being corrected.
  const roundActions = (prefix, round, no) => ({
    [prefix + 'trump']: (_, v) => { round().trump = v; },
    [prefix + 'bid'](i, v) {
      const r = round(); r.bids[i] = bump(r.bids[i], +v, no());
      if (r.cloud?.p === i && Rules.finalBid(r, i) < 0) r.cloud.d = null;
    },
    [prefix + 'won']: (i, v) => { const r = round(); r.won[i] = clamp(r.won[i] + +v, 0, no()); },
    [prefix + 'void']: (_, v) => { const r = round(); r.voids = clamp(r.voids + +v, 0, no()); },
    [prefix + 'cloud']: i => { round().cloud = i < 0 ? null : { p: i, d: null }; },
    [prefix + 'cloudby']: (_, v) => { round().cloud.d = +v; },
  });

  const actions = {
    lang(_, v) { lang = v; t = TEXT[v]; write(LANG_KEY, v); },
    dealer: i => { setup.dealer = i; },
    card: (_, v) => { setup.cards = Rules.EDITIONS[setup.edition].cards.filter(c => setup.cards.includes(c) !== (c === v)); },
    add: () => refit(() => setup.names.push('')),
    drop: i => refit(() => {
      setup.names.splice(i, 1);
      if (setup.dealer > i || setup.dealer >= setup.names.length) setup.dealer--;
    }),
    rounds: (_, v) => { setup.rounds = clamp(setup.rounds + +v, 1, Rules.maxRounds(setup.edition, setup.names.length)); },
    toGame: () => go('game'),
    toHome: () => go('home'),
    toGuide: () => visit('guide'),
    toStats: () => visit('stats'),
    goBack: () => go(cameFrom),
    share() {
      // The phone's own share sheet where there is one, otherwise copy the link.
      const url = new URL('./', location.href).href, say = text => { shared = text; render(); };
      const copy = () => navigator.clipboard.writeText(url).then(() => say(t.copied));
      const byHand = () => say(`${t.copyFail} ${esc(url)}`);
      if (navigator.share) navigator.share({ title: t.title, text: t.shareText, url }).catch(e => { if (e.name !== 'AbortError') byHand(); });
      else if (navigator.clipboard) copy().catch(byHand);
      else byHand();
    },
    demo: i => { Guide.demo = i; },
    toSetup() { setup = newSetup(); go('setup'); },
    flip(_, v) {
      turned = app.querySelector('.flip > .card');
      if (isDone(game)) endSide = v; else { side = v; write(PANEL_KEY, v); }
    },
    open(_, id) { Chart.at = null; endSide = 'awards'; game = store.games.find(g => g.id === id); save(); go('game'); },
    menu: () => { shared = ''; dialog = { kind: 'menu' }; },
    close: () => { dialog = null; },
    askStop: () => { dialog = { kind: 'stop' }; },
    // The unfinished round and the planned length are set aside, so that the game can go on after all.
    stop() {
      game.cut = { total: game.total, round: game.rounds.pop() };
      game.total = game.rounds.length;
      Chart.at = null; endSide = 'awards'; dialog = null; scrollTo(0, 0);
    },
    resume() {
      game.total = game.cut.total; game.rounds.push(game.cut.round); delete game.cut;
      Chart.at = null; scrollTo(0, 0);
    },
    askRemove: (_, id) => { dialog = { kind: 'remove', id }; },
    remove() {
      store.games = store.games.filter(g => g.id !== dialog.id);
      if (game?.id === dialog.id) game = null;
      dialog = null; save();
    },
    edit: i => { dialog = { kind: 'edit', i, round: { voids: 0, cloud: null, ...structuredClone(game.rounds[i]) } }; },
    'e-save'() { game.rounds[dialog.i] = dialog.round; dialog = null; },
    rebid: () => { now().phase = 'bid'; now().cloud = null; },
    next() {
      const r = now(), no = game.rounds.length;
      if (r.phase === 'bid') { if (!bidProblem(r, no)) r.phase = 'play'; }
      else if (r.phase === 'play' && !wonProblem(r, no)) {
        r.phase = 'done'; Chart.at = null; endSide = 'awards';
        if (no < game.total) game.rounds.push(newRound(game, no + 1));
      }
      scrollTo(0, 0);
    },
    ...roundActions('', now, () => game.rounds.length),
    ...roundActions('e-', () => dialog.round, () => dialog.i + 1),
  };
  const CHANGES_GAME = ['trump', 'bid', 'won', 'void', 'cloud', 'cloudby', 'rebid', 'next', 'e-save', 'stop', 'resume'];

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const id = b.id, box = b.getBoundingClientRect(), big = b.matches('.go');
    actions[b.dataset.act](+b.dataset.i, b.dataset.v);
    if (CHANGES_GAME.includes(b.dataset.act)) { game.updated = Date.now(); save(); }
    render();
    Fx.tapped(id, box, b.dataset, big, b.matches('.t') ? COLORS[b.dataset.v] : null, dlg.open ? dlg : document.body);
    if (b.dataset.act === 'next' && now().phase === 'bid' && !Fx.calm.matches) {
      Fx.play(document.getElementById('round'), 'arrive');
      document.querySelectorAll('.role').forEach(el => Fx.play(el, 'moved'));
    }
    if (['next', 'stop'].includes(b.dataset.act) && isDone(game)) document.getElementById('awards')?.classList.add('reveal');
    if (b.dataset.act === 'demo') Guide.play();
    if (b.dataset.act === 'toGuide') Guide.watch();
  });
  document.addEventListener('input', e => {
    if (e.target.dataset.name) setup.names[e.target.dataset.name] = e.target.value;
    if (e.target.id === 'hook') setup.hook = e.target.checked;
    if (e.target.id === 'edition') {
      refit(() => { setup.edition = e.target.value; setup.cards = Rules.startCards(setup.edition); });
      render();
    }
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const box = document.getElementById('start').getBoundingClientRect();
    const names = setup.names.map((n, i) => n.trim() || t.player(i + 1));
    if (new Set(names.map(n => n.toLowerCase())).size < names.length) setup.error = t.sameName;
    else {
      const at = Date.now();
      game = { id: 'g' + at, started: at, updated: at, edition: setup.edition, cards: [...setup.cards], players: names, dealer: setup.dealer, total: setup.rounds, hook: setup.hook, rounds: [] };
      game.rounds.push(newRound(game, 1));
      store.games.push(game); Chart.at = null; save(); go('game');
      navigator.storage?.persist?.().catch(() => {});
    }
    render();
    Fx.tapped('start', box, {}, true, null, document.body);
  });
  addEventListener('resize', drawGraph);
  dlg.addEventListener('close', () => { dialog = null; });

  // Rounds saved by the first version have no Bomb or Cloud fields.
  for (const g of store.games) for (const r of g.rounds) { r.voids ??= 0; r.cloud ??= null; }

  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
