// Fit for Two: Shop icons, the shop map (tiles, pins, animated zoom and pan) and the item details view.
// Plain scripts sharing one global scope, loaded in order by index.html.

// one colour and icon per shop category
const SHOPCAT = {
  'Casual & Street': ['#e2559b', '<path d="M5 3l3 1.5L11 3l3 2.5-1.8 2.2-1.2-.8V14H5V6.9l-1.2.8L2 5.5z"/>'],
  'Footwear':        ['#5b8def', '<path d="M2 10.5c0-1.5 1-2 2.5-2.2L7 7l1 1.5c1.2.6 3.4.9 4.6 1.2 1 .3 1.4 1 1.4 1.8V13H2z"/>'],
  'Sportswear':      ['#2fb380', '<path d="M3 6.5h2v3H3zM11 6.5h2v3h-2zM5 7.5h6v1H5zM1.8 7h1.2v2H1.8zM13 7h1.2v2H13z"/>'],
  'Formal':          ['#9a7cf0', '<path d="M6.5 2.5h3L9 4l1.2 6.5L8 13.5l-2.2-3L7 4z"/>'],
  'Thrift':          ['#e0a33a', '<path d="M2.5 8.2V3h5.2l5.8 5.8-5.2 5.2zM5.2 5.8a1 1 0 100 .01"/>'],
  'Swimwear':        ['#2bb4c9', '<path d="M2 9.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1v2c-1.5 0-1.5-1-3-1s-1.5 1-3 1-1.5-1-3-1-1.5 1-3 1z"/>'],
};
const shopCat = c => SHOPCAT[c] || ['#8b909a', '<circle cx="8" cy="8" r="3.5"/>'];
// The real map pin per shop type (assets/shop-icons); drawn icons only as a fallback.
const SHOP_ICON = { 'Casual & Street': 'clothing/casual-and-street.png', 'Footwear': 'clothing/footwear.png', 'Sportswear': 'clothing/sportswear.png',
                    'Formal': 'clothing/formal.png', 'Thrift': 'clothing/thrift.png', 'Swimwear': 'clothing/swimwear.png',
                    'Hair & Beauty': 'services/hair-and-beauty.png', 'Tattoos': 'services/tattoos.png' };
// Shops in one list that share a name are real branches: tell them apart by where they are (north/south or east/west
// for two, numbered from north for more). Shops listed twice at the same spot are merged in scripts/build_shops.py.
let shopNames = {};
function branchNames(ids) {
  const out = {}, by = {};
  for (const id of ids) { const st = shops.stores[id]; if (st) (by[st.name] ||= []).push(id); }
  for (const [name, list] of Object.entries(by)) {
    if (list.length === 1) { out[list[0]] = name; continue; }
    if (list.length === 2) {
      const [a, b] = list.map(id => shops.stores[id]), dy = b.lat - a.lat, dx = a.lng - b.lng;   // dy < 0: a is further north
      const [wa, wb] = Math.abs(dy) >= Math.abs(dx) ? (dy < 0 ? ['north', 'south'] : ['south', 'north']) : (dx < 0 ? ['west', 'east'] : ['east', 'west']);
      out[list[0]] = `${name} (${wa})`; out[list[1]] = `${name} (${wb})`;
    } else list.slice().sort((p, q) => shops.stores[q].lat - shops.stores[p].lat).forEach((id, i) => out[id] = `${name} (${i + 1})`);
  }
  return out;
}
const shopName = id => shopNames[id] || shops.stores[id]?.name || '';
const shopIconSrc = c => SHOP_ICON[c] ? '../assets/shop-icons/' + SHOP_ICON[c] : null;
const shopIcon = c => { const src = shopIconSrc(c); if (src) return `<img class="ico pin-img" src="${src}" alt="">`;
  const [col, path] = shopCat(c); return `<span class="ico" style="background:${col}"><svg viewBox="0 0 16 16" fill="currentColor">${path}</svg></span>`; };

