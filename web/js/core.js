// Fit for Two: Constants, state and small helpers shared by every part of the builder.
// Plain scripts sharing one global scope, loaded in order by index.html.

// The page is served from the repository root: layers and figures come from the layer factory (pipeline/),
// item renders, map tiles and shop icons from assets/ (local only, not in the repository).
const DATA = '../pipeline/';      // the layer factory: finished layers, display figures, job list (served from the repo root)
const ITEMS = '../assets/items/';  // item renders and the catalogue (local only, not in the repository)
const HAIR = '../assets/hair/';    // hair pictures and their catalogue (local only, not in the repository)
const NOCACHE = { cache: 'no-store' };    // job list, finished-layer list and colour factors are always fetched fresh
const layerSrc = j => DATA + j.layer + '?v=' + j.v;   // a layer is fetched again only when Codex has changed it (version from out/manifest.json)

// Where each item is worn (one item per slot), its browse group and kind come from slots.json, made for the whole
// catalogue by scripts/classify_items.py. An item's `excl` lists the slots it takes over (a dress: top and bottom).
const DRAW = ['socks', 'feet', 'bottom', 'wrist', 'top', 'onepiece', 'outfit', 'shirt', 'layer', 'neck', 'outer', 'hair', 'mask', 'ears', 'eyes', 'head'];   // back to front; watches and bracelets under sleeves; a shirt under a hoodie or sweater, or over it when worn open (stage.js); hair over clothes, under hats
const WEAR_ORDER = ['head', 'hair', 'eyes', 'mask', 'ears', 'neck', 'outer', 'layer', 'shirt', 'top', 'onepiece', 'outfit', 'wrist', 'bottom', 'socks', 'feet'];   // "Wearing" chips, head down
const GROUPS = ['Tops', 'Shirts & hoodies', 'Jackets', 'Dresses & one-pieces', 'Outfits', 'Bottoms', 'Shoes', 'Hair', 'Hats', 'Glasses', 'Masks', 'Jewellery'];
const FEET = ['feet', 'socks'];   // slots that cover the feet
// Row (of 1536) where each figure's foot starts. While footwear is worn the figure is hidden below it:
// footwear layers carry their own feet, and the stage colour matches the figure's backdrop.
const ANKLE = { jason: 1400, lucia: 1420 };
// With a hairstyle on, the figure under it is the short-hair base (display/<who>_buzz.png, the game's Buzz Cut), so none
// of the figure's own hair shows under a shorter style; the hairstyles were made on that same figure.
const figureSrc = (who, worn) => DATA + 'display/' + who + (worn.hair ? '_buzz' : '') + '.png';
// Face centre and size in each display figure, for the round pictures on the tabs.
const FACE = { jason: { x: 507, y: 246, d: 150 }, lucia: { x: 503, y: 262, d: 165 } };

function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.length > 1);
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

const state = { who: 'jason', worn: { jason: {}, lucia: {} }, shadow: false, together: true, cat: 'all', kind: 'all', q: '', detail: null, list: null, looks: false,
                sort: 'rec', maxPrice: 0, shop: '', style: '' };

// Real heights in the Together view. Each figure's height in its canvas is taken from eye level to the floor
// (eye height is about 93.6% of a person's height, which leaves hair out); the tallest stays at full size and the
// others are scaled down around their feet and stood on the same floor line.
const BODY = { jason: { inches: 73, eyes: 241, floor: 1497 }, lucia: { inches: 63, eyes: 265, floor: 1508 } };   // 6'1", 5'3"
const tall = Object.keys(BODY).reduce((a, b) => BODY[a].inches >= BODY[b].inches ? a : b);
const pxPerInch = (BODY[tall].floor - BODY[tall].eyes) / 0.936 / BODY[tall].inches;
function heightTransform(who) {
  const b = BODY[who], scale = b.inches * pxPerInch / ((b.floor - b.eyes) / 0.936);
  const lift = (BODY[tall].floor - b.floor) / 1536 * 100;
  return { transform: `translateY(${lift.toFixed(3)}%) scale(${scale.toFixed(4)})`, origin: `50% ${(b.floor / 1536 * 100).toFixed(3)}%` };
}

let jobs = [];
let tone = {};   // job -> [r, g, b] factors that bring a footwear layer's kept feet to the figure's skin (out/tone.json)
let shops = { stores: {}, items: {} };   // price and where to get each item (shops.json, built by scripts/build_shops.py)

// --u is set from the stage height so the shadow looks the same at any size (1px at 594px tall).
const EDGE = 'drop-shadow(0 0 calc(var(--u,1px) * 1.5) rgba(0,0,0,.5))';               // shades skin just outside the clothing
const DROP = 'drop-shadow(0 calc(var(--u,1px) * 2) calc(var(--u,1px) * 4) rgba(0,0,0,.28))';   // soft depth
function layerFilter(j, slot) {
  const f = [];
  if (tone[j.job]) f.push(`url(#tone-${j.job})`);   // footwear feet brought to the figure's skin tone, always
  if (state.shadow) f.push(FEET.includes(slot) ? DROP : EDGE + ' ' + DROP);   // no tight edge on footwear: it would draw a line across the ankle
  return f.join(' ') || 'none';
}

function cardPic(j) {                                                   // finished items: their own cut-out (card thumbnail); others: the render
  return `<img src="${j.ready ? j.cut : j.render}"${j.ready && j.slot === 'hair' ? ' class="bust"' : ''} alt="" loading="lazy" decoding="async">`;   // a hair card is a bust
}

const $ = id => document.getElementById(id);
const stickyBottom = () => { const sc = document.querySelector('.stagecol'); return sc && getComputedStyle(sc).position === 'sticky' ? sc.getBoundingClientRect().bottom : 0; };   // phone: the stage stays on top
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const splitName = name => { const [base, colour] = name.split(/ \((.*)\)$/); return { base, colour: colour || '' }; };
const money = n => '$' + n.toLocaleString('en-US');
const priceText = j => j.shop.price ? j.shop.price.map(money).join('–') : '';
const INFO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="8" cy="8" r="6.3"/><path d="M8 7.2v4"/><circle cx="8" cy="4.9" r=".6" fill="currentColor"/></svg>';
const BACK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg>';
