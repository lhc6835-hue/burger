import { EXCLUDED } from './excluded.js';
import { getLang, t } from './i18n.js';
import * as EN from './names-en.js';

// 재료, 등급, 버거 도감(계열 × 패티 × 굽기 × 장수 + 특수 버거), 판정 로직

export const GRADES = [
  { key: 'C', name: '일반', color: '#a9b4c2', base: 14 },
  { key: 'U', name: '고급', color: '#5fd38a', base: 36 },
  { key: 'R', name: '희귀', color: '#4d9dff', base: 88 },
  { key: 'E', name: '영웅', color: '#b06bff', base: 220 },
  { key: 'L', name: '전설', color: '#ffb02e', base: 560 },
  { key: 'M', name: '신화', color: '#ff4f7b', base: 1600 },
];

// kind: bun | patty | top | sauce
export const INGS = {
  sesame: { name: '참깨번', kind: 'bun', cost: 0, desc: '기본 중의 기본. 겉은 바삭, 속은 폭신.' },
  brioche: { name: '브리오슈번', kind: 'bun', cost: 320, desc: '버터 듬뿍. 판매가 +10%.', mult: 1.1 },
  squid: { name: '먹물번', kind: 'bun', cost: 1600, desc: '오징어먹물로 새까만 빵. 판매가 +15%.', mult: 1.15 },
  pretzel: { name: '프레첼번', kind: 'bun', cost: 2600, desc: '쫄깃한 겉면에 굵은 소금. 판매가 +15%.', mult: 1.15 },
  beef: { name: '소고기 패티', kind: 'patty', cost: 0, desc: '육즙 가득한 기본 패티.' },
  chicken: { name: '치킨 패티', kind: 'patty', cost: 220, desc: '바삭한 튀김옷을 입은 닭가슴살.' },
  wagyu: { name: '와규 패티', kind: 'patty', cost: 5200, desc: '마블링이 촘촘한 최고급 패티.' },
  lettuce: { name: '양상추', kind: 'top', cost: 0, desc: '아삭아삭.' },
  tomato: { name: '토마토', kind: 'top', cost: 0, desc: '두툼하게 썬 완숙 토마토.' },
  cheddar: { name: '체다치즈', kind: 'top', cost: 30, desc: '녹아서 흘러내리는 주황빛 치즈.' },
  onion: { name: '양파', kind: 'top', cost: 45, desc: '보랏빛 적양파 링.' },
  pickle: { name: '피클', kind: 'top', cost: 60, desc: '새콤한 오이 피클.' },
  bacon: { name: '베이컨', kind: 'top', cost: 140, desc: '바삭하게 구운 두꺼운 베이컨.' },
  egg: { name: '계란후라이', kind: 'top', cost: 190, desc: '노른자가 살아있는 반숙.' },
  mushroom: { name: '버섯', kind: 'top', cost: 280, desc: '버터에 볶은 양송이.' },
  pineapple: { name: '파인애플', kind: 'top', cost: 430, desc: '그릴 자국 낸 파인애플 링.' },
  jalapeno: { name: '할라피뇨', kind: 'top', cost: 540, desc: '매콤한 초록 고추 슬라이스.' },
  kimchi: { name: '김치', kind: 'top', cost: 720, desc: '잘 익은 배추김치.' },
  avocado: { name: '아보카도', kind: 'top', cost: 920, desc: '부드러운 아보카도 슬라이스.' },
  onionring: { name: '어니언링', kind: 'top', cost: 1150, desc: '튀김옷이 두꺼운 양파링.' },
  blue: { name: '블루치즈', kind: 'top', cost: 2100, desc: '향이 강렬한 푸른 곰팡이 치즈.' },
  truffle: { name: '트러플', kind: 'top', cost: 8500, desc: '검은 다이아몬드라 불리는 송로버섯.' },
  gold: { name: '금박', kind: 'top', cost: 21000, desc: '먹을 수 있는 24K 금박.' },
  ketchup: { name: '케첩', kind: 'sauce', cost: 0, desc: '새빨간 토마토 케첩.' },
  mustard: { name: '머스타드', kind: 'sauce', cost: 45, desc: '톡 쏘는 옐로 머스타드.' },
  mayo: { name: '마요네즈', kind: 'sauce', cost: 70, desc: '고소한 마요네즈.' },
  bbq: { name: 'BBQ소스', kind: 'sauce', cost: 460, desc: '훈연향 진한 바비큐 소스.' },
  sriracha: { name: '스리라차', kind: 'sauce', cost: 820, desc: '혀가 얼얼한 칠리 소스.' },
};
export const ING_KEYS = Object.keys(INGS);
export const STARTER = ['sesame', 'beef', 'lettuce', 'tomato', 'ketchup'];
export const SAUCES = ING_KEYS.filter((k) => INGS[k].kind === 'sauce');
export const VEGGIES = ['lettuce', 'tomato', 'onion', 'pickle', 'jalapeno', 'avocado', 'mushroom'];

export const UPGRADES = {
  slots: { name: '그릴 확장', desc: '그릴 자리를 하나 늘려요.', levels: [180, 700, 2400, 7000], start: 2 },
  heat: { name: '화력 강화', desc: '굽는 속도가 빨라져요.', levels: [320, 1600, 5200], mult: [1, 1.35, 1.75, 2.2] },
  thermo: { name: '디지털 온도계', desc: '굽기 단계와 수치가 그릴에 표시돼요.', levels: [120] },
};

// ── 굽기 단계 ──
export const DONE = ['생', '레어', '미디엄', '웰던', '탄'];
// 탄 다음에도 계속 익는다: 불붙음(1.05~) → 숯(1.35~) → 재(1.65~2.0)
export const DONE_X = ['불붙음', '숯', '재'];
export const DONE_CUT = [0.12, 0.35, 0.58, 0.82, 1.05, 1.35, 1.65];
export const DONE_VAL = [0.04, 0.24, 0.465, 0.7, 0.95, 1.2, 1.5, 1.85];
export const PATTY_MAX = 2;
export const TOAST = ['생빵', '토스트', '황금빛', '탄빵'];
export const TOAST_CUT = [0.15, 0.45, 0.72];
export const TOAST_VAL = [0.05, 0.3, 0.58, 0.9];
export const TOAST_MULT = [0.85, 1, 1.25, 0.6];
export const doneCat = (v) => { let i = 0; while (i < DONE_CUT.length && v >= DONE_CUT[i]) i++; return i; };
export const toastCat = (t) => { let i = 0; while (i < 3 && t >= TOAST_CUT[i]) i++; return i; };

