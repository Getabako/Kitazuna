// Kitazuna 3Dの旅: スクロール位置 → 旅程 t、場面の出し入れ、題名、ひらく紙、太鼓、音。背景の 3D は scene.js。
// 進み方は「走る → 止まる → 読む → また走る」。場面（.stop）に着くと背景が止まり、中身が画面中央に浮かぶ。
// 場面の中の部品（.sq）は時間ではなくスクロールに合わせて 1 つずつ出る。場面の間（.run）は中身を消して背景だけを見せる。
// 文面の正は ゲーム/Kitazuna/連動/作品の現在地.md と、これまでのサイト（script.js）。ここで設定や日付を作らない。
import { createJourney, STAGES } from './scene.js';
import { MAP_VB, CITIES } from './akita-map.js';

const L = window.KITAZUNA_LINKS || {};
const root = document.documentElement, body = document.body;
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const clamp = (v) => Math.min(1, Math.max(0, v));
const began = performance.now();
const params = new URLSearchParams(location.search);
// まだ公開していない土地の場面は外す（中身は 3d.html に残してある。scene.js の LATER から外せば戻る）
const SID = STAGES.map((x) => x.id), sIdx = (id) => SID.indexOf(id);
$$('.stop').forEach((el) => { if (sIdx(el.dataset.id) < 0) { el.nextElementSibling?.classList.contains('run') && el.nextElementSibling.remove(); el.remove(); } });
const N = STAGES.length, stageT = (i) => i / (N - 1);

/* ---------- 公開先（links.js）と公開状態 ---------- */
const jstToday = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const released = jstToday() >= (L.GAME_RELEASE_DATE || '2026-11-11');
let pass = false; try { if (L.PREVIEW_KEY && params.get('preview') === L.PREVIEW_KEY) localStorage.setItem('kz-preview', '1'); pass = localStorage.getItem('kz-preview') === '1'; } catch (e) {}
const HREF = { play: released || pass ? (L.GAME_URL || 'play/') : 'play/', book: L.BOOK_URL, note: L.NOTE_URL, x: L.X_URL, youtube: L.YOUTUBE_KITAZUNA_URL || L.YOUTUBE_URL, instagram: L.INSTAGRAM_URL };
$$('[data-link]').forEach((a) => { const u = HREF[a.dataset.link]; if (u) a.href = u; });

/* ---------- 効果音（Web Audio で合成。既定は切。太鼓だけは叩いたとき必ず鳴る）---------- */
let seOn = false, actx = null; try { seOn = localStorage.getItem('kz-se') === '1'; } catch (e) {}
const tone = (f, d = 0.09, type = 'square', v = 0.05) => { if (!seOn) return; try { actx ||= new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, actx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d); } catch (e) {} };
const SE = { select: () => tone(660), confirm: () => { tone(660); setTimeout(() => tone(990, 0.14), 70); }, join: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.08), i * 90)) };
const seBtn = $('#se'); const paintSe = () => { seBtn.classList.toggle('off', !seOn); seBtn.innerHTML = `<i class="fas ${seOn ? 'fa-volume-high' : 'fa-volume-xmark'}"></i>`; seBtn.setAttribute('aria-pressed', seOn); };
seBtn.addEventListener('click', () => { seOn = !seOn; try { localStorage.setItem('kz-se', seOn ? '1' : '0'); } catch (e) {} paintSe(); SE.confirm(); }); paintSe();
document.addEventListener('click', (e) => { const b = e.target.closest('.btn, .poster, .route button, .map button, .ib'); if (b && b !== seBtn) (b.classList.contains('btn') ? SE.confirm : SE.select)(); });

