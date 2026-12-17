const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createLoader } = require('./load');
const root = path.resolve(__dirname, '../../../..');
const load = createLoader({ '@react-native-async-storage/async-storage': {} });
const repo = load(path.join(__dirname, '../model/reviewRepository.js'));
const session = load(path.join(__dirname, '../model/session.js'));
const { createProgressRepository } = load(path.join(__dirname, '../model/progressRepository.js'));
const quiz = load(path.join(root, 'content/quizRegistry.js'));
const topics = require(path.join(root, 'content/topics.json')).topics;
const originals = require(path.join(root, 'content/questions.json')).questions;

test('736 topics across 11 categories each have one unique, valid review question', () => {
  assert.equal(repo.REVIEW_CATEGORIES.length, 11);
  assert.equal(repo.REVIEW_QUESTIONS.length, topics.length);
  assert.equal(new Set(repo.REVIEW_QUESTIONS.map((q) => q.id)).size, topics.length);
  assert.equal(new Set(repo.REVIEW_QUESTIONS.map((q) => q.sourceTopicId)).size, topics.length);
  for (const c of repo.REVIEW_CATEGORIES) {
    assert.equal(c.questions.length, topics.filter((t) => t.category === c.key).length);
    assert.ok(c.questions.length >= 15 && c.questions.length <= 198);
    for (const q of c.questions) {
      const source = topics.find((t) => t.id === q.sourceTopicId);
      assert.equal(source.category, c.key);
      assert.ok(q.relatedTopics.includes(source.id), q.id);
      assert.ok(q.question && q.explanation, q.id);
      assert.equal(q.choices.length, 4, q.id);
      assert.equal(new Set(q.choices).size, 4, q.id);
      assert.ok(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < 4, q.id);
    }
    console.log(`${c.title}: ${c.questions.length} questions / ${c.rounds.map((r) => r.questions.length).join('+')}`);
  }
});

test('rounds preserve every question exactly once and are balanced at boundary counts', () => {
  for (const count of [0, 15, 28, 49, 50, 51, 60, 71, 77, 79, 100, 198]) {
    const questions = Array.from({ length: count }, (_, id) => ({ id }));
    const rounds = repo.splitRounds(questions);
    assert.deepEqual(rounds.flatMap((r) => r.questions), questions);
    if (!count) continue;
    if (count < 50) assert.equal(rounds.length, 1);
    else {
      assert.ok(rounds.every((r) => r.questions.length <= 25));
      const sizes = rounds.map((r) => r.questions.length);
      assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
    }
    assert.equal(rounds[0].start, 1);
    assert.equal(rounds.at(-1).end, count);
  }
  assert.deepEqual(repo.splitRounds(Array(198).fill(0)).map((r) => r.questions.length), [25,25,25,25,25,25,24,24]);
});

test('all new and reused questions are retrievable from the wrong-answer notebook', () => {
  const ids = repo.REVIEW_QUESTIONS.map((q) => q.id);
  assert.equal(quiz.getQuestionsByIds(ids).length, ids.length);
  assert.equal(quiz.getTotalCount(), originals.length);
  for (const q of originals) assert.deepEqual(quiz.getQuestionById(q.id), q);
  assert.equal(quiz.buildQuizSet('기본', 10).length, 10);
});

test('answer, leave, resume, finish and retry preserve scoring and best result', () => {
  const questions = repo.REVIEW_CATEGORIES[0].rounds[0].questions;
  let saved = session.newSession(questions);
  saved = session.answerQuestion(saved, questions, 0, questions[0].answerIndex);
  assert.equal(session.answerQuestion(saved, questions, 0, 1), saved, 'cannot answer twice');
  assert.equal(session.answerQuestion(saved, questions, 2, 1), saved, 'cannot skip');
  saved = session.restoreSession(JSON.stringify(saved), questions);
  assert.equal(saved.answers.length, 1);
  assert.equal(session.completeSession(saved, questions), saved, 'cannot complete early');
  for (let i = 1; i < questions.length; i++) saved = session.answerQuestion(saved, questions, i, questions[i].answerIndex);
  saved = session.completeSession(saved, questions);
  assert.equal(saved.completed, true);
  assert.equal(saved.bestCorrect, questions.length);
  saved = session.newSession(questions, saved.bestCorrect);
  for (let i = 0; i < questions.length; i++) saved = session.answerQuestion(saved, questions, i, (questions[i].answerIndex + 1) % 4);
  saved = session.completeSession(saved, questions);
  assert.equal(session.correctCount(saved, questions), 0);
  assert.equal(saved.bestCorrect, questions.length);
});

test('stale or malformed session data cannot misalign answers', () => {
  const questions = repo.REVIEW_CATEGORIES[0].rounds[0].questions;
  const empty = session.newSession(questions);
  assert.deepEqual(session.restoreSession({ ...empty, questionIds: ['old'] }, questions), empty);
  assert.deepEqual(session.restoreSession({ ...empty, answers: [99] }, questions), empty);
  assert.deepEqual(session.restoreSession({ ...empty, answers: [-1] }, questions), empty);
  assert.deepEqual(session.restoreSession({ ...empty, answers: [0.5] }, questions), empty);
  assert.equal(session.restoreSession({ ...empty, completed: true }, questions).completed, false);
  assert.throws(() => session.restoreSession('{broken', questions));
});

test('round persistence survives recreation and isolates categories and rounds', async () => {
  const store = new Map();
  const storage = { getItem: async (key) => store.get(key) || null, setItem: async (key, value) => store.set(key, value) };
  const p = createProgressRepository(storage);
  const c = repo.getReviewCategory('인물');
  const first = c.rounds[0], second = c.rounds[1];
  let saved = await p.load(c.key, first);
  saved = session.answerQuestion(saved, first.questions, 0, 2);
  await p.save(c.key, first, saved);
  const reopened = createProgressRepository(storage);
  assert.deepEqual(await reopened.load(c.key, first), saved);
  assert.equal((await reopened.load(c.key, second)).answers.length, 0);
  assert.equal((await reopened.load('전쟁', first)).answers.length, 0);
});

test('storage read and write errors are surfaced rather than claiming success', async () => {
  const p = createProgressRepository({ getItem: async () => { throw Error('read'); }, setItem: async () => { throw Error('write'); } });
  const round = repo.REVIEW_CATEGORIES[0].rounds[0];
  await assert.rejects(p.load('선사/문명', round));
  await assert.rejects(p.save('선사/문명', round, session.newSession(round.questions)));
});
