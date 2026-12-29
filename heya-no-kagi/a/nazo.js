// 「とある部屋の鍵」の進み方と、答えの判定。4つのサイトが、同じ1つの記録を使う
const DAN = ['拾う', '廊下', '内見の日', '封筒A', 'ID', 'タスケテ', 'なおき', '住む', '契約', '裏表紙', '明かり', '最後の鍵', 'おわり'];
// ページと、そのページが開く段。段が足りない時は「このページは、まだ見られません」を出す
const PAGE = {
  top: 0, otoshimono: 0, oheya: 0, 'oheya-mae': 0, keshiki: 0, tenki: 0, zatsudan: 0, osusume: 0, uchu: 0, toshi: 0,
  site: 0, suizokukan: 0, map: 0, okyakusama: 0, 'suizokukan-camera': 0, hint: 0,
  moushikomi: 2, mypage: 3, 'camera-a402': 4, kako: 5, 'id-search': 5, keiyaku: 8, 'keiyaku-2': 9, heya: 10, 'camera-a401': 11, kagi2: 11, dare: 12, news: 12,
};
const start = () => ({dan: 0, mita: []});
const nara = s => String(s).normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/[\s、。,.!?「」『』・:ー~-]/g, '');
const has = (s, ...w) => w.some(x => s.includes(x));
const no = (who, reply) => ({ok: false, who, reply}), yes = {ok: true};

// 都市伝説スレッドの外観写真には、窓がなく、3階建てに見える。そこに気づいた人への返事に使う
const MADONASHI = /(窓|まど)[がはもの]?(全然|ぜんぜん|(1|一|ひと)つも|どこにも)?(ない|無い|無し|なし|ありません|見当たらない|見えない)/;
const SANGAI = /(3|三|さん)(階|かい)|(4|四)階(建て)?(が|は|も|に|じゃ|では)?(ない|無い|ありません|見えない)/;