// ── 토핑 조합 (가장 귀한 토핑 두 가지가 버거의 이름을 정한다) ──
export const TOPS = ['gold', 'truffle', 'blue', 'onionring', 'avocado', 'kimchi', 'jalapeno', 'pineapple', 'mushroom', 'egg', 'bacon', 'cheddar', 'pickle', 'onion', 'tomato', 'lettuce'];
const TOP_TIER = { gold: 5, truffle: 4, blue: 3, onionring: 3, avocado: 2, kimchi: 2, jalapeno: 2, pineapple: 2, mushroom: 1, egg: 1, bacon: 1, cheddar: 0, pickle: 0, onion: 0, tomato: 0, lettuce: 0 };
const TOP_SHORT = { gold: '골드', truffle: '트러플', blue: '블루치즈', onionring: '어니언링', avocado: '아보카도', kimchi: '김치', jalapeno: '할라피뇨', pineapple: '파인애플', mushroom: '머쉬룸', egg: '에그', bacon: '베이컨', cheddar: '치즈', pickle: '피클', onion: '어니언', tomato: '토마토', lettuce: '양상추' };
// 이름에 쓰는 순서 (자연스럽게 읽히도록)
const NAME_ORDER = ['gold', 'truffle', 'kimchi', 'bacon', 'egg', 'mushroom', 'jalapeno', 'avocado', 'pineapple', 'onionring', 'pickle', 'onion', 'lettuce', 'tomato', 'blue', 'cheddar'];
const COMBO_NAME = { 'lettuce+tomato': '클래식', 'avocado+jalapeno': '멕시칸', 'onion+onionring': '더블어니언', pineapple: '하와이안', 'gold+truffle': '럭셔리' };
const TOP_D = { gold: '반짝이는 금박', truffle: '향긋한 트러플', blue: '쿰쿰한 블루치즈', onionring: '바삭한 어니언링', avocado: '크리미한 아보카도', kimchi: '잘 익은 김치', jalapeno: '매콤한 할라피뇨', pineapple: '달콤한 파인애플', mushroom: '버터에 볶은 버섯', egg: '노른자 가득한 계란', bacon: '짭짤한 베이컨', cheddar: '녹아내린 체다치즈', pickle: '새콤한 피클', onion: '아삭한 적양파', tomato: '두툼한 토마토', lettuce: '싱싱한 양상추' };
const BUNS = ['sesame', 'brioche', 'squid', 'pretzel'];
const BUN_PREFIX = { sesame: '', brioche: '브리오슈', squid: '먹물', pretzel: '프레첼' };
const BUN_S = { sesame: 0, brioche: 1, squid: 2, pretzel: 2 };
const BUN_D = { sesame: '', brioche: ' 버터 향 브리오슈로 감쌌다.', squid: ' 새까만 먹물번이 인상적이다.', pretzel: ' 쫄깃한 프레첼번이 씹는 맛을 더한다.' };
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + ((c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28) ? a : b); };
const KO_TITLE = {"none": "근본", "gold": "플렉스", "truffle": "트러플 셔플", "blue": "블루 무드", "onionring": "링 마스터", "avocado": "아보 허그", "kimchi": "서울 소울", "jalapeno": "핫 메스", "pineapple": "알로하", "mushroom": "버섯돌이", "egg": "에그셀런트", "bacon": "베이컨 중독", "cheddar": "치즈 폭포", "pickle": "새콤 피클", "onion": "눈물 쏙", "tomato": "토마토 토네이도", "lettuce": "잎새 한 장", "gold+truffle": "미다스의 손", "gold+blue": "귀족 블루", "gold+onionring": "황금 반지", "gold+avocado": "브런치 재벌", "gold+kimchi": "강남 골드", "gold+jalapeno": "핫 프로퍼티", "gold+pineapple": "보물섬", "gold+mushroom": "황금 버섯", "gold+egg": "황금알", "gold+bacon": "베이컨 플렉스", "gold+cheddar": "치즈 금괴", "gold+pickle": "부자 피클", "gold+onion": "황금 눈물", "gold+tomato": "루비 앤 골드", "gold+lettuce": "돈다발 상추", "truffle+blue": "냄새 귀족", "truffle+onionring": "파리지앵 링", "truffle+avocado": "힙스터 브런치", "truffle+kimchi": "발효 끝판왕", "truffle+jalapeno": "매운 도련님", "truffle+pineapple": "섬마을 귀족", "truffle+mushroom": "버섯 가족 모임", "truffle+egg": "트러플 에그 베네", "truffle+bacon": "숲속 베이컨", "truffle+cheddar": "고급진 치즈", "truffle+pickle": "새콤한 귀족", "truffle+onion": "프렌치 눈물", "truffle+tomato": "트러플 트러블", "truffle+lettuce": "럭셔리 샐러드", "blue+onionring": "블루링 서커스", "blue+avocado": "타이다이", "blue+kimchi": "발효 절친", "blue+jalapeno": "블루 플레임", "blue+pineapple": "블루 하와이", "blue+mushroom": "숲속 펑크", "blue+egg": "노른자 블루스", "blue+bacon": "스모키 블루스", "blue+cheddar": "치즈 대전", "blue+pickle": "새콤 블루스", "blue+onion": "블루 티어스", "blue+tomato": "레드 앤 블루", "blue+lettuce": "웨지 샐러드", "onionring+avocado": "바삭 과카", "onionring+kimchi": "K-크런치", "onionring+jalapeno": "불의 고리", "onionring+pineapple": "훌라후프", "onionring+mushroom": "요정의 고리", "onionring+egg": "아침 후광", "onionring+bacon": "로데오", "onionring+cheddar": "치즈 링마스터", "onionring+pickle": "튀김 바구니", "onionring+onion": "양파 인셉션", "onionring+tomato": "가든 파티", "onionring+lettuce": "크런치 타임", "avocado+kimchi": "K-과카", "avocado+jalapeno": "멕시칸 웨이브", "avocado+pineapple": "트로피쿨", "avocado+mushroom": "초록 숲", "avocado+egg": "브런치 클럽", "avocado+bacon": "베이컨 아보 허그", "avocado+cheddar": "과카 앤 치즈", "avocado+pickle": "그린 머신", "avocado+onion": "살사 베르데", "avocado+tomato": "과카몰리 영광", "avocado+lettuce": "샐러드 데이즈", "kimchi+jalapeno": "매운맛 외교", "kimchi+pineapple": "서울발 호놀룰루", "kimchi+mushroom": "템플 스테이", "kimchi+egg": "김볶밥 드림", "kimchi+bacon": "K-바비큐", "kimchi+cheddar": "치즈 K-드라마", "kimchi+pickle": "발효 열차", "kimchi+onion": "눈물의 16화", "kimchi+tomato": "레드 경보", "kimchi+lettuce": "쌈", "jalapeno+pineapple": "스위트 히트", "jalapeno+mushroom": "불타는 숲", "jalapeno+egg": "크레이지 에그", "jalapeno+bacon": "카우보이 킥", "jalapeno+cheddar": "할라피뇨 팝퍼", "jalapeno+pickle": "새콤 화끈", "jalapeno+onion": "불과 눈물", "jalapeno+tomato": "피코 파티", "jalapeno+lettuce": "쿨 앤 핫", "pineapple+mushroom": "정글 바닥", "pineapple+egg": "써니 아일랜드", "pineapple+bacon": "하와이안 베이컨", "pineapple+cheddar": "치즈 훌라", "pineapple+pickle": "탕수", "pineapple+onion": "티키 토치", "pineapple+tomato": "과일 샐러드 사고", "pineapple+lettuce": "비치 바디", "mushroom+egg": "숲속의 아침", "mushroom+bacon": "나무꾼", "mushroom+cheddar": "녹아내린 버섯", "mushroom+pickle": "새콤한 숲", "mushroom+onion": "어니언 포레스트", "mushroom+tomato": "빨간 버섯", "mushroom+lettuce": "숲길 산책", "egg+bacon": "빅 브렉퍼스트", "egg+cheddar": "모닝 글로리", "egg+pickle": "피크닉 에그", "egg+onion": "오믈렛 드림", "egg+tomato": "샥슈카", "egg+lettuce": "가든 브런치", "bacon+cheddar": "베이컨치즈", "bacon+pickle": "다이너 클래식", "bacon+onion": "스모키 마운틴", "bacon+tomato": "상추 빠진 BLT", "bacon+lettuce": "토마토 빠진 BLT", "cheddar+pickle": "드라이브스루", "cheddar+onion": "치즈 어니언", "cheddar+tomato": "토마토 멜트", "cheddar+lettuce": "치즈 그린", "pickle+onion": "핫도그 노점", "pickle+tomato": "델리 카운터", "pickle+lettuce": "크런치 스쿼드", "onion+tomato": "살사 나이트", "onion+lettuce": "샐러드 바", "tomato+lettuce": "클래식"};
export const COMBOS = (() => {
  const L = [[]];
  TOPS.forEach((k) => L.push([k]));
  for (let i = 0; i < TOPS.length; i++) for (let j = i + 1; j < TOPS.length; j++) L.push([TOPS[i], TOPS[j]]);
  return L.map((ks) => {
    const sorted = [...ks].sort((x, y) => TOPS.indexOf(x) - TOPS.indexOf(y));
    const key = sorted.length ? sorted.join('+') : 'none';
    const byName = [...ks].sort((x, y) => NAME_ORDER.indexOf(x) - NAME_ORDER.indexOf(y));
    const nameKey = [...ks].sort().join('+');
    const name = KO_TITLE[key] || COMBO_NAME[nameKey] || (ks.length ? byName.map((k) => TOP_SHORT[k]).join('') : '플레인');
    const s = ks.reduce((a, k) => a + TOP_TIER[k], 0);
    let d;
    if (!ks.length) d = '빵과 패티. 그것이면 충분하다.';
    else if (ks.length === 1) d = `${josa(TOP_D[ks[0]], '이', '가')} 주인공.`;
    else d = `${josa(TOP_D[byName[0]], '과', '와')} ${TOP_D[byName[1]]}의 만남.`;
    return { key, ks: sorted, name, s, d, byName };
  });
})();
const COMBO_BY_KEY = Object.fromEntries(COMBOS.map((c) => [c.key, c]));
export const comboKeyOf = (distinct) => {
  const top2 = TOPS.filter((k) => distinct.has(k)).slice(0, 2);
  return top2.length ? top2.join('+') : 'none';
};

