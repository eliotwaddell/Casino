// Simplified Chinese completeness: every piece of player-facing content has a zh overlay entry,
// card value tokens survive translation, and dynamic strings are matched by tx().
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CARD_LIST, RELICS, STATUSES, SPIRITS, PILLS, LAWS, DOMAINS, CONSTITUTIONS, ORIGINS, CONFLUENCES, ENEMIES, REALMS, PATHS, EVENTS,
} from '../src/data/index.js';
import { RECOLLECTIONS, ACHIEVEMENTS } from '../src/data/recollections.js';
import { GLOSSARY } from '../src/ui/glossary.js';
import { CONTENT_ZH as Z } from '../src/locales/content.zh.js';
import { setLang, tx, t } from '../src/i18n.js';

const toks = (s) => (s.match(/\{\w+\}/g) || []).sort();
const kwZh = new Set(Object.values(Z.keywords).map((k) => k.zh));

test('every card has zh text with the same {tokens} and known [keywords]', () => {
  for (const c of CARD_LIST) {
    const z = Z.cards[c.id];
    assert.ok(z && z.text, `card ${c.id} has no zh text`);
    assert.deepEqual(toks(z.text), toks(c.text), `card ${c.id} tokens differ`);
    for (const m of z.text.match(/\[([^\]]+)\]/g) || []) assert.ok(kwZh.has(m.slice(1, -1)), `card ${c.id}: unknown keyword ${m}`);
    for (const [k, u] of Object.entries(c.upgrades || {})) {
      const zu = z.up && z.up[k];
      if (u.text) {
        assert.ok(zu && zu.text, `card ${c.id}+${k} overrides text but has no zh text`);
        assert.deepEqual(toks(zu.text), toks(u.text), `card ${c.id}+${k} tokens differ`);
      }
      if (u.name) assert.ok(zu && zu.name, `card ${c.id}+${k} has a branch name but no zh name`);
    }
  }
});

test('every glossary keyword has a Chinese keyword and explanation', () => {
  for (const k of Object.keys(GLOSSARY)) assert.ok(Z.keywords[k] && Z.keywords[k].zh && Z.keywords[k].text, k);
});

test('relics, statuses, spirits, pills and fate have zh entries', () => {
  for (const id of Object.keys(RELICS)) assert.ok(Z.relics[id] && Z.relics[id].text, `relic ${id}`);
  for (const id of Object.keys(PILLS)) assert.ok(Z.pills[id] && Z.pills[id].text, `pill ${id}`);
  for (const id of Object.keys(STATUSES)) {
    const z = Z.statuses[id];
    assert.ok(z && z.name && typeof z.desc === 'function', `status ${id}`);
    assert.equal(typeof z.desc(3), 'string');
  }
  for (const id of Object.keys(SPIRITS)) assert.ok(Z.spirits[id] && typeof Z.spirits[id].desc === 'function', `spirit ${id}`);
  for (const [set, key] of [[LAWS, 'laws'], [DOMAINS, 'domains'], [CONSTITUTIONS, 'constitutions'], [ORIGINS, 'origins'], [RECOLLECTIONS, 'recollections']]) {
    for (const id of Object.keys(set)) assert.ok(Z[key][id] && Z[key][id].text, `${key} ${id}`);
  }
  for (const a of ACHIEVEMENTS) assert.ok(Z.achievements[a.id] && Z.achievements[a.id].name && Z.achievements[a.id].text, `achievement ${a.id}`);
  for (const id of Object.keys(PATHS)) assert.ok(Z.paths[id] && Z.paths[id].desc, `path ${id}`);
  for (const R of REALMS) {
    const z = Z.realms[R.id];
    assert.ok(z && z.lore && z.power, `realm ${R.id}`);
    if (R.perfect) assert.ok(z.perfect, `realm ${R.id} perfect`);
  }
  for (const cf of CONFLUENCES) assert.ok(Z.confluences[cf.id] && Z.confluences[cf.id].hint && Z.confluences[cf.id].text, `confluence ${cf.id}`);
});

test('every enemy has zh move names (and title/lore when it has them)', () => {
  for (const [id, e] of Object.entries(ENEMIES)) {
    const z = Z.enemies[id];
    assert.ok(z, `enemy ${id}`);
    for (const k of Object.keys(e.moves)) if (e.moves[k].name) assert.ok(z.moves && z.moves[k], `enemy ${id} move ${k}`);
    if (e.title) assert.ok(z.title, `enemy ${id} title`);
    if (e.lore) assert.ok(z.lore, `enemy ${id} lore`);
  }
});

test('every event has a zh title and every page has text and one entry per choice', () => {
  for (const ev of EVENTS) {
    const z = Z.events[ev.id];
    assert.ok(z && z.title, `event ${ev.id}`);
    for (const [pk, pg] of Object.entries(ev.pages)) {
      const zp = z.pages && z.pages[pk];
      assert.ok(zp && zp.text, `event ${ev.id} page ${pk}`);
      assert.equal(zp.choices.length, pg.choices.length, `event ${ev.id} page ${pk} choice count`);
      pg.choices.forEach((ch, i) => {
        assert.ok(zp.choices[i][0], `event ${ev.id} page ${pk} choice ${i} text`);
        if (ch.hint) assert.ok(zp.choices[i][1], `event ${ev.id} page ${pk} choice ${i} hint`);
      });
    }
  }
});

test('tx() translates dynamic strings and localizes the names inside them', () => {
  setLang('zh');
  try {
    assert.equal(tx('You heal 12 HP.'), '你回复了12点气血。');
    assert.equal(tx('Delayed Blade (8)'), '迟刃（8）');
    assert.equal(tx('He presents Bronze Water Clock.'), '他奉上铜漏壶。');
    assert.equal(tx('Died in Kindling, slain by Mudback Wolf.'), '死于引火境，为泥背狼所杀。');
    assert.equal(tx('Unmade Law of Iron and took up the Law of Echoes.'), '废去铁律，改执回响律。');
    assert.equal(t('Not enough Qi.'), '灵气不足。');
    assert.equal(tx('something nobody translated'), 'something nobody translated');
  } finally { setLang('en'); }
  assert.equal(tx('You heal 12 HP.'), 'You heal 12 HP.');
});
