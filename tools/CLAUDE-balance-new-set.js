#!/usr/bin/env node
/* CLAUDE 새 1차 문항 파일의 정답 위치를 고르게 맞춘다.
 * 정답 선지를 덜 쓰인 위치의 선지와 맞바꾸고, 해설(ex) 안의 ①~⑤ 표기도 함께 맞바꾼다.
 * 건너뜀: 숫자로 시작하는 선지(오름차순 관례), ㄱ·ㄴ 조합 선지, 다른 선지를 가리키는 선지("모두" 등).
 * 사용법: node tools/CLAUDE-balance-new-set.js <파일 경로> [--dry]
 */
'use strict';
const fs = require('fs'), vm = require('vm');
const file = process.argv[2], DRY = process.argv.includes('--dry');
if (!file) { console.error('파일 경로를 주세요'); process.exit(1); }
const src = fs.readFileSync(file, 'utf8');
const ctx = {}; ctx.window = ctx; ctx.QB1 = []; vm.createContext(ctx);
vm.runInContext(src, ctx);
const L = ctx.QB1;
const NUM = ['①', '②', '③', '④', '⑤'];
const NUMERIC = /^\s*(약\s*)?[-−+]?\d/, COMBO = /^[ㄱ-ㅎ](\s*[,·]\s*[ㄱ-ㅎ])*$/, REFER = /모두|전부|없다|없음|위의/;
const cnt = [0, 0, 0, 0, 0]; L.forEach(q => cnt[q.a - 1]++);
const target = Math.ceil(L.length / 5);
let moved = 0;
for (const q of L) {
  if (cnt[q.a - 1] <= target) continue;
  if (q.o.some(o => NUMERIC.test(o) || COMBO.test(o.trim()) || REFER.test(o))) continue;
  let to = cnt.indexOf(Math.min(...cnt)); if (to === q.a - 1) continue;
  const from = q.a - 1;
  [q.o[from], q.o[to]] = [q.o[to], q.o[from]];
  const A = NUM[from], B = NUM[to];
  q.ex = q.ex.split(A).join('\u0000').split(B).join(A).split('\u0000').join(B);
  // 오답 선지 분석의 "- ①…" 줄을 번호 순서로 다시 정렬
  const lines = q.ex.split('\n'), key = l => { const m = l.match(/^- ([①②③④⑤])/); return m ? NUM.indexOf(m[1]) : -1; };
  for (let i = 0; i < lines.length;) {
    if (key(lines[i]) < 0) { i++; continue; }
    let j = i; while (j < lines.length && key(lines[j]) >= 0) j++;
    const run = lines.slice(i, j).map(l => l.replace(/^- ([①②③④⑤]+)/, (m, g) => '- ' + g.split('').sort((x, y) => NUM.indexOf(x) - NUM.indexOf(y)).join('')));
    run.sort((x, y) => key(x) - key(y)); lines.splice(i, j - i, ...run); i = j;
  }
  q.ex = lines.join('\n');
  cnt[from]--; cnt[to]++; q.a = to + 1; moved++;
}
console.log('정답 분포', cnt.map((c, i) => (i + 1) + '번 ' + c).join(' · '), '/ 옮긴 문항', moved);
if (!DRY) {
  const head = src.slice(0, src.indexOf('QB1.push(') + 'QB1.push('.length);
  fs.writeFileSync(file, head + '\n' + L.map(q => JSON.stringify(q)).join(',\n') + '\n);\n');
}