const PATTIES = [
  { key: 'beef', name: '소고기', s: 0 },
  { key: 'chicken', name: '치킨', s: 1 },
  { key: 'wagyu', name: '와규', s: 3 },
];
const COUNTS = [
  { name: '싱글', s: 0 },
  { name: '더블', s: 1 },
  { name: '트리플', s: 2 },
];
const DONE_S = [0, 1, 2, 1, 0];
const DONE_D = [
  '…근데 고기가 아직 차갑다. 고든 램지: "It\'s RAW!"',
  '아직 음메 소리가 들린다. 레어 감성.',
  '겉바속촉 미디엄. 이 맛에 버거 먹지.',
  '꼼꼼하게 익혀 든든하다. 아빠 입맛 저격.',
  '숯불향 첨가… 아니 그냥 숯이다. 킹받네.',
];

// ── 레시피 DSL ──  예) 'beef:m*3 cheddar ketchup'
const DCODE = { r0: 0, r: 1, m: 2, w: 3, b: 4, f: 5, c: 6, a: 7 };
const TCODE = { raw: 0, toast: 1, gold: 2, burnt: 3 };
export function recipe(str, bun = 'sesame', toast = 'toast') {
  const t = TOAST_VAL[TCODE[toast]];
  const L = [{ k: bun, r: 'bot', t }];
  let seed = 11;
  for (const tok of str.split(/\s+/).filter(Boolean)) {
    let [body, rep] = tok.split('*');
    rep = rep ? +rep : 1;
    let [k, spec] = body.split(':');
    for (let i = 0; i < rep; i++) {
      seed += 7;
      if (k === 'mid') { L.push({ k: bun, r: 'mid', t, seed }); continue; }
      const kind = INGS[k].kind;
      if (kind === 'patty') {
        if (spec === 'u') L.push({ k, a: 0.02, b: 0.98, seed });
        else { const v = DONE_VAL[DCODE[spec || 'm']]; L.push({ k, a: v, b: v, seed }); }
      } else L.push({ k, seed });
    }
  }
  L.push({ k: bun, r: 'top', t, seed: seed + 3 });
  return L;
}

// ── 버거 분석 ──
export function analyze(stack) {
  const bot = stack[0], top = stack[stack.length - 1];
  const inner = stack.slice(1, -1);
  const cnt = {};
  const pats = [];
  let mids = 0;
  for (const l of inner) {
    if (l.r === 'mid') { mids++; continue; }
    cnt[l.k] = (cnt[l.k] || 0) + 1;
    if (INGS[l.k].kind === 'patty') {
      const v = (l.a + l.b) / 2;
      pats.push({ k: l.k, a: l.a, b: l.b, v, cat: doneCat(v) });
    }
  }
  const distinct = new Set(Object.keys(cnt).filter((k) => INGS[k].kind === 'top'));
  const sauceKinds = new Set(Object.keys(cnt).filter((k) => INGS[k].kind === 'sauce'));
  const b = {
    stack, inner, cnt, pats, mids,
    n: pats.length,
    size: stack.length,
    bun: bot.k,
    bunCat: [toastCat(bot.t), toastCat(top.t)],
    distinct, sauceKinds,
    sauces: SAUCES.reduce((s, k) => s + (cnt[k] || 0), 0),
    types: new Set(pats.map((p) => p.k)),
    cats: new Set(pats.map((p) => p.cat)),
    seq: inner.map((l) => (l.r === 'mid' ? 'mid' : l.k)),
  };
  b.c = (k) => cnt[k] || 0;
  b.has = (...ks) => ks.every((k) => cnt[k] > 0);
  b.all = (c) => pats.length > 0 && pats.every((p) => p.cat === c);
  b.buns = (c) => b.bunCat[0] === c && b.bunCat[1] === c;
  b.none = (c) => pats.every((p) => p.cat !== c);
  b.uneven = pats.some((p) => Math.abs(p.a - p.b) >= 0.75);
  b.onlyOf = (ks) => inner.length > 0 && inner.every((l) => l.r !== 'mid' && ks.includes(l.k));
  return b;
}

