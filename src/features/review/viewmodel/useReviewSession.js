import { useCallback, useEffect, useRef, useState } from 'react';
import { progressRepository } from '../model/progressRepository';
import { answerQuestion, completeSession, newSession } from '../model/session';

export function useReviewSession(category, round) {
  const [session, setSession] = useState(null);
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const active = useRef(false);
  const busy = useRef(false);
  const pending = useRef(null);

  const load = useCallback(async () => {
    if (!round) return;
    setError(null);
    try {
      const saved = await progressRepository.load(category, round);
      if (!active.current) return;
      setSession(saved);
      setIndex(Math.min(saved.answers.length, round.questions.length - 1));
    } catch {
      if (active.current) setError('학습 기록을 불러오지 못했습니다. 다시 시도해 주세요.');
    }
  }, [category, round]);

  useEffect(() => {
    active.current = true;
    load();
    return () => { active.current = false; };
  }, [load]);

  const persist = async (next) => {
    busy.current = true;
    pending.current = next;
    setSaving(true);
    setError(null);
    try {
      await progressRepository.save(category, round, next);
      pending.current = null;
      if (active.current) setSession(next);
      return true;
    } catch {
      if (active.current) setError('기록을 저장하지 못했습니다. 저장을 다시 시도해 주세요.');
      return false;
    } finally {
      busy.current = false;
      if (active.current) setSaving(false);
    }
  };

  const select = async (choice) => {
    if (!session || busy.current || pending.current) return false;
    const next = answerQuestion(session, round.questions, index, choice);
    if (next === session) return false;
    return persist(next);
  };
  const next = async () => {
    if (!session || busy.current || pending.current || session.answers[index] === undefined) return;
    if (index === round.questions.length - 1) await persist(completeSession(session, round.questions));
    else setIndex(Math.min(index + 1, session.answers.length));
  };
  const restart = async () => {
    if (busy.current || pending.current || !session?.completed) return;
    if (await persist(newSession(round.questions, session.bestCorrect))) setIndex(0);
  };
  const retry = async () => {
    if (busy.current) return;
    if (pending.current) {
      const next = pending.current;
      const saved = await persist(next);
      if (saved && next.answers.length === 0) setIndex(0);
      return saved;
    }
    return load();
  };
  return { session, index, saving, error, select, next, restart, retry };
}
