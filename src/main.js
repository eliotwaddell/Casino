// Boot.
import { validateContent } from './data/index.js';
import { boot, App } from './ui/app.js';
import './ui/screens/combat.js';
import './ui/screens/run-screens.js';
import './ui/screens/meta-screens.js';

const errs = validateContent();
if (errs.length) console.warn('Content problems:', errs);

window.addEventListener('error', (e) => { console.error(e.error || e.message); });
boot();
window.__UNWRITTEN__ = App; // handy for debugging & automated play-testing
