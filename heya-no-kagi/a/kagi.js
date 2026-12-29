// 画面を出す係。進み方と答えの判定は nazo.js
const SAVE = 'heya-no-kagi', page = document.body.dataset.page, ROOT = document.body.dataset.r, app = document.getElementById('app');
const store = {get() { try { return localStorage.getItem(SAVE) || ''; } catch { return ''; } }, set(g) { try { localStorage.setItem(SAVE, JSON.stringify(g)); } catch {} }};
let g = yomu(store.get()), cam = new URLSearchParams(location.search).get('no');
g.log ||= {}; g.say ||= {}; g.yonda ||= {};
const norm = s => String(s || '').normalize('NFKC').toUpperCase().replace(/[\s-]/g, '').slice(0, 12);
const cond = s => (s || '').split(' ').filter(Boolean).every(c => { const n = c[0] === '!', k = n ? c.slice(1) : c; return n !== (k === 'no' ? !!g.no : g.mita.includes(k)); });
const fits = t => +t.dataset.lo <= g.dan && g.dan <= +t.dataset.hi && cond(t.dataset.if);
const $ = (s, r = app) => [...r.querySelectorAll(s)];
// まちがえた書きこみは、どのスレッドの、どの段で書いたか
const TH = {0: 'otoshimono', 1: 'toshi', 3: 'toshi', 4: 'toshi', 5: 'toshi', 6: 'toshi', 11: 'otoshimono'};
const extra = th => Object.keys(g.log).filter(d => TH[d] === th).reduce((a, d) => a + g.log[d].length, 0);

function draw() {
  const opened = hiraku(g, page);
  const all = [...document.querySelectorAll('body > template')].filter(t => !t.dataset.post);
  let list = opened ? all.filter(t => !('lock' in t.dataset) && fits(t)) : [];
  if (list.some(t => t.dataset.cam)) {
    const first = page === 'suizokukan-camera' ? 'H101' : g.dan === 11 ? 'A401' : 'A402', no = norm(cam) || first;
    list = [list.find(t => t.dataset.cam === no) || list.find(t => t.dataset.cam === '*') || list[0]];
  }
  const t = list[0] || all.find(x => 'lock' in x.dataset);
  app.replaceChildren(t.content.cloneNode(true));
  document.body.style.background = t.dataset.bg; document.body.style.color = app.style.color = t.dataset.ink; document.documentElement.style.background = t.dataset.bg;
  if (t.dataset.at) { if (t.dataset.at.startsWith('camera')) { if (!g.mita.includes(t.dataset.at)) g.mita.push(t.dataset.at); } else hiraku(g, t.dataset.at); }
  if (page === 'camera-a402' && !t.dataset.at) g.mita = g.mita.filter(x => x !== 'camera-a402' || seenBefore);
  $('[data-no]').forEach(e => { e.textContent = norm(cam); });
  $('[data-name]').forEach(e => { e.textContent = g.name || 'お客さま'; });
  $('[data-say]').forEach(e => { const s = g.say[e.dataset.say]; if (s) e.textContent = s; });
  $('section[data-lo], section[data-hi]').forEach(e => { e.hidden = g.dan < +(e.dataset.lo || 0) || g.dan > +(e.dataset.hi || 99); });
  logs(t.dataset.bg); tops(); search();
  store.set(g);
}
let unread = false, seenBefore = g.mita.includes('camera-a402');

