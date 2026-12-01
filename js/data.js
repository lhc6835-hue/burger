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
export const DONE_CUT = [0.12, 0.35, 0.58, 0.82];
export const DONE_VAL = [0.04, 0.24, 0.465, 0.7, 0.95];
export const TOAST = ['생빵', '토스트', '황금빛', '탄빵'];
export const TOAST_CUT = [0.15, 0.45, 0.72];
export const TOAST_VAL = [0.05, 0.3, 0.58, 0.9];
export const TOAST_MULT = [0.85, 1, 1.25, 0.6];
export const doneCat = (v) => { let i = 0; while (i < 4 && v >= DONE_CUT[i]) i++; return i; };
export const toastCat = (t) => { let i = 0; while (i < 3 && t >= TOAST_CUT[i]) i++; return i; };

// ── 계열 ──
export const FAMILIES = [
  { key: 'plain', name: '플레인버거', sig: [], s: 0, d: '빵과 패티. 그것이면 충분하다.' },
  { key: 'cheese', name: '치즈버거', sig: ['cheddar'], s: 0, d: '녹아내린 체다치즈가 패티를 감싼다.' },
  { key: 'classic', name: '클래식버거', sig: ['lettuce', 'tomato'], s: 1, d: '아삭한 양상추와 토마토, 정석의 맛.' },
  { key: 'bacon', name: '베이컨버거', sig: ['bacon'], s: 1, d: '바삭한 베이컨의 짭짤한 한 방.' },
  { key: 'egg', name: '에그버거', sig: ['egg'], s: 1, d: '노른자가 터지는 순간이 하이라이트.' },
  { key: 'baconcheese', name: '베이컨치즈버거', sig: ['bacon', 'cheddar'], s: 2, d: '베이컨과 치즈, 실패할 수 없는 조합.' },
  { key: 'mushroom', name: '머쉬룸버거', sig: ['mushroom'], s: 2, d: '버터에 볶은 버섯의 깊은 풍미.' },
  { key: 'hawaiian', name: '하와이안버거', sig: ['pineapple'], s: 2, d: '달콤한 파인애플이 육즙과 만난다.' },
  { key: 'jalapeno', name: '할라피뇨버거', sig: ['jalapeno'], s: 3, d: '한 입마다 매콤함이 톡 터진다.' },
  { key: 'kimchi', name: '김치버거', sig: ['kimchi'], s: 3, d: '잘 익은 김치의 새콤한 감칠맛.' },
  { key: 'avocado', name: '아보카도버거', sig: ['avocado'], s: 3, d: '크리미한 아보카도가 부드럽게 감싼다.' },
  { key: 'onionring', name: '어니언링버거', sig: ['onionring'], s: 3, d: '패티 위에 통째로 올린 바삭한 어니언링.' },
];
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
  '…근데 고기가 아직 차갑다. 용감한 사람만 먹을 수 있다.',
  '속은 촉촉한 선홍빛.',
  '겉은 바삭, 속은 분홍빛. 완벽한 밸런스.',
  '속까지 꼼꼼히 익혀 든든하다.',
  '숯 향이… 아니, 그냥 숯이다.',
];