// ── 특수 버거 (등급 높은 것부터 판정) ──
const SPECIALS = [
  // 신화
  { key: 'crown', g: 5, name: '왕관 버거', hint: '와규 세 장 이상을 미디엄으로, 금박 두 장, 트러플, 블루치즈. 브리오슈는 황금빛으로.',
    d: "먹기 전에 경례부터. 충성!",
    cond: (b) => b.c('wagyu') >= 3 && b.all(2) && b.c('gold') >= 2 && b.has('truffle', 'blue') && b.bun === 'brioche' && b.buns(2),
    rec: () => recipe('wagyu:m*3 blue truffle gold*2', 'brioche', 'gold') },
  { key: 'perfect', g: 5, name: '완벽주의자', hint: '세 장 이상의 패티를, 한 치의 오차 없이 양면 고르게 미디엄으로. 빵은 황금빛으로.',
    d: "0.01초도 허투루 쓰지 않은 집념. 갓생 그 자체.",
    cond: (b) => b.n >= 3 && b.pats.every((p) => Math.abs(p.v - 0.465) <= 0.03 && Math.abs(p.a - p.b) <= 0.06) && b.buns(2),
    rec: () => recipe('beef:m*3 cheddar', 'sesame', 'gold') },
  { key: 'aurora', g: 5, name: '오로라 버거', hint: '소스 다섯 종류 전부, 그리고 서로 다른 토핑 열네 가지 이상.',
    d: '한 입 베어 물면 하늘에 빛의 커튼이 펼쳐진다고.',
    cond: (b) => b.sauceKinds.size >= 5 && b.distinct.size >= 14,
    rec: () => recipe('beef:m lettuce tomato cheddar onion pickle bacon egg mushroom pineapple jalapeno kimchi avocado onionring blue ketchup mustard mayo bbq sriracha') },
  { key: 'goldwagyu', g: 5, name: '골드 와규 버거', hint: '미디엄 와규에 금박과 트러플. 빵은 황금빛으로.',
    d: '금은 먹는 것이다.',
    cond: (b) => b.has('wagyu', 'gold', 'truffle') && b.all(2) && b.buns(2),
    rec: () => recipe('wagyu:m truffle gold', 'sesame', 'gold') },
  // 전설
  { key: 'truffwagyu', g: 4, name: '트러플 와규 버거', hint: '와규 패티는 전부 미디엄으로, 그 위에 트러플을 두 장 이상.',
    d: '버섯 향과 마블링의 협주곡.',
    cond: (b) => b.has('wagyu') && b.c('truffle') >= 2 && b.all(2),
    rec: () => recipe('wagyu:m truffle*2') },
  { key: 'mountain', g: 4, name: '패티 마운틴', hint: '익힌 패티 열 장 이상.',
    d: '정상에서 바라보는 풍경은 고기다.',
    cond: (b) => b.n >= 10 && b.none(0),
    rec: () => recipe('beef:w*10') },
  { key: 'fullcourse', g: 4, name: '풀코스 버거', hint: '서로 다른 토핑 열두 가지 이상.',
    d: '전채부터 디저트까지 한 번에.',
    cond: (b) => b.distinct.size >= 12,
    rec: () => recipe('beef:m lettuce tomato cheddar onion pickle bacon egg mushroom pineapple jalapeno kimchi avocado') },
  // 영웅
  { key: 'lucky7', g: 3, name: '럭키 세븐', hint: '웰던 패티를 정확히 일곱 장.',
    d: "777 잭팟! 그리고 식곤증.",
    cond: (b) => b.n === 7 && b.all(3),
    rec: () => recipe('beef:w*7') },
  { key: 'babel', g: 3, name: '바벨탑', hint: '익힌 패티 여섯 장 이상.',
    d: "하늘에 닿으려다 턱이 먼저 나갔다.",
    cond: (b) => b.n >= 6 && b.none(0),
    rec: () => recipe('beef:m*6') },
  { key: 'giga', g: 3, name: '기가 타워', hint: '전체 높이 26층 이상.',
    d: "접시가 비명을 지른다. 이게 맞나?",
    cond: (b) => b.size >= 26,
    rec: () => recipe('beef:m*4 lettuce*7 tomato*6 pickle*7') },
  { key: 'crowngold', g: 3, name: '골든 크라운', hint: '황금빛 빵, 미디엄 패티 두 장 이상.',
    d: '빛나는 빵이 왕관처럼 얹혀 있다.',
    cond: (b) => b.buns(2) && b.all(2) && b.n >= 2,
    rec: () => recipe('beef:m*2 cheddar', 'sesame', 'gold') },
  { key: 'fullspectrum', g: 3, name: '풀 스펙트럼', hint: '생부터 재까지, 여덟 가지 굽기의 패티를 한 버거에.',
    d: "생부터 재까지. 패티 멀티버스에 오신 걸 환영합니다.",
    cond: (b) => b.cats.size === 8,
    rec: () => recipe('beef:r0 beef:r beef:m beef:w beef:b beef:f beef:c beef:a') },
  { key: 'gradient', g: 3, name: '그라데이션', hint: '생부터 탄 것까지, 다섯 가지 굽기의 패티를 한 버거에.',
    d: '한 버거 안에 고기의 일생이 담겼다.',
    cond: (b) => b.cats.size === 5,
    rec: () => recipe('beef:r0 beef:r beef:m beef:w beef:b') },
  { key: 'forest', g: 3, name: '숲의 정령', hint: '버섯 세 장 이상과 트러플.',
    d: '촉촉한 숲 냄새가 난다.',
    cond: (b) => b.c('mushroom') >= 3 && b.has('truffle'),
    rec: () => recipe('beef:m mushroom*3 truffle') },
  { key: 'hellfire', g: 3, name: '지옥의 불꽃', hint: '할라피뇨 셋 이상, 스리라차 둘 이상, 패티는 전부 새카맣게.',
    d: '먹는 사람도 패티처럼 될 수 있다.',
    cond: (b) => b.c('jalapeno') >= 3 && b.c('sriracha') >= 2 && b.all(4),
    rec: () => recipe('beef:b jalapeno*3 sriracha*2') },
  { key: 'rainbow', g: 3, name: '무지개 버거', hint: '빨강, 주황, 노랑, 초록, 파랑, 보라. 여섯 색의 토핑.',
    d: '토마토, 체다, 파인애플, 양상추, 블루치즈, 적양파.',
    cond: (b) => b.has('tomato', 'cheddar', 'pineapple', 'lettuce', 'blue', 'onion'),
    rec: () => recipe('beef:m lettuce blue pineapple cheddar tomato onion') },
  { key: 'classicmaster', g: 3, name: '클래식 마스터', hint: '체다, 양상추, 토마토, 양파, 피클, 케첩, 머스타드. 잘 익힌 패티와 잘 구운 빵.',
    d: '모든 버거의 교과서.',
    cond: (b) => b.has('cheddar', 'lettuce', 'tomato', 'onion', 'pickle', 'ketchup', 'mustard') && b.n >= 1 && b.pats.every((p) => p.cat === 2 || p.cat === 3) && b.bunCat.every((c) => c === 1 || c === 2),
    rec: () => recipe('lettuce beef:m cheddar tomato onion pickle ketchup mustard') },
  { key: 'brunch', g: 3, name: '브리오슈 브런치', hint: '브리오슈번에 계란, 베이컨, 아보카도.',
    d: '일요일 오전 열한 시의 맛.',
    cond: (b) => b.bun === 'brioche' && b.has('egg', 'bacon', 'avocado'),
    rec: () => recipe('beef:m avocado bacon egg', 'brioche') },
  { key: 'breadtower', g: 3, name: '빵탑', hint: '중간 빵을 세 장 이상.',
    d: '빵이 주인공이고 고기는 거들 뿐.',
    cond: (b) => b.mids >= 3,
    rec: () => recipe('beef:m mid beef:m mid beef:m mid beef:m') },
  { key: 'devil', g: 3, name: '데빌 버거', hint: '탄 빵, 탄 패티, 스리라차 셋 이상.',
    d: "악마도 한 입 먹고 우유를 찾았다.",
    cond: (b) => b.buns(3) && b.all(4) && b.c('sriracha') >= 3,
    rec: () => recipe('beef:b*2 sriracha*3', 'sesame', 'burnt') },
  { key: 'truffgarden', g: 3, name: '트러플 가든', hint: '패티 없이, 트러플과 양상추와 토마토.',
    d: '채식주의자를 위한 사치.',
    cond: (b) => b.n === 0 && b.has('truffle', 'lettuce', 'tomato'),
    rec: () => recipe('lettuce tomato truffle') },
  // 희귀
  { key: 'ashes', g: 2, name: '잿더미 버거', hint: '패티가 전부 재가 될 때까지 기다리기.',
    d: "흙에서 와서 흙으로. 삼가 고인의 명복을.",
    cond: (b) => b.all(7),
    rec: () => recipe('beef:a') },
  { key: 'charpillar', g: 2, name: '숯 기둥', hint: '새카맣게 탄 패티 네 장 이상.',
    d: '바비큐 그릴 밑에서 발굴되었다.',
    cond: (b) => b.n >= 4 && b.all(4),
    rec: () => recipe('beef:b*4') },
  { key: 'quad', g: 2, name: '쿼드 몬스터', hint: '익힌 패티 네다섯 장.',
    d: "입 최대한 벌려. 더. 더!!",
    cond: (b) => b.n >= 4 && b.n <= 5 && b.none(0),
    rec: () => recipe('beef:m*4 cheddar') },
  { key: 'tricolor', g: 2, name: '삼색 패티', hint: '소고기, 치킨, 와규를 한 번에.',
    d: '육해공… 아니 육육육.',
    cond: (b) => b.types.size === 3,
    rec: () => recipe('beef:m chicken:w wagyu:m') },
  { key: 'saucerainbow', g: 2, name: '소스 무지개', hint: '소스 다섯 종류를 전부.',
    d: '소스 병을 전부 짜 넣었다.',
    cond: (b) => b.sauceKinds.size >= 5,
    rec: () => recipe('beef:m ketchup mustard mayo bbq sriracha') },
  { key: 'spicy', g: 2, name: '매운맛 지옥', hint: '할라피뇨, 김치, 스리라차.',
    d: '혀가 얼얼해서 맛이 기억나지 않는다.',
    cond: (b) => b.has('jalapeno', 'kimchi', 'sriracha'),
    rec: () => recipe('beef:m kimchi jalapeno sriracha') },
  { key: 'hawaiibbq', g: 2, name: '하와이안 BBQ', hint: '파인애플, 베이컨, BBQ소스.',
    d: '와이키키 해변의 바비큐 파티.',
    cond: (b) => b.has('pineapple', 'bacon', 'bbq'),
    rec: () => recipe('beef:m bacon pineapple bbq') },
  { key: 'fiesta', g: 2, name: '멕시칸 피에스타', hint: '할라피뇨, 아보카도, 토마토, 양파.',
    d: '과카몰리를 버거에 쌓으면 이렇게 된다.',
    cond: (b) => b.has('jalapeno', 'avocado', 'tomato', 'onion'),
    rec: () => recipe('beef:m avocado tomato onion jalapeno') },
  { key: 'kburger', g: 2, name: 'K-버거', hint: '김치, 계란후라이, 양상추.',
    d: "밥 대신 빵에 얹은 김치계란. 엄마: \"그래도 밥을 먹어야지.\"",
    cond: (b) => b.has('kimchi', 'egg', 'lettuce'),
    rec: () => recipe('lettuce beef:m kimchi egg') },
  { key: 'minimal', g: 2, name: '미니멀리스트', hint: '황금빛 빵과 미디엄 패티 한 장. 그 외엔 아무것도.',
    d: "덜어낼수록 완벽해진다. 미니멀 갓생.",
    cond: (b) => b.n === 1 && b.inner.length === 1 && b.all(2) && b.buns(2),
    rec: () => recipe('beef:m', 'sesame', 'gold') },
  { key: 'blackwhite', g: 2, name: '흑과 백', hint: '먹물번에 마요네즈 두 번 이상.',
    d: '새까만 빵 위로 하얀 소스가 흐른다.',
    cond: (b) => b.bun === 'squid' && b.c('mayo') >= 2,
    rec: () => recipe('beef:m mayo*2', 'squid') },
  { key: 'munich', g: 2, name: '뮌헨 버거', hint: '프레첼번에 머스타드와 양파.',
    d: '맥주가 생각나는 조합.',
    cond: (b) => b.bun === 'pretzel' && b.has('mustard', 'onion'),
    rec: () => recipe('beef:w onion mustard', 'pretzel') },
  { key: 'doubledecker', g: 2, name: '더블데커', hint: '중간 빵을 끼우고 패티 두 장 이상.',
    d: '2층 버스처럼 층층이.',
    cond: (b) => b.mids >= 1 && b.n >= 2,
    rec: () => recipe('beef:m cheddar mid beef:m lettuce') },
  { key: 'checker', g: 2, name: '체커보드', hint: '패티와 체다치즈를 번갈아 세 번.',
    d: '줄무늬가 반듯하다.',
    cond: (b) => b.seq.join(' ').match(/(?:^| )(beef|chicken|wagyu) cheddar (beef|chicken|wagyu) cheddar (beef|chicken|wagyu) cheddar(?: |$)/) != null,
    rec: () => recipe('beef:m cheddar beef:m cheddar beef:m cheddar') },
  { key: 'fruit', g: 2, name: '프루트 버거', hint: '패티 없이 파인애플과 아보카도.',
    d: '버거인가, 샐러드인가, 디저트인가.',
    cond: (b) => b.n === 0 && b.has('pineapple', 'avocado'),
    rec: () => recipe('avocado pineapple') },
  { key: 'ringtower', g: 2, name: '어니언링 타워', hint: '패티 없이 어니언링 세 개 이상.',
    d: '튀김의, 튀김에 의한, 튀김을 위한.',
    cond: (b) => b.n === 0 && b.c('onionring') >= 3,
    rec: () => recipe('onionring*3') },
  { key: 'angel', g: 2, name: '천사 버거', hint: '황금빛 브리오슈, 계란후라이, 마요네즈.',
    d: '하얗고 폭신하고 부드럽다.',
    cond: (b) => b.bun === 'brioche' && b.buns(2) && b.n >= 1 && b.has('egg', 'mayo'),
    rec: () => recipe('chicken:w egg mayo', 'brioche', 'gold') },
  // 고급
  { key: 'briquette', g: 1, name: '연탄 버거', hint: '패티가 전부 숯이 될 때까지.',
    d: "고기였던 것. 지금은 훌륭한 연료. 실패한 듯 성공했다.",
    cond: (b) => b.n >= 1 && b.pats.every((p) => p.cat >= 6),
    rec: () => recipe('beef:c') },
  { key: 'flambe', g: 1, name: '불쇼 버거', hint: '불이 붙은 패티를 하나라도 넣기.',
    d: "셰프가 일부러 그런 척하고 있다. 아님.",
    cond: (b) => b.pats.some((p) => p.cat >= 5),
    rec: () => recipe('beef:f') },
  { key: 'breakfast', g: 1, name: '아침식사 버거', hint: '계란, 베이컨, 체다치즈.',
    d: '눈 뜨자마자 먹고 싶은 맛.',
    cond: (b) => b.n >= 1 && b.has('egg', 'bacon', 'cheddar'),
    rec: () => recipe('beef:w cheddar bacon egg') },
  { key: 'saucebomb', g: 1, name: '소스 폭탄', hint: '소스를 여섯 번 이상.',
    d: '손에 다 묻는다. 그게 맞다.',
    cond: (b) => b.sauces >= 6,
    rec: () => recipe('beef:m ketchup*2 mustard*2 mayo*2') },
  { key: 'gardener', g: 1, name: '정원사', hint: '양상추 넷 이상, 토마토 둘 이상.',
    d: '버거 사이에 텃밭이 있다.',
    cond: (b) => b.c('lettuce') >= 4 && b.c('tomato') >= 2,
    rec: () => recipe('lettuce*2 beef:m tomato*2 lettuce*2') },
  { key: 'onionblast', g: 1, name: '어니언 폭발', hint: '양파와 어니언링 둘 이상.',
    d: '눈물 나게 맛있다. 정말로 눈물이 난다.',
    cond: (b) => b.has('onion') && b.c('onionring') >= 2,
    rec: () => recipe('beef:m onion onionring*2') },
  { key: 'halfhalf', g: 1, name: '반반 버거', hint: '패티 두 장. 하나는 생, 하나는 탄 것.',
    d: "평균 내면 미디엄이다. 수학적으로는 맞음.",
    cond: (b) => b.n === 2 && b.cats.has(0) && b.cats.has(4),
    rec: () => recipe('beef:r0 beef:b') },
  { key: 'oneside', g: 1, name: '한쪽만 구운 버거', hint: '한 면은 새카맣고 다른 면은 날것인 패티.',
    d: "뒤집는 걸 깜빡했다. 누군지 다 알아.",
    cond: (b) => b.uneven,
    rec: () => recipe('beef:u') },
  { key: 'rawtower', g: 1, name: '생고기 탑', hint: '생 패티 네 장 이상.',
    d: "\"It's RAW!\" × 4. 정육점 진열대 그 자체.",
    cond: (b) => b.n >= 4 && b.all(0),
    rec: () => recipe('beef:r0*4') },
  { key: 'charcoal', g: 1, name: '숯검댕 버거', hint: '빵도 패티도 전부 새카맣게.',
    d: "괜찮아, 다 괜찮아. (안 괜찮음)",
    cond: (b) => b.buns(3) && b.all(4),
    rec: () => recipe('beef:b', 'sesame', 'burnt') },
  { key: 'garden', g: 1, name: '가든 버거', hint: '패티 없이 채소 세 가지 이상.',
    d: '고기 없이도 충분히 버거다.',
    cond: (b) => b.n === 0 && [...b.distinct].filter((k) => VEGGIES.includes(k)).length >= 3,
    rec: () => recipe('lettuce tomato onion') },
  { key: 'eggsand', g: 1, name: '에그 샌드', hint: '패티 없이 계란과 체다치즈.',
    d: '편의점 샌드위치의 고급 버전.',
    cond: (b) => b.n === 0 && b.has('egg', 'cheddar'),
    rec: () => recipe('cheddar egg') },
  { key: 'baconsand', g: 1, name: '베이컨 샌드', hint: '패티 없이 베이컨 두 장 이상.',
    d: '패티가 없어도 고기는 있다.',
    cond: (b) => b.n === 0 && b.c('bacon') >= 2,
    rec: () => recipe('bacon*2') },
  { key: 'chickenclub', g: 1, name: '치킨 클럽', hint: '치킨 패티, 베이컨, 그리고 중간 빵.',
    d: '클럽 샌드위치에서 영감을 받았다.',
    cond: (b) => b.has('chicken', 'bacon') && b.mids >= 1,
    rec: () => recipe('chicken:w bacon mid lettuce tomato') },
  // 일반
  { key: 'air', g: 0, name: '공기 버거', hint: '빵 사이에 아무것도 넣지 않기.',
    d: "공기 맛이 난다. 칼로리 0. 다이어트 성공?",
    cond: (b) => b.inner.length === 0,
    rec: () => recipe('') },
  { key: 'rawall', g: 0, name: '날것 그대로', hint: '굽지 않은 빵과 생 패티만.',
    d: "고든 램지가 울고 갔다. \"It's RAW!\"",
    cond: (b) => b.buns(0) && b.n >= 1 && b.all(0) && b.inner.length === b.n,
    rec: () => recipe('beef:r0', 'sesame', 'raw') },
  { key: 'saucesand', g: 0, name: '소스 샌드', hint: '패티 없이 소스만.',
    d: '빵에 소스를 찍어 먹는 것과 같다.',
    cond: (b) => b.n === 0 && b.onlyOf(SAUCES),
    rec: () => recipe('ketchup') },
  { key: 'cheesesand', g: 0, name: '치즈 샌드', hint: '패티 없이 치즈만.',
    d: '단순하지만 확실하다.',
    cond: (b) => b.n === 0 && b.onlyOf(['cheddar', 'blue']),
    rec: () => recipe('cheddar') },
  { key: 'lettucesand', g: 0, name: '양상추 샌드', hint: '패티 없이 양상추만.',
    d: "다이어트 1일차. (n번째)",
    cond: (b) => b.n === 0 && b.onlyOf(['lettuce']),
    rec: () => recipe('lettuce') },
  { key: 'tomatosand', g: 0, name: '토마토 샌드', hint: '패티 없이 토마토만.',
    d: '이탈리아 할머니가 좋아할 것 같다.',
    cond: (b) => b.n === 0 && b.onlyOf(['tomato']),
    rec: () => recipe('tomato') },
];
// ── 카피캣: 실제로 유명한 버거의 레시피를 그대로 따라 쌓으면 나오는 버거 ──
// pat: 아래에서 위로. S = 아무 소스. 패티/중간빵 사이 구간 안에서는 순서가 바뀌어도 된다 (실제 레시피도 집마다 조금씩 다르니까).
// 패티는 레어~웰던 사이로만 익히면 된다.
export const COPYCATS = [
  { key: 'bigmick', bun: 'sesame', pat: 'S lettuce onion cheddar beef mid S lettuce onion pickle beef',
    name: '빅 믹', d: '노란 아치 아래에서 태어난 2층 버거. 가운데 빵이 핵심이다.',
    hint: '황금 아치 가게의 2층짜리 간판 메뉴. 가운데에 빵이 한 장 더 들어간다. 진짜 레시피를 찾아보고 순서대로 쌓아 봐. 특제 소스는 아무 소스로 대신해도 OK.' },
  { key: 'whoppa', bun: 'sesame', pat: 'beef pickle ketchup onion tomato lettuce mayo',
    name: '와파', d: '불맛 나는 큼직한 패티 한 장에 채소를 산처럼. 왕이 먹는 버거라나.',
    hint: '왕관 쓴 가게의 대표 메뉴. 패티는 한 장, 위로 채소와 소스 두 가지. 실제로 어떻게 쌓는지 찾아봐.' },
  { key: 'qponder', bun: 'sesame', pat: 'cheddar beef cheddar onion pickle ketchup mustard',
    name: '쿼터 폰더러', d: '4분의 1파운드짜리 고민. 치즈가 패티를 위아래로 꽉 붙잡고 있다.',
    hint: '황금 아치 가게의 "4분의 1" 버거, 치즈 버전. 치즈가 두 장인데 위치가 중요하다.' },
  { key: 'dubdub', bun: '', pat: 'S tomato lettuce beef cheddar beef cheddar onion',
    name: '더블-더브', d: '서부 해안의 전설. 메뉴판에 없는 메뉴가 더 유명한 집.',
    hint: '야자수 컵으로 유명한 서부의 버거집. 고기 두 장, 치즈 두 장. 채소는 패티 아래에 깔린다.' },
  { key: 'shack', bun: 'brioche', pat: 'lettuce tomato beef cheddar S',
    name: '쉑 어택', d: '공원 노점에서 시작해 줄 서서 먹는 버거가 됐다. 폭신한 빵이 생명.',
    hint: '뉴욕 공원 노점 출신의 그 버거. 양상추와 토마토가 패티 아래, 소스는 맨 위. 빵은 폭신한 걸로.' },
  { key: 'zinga', bun: 'sesame', pat: 'chicken lettuce mayo',
    name: '징가 징가', d: '할아버지 대령님의 매콤 바삭 치킨버거. 단순한 게 최고다.',
    hint: '하얀 수염 대령님 가게의 매운 치킨버거. 치킨 패티, 양상추, 마요. 그게 전부.' },
  { key: 'fivedudes', bun: 'sesame', pat: 'mayo lettuce pickle tomato beef beef onion mushroom ketchup mustard',
    name: '파이브 듀드 올더웨이', d: '땅콩 상자가 쌓인 그 가게에서 토핑을 전부 달라고 했다.',
    hint: '빨간 체크무늬, 공짜 땅콩의 그 가게. 기본이 패티 두 장이고 "올 더 웨이"로 주문하면 여덟 가지 토핑이 들어간다. 치즈는 없음.' },
  { key: 'baconator', bun: 'sesame', pat: 'beef cheddar bacon bacon bacon beef cheddar bacon bacon bacon ketchup mayo',
    name: '베이커니힐레이터', d: '네모 패티 가게의 베이컨 폭격기. 베이컨 여섯 줄이 터미네이터처럼 돌아왔다.',
    hint: '양갈래 빨간 머리 가게의 베이컨 괴물. 패티 둘, 치즈 둘, 베이컨 여섯 줄, 케첩과 마요.' },
];
const SEG_BREAK = (k) => k === 'mid' || INGS[k]?.kind === 'patty';
function segsOf(tokens) {
  const segs = [[]], brk = [];
  for (const k of tokens) { if (SEG_BREAK(k)) { brk.push(k); segs.push([]); } else segs[segs.length - 1].push(k); }
  return { segs, brk };
}
function copyMatcher(c) {
  const want = segsOf(c.pat.split(' '));
  return (b) => {
    if (c.bun && b.bun !== c.bun) return false;
    if (!b.pats.every((p) => p.cat >= 1 && p.cat <= 3)) return false;
    const got = segsOf(b.seq);
    if (got.brk.join() !== want.brk.join()) return false;
    return want.segs.every((ws, i) => {
      const cnt = {};
      for (const k of got.segs[i]) cnt[k] = (cnt[k] || 0) + 1;
      let wild = 0;
      for (const k of ws) { if (k === 'S') { wild++; continue; } if (!cnt[k]) return false; cnt[k]--; }
      let rest = 0;
      for (const k in cnt) { if (!cnt[k]) continue; if (INGS[k].kind !== 'sauce') return false; rest += cnt[k]; }
      return rest === wild;
    });
  };
}
for (const c of COPYCATS) {
  SPECIALS.push({ key: `copy.${c.key}`, copy: c, g: 3, name: c.name, d: c.d, hint: c.hint, cond: copyMatcher(c),
    rec: () => recipe(c.pat.replace(/\bS\b/g, 'mayo').replace(/beef|chicken/g, '$&:m'), c.bun || 'sesame') });
}

