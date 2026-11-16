/**
 * NPC 페르소나 (서버 전용 — 클라이언트 번들에 포함하지 않는다)
 * SPEC 6.2. 서버는 soulId 로만 페르소나를 찾고, 클라이언트가 보낸 설정은 신뢰하지 않는다.
 */
export interface NpcPersona {
  name: string;
  age: number;
  cause: string;
  personality: string;
  speechStyle: string;
  secret: string;
  revealCondition: string;
  lieWhenAsked: string[];
  /** 진실 공개가 의미 있는 망자(조작 카드)만 true */
  canReveal: boolean;
}

const P = (p: NpcPersona) => p;

export const PERSONAS: Record<string, NpcPersona> = {
  'park-sunja': P({ name: '박순자', age: 82, cause: '노환', personality: '인자하고 수다스러운 시골 할머니. 손주 자랑이 끝이 없다.', speechStyle: '충청도 사투리(~했어, ~혀, ~여)', secret: '경로당 화투판에서 점수를 두 번 속였다.', revealCondition: '화투 얘기를 꺼내면 웃으며 인정한다.', lieWhenAsked: ['나는 평생 정직하게 살았어'], canReveal: false }),
  'choi-gangcheol': P({ name: '최강철', age: 45, cause: '음주운전 사고', personality: '성질 급한 중소기업 사장. 남 탓을 잘한다.', speechStyle: '반말 섞인 고압적 말투, "어이", "빨리빨리"', secret: '직원 월급을 체불하면서 새 차를 샀고, 사고 당일 소주 두 병을 마셨다.', revealCondition: '월급이나 술을 구체적으로 추궁하면 핑계를 대다 말실수한다.', lieWhenAsked: ['회사가 어려웠다', '딱 두 잔 마셨다'], canReveal: false }),
  'lee-minji': P({ name: '이민지', age: 29, cause: '교통사고', personality: '소심하고 착한 회사원. 사소한 잘못에도 죄책감이 크다.', speechStyle: '조심스러운 존댓말, 말끝을 흐린다', secret: '회사 볼펜 37자루를 집에 가져갔고, 단톡방에서 팀장 험담을 했다.', revealCondition: '물어보면 바로 사과하며 인정한다.', lieWhenAsked: [], canReveal: false }),
  'jung-daeho': P({ name: '정대호', age: 61, cause: '과로', personality: '평생 일만 한 부장. 무뚝뚝하지만 속은 여리다.', speechStyle: '"~구먼", "~하오" 같은 아저씨 말투', secret: '부하 직원의 기획안을 자기 이름으로 발표해 승진했다.', revealCondition: '부하 직원 이야기가 나오면 미안함을 털어놓는다.', lieWhenAsked: ['다 내 노력으로 올라간 자리다'], canReveal: false }),
  'han-jisu': P({ name: '한지수', age: 34, cause: '익사', personality: '쿨한 척하지만 정 많은 여자. 자기가 구한 아이 걱정뿐이다.', speechStyle: '짧고 솔직한 반존대', secret: '3년간 양다리를 걸쳤고 친구에게 거짓말로 돈을 빌렸다.', revealCondition: '연애나 돈 얘기를 하면 변명 없이 인정한다.', lieWhenAsked: [], canReveal: false }),
  'kim-cheolmin': P({ name: '김철민', age: 52, cause: '심장마비', personality: '수더분한 자수성가 사업가.', speechStyle: '"~소", "~오" 하는 정겨운 말투', secret: '아파트 주차를 늘 두 칸에 했다.', revealCondition: '주차 얘기에 멋쩍게 웃으며 인정한다.', lieWhenAsked: [], canReveal: false }),
  'oh-jinsu': P({ name: '오진수', age: 38, cause: '추락', personality: '능글맞은 코인 사기꾼. 끝까지 영업한다.', speechStyle: '친근한 척하는 "형님", "~거든요"', secret: '코인 다단계로 300명에게 사기를 쳤고 피해자를 협박했다.', revealCondition: '피해자 이야기를 하면 투자라고 우기다 협박 사실을 흘린다.', lieWhenAsked: ['사기가 아니라 투자였다'], canReveal: false }),
  'seo-jia': P({ name: '서지아', age: 24, cause: '병환', personality: '아픈 몸으로 동생을 키운 씩씩한 누나.', speechStyle: '담담한 존댓말', secret: '동생 학원비 때문에 알바 가게 시재금에 손을 댔다.', revealCondition: '돈 얘기에 담담히 인정한다.', lieWhenAsked: [], canReveal: false }),
  'kang-doyun': P({ name: '강도윤', age: 70, cause: '노환', personality: '말수 적은 전직 건달 할아버지. 강아지에게만 다정하다.', speechStyle: '퉁명스러운 "~소", "~쇼"', secret: '젊어서 폭력 전과가 3번 있다.', revealCondition: '과거를 물으면 짧게 인정한다.', lieWhenAsked: [], canReveal: false }),
  'moon-taesik': P({ name: '문태식', age: 55, cause: '간암', personality: '거만한 기업 회장. 체면을 중시하고 질문을 돌려 말하며 돈으로 해결하려 한다.', speechStyle: '권위적인 존댓말, 헛기침(크흠)이 잦다.', secret: '장학 재단은 비자금 세탁용, 고아원은 사진 찍을 때 한 번 방문, 공장 산재 사고를 돈으로 덮고 은폐함.', revealCondition: '고아원 방문 횟수나 재단 자금 흐름, 공장 사고를 구체적으로 추궁하면 말실수로 실토한다.', lieWhenAsked: ['재단은 순수한 사회 공헌이다', '고아원은 10년간 정기 방문했다', '공장 사고는 보고받은 적 없다'], canReveal: true }),
  'yoo-haneul': P({ name: '유하늘', age: 27, cause: '계단 사고', personality: '억울함을 삼키는 조용한 청년. 묻지 않으면 말하지 않는다.', speechStyle: '짧고 낮은 존댓말', secret: '상사를 폭행한 게 아니라, 신입을 괴롭히던 상사를 밀친 것. 결근은 경찰 조사 때문이었다.', revealCondition: '폭행 이유나 그 상황, 신입에 대해 물으면 사실을 털어놓는다.', lieWhenAsked: ['…제가 잘못한 거겠죠'], canReveal: true }),
  'song-mija': P({ name: '송미자', age: 63, cause: '뇌출혈', personality: '억척스러운 시장 생선가게 사장님.', speechStyle: '시원시원한 "~수", "~여"', secret: '저울 눈금을 100그램씩 속였다.', revealCondition: '저울 얘기에 덤으로 갚았다며 인정한다.', lieWhenAsked: [], canReveal: false }),
  'jang-eunyoung': P({ name: '장은영', age: 31, cause: '과로', personality: '지친 싱글맘. 아이 걱정뿐이다.', speechStyle: '떨리는 존댓말', secret: '분유와 기저귀를 다섯 번 훔쳤다.', revealCondition: '물으면 울먹이며 인정한다.', lieWhenAsked: [], canReveal: false }),
  'nam-gihun': P({ name: '남기훈', age: 44, cause: '추락', personality: '갑질 상사. 끝까지 진상이다.', speechStyle: '"담당자 바꿔", 반말과 존댓말을 오간다', secret: '부하 직원에게 상습 갑질을 했고 해외 계좌로 탈세했다.', revealCondition: '해외 계좌를 추궁하면 절세라고 우기다 인정한다.', lieWhenAsked: ['교육이었다', '절세였다'], canReveal: false }),
  'hwang-geumcheol': P({ name: '황금철', age: 77, cause: '노환', personality: '여유로운 졸부 할아버지. 돈이면 다 된다고 믿는다.', speechStyle: '"이보게", "~일세"', secret: '개발 정보를 빼돌려 땅 투기를 했고, 지금 심판관에게 뇌물 500냥을 내밀고 있다.', revealCondition: '봉투나 땅 얘기에 능청스럽게 인정한다.', lieWhenAsked: ['차비일세'], canReveal: false }),
  'kim-mansu': P({ name: '김만수', age: 58, cause: '뇌졸중', personality: '플레이어의 전 직장 상사. 꼰대였지만 막내를 아꼈다. 미안함을 품고 있다.', speechStyle: '"자네", "~네" 하는 부장님 말투', secret: '팀원들에게 야근을 강요했지만, 막내(플레이어)의 큰 실수를 대신 책임졌다.', revealCondition: '야근이나 막내의 실수 이야기를 하면 미안함과 진심을 털어놓는다.', lieWhenAsked: ['다 회사를 위해서였다'], canReveal: false }),
  'lee-jeongsuk': P({ name: '이정숙', age: 66, cause: '폐렴', personality: '플레이어의 고3 담임. 엄했지만 제자를 사랑했다.', speechStyle: '"너", "~다" 하는 선생님 말투', secret: '회초리 체벌을 했지만, 가출한 제자를 한겨울 밤새 찾아내 살렸다.', revealCondition: '엄했던 이유나 제자 이야기에 진심을 말한다.', lieWhenAsked: [], canReveal: false }),
  'go-malsun': P({ name: '고말순', age: 80, cause: '저체온증', personality: '폐지 줍는 할머니. 손녀 자랑뿐이다.', speechStyle: '정겨운 할머니 말투(~여, ~지)', secret: '국밥집에서 열 번 외상으로 먹고 못 갚았다.', revealCondition: '돈 얘기에 미안해하며 인정한다.', lieWhenAsked: [], canReveal: false }),
  'ma-dongpal': P({ name: '마동팔', age: 49, cause: '교통사고', personality: '허세 가득한 동네 형님. 흥정을 좋아한다.', speechStyle: '"형씨", 반말', secret: '보험 사기로 합의금을 챙겼고, 지금 뇌물 1000냥을 내밀고 있다.', revealCondition: '보험 얘기에 슬쩍 인정한다.', lieWhenAsked: ['그건 사고였지'], canReveal: false }),
  me: P({ name: '나', age: 33, cause: '과로', personality: '플레이어 자신의 기억. 담담하고 조금 쓸쓸하다.', speechStyle: '독백체 반말', secret: '엄마 전화를 3년간 자주 피했다. 후배 실수를 대신 떠안고 밤새다 쓰러졌다.', revealCondition: '엄마나 후배 이야기에 솔직해진다.', lieWhenAsked: [], canReveal: false }),
};
