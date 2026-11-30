// Fit for Two: Start-up, dressing (wear, take-overs, undo) and drawing the panel.
// Plain scripts sharing one global scope, loaded in order by index.html.

async function init() {
  // Everything the page needs to start, fetched together; which items are finished comes from out/manifest.json
  // (written by Codex's finishing step), so no layer is downloaded until it is worn.
  const [csvText, hairText, catalog, hairCatalog, slots, shopData, manifest, toneData] = await Promise.all([
    fetch(DATA + 'jobs.csv', NOCACHE).then(r => r.text()),
    fetch(DATA + 'hair_jobs.csv', NOCACHE).then(r => r.ok ? r.text() : '').catch(() => ''),
    fetch(ITEMS + 'catalog.json').then(r => r.json()),
    fetch(HAIR + 'catalog.json').then(r => r.ok ? r.json() : []).catch(() => []),
    fetch('slots.json', NOCACHE).then(r => r.json()),
    fetch('shops.json', NOCACHE).then(r => r.ok ? r.json() : shops).catch(() => shops),
    fetch(DATA + 'out/manifest.json', NOCACHE).then(r => r.ok ? r.json() : { layers: {} }).catch(() => ({ layers: {} })),
    fetch(DATA + 'out/tone.json', NOCACHE).then(r => r.ok ? r.json() : {}).catch(() => ({})),
  ]);
  const hairJobs = hairText ? parseCSV(hairText) : [];
  jobs = [...parseCSV(csvText), ...hairJobs]; shops = shopData; tone = toneData;
  const files = Object.fromEntries(catalog.map(r => [r.id, ITEMS + r.file])), hairFiles = Object.fromEntries(hairCatalog.map(r => [r.id, HAIR + r.file]));
  for (const j of jobs) {
    const hair = j.category === 'Hair';   // hairstyles: their own slot and group, no shops
    Object.assign(j, { slot: 'top', group: 'Tops', kind: '', excl: [] }, hair ? { slot: 'hair', group: 'Hair', kind: j.type === 'Hairstyle' ? 'Hairstyles' : j.type } : slots[j.item_id] || {});
    j.render = (hair ? hairFiles : files)[j.item_id] || DATA + j.item;
    j.shop = hair ? { acq: ['A hairstyle, not sold in shops'] } : shops.items[j.item_id] || {};
    Object.assign(j, splitName(j.name));
    const m = manifest.layers[j.layer];
    j.ready = !!m;
    if (m) { j.v = m.v; j.cut = DATA + m.thumb + '?v=' + m.v; }
    j.thumb = j.ready ? j.cut : j.render;                                 // the item's picture everywhere else (chips, details, list)
  }
  restore();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute';
  svg.innerHTML = Object.entries(tone).map(([id, [r, g, b]]) =>
    `<filter id="tone-${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${r} 0 0 0 0  0 ${g} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0"/></filter>`).join('');
  document.body.append(svg);

  // round face pictures on the tabs, cut from the display figures
  document.querySelectorAll('#who button').forEach(b => {
    const f = FACE[b.dataset.who], s = 26 / f.d, a = b.querySelector('.avatar');
    a.style.backgroundImage = `url(${DATA}display/${b.dataset.who}.png)`;
    a.style.backgroundSize = `${1024 * s}px ${1536 * s}px`;
    a.style.backgroundPosition = `${-(f.x - f.d / 2) * s}px ${-(f.y - f.d / 2) * s}px`;
    b.onclick = () => pick(b.dataset.who);
  });
  document.querySelectorAll('#view button').forEach(b => b.onclick = () => { state.together = b.dataset.view === 'both'; render(); });
  $('shadow').onclick = () => { state.shadow = !state.shadow; render(); };
  $('clear').onclick = () => { const who = state.who, before = { ...state.worn[who] }; state.worn[who] = {}; render();
    toast(`Cleared ${Name(who)}'s outfit`, () => { state.worn[who] = before; render(); }); };
  $('listbtn').onclick = () => state.list ? closeList() : openList();
  $('total').onclick = () => openList(state.who);
  $('q').oninput = e => { state.q = e.target.value.trim().toLowerCase(); renderItems(); };
  addEventListener('keydown', e => { if (e.key !== 'Escape') return;
    if (!$('sharemenu').hidden) { $('sharemenu').hidden = true; $('sharebtn').setAttribute('aria-expanded', false); }
    else if (state.detail) closeDetail(); else if (state.list) closeList(); else if (state.looks) closeLooks(); });
  $('looksbtn').onclick = () => state.looks ? closeLooks() : openLooks();
  $('sharebtn').onclick = () => { const m = $('sharemenu'); m.hidden = !m.hidden; $('sharebtn').setAttribute('aria-expanded', !m.hidden); m.querySelector('[data-act=native]').hidden = !navigator.canShare; };
  $('sharemenu').onclick = e => { const b = e.target.closest('button'); if (b) shareAction(b.dataset.act); };
  document.addEventListener('click', e => { if (!e.target.closest('#sharemenu, #sharebtn')) { $('sharemenu').hidden = true; $('sharebtn').setAttribute('aria-expanded', false); } });
  $('aboutbtn').onclick = () => $('about').showModal();
  $('surprise').onclick = surprise;
  ['worn', 'cats', 'kinds'].forEach(id => $(id).addEventListener('scroll', () => fadeEdges($(id)), { passive: true }));
  $('items').addEventListener('scroll', () => {                         // the worn row slides away while browsing, back at the top
    const it = $('items'), p = $('panel');
    if (it.scrollTop > 40 && it.scrollHeight - it.clientHeight > 160) p.classList.add('scrolled');
    else if (it.scrollTop < 4) p.classList.remove('scrolled');
  }, { passive: true });
  addEventListener('resize', () => { $('stage').style.setProperty('--u', ($('stage').clientHeight / 594).toFixed(3) + 'px'); fadeEdges($('worn')); fadeEdges($('cats')); });
  const shared = openSharedLook();                                     // a shared link (#look=...) replaces the outfits, with Undo
  render(); setupFilters();
  if (shared) shared(); else showHint();
}

