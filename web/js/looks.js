// Fit for Two: Saved looks: both outfits under a name, kept in this browser.
// Plain scripts sharing one global scope, loaded in order by index.html.

// ---------- Saved looks: both outfits under a name, kept in this browser ----------
const LOOKS = 'fit-for-two-looks';
const getLooks = () => { try { return JSON.parse(localStorage.getItem(LOOKS) || '[]'); } catch (e) { return []; } };
const putLooks = a => { try { localStorage.setItem(LOOKS, JSON.stringify(a)); return true; } catch (e) { toast('Could not save: this browser is out of space'); return false; } };
function openLooks() { closeDetail(); if (state.list) closeList(); state.looks = true; $('panel').classList.add('looks-open'); $('looksbtn').setAttribute('aria-pressed', true); renderLooks();
  const top = $('looks').getBoundingClientRect().top; if (top < stickyBottom() || top > innerHeight * .6) $('looks').scrollIntoView({ block: 'start', behavior: 'smooth' }); }
function closeLooks() { state.looks = false; $('panel').classList.remove('looks-open'); $('looksbtn').setAttribute('aria-pressed', false); }
function renderLooks() {
  const box = $('looks'), looks = getLooks(), any = idsOf('jason').length || idsOf('lucia').length;
  box.innerHTML = `<div class="lhead"><button class="back">${BACK}Back</button><h3>Saved looks</h3><span></span></div>
    <form class="lsave"><input id="lookname" maxlength="40" placeholder="Name this look" ${any ? '' : 'disabled'}><button class="btn primary sm" ${any ? '' : 'disabled'}>Save current look</button></form>
    <div class="looklist"></div>`;
  box.querySelector('.back').onclick = closeLooks;
  box.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    const name = $('lookname').value.trim() || `Look ${getLooks().length + 1}`, pic = await stagePicture(false), sm = document.createElement('canvas');
    sm.width = 240; sm.height = Math.round(240 * pic.height / pic.width); sm.getContext('2d').drawImage(pic, 0, 0, sm.width, sm.height);
    const look = { id: Date.now().toString(36), name, at: Date.now(), ids: { jason: idsOf('jason'), lucia: idsOf('lucia') }, pic: sm.toDataURL('image/jpeg', .78) };
    if (putLooks([look, ...getLooks()])) { renderLooks(); toast(`Saved "${name}"`); }
  };
  const list = box.querySelector('.looklist');
  if (!looks.length) { list.innerHTML = `<div class="lempty">No saved looks yet.<br>Dress Jason and Lucia, then save the look here.</div>`; return; }
  for (const look of looks) {
    const n = (look.ids.jason || []).length + (look.ids.lucia || []).length;
    const cost = ['jason', 'lucia'].reduce((a, w) => a + (look.ids[w] || []).reduce((b, id) => b + (shops.items[id]?.price?.[0] || 0), 0), 0);
    const card = el('div', 'look', `<button class="open" title="Wear this look"><img src="${look.pic}" alt=""><span class="meta"><span class="nm">${esc(look.name)}</span><br><span class="sub">${n} item${n === 1 ? '' : 's'} · ${money(cost)}</span></span></button>` +
      `<button class="del" title="Delete" aria-label="Delete ${esc(look.name)}"><svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 2l6 6M8 2L2 8"/></svg></button>`);
    card.querySelector('.open').onclick = () => {
      const before = { jason: { ...state.worn.jason }, lucia: { ...state.worn.lucia } };
      state.worn = { jason: outfitFromIds('jason', look.ids.jason || []), lucia: outfitFromIds('lucia', look.ids.lucia || []) };
      closeLooks(); render(); toast(`Wearing "${look.name}"`, () => { state.worn = before; render(); });
    };
    card.querySelector('.del').onclick = () => {
      const all = getLooks(), at = all.findIndex(l => l.id === look.id); all.splice(at, 1); putLooks(all); renderLooks();
      toast(`Deleted "${look.name}"`, () => { const a = getLooks(); a.splice(at, 0, look); putLooks(a); if (state.looks) renderLooks(); });
    };
    list.append(card);
  }
}