// 같은 재료를 많이 넣을수록 이름이 길어지는 버거
for (const k of Object.keys(EN.OVERLOAD_EN)) {
  const bonus = k === 'gold' ? 2 : k === 'truffle' ? 1 : 0;
  EN.OVERLOAD_TIERS.forEach((need, tier) => {
    SPECIALS.push({
      key: `over.${k}.${tier}`, over: k, tier, g: Math.min(5, 1 + tier + bonus),
      name: `${INGS[k].name} ${['듬뿍', '폭탄', '대재앙'][tier]} 버거`,
      hint: `${INGS[k].name}을(를) ${need}개 이상.`,
      d: ['많이 넣었다.', '선 넘네…', '9000 넘었다!!'][tier],
      cond: (b) => b.c(k) >= need,
      rec: () => recipe(`beef:m ${k}*${need}`),
    });
  });
}

// ── 도감 생성 ──
const LAYER_ORDER = ['lettuce', 'P', 'cheddar', 'blue', 'bacon', 'egg', 'mushroom', 'pineapple', 'jalapeno', 'kimchi', 'avocado', 'onionring', 'onion', 'pickle', 'truffle', 'gold', 'tomato'];
function comboRecipe(c, bun, pat, done, cnt) {
  const parts = pat ? [] : ['ketchup']; // 샌드는 소스를 곁들여 '치즈 샌드' 같은 특수 버거와 구분
  for (const k of LAYER_ORDER) {
    if (k === 'P') { if (pat) parts.push(`${pat}:${['r0', 'r', 'm', 'w', 'b'][done]}*${cnt + 1}`); }
    else if (c.ks.includes(k)) parts.push(k);
  }
  return recipe(parts.join(' '), bun);
}
// 점수 → 등급 (위로 갈수록 적게)
function gradeOfScore(s) { return s <= 6 ? 0 : s <= 8 ? 1 : s <= 10 ? 2 : s <= 12 ? 3 : s <= 14 ? 4 : 5; }
const G_MIN = [0, 7, 9, 11, 13, 15];