/* ---------- 内容 ---------- */
// 土地のはなし: その土地の豆知識を、守り神と健太の掛け合いで見せる（豆知識の札のページはやめて、ここに一本化・2026-12-10 本人指示）。[話す人, 顔, 言葉]
const TALK = {
  oga: [['nagisa', 6, 'ナマハゲは大晦日の晩に、家を一軒ずつ回るんだよ！'], ['kenta', 3, '怖がらせに来るの？'], ['nagisa', 7, 'ちがうよ！ 怠け心を戒めて、一年の祝福を授けるの！'], ['kenta', 1, 'だから正装で迎えて、酒と料理でもてなすんだね。'],
    ['nagisa', 6, '面は集落ごとに違うの。なまはげ館にずらっと並んでるよ！'], ['kenta', 1, '2月の真山は「なまはげ柴灯まつり」だよね。'], ['nagisa', 7, 'そう！ 焼いた護摩餅をナマハゲに献じるの！'],
    ['kenta', 1, '2018年には、ユネスコ無形文化遺産にも登録されたんだ。'], ['nagisa', 8, 'えっへん！'], ['kenta', 2, 'なんでナギサが胸を張るの……。']],
  yuzawa: [['komachi', 13, '小野小町は平安時代前期の歌人。この湯沢市小野が生誕の地と伝わっておりますの。'], ['kenta', 1, '千年以上も前の人なんですね。'], ['komachi', 14, '毎年6月には小町まつりが開かれますわ。ぜひいらしてくださいまし！'], ['kenta', 4, '行ってみたいです！']],
  inaniwa: [['kenta', 1, '稲庭うどんって、ここが発祥なんですか？'], ['inaniwa', 17, '……ああ。湯沢の稲庭町だ。'], ['inaniwa', 17, '手延べで作る。日本三大うどんの一つだ。'], ['kenta', 4, 'のどごしが全然違いますね！'], ['inaniwa', 18, '……そうか。']],
  kanto: [['kanto', 19, '竿燈まつりは毎年8月3日から6日、秋田市で開かれるんです。'], ['kenta', 1, '竹竿に提灯がいくつも……！'], ['kanto', 20, '46個です。手のひら、額、肩、腰で支えます！'], ['kenta', 1, '稲穂みたいに見えるね。'], ['kanto', 19, 'はい！ 稲穂に見立てて、豊作を願うんです。'], ['kanto', 20, 'ねぶり流し館なら、竿燈の体験もできますよ！']],
  tazawa: [['tatsuko', 23, '田沢湖の深さは423.4メートル。日本でいちばん深い湖なのよ。'], ['kenta', 3, 'そんなに深いんですか！'], ['tatsuko', 24, '湖畔には、金色のたつこ像が立っているわ。'], ['kenta', 1, '冬も凍らないって聞きました。'], ['tatsuko', 23, 'ふふ。その訳は、八郎潟で聞いてみて。']],
  hachiro: [['hachiro', 27, '三湖物語を知っているかい？'], ['kenta', 1, '辰子姫と八郎太郎の伝説ですよね。'], ['hachiro', 28, '八郎太郎は冬になると、田沢湖の辰子のもとへ通うんだ。'], ['hachiro', 27, 'だから田沢湖は、冬も凍らないと語られているよ。'], ['kenta', 4, 'すてきな話ですね。']],
  odate: [['akita', 31, '秋田犬は、大館市が原産の大型の日本犬だ。'], ['kenta', 1, '忠犬ハチ公も秋田犬だよね。'], ['akita', 32, 'ハチ公も大館生まれだ。像は渋谷駅前と大館駅前にある。'], ['kenta', 4, '大館にもあるんだ！']],
  kazuno: [['tanpo', 38, 'きりたんぽは、炊いた飯を杉の串に巻いて焼くんだ！'], ['kenta', 1, '発祥はここ、鹿角なんだね。'], ['tanpo', 39, 'おう！ 11月11日は「きりたんぽの日」だぜ！'], ['torio', 42, '比内地鶏は日本三大地鶏の一つだ。覚えときな。'], ['kenta', 1, 'きりたんぽ鍋のだしも、比内地鶏だよね。'], ['torio', 43, 'せり、舞茸、ごぼう、ねぎも忘れるなよ。']],
  taihei: [['kenta', 1, '太平山は標高1170メートル。秋田市の東にそびえる山だ。'], ['kenta', 1, '山頂には、太平山三吉神社の奥宮がある。'], ['suginoo', 0, '……天然の秋田杉は、日本三大美林の一つ。'], ['suginoo', 0, '青森ヒバ、木曽ヒノキと並ぶ。まっすぐで、木目が細かい。'], ['kenta', 1, '曲げわっぱにも使われるんだよね。']],
};
const triImg = (i) => `images/trivia/trivia_${String(i).padStart(2, '0')}.jpg`;
// 章（stop = その章の場面の番号）
const CH = [
  { number: 'プロローグ', place: '秋田へ', pin: [30, 66], state: 'open', status: '公開中', stop: 1, icon: 'site/soul-lantern.png', title: '真面目の国に、影が目覚める',
    description: '秋田の子どもは真面目に学び、大人は真面目に働く。それ自体はこの土地の誇り。けれど度を越した真面目さが黒い念となって杉山へ吸い込まれ、封印の祠の縄が千切れる。かつて秋田を消滅の危機に落とした老木の精霊「スギノオウ」が目を覚ます。その頃、内向的な大学生・杉野健太は祖父・雅弘から届いた一通の手紙を手に、新幹線で秋田へ向かっていた。',
    tease: '手紙に記された名は「男鹿・海風源三郎」。行けば、答えが見つかる。' },
  { number: '第一章', place: '男鹿', pin: [17, 36], state: 'open', status: '公開中', stop: 2, icon: 'kitazunasozai/map/namahage_map/namahage1.png', title: '男鹿編　ナギサと祠の試練',
    description: '男鹿で健太を迎えるのは、祖父の戦友・海風源三郎と、ナマハゲに憧れて自分で面を作った少女ナギサ。祠へ向かうのは「男だけ」の掟。それでもナギサは健太の代わりに参道を登る。真山神社の奥、ナマハゲの祠で待つのは、太鼓を叩いて祭に入る「祠の試練」。護摩餅のもてなしと口上の意味を知り、ナギサは最初の魂の提灯を受け取る。',
    tease: 'そのものになれなくても、伝えられる。女のナマハゲ、ここに立つ。' },
  { number: '第二章', place: '湯沢', pin: [52, 87], state: 'soon', status: '12.11 公開予定', stop: 5, icon: 'kitazunasozai/map/inaniwaudon/inaniwaudon1.png', title: '湯沢編　コマチ堂とバズる平安美人',
    description: '雪と温泉の町、湯沢。閑古鳥が鳴く骨董品店「コマチ堂」で、小野小町の化身コマチと出会う。平安から続く美意識を、ナギサの提案でSNSという現代の手段につなぐ。古い価値に新しい居場所を作る物語。',
    tease: '二つ目の魂が目を覚ます。千年の美意識は、今の秋田に届くのか。' },
  { number: '第三章', place: '秋田', pin: [34, 52], state: 'locked', stop: 9, icon: 'kitazunasozai/map/other/kantou.png', title: '秋田編　令和耕助と足竿燈',
    description: '稲庭うどんの職人イナニワと、父の技から新技「足竿燈」を生み出そうとする息子カント。伝統と革新を父子の勝ち負けにしない。竿燈まつりの夜、二人の技が一本の竿の上で重なる。',
    tease: '追い出されたうどん屋と、一枚の写真。親子の絆の行方は。' },
  { number: '第四章', place: '三湖', pin: [73, 48], state: 'locked', stop: 11, icon: 'kitazunasozai/map/tatsukozou/tatsukozou1.png', title: '三湖編　凍った田沢湖と三湖の恋歌',
    description: '龍の姿を受け入れられない田沢湖のタツコ、八郎潟を守るハチロウ、二人を試す十和田湖の南祖坊。秋田に伝わる三湖物語を、三人の声で。凍った湖を溶かすのは、愛の言葉。',
    tease: '永遠の愛は氷を溶かせるのか。三つの湖を結ぶ決意。' },
  { number: '第五章', place: '大館', pin: [58, 15], state: 'locked', stop: 13, icon: 'kitazunasozai/map/akitainu/akitainu1.png', title: '大館編　父とアキタ',
    description: '健太の実家で明かされる父・ひろしの本当の姿と、最先端の技術で甦った忠実な相棒・秋田犬アキタ。家族の絆と、秋田を守る新たな力。',
    tease: '酒飲みと思われていた父の、隠された想い。' },
  { number: '第六章', place: '鹿角', pin: [82, 22], state: 'locked', stop: 14, icon: 'kitazunasozai/map/kiritanpo/kiritanpo1.png', title: '鹿角編　トリオとタンポ',
    description: '比内地鶏のトリオと、きりたんぽのタンポ。鹿角で起きた対立を通じて、分かれていた秋田の心をひとつに束ねる。協力することで生まれる力が、最後の戦いへの備えになる。',
    tease: '分裂から統一へ。秋田の象徴たちが束になる。' },
  { number: '最終章', place: '太平山', pin: [49, 44], state: 'locked', stop: 15, icon: 'kitazunasozai/map/other/sugitree.png', title: '太平山の守護神',
    description: 'ついに姿を現したスギノオウ。秋田の過度な真面目さが生んだ巨大な化身との最終決戦。健太と守り神たちは、旅で結んだ絆を胸に太平山の頂へ。破壊ではなく浄化で、未来杉を守る。',
    tease: '真面目さと柔らかさは、ひとつになれるのか。' },
];
const face = (n) => `images/faces/${n}.jpg`;
const WHO = {
  kenta: { name: '杉野健太', oga: 1, role: '主人公・平凡な大学生', img: 'images/stand/kenta.jpg', faces: [1, 2, 3, 4], desc: '祖父・雅弘から届いた手紙を手に、秋田へ。信じ切れないまま動くところから、守り神たちとの絆が始まる。' },
  nagisa: { name: 'ナギサ', oga: 1, role: '女のナマハゲ・最初の仲間', img: 'images/stand/nagisa.png', faces: [6, 7, 8, 9], desc: 'ナマハゲに憧れ、自分で面を作った少女。「男だけ」の掟に阻まれても諦めず、新しいナマハゲの形を作って世に出す。青い面が目印。作者がいちばん想いを重ねた守り神。' },
  genzaburo: { name: '源三郎', oga: 1, role: '男鹿の漁師・祖父の戦友', img: 'images/kitazunasozai/character/genzaburo/genzaburo_idle_0.png', pixel: 1, faces: [10, 11], desc: '海風源三郎。健太が最初に訪ねる男。真山神社へ続く参道と、ナマハゲの祠への道を示す。「精神を伝える者がいれば、令和の秋田も安泰かもしれん」と健太たちを送り出す。' },
  namahage: { name: 'ナマハゲ', oga: 1, role: '男鹿の来訪神', faces: [12], desc: '祠の試練で待つ、赤と青の面のナマハゲ。口上の意味、護摩餅のもてなしを語り、ナギサに最初の魂の提灯を渡す。' },
  masahiro: { name: '杉野雅弘', oga: 1, role: '健太の祖父', faces: [5], desc: '健太に手紙を送り、男鹿の戦友・海風源三郎を訪ねさせる。スギノオウの封印が弱まっていることを、誰より早く察していた。' },
  komachi: { name: 'コマチ', role: '伝統と現代を繋ぐインフルエンサー', img: 'images/stand/komachi.png', faces: [13, 14, 15, 16], desc: '小野小町の化身。平安時代からの美の知識をSNSで現代に伝える革新的な存在。' },
  inaniwa: { name: 'イナニワ', role: '伝統を守る稲庭うどん職人', img: 'images/stand/inaniwa.png', faces: [17, 18], desc: '稲庭うどんの老舗店主。息子カントとの世代間の葛藤を乗り越え、伝統と革新の融合を学ぶ。' },
  kanto: { name: 'カント', role: '革新を求める竿燈士', img: 'images/stand/kanto.png', faces: [19, 20, 21, 22], desc: 'イナニワの息子。父の稲庭うどんの技術を竿燈に活かし、新技「足竿燈」を完成させる。' },
  tatsuko: { name: 'タツコ', role: '田沢湖の美しき龍神', img: 'images/stand/tatsuko.png', faces: [23, 24, 25, 26], desc: '美を求めて龍になった田沢湖の守り神。ハチロウとの純愛を通じて真の美しさを知る。' },
  hachiro: { name: 'ハチロウ', role: '八郎潟の優しき守護者', img: 'images/stand/hachiro.png', faces: [27, 28, 29, 30], desc: '八郎潟に住む心優しい男性。タツコへの純粋な愛で、凍った田沢湖を溶かす奇跡を起こす。' },
  minamisobo: { name: '南祖坊', role: '十和田湖の南祖坊', img: 'images/kitazunasozai/character/minamisobo/minamisoboidle/minamisoboidle1.png', pixel: 1, faces: [48, 49, 50], desc: '三湖物語でタツコとハチロウを試す存在。秋田に伝わる辰子姫・八郎太郎・南祖坊の伝説が、第四章の土台になる。' },
  akita: { name: 'アキタ', role: '技術と伝統を融合したAI秋田犬', img: 'images/stand/akita.png', faces: [31, 32, 33, 34], desc: 'サイボーグ化された秋田犬。最先端技術と忠誠心を兼ね備えた秋田の守護者。' },
  hiroshi: { name: 'ひろし', role: '杉野健太の父・技術者', faces: [35, 36, 37], desc: '健太の父。表向きは酒飲みだが、実は最先端技術で秋田を守る重要人物。' },
  torio: { name: 'トリオ', role: '比内地鶏の誇り高きギャング', img: 'images/stand/torio.png', faces: [42, 43, 44], desc: 'アメリカかぶれのギャング風比内地鶏。タンポとの料理対決を通じて協力の大切さを学ぶ。' },
  tanpo: { name: 'タンポ', role: 'きりたんぽ魂を持つヤンキー', img: 'images/stand/tanpo.png', faces: [38, 39, 40, 41], desc: '秋田の米文化を愛するきりたんぽの化身。トリオとの和解により秋田統一への道を開く。' },
  suginoo: { name: 'スギノオウ', role: '老木の精霊', img: 'images/stand/suginoo.png', faces: [], desc: '秋田県民の「過度な真面目さ」が生んだ化身。倒すのではなく浄化するのが、この物語の目標。' },
};
const thumb = (k) => WHO[k].faces.length ? face(WHO[k].faces[0]) : WHO[k].img;
// 土地の場面（その土地の守り神・章・豆知識）
const CH_ID = ['prologue', 'oga', 'yuzawa', 'kanto', 'tazawa', 'odate', 'kazuno', 'taihei'];
const goOf = (c) => { const i = sIdx(CH_ID[CH.indexOf(c)]); return i < 0 ? sIdx('soon') : i; };
const PLACES = {
  oga: { ch: 1, pic: 'images/story1.png', who: ['nagisa'] },
  yuzawa: { ch: 2, pic: 'images/story2.png', who: ['komachi'] },
  inaniwa: { ch: 3, pic: triImg(6), cap: '稲庭うどんの里', who: ['inaniwa'] },
  kanto: { ch: 3, pic: 'images/story3.png', who: ['kanto'] },
  tazawa: { ch: 4, pic: 'images/story4.png', who: ['tatsuko'] },
  hachiro: { ch: 4, pic: triImg(10), cap: '三湖の恋歌', who: ['hachiro', 'minamisobo'] },
  odate: { ch: 5, pic: 'images/story5.png', who: ['akita', 'hiroshi'] },
  kazuno: { ch: 6, pic: 'images/story6.png', who: ['tanpo', 'torio'] },
  taihei: { ch: 7, pic: 'images/story7.png', who: ['suginoo'] },
};
const stChip = (c) => c.state === 'locked' ? '<span class="chip"><i class="fas fa-lock"></i>順次公開</span>' : `<span class="chip ${c.state}"><i class="fas ${c.state === 'open' ? 'fa-play' : 'fa-calendar-day'}"></i>${c.status}</span>`;
// 場面の中身は「ページ」で持つ。押して開くのではなく、スクロールで 1 ページずつ替わる（その場で全部読める）
// 守り神の紹介は、その子の土地の絵を背にした大きな札で見せる
const BOOT = new Set(['akita', 'hachiro', 'inaniwa', 'kanto', 'komachi', 'nagisa', 'suginoo', 'tanpo', 'tatsuko', 'torio']);
const charCard = (k) => `<div class="cc"><div class="cc__stage"><i class="cc__bg" style="background-image:url(journey/img/boot/bg_${k}.webp)"></i><i class="cc__rays"></i><img class="cc__ch" src="journey/img/boot/${k}.webp" alt="${WHO[k].name}"><div class="cc__plate"><em>${WHO[k].role}</em><b>${WHO[k].name}</b></div></div></div><p class="txt">${WHO[k].desc}</p>`;
const whoCard = (k) => `<div class="who2"><img src="${thumb(k)}" alt="" loading="lazy"><span><b>${WHO[k].name}</b><em>${WHO[k].role}</em></span></div><p class="txt">${WHO[k].desc}</p>`;
const AUTHOR = ['秋田には、祖父母がいました。\n一緒に住むために、僕は秋田へ移住してきました。', 'いまは秋田のいろんな地域を回りながら、このゲームを作っています。\n秋田の名物をぜんぶ仲間にして冒険するゲームを、作りたくて作りました。', '守り神の絵は、緒方孝治さん。\n僕がいちばん好きなゲーム「くにおくん」シリーズのデザイナーさんです。\n縁があって、描いてもらえました。', '健太と杉野家の絵は、手塚屋さん。\nそれ以外は、僕とAIで作っています。\n本は、ゲームの進みに合わせて、少しずつ出していきます。'];
const FILL = { ch0d: CH[0].description, ch0t: CH[0].tease };
$$('[data-t]').forEach((el) => { el.textContent = FILL[el.dataset.t]; });
$$('[data-whocard]').forEach((el) => { el.outerHTML = whoCard(el.dataset.whocard); });
const CITY = [null, '男鹿市', '湯沢市', '秋田市', '仙北市', '大館市', '鹿角市', null], PINXY = [[172, 300], [44, 168], [196, 436], [116, 252], [226, 226], [198, 70], [262, 92], [146, 216]];
const amap = (btn, on) => `<div class="amap${on ? ' on' : ''}"><svg viewBox="0 0 ${MAP_VB[0]} ${MAP_VB[1]}" aria-label="秋田県の地図">${CITIES.map((c, i) => { const k = CITY.indexOf(c.n), st = k > 0 ? CH[k].state : ''; return `<path d="${c.d}" class="${st === 'locked' ? '' : st}" style="--i:${i}"/>`; }).join('')}</svg>${CH.map((c, k) => { const st = `left:${(PINXY[k][0] / MAP_VB[0] * 100).toFixed(1)}%;top:${(PINXY[k][1] / MAP_VB[1] * 100).toFixed(1)}%;--i:${k}`, inner = `<i class="fas ${c.state === 'locked' ? 'fa-lock' : 'fa-location-dot'}"></i><b>${c.place}</b>`; return btn ? `<button type="button" class="pn ${c.state}" style="${st}" data-go="${goOf(c)}" aria-label="${c.place}へ">${inner}</button>` : `<span class="pn ${c.state}" style="${st}">${inner}</span>`; }).join('')}</div>`;
$$('[data-mapflat]').forEach((el) => { el.outerHTML = amap(false, false); });
{ const r = $('#soonRow'); if (r) r.innerHTML = CH.filter((c) => c.state === 'locked').map((c, i) => `<span style="--k:${i}"><img src="images/${c.icon}" alt=""><i>?</i><b>${c.place}</b></span>`).join(''); }
{ const el = $('#soonLeft'); if (el) { const d = Math.ceil((new Date(2026, 11, 11) - new Date()) / 864e5); el.textContent = d > 0 ? `あと ${d} 日` : '公開中'; } }
$$('[data-place]').forEach((el) => {
  const id = el.dataset.place, P = PLACES[id], c = CH[P.ch];
  const pages = [`<p class="chips"><span class="chip ch">${c.number}</span>${stChip(c)}</p>
    <figure class="pic"><img src="${P.pic}" alt="" loading="lazy"><figcaption>${P.cap || c.title.split('　').pop()}</figcaption></figure>
    <p class="txt">${c.description}</p><p class="txt tease">${c.tease}</p>`];
  pages.push(P.who.map((k, i) => !i && BOOT.has(k) ? charCard(k) : whoCard(k)).join('') + (TALK[id] ? `<div class="msg" data-talk="${id}" aria-live="off"><img src="${face(1)}" alt=""><span><b></b><p></p></span></div>` : ''));
  el.className = 'pages'; el.innerHTML = pages.map((h) => `<div class="panel pg">${h}</div>`).join('');
});
// ページの目印（いま何ページ目か）と、場面の長さ
$$('.pages').forEach((el) => { const pg = $$('.pg', el); pg.forEach((p, i) => { if (pg.length > 1) p.insertAdjacentHTML('beforeend', `<p class="pips" aria-hidden="true">${pg.map((_, k) => `<i${k === i ? ' class="on"' : ''}></i>`).join('')}</p>`); }); el.closest('.stop').style.height = `${pg.length * 105 + 55}svh`; });
// 仲間の一覧
const RELEASED = (k) => !!WHO[k].oga || k === 'komachi';
$('#roster').innerHTML = Object.keys(WHO).filter(RELEASED).map((k, i) => `<span style="--k:${i}"><img src="${thumb(k)}" alt="" loading="lazy"><b>${WHO[k].name}</b></span>`).join('') + '<span class="more" style="--k:6"><i>?</i><b>つづく</b></span>';
$('#team').innerHTML = [['journey/img/people/ogata.png', 'fa-paintbrush', '緒方孝治', '守り神の絵'], ['journey/img/people/tezukaya.png', 'fa-pen-nib', '手塚屋', '杉野家の絵'], ['journey/img/people/takasaki.png', 'fa-gamepad', '高崎翔太', '企画・開発'], ['images/site/soul-lantern.png', 'fa-robot', 'AI', '台本・音・動きと表情の差分'], ['images/kitazunasozai/character/kenta/kentawalk/kentawalk1.png', 'fa-users', '生徒たち', 'テスト']].map(([p, f, n, d], i) => `<li style="--k:${i}"><img src="${p}" alt="" loading="lazy"><b>${n}</b><span><i class="fas ${f}"></i>${d}</span></li>`).join('');
// スクロールに合わせて 1 文字ずつ出す: ページごとに「顔などの絵（ぽんと出る）」と「文字」を出てくる順に並べておき、onScroll が進みに応じて見せる
$$('.typer').forEach((el) => { el.textContent = AUTHOR[+el.dataset.type.slice(1) - 1]; });
// 文は「文節」のかたまりごとに改行させる（単語の途中や、1 文字だけの行を作らない）。かたまり＝漢字・カタカナで始まる語＋あとに続くひらがな・句読点
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
const phrases = (t) => { if (!SEG) return [t]; const out = []; let cur = ''; for (const { segment: w } of SEG.segment(t)) { const head = /^[一-龠々〆ヵヶァ-ヴーA-Za-z0-9０-９「『（(]/.test(w), stick = /[「『（(]$/.test(cur) || /^[、。！？」』）)・…ー]/.test(w) || (/[ァ-ヴー]$/.test(cur) && /^[ァ-ヴー]/.test(w)) || (/^[一-龠々]{1,3}$/.test(cur) && /^[一-龠々]/.test(w)); if (cur && !stick && (head || (cur.length >= 6 && w.length >= 3))) { out.push(cur); cur = ''; } cur += w; } if (cur) out.push(cur); if (out.length > 1 && out[out.length - 1].length <= 2) out.push(out.splice(-2).join('')); return out; };
const splitChars = (el) => { const out = [], f = document.createDocumentFragment(); for (const line of el.textContent.split('\n')) { if (f.childNodes.length) f.appendChild(document.createElement('br')); for (const ph of phrases(line)) { const g = document.createElement('span'); g.className = 'ph'; for (const ch of ph) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; g.appendChild(c); out.push(c); } f.appendChild(g); } } el.textContent = ''; el.appendChild(f); return out; };
const phrased = (el) => { if (el.children.length) return; const f = document.createDocumentFragment(); for (const ph of phrases(el.textContent)) { const g = document.createElement('span'); g.className = 'ph'; g.textContent = ph; f.appendChild(g); } el.textContent = ''; el.appendChild(f); };
$$('.pic figcaption, .p, .tease').forEach(phrased);
$$('.pages > .pg').forEach((pg) => { const u = []; for (const el of $$('.who2, .cc, .txt, .typer, .pola, .party li > img', pg)) { if (el.matches('.txt, .typer')) u.push(...splitChars(el)); else { el.classList.add('pp'); for (let k = 0; k < 6; k++) u.push(el); } } pg._u = u; pg._k = 0; });
const reveal = (pg, r) => { const u = pg._u; if (!u || !u.length) return; const k = Math.round(clamp(r) * u.length); if (k === pg._k) return; for (let i = Math.min(k, pg._k); i < Math.max(k, pg._k); i++) u[i].classList.toggle('v', i < k); pg._k = k; const box = $('.rpg', pg); if (box) box.classList.toggle('done', k >= u.length); };

