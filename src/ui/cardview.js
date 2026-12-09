// Card rendering and rich text (value previews + keyword tooltips).
import { icon, pathArt, cardArt } from './art.js';
import { CARDS, PATHS, REALMS, CONFLUENCES } from '../data/index.js';
import { cardVals, cardCost, cardName, cardFlag, cardTags, previewAttack, previewGuard, matchPattern, canPlay } from '../core/combat.js';
import { h } from './dom.js';
import { GLOSSARY } from './glossary.js';
import { t, cto, isZh, kwEntry, tn } from '../i18n.js';

const TYPE_LABEL = { attack: 'Attack', skill: 'Skill', power: 'Method', curse: 'Affliction' };
const TYPE_ZH = { attack: '攻', skill: '术', power: '法', curse: '劫' };

/** Format card text into HTML. ctx: {c (combat), target, potency} */
export function cardTextHTML(inst, ctx = {}) {
  const d = CARDS[inst.id];
  const u = inst.up && d.upgrades ? d.upgrades[inst.up] : null;
  let text = cardRawText(inst);
  const v = cardVals(inst);
  const c = ctx.c;
  const potency = c ? c.potency : ctx.potency || 1;
  text = text.replace(/\{(\w+)\}/g, (m, k) => {
    const raw = v[k];
    if (raw === undefined) return m;
    let shown = raw;
    let cls = '';
    if (k.startsWith('dmg')) {
      shown = c ? previewAttack(c, raw, ctx.target && ctx.target.alive ? ctx.target : null) : Math.floor(raw * potency);
      const base = Math.floor(raw * potency);
      cls = shown > base ? 'up' : shown < base ? 'down' : '';
    } else if (k.startsWith('blk')) {
      shown = c ? previewGuard(c, raw) : Math.floor(raw * potency);
      const base = Math.floor(raw * potency);
      cls = shown > base ? 'up' : shown < base ? 'down' : '';
    } else if (k.startsWith('heal')) {
      shown = Math.floor(raw * potency);
    }
    const baseVal = d.vals ? d.vals[k] : undefined;
    if (inst.up && baseVal !== undefined && raw !== baseVal) cls += ' refined';
    return `<b class="num ${cls}">${shown}</b>`;
  });
  text = text.replace(/\[([^\]]+)\]/g, (m, k) => `<span class="kw" data-tip="${encodeURIComponent(k)}">${k}</span>`);
  return text;
}

/** card text (with {tokens} and [Keywords]) in the current language */
export function cardRawText(inst) {
  const d = CARDS[inst.id];
  const u = inst.up && d.upgrades ? d.upgrades[inst.up] : null;
  const en = (u && u.text) || d.text || '';
  const z = cto('cards', inst.id);
  if (!z) return en;
  const zu = inst.up && z.up && z.up[inst.up];
  if (zu && zu.text) return zu.text;
  if (u && u.text) return en;
  return z.text || en;
}

/** card name in the current language */
export function cardNameL(inst) {
  if (!isZh()) return cardName(inst);
  const d = CARDS[inst.id];
  const u = inst.up && d.upgrades ? d.upgrades[inst.up] : null;
  if (u && u.name) { const z = cto('cards', inst.id); return (z && z.up && z.up[inst.up] && z.up[inst.up].name) || u.name; }
  return (d.zh || d.name) + (inst.up ? '+' : '');
}

export function confluencesFor(inst, discovered) {
  const out = [];
  if (!discovered) return out;
  const rec = { id: inst.id, tags: cardTags(inst) };
  for (const cf of CONFLUENCES) {
    if (!discovered[cf.id] || !cf.seq) continue;
    if (cf.seq.some((p) => p !== '*' && matchPattern(p, rec))) out.push(cf);
  }
  return out;
}

/**
 * @param inst card instance {id, up}
 * @param o {c, run, target, onClick, selected, size, discovered, noCost, showRealm}
 */