export const CATALOG = [];
export const BY_ID = {};
export const ALL_CANDIDATES = [];
(function build() {
  const cand = [];
  COMBOS.forEach((c) => {
    BUNS.forEach((bun) => {
      const bp = BUN_PREFIX[bun] ? `${BUN_PREFIX[bun]} ` : '';
      // 패티 없는 샌드
      if (c.ks.length) {
        const score = c.s + BUN_S[bun];
        const g = Math.min(3, gradeOfScore(score));
        cand.push({
          id: `N.${c.key}.${bun}`, type: 'sand', combo: c.key, bun, pat: '', g, score,
          name: `${c.name} 샌드`,
          d: `패티 없이 만든 샌드위치. ${c.d}${BUN_D[bun]}`,
          hint: `패티 없이 · ${INGS[bun].name} · 핵심 토핑: ${c.ks.map((k) => INGS[k].name).join(' + ')}`,
          rec: () => comboRecipe(c, bun, null),
        });
      }
      PATTIES.forEach((pat) => {
        COUNTS.forEach((cn, ci) => {
          DONE.forEach((dn, di) => {
            const score = c.s + pat.s + cn.s + DONE_S[di] + BUN_S[bun];
            cand.push({
              id: `B.${c.key}.${bun}.${pat.key}.${ci}.${di}`, type: 'family', combo: c.key, bun, pat: pat.key, cnt: ci, done: di,
              g: gradeOfScore(score), score,
              name: `${c.name} ${{ beef: '버거', chicken: '치킨버거', wagyu: '와규버거' }[pat.key]}`,
              d: `${c.d}${BUN_D[bun]} ${DONE_D[di]}`,
              hint: `${pat.name} 패티 ${ci + 1}장${ci === 2 ? ' 이상' : ''} · ${dn} · ${INGS[bun].name} · ${c.ks.length ? `핵심 토핑: ${c.ks.map((k) => INGS[k].name).join(' + ')}` : '토핑 없이'}`,
              rec: () => comboRecipe(c, bun, pat.key, di, ci),
            });
          });
        });
      });
    });
  });
  for (const e of cand) {
    ALL_CANDIDATES.push(e);
    e.price = Math.round(GRADES[e.g].base * (1 + 0.1 * (e.score - G_MIN[e.g])));
    CATALOG.push(e);
    BY_ID[e.id] = e;
  }
  for (const s of SPECIALS) {
    const e = { id: `S.${s.key}`, key: s.key, copy: s.copy, over: s.over, tier: s.tier, type: 'special', g: s.g, name: s.name, d: s.d, hint: s.hint, cond: s.cond, rec: s.rec, pat: '', bun: '' };
    e.price = Math.round(GRADES[s.g].base * 1.35);
    CATALOG.push(e);
    BY_ID[e.id] = e;
  }
})();