/* ---------- 下からひらく紙 ---------- */
const sheet = $('#sheet'), sheetT = $('#sheetT'), sheetB = $('#sheetB');
const openSheet = (title, html) => { sheetT.textContent = title; sheetB.innerHTML = html; sheetB.scrollTop = 0; sheet.classList.add('open'); body.style.overflow = 'hidden'; };
const closeSheet = () => { sheet.classList.remove('open'); body.style.overflow = ''; };
$('#sheetX').addEventListener('click', closeSheet); sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
const mapSheet = () => ['旅の地図', `${amap(true, true)}
    <p class="legend"><span><i class="open"></i>公開</span><span><i class="soon"></i>12月</span><span><i></i>未開放</span></p>
    <div class="route">${CH.map((c) => `<button type="button" data-go="${goOf(c)}"><img src="images/${c.icon}" alt=""><span><b>${c.number}　${c.place}</b><small>${c.state === 'locked' ? '順次公開' : c.status}</small></span><i class="fas fa-chevron-right"></i></button>`).join('')}</div>`];
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-sheet],[data-go]'); if (!t) return;
  if (t.dataset.go !== undefined) { closeSheet(); goStop(+t.dataset.go); } else openSheet(...mapSheet());
});

/* ---------- 土地のはなし（守り神と健太の掛け合い。文字は一文字ずつ、読み終えたら次の一言へ）---------- */
$$('.msg[data-talk]').forEach((box) => { const L = TALK[box.dataset.talk], im = $('img', box), nm = $('b', box), p = $('p', box); let i = -1, mt = 0;
  const next = () => { if (i >= 0 && (document.hidden || !box.closest('.pg').classList.contains('on'))) return void setTimeout(next, 600);
    i = (i + 1) % L.length; const [w, f, t] = L[i]; im.src = f ? face(f) : thumb(w); nm.textContent = WHO[w].name; box.classList.toggle('msg--k', w === 'kenta'); clearInterval(mt); let k = 0; p.textContent = '';
    mt = setInterval(() => { p.textContent = t.slice(0, ++k); if (k >= t.length) { clearInterval(mt); setTimeout(next, 1500 + t.length * 45); } }, 36); };
  next(); });

