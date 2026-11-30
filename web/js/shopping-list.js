// Fit for Two: Shopping list: rows per character, the trip planner (fewest shops, shortest route), ticks, copy as text. Also saves outfits.
// Plain scripts sharing one global scope, loaded in order by index.html.

const CHEV = '<svg class="chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3.5L10.5 8 6 12.5"/></svg>';
const BAG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 5.5h10l-.8 8.5H3.8z"/><path d="M5.8 7.5V4.6a2.2 2.2 0 014.4 0v2.9"/></svg>';
const COPY = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6"/><path d="M10.5 5.5V3.6c0-.6-.5-1.1-1.1-1.1H3.6c-.6 0-1.1.5-1.1 1.1v5.8c0 .6.5 1.1 1.1 1.1h1.9"/></svg>';
const STAR = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z"/></svg>';
const TICK = '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2.5 6.3l2.3 2.3 4.7-5"/></svg>';

// ---------- Shopping list ----------
// What the outfits cost and where to buy them, for Jason, Lucia or both. Items already got are ticked off (saved in
// this browser) and drop out of the plan. The plan visits the fewest shops that sell everything left, in the shortest
// order; each item is bought at the first stop on the way that sells it. Items no shop sells are listed with how to get them.
const SAVE = 'fit-for-two';
let got = new Set();                                                    // "who:item id" already got
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ worn: state.worn, got: [...got] })); } catch (e) {} };
function restore() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE) || 'null'); if (!d) return;
    for (const w of ['jason', 'lucia']) for (const [slot, id] of Object.entries(d.worn?.[w] || {}))
      { const j = jobs.find(j => j.job === id && j.ready && j.character === w); if (j) state.worn[w][j.slot] = id; }   // by the item's slot now (shirts moved out of the hoodie slot)
    got = new Set(d.got || []);
  } catch (e) {}
}
const faceCSS = (who, size) => { const f = FACE[who], k = size / f.d;
  return `width:${size}px;height:${size}px;background-image:url(${DATA}display/${who}.png);background-size:${1024 * k}px ${1536 * k}px;background-position:${-(f.x - f.d / 2) * k}px ${-(f.y - f.d / 2) * k}px`; };
const face = (who, size) => `<span class="face" style="${faceCSS(who, size)}" title="${who[0].toUpperCase() + who.slice(1)}"></span>`;
const Name = w => w[0].toUpperCase() + w.slice(1);

// Rows for a scope: one per item, an item both wear is one row for two.
function listRows(scope) {
  const per = [];
  for (const w of scope === 'both' ? ['jason', 'lucia'] : [scope])
    for (const slot of WEAR_ORDER) { if (slot === 'hair') continue; const j = jobs.find(j => j.job === state.worn[w][slot]); if (j) per.push({ w, j, got: got.has(w + ':' + j.item_id) }); }
  const merge = list => { const m = new Map();
    for (const p of list) { const r = m.get(p.j.item_id); if (r) r.who.push(p.w); else m.set(p.j.item_id, { id: p.j.item_id, j: p.j, who: [p.w] }); }
    return [...m.values()].map(r => Object.assign(r, { qty: r.who.length, stores: (r.j.shop.stores || []).filter(id => shops.stores[id]),
      lo: r.j.shop.price ? r.j.shop.price[0] * r.who.length : 0, hi: r.j.shop.price ? r.j.shop.price[r.j.shop.price.length - 1] * r.who.length : 0 })); };
  return { todo: merge(per.filter(p => !p.got)), done: merge(per.filter(p => p.got)) };
}

// Shortest open path through a few shops (Held-Karp up to 12 stops, nearest neighbour beyond).
function bestOrder(ids) {
  const n = ids.length, p = ids.map(id => shops.stores[id]), d = (a, b) => Math.hypot(p[a].lng - p[b].lng, p[a].lat - p[b].lat);
  if (n < 2) return { order: ids, len: 0 };
  if (n > 12) {
    let best = null;
    for (let s0 = 0; s0 < n; s0++) { const seen = new Set([s0]), o = [s0]; let len = 0;
      while (o.length < n) { let nx = -1; for (let j = 0; j < n; j++) if (!seen.has(j) && (nx < 0 || d(o.at(-1), j) < d(o.at(-1), nx))) nx = j; len += d(o.at(-1), nx); o.push(nx); seen.add(nx); }
      if (!best || len < best.len) best = { o, len }; }
    return { order: best.o.map(i => ids[i]), len: best.len };
  }
  const F = 1 << n, dp = new Float64Array(F * n).fill(Infinity), par = new Int8Array(F * n).fill(-1);
  for (let j = 0; j < n; j++) dp[(1 << j) * n + j] = 0;
  for (let m = 1; m < F; m++) for (let j = 0; j < n; j++) { const v = dp[m * n + j]; if (!(m >> j & 1) || v === Infinity) continue;
    for (let k = 0; k < n; k++) if (!(m >> k & 1)) { const m2 = m | 1 << k, c = v + d(j, k); if (c < dp[m2 * n + k]) { dp[m2 * n + k] = c; par[m2 * n + k] = j; } } }
  let end = 0; for (let j = 1; j < n; j++) if (dp[(F - 1) * n + j] < dp[(F - 1) * n + end]) end = j;
  const o = []; for (let m = F - 1, j = end; j >= 0;) { o.push(j); const pj = par[m * n + j]; m &= ~(1 << j); j = pj; }
  return { order: o.reverse().map(i => ids[i]), len: dp[(F - 1) * n + end] };
}