// 카피캣은 레시피가 정확해야 나오니까 가장 먼저 판정
const SPECIAL_ENTRIES = SPECIALS.map((s) => BY_ID[`S.${s.key}`]).sort((a, b) => (b.copy ? 1 : 0) - (a.copy ? 1 : 0) || b.g - a.g);

// 버거 판정: 도감 항목 또는 null
export function classify(stack) {
  const b = analyze(stack);
  for (const e of SPECIAL_ENTRIES) if (e.cond(b)) return { entry: e, b };
  const combo = comboKeyOf(b.distinct);
  if (b.n === 0) return { entry: BY_ID[`N.${combo}.${b.bun}`] || null, b };
  // 패티 종류: 가장 많은 것, 동점이면 고급 쪽
  let pat = 'beef', pc = -1;
  for (const k of ['beef', 'chicken', 'wagyu']) if (b.c(k) >= pc && b.c(k) > 0) { pat = k; pc = b.c(k); }
  const avg = b.pats.reduce((s, p) => s + p.v, 0) / b.n;
  const di = Math.min(4, doneCat(avg)); // 도감의 일반 버거는 '탄'까지 (그 너머는 특수 버거)
  const ci = Math.min(2, b.n - 1);
  return { entry: BY_ID[`B.${combo}.${b.bun}.${pat}.${ci}.${di}`] || null, b };
}

// 특수 버거에 가려져 실제로 만들 수 없는 항목은 도감에서 뺀다, 그다음 번호 매기기
(function finalize() {
  const ex = new Set(EXCLUDED);
  const keep = globalThis.__BURGER_FULL_CHECK ? [...CATALOG] : CATALOG.filter((e) => !ex.has(e.id));
  const kept = new Set(keep);
  for (const e of CATALOG) if (!kept.has(e)) delete BY_ID[e.id];
  CATALOG.length = 0;
  CATALOG.push(...keep.sort((a, b) => a.g - b.g));
  CATALOG.forEach((e, i) => { e.no = i + 1; });
})();

// 실제 판매가 (품질 보정)
export function salePrice(entry, b) {
  if (!entry) return { price: 3, notes: [] };
  let m = 1;
  const notes = [];
  const tm = (TOAST_MULT[b.bunCat[0]] + TOAST_MULT[b.bunCat[1]]) / 2;
  m *= tm;
  if (tm > 1.01) notes.push(t('note.golden', { m: tm.toFixed(2) }));
  else if (tm < 0.99) notes.push(t('note.bun', { m: tm.toFixed(2) }));
  const bm = INGS[b.bun].mult || 1;
  if (bm > 1) { m *= bm; notes.push(`${ingName(b.bun)} ×${bm}`); }
  if (b.uneven && entry.id !== 'S.oneside') { m *= 0.85; notes.push(t('note.uneven')); }
  const extra = b.inner.filter((l) => l.r !== 'mid' && INGS[l.k].kind !== 'patty').length;
  const em = 1 + Math.min(0.3, extra * 0.03);
  if (extra > 0) { m *= em; notes.push(t('note.toppings', { n: extra, m: em.toFixed(2) })); }
  return { price: Math.max(1, Math.round(entry.price * m)), notes };
}

// ── 언어별 텍스트 ──
const en = () => getLang() !== 'ko';
export const ingName = (k) => (en() ? EN.ING_EN[k][0] : INGS[k].name);
export const ingDesc = (k) => (en() ? EN.ING_EN[k][1] : INGS[k].desc);
export const gradeName = (g) => (en() ? EN.GRADE_EN[g] : GRADES[g].name);
export const upName = (k) => (en() ? EN.UP_EN[k][0] : UPGRADES[k].name);
export const upDesc = (k) => (en() ? EN.UP_EN[k][1] : UPGRADES[k].desc);
export const doneLabel = (i) => (en() ? EN.DONE_EN.concat(EN.DONE_EN_X)[i] : DONE.concat(DONE_X)[i]);
export const toastLabel = (i) => (en() ? EN.TOAST_EN[i] : TOAST[i]);
export const pattyShort = (k) => (en() ? EN.PATTY_EN[k] : INGS[k].name.replace(' 패티', ''));
const comboEn = (key) => EN.COMBO_EN[key];
const keyToppingsEn = (key) => (key === 'none' ? 'No toppings' : `Key toppings: ${key.split('+').map((k) => EN.ING_EN[k][0]).join(' + ')}`);
// 이름은 메뉴판처럼 짧게 (조합 이름 + 버거 종류), 장수/굽기/빵은 부제로
const PATTY_NOUN = { beef: 'Burger', chicken: 'Chicken Burger', wagyu: 'Wagyu Burger' };
export function nameOf(e) {
  if (!en()) return e.name;
  if (e.type === 'special') return e.over ? EN.overloadName(e.over, e.tier) : EN.SPECIAL_EN[e.key][0];
  const c = EN.COMBO_EN[e.combo][0];
  if (e.type === 'sand') return `${c} Sandwich`;
  return `${c} ${PATTY_NOUN[e.pat]}`;
}
export function subOf(e) {
  if (e.type === 'special') return e.copy ? (en() ? 'Copycat' : '카피캣') : '';
  const parts = [];
  if (e.type === 'family') {
    if (e.cnt > 0) parts.push(en() ? ['', 'Double', 'Triple'][e.cnt] : ['', '더블', '트리플'][e.cnt]);
    parts.push(doneLabel(e.done));
  }
  if (e.bun !== 'sesame' || e.type === 'sand') parts.push(ingName(e.bun));
  return parts.join(' · ');
}
// 설명 문장 고르기: 굽기/장수/빵이 한 칸씩 달라질 때마다 버전이 돌아가서 이웃한 버거끼리 겹치지 않는다
const hashStr = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const BUN_IX = { sesame: 0, brioche: 1, squid: 2, pretzel: 3 };
const PAT_IX = { beef: 0, chicken: 1, wagyu: 2 };
const rot = (arr, i) => arr[((i % arr.length) + arr.length) % arr.length];
const KO_SAND = ['패티 없이 만든 샌드위치.', '패티는 어디 갔나요?', '고기? 그게 뭔데?', '버거인 척하는 샌드위치.'];
const KO_COUNT = [[], ['패티 두 장. 아는 사람은 안다.', '더블은 국룰.', '한 장으론 부족했다.', '두 배로 든든하다.', '패티가 외롭지 않게 둘이서.'],
  ['패티 세 장. 턱 스트레칭 필수.', '트리플이다. 이게 맞나?', '세 장 쌓았다. 건축 허가 필요.', '입이 찢어질 각오를 하자.', '높이가 곧 자신감.']];
