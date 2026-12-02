
// ------------------------------------------------------------------
// Player build, result screen: the copyright note and the Credits button in the corners of the picture,
// and the credits sheet (the same #sheet as "Your result in detail"; Esc and Close go back to the button).
// The image list comes from CREDITS (08_ref_sprites_data.js). Operator names are kept out of the
// visible text: an image whose file title names one is listed by author, licence and link only.
// ------------------------------------------------------------------
const COPYRIGHT = '© START Berlin e.V., Leander Neubronner';
const CREDIT_HIDE = /bvg/i;
// images that were traced; "reference only" and "consulted" ones were used for proportions, colour and measurements
function creditTraced(c) { return !!c[4] && !/^(reference only|consulted)/.test(String(c[4])); }
function creditGroups() {
  const seen = new Map();
  CREDITS.forEach(c => {
    if (!c[3] || !/^https:\/\//.test(c[3])) return;   // a working-file note without a source link
    const prev = seen.get(c[3]); if (prev) { prev.traced = prev.traced || creditTraced(c); return; }
    const author = String(c[1] || '').trim().replace(/^(.+)\1$/, '$1');
    seen.set(c[3], { title: CREDIT_HIDE.test(c[0]) ? 'Photo' : String(c[0]), author: author || 'Author not named', licence: String(c[2] || ''), url: c[3], traced: creditTraced(c) });
  });
  const all = [...seen.values()];
  return { traced: all.filter(x => x.traced), ref: all.filter(x => !x.traced) };
}
function creditItem(x) { return `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> · ${esc(x.author)} · ${esc(x.licence)}</li>`; }
function creditsHTML() {
  const g = creditGroups();
  return `<div class="sh-head"><h2 id="sheetTitle">CREDITS</h2><button class="act act--line" type="button" data-act="close">Back to the gate</button></div>
    <p class="lead">${esc(COPYRIGHT)}</p>
    <p class="note">The pixel scenery, vehicles and landmarks were traced by hand from reference images on Wikimedia Commons and scaled to their real dimensions. Thank you to everyone who shared them. Each image is listed with its title, author and licence; the link leads to its source page.</p>
    <div><h3>Font</h3><p class="note">Press Start 2P, © 2012 The Press Start 2P Project Authors, SIL Open Font License 1.1.</p></div>
    <div><h3>Traced from (${g.traced.length})</h3><ul class="credit-list">${g.traced.map(creditItem).join('')}</ul></div>
    <div><h3>Used for proportions and colour (${g.ref.length})</h3><ul class="credit-list">${g.ref.map(creditItem).join('')}</ul></div>`;
}
// the corner note and button only on the result screen
function creditCorners() {
  const on = !!G && G.phase === 'finale' && !!G.revealed;
  const n = $('#creditNote'), b = $('#creditsBtn'); if (n) n.hidden = !on; if (b) b.hidden = !on;
}
function openCredits() {
  const sh = $('#sheet'); if (!sh) return;
  sh.innerHTML = creditsHTML();
  sh.querySelector('[data-act="close"]').addEventListener('click', () => closeSheet());
  sh.hidden = false; sh.scrollTop = 0; PUI.sheet = true; PUI.back = '#creditsBtn'; $('#pad').inert = $('#player').classList.contains('port');
  const b = sh.querySelector('[data-act="close"]'); try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); }
}
{ const cb = $('#creditsBtn'); if (cb) cb.addEventListener('click', openCredits); }
