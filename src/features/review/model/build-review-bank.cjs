// Rebuild only when content changes; one unique question per content page.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../../..');
const topics = require(path.join(root, 'content/topics.json')).topics;
const existing = require(path.join(root, 'content/questions.json')).questions;
const rows = [
  ['alexander-the-great', '알렉산드로스 대왕이 어린 시절 교육받은 철학자는?', '아리스토텔레스', '공자', '루소', '칸트', '필리포스 2세의 아들 알렉산드로스는 아리스토텔레스에게 교육을 받았다.'],
  ['julius-caesar-person', '카이사르가 자신의 원정 경험을 기록한 저서는?', '갈리아 전기', '논어', '군주론', '국부론', '카이사르는 갈리아 원정 경험을 직접 기록한 《갈리아 전기》를 남겼다.'],
  ['hannibal-barca', '한니발이 로마를 공격하기 위해 코끼리 부대와 함께 넘은 산맥은?', '알프스산맥', '히말라야산맥', '안데스산맥', '로키산맥', '카르타고의 한니발은 알프스산맥을 넘어 이탈리아 본토로 진격했다.'],
  ['confucius-life', '공자의 사후 제자들이 그의 말과 행동을 모아 정리한 책은?', '논어', '도덕경', '한비자', '자본론', '《논어》는 공자의 말과 행동을 제자들이 정리한 책이다.'],
  ['qin-shi-huang-person', '진시황이 서복을 동쪽 바다로 보낸 목적은?', '불로초를 구하기 위해', '증기기관을 도입하기 위해', '로마와 평화조약을 맺기 위해', '아메리카에 식민지를 세우기 위해', '진시황은 불로장생을 추구해 서복에게 불로초를 구해오도록 했다고 전해진다.'],
  ['cleopatra-last-pharaoh', '클레오파트라가 카이사르 사후 동맹을 맺어 옥타비아누스에 맞선 인물은?', '안토니우스', '한니발', '페리클레스', '네로', '클레오파트라는 안토니우스와 동맹을 맺었으나 악티움 해전에서 옥타비아누스에게 패했다.'],
  ['medieval-christian-society', '중세 서유럽 수도원의 역할로 알맞은 것은?', '필사와 교육을 통해 고전 문헌을 보존했다', '증기기관 공장을 운영했다', '국민의 보통선거를 관리했다', '대서양 횡단 전신망을 설치했다', '수도원은 신앙 공동체이면서 학문·필사·의료의 중심지로 문헌 보존에 기여했다.'],
  ['commercial-revolution-trade', '중세 원거리 무역에서 현금을 직접 운반하는 부담을 줄인 금융 수단은?', '환어음', '비트코인', '지폐의 전면 폐지', '물물교환의 법적 강제', '환어음은 현금을 직접 운반하지 않고 신용을 바탕으로 거래할 수 있게 했다.'],
  ['transport-communication-revolution', '모스 부호를 이용해 먼 거리의 소식을 빠르게 전달한 기술은?', '유선 전신', '나침반', '방적기', '증기 터빈', '유선 전신은 모스 부호로 신호를 보내 정보 전달에 걸리는 시간을 크게 줄였다.'],
  ['second-industrial-revolution', '제2차 산업 혁명을 주도한 산업의 조합은?', '전기·화학·철강', '뗀석기·수렵·채집', '청동기·관개·토기', '양피지·필사·수도원', '제2차 산업 혁명은 전기·화학·철강 산업과 대량 생산, 거대 기업의 성장이 특징이다.'],
  ['victorian-britain-third-republic', '드레퓌스 사건에서 「나는 고발한다」라는 공개서한을 발표한 작가는?', '에밀 졸라', '셰익스피어', '단테', '괴테', '에밀 졸라는 공개서한을 통해 드레퓌스 사건의 부당함을 고발했다.'],
  ['imperialism-colonial-division', '산업화한 열강이 식민지를 확대하려 한 주요 경제적 동기는?', '원료 공급지와 상품 판매 시장 확보', '자국 산업의 전면 폐쇄', '모든 국제 무역의 중단', '식민지에 대한 경제적 권리의 포기', '산업화에 필요한 원료와 상품을 판매할 시장을 확보하려는 동기가 제국주의 팽창을 뒷받침했다.'],
  ['roaring-twenties-america', '1920년대 미국에서 자동차의 대중화를 뒷받침한 생산 방식은?', '컨베이어벨트를 이용한 대량 생산', '길드의 수공업 독점', '주문자별 전량 수작업 제작', '생산 시설의 전면 국유화', '포드의 컨베이어벨트 생산 방식은 자동차 가격을 낮추고 대중 소비를 확대했다.'],
  ['womens-suffrage-movement', '영국의 서프러제트가 조직적으로 요구한 권리는?', '여성의 참정권', '귀족의 면세 특권', '국왕의 절대 권력', '식민지 무역 독점권', '서프러제트는 시위와 단식 투쟁 등을 통해 여성의 정치 참여와 선거권을 요구했다.'],
  ['syrian-civil-war-refugee-crisis', '시리아 내전이 주변 지역과 유럽에 미친 영향으로 알맞은 것은?', '대규모 피란으로 난민 정책이 주요 쟁점이 되었다', '모든 국경 통제가 영구 폐지되었다', '국제적인 인구 이동이 완전히 멈췄다', '외부 세력의 개입 없이 국내에서만 끝났다', '시리아 내전으로 수많은 사람들이 국경을 넘어 피란하면서 다른 나라의 난민 정책에도 영향을 주었다.'],
  ['fourth-industrial-revolution-ai', '4차 산업 혁명의 기술적 특징으로 알맞은 것은?', '인공지능·빅데이터·사물인터넷 등의 융합', '증기기관과 면직물만의 발전', '철제 도구의 최초 제작', '수렵과 채집으로의 전면 복귀', '인공지능, 빅데이터, 사물인터넷, 로봇 공학 등의 상호작용과 융합이 특징이다.'],
  ['energy-transition-carbon-neutrality', '에너지 전환이 환경 문제와 함께 안보 문제로도 다뤄지는 이유는?', '에너지 공급망의 취약성이 국가 경제에 영향을 주기 때문에', '국가 간 에너지 거래가 존재하지 않기 때문에', '에너지 수요가 완전히 사라졌기 때문에', '모든 나라가 같은 에너지 자원을 보유하기 때문에', '에너지 공급망의 취약성은 국가 경제에 영향을 주므로 에너지 전환은 환경과 안보가 함께 걸린 과제이다.'],
  ['avant-garde-experiments', '무의식과 꿈의 세계, 자유연상을 중시한 아방가르드 예술 사조는?', '초현실주의', '고전주의', '사실주의', '신고전주의', '초현실주의는 이성적 통제를 벗어난 무의식과 꿈을 예술로 표현하려 했다.'],
  ['metaverse-virtual-world', '메타버스에 관한 설명으로 알맞은 것은?', '아바타 등을 통해 가상 공간에서 소통하고 활동하는 시도', '증기기관으로만 움직이는 교통망', '종이 문서만 사용하는 행정 제도', '해저 지형만을 기록한 고대 지도', '메타버스는 가상 공간에서 회의·쇼핑·공연 등 여러 활동을 구현하려는 시도이다.'],
  ['multinational-corporations-rise', '다국적 기업의 사업 구조에 관한 설명으로 알맞은 것은?', '여러 나라에 생산·판매·연구 등의 거점을 둔다', '한 마을에서만 생산하고 판매한다', '국경을 넘는 모든 거래를 금지한다', '모든 나라에서 동일한 자원만 사용한다', '다국적 기업은 여러 나라에 걸쳐 생산·판매·연구개발 등의 사업 구조를 형성한다.'],
];