// ── 레시피 DSL ──  예) 'beef:m*3 cheddar ketchup'
const DCODE = { r0: 0, r: 1, m: 2, w: 3, b: 4 };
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
    d: '모든 최고급 재료가 한 자리에. 먹기 전에 경례부터.',
    cond: (b) => b.c('wagyu') >= 3 && b.all(2) && b.c('gold') >= 2 && b.has('truffle', 'blue') && b.bun === 'brioche' && b.buns(2),
    rec: () => recipe('wagyu:m*3 blue truffle gold*2', 'brioche', 'gold') },
  { key: 'perfect', g: 5, name: '완벽주의자', hint: '세 장 이상의 패티를, 한 치의 오차 없이 양면 고르게 미디엄으로. 빵은 황금빛으로.',
    d: '0.01초도 허투루 쓰지 않은 집념의 결정체.',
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
  { key: 'truffwagyu', g: 4, name: '트러플 와규 버거', hint: '와규 패티는 전부 미디엄으로, 그 위에 트러플.',
    d: '버섯 향과 마블링의 협주곡.',
    cond: (b) => b.has('wagyu', 'truffle') && b.all(2),
    rec: () => recipe('wagyu:m truffle') },
  { key: 'imperial', g: 4, name: '임페리얼 버거', hint: '금박을 세 장 이상.',
    d: '황제의 식탁에서만 허락되던 버거.',
    cond: (b) => b.c('gold') >= 3,
    rec: () => recipe('beef:w gold*3') },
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
    d: '7이 세 번 겹치면 잭팟. 패티 일곱 장이면 배부름.',
    cond: (b) => b.n === 7 && b.all(3),
    rec: () => recipe('beef:w*7') },
  { key: 'babel', g: 3, name: '바벨탑', hint: '익힌 패티 여섯 장 이상.',
    d: '하늘에 닿으려다 턱이 먼저 빠졌다.',
    cond: (b) => b.n >= 6 && b.none(0),
    rec: () => recipe('beef:m*6') },
  { key: 'giga', g: 3, name: '기가 타워', hint: '전체 높이 26층 이상.',
    d: '접시가 휘청인다.',
    cond: (b) => b.size >= 26,
    rec: () => recipe('beef:m*4 lettuce*7 tomato*6 pickle*7') },
  { key: 'crowngold', g: 3, name: '골든 크라운', hint: '황금빛 빵, 미디엄 패티 두 장 이상.',
    d: '빛나는 빵이 왕관처럼 얹혀 있다.',
    cond: (b) => b.buns(2) && b.all(2) && b.n >= 2,
    rec: () => recipe('beef:m*2 cheddar', 'sesame', 'gold') },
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
    d: '악마도 한 입 먹고 물을 찾았다.',
    cond: (b) => b.buns(3) && b.all(4) && b.c('sriracha') >= 3,
    rec: () => recipe('beef:b*2 sriracha*3', 'sesame', 'burnt') },
  { key: 'truffgarden', g: 3, name: '트러플 가든', hint: '패티 없이, 트러플과 양상추와 토마토.',
    d: '채식주의자를 위한 사치.',
    cond: (b) => b.n === 0 && b.has('truffle', 'lettuce', 'tomato'),
    rec: () => recipe('lettuce tomato truffle') },
  // 희귀
  { key: 'charpillar', g: 2, name: '숯 기둥', hint: '새카맣게 탄 패티 네 장 이상.',
    d: '바비큐 그릴 밑에서 발굴되었다.',
    cond: (b) => b.n >= 4 && b.all(4),
    rec: () => recipe('beef:b*4') },
  { key: 'quad', g: 2, name: '쿼드 몬스터', hint: '익힌 패티 네다섯 장.',
    d: '입을 최대한 벌려도 모자라다.',
    cond: (b) => b.n >= 4 && b.n <= 5 && b.none(0),
    rec: () => recipe('beef:m*4 cheddar') },
  { key: 'tricolor', g: 2, name: '삼색 패티', hint: '소고기, 치킨, 와규를 한 번에.',
    d: '육해공… 아니 육육육.',
    cond: (b) => b.types.size === 3,
    rec: () => recipe('beef:m chicken:w wagyu:m') },
  { key: 'cheeseflood', g: 2, name: '치즈 홍수', hint: '체다치즈 다섯 장 이상.',
    d: '치즈가 흘러넘쳐 접시를 덮었다.',
    cond: (b) => b.c('cheddar') >= 5,
    rec: () => recipe('beef:m cheddar*5') },
  { key: 'bluemountain', g: 2, name: '블루 마운틴', hint: '블루치즈 세 장 이상.',
    d: '호불호의 끝판왕.',
    cond: (b) => b.c('blue') >= 3,
    rec: () => recipe('beef:m blue*3') },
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
    d: '밥 대신 빵에 얹은 김치계란.',
    cond: (b) => b.has('kimchi', 'egg', 'lettuce'),
    rec: () => recipe('lettuce beef:m kimchi egg') },
  { key: 'baconaddict', g: 2, name: '베이컨 중독', hint: '베이컨 다섯 장 이상.',
    d: '베이컨은 다다익선.',
    cond: (b) => b.c('bacon') >= 5,
    rec: () => recipe('beef:m bacon*5') },
  { key: 'eggtower', g: 2, name: '에그 타워', hint: '계란후라이 네 장 이상.',
    d: '닭들이 단체로 휴가를 냈다.',
    cond: (b) => b.c('egg') >= 4,
    rec: () => recipe('beef:m egg*4') },
  { key: 'minimal', g: 2, name: '미니멀리스트', hint: '황금빛 빵과 미디엄 패티 한 장. 그 외엔 아무것도.',
    d: '덜어낼수록 완벽해진다.',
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
  { key: 'breakfast', g: 1, name: '아침식사 버거', hint: '계란, 베이컨, 체다치즈.',
    d: '눈 뜨자마자 먹고 싶은 맛.',
    cond: (b) => b.n >= 1 && b.has('egg', 'bacon', 'cheddar'),
    rec: () => recipe('beef:w cheddar bacon egg') },
  { key: 'picklelover', g: 1, name: '피클 러버', hint: '피클 다섯 장 이상.',
    d: '피클 빼달라는 사람은 이해할 수 없다.',
    cond: (b) => b.c('pickle') >= 5,
    rec: () => recipe('beef:m pickle*5') },
  { key: 'saucebomb', g: 1, name: '소스 폭탄', hint: '소스를 여섯 번 이상.',
    d: '손에 다 묻는다. 그게 맞다.',
    cond: (b) => b.sauces >= 6,
    rec: () => recipe('beef:m ketchup*6') },
  { key: 'gardener', g: 1, name: '정원사', hint: '양상추 넷 이상, 토마토 둘 이상.',
    d: '버거 사이에 텃밭이 있다.',
    cond: (b) => b.c('lettuce') >= 4 && b.c('tomato') >= 2,
    rec: () => recipe('lettuce*2 beef:m tomato*2 lettuce*2') },
  { key: 'onionblast', g: 1, name: '어니언 폭발', hint: '양파와 어니언링 둘 이상.',
    d: '눈물 나게 맛있다. 정말로 눈물이 난다.',
    cond: (b) => b.has('onion') && b.c('onionring') >= 2,
    rec: () => recipe('beef:m onion onionring*2') },
  { key: 'halfhalf', g: 1, name: '반반 버거', hint: '패티 두 장. 하나는 생, 하나는 탄 것.',
    d: '평균을 내면 미디엄이다. 아마도.',
    cond: (b) => b.n === 2 && b.cats.has(0) && b.cats.has(4),
    rec: () => recipe('beef:r0 beef:b') },
  { key: 'oneside', g: 1, name: '한쪽만 구운 버거', hint: '한 면은 새카맣고 다른 면은 날것인 패티.',
    d: '뒤집는 걸 깜빡했다.',
    cond: (b) => b.uneven,
    rec: () => recipe('beef:u') },
  { key: 'rawtower', g: 1, name: '생고기 탑', hint: '생 패티 네 장 이상.',
    d: '정육점 진열대를 그대로 옮겼다.',
    cond: (b) => b.n >= 4 && b.all(0),
    rec: () => recipe('beef:r0*4') },
  { key: 'charcoal', g: 1, name: '숯검댕 버거', hint: '빵도 패티도 전부 새카맣게.',
    d: '불조심.',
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
    d: '공기 맛이 난다. 신선한 공기.',
    cond: (b) => b.inner.length === 0,
    rec: () => recipe('') },
  { key: 'rawall', g: 0, name: '날것 그대로', hint: '굽지 않은 빵과 생 패티만.',
    d: '조리라는 개념이 없는 버거.',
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
    d: '다이어트 중입니다.',
    cond: (b) => b.n === 0 && b.onlyOf(['lettuce']),
    rec: () => recipe('lettuce') },
  { key: 'tomatosand', g: 0, name: '토마토 샌드', hint: '패티 없이 토마토만.',
    d: '이탈리아 할머니가 좋아할 것 같다.',
    cond: (b) => b.n === 0 && b.onlyOf(['tomato']),
    rec: () => recipe('tomato') },
];

