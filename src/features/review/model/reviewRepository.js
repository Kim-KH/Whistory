import bank from './reviewBank.json';
import { TOPIC_CATEGORIES, getTopicsByCategory } from '../../../../content/registry';

export const REVIEW_QUESTIONS = bank.questions;
const byTopic = new Map(REVIEW_QUESTIONS.map((q) => [q.sourceTopicId, q]));

export function splitRounds(questions) {
  if (!questions.length) return [];
  const count = questions.length < 50 ? 1 : Math.ceil(questions.length / 25);
  const size = Math.floor(questions.length / count);
  const extra = questions.length % count;
  let offset = 0;
  return Array.from({ length: count }, (_, i) => {
    const length = size + (i < extra ? 1 : 0);
    const round = { number: i + 1, start: offset + 1, end: offset + length,
      questions: questions.slice(offset, offset + length) };
    offset += length;
    return round;
  });
}

export const REVIEW_CATEGORIES = TOPIC_CATEGORIES.map((category) => {
  const questions = getTopicsByCategory(category.key).map((t) => byTopic.get(t.id)).filter(Boolean);
  return { ...category, questions, rounds: splitRounds(questions) };
});

export function getReviewCategory(key) {
  return REVIEW_CATEGORIES.find((c) => c.key === key) || null;
}

export function getReviewRound(category, number) {
  return getReviewCategory(category)?.rounds.find((r) => r.number === number) || null;
}
