// Fit for Two: Sort and filters, Surprise me, and the first-visit hint.
// Plain scripts sharing one global scope, loaded in order by index.html.

// ---------- Sort, filters and Surprise me ----------
// Style comes from where the game sells an item (scripts/build_shops.py): a hairstyle has none and is never filtered by
// style or price, since it is not bought.
const filtersOn = () => (state.sort !== 'rec') + (state.maxPrice > 0) + (state.shop !== '') + (state.style !== '');
function passes(j) {
  const p = j.shop.price ? j.shop.price[0] : null, hair = j.slot === 'hair';
  if (state.style && !hair && !(j.shop.style || []).includes(state.style)) return false;
  if (state.maxPrice && !hair && (p == null || p >= state.maxPrice)) return false;   // "under"
  if (state.shop && !(j.shop.stores || []).includes(state.shop)) return false;
  return true;
}
function setupFilters() {
  const fs = $('filters');
  $('filterbtn').onclick = () => { fs.hidden = !fs.hidden; $('filterbtn').setAttribute('aria-expanded', !fs.hidden); };
  const sync = () => {
    $('fsort').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === state.sort));
    $('fstyle').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === state.style));
    $('fprice').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === state.maxPrice));
    $('fshop').value = state.shop;
    const n = filtersOn(), badge = $('filterbtn').querySelector('.badge'); badge.hidden = !n; badge.textContent = n;
    $('items').scrollTop = 0; renderItems();
  };
  $('fsort').onclick = e => { const b = e.target.closest('button'); if (b) { state.sort = b.dataset.v; sync(); } };
  $('fstyle').onclick = e => { const b = e.target.closest('button'); if (b) { state.style = b.dataset.v; sync(); } };
  $('fprice').onclick = e => { const b = e.target.closest('button'); if (b) { state.maxPrice = +b.dataset.v; sync(); } };
  $('fshop').onchange = e => { state.shop = e.target.value; sync(); };
  $('freset').onclick = () => { state.sort = 'rec'; state.maxPrice = 0; state.shop = ''; state.style = ''; sync(); };
  // shops that sell something either character can wear, grouped by kind of shop
  const sold = new Set(jobs.flatMap(j => j.shop.stores || []));
  const byCat = {}; for (const id of sold) { const st = shops.stores[id]; if (st) (byCat[st.cat] ||= []).push(id); }
  const names = branchNames([...sold]);
  $('fshop').innerHTML = '<option value="">Any shop</option>' + Object.keys(byCat).sort().map(cat =>
    `<optgroup label="${esc(cat)}">${byCat[cat].sort((a, b) => names[a].localeCompare(names[b])).map(id => `<option value="${id}">${esc(names[id])}</option>`).join('')}</optgroup>`).join('');
  sync();
}
function surprise() {                                                    // a random outfit from what is ready (and passes the filters)
  const who = state.who, pool = slot => jobs.filter(j => j.character === who && j.ready && j.slot === slot && passes(j));
  const pick1 = a => a[Math.floor(Math.random() * a.length)], before = { ...state.worn[who] };
  let w = before.hair ? { hair: before.hair } : {}; const add = j => { if (j) w = applyWear(w, j); };   // the hairstyle stays
  if (pool('onepiece').length && Math.random() < .25) add(pick1(pool('onepiece')));
  else { add(pick1(pool('top'))); if (Math.random() < .35) add(pick1(pool(Math.random() < .5 ? 'shirt' : 'layer'))); add(pick1(pool('bottom'))); }
  if (Math.random() < .45) add(pick1(pool('outer'))); add(pick1(pool('feet')));
  for (const [slot, odds] of [['head', .35], ['eyes', .3], ['neck', .3], ['wrist', .25]]) if (Math.random() < odds) add(pick1(pool(slot)));
  if (!Object.keys(w).length) { toast('Nothing ready matches the filters'); return; }
  hideHint(); state.worn[who] = w; render();
  toast(`Surprise outfit for ${Name(who)}`, () => { state.worn[who] = before; render(); });
}

// ---------- First visit: one line over the stage until something is worn or it is closed ----------
const HINTED = 'fit-for-two-hinted';
function showHint() {
  if (localStorage.getItem(HINTED) || idsOf('jason').length || idsOf('lucia').length) return;
  $('hint').querySelector('.hint-where').textContent = stickyBottom() ? 'below' : 'on the right';
  $('hint').hidden = false; $('hint').querySelector('button').onclick = hideHint;
}
function hideHint() { if ($('hint').hidden) return; $('hint').hidden = true; try { localStorage.setItem(HINTED, '1'); } catch (e) {} }
