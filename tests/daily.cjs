const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const babel = require('@babel/core');
const contentPath = path.resolve(__dirname, '../content') + path.sep;
const originalLoader = require.extensions['.js'];
require.extensions['.js'] = (module, filename) => {
  if (!filename.startsWith(contentPath)) return originalLoader(module, filename);
  const { code } = babel.transformSync(fs.readFileSync(filename, 'utf8'), {
    filename, configFile: false, babelrc: false, plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  module._compile(code, filename);
};
const d = require('../content/dailyPiece');

test('the daily topic is stable within a day and does not repeat for the whole pool', () => {
  assert.equal(d.getDailyTopic('2026-12-03').id, d.getDailyTopic('2026-12-03').id);
  const n = d.getDailyPoolSize();
  assert.ok(n > 300);
  const seen = new Set();
  const start = new Date(2026, 11, 3);
  for (let i = 0; i < n; i++) {
    const k = d.dateKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
    seen.add(d.getDailyTopic(k).id);
  }
  assert.equal(seen.size, n);
});

test('date keys handle month and year boundaries', () => {
  assert.equal(d.yesterdayKey('2026-12-01'), '2026-11-30');
  assert.equal(d.yesterdayKey('2027-01-01'), '2026-12-31');
  assert.equal(d.yesterdayKey('2028-03-01'), '2028-02-29');
});

test('streak grows on consecutive days, resets after a gap, and counts a day once', () => {
  let s = d.recordRead(null, '2026-12-01');
  assert.equal(s.streak, 1);
  assert.equal(d.recordRead(s, '2026-12-01'), s); // 같은 날 반복은 그대로
  s = d.recordRead(s, '2026-12-02');
  s = d.recordRead(s, '2026-12-03');
  assert.equal(s.streak, 3);
  assert.equal(s.best, 3);
  assert.equal(d.currentStreak(s, '2026-12-03'), 3);
  assert.equal(d.currentStreak(s, '2026-12-04'), 3); // 어제까지 했으면 아직 이어짐
  assert.equal(d.currentStreak(s, '2026-12-05'), 0); // 하루 걸렀으면 끊김
  const s2 = d.recordRead(s, '2026-12-06'); // 끊긴 뒤 다시 시작
  assert.equal(s2.streak, 1);
  assert.equal(s2.best, 3); // 최고 기록은 유지
  assert.equal(s2.total, 4);
});

test('streak badges point to the next milestone', () => {
  assert.equal(d.streakBadge(0).earned, null);
  assert.equal(d.streakBadge(0).remaining, 3);
  assert.equal(d.streakBadge(3).earned.title, '새싹');
  assert.equal(d.streakBadge(10).earned.title, '일주일 학자');
  assert.equal(d.streakBadge(10).remaining, 4);
  assert.equal(d.streakBadge(100).next, null);
});
