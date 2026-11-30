// Fit for Two: Cover masks: hide what a garment covers (under-layers, arms, legs, hips, hair) on screen.
// Plain scripts sharing one global scope, loaded in order by index.html.

// ---------- Covered under-layers and limbs ----------
// Each layer was made on the bare figure, so a T-shirt sleeve can be a little wider than the jacket sleeve over it, or the
// figure's arm or leg can sit a little outside a sleeve or trouser leg. On screen only (no picture is changed):
// - A garment with sleeves hides what is under it (layers below, and the figure) beyond the outer edge of a sleeve and in
//   the gap between a sleeve and the body, while a sleeve carries on 30 px further down on that side (arms and long sleeves
//   coming out of a short sleeve are left alone) and the body side carries on 12 px (a slanted hem a longer top hangs from).
//   Layers under it also lose 6 px beyond its other side edges; the figure loses 6 px beyond the shoulders of a sleeved garment.
//   Never in the front opening (a gap at the body's centre line) and never below the hem. A garment has a sleeve on a side
//   only if it reaches past the body's side within 120 px below the armpit: a hem that flares past the hip is not a sleeve.
//   A sleeve lying against the body (a sweater's: covering most of the arm's width) counts as carrying on, so what is under
//   it is cut above the armpit too.
// - Limbs: where a garment covers most (60%) of one of the figure's arms or legs in a row, and still does 16 px lower,
//   the part of that arm or leg outside the garment's edges is hidden. Gaps inside the garment (a slit, mesh) stay.
//   Bottoms, one-pieces and outfits do the same for the hips (the body run from the waistband to the crotch, at 85%).
// - Hair: with a cap, hat or beanie on, the figure's hair above the hat and beside its crown, down to its band or brim,
//   is hidden, so a hat that sits down on the head (the dressing prompt asks for that) does not show the hair it presses.
// - Face: tops, layers, jackets, one-pieces, outfits and chains never draw over the lower half of the face (nose down:
//   cheeks, jaw, chin), so a hood or collar made on a head drawn a little lower stays behind the jaw. The face comes from
//   display/<who>_face.png, the figure with its face painted flat green in ChatGPT (never shown). The upper half is left
//   alone so a cap that comes with an outfit keeps its brim.
// - Backdrop: the short-hair base (worn under a hairstyle) has its flat grey, reached from the canvas edge, cut away, since
//   it came out a few levels darker than the stage colour the display figures match.
// Arms, legs and the body's sides come from the display figure, backdrop keyed: below the armpits the arms stand apart,
// above them the body's side is carried up; the crotch is the first row with a gap right at the centre line, and below it
// the legs are the runs either side of that line.
const COVERS = { outer: ['layer', 'shirt', 'top', 'onepiece', 'outfit', 'wrist'], layer: ['shirt', 'top', 'onepiece', 'wrist'], shirt: ['top', 'onepiece', 'wrist'], top: ['wrist'], onepiece: ['wrist'], outfit: ['wrist'] };   // what a garment in this slot covers (a long sleeve covers a watch); an open shirt over a hoodie swaps the two (stage.js)
const LIMBS = { top: 'arm', shirt: 'arm', layer: 'arm', outer: 'arm', onepiece: 'arm leg', outfit: 'arm leg', bottom: 'leg' };   // what each slot can cover on the figure
const COVERS_HAIR = j => ['Caps', 'Hats', 'Beanies'].includes(j.kind) && !/\bvisor\b|headband/i.test(j.name);   // headwear the hair goes up inside (not visors, headbands, scarves)
const UNDER_FACE = ['top', 'shirt', 'layer', 'outer', 'onepiece', 'outfit', 'neck'];   // slots that stay behind the face
const BODY_CX = { jason: 516, lucia: 512 };                              // body centre line in the 1024 px canvas (measured)
const COVER_ON = new URLSearchParams(location.search).get('cover') !== '0';   // ?cover=0 shows layers uncut, to compare
const imgCache = {}, coverCache = {}, profCache = {}, faceCache = {}, bgCache = {}, openCache = {};
const loadImg = src => imgCache[src] || (imgCache[src] = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }));
const pixelsOf = im => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
function runsIn(on, W, y, minrun) {                                     // [start, end) runs of set pixels in row y
  const out = []; let s = -1;
  for (let x = 0, i = y * W; x <= W; x++, i++) {
    const v = x < W && on[i];
    if (v && s < 0) s = x; else if (!v && s >= 0) { if (x - s >= minrun) out.push([s, x]); s = -1; }
  }
  return out;
}
function bodyProfile(who) {                                             // per row: the body's sides, arm and leg spans
  return profCache[who] || (profCache[who] = loadImg(DATA + 'display/' + who + '.png').then(im => {
    const { data: d, width: W, height: H } = pixelsOf(im), cx = BODY_CX[who], b = (20 * W + 20) * 4, on = new Uint8Array(W * H);
    for (let i = 0, p = 0; i < W * H; i++, p += 4) on[i] = Math.abs(d[p] - d[b]) + Math.abs(d[p + 1] - d[b + 1]) + Math.abs(d[p + 2] - d[b + 2]) > 40;
    const L = new Float32Array(H).fill(Infinity), R = new Float32Array(H).fill(Infinity), sep = new Uint8Array(H);
    const span = () => new Int32Array(H * 2).fill(-1), armL = span(), armR = span(), legL = span(), legR = span(), torso = span();
    let crotch = -1;
    for (let y = 0; y < H; y++) {
      const rs = runsIn(on, W, y, 3), t = rs.find(r => r[0] <= cx + 10 && r[1] >= cx - 10);
      if (crotch < 0 && y > 700 && rs.length && !rs.some(r => r[0] <= cx && cx < r[1])) crotch = y;   // first row with a gap right at the centre line
      if (t && crotch < 0) { torso[y * 2] = t[0]; torso[y * 2 + 1] = t[1]; }                         // the body run above the crotch (hips)
      if (t) {
        const [tl, tr] = t, left = rs.filter(r => r[1] < tl && r[1] - r[0] >= 20), right = rs.filter(r => r[0] > tr && r[1] - r[0] >= 20);
        if (tr - tl > 150 && left.length && right.length) {
          sep[y] = 1; L[y] = cx - tl; R[y] = tr - cx;
          armL[y * 2] = Math.min(...left.map(r => r[0])); armL[y * 2 + 1] = Math.max(...left.map(r => r[1]));
          armR[y * 2] = Math.min(...right.map(r => r[0])); armR[y * 2 + 1] = Math.max(...right.map(r => r[1]));
        }
      }
      if (crotch >= 0 && y >= crotch) {
        const l = rs.filter(r => r[1] <= cx + 5).pop(), r = rs.find(r => r[0] >= cx - 5);
        if (l) { legL[y * 2] = l[0]; legL[y * 2 + 1] = l[1]; }
        if (r) { legR[y * 2] = r[0]; legR[y * 2 + 1] = r[1]; }
      }
    }
    let top = sep.indexOf(1); const bot = sep.lastIndexOf(1);
    if (top >= 0) { for (let y = 0; y < top; y++) { L[y] = L[top]; R[y] = R[top]; } for (let y = top + 1; y <= bot; y++) if (!sep[y]) { L[y] = L[y - 1]; R[y] = R[y - 1]; } }
    else top = H;
    return { L, R, top, armL, armR, legL, legR, torso, W, H };
  }));
}
// Worn open: the garment is see-through down the body's centre line for most of its height (an open shirt, cardigan or
// jacket), read once from its layer. An open shirt goes over a hoodie or sweater, and open pieces can go over a dress.
function isOpen(j) {
  if (j.job in openCache) return Promise.resolve(openCache[j.job]);
  return loadImg(layerSrc(j)).then(im => {
    const { data: d, width: W, height: H } = pixelsOf(im), cx = Math.round(BODY_CX[j.character] * W / 1024);
    let y0 = -1, y1 = -1;
    for (let y = 0; y < H; y++) { let any = false; for (let x = 0, i = y * W * 4 + 3; x < W; x++, i += 4) if (d[i] > 100) { any = true; break; }
      if (any) { if (y0 < 0) y0 = y; y1 = y; } }
    if (y0 < 0) return (openCache[j.job] = false);
    const a = Math.round(y0 + .25 * (y1 - y0)), b = Math.round(y0 + .75 * (y1 - y0)); let gap = 0;
    for (let y = a; y < b; y++) { let solid = false; for (let x = cx - 4; x <= cx + 4; x++) if (d[(y * W + x) * 4 + 3] > 100) { solid = true; break; } if (!solid) gap++; }
    return (openCache[j.job] = gap > .3 * (b - a));
  }).catch(() => (openCache[j.job] = false));
}
function fromEdge(pass, W, H) {                                         // pixels the canvas edge reaches through pass pixels only
  const seen = new Uint8Array(W * H), stack = new Int32Array(W * H); let n = 0;
  const push = i => { if (pass[i] && !seen[i]) { seen[i] = 1; stack[n++] = i; } };
  for (let i = 0; i < W; i++) { push(i); push((H - 1) * W + i); }
  for (let y = 0; y < H; y++) { push(y * W); push(y * W + W - 1); }
  while (n) { const i = stack[--n], xx = i % W; if (xx > 0) push(i - 1); if (xx < W - 1) push(i + 1); if (i >= W) push(i - W); if (i < W * (H - 1)) push(i + W); }
  return seen;
}
function backdropMask(src) {                                            // canvas, opaque over the flat backdrop around the figure
  return bgCache[src] || (bgCache[src] = loadImg(src).then(im => {
    const { data: d, width: W, height: H } = pixelsOf(im), n = W * H, corner = [0, W - 1, n - W, n - 1];
    const ref = [0, 1, 2].map(k => corner.reduce((t, i) => t + d[i * 4 + k], 0) / 4), flat = new Uint8Array(n);
    for (let i = 0, p = 0; i < n; i++, p += 4) flat[i] = Math.abs(d[p] - ref[0]) <= 12 && Math.abs(d[p + 1] - ref[1]) <= 12 && Math.abs(d[p + 2] - ref[2]) <= 12;
    const bg = fromEdge(flat, W, H), c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), out = x.createImageData(W, H);
    for (let i = 0; i < n; i++) if (bg[i]) out.data[i * 4 + 3] = 255;
    x.putImageData(out, 0, 0);
    return c;
  }).catch(() => null));
}
function faceMask(who) {                                                // canvas, opaque over the lower half of the face (null without a mask file)
  return faceCache[who] || (faceCache[who] = loadImg(DATA + 'display/' + who + '_face.png').then(im => {
    const { data: d, width: W, height: H } = pixelsOf(im), green = new Uint8Array(W * H);
    let y0 = H, y1 = -1;
    for (let i = 0, p = 0; i < W * H; i++, p += 4) if (d[p + 1] - Math.max(d[p], d[p + 2]) > 100) { green[i] = 1; const y = (i / W) | 0; if (y < y0) y0 = y; y1 = y; }
    if (y1 < 0) return null;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), out = x.createImageData(W, H), mid = (y0 + y1) >> 1;
    const outside = fromEdge(green.map(g => 1 - g), W, H);              // what the canvas edge reaches without crossing green
    for (let i = mid * W; i < (y1 + 1) * W; i++) if (!outside[i]) out.data[i * 4 + 3] = 255;   // the face and the holes inside it (eyes, lips, strands left unpainted)
    x.putImageData(out, 0, 0);
    return c;
  }).catch(() => null));
}
function coverMask(j, who, body, limbs = '') {                          // canvas, opaque where what lies under garment j is hidden
  const key = who + ':' + j.job + (body ? ':figure:' + limbs : '');
  return coverCache[key] || (coverCache[key] = Promise.all([loadImg(layerSrc(j)), bodyProfile(who)]).then(([im, P]) => {
    const { data: d, width: W, height: H } = pixelsOf(im), cx = BODY_CX[who], { L, R, top } = P;
    const GROW = 6, BAND = 30, BELOW = 12, SLEEVE = 30, SLEEVE_REACH = 120, COV = .6, HIP_COV = .85, COV_BELOW = 16;
    const on = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) on[i] = d[i * 4 + 3] > 100;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'), out = x.createImageData(W, H), m = out.data;
    const hide = (y, a, b) => { a = Math.max(0, a); b = Math.min(W, b); for (let i = (y * W + a) * 4 + 3, e = (y * W + b) * 4; i < e; i += 4) m[i] = 255; };
    const bodyOn = (y, a, k) => { const r = Math.min(H - 1, y + k) * W; for (let i = r + Math.max(0, a - 12), e = r + Math.min(W, a + 13); i < e; i++) if (on[i]) return true; return false; };
    const rows = []; for (let y = 0; y < H; y++) rows.push(runsIn(on, W, y, 3));
    const sideOf = (r, y) => { const c0 = (r[0] + r[1]) / 2; return c0 < cx - L[y] ? 'L' : c0 > cx + R[y] ? 'R' : null; };   // a sleeve below the armpits
    const armRowL = new Uint8Array(H), armRowR = new Uint8Array(H);
    for (let y = top; y < H; y++) for (const r of rows[y]) { const sd = sideOf(r, y); if (sd === 'L') armRowL[y] = 1; else if (sd === 'R') armRowR[y] = 1; }
    const reachL = new Uint8Array(H), reachR = new Uint8Array(H);   // rows below the armpits where the garment covers most of the figure's arm: a sleeve, lying against the body or not (a tank's side does not)
    const armCover = (sp, y) => { const s0 = sp[y * 2], s1 = sp[y * 2 + 1]; if (s0 < 0 || s1 - s0 < 6) return 0; let n = 0; for (let i = y * W + s0, e = y * W + s1; i < e; i++) n += on[i]; return n / (s1 - s0); };
    for (let y = top; y < H; y++) { if (armCover(P.armL, y) >= COV) reachL[y] = 1; if (armCover(P.armR, y) >= COV) reachR[y] = 1; }
    const near = a => a.subarray(top, top + SLEEVE_REACH).includes(1), hasL = near(armRowL) || near(reachL), hasR = near(armRowR) || near(reachR);   // a sleeve starts at the armpit; a hem flaring past the hip is not one
    const arm = (r, side, y) => y >= top ? sideOf(r, y) === side                                // above the armpits: a sleeved garment reaching past the body's side
      : side === 'L' ? hasL && r[0] < cx && r[0] < cx - L[y] : hasR && r[1] > cx && r[1] - 1 > cx + R[y];
    const sleeveOn = (side, y, k) => { const yy = Math.min(H - 1, y + k); return yy < top || (side === 'L' ? armRowL[yy] || reachL[yy] : armRowR[yy] || reachR[yy]) === 1; };
    for (let y = 0; y < H; y++) {
      const rs = rows[y]; if (!rs.length) continue;
      for (let k = 0; k < rs.length - 1; k++) {                         // gaps between runs
        const A = rs[k], B = rs[k + 1], a = A[1], b = B[0];
        if (a < cx + BAND && b > cx - BAND) continue;                   // the front opening
        const ok = b <= cx ? arm(A, 'L', y) && sleeveOn('L', y, SLEEVE) && bodyOn(y, b, BELOW)
                 : a >= cx ? arm(B, 'R', y) && sleeveOn('R', y, SLEEVE) && bodyOn(y, a - 1, BELOW) : false;
        if (ok) hide(y, a, b);
      }
      const A = rs[0], B = rs[rs.length - 1];
      if (A[0] < cx) {
        if (arm(A, 'L', y) && sleeveOn('L', y, SLEEVE)) hide(y, 0, A[0]);
        else if (!body || (y < top && hasL)) hide(y, A[0] - GROW, A[0]);
      }
      if (B[1] > cx) {
        if (arm(B, 'R', y) && sleeveOn('R', y, SLEEVE)) hide(y, B[1], W);
        else if (!body || (y < top && hasR)) hide(y, B[1], B[1] + GROW);
      }
    }
    if (body && limbs.includes('hair')) {                               // a hat: no hair above it, none beside its crown down to its band or brim
      const cnt = rows.map(rs => rs.reduce((n, r) => n + r[1] - r[0], 0)), topRow = cnt.findIndex(n => n > 0), most = Math.max(...cnt);
      if (topRow >= 0) {
        let wide = topRow; for (let y = topRow; y < H; y++) if (cnt[y] >= most * .9) wide = y;   // the band or brim: the last row nearly as full as the fullest
        for (let y = 0; y < topRow; y++) hide(y, 0, W);
        for (let y = topRow; y <= wide; y++) { const rs = rows[y]; if (!rs.length) { hide(y, 0, W); continue; } hide(y, 0, rs[0][0]); hide(y, rs[rs.length - 1][1], W); }
      }
    }
    if (body) {                                                         // limbs mostly inside the garment: the rest of them outside it goes
      const spans = [...(limbs.includes('arm') ? [[P.armL, COV], [P.armR, COV]] : []),
                     ...(limbs.includes('leg') ? [[P.legL, COV], [P.legR, COV], [P.torso, HIP_COV]] : [])];   // hips: waistband to crotch, stricter
      for (const [sp, cv] of spans) {
        const covered = y => {
          if (y >= H) return null; const s0 = sp[y * 2], s1 = sp[y * 2 + 1]; if (s0 < 0 || s1 - s0 < 6) return null;
          let n = 0, g0 = -1, g1 = -1;
          for (let i = y * W + s0, xx = s0; xx < s1; i++, xx++) if (on[i]) { n++; if (g0 < 0) g0 = xx; g1 = xx + 1; }
          return n / (s1 - s0) >= cv ? [g0, g1] : null;
        };
        for (let y = 0; y < H; y++) {
          const g = covered(y); if (!g || !covered(y + COV_BELOW)) continue;
          hide(y, sp[y * 2], g[0]); hide(y, g[1], sp[y * 2 + 1]);
        }
      }
    }
    x.putImageData(out, 0, 0);
    return c;
  }));
}
// A layer drawn with the parts covered by the given garments cut away (or the plain picture while that is worked out).
// One layer as it should finally look: the plain picture, or a canvas with the covered parts cut away. el._ready settles
// once it is final (decoded, or cut and drawn), so the stage can show the outfit only when every layer is done.
function coveredLayer(src, coverers, who, filter, body, clip) {   // coverers: jobs, 'face', 'backdrop', or [job, limbs] pairs
  const look = e => { if (filter) e.style.filter = filter; if (clip) e.style.clipPath = clip; return e; };
  if (!COVER_ON || !coverers.length) {
    const im = look(new Image()); im.alt = ''; im.src = src;
    im._ready = (im.decode ? im.decode() : loadImg(src)).catch(() => {});
    return im;
  }
  const c = look(document.createElement('canvas'));
  c._ready = Promise.all([loadImg(src), ...coverers.map(j => j === 'face' ? faceMask(who) : j === 'backdrop' ? backdropMask(src) : Array.isArray(j) ? coverMask(j[0], who, true, j[1]) : coverMask(j, who, body))]).then(([layer, ...masks]) => {
    c.width = layer.naturalWidth; c.height = layer.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(layer, 0, 0); x.globalCompositeOperation = 'destination-out';
    masks.forEach(mk => mk && x.drawImage(mk, 0, 0, c.width, c.height));
  }).catch(() => {});
  return c;
}
