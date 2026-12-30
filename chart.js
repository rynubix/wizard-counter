// The points graph: one line per player, a strip that shows who led after each round,
// and the standings for the round that is picked (tap, drag, hover or arrow keys).
const Chart = {
  // One color per player: pink, violet, sand, white, light pink, aqua. All stay clear of the red, blue, green and
  // yellow of the cards, and read well as text on the panel. Lines five and six are also dashed.
  COLORS: ['#ff62bd', '#b07cff', '#d8b09a', '#ffffff', '#f3b4f5', '#8ff0f0'],
  DASH: ['', '', '', '', '10 5', '3 5'],
  at: null, // picked round; null means the latest

  // Round steps for the scale: 10, 20, 50, 100, ...
  step(span) {
    const raw = span / 4, p = 10 ** Math.floor(Math.log10(raw));
    return Math.max(1, [1, 2, 5, 10].map(m => m * p).find(s => s >= raw));
  },

  // Keeps the names at the line ends at least `gap` apart and inside the plot.
  spread(ys, gap, top, bottom) {
    const order = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y || a.i - b.i);
    order.forEach((o, k) => { o.y = Math.max(o.y, k ? order[k - 1].y + gap : top); });
    for (let k = order.length - 1; k >= 0; k--) order[k].y = Math.min(order[k].y, k === order.length - 1 ? bottom : order[k + 1].y - gap);
    const out = []; order.forEach(o => { out[o.i] = o.y; });
    return out;
  },

  draw(svg, readout, names, totals, t, esc, num) {
    const rows = [names.map(() => 0), ...totals], last = rows.length - 1, at = Math.min(Chart.at ?? last, last);
    // the standings first: the graph takes the height they leave
    const row = rows[at], places = Rules.places(row), order = names.map((_, p) => p).sort((a, b) => row[b] - row[a]);
    readout.innerHTML = `<b>${at ? t.after(at) : t.atStart}</b><ul>${order.map(p => `<li><i style="background:${Chart.COLORS[p]}"></i><span class="pl" style="--p:${Chart.COLORS[p]}"><b>${num(row[p])}</b> ${esc(names[p])}</span>${at && places[p] === 1 ? ` <small>${t.leading}</small>` : ''}</li>`).join('')}</ul>`;
    const f = parseFloat(getComputedStyle(svg).fontSize) / 14; // everything around the lines grows with the text
    const w = svg.clientWidth, h = svg.clientHeight, top = 12, bottom = h - 46 - 20 * f, strip = h - 34;
    if (!w) return;
    const longest = Math.max(...names.map(n => n.length)), right = Math.max(78 * f, Math.min(w * 0.3, 18 + longest * 8 * f)), left = 38 * f, all = rows.flat();
    const step = Chart.step(Math.max(...all) - Math.min(...all) || 1);
    const lo = Math.min(...all), hi = Math.max(lo + step, Math.ceil(Math.max(...all) / step) * step);
    const x = i => left + (w - left - right) * i / last, y = v => bottom - (bottom - top) * (v - lo) / (hi - lo);
    const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
    const every = Math.ceil(last / Math.max(2, Math.floor((w - left - right) / (28 * f))));
    const ends = Chart.spread(rows[last].map(y), 17 * f, top + 4, bottom);
    const cell = (x(last) - x(0)) / last;
    svg.innerHTML = ticks.map(v => `<line class="${v ? 'grid' : 'zero'}" x1="${left}" x2="${x(last)}" y1="${y(v)}" y2="${y(v)}"/><text x="${left - 8}" y="${y(v) + 4 * f}" text-anchor="end">${num(v)}</text>`).join('')
      + rows.map((_, i) => i && (i === last || (i % every === 0 && last - i >= every)) ? `<text x="${x(i)}" y="${bottom + 18 * f}" text-anchor="middle">${i}</text>` : '').join('')
      + `<line class="cross" x1="${x(at)}" x2="${x(at)}" y1="${top}" y2="${bottom}"/>`
      + names.map((_, p) => `<polyline points="${rows.map((r, i) => `${x(i).toFixed(1)},${y(r[p]).toFixed(1)}`).join(' ')}" stroke="${Chart.COLORS[p]}" stroke-dasharray="${Chart.DASH[p]}"/>`).join('')
      + names.map((n, p) => `<circle cx="${x(at)}" cy="${y(rows[at][p])}" r="5" fill="${Chart.COLORS[p]}"/><line x1="${x(last) + 5}" x2="${x(last) + 13}" y1="${y(rows[last][p])}" y2="${ends[p]}" stroke="${Chart.COLORS[p]}" stroke-width="2"/><text class="name" style="fill:${Chart.COLORS[p]}" x="${x(last) + 17}" y="${ends[p] + 4 * f}">${esc(n)}</text>`).join('')
      // who led after each round; a shared lead splits the cell
      + totals.map((r, i) => { const lead = names.map((_, p) => p).filter(p => r[p] === Math.max(...r)), part = 16 / lead.length;
        return lead.map((p, k) => `<rect x="${(x(i) + 1).toFixed(1)}" y="${strip + k * part}" width="${Math.max(1, cell - 2).toFixed(1)}" height="${part}" fill="${Chart.COLORS[p]}"/>`).join(''); }).join('')
      + (at ? `<rect class="now" x="${x(at - 1)}" y="${strip - 3}" width="${cell}" height="22" rx="3"/>` : '')
      + `<text class="name" x="${x(last) + 6}" y="${strip + 8 + 5 * f}">${t.inLead}</text>`;
    svg.setAttribute('aria-valuemax', last); svg.setAttribute('aria-valuenow', at);
    svg.setAttribute('aria-valuetext', `${at ? t.after(at) : t.atStart}: ${order.map(p => `${names[p]} ${num(row[p])}`).join(', ')}`);
    const pick = i => { Chart.at = Math.max(0, Math.min(last, i)); Chart.draw(svg, readout, names, totals, t, esc, num); };
    svg.onpointerdown = svg.onpointermove = e => pick(Math.round((e.clientX - svg.getBoundingClientRect().left - left) / cell));
    svg.onkeydown = e => {
      const to = { ArrowLeft: at - 1, ArrowDown: at - 1, ArrowRight: at + 1, ArrowUp: at + 1, Home: 0, End: last }[e.key];
      if (to !== undefined) { e.preventDefault(); pick(to); }
    };
  },
};
