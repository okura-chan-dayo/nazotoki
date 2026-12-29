// 1枚の写真を、水の中のライブカメラのように動かす。
// 下のキャンバス：写真のゆれ、水の光、ざらつき（WebGL）。上のキャンバス：あわと魚の影（2D）。
{
const A = document.currentScript.src.replace(/[^/]*$/, ''); // 画像の置き場所
const FISH = [ // 出る時間（秒）、横切る秒数、大きさ（画面の幅との割合）、高さ（0が上）、右向きか
  {at: 2,  dur: 13, size: .36, y: .70, right: false},
  {at: 17, dur: 9,  size: .13, y: .27, right: true},
  {at: 18, dur: 10, size: .10, y: .34, right: true},
];
const LOOP = 30; // 魚の動きは、30秒でくり返す
// 過去の映像の魚：その場でゆれる（数は、いつでも1、2、3、5匹に見える）。x, y は画面の中の場所
const HOVER = [
  {x: .755, y: .811, size: .195}, {x: .703, y: .171, size: .124, right: true}, {x: .840, y: .186, size: .098},
  {x: .098, y: .469, size: .078, right: true}, {x: .586, y: .830, size: .111, right: true},
];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const load = src => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = A + src; });

const VS = 'attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 u;uniform sampler2D img;uniform float t;uniform vec4 at[3];uniform vec2 by[3];
float wave(vec2 p){return sin(p.x*9.+t*.9+sin(p.y*7.-t*.6)*1.4)*sin(p.y*11.-t*.7+sin(p.x*6.+t*.5)*1.6);}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float net(vec2 p){float v=0.;vec2 q=p;for(int i=0;i<3;i++){float k=float(i);q+=vec2(sin(q.y*1.7+t*.35+k),cos(q.x*1.5-t*.3+k*2.));v+=1./(.75+abs(sin(q.x+q.y*.6+t*.25)*2.2));}return v/3.;}
void main(){
  vec2 d=vec2(wave(u*1.1),wave(u.yx*1.3+3.7))*.0024+vec2(sin(u.y*26.+t*1.7),0.)*.0007;
  vec2 q=u*.985+.0075+d,q0=q;
  for(int i=0;i<3;i++){float w=1.-smoothstep(.25,1.,length((q0-at[i].xy)/at[i].zw));q-=by[i]*w;}
  q=clamp(q,0.,1.);
  vec3 c=vec3(texture2D(img,q+vec2(.0009,0.)).r,texture2D(img,q).g,texture2D(img,q-vec2(.0009,0.)).b);
  float n=net(u*vec2(7.,5.));
  c+=vec3(.05,.11,.13)*smoothstep(.45,1.25,n)*(.3+.7*(1.-u.y));
  float ray=pow(clamp(sin((u.x+u.y*.35)*8.+sin(t*.23)*1.5)*.5+.5,0.,1.),5.)*(1.-u.y);
  c+=vec3(.05,.12,.15)*ray*(.7+.3*sin(t*.4));
  c*=1.+.018*sin(t*2.1)*sin(t*.73);
  c+=(hash(floor(u*vec2(480.,320.))+floor(t*12.))-.5)*.03;
  vec2 e=u-.5;c*=1.-dot(e,e)*.42;
  gl_FragColor=vec4(c,1.);}`;

// ふつうの日の男の人：写真の中の丸い所だけを、少しずらして動かす
// [まん中x, y, 丸の横, たて, 右へ, 下へ, 動き方]（1200×800の中のピクセル）
const beat = (t, every, len) => { const k = (t % every) / len; return k < 1 ? Math.sin(k * Math.PI) ** 2 : 0; }; // ときどき1回だけ
const HOW = {
  iki: t => .5 - .5 * Math.cos(t * 1.45),                       // 息
  taberu: t => beat(t + 1, 4.6, 2.2),                            // 口に運ぶ
  kaku: t => (Math.sin(t * 8.3) + .6 * Math.sin(t * 13.1)) * (t % 6 < 4.4 ? 1 : 0) * .6, // 書いて、少し止まる
  haku: t => Math.sin(t * 2.3),                                  // はく
  gacha: t => (t % 6.5 < 1.5 ? Math.sin(t * 19) * Math.sin(t % 6.5 / 1.5 * Math.PI) : 0), // ノブを回す
  nobasu: t => .5 - .5 * Math.cos(t * 1.1),                      // のばす
  tatamu: t => beat(t, 3.8, 2.6), kazaru: t => beat(t, 3.4, 1.8),
};
const MOVE = {
  '3fcbe0e6a51df30b.jpg': [[295, 470, 75, 105, 0, -3.5, 'iki'], [345, 505, 45, 35, 0, -3, 'taberu']],
  'f62fa3535cc91c0d.jpg': [[668, 535, 42, 45, -5, -9, 'taberu'], [655, 470, 60, 60, -2, 4, 'taberu'], [700, 540, 60, 80, 0, -2.5, 'iki']],
  'f881b0d4a64ad678.jpg': [[310, 495, 90, 45, 0, -4, 'iki']],
  '1a31967fb68e4b40.jpg': [[640, 535, 45, 42, 3, -8, 'taberu'], [655, 470, 60, 55, -2, 4, 'taberu'], [705, 530, 60, 80, 0, -2.5, 'iki']],
  '88476f115ab30de9.jpg': [[722, 530, 38, 34, -5, -6, 'kazaru'], [778, 490, 70, 90, 0, -3, 'iki']],
  '6d034b3404371ee3.jpg': [[573, 524, 30, 26, 3, 1.5, 'kaku'], [630, 480, 75, 90, 0, -3, 'iki']],
  '64a3565518842327.jpg': [[800, 685, 78, 190, 8, 0, 'haku'], [720, 430, 80, 130, 3, 0, 'haku']],
  'a95f892e18773a6a.jpg': [[752, 424, 30, 28, 2, 4, 'gacha'], [788, 380, 55, 100, -2.5, 0, 'gacha'], [788, 380, 55, 100, 0, -2, 'iki']],
  '913977186bdad490.jpg': [[765, 530, 95, 75, 7, 5, 'nobasu']],
  '202705848422203a.jpg': [[732, 612, 75, 36, 0, -6, 'tatamu'], [730, 505, 75, 85, 0, 5, 'tatamu']],
  'a28272a6c8ae95a7.jpg': [[667, 480, 60, 60, 0, -4.5, 'iki']],
};

function makeWater(water, img, moves = []) {
  const gl = water.getContext('webgl', {antialias: false, preserveDrawingBuffer: true});
  if (!gl) return () => {};
  const pr = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); water.remove(); return () => {}; }
    gl.attachShader(pr, o);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
  const ut = gl.getUniformLocation(pr, 't'), ub = gl.getUniformLocation(pr, 'by');
  gl.uniform4fv(gl.getUniformLocation(pr, 'at'), [0, 1, 2].flatMap(i => moves[i] ? [moves[i][0] / 1200, moves[i][1] / 800, moves[i][2] / 1200, moves[i][3] / 800] : [0, 0, 1, 1]));
  return (t, next) => { if (next) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, next); gl.viewport(0, 0, water.width, water.height); gl.uniform1f(ut, t); gl.uniform2fv(ub, [0, 1, 2].flatMap(i => { const m = moves[i]; if (!m) return [0, 0]; const k = HOW[m[6]](t); return [m[4] * k / 1200, m[5] * k / 800]; })); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
}

// あわ：3つの列から上がる
const rnd = n => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
const BUB = Array.from({length: 46}, (_, i) => ({
  x: [.12, .88, .955][i % 3] + (rnd(i) - .5) * .05, r: .0016 + rnd(i + 50) ** 2 * .0052,
  s: 9 + rnd(i + 90) * 9, o: rnd(i + 130), w: rnd(i + 170) * 6.3,
}));
function bubbles(c2, t, W, H) {
  for (const b of BUB) {
    const k = (t / b.s + b.o) % 1, y = (1.04 - k * 1.1) * H, r = b.r * W * (.75 + k * .5);
    const x = (b.x + Math.sin(t * 1.6 + b.w + k * 9) * .005) * W;
    c2.beginPath(); c2.arc(x, y, r, 0, 6.3); c2.fillStyle = 'rgba(150,215,235,.16)'; c2.fill();
    c2.lineWidth = Math.max(.6, r * .22); c2.strokeStyle = 'rgba(200,238,248,.5)'; c2.stroke();
    c2.beginPath(); c2.arc(x - r * .35, y - r * .35, r * .28, 0, 6.3); c2.fillStyle = 'rgba(255,255,255,.75)'; c2.fill();
  }
}
// 魚の影：たてに細く切って、しっぽほど大きくゆらす。1度べつの紙に描いてから、うすくして重ねる
const tmp = document.createElement('canvas'), ct = tmp.getContext('2d');
function fish(c2, img, x, y, w, right, t, speed, tilt, alpha) {
  w = Math.round(w); if (w < 2) return; const h = w * img.height / img.width, q = img.width / w;
  tmp.width = Math.ceil(w) + 4; tmp.height = Math.ceil(h * 1.4);
  for (let i = 0; i < w; i += 2) { // 画面の2ピクセルずつ切る。重ねないので、つぎ目が出ない
    const a = i / w, dy = Math.sin(t * speed - a * 4) * a * a * h * .13, n = Math.min(2, w - i);
    ct.drawImage(img, i * q, 0, n * q, img.height, i, h * .2 + dy, n, h);
  }
  c2.save(); c2.translate(x, y); if (right) c2.scale(-1, 1); c2.rotate(tilt);
  c2.globalAlpha = alpha; c2.drawImage(tmp, -w / 2, -h * .7); c2.restore();
}
function broken(c2, water, s, W, H) { // 映像が切れる：0.25秒だけ乱れて、まっ暗になる
  c2.fillStyle = '#02070B'; c2.fillRect(0, 0, W, H);
  if (s < .25) {
    const n = Math.floor(s * 24), h = H / 18;
    for (let i = 0; i < 18; i++) c2.drawImage(water, 0, i * h, W, h, (rnd(i + n * 31) - .5) * W * .22, i * h, W, h + 1);
    for (let i = 0; i < 7; i++) { c2.fillStyle = `rgba(215,238,245,${.15 + rnd(i + n * 17) * .5})`; c2.fillRect(0, rnd(i * 3 + n * 7) * H, W, H * (.004 + rnd(i + n) * .02)); }
  } else if (s < .37) { // 古いテレビのように、横線になって消える
    const k = 1 - (s - .25) / .12; c2.fillStyle = 'rgba(225,244,250,.9)'; c2.fillRect(W * (1 - k) / 2, H / 2 - H * .003, W * k, H * .006);
  }
}
function passing(c2, img, t, W, H) { // A402：手前を通りすぎる
  for (const f of FISH) {
    const k = ((t % LOOP) - f.at) / f.dur; if (k < 0 || k > 1) continue;
    const w = f.size * W, x = f.right ? -w + k * (W + 2 * w) : W + w - k * (W + 2 * w);
    fish(c2, img, x, (f.y + Math.sin(k * 7) * .018) * H, w, f.right, t, 5.2 - f.size * 4, Math.cos(k * 7) * .03, f.size > .2 ? .9 : .8);
  }
}
function hovering(c2, img, t, W, H, n) { // 過去の映像：その場にとどまる
  HOVER.slice(0, n).forEach((f, i) => {
    const s = t * .5 + i * 2.1;
    fish(c2, img, (f.x + Math.sin(s) * .014) * W, (f.y + Math.sin(s * 1.3) * .01) * H, f.size * W, f.right, t + i, 3.2, Math.cos(s * 1.3) * .03, .9);
  });
}

// 過去の映像：くもったガラスに、手が1画ずつ字を書く。字は中の人から見た向きで持ち、左右を反対にして描く
const STROKE = {"タ":[[[0.42,0.04],[0.36,0.2],[0.25,0.38],[0.1,0.55]],[[0.35,0.21],[0.6,0.2],[0.84,0.18]],[[0.84,0.18],[0.77,0.42],[0.62,0.64],[0.42,0.83],[0.16,0.98]],[[0.33,0.41],[0.48,0.5],[0.62,0.61]]],"ス":[[[0.16,0.14],[0.45,0.13],[0.8,0.1],[0.72,0.32],[0.55,0.58],[0.33,0.8],[0.08,0.96]],[[0.54,0.6],[0.72,0.76],[0.92,0.95]]],"ケ":[[[0.36,0.08],[0.31,0.24],[0.21,0.41],[0.06,0.56]],[[0.29,0.28],[0.55,0.27],[0.94,0.24]]],"テ":[[[0.24,0.1],[0.5,0.09],[0.78,0.07]],[[0.06,0.38],[0.45,0.36],[0.94,0.33]],[[0.52,0.37],[0.5,0.6],[0.42,0.8],[0.24,0.97]]]};
const DRIP = {"タ":[[0.1,0.55,60],[0.18,0.98,70]],"ス":[[0.08,0.96,60]],"ケ":[[0.06,0.56,70]],"テ":[[0.06,0.38,50]]};
Object.assign(STROKE, {'影': [], '空': []}); Object.assign(DRIP, {'影': [], '空': []}); // 影：立っているだけ。空：だれもいない
const PLACE = {'影': [440, 270, 330, 140], '空': [440, 270, 330, 140], 'タ': [430, 285, 330, 130], 'ス': [450, 245, 330, 165], 'ケ': [400, 265, 330, 95], 'テ': [440, 250, 330, 145]}; // 字の左上、大きさ、体の場所（1200×800の中）
const CUT = {'ケ': {line: [[.63, .26], [.62, .48], [.53, .72], [.32, .96]]}}; // 3画目のとちゅうで、映像がブチッと切れる
const BLACK = 3.2; // 切れたあと、まっ暗な秒数
const WIN = [56, 105, 1053, 610]; // 窓の中
const TIP = [207, 36]; // 手の絵の中の、指先の場所
const HOLD = 5.5; // 書いたあと、字を見せておく秒数
const ease = k => k * k * (3 - 2 * k), clamp = k => Math.max(0, Math.min(1, k)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function curve(p) { // 点を、なめらかな線にする
  const q = [p[0], ...p, p[p.length - 1]], o = [];
  for (let i = 1; i < q.length - 2; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, [a, b, c, e] = q.slice(i - 1, i + 3);
    o.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3)));
  }
  o.push(p[p.length - 1]); return o;
}
async function makeWriting(ch) {
  const [heya, atama, karada, ude, te] = await Promise.all(['fadc075a3b0a5f35.jpg', '5992f1a90b0656cd.png', '734bac7fbff76dfb.png', '771b7272a7e40bac.png', 'bb72ac8361479496.png'].map(load));
  const [ox, oy, S, body] = PLACE[ch], cut = CUT[ch], at = ([x, y]) => [ox + (1 - x) * S, oy + y * S];
  const lines = [...STROKE[ch], ...(cut ? [cut.line] : [])].map(p => curve(p).map(at));
  const rest = [ox - 40, oy + S + 190];
  // 時間の表：手を上げる → 1画書く → 次の画へうつる → … → 手をおろす
  const acts = []; let t0 = 1, pos = rest;
  const add = (kind, dur, x) => { acts.push({kind, from: t0, dur, ...x}); t0 += dur; };
  for (const l of lines) {
    const len = l.reduce((s, p, i) => i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0, 0);
    add('move', pos === rest ? 1.3 : .55, {a: pos, b: l[0], first: pos === rest}); add('draw', .35 + len / 230, {l}); add('stay', .12, {p: l[l.length - 1]}); pos = l[l.length - 1];
  }
  let done, off = Infinity, total;
  if (cut) { const a = acts[acts.length - 2]; off = a.from + a.dur * .46; done = Infinity; total = off + BLACK; } // ease(.46) で線の4わりくらい
  else { add('stay', .7, {p: pos}); done = t0; add('move', 1.5, {a: pos, b: rest, last: true}); total = t0 + HOLD; }
  const out = document.createElement('canvas'), ink = document.createElement('canvas'), man = document.createElement('canvas');
  out.width = ink.width = man.width = 1200; out.height = ink.height = man.height = 800;
  const c = out.getContext('2d'), k = ink.getContext('2d'), m = man.getContext('2d'); k.lineCap = k.lineJoin = 'round';
  const drawInk = (t, w, color) => { // 書けたところまでの字
    k.strokeStyle = color; k.lineWidth = w;
    for (const a of acts) if (a.kind === 'draw' && t > a.from) {
      const n = clamp((t - a.from) / a.dur), end = Math.max(1, Math.round(ease(n) * (a.l.length - 1)));
      k.beginPath(); a.l.slice(0, end + 1).forEach((p, i) => i ? k.lineTo(...p) : k.moveTo(...p)); k.stroke();
    }
    for (const [x, y, len] of DRIP[ch]) { // たれる水
      const g = ease(clamp((t - done) / 3.5)); if (!(g > 0)) continue;
      const [X, Y] = at([x, y]); k.lineWidth = w * .3; k.beginPath(); k.moveTo(X, Y); k.lineTo(X + 2, Y + len * .8 * g); k.stroke();
      k.beginPath(); k.arc(X + 2, Y + len * .8 * g, w * .26, 0, 6.3); k.fillStyle = color; k.fill();
    }
  };
  const hand = t => { // 指先の場所と、ガラスへの近さ（1＝さわっている）
    for (const a of acts) if (t < a.from + a.dur) {
      const n = clamp((t - a.from) / a.dur);
      if (a.kind === 'draw') return [a.l[Math.max(1, Math.round(ease(n) * (a.l.length - 1)))], 1];
      if (a.kind === 'stay') return [a.p, 1];
      return [mix(a.a, a.b, ease(n)), a.first ? n * n : a.last ? (1 - n) ** 2 : 1 - .45 * Math.sin(n * Math.PI)];
    }
    return [rest, 0];
  };
  const paste = (src, alpha) => { c.globalAlpha = alpha; c.drawImage(src, 0, 0); c.globalAlpha = 1; };
  const draw = time => {
    const t = time % total, [p, near] = hand(t);
    c.drawImage(heya, 0, 0, 1200, 800);
    c.save(); c.beginPath(); c.rect(...WIN); c.clip();
    // 体は、手より少しおくれて同じほうへ動く。手が遠いほど、腰からかたむく
    const mid = [ox + S / 2 - 40, oy + S / 2];
    const late = (from, to) => { let x = 0, y = 0, z = 0; for (let i = 0; i < 10; i++) { const [q, n] = hand(Math.max(0, t - from - (to - from) * i / 9)); x += q[0] / 10; y += Math.min(q[1], oy + S + 60) / 10; z += n / 10; } return [x - mid[0], y - mid[1], z]; };
    const [lx, ly, lz] = late(0, 1.1), [hx, hy] = late(.2, 1.5);
    const px = body + 310 + lx * .085 + Math.sin(time * .5) * 3, py = 850 + ly * .035 + Math.sin(time * 1.5) * 2; // 腰の場所
    const lean = lx * .00018 + Math.sin(time * .7) * .004, size = 1 + .012 * lz;
    m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, 1200, 800);
    m.translate(px, py); m.rotate(lean); m.scale(size, size); m.drawImage(karada, -310, -722);
    const cs = Math.cos(lean) * size, sn = Math.sin(lean) * size, sh = [px - 160 * cs + 347 * sn, py - 160 * sn - 347 * cs]; // 肩
    m.translate(0, -400); m.rotate(hx * .00025); m.translate(hx * .015, hy * .02); m.drawImage(atama, -310, -322); // 首から上は、もう少しおくれる
    c.globalAlpha = ch === '空' ? 0 : .8; c.drawImage(man, 0, 0); c.globalAlpha = 1;
    const el = [p[0] - 118, p[1] + 262], dx = el[0] - sh[0], dy = el[1] - sh[1], len = Math.hypot(dx, dy);
    c.save(); c.translate(...sh); c.rotate(Math.atan2(dy, dx)); c.globalAlpha = STROKE[ch].length ? .4 + .6 * near : 0; c.drawImage(ude, -75, -90, len + 150, 180); c.restore();
    k.clearRect(0, 0, 1200, 800); drawInk(t, 30, '#0A2C3C'); paste(ink, .28);
    k.clearRect(0, 0, 1200, 800); drawInk(t, 20, '#DDF3F8'); paste(ink, .6);
    if (near > .01) { c.globalAlpha = near; c.drawImage(te, p[0] - TIP[0], p[1] - TIP[1] + (1 - near) * 14); c.globalAlpha = 1; }
    c.restore();
    const dark = Math.max(1 - t / .6, cut ? 0 : 1 - (total - t) / .6); // 映像のつなぎ目は、1度暗くなる
    if (dark > 0) { c.fillStyle = `rgba(3,14,24,${dark})`; c.fillRect(0, 0, 1200, 800); }
    return out;
  };
  return {draw, show: cut ? off - .05 : done - .1, off: time => time % total - off};
}

// A401：男の人が「しーっ」としている。ゆっくり息をして、ときどきまばたきする（make_naoki.py で作ったコマ）
async function makeHito() {
  const [room, koma] = await Promise.all(['9e0dd497e7310f3b.jpg', '6893ac875ca82361.jpg'].map(load));
  const out = document.createElement('canvas'), c = out.getContext('2d'); out.width = 1080; out.height = 720;
  const at = s => s < 2.6 ? 28 * (.5 - .5 * Math.cos(s / 2.6 * Math.PI)) : s < 3.2 ? 28 + 7 * Math.sin((s - 2.6) / .6 * Math.PI) : 28 * (.5 + .5 * Math.cos(Math.min(1, (s - 3.2) / 2.6) * Math.PI));
  return {show: 1, off: () => -1, draw: t => {
    const i = Math.max(0, Math.min(35, Math.round(at(t % 6.2))));
    c.drawImage(room, 0, 0); c.drawImage(koma, i % 6 * 300, Math.floor(i / 6) * 478, 300, 478, 360, 186, 300, 478); return out;
  }};
}

// <div class="cam" data-photo="写真" data-fish="とどまる魚の数（なければ、通りすぎる魚）" data-moji="くもったガラスに書く字">
async function start(cam, fi, fixed) {
  const writing = cam.dataset.moji ? await makeWriting(cam.dataset.moji) : 'naoki' in cam.dataset ? await makeHito() : null;
  const photo = writing ? writing.draw(writing.show) : await load(cam.dataset.photo), n = +cam.dataset.fish || 0;
  const water = document.createElement('canvas'), front = document.createElement('canvas');
  cam.prepend(water, front);
  const c2 = front.getContext('2d'), draw = makeWater(water, photo, MOVE[cam.dataset.photo]);
  const size = () => {
    const r = cam.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    for (const c of [water, front]) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); }
  };
  const frame = t => {
    const W = front.width, H = front.height;
    if (!W || !H) return; // 片づけた映像
    draw(t, writing && writing.draw(t)); c2.clearRect(0, 0, W, H); bubbles(c2, t, W, H);
    const s = writing ? writing.off(t) : -1;
    if (s >= 0) { c2.clearRect(0, 0, W, H); return broken(c2, water, s, W, H); }
    if (cam.dataset.fish === '0') return; // 魚のいない日
    n ? hovering(c2, fi, t, W, H, n) : passing(c2, fi, t, W, H);
  };
  let now = +fixed || (writing ? writing.show : 7), seen = true;
  size(); frame(now);
  new ResizeObserver(() => { size(); frame(now); }).observe(cam);
  if (fixed || still) return;
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; }).observe(cam); // 見えていない映像は止める
  const t0 = performance.now(); let last = 0;
  const loop = ms => {
    if (!cam.isConnected) { water.getContext('webgl')?.getExtension('WEBGL_lose_context')?.loseContext(); return; } // ほかの日をえらんだら、前の映像は片づける
    if (seen && ms - last > 30) { last = ms; now = (ms - t0) / 1000; frame(now); }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const fixed = new URLSearchParams(location.search).get('t'); // 見た目をたしかめる用
const fishImage = load('e10f08158caae497.png');
const play = cam => fishImage.then(fi => start(cam, fi, fixed)).catch(e => console.error(e));
document.querySelectorAll('.cam').forEach(play);

// 過去の映像：カレンダーで日にちをえらぶ
// 休館日（第2、第4火曜日と、2月14日、15日）は暗い部屋。ほかの日は、明るい部屋でくらす男の人
const CLOSED = {'11-10': ['タ', 1], '11-24': ['ス', 2], '12-8': ['ケ', 3], '12-22': ['テ', 5], '1-12': ['影', 5], '1-26': ['影', 5], '2-9': ['空', 0], '2-14': ['空', 0], '2-15': ['空', 0]};
const LIFE = {
  hon: ['3fcbe0e6a51df30b.jpg', 'ソファで本を読む男の人'], gohan: ['f62fa3535cc91c0d.jpg', 'ごはんを食べる男の人'], neru: ['f881b0d4a64ad678.jpg', 'ソファでねている男の人'],
  kaku: ['6d034b3404371ee3.jpg', '机で何かを書く男の人'], souji: ['64a3565518842327.jpg', 'ほうきで床をはく男の人'], stretch: ['913977186bdad490.jpg', '床でストレッチをする男の人'],
  towel: ['202705848422203a.jpg', 'タオルをたたむ男の人'], door: ['a95f892e18773a6a.jpg', 'ドアの前に立ち、ノブをにぎる男の人'], hiza: ['a28272a6c8ae95a7.jpg', 'かべの前で、ひざをかかえる男の人'],
  xmas: ['88476f115ab30de9.jpg', 'クリスマスツリーをかざる男の人'], shougatsu: ['1a31967fb68e4b40.jpg', 'おぞうにを食べる男の人'],
};
const SPECIAL = {'12-25': 'xmas', '1-1': 'shougatsu'};
// 11月24日までは、のんびりした日だけ。そのあとは、ドアの前やひざをかかえる日がまざる
const EARLY = ['hon', 'gohan', 'souji', 'neru', 'stretch', 'towel', 'hon', 'kaku', 'gohan', 'stretch', 'neru'];
const LATER = ['kaku', 'door', 'gohan', 'hon', 'hiza', 'towel', 'neru', 'door', 'souji', 'kaku', 'hiza', 'gohan', 'stretch'];
const life = key => { if (SPECIAL[key]) return LIFE[SPECIAL[key]]; const d = Math.round((Date.parse(iso(key)) - Date.parse(FIRST)) / 864e5); return LIFE[d < 21 ? EARLY[d % 11] : LATER[(d - 21) % 13]]; };
const FIRST = '2026-11-03', TODAY = '2027-02-16', MOVED = '2027-02-01'; // 映像の始まり、いま、男の人が引っこした日
const YEAR = {11: 2026, 12: 2026, 1: 2027, 2: 2027};
const cal = document.getElementById('cal'), view = document.getElementById('view'), day = document.getElementById('day');
let month = 2, chosen = '';
const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), {textContent: text}, props);
const iso = key => { const [m, n] = key.split('-'); return `${YEAR[m]}-${m.padStart(2, 0)}-${n.padStart(2, 0)}`; };
const has = key => iso(key) >= FIRST && iso(key) <= TODAY;
function show(key) {
  chosen = key; const [m, n] = key.split('-'), shut = CLOSED[key], cam = el('div', '', {className: 'cam'});
  let alt, src = '307b23b5df49cda1.jpg', fishes = '';
  if (shut) {
    src = 'fadc075a3b0a5f35.jpg'; cam.dataset.moji = shut[0]; fishes = shut[1];
    alt = shut[0] === '空' ? '暗い部屋。だれもいない' : shut[0] === '影' ? '暗い部屋に、人の影が立っている' : '暗い部屋の、くもったガラス。人の影が、ガラスに字を書いていく'; alt += `。手前に魚の影が${fishes}つ`;
  } else if (iso(key) >= MOVED) { alt = '明るい部屋。だれもいない。魚もいない'; fishes = 0; }
  else { const [f, a] = life(key); alt = `明るい部屋。${a}`; src = f; }
  if (!shut) cam.dataset.photo = src;
  cam.style.backgroundImage = `url(${A}${src})`; if (fishes !== '') cam.dataset.fish = fishes;
  cam.setAttribute('role', 'img'); cam.setAttribute('aria-label', alt);
  const w = '日月火水木金土'[new Date(iso(key) + 'T00:00').getDay()];
  view.replaceChildren(cam); day.textContent = `${YEAR[m]}年${m}月${n}日（${w}）${shut ? '　休館日' : ''}`; play(cam); drawCal();
}
function drawCal() {
  const tabs = el('div', '', {className: 'tabs'}), grid = el('div', '', {className: 'grid'});
  for (const m of [11, 12, 1, 2]) {
    const b = el('button', `${m}月`, {type: 'button', onclick: () => { month = m; drawCal(); cal.querySelector('[aria-pressed=true]').focus({preventScroll: true}); }}); b.setAttribute('aria-pressed', m === month); tabs.append(b);
  }
  const blank = new Date(YEAR[month], month - 1, 1).getDay(), last = new Date(YEAR[month], month, 0).getDate();
  for (const w of '日月火水木金土') grid.append(el('b', w));
  for (let i = 0; i < blank; i++) grid.append(el('i', ''));
  for (let n = 1; n <= last; n++) {
    const key = `${month}-${n}`;
    if (!has(key)) { grid.append(el('span', n)); continue; }
    const b = el('button', n, {type: 'button', onclick: () => show(key)}); if (CLOSED[key]) { b.className = 'shut'; b.append(el('small', '休')); } b.setAttribute('aria-label', `${month}月${n}日${CLOSED[key] ? '（休館日）' : ''}の映像を見る`); if (key === chosen) b.setAttribute('aria-current', 'true'); grid.append(b);
  }
  cal.replaceChildren(tabs, el('h2', `${YEAR[month]}年${month}月`), grid);
  cal.append(el('p', '休：休館日'));
}
const first = new URLSearchParams(location.search).get('d');
if (cal) { if (first) { month = +first.split('-')[0]; if (has(first)) show(first); } drawCal(); }
}
