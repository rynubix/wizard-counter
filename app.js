{
  const KEY = 'wizard-score-v1';
  const TRUMPS = {
    red: ['Red', '#b92b27'], blue: ['Blue', '#1c57a5'], green: ['Green', '#23703f'],
    yellow: ['Yellow', '#f4bd1a'], none: ['None', '#4b4853'],
  };
  const UNSET = '#3b2a5c';
  const app = document.getElementById('app'), dlg = document.getElementById('dlg');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const signed = n => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
  const num = n => (n < 0 ? '−' + -n : '' + n);

  let state = load(), saveFailed = false;
  let setup = null;  // the new-game form while it is open
  let edit = null;   // { i, round } while an earlier round is being corrected

  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.players && s.rounds ? s : null; }
    catch { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); saveFailed = false; }
    catch { saveFailed = true; }
  }
  const newSetup = old => ({
    names: old ? [...old.players] : ['', '', '', ''], dealer: 0,
    rounds: old ? old.total : 15, hook: old ? old.hook : false, error: '',
  });
  const newRound = (players, no) => ({
    trump: Rules.noCardLeft(players, no) ? 'none' : null,
    bids: Array(players).fill(null), won: Array(players).fill(0), phase: 'bid',
  });
  const dealerOf = i => (state.dealer + i) % state.players.length;
  const list = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);

  // ---- pieces -------------------------------------------------------------
  const trumpPicker = (current, act) => `<div class="trumps" role="group" aria-label="Trump color">${
    Object.entries(TRUMPS).map(([k, [name]]) =>
      `<button id="${act}-${k}" class="t ${k}" data-act="${act}" data-v="${k}" aria-pressed="${current === k}"><i></i>${name}</button>`).join('')}</div>`;

  const stepper = (id, act, i, value, max, name, what) => `<div class="step">
    <button id="${id}-m" data-act="${act}" data-i="${i}" data-v="-1" aria-label="${esc(name)}: one ${what} fewer" ${value === 0 ? 'disabled' : ''}>−</button>
    <output aria-label="${esc(name)}, ${what}">${value ?? '–'}</output>
    <button id="${id}-p" data-act="${act}" data-i="${i}" data-v="1" aria-label="${esc(name)}: one ${what} more" ${value !== null && value >= max ? 'disabled' : ''}>+</button></div>`;

  // What still stops this round from moving on; '' when it is ready.
  function bidProblem(r, no) {
    if (!r.trump) return 'Pick the trump color';
    const open = state.players.filter((_, i) => r.bids[i] === null);
    if (open.length) return 'Still to predict: ' + list(open);
    if (state.hook && Rules.sum(r.bids) === no) return `Predictions can't add up to ${no}. The dealer has to change theirs.`;
    return '';
  }
  function wonProblem(r, no) {
    const left = no - Rules.sum(r.won);
    return left > 0 ? `${left} ${left === 1 ? 'trick' : 'tricks'} still to hand out` : left < 0 ? `${-left} too many tricks` : '';
  }

  // ---- screens ------------------------------------------------------------
  function setupScreen() {
    const s = setup, max = Rules.maxRounds(s.names.length);
    return `<header class="intro"><h1>Wizard score companion</h1><p>Who is playing? List everyone in seating order, clockwise.</p></header>
    <form class="card" id="setup" autocomplete="off">
      ${s.names.map((n, i) => `<div class="seat"><label for="name-${i}">Player ${i + 1}</label>
        <input id="name-${i}" data-name="${i}" maxlength="14" value="${esc(n)}">
        <button type="button" id="deal-${i}" class="chip" data-act="dealer" data-i="${i}" aria-pressed="${s.dealer === i}">Deals first</button>
        ${s.names.length > Rules.MIN_PLAYERS ? `<button type="button" id="rm-${i}" class="x" data-act="remove" data-i="${i}" aria-label="Remove player ${i + 1}">×</button>` : ''}</div>`).join('')}
      ${s.names.length < Rules.MAX_PLAYERS ? '<button type="button" id="add" class="soft" data-act="add">Add a player</button>' : ''}
      <div class="opt"><span>Rounds<small>The full game has ${max}</small></span>${stepper('rounds', 'rounds', 0, s.rounds, max, 'Game', 'round')}</div>
      <label class="opt" for="hook"><span>Predictions may not add up<small>House rule: the dealer can't make the total match the tricks</small></span>
        <input type="checkbox" id="hook" ${s.hook ? 'checked' : ''}></label>
      <p class="hint" role="status">${esc(s.error)}</p>
      <button class="go" id="start">Start the game</button>
      ${state ? '<button type="button" id="back" class="soft" data-act="back">Back to the current game</button>' : ''}
    </form>`;
  }

  function roundScreen(scores) {
    const i = state.rounds.length - 1, no = i + 1, r = state.rounds[i], bidding = r.phase === 'bid', d = dealerOf(i);
    const problem = bidding ? bidProblem(r, no) : wonProblem(r, no), bidSum = Rules.sum(r.bids), diff = bidSum - no;
    const mood = diff === 0 ? 'exactly as many as there are' : Math.abs(diff) + (diff > 0 ? ' too many' : ' too few');
    const places = Rules.places(scores), first = (d + 1) % state.players.length;
    return `<header><div class="bar"><p>Round <b>${no}</b> of ${state.total}</p><button id="menu" class="ghost" data-act="new">New game</button></div>
      <p class="lab">Trump</p><h1>${r.trump ? (r.trump === 'none' ? 'No trump' : TRUMPS[r.trump][0]) : 'Pick a color'}</h1>${trumpPicker(r.trump, 'trump')}</header>
    <section class="card"><h2>${bidding ? 'Predictions' : 'Tricks won'}</h2>
      ${state.players.map((n, p) => `<div class="row"><div class="who"><b>${esc(n)}</b>
        <small>${num(scores[p])} points${i ? `, place ${places[p]}` : ''}${p === d ? ' · deals' : p === first && bidding ? ' · predicts first' : ''}</small></div>
        ${bidding ? '' : `<span class="said ${r.won[p] === r.bids[p] ? 'hit' : ''}"><small>said</small> ${r.bids[p]}</span>`}
        ${stepper('p' + p, bidding ? 'bid' : 'won', p, bidding ? r.bids[p] : r.won[p], bidding ? no : r.won[p] + Math.max(0, no - Rules.sum(r.won)), n, 'trick')}</div>`).join('')}
      <p class="hint" role="status">${problem ? esc(problem) : bidding ? `${bidSum} predicted for ${no} ${no === 1 ? 'trick' : 'tricks'}: ${mood}` : 'All tricks are handed out'}</p>
      <button class="go" id="next" data-act="next" ${problem ? 'disabled' : ''}>${bidding ? 'Lock predictions' : no === state.total ? 'Finish the game' : 'Score this round'}</button>
      ${bidding ? '' : '<button class="soft" id="rebid" data-act="rebid">Change predictions</button>'}
    </section>`;
  }

  function endScreen(scores) {
    const places = Rules.places(scores), win = state.players.filter((_, i) => places[i] === 1);
    const order = scores.map((s, i) => i).sort((a, b) => scores[b] - scores[a]);
    return `<header class="intro"><h1>${esc(list(win))} ${win.length > 1 ? 'win' : 'wins'}</h1></header>
      <section class="card"><h2>Final scores</h2>${order.map(p => `<div class="row"><span class="place">${places[p]}</span><div class="who"><b>${esc(state.players[p])}</b></div><span class="big">${num(scores[p])}</span></div>`).join('')}
      <button class="go" id="again" data-act="again">Play again</button></section>`;
  }

  function sheet(totals) {
    if (!totals.length) return '';
    return `<section class="card"><h2>Score sheet</h2><p class="note">Tap a round number to correct it.</p><div class="scroll"><table>
      <thead><tr><th scope="col">Round</th>${state.players.map(n => `<th scope="col">${esc(n)}</th>`).join('')}</tr></thead>
      <tbody>${totals.map((t, i) => { const r = state.rounds[i]; return `<tr><th scope="row"><button id="ed-${i}" class="rn" data-act="edit" data-i="${i}" aria-label="Correct round ${i + 1}, trump ${TRUMPS[r.trump][0]}"><i class="${r.trump}"></i>${i + 1}</button></th>${
        t.map((x, p) => { const g = Rules.points(r.bids[p], r.won[p]); return `<td><b>${num(x)}</b><small class="${g > 0 ? 'up' : 'down'}">${signed(g)}</small><small>${r.won[p]} of ${r.bids[p]}</small></td>`; }).join('')}</tr>`; }).reverse().join('')}</tbody></table></div>
      <p class="note">Each box: total, points this round, then tricks won of tricks predicted.</p></section>`;
  }

  function editDialog() {
    const { i, round: r } = edit, no = i + 1, problem = bidProblem(r, no) || wonProblem(r, no);
    return `<h2 id="dlg-title">Correct round ${no}</h2>${trumpPicker(r.trump, 'e-trump')}
      <div class="pair head"><span>Predicted</span><span>Won</span></div>
      ${state.players.map((n, p) => `<div class="pair"><b>${esc(n)}</b>${stepper('eb' + p, 'e-bid', p, r.bids[p], no, n, 'predicted trick')}${stepper('ew' + p, 'e-won', p, r.won[p], no, n, 'won trick')}</div>`).join('')}
      <p class="hint" role="status">${esc(problem)}</p>
      <button class="go" id="e-save" data-act="e-save" ${problem ? 'disabled' : ''}>Save round ${no}</button><button class="soft" id="e-close" data-act="close">Cancel</button>`;
  }

  function render() {
    const focus = document.activeElement?.id;
    let color = UNSET, dark = false;
    if (setup || !state) { setup ??= newSetup(state); app.innerHTML = setupScreen(); }
    else {
      const totals = Rules.totals(state.rounds, state.players.length);
      const scores = totals.at(-1) ?? state.players.map(() => 0), r = state.rounds.at(-1);
      app.innerHTML = (r.phase === 'done' ? endScreen(scores) : roundScreen(scores)) + sheet(totals)
        + (saveFailed ? '<p class="warn" role="alert">This browser is not saving the game. Keep this page open until you finish.</p>' : '');
      if (r.phase !== 'done' && r.trump) { color = TRUMPS[r.trump][1]; dark = r.trump === 'yellow'; }
    }
    if (edit) dlg.innerHTML = editDialog();
    document.body.style.setProperty('--field', color);
    document.body.classList.toggle('bright', dark);
    document.querySelector('meta[name=theme-color]').content = color;
    if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  }

  // ---- actions ------------------------------------------------------------
  const clamp = (n, max) => Math.min(max, Math.max(0, n));
  // From "not said yet", minus means 0 and plus means 1.
  const bump = (v, by, max) => (v === null ? (by > 0 ? Math.min(1, max) : 0) : clamp(v + by, max));
  const close = () => { edit = null; dlg.close(); };

  const actions = {
    dealer: i => { setup.dealer = i; },
    add() {
      const full = setup.rounds === Rules.maxRounds(setup.names.length);
      setup.names.push(''); fitRounds(full);
    },
    remove(i) {
      const full = setup.rounds === Rules.maxRounds(setup.names.length);
      setup.names.splice(i, 1);
      if (setup.dealer > i || setup.dealer >= setup.names.length) setup.dealer--;
      fitRounds(full);
    },
    rounds: (_, v) => { setup.rounds = Math.max(1, clamp(setup.rounds + +v, Rules.maxRounds(setup.names.length))); },
    back: () => { setup = null; },
    trump: (_, v) => { state.rounds.at(-1).trump = v; },
    bid: (i, v) => { const r = state.rounds.at(-1); r.bids[i] = bump(r.bids[i], +v, state.rounds.length); },
    won: (i, v) => { const r = state.rounds.at(-1); r.won[i] = clamp(r.won[i] + +v, state.rounds.length); },
    rebid: () => { state.rounds.at(-1).phase = 'bid'; },
    next() {
      const r = state.rounds.at(-1), no = state.rounds.length;
      if (r.phase === 'bid') { if (!bidProblem(r, no)) r.phase = 'play'; }
      else if (r.phase === 'play' && !wonProblem(r, no)) {
        r.phase = 'done';
        if (no < state.total) state.rounds.push(newRound(state.players.length, no + 1));
      }
      scrollTo(0, 0);
    },
    new() {
      dlg.innerHTML = `<h2 id="dlg-title">Start a new game?</h2><p>The current game stays until you press “Start the game”.</p>
        <button class="go" id="n-yes" data-act="again">Set up a new game</button><button class="soft" id="n-no" data-act="close">Keep playing</button>`;
      dlg.showModal();
    },
    again() { close(); setup = newSetup(state); scrollTo(0, 0); },
    edit(i) { edit = { i, round: structuredClone(state.rounds[i]) }; dlg.innerHTML = editDialog(); dlg.showModal(); },
    'e-trump': (_, v) => { edit.round.trump = v; },
    'e-bid': (i, v) => { edit.round.bids[i] = bump(edit.round.bids[i], +v, edit.i + 1); },
    'e-won': (i, v) => { edit.round.won[i] = clamp(edit.round.won[i] + +v, edit.i + 1); },
    'e-save'() { state.rounds[edit.i] = edit.round; close(); },
    close,
  };
  function fitRounds(full) {
    const max = Rules.maxRounds(setup.names.length);
    setup.rounds = full ? max : Math.min(setup.rounds, max);
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    actions[b.dataset.act](+b.dataset.i, b.dataset.v);
    if (state) save();
    render();
  });
  document.addEventListener('input', e => {
    if (e.target.dataset.name) setup.names[e.target.dataset.name] = e.target.value;
    if (e.target.id === 'hook') setup.hook = e.target.checked;
  });
  document.addEventListener('submit', e => {
    e.preventDefault();
    const names = setup.names.map((n, i) => n.trim() || `Player ${i + 1}`);
    if (new Set(names.map(n => n.toLowerCase())).size < names.length) setup.error = 'Two players have the same name';
    else {
      state = { players: names, dealer: setup.dealer, total: setup.rounds, hook: setup.hook, rounds: [newRound(names.length, 1)] };
      setup = null; save(); scrollTo(0, 0);
    }
    render();
  });
  dlg.addEventListener('close', () => { edit = null; });

  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