const KO_BUN = {
  brioche: ['버터 향 브리오슈로 감쌌다.', '빵에서 버터 냄새가 폴폴. 고급짐 한도 초과.', '브리오슈번이라 촉촉 그 자체.', '빵이 케이크인 줄 알았다.', '새끼손가락 들고 먹어야 할 것 같다.'],
  squid: ['새까만 먹물번이 인상적이다.', '먹물번. 중2병 감성 아님 주의.', '빵이 까맣다. 맛은 안 까맣다.', '먹고 나면 이가 까매질 수 있음.', '검은 빵, 진지한 분위기.'],
  pretzel: ['쫄깃한 프레첼번이 씹는 맛을 더한다.', '굵은 소금이 톡톡. 맥주가 생각난다.', '프레첼번이라 쫄깃쫄깃.', '빵이 꼬여 있다. 성격은 안 꼬였다.', '독일 감성 한 스푼.'],
};
const KO_PLAIN = ['빵과 패티. 그것이면 충분하다.', '토핑? 그런 건 사치다. 근본 그 자체.', '아무것도 안 넣었다. 자신감의 표현.'];
const KO_ONE = [(a) => `${josa(a, '이', '가')} 주인공.`, (a) => `${a} 하나로 승부한다.`, (a) => `오늘의 주인공은 ${a}.`, (a) => `${a} 듬뿍. 이게 바로 포인트.`];
const KO_TWO = [
  (a, b) => `${josa(a, '과', '와')} ${b}의 만남.`,
  (a, b) => `${a}에 ${josa(b, '을', '를')} 더했다. 이건 못 참지.`,
  (a, b) => `${a}, 그리고 ${b}. 말이 필요 없다.`,
  (a, b) => `${josa(a, '과', '와')} ${b}, 생각보다 잘 어울린다.`,
  (a, b) => `${josa(b, '이', '가')} ${josa(a, '을', '를')} 만났을 때.`,
];
function koCombo(c, i) {
  if (!c.ks.length) return rot(KO_PLAIN, i);
  if (c.ks.length === 1) return rot(KO_ONE, i)(TOP_D[c.ks[0]]);
  return rot(KO_TWO, i)(TOP_D[c.byName[0]], TOP_D[c.byName[1]]);
}
export function descOf(e) {
  if (e.type === 'special') {
    if (!en()) return e.d;
    if (e.over) return `${EN.OVERLOAD_EN[e.over][3]} ${EN.OVERLOAD_TIER_EN[e.tier]}`;
    return EN.SPECIAL_EN[e.key][1];
  }
  const c = COMBO_BY_KEY[e.combo];
  const h = hashStr(e.combo);
  const bi = BUN_IX[e.bun];
  if (e.type === 'sand') {
    const i = bi + (h % 5);
    if (!en()) return `${rot(KO_SAND, i)} ${koCombo(c, i + 1)}${e.bun !== 'sesame' ? ` ${rot(KO_BUN[e.bun], i)}` : ''}`;
    const lines = [EN.COMBO_EN[e.combo][1], ...EN.COMBO_ALT[e.combo]];
    const bq = EN.BUN_QUIPS[e.bun];
    return `${rot(EN.SAND_INTROS, i)} ${rot(lines, i + 1)}${bq.length ? rot(bq, i) : ''}`;
  }
  const pi = PAT_IX[e.pat];
  const iCombo = e.done + e.cnt * 2 + pi + bi * 4 + (h % 7);   // 굽기가 한 칸 바뀌면 다른 문장, 빵이 바뀌는 경계에서도 이어지지 않게
  const iDone = e.cnt + bi * 2 + pi * 3 + (h % 5);             // 같은 굽기라도 장수/빵이 바뀌면 다른 문장
  if (!en()) {
    let ko = `${koCombo(c, iCombo)} ${rot(DONE_D_KO_ALL[e.done], iDone)}`;
    const slotK = (e.done + h) % 3;
    if (slotK === 0 && e.cnt > 0) ko += ` ${rot(KO_COUNT[e.cnt], e.done + bi + (h % 5))}`;
    else if (slotK === 1 && e.bun !== 'sesame') ko += ` ${rot(KO_BUN[e.bun], e.done + e.cnt * 2 + pi + (h % 5))}`;
    return ko;
  }
  const lines = [EN.COMBO_EN[e.combo][1], ...EN.COMBO_ALT[e.combo]];
  let out = `${rot(lines, iCombo)} ${rot(EN.DONE_QUIPS[e.pat][e.done], iDone)}`;
  // 장수/빵 멘트는 세 칸에 한 번꼴로, 둘 중 하나만 (이웃한 버거끼리 겹치지 않도록 자리를 엇갈림)
  const slot = (e.done + h) % 3;
  if (slot === 0 && e.cnt > 0) out += rot(EN.COUNT_QUIPS[e.cnt], e.done + bi + (h % 6));
  else if (slot === 1 && e.bun !== 'sesame') out += rot(EN.BUN_QUIPS[e.bun], e.done + e.cnt * 2 + pi + (h % 6));
  return out;
}
const DONE_D_KO_ALL = EN.DONE_D_KO;
// 카피캣 버거의 정확한 쌓는 순서 (찾은 뒤 레시피 칸에 보여 줌)
export function buildOf(e) {
  const c = e.copy;
  const bun = ingName(c.bun || 'sesame');
  const name = (k) => (k === 'S' ? (en() ? 'Any sauce' : '아무 소스') : k === 'mid' ? (en() ? 'Middle bun' : '중간 빵') : ingName(k));
  const parts = c.pat.split(' ').map(name);
  const head = c.bun ? bun : en() ? 'Any bun' : '아무 빵';
  return `${head} → ${parts.join(' → ')} → ${head}<br><small>${en() ? 'Bottom to top. Order within each patty section can vary. Cook patties rare to well.' : '아래에서 위로. 패티 사이 구간 안에서는 순서가 달라도 된다. 패티는 레어~웰던.'}</small>`;
}
export function hintOf(e) {
  if (!en()) return e.hint;
  if (e.type === 'special') return e.over ? `${EN.OVERLOAD_TIERS[e.tier]} or more ${EN.ING_EN[e.over][0]}.` : EN.SPECIAL_EN[e.key][2];
  if (e.type === 'sand') return `No patty · ${EN.BUN_EN[e.bun]} · ${keyToppingsEn(e.combo)}`;
  const n = e.cnt + 1;
  return `${n}${e.cnt === 2 ? '+' : ''} ${EN.PATTY_EN[e.pat]} patt${n > 1 ? 'ies' : 'y'} · ${EN.DONE_EN[e.done]} · ${EN.BUN_EN[e.bun]} · ${keyToppingsEn(e.combo)}`;
}