// Fewest shops that sell every row (exact search over the smallest covers, then the shortest route among them).
function planTrip(rows) {
  if (!rows.length) return { stops: [], at: new Map() };
  const sets = rows.map(r => new Set(r.stores));
  const greedy = []; let left = rows.map((_, i) => i);
  while (left.length) { const c = new Map(); for (const i of left) for (const st of sets[i]) c.set(st, (c.get(st) || 0) + 1);
    const st = [...c].sort((a, b) => b[1] - a[1])[0][0]; greedy.push(st); left = left.filter(i => !sets[i].has(st)); }
  const covers = [], seen = new Set(); let nodes = 0;
  const search = (chosen, left, k) => {
    if (covers.length >= 300 || ++nodes > 150000) return;
    if (!left.length) { const key = [...chosen].sort().join(); if (!seen.has(key)) { seen.add(key); covers.push(chosen); } return; }
    if (chosen.length === k) return;
    let pv = left[0]; for (const i of left) if (sets[i].size < sets[pv].size) pv = i;   // the row with fewest shops decides the branch
    for (const st of sets[pv]) search([...chosen, st], left.filter(i => !sets[i].has(st)), k);
  };
  for (let k = 1; k <= greedy.length && !covers.length; k++) search([], rows.map((_, i) => i), k);   // every smallest cover, up to a cap
  if (!covers.length) covers.push(greedy);
  const quick = c => { const p = c.map(id => shops.stores[id]); let best = Infinity;                // nearest-neighbour length, to shortlist covers
    for (let s0 = 0; s0 < p.length; s0++) { const left = new Set(p.keys()); left.delete(s0); let at = s0, len = 0;
      while (left.size) { let nx = -1, nd = Infinity; for (const j of left) { const dd = Math.hypot(p[at].lng - p[j].lng, p[at].lat - p[j].lat); if (dd < nd) { nd = dd; nx = j; } } len += nd; at = nx; left.delete(nx); }
      best = Math.min(best, len); }
    return best; };
  let best = null;
  for (const c of covers.map(c => [quick(c), c]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(x => x[1])) { const r = bestOrder(c); if (!best || r.len < best.len - 1e-9) best = r; }
  return { stops: best.order, at: new Map(rows.map((r, i) => [r, best.order.find(st => sets[i].has(st))])) };
}

const range = (lo, hi) => lo === hi ? money(lo) : money(lo) + '–' + money(hi);
const sumOf = rows => rows.reduce((a, r) => [a[0] + r.lo, a[1] + r.hi], [0, 0]);
const HOW = { award: 'In-game reward', collectible: 'Collectible', pickup: 'Pickup' };
const howText = r => { const e = r.j.shop; return (e.obtain && HOW[e.obtain.how]) || (e.acq || []).join(', ') || 'Not sold in shops'; };
const countWorn = w => Object.keys(state.worn[w]).filter(s => s !== 'hair').length;   // things to get: a hairstyle is not bought

let listMap = null, listStops = '';
function openList(scope) {
  if (state.looks) closeLooks();
  state.list = { scope: scope || (countWorn('jason') && countWorn('lucia') ? 'both' : countWorn('lucia') ? 'lucia' : 'jason'), focus: null, gotOpen: false };
  closeDetail();
  $('panel').classList.add('list-open');
  $('list').replaceChildren(); listMap = null; listStops = '';
  renderList();
  const top = $('list').getBoundingClientRect().top; if (top < stickyBottom() || top > innerHeight * .6) $('list').scrollIntoView({ block: 'start', behavior: 'smooth' });   // phone: bring the list up
  $('listbtn').setAttribute('aria-pressed', true);
}
function closeList() { state.list = null; listMap = null; $('panel').classList.remove('list-open'); $('listbtn').setAttribute('aria-pressed', false); }

function renderList() {
  const L = state.list, box = $('list'); if (!L) return;
  const rowsAll = listRows(L.scope), todo = rowsAll.todo, done = rowsAll.done;
  const sold = todo.filter(r => r.stores.length), other = todo.filter(r => !r.stores.length);
  const plan = planTrip(sold);
  for (const k in shopNames) delete shopNames[k]; Object.assign(shopNames, branchNames(plan.stops));   // same object the route map reads
  const [lo, hi] = sumOf(todo), unpriced = todo.filter(r => !r.j.shop.price).length;

  // header, scope, summary: built once, then refreshed
  if (!box.firstChild) {
    box.innerHTML = `<div class="lhead"><button class="back">${BACK}Back</button><h3>Shopping list</h3><button class="btn ghost sm" id="lcopy">${COPY}<span>Copy list</span></button></div>
      <div class="seg scope" id="lscope" role="group" aria-label="Whose outfit"></div>
      <div class="lsum" id="lsum"></div>
      <div class="lbody" id="lbody"><div class="stops" id="lstops"></div></div>`;
    box.querySelector('.back').onclick = closeList;
    $('lcopy').onclick = copyList;
    listMap = shopMap([], id => focusStop(id === state.list.focus ? null : id), id => box.querySelectorAll('.stop[data-id]').forEach(c => c.classList.toggle('hl', c.dataset.id === id)), { route: true, names: shopNames });
    $('lbody').prepend(listMap.el);
  }
  const counts = { both: countWorn('jason') + countWorn('lucia'), jason: countWorn('jason'), lucia: countWorn('lucia') };
  $('lscope').innerHTML = ['both', 'jason', 'lucia'].map(sc => `<button data-scope="${sc}" aria-pressed="${L.scope === sc}" ${counts[sc] ? '' : 'disabled'}>` +
    (sc === 'both' ? `<span class="whos">${face('jason', 18)}${face('lucia', 18)}</span>Both` : `${face(sc, 18)}${Name(sc)}`) + `<span class="n">${counts[sc]}</span></button>`).join('');
  $('lscope').querySelectorAll('button').forEach(b => b.onclick = () => { if (L.scope !== b.dataset.scope) { L.scope = b.dataset.scope; L.focus = null; renderList(); } });

  const split = L.scope === 'both' && todo.length ? ['jason', 'lucia'].map(w => {
    const mine = todo.filter(r => r.who.includes(w)).map(r => ({ lo: r.lo / r.qty, hi: r.hi / r.qty })), [a, b] = sumOf(mine);
    return mine.length ? `<span>${face(w, 16)}${Name(w)} ${range(a, b)}</span>` : '';
  }).join('') : '';
  const nItems = todo.reduce((n, r) => n + r.qty, 0), stops = plan.stops.length;
  $('lsum').innerHTML = !counts[L.scope] ? `<div><div class="big">$0</div><div class="sub">Nothing worn yet</div></div>`
    : !todo.length ? `<div><div class="big">All got</div><div class="sub">Nothing left to buy for this outfit</div></div>`
    : `<div><div class="big">${range(lo, hi)}</div><div class="sub">${nItems} to get${stops ? ` · ${stops === 1 ? '1 shop' : stops + ' shops'}` : ''}${other.length ? ` · ${other.length} not in shops` : ''}${unpriced ? ` · ${unpriced} without a price` : ''}</div></div>` +
      (split ? `<div class="split">${split}</div>` : '');
  $('lcopy').disabled = !todo.length;

  // the map follows the plan
  const key = plan.stops.join();
  $('lbody').classList.toggle('nomap', !plan.stops.length);
  if (key !== listStops) { listStops = key; L.focus = null; listMap.setStores(plan.stops); }

  // stops, then other ways, then what is already got
  const rowHTML = (r, isGot) => `<button class="lrow${isGot ? ' got' : ''}" data-id="${r.id}"><span class="tick">${TICK}</span><img src="${r.j.thumb}" alt="" loading="lazy">` +
    `<span class="t"><span class="nm">${esc(r.j.base)}</span><span class="sub">${esc([r.j.colour, r.qty > 1 ? '×' + r.qty : '', !r.stores.length && !isGot ? howText(r) : ''].filter(Boolean).join(' · '))}</span></span>` +
    (L.scope === 'both' ? `<span class="whos">${r.who.map(w => face(w, 20)).join('')}</span>` : '') +
    `<span class="amt">${r.j.shop.price ? range(r.lo, r.hi) : '-'}</span></button>`;
  const list = $('lstops'), parts = [];
  plan.stops.forEach((id, i) => {
    const st = shops.stores[id], rows = sold.filter(r => plan.at.get(r) === id), [a, b] = sumOf(rows);
    parts.push(`<div class="stop${L.focus === id ? ' on' : ''}" data-id="${id}"><button class="stophead"><span class="num">${i + 1}</span>${shopIcon(st.cat)}<span><span class="nm">${esc(shopName(id).toUpperCase())}</span><br>` +
      `<span class="sub">${esc(st.cat)} · ${rows.length === 1 ? '1 item' : rows.length + ' items'}</span></span><span class="amt">${range(a, b)}</span></button>${rows.map(r => rowHTML(r)).join('')}</div>`);
  });
  if (other.length) parts.push(`<div class="stop other"><div class="stophead"><span class="num">${STAR}</span><span><span class="nm">NOT IN SHOPS</span><br><span class="sub">Rewards, collectibles and pickups</span></span></div>${other.map(r => rowHTML(r)).join('')}</div>`);
  if (!counts[L.scope]) parts.push(`<div class="lempty">Nothing worn yet.<br>Dress ${L.scope === 'both' ? 'Jason or Lucia' : Name(L.scope)} and the list builds itself.</div>`);
  else if (!todo.length) parts.push(`<div class="lempty"><b>Everything here is ticked off.</b><br>Untick an item below if you still need it.</div>`);
  if (done.length) parts.push(`<details class="gotsec"${L.gotOpen || !todo.length ? ' open' : ''}><summary>Got ${done.reduce((n, r) => n + r.qty, 0)}<span class="clr" role="button">Untick all</span></summary><div class="stop">${done.map(r => rowHTML(r, true)).join('')}</div></details>`);
  const scroll = list.scrollTop; list.innerHTML = parts.join(''); list.scrollTop = scroll;

  list.querySelectorAll('.lrow').forEach(b => {
    const r = [...todo, ...done].find(r => r.id === b.dataset.id), isGot = b.classList.contains('got');
    b.onclick = () => {
      for (const w of r.who) isGot ? got.delete(w + ':' + r.id) : got.add(w + ':' + r.id);
      save();
      if (isGot) { renderList(); return; }
      b.classList.add('ticking'); setTimeout(renderList, 320);                        // tick shows, then the row moves to "Got"
    };
  });
  list.querySelectorAll('.stop[data-id]').forEach(c => {
    c.querySelector('.stophead').onclick = () => focusStop(c.dataset.id === L.focus ? null : c.dataset.id);
    c.onmouseenter = () => listMap.setHover(c.dataset.id); c.onmouseleave = () => listMap.setHover(null);
  });
  const gs = list.querySelector('.gotsec');
  if (gs) {
    gs.ontoggle = () => { L.gotOpen = gs.open; };
    gs.querySelector('.clr').onclick = e => { e.preventDefault(); for (const r of done) for (const w of r.who) got.delete(w + ':' + r.id); save(); renderList(); };
  }
}
function focusStop(id) {
  const L = state.list; if (!L) return;
  L.focus = id; listMap.setFocus(id);
  $('lstops').querySelectorAll('.stop[data-id]').forEach(c => c.classList.toggle('on', c.dataset.id === id));
  if (id) $('lstops').querySelector(`.stop[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function copyList() {
  const L = state.list, { todo } = listRows(L.scope), sold = todo.filter(r => r.stores.length), other = todo.filter(r => !r.stores.length), plan = planTrip(sold);
  const who = L.scope === 'both' ? 'Jason & Lucia' : Name(L.scope), [lo, hi] = sumOf(todo);
  const line = r => `  - ${r.j.name}${L.scope === 'both' ? ' (' + r.who.map(Name).join(' & ') + ')' : ''}${r.qty > 1 ? ' x' + r.qty : ''}${r.j.shop.price ? ' - ' + range(r.lo, r.hi) : ''}`;
  const out = [`Shopping list - ${who}`, `${todo.reduce((n, r) => n + r.qty, 0)} items, ${range(lo, hi)}`, ''];
  plan.stops.forEach((id, i) => { const st = shops.stores[id]; out.push(`${i + 1}. ${shopName(id)} (${st.cat})`, ...sold.filter(r => plan.at.get(r) === id).map(line), ''); });
  if (other.length) out.push('Not in shops', ...other.map(r => line(r) + ' - ' + howText(r)), '');
  const done = () => { const b = $('lcopy'); b.querySelector('span').textContent = 'Copied'; setTimeout(() => b.querySelector('span').textContent = 'Copy list', 1400); };
  navigator.clipboard.writeText(out.join('\n').trim()).then(done, () => {
    const t = el('textarea'); t.value = out.join('\n').trim(); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); done(); });
}