function fadeEdges(e) {
  e.classList.toggle('fade-l', e.scrollLeft > 2);
  e.classList.toggle('fade-r', e.scrollLeft + e.clientWidth < e.scrollWidth - 2);
}

function pick(who) { if (who !== state.who) { state.who = who; $('items').scrollTop = 0; closeDetail(); } if (state.list) closeList(); if (state.looks) closeLooks(); render(); }

// What it takes over comes off, except that a shirt, cardigan or hoodie worn open can stay over a one-piece (as in the
// game's own romper-and-hoodie outfit). trust: a saved or shared look, already valid when it was made.
const OVER_ONEPIECE = ['shirt', 'layer'];
const staysOver = (piece, onepiece) => onepiece.slot === 'onepiece' && OVER_ONEPIECE.includes(piece.slot) && openCache[piece.job] === true;
function applyWear(worn, job, trust = false) {                         // the outfit after putting job on
  const w = { ...worn };
  for (const s of job.excl) { const o = jobs.find(j => j.job === w[s]); if (o && (trust || staysOver(o, job))) continue; delete w[s]; }
  for (const [s, id] of Object.entries(w)) { const o = jobs.find(j => j.job === id); if (o && o.excl.includes(job.slot) && !trust && !staysOver(job, o)) delete w[s]; }
  w[job.slot] = job.job;
  return w;
}
async function wear(job) {
  const who = state.who, before = { ...state.worn[who] };
  hideHint();
  if (before[job.slot] === job.job) { delete state.worn[who][job.slot]; render(); return; }
  const worn = Object.values(before).map(id => jobs.find(j => j.job === id)).filter(Boolean);   // open or not decides whether a piece stays over a one-piece
  const ask = job.slot === 'onepiece' ? worn.filter(o => OVER_ONEPIECE.includes(o.slot)) : OVER_ONEPIECE.includes(job.slot) && worn.some(o => o.slot === 'onepiece') ? [job] : [];
  if (ask.some(o => !(o.job in openCache))) await Promise.all(ask.map(isOpen));
  const now = state.worn[who] = applyWear(before, job);
  render();
  const off = Object.keys(before).filter(s => s !== job.slot && !now[s]).map(s => jobs.find(j => j.job === before[s])).filter(Boolean);
  if (off.length) toast(`Took off ${andList(off.map(j => j.base))}`, () => { state.worn[who] = before; render(); });   // something came off on its own
}
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