// 書きこみ：まちがえた時の返事を足して、番号をふり直す
function logs(bg) {
  const make = (k, who, text) => {
    const a = document.querySelector(`template[data-post="${bg}|${k}"]`).content.firstElementChild.cloneNode(true);
    a.querySelector('p').textContent = text; a.dataset.added = '';
    if (k === 're') { a.querySelector('[data-who]').textContent = who; a.querySelector('[data-who]').nextElementSibling.textContent = 'ID:' + NAME_ID[who]; }
    return a;
  };
  let fresh = null;
  $('[data-log]').forEach(box => { const l = g.log[box.dataset.log] || []; l.forEach(([who, text]) => box.append(make(who ? 're' : 'me', who, text))); if (l.length && +box.dataset.log === g.dan) fresh = box; });
  const arts = $('article').filter(a => a.querySelector('[data-n]')); if (!arts.length || !$('[data-log], [data-say]').length) return;
  const from = +arts[0].querySelector('[data-n]').textContent; arts.forEach((a, i) => { a.querySelector('[data-n]').textContent = from + i; });
  $('[data-count]').forEach(e => { e.textContent = from + arts.length - 1; });
  $('[data-log]').forEach(b => { if (b === fresh) return; const w = b.previousElementSibling?.querySelector('[data-who]')?.parentElement.children[3]?.textContent; if (w && w !== 'いま') b.querySelectorAll('[data-who]').forEach(e => { e.parentElement.children[3].textContent = w; }); });
  // 新着は、いちばん新しい所だけ
  const added = $('[data-added]'), last = added[added.length - 1];
  if (fresh) $('[data-new]').forEach(e => { if (!fresh.contains(e) || e.closest('article') !== last) e.remove(); }); else added.forEach(a => a.querySelector('[data-new]')?.remove());
  $('[data-newc]').forEach(e => { const n = $('[data-new]').length; e.textContent = n ? `　新着 ${n}件` : ''; });
}
function tops() { // トップの返事の数と、新着の印（1回読んだら消す）
  $('[data-ret]').forEach(e => { e.textContent = +e.textContent + extra(e.dataset.ret); });
  $('[data-row]').forEach(li => { if (g.yonda[li.dataset.row] === mark()) li.querySelector('[data-new]')?.remove(); });
  if (page === 'toshi' || page === 'otoshimono') { unread = g.yonda[page] !== mark(); g.yonda[page] = mark(); }
}
const mark = () => [g.dan, !!g.no, g.mita.includes('camera-a402'), g.mita.includes('camera-a401'), g.mita.includes('dare')].join();

function search() { // IDでさがす
  const box = $('[data-found]')[0]; if (!box) return;
  const raw = new URLSearchParams(location.search).get('id'); if (!raw) return;
  const id = nara(raw).replace(/^id/, '').slice(0, 12); sagasu(g, id);
  const hit = JSON.parse(document.getElementById('ix').textContent).filter(p => p.id === id && p.lo <= g.dan && cond(p.c));
  $('[data-kekka]')[0].textContent = `ID:${id} の書きこみ ${hit.length}件`; $('[data-nashi]')[0].hidden = hit.length > 0;
  let th = ''; for (const p of hit) {
    if (p.th !== th) { const h = document.createElement('h2'); h.textContent = th = p.th; h.style.cssText = 'margin:0;padding:18px 16px 8px;font-size:15px;border-bottom:2px solid currentColor'; box.append(h); }
    box.insertAdjacentHTML('beforeend', p.h);
  }
}

function note(near, text) {
  let n = near.nextElementSibling; if (!n || !('note' in n.dataset)) { n = document.createElement('p'); n.dataset.note = ''; n.setAttribute('role', 'status'); near.after(n); }
  n.textContent = ''; requestAnimationFrame(() => { n.textContent = text; });
}
const look = e => { if (!e) return; e.tabIndex = -1; e.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); e.focus({preventScroll: true}); };
function send(text, near) { // 書きこむ、送る
  fresh(); // ほかのタブで進んでいても、新しい記録から
  const d = g.dan, r = kaku(g, text), onThread = page === TH[d] && (page === 'toshi' || page === 'otoshimono');
  if (r.ok) {
    if (onThread) g.say[d] = text.trim();
    store.set(g); draw(); cams();
    if (onThread) look($(`[data-say="${d}"]`)[0]?.closest('article')); else scrollTo(0, 0);
    return true;
  }
  if (onThread && r.who && r.who !== 'site') {
    const l = g.log[d] ||= []; l.push(['', text.trim()], [r.who, r.reply]); if (r.tsugi) l.push([r.tsugi.who, r.tsugi.reply]);
    if (l.length > 60) l.splice(0, l.length - 60);
    const back = r.tsugi ? 3 : 2; store.set(g); draw(); const a = $(`[data-log="${d}"] [data-added]`); look(a[a.length - back]);
  } else { store.set(g); if (r.reply) note(near, r.reply); }
  return false;
}
function cams() {}

