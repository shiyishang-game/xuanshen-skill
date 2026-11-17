import { $, el, button, ready } from './common.js';

const forbidden = ['就这么定了','说好了','记下了','这我认','没问题','说完了呀','论说完了','按你这个逻辑','按你们这个逻辑','你又不是龙哥这样的高手','先听我号令','全过了一遍','蒸馏','作为AI','作为一个AI','记住','说到底','其实','本质上','相信自己','加油','你值得','S6第一个王者','三条线','爆杀流','血魔流'];
const patterns = [/不是[^，。！？]{1,15}[，,]\s*(?:而)?是/g, /不叫[^，。！？]{1,10}[，,]?\s*叫/g, /像[^，。！？]{1,12}一样/g, /你这是[^，。！？]{1,12}还是/g, /把[^，。！？]{1,10}当(?:成)?/g, /不得不|不是不|没有不/g];

export function markedV1(text) {
  const node = el('p', 'compare-v1-text'), flags = new Uint8Array(text.length);
  function mark(start, length) { flags.fill(1, start, start + length); }
  for (const word of forbidden) {
    let from = 0, at;
    while ((at = text.indexOf(word, from)) !== -1) { mark(at, word.length); from = at + word.length; }
  }
  for (const pattern of patterns) for (const match of text.matchAll(pattern)) mark(match.index, match[0].length);
  let start = 0;
  while (start < text.length) {
    const flagged = flags[start]; let end = start + 1;
    while (end < text.length && flags[end] === flagged) end++;
    node.append(flagged ? el('span', 'v1-banned', text.slice(start, end)) : document.createTextNode(text.slice(start, end))); start = end;
  }
  return node;
}

export function initCompare(old, bank) {
  const root = $('#compareContent'); ready(root);
  const tabs = el('div', 'chips compare-tabs'), panels = el('div', 'compare-panels');
  tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '1.0 与 2.0 回复对比');
  root.append(el('h3', 'compare-heading', '1.0 vs 2.0'), tabs, panels);
  function show(item) {
    tabs.querySelectorAll('button').forEach(b => { const selected = b.dataset.sid === item.sid; b.classList.toggle('selected', selected); b.setAttribute('aria-selected', String(selected)); b.tabIndex = selected ? 0 : -1; });
    const group = bank.replies[item.sid]?.normal, pick = bank.featured[item.sid]?.normal;
    if (!Array.isArray(group?.[pick])) throw new Error('对比回复缺失');
    const v1 = el('article', 'compare-card compare-v1'), v2 = el('article', 'compare-card compare-v2');
    v1.append(el('h4', '', '1.0'), markedV1(item.reply)); v2.append(el('h4', '', '2.0'));
    for (const line of group[pick]) v2.append(el('p', 'compare-line', line));
    panels.id = 'comparePanel'; panels.dataset.sid = item.sid; panels.setAttribute('role', 'tabpanel'); panels.setAttribute('aria-labelledby', 'compare-tab-' + item.sid); panels.replaceChildren(v1, v2);
  }
  for (const item of old.items) {
    const b = button(item.label, 'chip', () => show(item)); b.id = 'compare-tab-' + item.sid; b.dataset.sid = item.sid; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'comparePanel');
    b.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault(); const index = old.items.indexOf(item);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? old.items.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + old.items.length) % old.items.length;
      show(old.items[next]); tabs.children[next].focus();
    }); tabs.append(b);
  }
  show(old.items[0]);
}
