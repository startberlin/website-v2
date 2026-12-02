// ------------------------------------------------------------------
// Title screen: START badge
// ------------------------------------------------------------------
// The pixel title "START RUN" (scale 4, glyph rows y 14..33) is drawn with two shadow copies at +2/+2 and +3/+3,
// so its ink box including the shadow is x0 .. x0 + tw + 2 and y 14..36. The traced START badge (05b_logo.js),
// a 4 px gap and that ink box are centred as one group on the screen, and the badge's centre sits on the ink box's
// vertical centre (23 rows of ink against 20 of badge: the half pixel left over goes below the badge).
const TITLE_Y = 14, TITLE_SC = 4, TITLE_SHADOW = 3, TITLE_BADGE_GAP = 4;
// left edge of the title lettering (x0) for a centred badge + gap + title group
function titleGroupX0(title) {
  const bw = LOGO_BADGE.rows[0].length, ink = tw(title, TITLE_SC) + TITLE_SHADOW;
  return Math.floor((W - (bw + TITLE_BADGE_GAP + ink)) / 2) + bw + TITLE_BADGE_GAP;
}
function drawTitleBadge(g, x0) {
  const b = LOGO_BADGE.rows, inkTop = TITLE_Y, inkRows = 5 * TITLE_SC + TITLE_SHADOW;
  g.spr(x0 - TITLE_BADGE_GAP - b[0].length, inkTop + Math.floor((inkRows - b.length) / 2), b, LOGO_BADGE.pal);
}
