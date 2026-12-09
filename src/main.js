// Boot.
import { validateContent } from './data/index.js';
import { boot, App } from './ui/app.js';
import './ui/screens/combat.js';
import './ui/screens/run-screens.js';
import './ui/screens/meta-screens.js';

const errs = validateContent();
if (errs.length) console.warn('Content problems:', errs);

window.addEventListener('error', (e) => { console.error(e.error || e.message); });
// The real visible height (mobile Safari's 100vh includes the area under its toolbars).
const setAppH = () => document.documentElement.style.setProperty('--app-h', `${window.innerHeight}px`);
setAppH();
window.addEventListener('resize', setAppH);
window.addEventListener('orientationchange', () => setTimeout(setAppH, 250));

boot();
window.__UNWRITTEN__ = App; // handy for debugging & automated play-testing