function question(topic, prompt, answer, wrong, explanation, position) {
  const choices = [...wrong];
  const answerIndex = position % 4;
  choices.splice(answerIndex, 0, answer);
  return { id: `wr-${topic.id}`, level: '기본', era: topic.era, yearStart: topic.yearStart,
    question: prompt, choices, answerIndex, explanation, relatedTopics: [topic.id] };
}
const supplements = rows.map(([id, prompt, answer, a, b, c, explanation], index) => {
  const topic = topics.find((t) => t.id === id);
  if (!topic) throw new Error(`Missing source: ${id}`);
  return question(topic, prompt, answer, [a, b, c], explanation, index);
});
const treaties = topics.filter((t) => t.category === '조약');
const shortTitle = (t) => t.title.split(' — ')[0];
const clueOverrides = {
  'yalta-conference': '1945년 종전을 앞두고 루스벨트·처칠·스탈린이 크림반도에서 전후 독일 처리 등을 논의했다.',
  'potsdam-conference-declaration': '독일 항복 후 미·영·소가 독일 처리를 논의했으며, 미·영·중 명의의 선언으로 일본에 무조건 항복을 요구했다.',
  'treaty-kadesh': '기원전 1259년경 이집트와 히타이트가 체결했으며, 현존하는 가장 오래된 평화조약 중 하나로 알려져 있다.',
  'balfour-declaration': '1917년 영국이 팔레스타인에 유대인의 민족적 거처를 세우는 것을 지지한다고 밝힌 선언이다.',
  'san-francisco-peace-treaty': '1951년 일본과 연합국 48개국이 서명했으며, 발효 뒤 일본의 주권이 회복되었다.',
  'helsinki-final-act': '냉전기 유럽 국가들과 미국·캐나다 등 35개국이 국경 불가침과 인권 존중 등을 약속한 정치적 합의이다.',
  'korean-armistice-agreement': '1953년 한국전쟁의 전투를 중단하기 위해 맺었으며, 평화조약과는 구별되는 협정이다.',
};
treaties.forEach((t, index) => {
  const clue = clueOverrides[t.id] || t.oneLiner;
  const wrong = treaties.filter((other) => other.id !== t.id && !clue.includes(shortTitle(other)))
    .sort((a, b) => Math.abs(a.yearStart - t.yearStart) - Math.abs(b.yearStart - t.yearStart))
    .slice(0, 3).map(shortTitle);
  supplements.push(question(t, `다음 설명에 해당하는 조약·협정·선언 또는 회의는?\n\n${clue}`,
    shortTitle(t), wrong, `${shortTitle(t)}에 대한 설명이다. ${clue}`, index));
});