// A short message at the bottom with an Undo, for changes the user did not ask for directly.
let toastTimer;
function toast(text, undo) {
  const t = $('toast'); clearTimeout(toastTimer);
  t.innerHTML = `<span>${esc(text)}</span>` + (undo ? '<button>Undo</button>' : '');
  if (undo) t.querySelector('button').onclick = () => { undo(); t.classList.remove('show'); };
  t.classList.add('show'); toastTimer = setTimeout(() => t.classList.remove('show'), 5000);
}

function renderStage() {
  const stage = $('stage');
  stage.style.setProperty('--u', (stage.clientHeight / 594).toFixed(3) + 'px');
  showStage(stage, (state.together ? ['jason', 'lucia'] : [state.who]).map(w => figureBox(w, state.together)), state.together);
}
function render() {
  const who = state.who, worn = state.worn[who];

  // stage
  renderStage();
  document.querySelectorAll('#view button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.view === 'both') === state.together));
  $('shadow').setAttribute('aria-pressed', state.shadow);

  // who
  document.querySelectorAll('#who button').forEach(b => b.setAttribute('aria-selected', b.dataset.who === who));
  $('q').placeholder = `Search ${who[0].toUpperCase() + who.slice(1)}'s wardrobe`;

  // wearing
  const wornJobs = WEAR_ORDER.map(k => jobs.find(j => j.job === worn[k])).filter(Boolean);
  $('wornlabel').innerHTML = wornJobs.length ? `Wearing<em>${wornJobs.length}</em>` : 'Wearing';
  const priced = wornJobs.filter(j => j.shop.price), sum = priced.reduce((t, j) => t + j.shop.price[0], 0);
  $('total').innerHTML = wornJobs.some(j => j.slot !== 'hair') ? `${BAG}<span class="lbl">Shopping list</span>${priced.length ? `<b>${priced.some(j => j.shop.price.length > 1) ? 'from ' : ''}${money(sum)}</b>` : ''}${CHEV}` : '';
  $('total').title = `Shopping list for ${Name(who)}'s outfit`;
  const nAll = countWorn('jason') + countWorn('lucia');
  $('listbtn').disabled = !nAll; $('listbtn').querySelector('.n').textContent = nAll || '';
  save(); renderList();
  $('clear').disabled = !wornJobs.length;
  $('worn').replaceChildren(...(wornJobs.length ? wornJobs.map(j => {
    const c = el('span', 'chip', `<img src="${j.thumb}" alt="">${esc(j.base)}`); c.title = j.name;
    const x = el('button', 'x', '<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 2l6 6M8 2L2 8"/></svg>'); x.title = 'Take off'; x.setAttribute('aria-label', 'Take off ' + j.base); x.onclick = () => wear(j);
    c.append(x); return c;
  }) : [el('span', 'none', 'Nothing yet. Pick something below')]));

  // groups: All first, then every group this character has items in; inside a group, its kinds
  const mine = jobs.filter(j => j.character === who);
  const present = GROUPS.filter(g => mine.some(j => j.group === g));
  if (state.cat !== 'all' && !present.includes(state.cat)) { state.cat = 'all'; state.kind = 'all'; }
  const cats = $('cats'); cats.replaceChildren();
  for (const g of ['all', ...present]) {
    const n = g === 'all' ? mine.length : mine.filter(j => j.group === g).length;
    const b = el('button', null, `${g === 'all' ? 'All' : g}<span class="n">${n}</span>${g !== 'all' && wornJobs.some(j => j.group === g) ? '<span class="dot"></span>' : ''}`);
    b.setAttribute('aria-pressed', state.cat === g);
    b.onclick = () => { state.cat = g; state.kind = 'all'; $('items').scrollTop = 0; render(); };
    cats.append(b);
  }
  const kinds = state.cat === 'all' ? [] : [...new Set(mine.filter(j => j.group === state.cat).map(j => j.kind))];
  if (!kinds.includes(state.kind)) state.kind = 'all';
  const kbox = $('kinds'); kbox.hidden = kinds.length < 2; kbox.replaceChildren();
  if (kinds.length >= 2) for (const k of ['all', ...kinds]) {
    const b = el('button', null, k === 'all' ? `All ${state.cat.toLowerCase()}` : k);
    b.setAttribute('aria-pressed', state.kind === k);
    b.onclick = () => { state.kind = k; $('items').scrollTop = 0; render(); };
    kbox.append(b);
  }
  fadeEdges($('worn')); fadeEdges(cats); fadeEdges(kbox);
  renderItems();
}


function renderItems() {
  const who = state.who, worn = state.worn[who], q = state.q;
  const list = jobs.filter(j => j.character === who && (state.cat === 'all' || j.group === state.cat) && (state.kind === 'all' || j.kind === state.kind)
                              && (!q || (j.name + ' ' + j.kind).toLowerCase().includes(q)) && passes(j))
                   .sort(state.sort === 'rec' ? (a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.kind.localeCompare(b.kind)
                       : (a, b) => { const pa = a.shop.price ? a.shop.price[0] : null, pb = b.shop.price ? b.shop.price[0] : null;
                                     return (pa == null) - (pb == null) || (state.sort === 'low' ? pa - pb : pb - pa); });
  const readyList = list.filter(j => j.ready), soon = list.filter(j => !j.ready);   // finished items first, the rest after a divider
  list.length = 0; list.push(...readyList, ...soon);
  const box = $('items');
  const key = list.map(j => j.job + (j.ready ? '' : '~')).join(',');
  if (key && key === box.dataset.key) {   // same items: just update which are worn
    box.querySelectorAll('.card').forEach((c, i) => c.setAttribute('aria-pressed', worn[list[i].slot] === list[i].job));
    return;
  }
  box.dataset.key = key;
  if (!list.length) { box.replaceChildren(el('div', 'empty', q ? `Nothing matches “${esc(q)}”.` : filtersOn() ? 'Nothing matches these filters.' : 'Nothing here yet.')); return; }
  const grid = el('div', 'grid');
  for (const j of list) {
    if (j === soon[0]) grid.append(el('div', 'soonhead', `Coming soon<span>${soon.length}</span>`));
    const b = el('button', 'card',
      `<span class="thumb">${cardPic(j)}${j.ready ? '' : '<span class="soon">Coming soon</span>'}</span>` +
      `<span class="meta"><span class="nm">${esc(j.base)}</span><span class="row"><span class="cw">${esc(j.colour || ' ')}</span><span class="pr">${priceText(j)}</span></span></span>` +
      `<span class="info" role="button" tabindex="0" aria-label="Details and where to get it" title="Details and where to get it">${INFO}</span>` +
      `<span class="tick">${TICK}</span>`);
    b.setAttribute('aria-pressed', worn[j.slot] === j.job);
    b.setAttribute('aria-disabled', !j.ready); b.title = j.ready ? j.name : j.name + ' (coming soon)';
    b.onclick = e => { if (e.target.closest('.info')) { e.stopPropagation(); openDetail(j); } else if (j.ready) wear(j); };
    b.querySelector('.info').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openDetail(j); } };
    grid.append(b);
  }
  box.replaceChildren(grid);
}

init();
