// ------------------------------------------------------------------
// Title screen: START badge
// ------------------------------------------------------------------
// the traced START badge (05b_logo.js) 4 px left of the centred "START RUN" (x0 = the title's left edge),
// vertically centred on the lettering (title glyphs: y 14..33)
function drawTitleBadge(g, x0) {
  const b = LOGO_BADGE.rows; g.spr(x0 - 4 - b[0].length, 14 + Math.round((20 - b.length) / 2), b, LOGO_BADGE.pal);
}