// Map of the shops on the map tiles (assets/map). Coordinates are the tiles' square:
// Leaflet "simple" bounds lat -256..0, lng 0..256, so x = lng, y = -lat; at zoom z the square is 2^z x 2^z tiles of 256 px.
// Plain scrolling is left to the page; zoom is Ctrl/Cmd + scroll (or a trackpad pinch), double-click, or the buttons.
// Closest zoom: one pixel of the most detailed tiles (zoom 7, 128 px per map unit) per screen pixel, never past it.
const TILES = { url: '../assets/map/leonida-v1/{z}/{x}/{y}.jpg', maxZoom: 7 };
const PIN_PX = 2.6;                     // screen pixels per pin unit: a shop pin (9 units) is about 23 px on any map size
const MAC = /Mac|iPhone|iPad/.test(navigator.platform);
// Smooth fly between two views (van Wijk & Nuij, "Smooth and efficient zooming and panning", as d3.interpolateZoom):
// zooms out on the way when the distance is large, so a long move never races across the map at close zoom.
function flyPath([ux0, uy0, w0], [ux1, uy1, w1]) {
  const dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy, rho = Math.SQRT2;
  if (d2 < 1e-12) { const S = Math.log(w1 / w0) / rho; return { S, at: t => [ux0 + t * dx, uy0 + t * dy, w0 * Math.exp(rho * t * S)] }; }
  const d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + 4 * d2) / (2 * w0 * 2 * d1), b1 = (w1 * w1 - w0 * w0 - 4 * d2) / (2 * w1 * 2 * d1);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (r1 - r0) / rho;
  return { S, at: t => { const s = t * S, c = Math.cosh(r0), u = w0 / (2 * d1) * (c * Math.tanh(rho * s + r0) - Math.sinh(r0)); return [ux0 + u * dx, uy0 + u * dy, w0 * c / Math.cosh(rho * s + r0)]; } };
}
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, easeOut = t => 1 - (1 - t) ** 3;

