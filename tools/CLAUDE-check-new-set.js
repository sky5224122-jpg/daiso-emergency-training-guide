#!/usr/bin/env node
/* 새 1차 문항 파일 점검: 빈 선지("—"), 선지 수, 정답 범위, 정답 길이 편향(가장 긴 보기 비율·15% 이상 긴 문항)
 * 사용법: node tools/CLAUDE-check-new-set.js <파일> [<파일> ...] */
'use strict';
const fs = require('fs'), vm = require('vm');
const ctx = {}; ctx.window = ctx; ctx.QB1 = []; vm.createContext(ctx);
for (const f of process.argv.slice(2)) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx);
const L = ctx.QB1, bad = [], big = []; let lo = 0;
L.forEach(q => {
  if (!Array.isArray(q.o) || q.o.length !== 5 || q.o.some(o => !o || /^[—-]+$/.test(o.trim()))) bad.push(q.id + ' 선지');
  if (!(q.a >= 1 && q.a <= 5)) bad.push(q.id + ' 정답');
  const len = q.o.map(o => o.length), a = len[q.a - 1], others = len.filter((_, i) => i !== q.a - 1);
  if (a > Math.max(...others)) lo++;
  if (a >= Math.max(...others) * 1.15) big.push(q.id);
});
console.log('문항', L.length, '· 정답이 가장 긴 보기', (lo / L.length * 100).toFixed(1) + '%', '· 15% 이상 긴 문항', big.length ? big.join(' ') : '없음');
if (bad.length) { console.log('오류', bad.join(', ')); process.exit(1); }
