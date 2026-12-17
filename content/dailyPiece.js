import topicsData from './topics.json';

// ---------------------------------------------------------------------------
// 오늘의 한 조각 — 날짜마다 주제 항목 하나를 정해 보여 준다.
// 고정 시드로 섞은 순서를 날짜 번호로 돌려 쓰므로, 같은 날에는 누가 언제 열어도 같은 항목이고
// 항목 수(약 410개)만큼은 같은 항목이 반복되지 않는다.
// ---------------------------------------------------------------------------

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 중요도 2★ 이상인 항목만 후보로 삼는다(너무 지엽적인 항목은 제외).
const POOL = topicsData.topics.filter((t) => (t.importance || 0) >= 2 && t.keyFacts && t.keyFacts.length > 0);

const ORDER = (() => {
  const rnd = mulberry32(20261217);
  const a = POOL.map((_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
})();

export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayNumber(key) {
  const [y, m, d] = key.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function yesterdayKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d - 1));
}

export function getDailyTopic(key = dateKey()) {
  return POOL[ORDER[dayNumber(key) % POOL.length]];
}

export function getDailyPoolSize() {
  return POOL.length;
}

// ---------------------------------------------------------------------------
// 연속 학습일 — 상태: { lastDate, streak, best, total }
// ---------------------------------------------------------------------------
export const EMPTY_STREAK = { lastDate: null, streak: 0, best: 0, total: 0 };

// 오늘 한 조각을 읽었다고 기록한 다음 상태를 돌려준다(같은 날 여러 번 눌러도 한 번만 센다).
export function recordRead(prev, today = dateKey()) {
  const s = prev || EMPTY_STREAK;
  if (s.lastDate === today) return s;
  const streak = s.lastDate === yesterdayKey(today) ? s.streak + 1 : 1;
  return { lastDate: today, streak, best: Math.max(s.best || 0, streak), total: (s.total || 0) + 1 };
}

// 화면에 보여 줄 현재 연속일: 어제나 오늘 읽었으면 이어지고, 그 이전이면 끊긴 것(0).
export function currentStreak(state, today = dateKey()) {
  if (!state || !state.lastDate) return 0;
  return state.lastDate === today || state.lastDate === yesterdayKey(today) ? state.streak : 0;
}

export function isDoneToday(state, today = dateKey()) {
  return !!state && state.lastDate === today;
}

const MILESTONES = [
  { days: 3, title: '새싹' },
  { days: 7, title: '일주일 학자' },
  { days: 14, title: '이주일 서생' },
  { days: 30, title: '한 달 사관' },
  { days: 100, title: '백일 사관장' },
];

// 현재 연속일에 해당하는 칭호와, 다음 칭호까지 남은 일수.
export function streakBadge(streak) {
  const earned = [...MILESTONES].reverse().find((m) => streak >= m.days) || null;
  const next = MILESTONES.find((m) => streak < m.days) || null;
  return { earned, next, remaining: next ? next.days - streak : 0 };
}