/* ---------- 太鼓の試し打ち（押すとドン、なぞるとカッ）---------- */
if ($('#taiko')) { const drum = $('#taiko'), comboEl = $('#combo'), judge = $('#judge'); let combo = 0, ct = 0, sx = 0, sy = 0, moved = false;
  const snd = { don: new Audio('audio/don.mp3'), ka: new Audio('audio/ka.mp3') };
  const hit = (type, x, y) => { combo++; clearTimeout(ct); ct = setTimeout(() => { combo = 0; comboEl.textContent = '0 連鎖'; }, 1800); comboEl.textContent = `${combo} 連鎖`;
    drum.classList.remove('don', 'ka'); void drum.offsetWidth; drum.classList.add(type); try { const a = snd[type].cloneNode(); a.volume = 0.7; a.play().catch(() => {}); } catch (e) {}
    judge.textContent = type === 'ka' ? 'カッ' : combo % 10 === 0 ? 'ドンピシャ' : combo % 3 === 0 ? 'いいぞ' : 'ドン！'; judge.classList.remove('show'); void judge.offsetWidth; judge.classList.add('show');
    const pop = document.createElement('span'); pop.className = 'scorepop'; pop.textContent = combo % 10 === 0 ? `${combo} 連鎖!!` : '+100'; pop.style.cssText = `left:${x}px;top:${y}px;color:hsl(${(combo * 37) % 360},90%,65%)`; body.appendChild(pop); setTimeout(() => pop.remove(), 800);
    if (combo % 10 === 0) { const f = drum.closest('.panel'); f.classList.remove('quake'); void f.offsetWidth; f.classList.add('quake'); } };
  drum.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; moved = false; drum.setPointerCapture(e.pointerId); });
  drum.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > innerHeight * 0.025) moved = true; });
  drum.addEventListener('pointerup', (e) => hit(moved ? 'ka' : 'don', e.clientX, e.clientY));
  drum.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); const r = drum.getBoundingClientRect(); hit(e.key === 'Enter' ? 'ka' : 'don', r.left + r.width / 2, r.top); } }); }

