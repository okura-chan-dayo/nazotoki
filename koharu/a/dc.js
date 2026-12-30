/* 画面を動かす小さな仕組み。同じ部品は作り直さずに使い回す（入力中の文字やスクロールの位置を保つため） */
(function () {
  var KEY = 'nazotoki-koharu', mem = {};
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return mem; } }
  window.K = {
    get g() { return load(); },
    set: function (o) { var g = Object.assign(load(), o); mem = g; if (seen) for (var k in o) if (k in seen) seen[k] = JSON.stringify(g[k]); try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {} if (window.onK) window.onK(); },
    clear: function () { mem = {}; try { localStorage.removeItem(KEY); } catch (e) {} }
  };
  window.DCLogic = class { constructor() { this.state = {}; } setState(o) { Object.assign(this.state, typeof o === 'function' ? o(this.state) : o); queue(this); } };
  // 別のタブで話が進んだら、このタブを見たときに読み直す（別のサイトは新しいタブで開くため）
  var seen = null;
  function watch() {
    var p = location.pathname, g = K.g; seen = {};
    (/\/furima\//.test(p) ? ['owner', 'listed', 'freed', 'seen', 'rated'].concat(/torihiki/.test(p) ? ['trade'] : []) : /\/support\//.test(p) ? ['owner', 'freed'] : /\/mimamori\//.test(p) ? ['app'] : []).forEach(function (k) { seen[k] = JSON.stringify(g[k]); });
    function check() { if (document.hidden) return; var g = K.g; for (var k in seen) if (seen[k] !== JSON.stringify(g[k])) { location.reload(); return; } }
    window.addEventListener('storage', check); document.addEventListener('visibilitychange', check); window.addEventListener('focus', check);
  }
  var comp, root, tree, cfg, waiting = false;
  function get(v, p) { return p.split('.').reduce(function (a, b) { return a == null ? a : a[b]; }, v); }
  function val(s, v) { var m = /^\{\{ (.*?) \}\}$/.exec(s); return m ? get(v, m[1]) : s.replace(/\{\{ (.*?) \}\}/g, function (_, k) { var x = get(v, k); return x == null ? '' : x; }); }
  function flat(nodes, v, key, out) {
    nodes.forEach(function (n, i) {
      var k = key + '.' + i;
      if (typeof n === 'string') { out.push({ k: k, t: 0, s: String(val(n, v) == null ? '' : val(n, v)) }); return; }
      if (n[0] === 'sc-if') { if (val(n[1].value, v)) flat(n[2], v, k, out); return; }
      if (n[0] === 'sc-for') { (val(n[1].list, v) || []).forEach(function (it, j) { var w = Object.create(v); w[n[1].as] = it; flat(n[2], w, k + '_' + j, out); }); return; }
      var a = {}, e = {}, ref = null;
      for (var x in n[1]) { var y = val(n[1][x], v); if (x === 'ref') ref = y; else if (/^on[A-Z]/.test(x)) e[x] = y; else a[x] = y; }
      var kids = []; flat(n[2], v, k, kids); out.push({ k: k, t: n[0], a: a, e: e, r: ref, c: kids });
    });
    return out;
  }
  var SVG = 'http://www.w3.org/2000/svg';
  function make(n, svg) {
    var el = n.t === 0 ? document.createTextNode(n.s) : svg || n.t === 'svg' ? document.createElementNS(SVG, n.t) : document.createElement(n.t);
    el.__k = n.k; el.__t = n.t; el.__a = {}; el.__e = {};
    return el;
  }
  function update(el, n, svg) {
    if (n.t === 0) { if (el.nodeValue !== n.s) el.nodeValue = n.s; return; }
    for (var x in n.a) {
      var y = n.a[x]; if (x === 'value' && /^(INPUT)$/.test(el.tagName) && el.type !== 'radio') { if (el.value !== String(y == null ? '' : y)) el.value = y == null ? '' : y; continue; }
      if (x === 'checked') { el.checked = !!y; continue; }
      if (el.__a[x] !== y) { el.__a[x] = y; if (y == null) el.removeAttribute(x); else el.setAttribute(x, y); }
    }
    for (var h in n.e) {
      if (!(h in el.__e)) (function (h) {
        var name = h.slice(2).toLowerCase(); if (name === 'change' && el.type !== 'radio') name = 'input';
        el.addEventListener(name, function (ev) { var f = el.__e[h]; if (typeof f === 'function') f(ev); });
      })(h);
      el.__e[h] = n.e[h];
    }
    patch(el, n.c, svg || n.t === 'svg');
    if (n.r && el.__r !== n.r) { el.__r = n.r; n.r(el); }
  }
  function patch(el, list, svg) {
    var old = {}; Array.prototype.forEach.call(el.childNodes, function (c) { old[c.__k] = c; });
    var at = el.firstChild;
    list.forEach(function (n) {
      var c = old[n.k]; if (!c || c.__t !== n.t) c = make(n, svg); else delete old[n.k];
      if (c === at) at = at.nextSibling; else el.insertBefore(c, at);
      update(c, n, svg);
    });
    for (var k in old) if (old[k].parentNode === el) { el.removeChild(old[k]); }
  }
  function queue() { if (waiting) return; waiting = true; Promise.resolve().then(function () { waiting = false; if (comp) draw(true); }); }
  function snap() { var o = {}; (cfg.back || []).forEach(function (k) { o[k] = comp.state[k]; }); return o; }
  var last = '';
  function draw(again) {
    if (cfg.after) cfg.after(comp);
    patch(root, flat(tree, comp.renderVals() || {}, 'r', []));
    if (cfg.back) { var s = JSON.stringify(snap()); if (again && s !== last) history.pushState(JSON.parse(s), ''); else if (!again) history.replaceState(JSON.parse(s), ''); last = s; }
    if (comp.componentDidUpdate) comp.componentDidUpdate();
  }
  window.dcStart = function (variants, config) {
    cfg = config || {}; var g = K.g;
    if (cfg.need && !cfg.need(g)) { location.replace(typeof cfg.go === 'function' ? cfg.go(g) : cfg.go); return; }
    var p = variants[cfg.pick ? cfg.pick(g) : 0];
    watch(); root = document.getElementById('app'); tree = p.tree; var c = new (p.make())();
    if (cfg.init) cfg.init(c, g); comp = c; draw(false);
    if (cfg.back) window.addEventListener('popstate', function (e) { if (!e.state) return; Object.assign(comp.state, e.state); last = JSON.stringify(snap()); draw(true); });
    // 戻るボタンで前の画面に戻ったとき、進みぐあいを反映する
    window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  };
})();
