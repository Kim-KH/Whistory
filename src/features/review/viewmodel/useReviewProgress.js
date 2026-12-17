import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { progressRepository } from '../model/progressRepository';

export function useReviewProgress(category) {
  const [progress, setProgress] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(null);
  const [refresh, setRefresh] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    setLoaded(false);
    setError(null);
    if (!category) { setLoaded(true); return () => { active = false; }; }
    Promise.all(category.rounds.map(async (r) => [r.number, await progressRepository.load(category.key, r)]))
      .then((entries) => { if (active) setProgress(Object.fromEntries(entries)); })
      .catch(() => { if (active) setError('학습 기록을 불러오지 못했습니다.'); })
      .finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, [category, refresh]));
  return { progress, loaded, error, retry: () => setRefresh((v) => v + 1) };
}