/* ---------- かくし要素: ロゴを 7 回押すとナマハゲ ---------- */
{ const logo = $('#logo'), pop = $('#namahage'); let taps = 0, tm = 0;
  logo.addEventListener('click', () => { taps++; clearTimeout(tm); tm = setTimeout(() => { taps = 0; }, 1500); logo.classList.remove('shake'); void logo.offsetWidth; logo.classList.add('shake'); if (taps >= 7) { taps = 0; pop.classList.add('show'); setTimeout(() => pop.classList.remove('show'), 3000); } }); }

/* ---------- 上の帯: 絆の提灯 ---------- */
const BOND = [['nagisa', 'oga', face(6)], ['komachi', 'yuzawa', face(13)], ['inaniwa', 'inaniwa', face(17)], ['kanto', 'kanto', face(19)], ['tatsuko', 'tazawa', face(23)], ['hachiro', 'hachiro', face(27)], ['akita', 'odate', face(31)], ['tanpo', 'kazuno', face(38)], ['torio', 'kazuno', face(42)], ['suginoo', 'final', 'images/stand/suginoo.png', 'taihei']];
const bondEl = $('#bond'); bondEl.innerHTML = BOND.map(([k, , f]) => `<i style="background-image:url(${f})" title="${WHO[k].name}"></i>`).join(''); const bondIs = $$('i', bondEl);
const PLACE_NAMES = { title: '秋田へ', prologue: '杉山の祠', oga: '男鹿', play: '真山神社', screens: '入道崎', yuzawa: '湯沢', inaniwa: '稲庭', book: '知恵の図書館', news: '大曲', kanto: '秋田', party: '角館', tazawa: '田沢湖', hachiro: '八郎潟', odate: '大館', kazuno: '鹿角', taihei: '太平山', soon: '乞うご期待', author: '参道', final: '未来杉' };
let lastStage = -1, bondReady = false;
function paintHud(t) { const i = Math.min(N - 1, Math.floor(t * (N - 1) + 0.12)); if (i === lastStage) return; lastStage = i; $('#place').textContent = PLACE_NAMES[SID[i]];
  BOND.forEach(([, id, , need], k) => { const j = sIdx(id), on = j >= 0 && sIdx(need || id) >= 0 && i >= j, was = bondIs[k].classList.contains('on'); bondIs[k].classList.toggle('on', on); bondIs[k].classList.toggle('lock', j < 0 || sIdx(need || id) < 0); if (on && !was && bondReady) { bondIs[k].classList.add('new'); SE.join(); setTimeout(() => bondIs[k].classList.remove('new'), 700); } }); bondReady = true; }

