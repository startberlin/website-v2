// ------------------------------------------------------------------
// Website embed. scripts/start-run/bundle.mjs buildEmbed() defines START_RUN_EMBED = { root, options } before this code;
// the standalone builds never define it, so every EMBED branch below is inert there.
// ------------------------------------------------------------------
const EMBED = typeof START_RUN_EMBED !== 'undefined' ? START_RUN_EMBED : null;
const EOPT = (EMBED && EMBED.options) || {};
const DOC = EMBED ? EMBED.root : document;   // where the game's own markup lives
// the embed build replaces this default with '' (the site passes options.applyUrl)
const APPLY_URL_DEFAULT = 'https://apply.start-berlin.com';
const APPLY_URL = EMBED ? String(EOPT.applyUrl || '') : APPLY_URL_DEFAULT;
// every window/document listener of the embed is removed through this signal on destroy()
const EMBED_AC = EMBED ? new AbortController() : null;
const LISTEN = EMBED_AC ? { signal: EMBED_AC.signal } : undefined;
// main loop handle; halted = paused from outside (e.g. the site's rotate warning), dead = destroyed
const RUN = { raf: 0, halted: false, dead: false };
function embedCall(name, ...args) { const f = EOPT[name]; if (typeof f !== 'function') return; try { f(...args); } catch (e) { console.error(e); } }