function shopMap(storeIds, onPick, onHover, opts = {}) {             // opts.route: numbered stops joined in order (shopping trip)
  const ns = 'http://www.w3.org/2000/svg', box = el('div', 'map' + (opts.route ? ' route' : ''));
  const all = Object.entries(shops.stores), pairs = ids => ids.map(id => [id, shops.stores[id]]).filter(([, s]) => s);
  let mine = pairs(storeIds);
  const svg = document.createElementNS(ns, 'svg'), gTiles = document.createElementNS(ns, 'g'), gDots = document.createElementNS(ns, 'g'), gRoute = document.createElementNS(ns, 'g'), gPins = document.createElementNS(ns, 'g');
  const levels = [...Array(TILES.maxZoom + 1)].map(() => gTiles.appendChild(document.createElementNS(ns, 'g')));   // one group per zoom level, finer on top
  svg.append(gTiles, gDots, gRoute, gPins); box.append(svg);
  let span = 0, cx = 128, cy = 128, focus = null, hover = null, anim = null, raf = 0, ready = false;
  const zoom = el('div', 'zoom', '<button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button>');
  const W = () => box.clientWidth || 400, aspect = () => Math.max(.4, W() / (box.clientHeight || 260));
  const minSpan = () => W() / 2 ** TILES.maxZoom, clampSpan = v => Math.min(256, Math.max(minSpan(), v));
  const fitOf = list => {                                                               // the shops with 36 px clear round them for pins and names
    if (!list.length) return [128, 128, 256];
    const xs = list.map(([, s]) => s.lng), ys = list.map(([, s]) => -s.lat), w = W(), h = box.clientHeight || w / 1.6, pad = 36;
    const dx = Math.max(...xs) - Math.min(...xs), dy = Math.max(...ys) - Math.min(...ys);
    return [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2,
            clampSpan(Math.max(list.length === 1 ? 12 : 14, dx * w / Math.max(40, w - 2 * pad), dy * w / Math.max(40, h - 2 * pad)))];
  };
  const view = () => {
    span = clampSpan(span);
    cx = Math.min(256, Math.max(0, cx)); cy = Math.min(256, Math.max(0, cy));
    const goal = anim && anim.goal || span;
    zoom.children[0].disabled = goal <= minSpan() * 1.001; zoom.children[1].disabled = goal >= 255.9;
    const h = span / aspect(); svg.setAttribute('viewBox', `${cx - span / 2} ${cy - h / 2} ${span} ${h}`);
    svg.style.setProperty('--k', span / W() * PIN_PX);                                  // pins and dots keep their screen size
    placeTags();
  };
  // Tiles: the level that suits the zoom is added tile by tile as the view moves; coarser levels already loaded stay
  // underneath (trimmed to the view) so nothing goes blank mid-zoom; finer levels go when zooming out.
  const tileEls = new Map();
  const drawTiles = () => {
    const px = W() / span * (devicePixelRatio || 1);                                    // screen pixels per map unit
    const z = Math.max(0, Math.min(TILES.maxZoom, Math.ceil(Math.log2(px) - .25)));     // finer level once tiles would be stretched over 1.2x
    const hw = span / 2, hh = span / aspect() / 2;
    for (let l = 0; l <= TILES.maxZoom; l++) {
      const n = 2 ** l, ts = 256 / n, m = l === z ? ts : 0;                             // the current level fetches one tile beyond the view
      const x0 = Math.max(0, Math.floor((cx - hw - m) / ts)), x1 = Math.min(n - 1, Math.floor((cx + hw + m) / ts));
      const y0 = Math.max(0, Math.floor((cy - hh - m) / ts)), y1 = Math.min(n - 1, Math.floor((cy + hh + m) / ts));
      for (const [key, img] of tileEls) {
        if (img._z !== l) continue;
        if (l > z || (l && (img._x < x0 || img._x > x1 || img._y < y0 || img._y > y1))) { img.remove(); tileEls.delete(key); }
      }
      if (l !== z && l) continue;                                                       // level 0 (one tile) is always there
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
        const key = `${l}/${x}/${y}`; if (tileEls.has(key)) continue;
        const img = document.createElementNS(ns, 'image');
        img.setAttribute('href', TILES.url.replace('{z}', l).replace('{x}', x).replace('{y}', y));
        img.setAttribute('x', x * ts); img.setAttribute('y', y * ts); img.setAttribute('width', ts * 1.002); img.setAttribute('height', ts * 1.002);
        Object.assign(img, { _z: l, _x: x, _y: y }); levels[l].append(img); tileEls.set(key, img);
      }
    }
  };
  // Dots and pins are drawn once at unit size around their place; CSS scales them by --k each frame (no redraw).
  const at = s => `style="--x:${s.lng}px;--y:${-s.lat}px"`;
  gDots.innerHTML = all.map(([, s]) => `<circle class="u" ${at(s)} r="1" fill="#fff" fill-opacity=".85" stroke="rgba(0,0,0,.45)" stroke-width=".45"/>`).join('');
  let tags = [];                                                                        // shop names: HTML, sized to the text, kept inside the map
  const placeTags = () => {
    const w = W(), h = box.clientHeight, top = cy - span / aspect() / 2, left = cx - span / 2;
    for (const t of tags) {
      const sx = (t.s.lng - left) / span * w, sy = (-t.s.lat - top) / span * w, half = t.k * PIN_PX / 2;   // pin centre and half its size, px
      const tw = t.el.offsetWidth, th = t.el.offsetHeight;
      const x = Math.min(w - tw - 6, Math.max(6, sx - tw / 2));
      let y = sy - half - th - 5; if (y < 6) y = sy + half + 5;                         // no room above: put it under the pin
      t.el.style.transform = `translate(${x}px, ${y}px)`;
      t.el.style.visibility = sx < -half || sx > w + half || sy < -half || sy > h + half ? 'hidden' : '';
    }
  };
  const drawPins = () => {
    let out = '';
    tags.forEach(t => t.el.remove()); tags = [];
    const order = new Map(mine.map(([id], i) => [id, i + 1]));
    for (const [id, s] of [...mine].sort(([a], [b]) => (a === focus || a === hover) - (b === focus || b === hover))) {
      const [col, path] = shopCat(s.cat), on = id === focus, hi = on || id === hover;
      if (opts.route) {                                                                 // numbered stop
        const k = hi ? 12 : 10, n = order.get(id);
        out += `<g class="pin u" data-id="${id}" ${at(s)}><circle r="${k / 2}" fill="${on ? '#fff' : '#ff4fa3'}" stroke="${on ? '#ff4fa3' : '#fff'}" stroke-width="${k * .11}"/>` +
               `<text y="${k * .18}" text-anchor="middle" font-size="${k * (n > 9 ? .42 : .52)}" font-weight="800" fill="${on ? '#ff4fa3' : '#fff'}" font-family="ui-sans-serif,system-ui,sans-serif">${n}</text></g>`;
        if (hi) { const t = el('div', 'tag', esc((opts.names?.[id] || s.name).toUpperCase())); box.append(t); tags.push({ el: t, s, k }); }
        continue;
      }
      const k = on ? 12 : hi ? 11 : 9, src = shopIconSrc(s.cat);
      out += src ? `<g class="pin u" data-id="${id}" ${at(s)}>${on ? `<rect x="${-k / 2 - 1.2}" y="${-k / 2 - 1.2}" width="${k + 2.4}" height="${k + 2.4}" rx="${k * .32}" fill="#ff4fa3"/>` : ''}` +
                   `<image href="${src}" x="${-k / 2}" y="${-k / 2}" width="${k}" height="${k}"/></g>`
        : `<g class="pin u" data-id="${id}" ${at(s)}><rect x="${-k / 2}" y="${-k / 2}" width="${k}" height="${k}" rx="${k * .28}" fill="${on ? '#fff' : col}" stroke="${on ? col : hi ? '#fff' : 'rgba(0,0,0,.45)'}" stroke-width="${k * .09}"/>` +
          `<svg x="${-k * .3}" y="${-k * .3}" width="${k * .6}" height="${k * .6}" viewBox="0 0 16 16" fill="${on ? col : '#fff'}">${path}</svg></g>`;
      if (hi) { const t = el('div', 'tag' + (on ? ' on' : ''), esc((opts.names?.[id] || s.name).toUpperCase())); box.append(t); tags.push({ el: t, s, k }); }
    }
    gPins.innerHTML = out;
    if (ready) placeTags();
  };

  // One frame loop: an animation (fly, zoom or glide) moves cx, cy, span; every frame sets the view and adds tiles.
  const tick = now => {
    raf = 0;
    if (anim && anim.step(now)) anim = null;
    view(); drawTiles();
    if (anim) kick();
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const fly = ([tx, ty, ts]) => {                                                       // to a place, zooming out on the way if far
    const path = flyPath([cx, cy, span], [tx, ty, clampSpan(ts)]), dur = Math.min(1200, Math.max(380, Math.abs(path.S) * 520)), t0 = performance.now();
    anim = { step: now => { const t = Math.min(1, (now - t0) / dur); [cx, cy, span] = path.at(easeInOut(t)); return t >= 1; } };
    kick();
  };
  const zoomAt = (f, ox, oy, dur) => {                                                  // ox, oy: pointer offset from the box centre in px
    const goal = clampSpan((anim && anim.goal || span) * f), s0 = span, w = W(), ax = cx + ox * s0 / w, ay = cy + oy * s0 / w, t0 = performance.now();
    anim = { goal, step: now => { const t = Math.min(1, (now - t0) / dur); span = s0 * (goal / s0) ** easeOut(t); cx = ax - ox * span / w; cy = ay - oy * span / w; return t >= 1; } };
    kick();
  };
  const offset = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };

  const drawRoute = () => {
    const pts = mine.map(([, s]) => s.lng + ',' + -s.lat).join(' '), line = (c, w) => `<polyline points="${pts}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
    gRoute.innerHTML = opts.route && mine.length > 1 ? line('rgba(18,19,23,.55)', 5.5) + line('#ff4fa3', 2.5) : '';   // the way round, stop to stop
  };
  drawRoute(); drawPins();
  new ResizeObserver(() => {                                                          // first real size: fit the item's shops
    if (!ready && box.clientWidth) { ready = true; [cx, cy, span] = fitOf(mine); }
    if (ready) kick();
  }).observe(box);

  zoom.children[0].onclick = () => zoomAt(1 / 1.6, 0, 0, 320); zoom.children[1].onclick = () => zoomAt(1.6, 0, 0, 320);
  const allBtn = el('button', 'all', opts.route ? 'Show whole trip' : 'Show all shops'); allBtn.onclick = () => onPick(null);
  const hint = el('div', 'hint', `Use ${MAC ? '⌘' : 'Ctrl'} + scroll to zoom the map`);
  box.append(zoom, allBtn, hint);

  let drag = null, hintTimer;
  box.addEventListener('pointerdown', e => {
    if (e.target.closest('.zoom, .all')) return;
    e.preventDefault();                                                                 // no text selection while dragging
    anim = null;                                                                        // grabbing the map stops any movement
    drag = { x: e.clientX, y: e.clientY, cx, cy, moved: false, pin: e.target.closest('.pin')?.dataset.id, trail: [[performance.now(), e.clientX, e.clientY]] };
    box.setPointerCapture(e.pointerId);
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    const k = span / W(); cx = drag.cx - dx * k; cy = drag.cy - dy * k;
    const now = performance.now(); drag.trail.push([now, e.clientX, e.clientY]); while (drag.trail.length > 2 && now - drag.trail[0][0] > 90) drag.trail.shift();
    kick();
  });
  box.addEventListener('pointercancel', () => { drag = null; kick(); });             // phone: a vertical swipe is handed to the page
  box.addEventListener('pointerup', e => {
    if (!drag) return; const d = drag; drag = null;
    if (!d.moved) { if (d.pin) onPick(d.pin); return; }
    const now = performance.now(), [t0, x0, y0] = d.trail[0], dt = now - t0;          // let go while moving: glide on and slow down
    if (dt <= 0 || dt > 120) return;
    let vx = (e.clientX - x0) / dt, vy = (e.clientY - y0) / dt, last = now;            // px per ms
    if (Math.hypot(vx, vy) < .25) return;
    anim = { step: t => { const s = t - last; last = t; const k = span / W(); cx -= vx * s * k; cy -= vy * s * k; const f = Math.exp(-s / 250); vx *= f; vy *= f; return Math.hypot(vx, vy) < .015; } };
    kick();
  });
  box.addEventListener('wheel', e => {
    if (!(e.ctrlKey || e.metaKey)) { hint.classList.add('show'); clearTimeout(hintTimer); hintTimer = setTimeout(() => hint.classList.remove('show'), 1100); return; }
    e.preventDefault();
    const dy = Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1)));   // mouse notches and pinch steps alike
    zoomAt(Math.exp(dy * .0032), ...offset(e), 220);
  }, { passive: false });
  box.addEventListener('dblclick', e => { if (e.target.closest('.zoom, .all')) return; e.preventDefault(); zoomAt(1 / 2, ...offset(e), 380); });
  gPins.addEventListener('pointerover', e => { const id = e.target.closest('.pin')?.dataset.id; if (id && id !== hover) { hover = id; drawPins(); onHover && onHover(id); } });
  gPins.addEventListener('pointerout', e => { if (e.target.closest('.pin') && !e.relatedTarget?.closest?.('.pin')) { hover = null; drawPins(); onHover && onHover(null); } });

  return {
    el: box,
    setFocus(id) { focus = id; box.classList.toggle('focused', !!id); drawPins(); if (ready) fly(id ? [shops.stores[id].lng, -shops.stores[id].lat, 12] : fitOf(mine)); },
    setHover(id) { if (id !== hover) { hover = id; drawPins(); } },
    setStores(ids) { mine = pairs(ids); focus = hover = null; box.classList.remove('focused'); drawRoute(); drawPins(); if (ready) fly(fitOf(mine)); },
  };
}

function openDetail(j) {
  state.detail = j.job;
  const e = j.shop, d = $('detail');
  d.innerHTML = `<button class="back">${BACK}Back</button>
    <div class="dhero"><div class="thumb"><img src="${j.thumb}"${j.ready && j.slot === 'hair' ? ' class="bust"' : ''} alt=""></div>
      <div><h3>${esc(j.base)}</h3><div class="sub">${esc(j.colour)}${j.colour ? ' · ' : ''}${esc(j.kind)}</div>${e.style ? `<div class="styles" title="From the shops that sell it">${e.style.map(s => `<span>${s}</span>`).join('')}</div>` : ''}
      <div class="price">${priceText(j) || '<small>No price listed</small>'}${e.price && e.price.length > 1 ? '<small>range</small>' : ''}</div></div>
      <button class="btn" id="dwear"></button></div>
    <div class="where" id="where"></div>`;
  d.querySelector('.back').onclick = closeDetail;
  const btn = $('dwear');
  const setBtn = () => { const worn = state.worn[state.who][j.slot] === j.job; btn.className = 'btn ' + (worn ? 'ghost' : 'primary'); btn.disabled = !j.ready; btn.textContent = !j.ready ? 'Coming soon' : worn ? 'Take off' : 'Wear it'; };
  btn.onclick = async () => { await wear(j); setBtn(); }; setBtn();

  const where = $('where');
  if (!(e.stores && e.stores.length)) {
    where.classList.add('note-only');
    where.append(el('h4', null, 'How to get it'), el('div', 'note', esc((e.obtain ? e.obtain.detail : (e.acq || []).join(', ')) || 'Not sold in shops.')));
  } else {
    const rows = [], list = el('div', 'shops');
    let focused = null;
    const pick = id => {
      focused = id; map.setFocus(id);
      rows.forEach(r => r.classList.toggle('on', r.dataset.id === id));
      if (id) rows.find(r => r.dataset.id === id)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const names = branchNames(e.stores);
    const map = shopMap(e.stores, id => pick(id === focused ? null : id), id => rows.forEach(r => r.classList.toggle('hl', r.dataset.id === id)), { names });
    for (const id of e.stores) {
      const st = shops.stores[id]; if (!st) continue;
      const r = el('button', 'shop', `${shopIcon(st.cat)}<span><span class="nm">${esc(names[id].toUpperCase())}</span><br><span class="sub">${st.area && !st.name.toLowerCase().includes(st.area.toLowerCase()) ? esc(st.area) + ' · ' : ''}${esc(st.cat)}</span></span>`);
      r.dataset.id = id;
      r.onclick = () => pick(id === focused ? null : id);
      r.onmouseenter = () => map.setHover(id); r.onmouseleave = () => map.setHover(null);
      rows.push(r); list.append(r);
    }
    where.append(el('h4', null, `Sold at ${rows.length === 1 ? '1 shop' : rows.length + ' shops'}`), map.el, list);
  }
  $('panel').classList.add('detail-open');
  if (d.getBoundingClientRect().top < stickyBottom()) d.scrollIntoView({ block: 'start' });   // phone: the page scrolls, start at the top of the details
}
function closeDetail() { state.detail = null; $('panel').classList.remove('detail-open'); }
