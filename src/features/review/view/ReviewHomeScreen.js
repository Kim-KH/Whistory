import { View, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import AppText from '../../../../components/AppText';
import { getTopic } from '../../../../content/registry';
import { getReviewCategory, REVIEW_CATEGORIES } from '../model/reviewRepository';
import { correctCount } from '../model/session';
import { useReviewProgress } from '../viewmodel/useReviewProgress';
import s from './styles';

export default function ReviewHomeScreen({ route, navigation }) {
  const category = getReviewCategory(route.params?.category);
  const { progress, loaded, error, retry } = useReviewProgress(category);
  const completed = category?.rounds.filter((r) => progress[r.number]?.completed).length || 0;
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <TouchableOpacity accessibilityRole="button" onPress={() => navigation.goBack()}><AppText style={s.back}>← 돌아가기</AppText></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        <AppText style={s.title}>{category ? `${category.icon} ${category.title} 확인 문제` : '카테고리별 확인 문제'}</AppText>
        <AppText style={s.description}>학습 항목마다 1문제씩, 해설과 함께 확인해 보세요. 50문제 이상은 회차당 최대 25문제로 나누었습니다. 푼 기록은 이 기기에 저장됩니다.</AppText>
        {category ? <>
          <AppText style={s.tag}>전체 {category.questions.length}문제 · {category.rounds.length}회차{loaded && !error ? ` · ${completed}회차 완료` : ''}</AppText>
          {!loaded && <AppText style={s.small}>학습 기록을 불러오는 중...</AppText>}
          {error && <View><AppText style={s.error}>{error}</AppText><TouchableOpacity style={s.secondary} onPress={retry}><AppText style={s.secondaryText}>다시 불러오기</AppText></TouchableOpacity></View>}
          {category.rounds.map((round) => {
            const saved = progress[round.number];
            const answered = saved?.answers.length || 0;
            const first = getTopic(round.questions[0].sourceTopicId);
            const last = getTopic(round.questions[round.questions.length - 1].sourceTopicId);
            return <TouchableOpacity key={round.number} accessibilityRole="button"
              disabled={!loaded || !!error} style={[s.card, (!loaded || !!error) && s.disabled]}
              onPress={() => navigation.push('ReviewQuiz', { category: category.key, round: round.number })}>
              <AppText style={s.cardTitle}>{round.number}회차 · {round.questions.length}문제</AppText>
              <AppText style={s.small}>전체 {round.start}~{round.end}번 · {first?.title} → {last?.title}</AppText>
              {loaded && !error && <AppText style={s.status}>{saved?.completed
                ? `완료 · ${correctCount(saved, round.questions)}/${round.questions.length} 정답 · 결과 보기`
                : answered ? `${answered}/${round.questions.length}문제 풀이 · 이어서 풀기 →` : '아직 풀지 않음 · 시작하기 →'}</AppText>}
              {loaded && saved?.bestCorrect != null && <AppText style={s.small}>최고 기록 {saved.bestCorrect}/{round.questions.length}</AppText>}
            </TouchableOpacity>;
          })}
        </> : REVIEW_CATEGORIES.map((c) => <TouchableOpacity key={c.key} style={s.card} accessibilityRole="button"
          onPress={() => navigation.push('ReviewHome', { category: c.key })}>
          <AppText style={s.cardTitle}>{c.icon} {c.title}</AppText>
          <AppText style={s.small}>{c.questions.length}문제 · {c.rounds.length}회차 →</AppText>
        </TouchableOpacity>)}
      </ScrollView>
    </SafeAreaView>
  );
}