export function renderCard(inst, o = {}) {
  const d = CARDS[inst.id];
  if (!d) return h('div.card', null, '?' + inst.id);
  const c = o.c;
  const cost = c ? cardCost(c, inst) : cardFlag(inst, 'cost');
  const baseCost = cardFlag(inst, 'cost');
  const sealed = (d.realm || 1) > (c ? c.realm : (o.run ? o.run.realm : 99));
  let playable = true;
  if (c) playable = canPlay(c, inst).ok;
  const P = PATHS[d.path] || PATHS.neutral;
  const classes = ['card', `path-${d.path}`, `type-${d.type}`, `rar-${d.rarity}`];
  if (inst.up) classes.push('refined');
  if (c && !playable) classes.push('unplayable');
  if (sealed) classes.push('sealed');
  if (o.selected) classes.push('selected');
  if (o.size) classes.push('size-' + o.size);
  if (inst.echoCopy) classes.push('echo-copy');
  const costStr = cardFlag(inst, 'unplayable') ? '' : cost === 'x' ? 'X' : String(cost);
  const costCls = typeof cost === 'number' && typeof baseCost === 'number' && cost < baseCost ? 'cheaper' : typeof cost === 'number' && cost > baseCost ? 'dearer' : '';
  const flags = [];
  if (cardFlag(inst, 'retain')) flags.push('Retain');
  if (cardFlag(inst, 'innate')) flags.push('Innate');
  const cfs = confluencesFor(inst, o.discovered);
  const el = h('div', { class: classes.join(' '), 'data-cuid': inst.cuid ?? inst.uid ?? '', style: { '--path': P.color } },
    h('div.card-seal', { title: tn(P) }, icon(pathArt(d.path))),
    h('div.card-orn', { 'aria-hidden': 'true' }),
    h('div.card-name', { class: cardNameL(inst).length > 20 ? 'long' : '' }, h('span.en', null, cardNameL(inst)), h('span.zh', null, isZh() ? '' : d.zh || '')),
    h('div.card-art', null, h('div.card-wash', { 'aria-hidden': 'true' }),
      costStr !== '' ? h('div.card-cost', { class: costCls }, costStr) : null, icon(cardArt(inst.id, d), 'card-pic'), inst.up ? h('span.card-up', null, '+') : null),
    h('div.card-type', null, t(TYPE_LABEL[d.type] || d.type), h('span.tzh', null, isZh() ? '' : TYPE_ZH[d.type] || '')),
    h('div.card-text', null, h('span', { html: cardTextHTML(inst, { c, target: o.target, potency: o.run ? REALMS[o.run.realm - 1].potency : 1 }) })),
    sealed ? h('div.card-realm', null, t('Sealed until {realm}', { realm: tn(REALMS[(d.realm || 1) - 1]) })) : (d.realm && d.realm > 1 && o.showRealm !== false ? h('div.card-realm.dim', null, isZh() ? REALMS[d.realm - 1].zh : tn(REALMS[d.realm - 1])) : null),
    cfs.length ? h('div.card-conf', { 'data-tip': 'conf:' + cfs.map((x) => x.id).join(',') }, icon('magic-swirl')) : null,
    inst.echoCopy ? h('div.card-echo', null, t('echo')) : null,
  );
  if (flags.length) el.dataset.flags = flags.join(' ');
  if (o.onClick) el.addEventListener('click', (e) => { e.stopPropagation(); o.onClick(inst, el, e); });
  return el;
}

export function cardTooltipHTML(inst) {
  const d = CARDS[inst.id];
  const text = cardRawText(inst);
  const kws = [...new Set([...(text.match(/\[([^\]]+)\]/g) || []).map((x) => x.slice(1, -1))])];
  const p = d.path;
  if (p === 'sword' && /Edge|锋/.test(text) && !kws.includes('Edge') && !kws.includes('锋')) kws.push('Edge');
  return kws.map((k) => kwEntry(k, GLOSSARY)).filter(Boolean).map((e) => `<div class="tip-kw"><b>${e.name}</b> — ${e.text}</div>`).join('');
}
