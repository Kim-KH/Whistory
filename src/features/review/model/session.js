export function newSession(questions, bestCorrect = null) {
  return { version: 1, questionIds: questions.map((q) => q.id), answers: [], completed: false, bestCorrect };
}

export function restoreSession(raw, questions) {
  const empty = newSession(questions);
  if (!raw) return empty;
  const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (saved?.version !== 1 || !Array.isArray(saved.questionIds)
    || saved.questionIds.length !== questions.length
    || saved.questionIds.some((id, i) => id !== questions[i].id)) return empty;
  if (!Array.isArray(saved.answers) || saved.answers.length > questions.length
    || saved.answers.some((a, i) => !Number.isInteger(a) || a < 0 || a >= questions[i].choices.length)) return empty;
  return { ...empty, answers: saved.answers,
    completed: saved.completed === true && saved.answers.length === questions.length,
    bestCorrect: Number.isInteger(saved.bestCorrect) && saved.bestCorrect >= 0 && saved.bestCorrect <= questions.length
      ? saved.bestCorrect : null };
}

export function correctCount(session, questions) {
  return session.answers.reduce((sum, a, i) => sum + Number(a === questions[i].answerIndex), 0);
}

export function answerQuestion(session, questions, index, choice) {
  if (session.completed || index !== session.answers.length || !questions[index]
    || !Number.isInteger(choice) || choice < 0 || choice >= questions[index].choices.length) return session;
  return { ...session, answers: [...session.answers, choice] };
}

export function completeSession(session, questions) {
  if (session.answers.length !== questions.length) return session;
  return { ...session, completed: true,
    bestCorrect: Math.max(session.bestCorrect ?? 0, correctCount(session, questions)) };
}