// ── 도감 생성 ──
const FAM_ORDER = ['lettuce', 'beefs', 'cheddar', 'bacon', 'egg', 'mushroom', 'pineapple', 'jalapeno', 'kimchi', 'avocado', 'onionring', 'tomato'];
function famRecipe(fam, pat, done, cnt) {
  const parts = [];
  for (const k of FAM_ORDER) {
    if (k === 'beefs') parts.push(`${pat}:${['r0', 'r', 'm', 'w', 'b'][done]}*${cnt + 1}`);
    else if (fam.sig.includes(k)) parts.push(k);
  }
  return recipe(parts.join(' '));
}

function gradeOfScore(s) { return s <= 4 ? 0 : s <= 6 ? 1 : s <= 7 ? 2 : s <= 8 ? 3 : 4; }

export const CATALOG = [];
export const BY_ID = {};
(function build() {
  let no = 1;
  FAMILIES.forEach((fam, fi) => {
    PATTIES.forEach((pat, pi) => {
      COUNTS.forEach((cn, ci) => {
        DONE.forEach((dn, di) => {
          const score = fam.s + pat.s + cn.s + DONE_S[di];
          const g = gradeOfScore(score);
          const e = {
            id: `F.${fam.key}.${pat.key}.${ci}.${di}`,
            no: 0, type: 'family', fam: fi, pat: pat.key, cnt: ci, done: di, g, score,
            name: fam.key === 'plain' && pat.key === 'beef' && ci === 0 ? `${dn} 플레인버거` : `${dn} ${cn.name} ${pat.name} ${fam.name}`,
            d: `${fam.d} ${DONE_D[di]}`,
            hint: `${pat.name} 패티 ${ci + 1}장${ci === 2 ? ' 이상' : ''} · ${dn} · ${fam.sig.length ? fam.sig.map((k) => INGS[k].name).join(' + ') : '토핑 없이'}`,
            rec: () => famRecipe(fam, pat.key, di, ci),
          };
          e.price = Math.round(GRADES[g].base * (1 + 0.12 * (score - [0, 5, 7, 8, 9][g])) + fi * 0.6 + di * 0.4);
          CATALOG.push(e);
        });
      });
    });
  });
  for (const s of SPECIALS) {
    const e = { id: `S.${s.key}`, type: 'special', g: s.g, name: s.name, d: s.d, hint: s.hint, cond: s.cond, rec: s.rec };
    e.price = Math.round(GRADES[s.g].base * 1.35);
    CATALOG.push(e);
  }
  // 도감 번호: 등급 순, 같은 등급 안에서는 생성 순서
  const sorted = [...CATALOG].sort((a, b) => a.g - b.g);
  sorted.forEach((e, i) => { e.no = i + 1; });
  CATALOG.sort((a, b) => a.no - b.no);
  for (const e of CATALOG) BY_ID[e.id] = e;
})();

