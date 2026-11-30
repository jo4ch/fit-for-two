// Fit for Two: The stage: figures and their layers, crossfades between outfits, the Both/One animation.
// Plain scripts sharing one global scope, loaded in order by index.html.

// One figure with what they wear. In the Together view it is cropped to its middle, scaled to its real height,
// and clicking it picks who the panel dresses.
function figureBox(who, crop) {
  const worn = state.worn[who], box = el('div', 'fig' + (crop ? ' crop' : '') + (crop && who === state.who ? ' active' : '')), body = el('div', 'body');
  box.append(body);
  if (crop) { const t = heightTransform(who); body.style.transform = t.transform; body.style.transformOrigin = t.origin; }
  const limbWear = Object.keys(LIMBS).filter(s => worn[s]).map(s => [jobs.find(o => o.job === worn[s]), LIMBS[s]]).filter(p => p[0]);   // the figure: arms and legs under clothes
  const hat = worn.head && jobs.find(o => o.job === worn.head); if (hat && COVERS_HAIR(hat)) limbWear.push([hat, 'hair']);           // and hair under a hat
  if (worn.hair) limbWear.push('backdrop');                            // the short-hair base's grey is a shade off the stage's: keyed out
  body.append(coveredLayer(figureSrc(who, worn), limbWear, who, null, true,   // the figure itself
    FEET.some(s => worn[s]) ? `inset(0 0 ${((1536 - ANKLE[who]) / 1536 * 100).toFixed(2)}% 0)` : null));
  // A shirt goes under a hoodie or sweater, or over it when the shirt is worn open (read from its layer; the stage is
  // drawn again once that is known). The one on top covers the other.
  const shirt = worn.shirt && worn.layer && jobs.find(o => o.job === worn.shirt);
  if (shirt && !(shirt.job in openCache)) isOpen(shirt).then(open => { if (open) renderStage(); });
  const shirtOver = !!(shirt && openCache[shirt.job]);
  const order = shirtOver ? DRAW.flatMap(s => s === 'shirt' ? [] : s === 'layer' ? ['layer', 'shirt'] : [s]) : DRAW;
  const covers = (c, s) => shirtOver && c === 'layer' && s === 'shirt' ? false : shirtOver && c === 'shirt' && s === 'layer' ? true : (COVERS[c] || []).includes(s);
  for (const s of order) {
    const j = jobs.find(j => j.job === worn[s]); if (!j) continue;
    const coverers = Object.keys(COVERS).filter(c => covers(c, s) && worn[c]).map(c => jobs.find(o => o.job === worn[c])).filter(Boolean);
    if (UNDER_FACE.includes(s)) coverers.push('face');                  // the face stays in front of hoods and collars
    if (s === 'hair' && hat && COVERS_HAIR(hat)) coverers.push([hat, 'hair']);   // a hairstyle goes up inside a hat, like the figure's own hair
    const layer = coveredLayer(layerSrc(j), coverers, who, layerFilter(j, s)); layer.dataset.job = j.job; body.append(layer);
  }
  box.dataset.who = who;
  if (crop) {
    box.append(el('div', 'name', `<span>${who}</span>`)); box.dataset.who = who;
    box.onclick = () => pick(who);
  }
  return box;
}

// The new outfit is built in a hidden frame over the old one and faded in only when every layer is final, so a change
// never shows a layer before it is cut or while it loads. A newer change drops a frame that is not ready yet.
// Switching Both / One changes the stage's shape: the stage eases to its new size while the old picture, kept at its own
// size and centred, fades out and the new one, already at its final size, fades in, so nothing is stretched on the way.
let stageToken = 0, morphEnd = null;
const MORPH_MS = 340, CALM = matchMedia('(prefers-reduced-motion: reduce)');
function pin(f, r) { Object.assign(f.style, { inset: 'auto', left: '50%', top: '50%', width: r.width + 'px', height: r.height + 'px', transform: 'translate(-50%, -50%)' }); }
function morphStage(stage, frame, old, together) {
  if (morphEnd) morphEnd();                                            // a switch during a switch: finish the first at once
  const r0 = stage.getBoundingClientRect();
  stage.classList.toggle('together', together);
  const r1 = stage.getBoundingClientRect();
  stage.style.setProperty('--u', (r1.height / 594).toFixed(3) + 'px');
  if (CALM.matches || !old.length) { frame.classList.add('now', 'in'); old.forEach(f => f.remove()); return; }   // first picture, or reduced motion: no animation
  old.forEach(f => { pin(f, r0); f.classList.add('leaving'); });
  pin(frame, r1); frame.classList.add('arriving');
  Object.assign(stage.style, { width: r0.width + 'px', height: r0.height + 'px' });
  void stage.offsetWidth;                                              // start the size change from the old size
  stage.classList.add('morphing');
  Object.assign(stage.style, { width: r1.width + 'px', height: r1.height + 'px' });
  requestAnimationFrame(() => frame.classList.add('in'));
  const t = setTimeout(() => morphEnd && morphEnd(), MORPH_MS + 40);
  morphEnd = () => {
    clearTimeout(t); morphEnd = null;
    stage.classList.remove('morphing'); stage.style.width = stage.style.height = '';
    old.forEach(f => f.remove());
    frame.classList.remove('arriving'); frame.classList.add('now'); frame.removeAttribute('style');
  };
}
function showStage(stage, figs, together) {
  const frame = el('div', 'frame'), token = ++stageToken, old = [...stage.querySelectorAll('.frame')];
  const relayout = stage.classList.contains('together') !== together;
  frame.append(...figs); stage.append(frame);
  Promise.all([...frame.querySelectorAll('img, canvas')].map(e => e._ready)).then(() => {
    if (token !== stageToken) { frame.remove(); return; }
    stage.querySelector('.stage-load')?.remove();
    if (relayout) { morphStage(stage, frame, old, together); return; }
    requestAnimationFrame(() => {
      frame.classList.add('in');
      old.forEach(f => { f.classList.add('out'); setTimeout(() => f.remove(), 260); });
    });
  });
}
