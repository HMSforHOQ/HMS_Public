// Arabic or English. The pages are written in English; in Arabic this file replaces each text with the one from ar.js, also the texts that a page writes later.
// ?lang=ar in an address opens it in Arabic. The choice is kept, like the light or dark colours.
(() => {
  const root = document.documentElement, KEY = 'hms-lang', asked = new URLSearchParams(location.search).get('lang');
  let lang = asked; try { if (asked) localStorage.setItem(KEY, asked); else lang = localStorage.getItem(KEY); } catch { /* storage is closed: the address decides */ }
  const arabic = lang === 'ar'; if (arabic) { root.lang = 'ar'; root.dir = 'rtl'; }
  const buttons = () => document.querySelectorAll('[data-lang-switch]').forEach((b) => { b.textContent = arabic ? 'English' : 'العربية'; b.lang = arabic ? 'en' : 'ar'; });
  addEventListener('DOMContentLoaded', buttons);
  addEventListener('click', (e) => { if (!e.target.closest?.('[data-lang-switch]')) return; const next = arabic ? 'en' : 'ar'; try { localStorage.setItem(KEY, next); } catch { /* as above */ } const u = new URL(location); u.searchParams.set('lang', next); location.replace(u); });
  if (!arabic) return;
  document.write(`<script src="${new URL('ar.js', document.currentScript.src)}"></` + 'script>');

  let words, forms; const known = new Map(), clean = (s) => s.replace(/\s+/g, ' ').trim();
  function load() {      // 'Floor {}' is a form: what stands in the place of {} is translated too, and {#} is a number
    words = new Map(); forms = [];
    for (const [en, ar] of Object.entries(window.AR)) if (/\{#?\}/.test(en)) forms.push([new RegExp('^' + en.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\}/g, '(.+?)').replace(/\{#\}/g, '(\\d+)') + '$', 'i'), ar]); else words.set(en.toLowerCase(), ar);
  }
  function tr(text) {
    if (!window.AR || !/[a-z]/i.test(text)) return text; if (!words) load();
    const s = clean(text); let out = known.get(s); if (out !== undefined) return out;
    out = words.get(s.toLowerCase());
    if (out === undefined) for (const [form, ar] of forms) { const m = form.exec(s); if (m) { let i = 1; out = ar.replace(/\{(\d?)\}/g, (_, n) => tr(m[n ? +n : i++])); break; } }
    if (known.size > 3000) known.clear(); known.set(s, out ?? s); return out ?? s;
  }
  window.tr = tr;
  const SKIP = 'script,style,pre,code,[translate=no],[data-lang-switch]', NAMES = ['title', 'aria-label', 'alt', 'placeholder', 'aria-valuetext'];
  const wrote = new WeakMap();      // what this file wrote into a text or an element, so that it never translates its own words
  function text(n) {
    const p = n.parentElement, s = n.data; if (!p || wrote.get(n) === s || !/[a-z]/i.test(s) || p.closest(SKIP)) return; const t = tr(s); if (t === clean(s)) return;
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', clean(s));      // the page goes on reading the English value
    const next = s.match(/^\s*/)[0] + t + s.match(/\s*$/)[0]; wrote.set(n, next); n.data = next;
  }
  function names(e) { for (const a of NAMES) { const v = e.getAttribute(a); if (!v || !/[a-z]/i.test(v)) continue; const mine = wrote.get(e) || {}, t = tr(v); if (mine[a] === v || t === v) continue; mine[a] = t; wrote.set(e, mine); e.setAttribute(a, t); } }
  function all(n) { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; names(n); const w = document.createTreeWalker(n, 5); while (w.nextNode()) w.currentNode.nodeType === 3 ? text(w.currentNode) : names(w.currentNode); }
  new MutationObserver((l) => { if (window.AR) for (const m of l) if (m.type === 'childList') m.addedNodes.forEach(all); else if (m.type === 'attributes') names(m.target); else text(m.target); }).observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: NAMES });
  addEventListener('DOMContentLoaded', () => all(root));
})();