/* ---------- スクロールと場面 ---------- */
const canvas = $('#bg'), nextEl = $('#next'), nextT = $('#nextT'), foot = $('#foot'), endEl = $('#end'), walker = $('#walker'), walkImg = $('img', walker);
const fixedT = params.has('t') ? +params.get('t') : null; root.classList.toggle('bgonly', params.get('bg') === '1');
let journey = null, anchors = [], stops = [], lastTitle = null, lastY = 0, wf = 0;
function measure() {
  const vh = innerHeight, vw = innerWidth, hd = parseFloat(getComputedStyle(root).getPropertyValue('--hd')) || 58;
  const max = Math.max(1, root.scrollHeight - vh);
  anchors = [{ y: 0, t: 0 }]; stops = [];
  $$('.stop').forEach((el, i) => {
    const pin = el.firstElementChild, fit = pin.firstElementChild, box = fit.firstElementChild;
    // 中身が画面より大きいときは収まるように縮める（縮む前に中身を減らすのが先）
    const bh = box.classList.contains('panel') ? box.scrollHeight + 3 : box.offsetHeight; box.style.setProperty('--H', bh + 'px');
    const k = Math.min(1, (vh - hd - 12) / Math.max(1, bh), (vw - 12) / Math.max(1, box.offsetWidth)); fit.style.setProperty('--fit', k.toFixed(4)); el.dataset.fit = k.toFixed(3);
    const first = el.classList.contains('first'), last = el.classList.contains('last');
    const top = el.getBoundingClientRect().top + scrollY;
    const ys = first ? 0 : Math.min(max, top), ye = Math.min(max, Math.max(ys, top + el.offsetHeight - (last ? vh * 0.95 : 0)));
    const t = stageT(i);
    anchors.push({ y: ys, t }, { y: ye, t }); // 場面の中では t が変わらない＝背景が止まる
    stops.push({ el, pin, ys, ye, first, pages: $('.pages', el) ? $$('.pg', el) : null, scr: $('.phone__scr', el), shade: +(el.dataset.shade ?? 1), title: el.dataset.title || '' });
  });
  anchors.push({ y: max, t: 1 });
  const ef = $('.fit', endEl), eb = ef.firstElementChild; ef.style.setProperty('--fit', Math.min(1, (vh - hd - 14) / Math.max(1, eb.offsetHeight), (vw - 12) / Math.max(1, eb.offsetWidth)).toFixed(4));
}
function tAt(y) { for (let i = 1; i < anchors.length; i++) if (y <= anchors[i].y) { const d = anchors[i].y - anchors[i - 1].y; return d <= 0 ? anchors[i].t : anchors[i - 1].t + ((y - anchors[i - 1].y) / d) * (anchors[i].t - anchors[i - 1].t); } return 1; }
const goStop = (i) => { const s = stops[i]; if (s) scrollTo({ top: s.ys + 2, behavior: 'smooth' }); };
function setTitle(title) {
  if (title === lastTitle) return; lastTitle = title;
  const lines = title ? title.split('|') : []; let n = 0;
  nextT.innerHTML = lines.map((l) => { const who = l[0] === '@', sub = l[0] === '#'; if (who || sub) l = l.slice(1); return (who ? '<span class="who">' : sub ? '<span class="sub">' : '<span>') + [...l].map((ch) => `<i style="--i:${n++}">${ch}</i>`).join('') + '</span>'; }).join('');
  nextT.style.setProperty('--n', n); nextT.style.setProperty('--m', Math.max(3, ...lines.map((l) => [...l.replace(/^[@#]/, '')].length * (l[0] === '@' ? 0.8 : l[0] === '#' ? 0.5 : 1))));
}
function onScroll() {
  const y = scrollY, vh = innerHeight, F = vh * 0.12; // F: 中身が出入りする距離（短く。半透明で重なる時間を作らない）
  const t = fixedT ?? tAt(y); journey?.setTarget(t); paintHud(t);
  let shade = 0, vis = 0, title = '', p = 0, out = 0, prevEnd = 0, found = false;
  for (const s of stops) {
    const a = s.first ? 1 : clamp((y - (s.ys - F)) / F), b = clamp((s.ye + F - y) / F), v = Math.min(a, b), e = v * v * (3 - 2 * v);
    s.pin.style.opacity = e.toFixed(3); s.pin.style.visibility = v > 0.001 ? 'visible' : 'hidden';
    s.pin.style.setProperty('--in', e.toFixed(3)); s.pin.toggleAttribute('data-on', v > 0.6);
    // 場面の中の進み具合（0〜1）。部品はこれに合わせて順に現れ、最後の部品が出てからしばらく留まる
    s.pin.style.setProperty('--s', (s.ye > s.ys ? clamp((y - s.ys) / (s.ye - s.ys)) : 1).toFixed(3));
    if (s.pages) { const n = s.pages.length, sv = s.ye > s.ys ? clamp((y - s.ys) / (s.ye - s.ys)) : 1, f = 0.045;
      s.pages.forEach((p, i) => { const o = Math.min(i ? clamp((sv - i / n) / f) : 1, i < n - 1 ? clamp(((i + 1) / n - f - sv) / f + 1) : 1), oe = o * o * (3 - 2 * o); p.style.opacity = oe.toFixed(3); p.style.visibility = o > 0.01 ? 'visible' : 'hidden'; p.classList.toggle('on', o > 0.5); p.style.pointerEvents = o > 0.6 ? '' : 'none'; p.style.transform = `translateY(${((1 - oe) * (sv > (i + 0.5) / n ? -18 : 18)).toFixed(1)}px)`;  reveal(p, (sv * n - i - 0.1) / 0.55); }); }
    if (s.scr && v > 0) { const sv = clamp((y - s.ys) / Math.max(1, s.ye - s.ys)); const k = Math.round(clamp((sv - 0.12) / 0.7) * (s.scr.children.length - 1)); if (s.scrK !== k) { s.scrK = k; s.scr.scrollTo({ left: k * s.scr.clientWidth, behavior: 'smooth' }); } }
    shade = Math.max(shade, e * s.shade); vis = Math.max(vis, v);
    if (!found && s.ys > y) {
      found = true; title = s.title;
      // 場面の間の前半は背景だけ。後半で題名が一文字ずつ現れ、出そろって少し置いてから中身が出る
      const gs = prevEnd + F, ge = s.ys - F, q = ge > gs ? (y - gs) / (ge - gs) : 1;
      p = clamp((q - 0.36) / 0.42); out = e;
    }
    prevEnd = s.ye;
  }
  root.style.setProperty('--shade', shade.toFixed(3));
  setTitle(title); nextEl.style.setProperty('--p', p.toFixed(3)); nextEl.style.setProperty('--out', out.toFixed(3));
  body.toggleAttribute('data-reading', vis > 0.25);
  const ftop = foot.getBoundingClientRect().top, etop = endEl.getBoundingClientRect().top;
  const f = clamp((vh - ftop) / (vh * 0.85)), g0 = clamp((vh * 0.62 - etop) / (vh * 0.5));
  foot.style.setProperty('--f', f.toFixed(3)); foot.style.setProperty('--g', (g0 * g0 * (3 - 2 * g0)).toFixed(3));
  body.toggleAttribute('data-foot', f > 0.04);
  // 画面の下を歩く健太（進んだ分だけ右へ。戻ると向きが変わる）
  if (Math.abs(y - lastY) > 14) { walker.style.setProperty('--wd', y > lastY ? 1 : -1); wf = (wf + 1) % 4; walkImg.src = `images/kitazunasozai/character/kenta/kentawalk/kentawalk${[1, 2, 3, 2][wf]}.png`; lastY = y; }
  walker.style.setProperty('--wx', t.toFixed(4));
}

/* ---------- 幕開け ---------- */
const bar = $('#bar'), pctEl = $('#pct'); let load = 0, opened = false;
const tick = setInterval(() => { const creep = 90 * (1 - Math.exp(-(performance.now() - began) / 2200)); const pct = load >= 1 ? 100 : Math.min(96, Math.round(Math.max(load * 100, creep))); bar.style.width = pct + '%'; pctEl.innerHTML = pct >= 100 ? '<b>出発</b>' : `まもなく出発<b>${pct}%</b>`; }, 120);
// 幕開けのアニメの間はスクロールを止め、終わったら必ず一番上から始める
const introLock = (() => { const stop = (e) => { if (e.cancelable) e.preventDefault(); }, keys = (e) => { if ([' ', 'PageDown', 'PageUp', 'End', 'Home', 'ArrowDown', 'ArrowUp'].includes(e.key)) e.preventDefault(); }, pin = () => { if (scrollY > 0) scrollTo(0, 0); }; let on = false; return { on() { if (on) return; on = true; try { history.scrollRestoration = 'manual'; } catch (e) {} scrollTo(0, 0); root.style.overflow = 'hidden'; addEventListener('wheel', stop, { passive: false }); addEventListener('touchmove', stop, { passive: false }); addEventListener('keydown', keys); addEventListener('scroll', pin); }, off() { if (!on) return; on = false; root.style.overflow = ''; scrollTo(0, 0); removeEventListener('wheel', stop); removeEventListener('touchmove', stop); removeEventListener('keydown', keys); removeEventListener('scroll', pin); } }; })();
if (fixedT === null && !params.has('s') && params.get('bg') !== '1') introLock.on();
function open() { if (opened) return; opened = true; clearInterval(tick); bar.style.width = '100%'; pctEl.innerHTML = '<b>出発</b>'; body.classList.add('ready'); measure(); onScroll(); setTimeout(() => { introLock.off(); measure(); onScroll(); }, 1500); }

measure();
journey = createJourney(canvas, { onProgress: (p) => { load = p; if (p >= 1) setTimeout(open, Math.max(0, (fixedT !== null ? 0 : 2400) - (performance.now() - began))); } });
if (!journey) { body.style.background = 'linear-gradient(180deg,#0b1230,#2a3a7a 60%,#ffd9a0)'; load = 1; setTimeout(open, 600); }
setTimeout(open, 9000); // 素材が届かなくても、待たせすぎない
window.__journey = journey; window.__go = (i) => { measure(); const s = stops[i]; scrollTo(0, s.ys + (s.ye - s.ys) * 0.92); };
onScroll(); journey?.jump(fixedT ?? tAt(scrollY));
if (params.has('s')) addEventListener('load', () => { measure(); const s = stops[+params.get('s')]; if (s) { scrollTo(0, s.ys + (s.ye - s.ys) * +(params.get('k') ?? 0.92)); onScroll(); journey?.jump(tAt(scrollY)); } });
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { journey?.resize(); measure(); onScroll(); });
new ResizeObserver(() => { measure(); onScroll(); }).observe($('main'));
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { measure(); onScroll(); });