const SPECIAL_ENTRIES = SPECIALS.map((s) => BY_ID[`S.${s.key}`]).sort((a, b) => b.g - a.g);

// 버거 판정: 도감 항목 또는 null
export function classify(stack) {
  const b = analyze(stack);
  for (const e of SPECIAL_ENTRIES) if (e.cond(b)) return { entry: e, b };
  if (b.n === 0) return { entry: null, b };
  // 계열: 가장 큰 시그니처 일치, 동점이면 점수 높은 쪽
  let best = 0;
  FAMILIES.forEach((f, i) => {
    if (!f.sig.every((k) => b.c(k) > 0)) return;
    const bf = FAMILIES[best];
    if (f.sig.length > bf.sig.length || (f.sig.length === bf.sig.length && f.s >= bf.s)) best = i;
  });
  // 패티 종류: 가장 많은 것, 동점이면 고급 쪽
  const order = ['beef', 'chicken', 'wagyu'];
  let pat = 'beef', pc = -1;
  for (const k of order) if (b.c(k) >= pc && b.c(k) > 0) { pat = k; pc = b.c(k); }
  const avg = b.pats.reduce((s, p) => s + p.v, 0) / b.n;
  const di = doneCat(avg);
  const ci = Math.min(2, b.n - 1);
  return { entry: BY_ID[`F.${FAMILIES[best].key}.${pat}.${ci}.${di}`], b };
}

// 실제 판매가 (품질 보정)
export function salePrice(entry, b) {
  if (!entry) return { price: 3, notes: [] };
  let m = 1;
  const notes = [];
  const tm = (TOAST_MULT[b.bunCat[0]] + TOAST_MULT[b.bunCat[1]]) / 2;
  m *= tm;
  if (tm > 1.01) notes.push(`황금빛 빵 ×${tm.toFixed(2)}`);
  else if (tm < 0.99) notes.push(`빵 상태 ×${tm.toFixed(2)}`);
  const bm = INGS[b.bun].mult || 1;
  if (bm > 1) { m *= bm; notes.push(`${INGS[b.bun].name} ×${bm}`); }
  if (b.uneven && entry.id !== 'S.oneside') { m *= 0.85; notes.push('고르지 않은 굽기 ×0.85'); }
  const extra = b.inner.filter((l) => l.r !== 'mid' && INGS[l.k].kind !== 'patty').length;
  const em = 1 + Math.min(0.3, extra * 0.03);
  if (extra > 0) { m *= em; notes.push(`토핑 ${extra}개 ×${em.toFixed(2)}`); }
  return { price: Math.max(1, Math.round(entry.price * m)), notes };
}
