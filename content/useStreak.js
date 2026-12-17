import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EMPTY_STREAK, recordRead, currentStreak, isDoneToday, dateKey } from './dailyPiece';

const STORAGE_KEY = '@whistory_daily_streak';

// 연속 학습 기록은 이 폰에만 저장한다(로그인 없음).
export function useStreak() {
  const [state, setState] = useState(EMPTY_STREAK);
  const [today, setToday] = useState(dateKey());

  useFocusEffect(useCallback(() => {
    let active = true;
    setToday(dateKey());
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        const v = raw ? JSON.parse(raw) : null;
        if (active && v && typeof v.streak === 'number') setState(v);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []));

  const markRead = useCallback(() => {
    setState((prev) => {
      const next = recordRead(prev, dateKey());
      if (next !== prev) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  return {
    streak: currentStreak(state, today),
    best: state.best || 0,
    total: state.total || 0,
    doneToday: isDoneToday(state, today),
    markRead,
  };
}
