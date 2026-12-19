/* dc-lite: renders <template id="dc-tpl"> with a Component class (renderVals + setState). */
(function () {
  class DCLogic {
    constructor() { this.state = {}; this.props = {}; }
    setState(patch) { Object.assign(this.state, patch); scheduleRender(); }
  }
  window.DCLogic = DCLogic;

  const fnCache = new Map();
  function evalExpr(expr, scope) {
    let f = fnCache.get(expr);
    if (!f) {
      f = new Function('__s', 'with (__s) { return (' + expr + '); }');
      fnCache.set(expr, f);
    }
    try { return f(scope); } catch (e) { return undefined; }
  }
  const ONE = /^\s*\{\{([\s\S]+?)\}\}\s*$/;
  const ANY = /\{\{([\s\S]+?)\}\}/g;
  function interp(str, scope) {
    return str.replace(ANY, (_, e) => { const v = evalExpr(e, scope); return v == null ? '' : String(v); });
  }
  function child(scope, name, val) { const s = Object.create(scope); s[name] = val; return s; }

  function renderNodes(nodes, scope, out, key) {
    let i = 0;
    for (const n of nodes) { renderNode(n, scope, out, key + '.' + (i++)); }
  }
  function renderNode(n, scope, out, key) {
    if (n.nodeType === 3) { out.appendChild(document.createTextNode(n.nodeValue.indexOf('{{') >= 0 ? interp(n.nodeValue, scope) : n.nodeValue)); return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName.toLowerCase();
    if (tag === 'sc-for') {
      const m = ONE.exec(n.getAttribute('list') || '');
      const list = m ? evalExpr(m[1], scope) : [];
      const as = n.getAttribute('as') || 'item';
      (list || []).forEach((item, idx) => renderNodes(n.childNodes, child(scope, as, item), out, key + '[' + idx + ']'));
      return;
    }
    if (tag === 'sc-if') {
      const m = ONE.exec(n.getAttribute('value') || '');
      if (m && evalExpr(m[1], scope)) renderNodes(n.childNodes, scope, out, key);
      return;
    }
    const el = n.namespaceURI === 'http://www.w3.org/2000/svg' ? document.createElementNS(n.namespaceURI, n.tagName) : document.createElement(tag);
    for (const a of Array.from(n.attributes)) {
      const name = a.name;
      if (name.startsWith('hint-')) continue;
      if (name.startsWith('on')) {
        const m = ONE.exec(a.value);
        if (m) {
          const expr = m[1];
          el.addEventListener(name.slice(2), (ev) => { const f = evalExpr(expr, scope); if (typeof f === 'function') f(ev); });
        }
        continue;
      }
      el.setAttribute(name, a.value.indexOf('{{') >= 0 ? interp(a.value, scope) : a.value);
    }
    el.setAttribute('data-dck', key);
    renderNodes((tag === 'template' ? n.content : n).childNodes, scope, el, key);
    out.appendChild(el);
  }

  let comp, tpl, root, pending = false, composing = false, deferred = false;
  document.addEventListener('compositionstart', () => { composing = true; }, true);
  document.addEventListener('compositionend', () => { composing = false; if (deferred) { deferred = false; scheduleRender(); } }, true);
  function scheduleRender() {
    if (composing) { deferred = true; return; }
    if (pending) return; pending = true;
    Promise.resolve().then(() => { pending = false; render(); });
  }
  function render() {
    const ae = document.activeElement;
    let fk = null, ss = null, se = null;
    if (ae && root.contains(ae)) { fk = ae.getAttribute('data-dck'); try { ss = ae.selectionStart; se = ae.selectionEnd; } catch (e) {} }
    // 再描画で中身を作り直すとスクロール位置が先頭に戻るので、覚えておいて戻す
    const scrolls = [];
    root.querySelectorAll('[data-dck]').forEach((el) => {
      if (el.scrollTop || el.scrollLeft) scrolls.push([el.getAttribute('data-dck'), el.scrollTop, el.scrollLeft]);
    });
    const wx = window.scrollX, wy = window.scrollY;
    const vals = comp.renderVals() || {};
    const frag = document.createDocumentFragment();
    renderNodes(tpl.content.childNodes, vals, frag, 'r');
    root.replaceChildren(frag);
    for (const [k, top, left] of scrolls) {
      const el = root.querySelector('[data-dck="' + k + '"]');
      if (el) { el.scrollTop = top; el.scrollLeft = left; }
    }
    window.scrollTo(wx, wy);
    if (window.DC_PERSIST) { try { localStorage.setItem(window.DC_PERSIST, JSON.stringify(comp.state)); } catch (e) {} }
    if (fk) {
      const t = root.querySelector('[data-dck="' + fk + '"]');
      if (t) { t.focus(); try { if (ss != null) t.setSelectionRange(ss, se); } catch (e) {} }
    }
  }
  window.dcStart = function (Component) {
    tpl = document.getElementById('dc-tpl');
    root = document.getElementById('dc-root');
    comp = new Component();
    comp.state = comp.state || {};
    if (window.DC_PERSIST) {
      try { const saved = JSON.parse(localStorage.getItem(window.DC_PERSIST) || 'null'); if (saved) Object.assign(comp.state, saved); } catch (e) {}
    }
    render();
    if (location.hash && location.hash.length > 1) {
      const t = document.getElementById(location.hash.slice(1));
      if (t) setTimeout(() => t.scrollIntoView(), 50);
    }
  };
})();
