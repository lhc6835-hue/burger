// 특수 버거에 가려져 만들 수 없는 도감 후보를 계산해 js/excluded.js로 저장한다.
// 특수 버거 조건이나 도감 구조를 바꾸면 다시 실행: node tools/gen-excluded.mjs
import fs from 'fs';
globalThis.__BURGER_FULL_CHECK = true;
const m = await import('../js/data.js');
const ids = m.ALL_CANDIDATES.filter((e) => e.type !== 'special' && m.classify(e.rec()).entry !== e).map((e) => e.id);
fs.writeFileSync(new URL('../js/excluded.js', import.meta.url), `// 자동 생성: tools/gen-excluded.mjs\nexport const EXCLUDED = ${JSON.stringify(ids)};\n`);
console.log('excluded', ids.length);
