import AsyncStorage from '@react-native-async-storage/async-storage';
import { restoreSession } from './session';

// Each round has its own key, so saving one category never overwrites another.
export function createProgressRepository(storage) {
  const key = (category, round) => `@whistory_review_v1:${encodeURIComponent(category)}:${round.number}`;
  return {
    async load(category, round) {
      const raw = await storage.getItem(key(category, round));
      try { return restoreSession(raw, round.questions); }
      catch { throw new Error('저장된 학습 기록을 읽지 못했습니다.'); }
    },
    async save(category, round, session) {
      await storage.setItem(key(category, round), JSON.stringify(session));
    },
  };
}
export const progressRepository = createProgressRepository(AsyncStorage);
