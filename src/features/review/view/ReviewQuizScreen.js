import { useEffect, useRef } from 'react';
import { View, SafeAreaView, ScrollView, TouchableOpacity } from 'react-native';
import AppText from '../../../../components/AppText';
import { getTopic } from '../../../../content/registry';
import { useWrongAnswers } from '../../../../content/useWrongAnswers';
import { getReviewCategory, getReviewRound } from '../model/reviewRepository';
import { correctCount } from '../model/session';
import { useReviewSession } from '../viewmodel/useReviewSession';
import s from './styles';

function ContentLink({ question, navigation }) {
  const topic = getTopic(question.sourceTopicId);
  if (!topic) return null;
  return <TouchableOpacity style={s.secondary} accessibilityRole="button"
    onPress={() => navigation.push('TopicDetail', { id: topic.id })}>
    <AppText style={s.secondaryText}>본문 다시 보기 · {topic.title} →</AppText>
  </TouchableOpacity>;
}

export default function ReviewQuizScreen({ route, navigation }) {
  const { category: key, round: number } = route.params || {};
  const category = getReviewCategory(key);
  const round = getReviewRound(key, number);
  const vm = useReviewSession(key, round);
  const { loaded: wrongLoaded, markWrong, markCorrect } = useWrongAnswers();
  const scroll = useRef(null);
  const marked = useRef(null);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [vm.index, vm.session?.completed]);
  useEffect(() => {
    if (!wrongLoaded || !round || !vm.session?.answers.length) return;
    const i = vm.session.answers.length - 1;
    const q = round.questions[i];
    const selected = vm.session.answers[i];
    const token = `${q.id}:${i}:${selected}`;
    if (marked.current === token) return;
    marked.current = token;
    if (selected === q.answerIndex) markCorrect(q.id); else markWrong(q.id);
  }, [wrongLoaded, round, vm.session, markWrong, markCorrect]);

  if (!category || !round) return <SafeAreaView style={s.safe}><View style={s.scroll}><AppText style={s.error}>확인 문제를 찾을 수 없습니다.</AppText><TouchableOpacity onPress={() => navigation.goBack()}><AppText style={s.back}>돌아가기</AppText></TouchableOpacity></View></SafeAreaView>;
  const session = vm.session;
  const current = round.questions[vm.index];
  const selected = session?.answers[vm.index];
  const done = session?.completed;
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <TouchableOpacity accessibilityRole="button" onPress={() => navigation.goBack()}><AppText style={s.back}>← 회차 목록</AppText></TouchableOpacity>
        <AppText style={s.small}>{number}/{category.rounds.length}회차</AppText>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={s.scroll}>
        <AppText style={s.tag}>{category.title} 확인 문제 · {number}회차</AppText>
        {vm.error && <View><AppText style={s.error}>{vm.error}</AppText><TouchableOpacity style={s.secondary} disabled={vm.saving} onPress={vm.retry}><AppText style={s.secondaryText}>다시 시도</AppText></TouchableOpacity></View>}
        {!session ? <AppText style={s.description}>{vm.error ? '저장된 기록을 확인한 뒤 시작합니다.' : '문제와 학습 기록을 불러오는 중...'}</AppText> : done ? <>
          <AppText style={s.title}>{number}회차 완료</AppText>
          <AppText style={s.score}>{correctCount(session, round.questions)} / {round.questions.length} 정답</AppText>
          <AppText style={s.description}>최고 기록 {session.bestCorrect}/{round.questions.length} · 틀린 문제는 오답노트에서 다시 풀 수 있습니다.</AppText>
          {number < category.rounds.length && <TouchableOpacity style={s.primary} accessibilityRole="button"
            onPress={() => navigation.replace('ReviewQuiz', { category: key, round: number + 1 })}>
            <AppText style={s.primaryText}>다음 회차로 →</AppText></TouchableOpacity>}
          <TouchableOpacity style={[s.secondary, vm.saving && s.disabled]} disabled={vm.saving || !!vm.error} onPress={() => { marked.current = null; vm.restart(); }}>
            <AppText style={s.secondaryText}>이번 회차 다시 풀기</AppText></TouchableOpacity>
          <TouchableOpacity style={s.secondary} onPress={() => navigation.goBack()}><AppText style={s.secondaryText}>회차 목록으로</AppText></TouchableOpacity>
          {round.questions.map((q, i) => <View key={q.id} style={s.card}>
            <AppText style={s.tag}>{i + 1}. {session.answers[i] === q.answerIndex ? '정답' : '오답'}</AppText>
            <AppText style={s.cardTitle}>{q.question}</AppText>
            <AppText style={s.small}>내 답: {q.choices[session.answers[i]]}</AppText>
            <AppText style={s.status}>정답: {q.choices[q.answerIndex]}</AppText>
            <AppText style={s.description}>{q.explanation}</AppText>
            <ContentLink question={q} navigation={navigation} />
          </View>)}
        </> : <>
          <AppText style={s.description}>{vm.index + 1} / {round.questions.length}문제 · 시간 제한 없음</AppText>
          <AppText style={s.question}>{current.question}</AppText>
          {current.choices.map((choice, i) => {
            const correct = selected !== undefined && i === current.answerIndex;
            const wrong = selected === i && i !== current.answerIndex;
            return <TouchableOpacity key={i} accessibilityRole="button"
              accessibilityState={{ disabled: selected !== undefined || vm.saving || !!vm.error || !wrongLoaded, selected: selected === i }}
              disabled={selected !== undefined || vm.saving || !!vm.error || !wrongLoaded}
              onPress={() => vm.select(i)} style={[s.card, correct && s.correct, wrong && s.wrong]}>
              <AppText style={[s.choiceText, (correct || wrong) && s.white]}>{i + 1}. {choice}</AppText>
            </TouchableOpacity>;
          })}
          {vm.saving && <AppText style={s.small}>기록 저장 중...</AppText>}
          {selected !== undefined && <>
            <View style={s.explanation}>
              <AppText style={s.cardTitle}>{selected === current.answerIndex ? '정답입니다' : '정답을 확인해 보세요'}</AppText>
              <AppText style={s.description}>{current.explanation}</AppText>
            </View>
            <ContentLink question={current} navigation={navigation} />
            <TouchableOpacity style={[s.primary, vm.saving && s.disabled]} disabled={vm.saving || !!vm.error} onPress={vm.next}>
              <AppText style={s.primaryText}>{vm.index === round.questions.length - 1 ? '회차 결과 보기' : '다음 문제 →'}</AppText>
            </TouchableOpacity>
          </>}
          <AppText style={s.small}>답을 고르면 기록이 저장됩니다. 나갔다가 돌아와도 이어서 풀 수 있습니다.</AppText>
        </>}
      </ScrollView>
    </SafeAreaView>
  );
}
