// Fit for Two: Share: a link that rebuilds both outfits, and a picture of the stage.
// Plain scripts sharing one global scope, loaded in order by index.html.

// ---------- Share: a link that rebuilds both outfits, and a picture of the stage ----------
const idOf = job => jobs.find(j => j.job === job)?.item_id;
function outfitFromIds(who, ids) {                                       // item ids (stable) to an outfit, finished items only
  let w = {};
  for (const id of ids) { const j = jobs.find(j => j.character === who && j.item_id === id && j.ready); if (j) w = applyWear(w, j, true); }
  return w;
}
const idsOf = who => Object.values(state.worn[who]).map(idOf).filter(Boolean);
function lookLink() {
  const parts = [['j', 'jason'], ['l', 'lucia']].map(([k, w]) => idsOf(w).length ? k + ':' + idsOf(w).join('.') : '').filter(Boolean);
  return location.origin + location.pathname + (parts.length ? '#look=' + parts.join('~') : '');
}
function openSharedLook() {                                              // #look=j:id.id~l:id.id
  const m = location.hash.match(/^#look=(.+)$/); if (!m) return false;
  const before = { jason: { ...state.worn.jason }, lucia: { ...state.worn.lucia } };
  for (const part of m[1].split('~')) {
    const [k, ids = ''] = part.split(':'), who = k === 'j' ? 'jason' : k === 'l' ? 'lucia' : null;
    if (who) state.worn[who] = outfitFromIds(who, ids.split('.').filter(Boolean));
  }
  history.replaceState(null, '', location.pathname + location.search);
  return () => toast('Opened a shared look', () => { state.worn = before; render(); });
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const t = el('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
}

// The picture: the stage as it is (both figures at their real heights, or one), drawn from the finished layers on
// screen, with a strip under it: the name of the site, each character's item count and cost, and the total.
async function stagePicture(withFooter = true) {
  const frames = [...$('stage').querySelectorAll('.frame')].filter(f => !f.classList.contains('leaving')).reverse();   // newest first
  const frame = frames.find(f => f.classList.contains('in')) || frames[0];
  const figs = frame ? [...frame.querySelectorAll('.fig')] : [];
  const together = figs.length > 1 || state.together, colW = together ? 624 : 1024, x0 = together ? 200 : 0, H = 1536, foot = withFooter ? 170 : 0;
  const c = document.createElement('canvas'); c.width = colW * Math.max(1, figs.length); c.height = H + foot;
  const x = c.getContext('2d'); x.fillStyle = '#737373'; x.fillRect(0, 0, c.width, H);
  figs.forEach((fig, i) => {
    const who = fig.dataset.who, b = BODY[who];
    x.save(); x.beginPath(); x.rect(i * colW, 0, colW, H); x.clip(); x.translate(i * colW - x0, 0);
    if (together) { const s = b.inches * pxPerInch / ((b.floor - b.eyes) / 0.936); x.translate(0, BODY[tall].floor - b.floor); x.translate(512, b.floor); x.scale(s, s); x.translate(-512, -b.floor); }
    for (const e of fig.querySelectorAll('.body > img, .body > canvas')) {
      let src = e;
      const t = e.dataset.job && tone[e.dataset.job];
      if (t) {                                                             // footwear: the same colour factor the page applies
        const tc = document.createElement('canvas'); tc.width = 1024; tc.height = 1536; const tx = tc.getContext('2d'); tx.drawImage(e, 0, 0, 1024, 1536);
        const d = tx.getImageData(0, 0, 1024, 1536); for (let k = 0; k < d.data.length; k += 4) { d.data[k] *= t[0]; d.data[k + 1] *= t[1]; d.data[k + 2] *= t[2]; }
        tx.putImageData(d, 0, 0); src = tc;
      }
      const clip = (e.style.clipPath || '').match(/inset\(0(?:px)? 0(?:px)? ([\d.]+)%/);
      x.save(); if (clip) { x.beginPath(); x.rect(0, 0, 1024, H * (1 - clip[1] / 100)); x.clip(); }
      x.drawImage(src, 0, 0, 1024, 1536); x.restore();
    }
    x.restore();
  });
  if (foot) {
    x.fillStyle = '#121317'; x.fillRect(0, H, c.width, foot);
    x.textBaseline = 'middle'; x.font = '800 44px ui-sans-serif, system-ui, sans-serif'; x.fillStyle = '#eef0f3';
    x.fillText('Fit for', 40, H + foot / 2); const w1 = x.measureText('Fit for ').width; x.fillStyle = '#ff4fa3'; x.fillText('Two', 40 + w1, H + foot / 2);
    const lines = figs.map(f => f.dataset.who).map(w => { const items = Object.entries(state.worn[w]).filter(([s]) => s !== 'hair').map(([, id]) => jobs.find(j => j.job === id)).filter(Boolean);
      const cost = items.reduce((a, j) => a + (j.shop.price ? j.shop.price[0] : 0), 0); return [Name(w), items.length, cost]; });
    x.textAlign = 'right'; x.font = '600 30px ui-sans-serif, system-ui, sans-serif';
    lines.forEach(([n, k, cost], i) => { x.fillStyle = '#c3c7ce'; x.fillText(`${n}: ${k} item${k === 1 ? '' : 's'}, ${money(cost)}`, c.width - 40, H + 48 + i * 40); });
    if (lines.length > 1) { x.fillStyle = '#eef0f3'; x.font = '700 30px ui-sans-serif, system-ui, sans-serif'; x.fillText('Total ' + money(lines.reduce((a, l) => a + l[2], 0)), c.width - 40, H + 48 + 2 * 40); }
    x.textAlign = 'left';
  }
  return c;
}
async function shareAction(act) {
  $('sharemenu').hidden = true; $('sharebtn').setAttribute('aria-expanded', false);
  if (act === 'link') { await copyText(lookLink()); toast('Link copied: it opens both outfits'); return; }
  const c = await stagePicture(), blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], 'fit-for-two-look.png', { type: 'image/png' });
  if (act === 'native' && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Fit for Two', url: lookLink() }); } catch (e) {} return; }
  const a = el('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Picture saved');
}