const HANTEI = [
  s => has(s, '鍵', 'かぎ', 'カギ') && has(s, '拾', 'ひろ', '見つけ', 'みつけ') ? yes : no('', '拾った物を、書きこんでください。'),
  s => has(s, '廊下', 'ろうか', 'ろう下', '廊か', '通路') ? yes : MADONASHI.test(s) && !has(s, '寝室', '部屋', '台所', '風呂', '浴室', 'といれ') ? no('ishii', '本当だ、外から見ると窓がないですね…。じゃあ、部屋の中の窓は、どこにあるんでしょう。') : SANGAI.test(s) ? no('matsuda', '4階建てのはずなのに、変ですね。部屋の中にも、おかしい所がありませんか。') : has(s, '窓', 'まど') ? no('ishii', '窓、ですか。窓の、何がおかしいんでしょう。') : has(s, '家賃', 'やちん') ? no('ishii', '家賃は、調べたけどふつうでした。') : has(s, '海', 'うみ') ? no('sato', '海、きれいですよね。海の、何がおかしいんでしょう。') : has(s, 'トイレ', 'といれ', '風呂', 'ふろ', '浴室', '台所') ? no('matsuda', 'お風呂もトイレも台所も、ちゃんとありますね。') : has(s, '玄関', 'げんかん', 'どあ', '入口') ? no('matsuda', '玄関は、ふつうに見えます。') : no('tanaka', 'うーん、そこはふつうかも。'),
  (s, g) => { // 日にちは4つしかない。はずしたら、水族館のサイトを見るまで送れない
    if (g.matsu && !g.mita.includes('suizokukan')) return no('site', '水族館のサイトで、休館日をたしかめてください。');
    if (s === '16') return yes;
    g.matsu = true; g.mita = g.mita.filter(x => x !== 'suizokukan');
    return no('site', 'その日は、ご案内ができません。もう一度お選びください。');
  },
  (s, g) => { // 紙には「4階ぶん下ります」とあるので、建物の名前も書いてもらう。「なんの建物の？」に「水族館」とだけ返してもよい
    const doko = has(s, '水族館', 'すいぞくかん'), nankai = /地下(4|四)|ちか(4|よん)|b4/.test(s), hoka = has(s, '病院', 'びょういん', '駅', 'すーぱー', '学校', 'まんしょん', 'めぞん');
    const mou = g.doko; // もう「水族館」と書いた人には、階だけを聞く
    if (hoka && !doko) return no('sato', 'そこに、そんな部屋ありましたっけ。もう一度、行き方を地図でたどってみてください。');
    if ((doko || mou) && /地下(1|2|3|一|二|三)|b[123]/.test(s)) return no('sato', '地下3階までは、行ったことあります。A402は、なかったです。');
    if (doko) g.doko = true; if (nankai) g.nankai = true;
    if (g.doko && g.nankai && (doko || nankai)) return yes;
    const yon = /(4|四|よん)(階|かい)|^(4|四)$/.test(s);
    if (g.doko && g.yon && has(s, '下', 'した', 'ちか')) return yes;
    if (g.doko && yon) { g.yon = true; return no('matsuda', '水族館の4階？ 上ですか、下ですか。'); }
    if (nankai) return no('ishii', '地下4階って、なんの建物の？');
    if (doko) return {...no('matsuda', '水族館の、何階ですか？'), han: true};
    if (mou) return no('matsuda', '水族館の、何階に着きますか？');
    if (yon) return no('ishii', '4階って、なんの建物の？');
    return has(s, 'a402') ? no('tanaka', 'A402は、部屋の番号ですよね。その部屋、どの建物にあるんでしょう。') : no('ishii', 'その行き方、どこに着くんでしょう。どの建物ですか。');
  },
  s => has(s, 'r7mk') ? yes : has(s, 'kobayashi', 'こばやし', '小林', 'suzuki', 'すずき') ? no('tanaka', '名前じゃなくて、IDでお願いします。') : /[a-z]\d[a-z]{2}/.test(s) ? no('tanaka', 'その人は、部屋の中のことは書いていませんでした。') : no('tanaka', '名前の横にある、4文字のIDです。'),
  (s, g) => {
    const ok = has(s, 'たすけて', '助けて');
    if (ok && !g.mita.includes('kako')) return no('ishii', 'それ、どこに書いてありました？ 過去の映像、見ました？');
    return ok ? yes : [...'たすけて'].every(c => s.includes(c)) ? no('sato', '字は合ってそうです。日にちの古い順だと、どうなりますか。') : /^[たすけて]{2,3}$/.test(s) ? no('matsuda', 'まだ、足りない字がありませんか。') : has(s, 'help', 'sos', 'にげて', '逃げて') ? no('sato', 'そう読めました？ わたしには、ちがう字に見えました。') : no('ishii', 'うーん。わたしが見た日は、本を読んだりしてるだけでした。');
  },
  (s, g) => { // 写真の名前は4つだけ。IDでさがすまでは、当たっても進まない
    const sei = has(s, 'やまぐち', 'yamaguchi', '山口'), mei = has(s, 'なおき', '直樹', 'naoki'); // 名字と下の名前の両方がいる
    if (mei && !sei) return no('tanaka', '下の名前だけだと、ちがう人かもしれません。フルネームで、お願いします。');
    if (mei) return g.mita.includes('sagasu-q5vn') ? yes : no('tanaka', 'どうして、その名前なんですか？ その人の書きこみは、見つかりましたか。');
    return sei ? no('tanaka', 'それは、名字ですよね。フルネームで、お願いします。') : has(s, 'suzuki', 'すずき') ? no('tanaka', 'suzukiさんは、部屋を案内する人ですよね。前に住んでいた人の名前です。') : has(s, 'ゆい', 'けんた', 'さちこ') ? no('matsuda', 'その人が、この部屋にいたんですか？') : no('tanaka', 'ちがうみたいです。');
  },
  s => s === '住む' || s === 'すむ' ? yes : no('mypage', 'またのお越しをお待ちしております。'),
  s => s === '7350' ? yes : no('mypage', '契約書の右上にある、4けたの番号を入れてください。'),
  s => has(s, '自分から', 'じぶんから') ? yes : no('mypage', 'パンフレットの、いちばんうしろのページをご確認ください。'),
  s => s === '消す' ? yes : no('', ''),
  (s, g) => { // 「鍵を拾いました」と「A403」を、2回に分けて書いてもよい
    const kagi = has(s, '鍵', 'かぎ') && has(s, '拾', 'ひろ', '見つけ', 'みつけ'), ban = (s.match(/[a-z]\d{3}/g) || []);
    if (ban.length > 1) return no('suzuki', '落とした鍵は、1つだけです。');
    if (kagi) g.kagi = true;
    if (ban[0] === 'a403') { if (g.kagi) return yes; g.a403 = true; }
    if (kagi && !ban.length && g.a403) return yes;
    const suuji = !ban.length && s.match(/\d{3}/); // 「403」のように、はじめの字がない時。402は、下のA402の返事でよい
    if (suuji && suuji[0] !== '402') return no('suzuki', `${suuji[0]}、ですか。お部屋の番号は、はじめの字からお願いします。`);
    if (ban[0] === 'a403') return no('suzuki', 'A403が、どうかなさいましたか。');
    if (ban[0] === 'a402') return no('suzuki', 'それは、A402の鍵ですね。そちらは、そのままお持ちください。とても快適です。');
    if (ban[0] === 'a401') return no('suzuki', 'おかしいですね。その部屋の鍵は、こちらにあります。');
    if (ban[0]) return no('suzuki', 'おかしいですね。そのような部屋は、ございません。');
    if (has(s, '魚', 'さかな')) return no('suzuki', '魚は、お好きですか。とても快適です。');
    return kagi ? no('suzuki', 'それは、A402の鍵ですね。そちらは、そのままお持ちください。とても快適です。') : no('suzuki', 'どうかなさいましたか。とても快適です。');
  },
];
// 見ないと、次の書きこみ場所が出ない物
const SAKINI = {4: 'camera-a402'};
function hiraku(g, page) { // ページを開く
  if (!(page in PAGE) || g.dan < PAGE[page]) return false;
  if (!g.mita.includes(page)) g.mita.push(page); return true;
}
function sagasu(g, id) { if (g.dan < PAGE['id-search']) return false; const k = 'sagasu-' + nara(id).replace(/^id/, ''); if (!g.mita.includes(k)) g.mita.push(k); return true; }
function kaku(g, text) { // 書きこむ
  if (!HANTEI[g.dan]) return no('', '');
  if (SAKINI[g.dan] && !g.mita.includes(SAKINI[g.dan])) return no('tanaka', 'A402、もう見ました？');
  if (!nara(text)) return no('site', '何か書いてから、送ってください。');
  const r = HANTEI[g.dan](nara(text), g);
  if (r.ok) { g.dan++; g.miss = 0; return r; }
  if (r.han) return r; // 半分だけ正しい書きこみは、まちがいに数えない
  g.miss = (g.miss || 0) + 1; // 3回まちがえるごとに、ヒントの場所を教える（suzukiが見ている最後の鍵では出さない）
  if ([1, 3, 4, 5, 6].includes(g.dan) && g.miss % 3 === 0) r.tsugi = {who: 'kawamoto', reply: '分からない時は、掲示板のトップの下にある「困ったときは」に、ヒントがありますよ。'};
  return r;
}
// 記録：こわれた記録や、ありえない記録は、最初からにする
const yomu = str => { try { const g = JSON.parse(str); return Number.isInteger(g.dan) && g.dan >= 0 && g.dan <= 12 && Array.isArray(g.mita) ? g : start(); } catch { return start(); } };
if (typeof module !== 'undefined') module.exports = {DAN, PAGE, start, hiraku, sagasu, kaku, yomu, nara};