const pool = [...existing, ...supplements];
const candidates = new Map(topics.map((t) => [t.id, pool.filter((q) => q.relatedTopics?.includes(t.id))
  .sort((a, b) => Number(a.relatedTopics[0] !== t.id) - Number(b.relatedTopics[0] !== t.id)
    || Number(a.level !== '기본') - Number(b.level !== '기본'))]));
const assigned = new Map();
function assign(topicId, visited) {
  for (const q of candidates.get(topicId)) {
    if (visited.has(q.id)) continue;
    visited.add(q.id);
    if (!assigned.has(q.id) || assign(assigned.get(q.id), visited)) {
      assigned.set(q.id, topicId);
      return true;
    }
  }
  return false;
}
for (const t of [...topics].sort((a, b) => candidates.get(a.id).length - candidates.get(b.id).length)) {
  if (!assign(t.id, new Set())) throw new Error(`No unique question for ${t.id}`);
}
const byId = new Map(pool.map((q) => [q.id, q]));
const byTopic = new Map([...assigned].map(([id, topicId]) => [topicId, byId.get(id)]));
const questions = topics.map((t) => ({ ...byTopic.get(t.id), sourceTopicId: t.id, category: t.category }));
fs.writeFileSync(path.join(__dirname, 'reviewBank.json'), JSON.stringify({ version: 1, questions }, null, 2) + '\n');
console.log(`${questions.length} questions, ${supplements.length} supplements, ${new Set(questions.map((q) => q.id)).size} unique IDs`);
