import { TouchableOpacity } from 'react-native';
import AppText from '../../../../components/AppText';
import { getReviewCategory, REVIEW_CATEGORIES } from '../model/reviewRepository';
import s from './styles';

export default function ReviewEntryCard({ category, navigation }) {
  const data = getReviewCategory(category);
  const total = data?.questions.length ?? REVIEW_CATEGORIES.reduce((n, c) => n + c.questions.length, 0);
  return (
    <TouchableOpacity style={s.primary} accessibilityRole="button"
      onPress={() => navigation.push('ReviewHome', category ? { category } : {})}>
      <AppText style={s.primaryText}>{data ? `${data.title} 확인 문제 · ${total}문제` : `카테고리별 확인 문제 · ${total}문제`}</AppText>
      <AppText style={[s.small, s.white]}>{data ? `${data.rounds.length}회차 · 이어서 풀기` : '카테고리와 회차 선택하기'} →</AppText>
    </TouchableOpacity>
  );
}
