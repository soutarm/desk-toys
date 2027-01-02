// Puts the page in the language chosen in Options on the desk. English is what the pages and scripts are written in. Everything that appears, now or later, is looked up in
// words-zh.js next to this, and swapped. What is not in the list stays as it is. The desk and every toy have the same copy of this, and a list of their own.
// A plain script that comes before the page, so that nothing is seen in the wrong language. It leaves alone whatever has data-keep.
(() => {
  const NAMES = ['aria-label', 'title', 'placeholder', 'aria-valuetext', 'alt'], root = document.documentElement, {words, patterns} = window.deskWordsZh;
  const read = () => { try { return localStorage.getItem('desk-language'); } catch { return null; } };
  const wanted = () => read() || (/^zh/i.test(navigator.languages?.[0] || navigator.language || '') ? 'zh' : 'en');       // at first, the language of the phone
  let language = wanted(); const seen = new WeakMap();      // for each bit of text and each element: what it said in English, and what was put there

  function t(text) {
    if (language === 'en') return text; const [, before, middle, after] = text.match(/^(\s*)([^]*?)(\s*)$/); if (!middle) return text;
    if (words[middle] !== undefined) return before + words[middle] + after;
    for (const [pattern, put] of patterns) { const found = middle.match(pattern); if (found) return before + put(...found.slice(1).map(part => words[part] ?? part)) + after; } return text;
  }
  function swap(thing, key, now, put) {
    let known = seen.get(thing); if (!known) seen.set(thing, known = {}); const was = known[key], from = was && was.to === now ? was.from : now, to = t(from); known[key] = {from, to}; if (to !== now) put(to);
  }
  const keep = element => element?.closest?.('[data-keep], script, style');
  function look(node) {
    if (node.nodeType === 3) { if (!keep(node.parentElement) && node.data.trim()) swap(node, 'text', node.data, to => { node.data = to; }); return; }
    if (node.nodeType !== 1 && node.nodeType !== 9) return; if (node.nodeType === 1) { if (keep(node)) return; for (const name of NAMES) if (node.hasAttribute(name)) swap(node, name, node.getAttribute(name), to => node.setAttribute(name, to)); }
    for (const child of node.childNodes) look(child);
  }
  new MutationObserver(list => { for (const {type, target, addedNodes, attributeName} of list) { if (type === 'childList') addedNodes.forEach(look); else if (type === 'characterData') look(target); else if (!keep(target) && target.hasAttribute(attributeName)) swap(target, attributeName, target.getAttribute(attributeName), to => target.setAttribute(attributeName, to)); } })
    .observe(root, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: NAMES});
  function use(next) { language = next; root.lang = language === 'zh' ? 'zh-Hans' : 'en'; look(document); dispatchEvent(new Event('desk-words')); }
  use(language);
  addEventListener('storage', e => { if (e.key === 'desk-language' || !e.key) use(wanted()); }); addEventListener('pageshow', e => { if (e.persisted && wanted() !== language) use(wanted()); });
  window.deskWords = {t, get language() { return language; }, set(next) { try { localStorage.setItem('desk-language', next); } catch { } use(next); }};
})();