app.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target, q = f.elements.q.value;
  if (f.dataset.kind === 'kaku') return send(q, f);
  if (!nara(q)) return note(f, f.dataset.kind === 'no' ? '番号を入れてください。' : 'IDを入れてください。');
  if (f.dataset.kind === 'sagasu') location.href = `${ROOT}sagasu/?id=${encodeURIComponent(q.trim().slice(0, 20))}`;
  else location.href = `${location.pathname}?no=${encodeURIComponent(norm(q))}`;
});
app.addEventListener('keydown', e => { // フォームの外の入力らんで、Enterをおした時
  if (e.key === 'Enter' && !e.isComposing && e.target.matches('input') && !e.target.form) { e.preventDefault(); $('[data-act]')[0]?.click(); }
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const row = b.parentElement;
  const put = f => { fresh(); f(); store.set(g); draw(); scrollTo(0, 0); };
  const act = {
    kaku: () => send(b.dataset.in ? document.getElementById(b.dataset.in).value : b.dataset.v, row),
    no: () => put(() => { g.no = true; }), modoru: () => { fresh(); g.no = false; store.set(g); window.open(ROOT + 'mypage/', '_blank'); },
    sumanai: () => { g.dan = 7; g.no = g.kagi = g.a403 = false; g.mita = g.mita.filter(x => x !== 'dare' && x !== 'camera-a401'); delete g.log[11]; store.set(g); location.href = ROOT + 'mypage/'; },
    saisho: () => { if (b.dataset.kakunin && !b.dataset.yes) { b.dataset.yes = 1; b.textContent = b.dataset.kakunin; return; } g = Object.assign(start(), {log: {}, say: {}, yonda: {}}); store.set(g); location.href = ROOT; },
    naiken: () => {
      const n = document.getElementById('nm').value.trim(), d = $('input[name=day]:checked')[0];
      if (!n) return note(row, 'お名前を入れてください。'); if (!d) return note(row, '内見の日をえらんでください。');
      g = Object.assign(yomu(store.get()), {name: n}); store.set(g); const r = kaku(g, d.value); store.set(g);
      if (r.ok) location.href = ROOT + 'mypage/'; else note(row, r.reply);
    },
  };
  act[b.dataset.act](); 
});
function fresh() { g = yomu(store.get()); g.log ||= {}; g.say ||= {}; g.yonda ||= {}; }
// ほかのタブで話が進んでいたら、もどってきた時に新しくする。変わっていなければ、書きかけの文字を消さない
const sugata = x => JSON.stringify([x.dan, !!x.no, x.name || '', ['camera-a402', 'camera-a401', 'dare'].map(k => x.mita.includes(k)), Object.values(x.log || {}).map(l => l.length), page === 'top' && x.yonda]);
const modotta = () => { if (document.visibilityState === 'visible' && sugata(yomu(store.get())) !== sugata(g)) location.reload(); };
document.addEventListener('visibilitychange', modotta); addEventListener('focus', modotta); addEventListener('pageshow', e => { if (e.persisted) modotta(); });
draw();
{ // 長いスレッドは、新しい書きこみの所から開く。上には、いつでも下へ行けるリンクを出す
  const arts = $('article'), hit = $('[data-new]')[0]?.closest('article') || arts[arts.length - 1];
  if ((page === 'toshi' || page === 'otoshimono') && arts.length > 6) {
    const a = document.createElement('a'); a.href = '#new'; a.textContent = '↓ 新しい書きこみへ'; a.style.cssText = 'color:inherit;font-size:14px;min-height:44px;display:flex;align-items:center;margin-bottom:-12px'; a.onclick = e => { e.preventDefault(); look(hit); };
    $('header')[0].append(a);
    if (unread) { history.scrollRestoration = 'manual'; addEventListener('load', () => hit.scrollIntoView({block: 'start'})); }
  }
}
