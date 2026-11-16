# AI 활용 내역 (공모전 "AI 활용" 증빙)

## 1. AI NPC 심문 — Claude API
- `api/interrogate.ts` (서버리스 함수)가 Claude(`claude-sonnet-5-5`)를 호출해 망자의 대사를 실시간으로 만든다.
- 망자별 성격·말투·숨긴 진실·실토 조건은 `server-data/personas.ts`에만 있고, 브라우저로 보내지 않는다.
- 응답은 JSON 스키마(`reply`, `revealTruth`, `suspicion`)로 강제한다.
  - `revealTruth: true` → 조작 카드가 진짜 기록으로 바뀐다.
  - `suspicion` → 3D 망자의 표정(평온 → 당황 → 진땀)과 땀방울이 바뀐다.
- 시스템 프롬프트 템플릿은 SPEC 6.4를 그대로 따른다.
- 실패 시(오류, 5초 타임아웃, 파싱 실패) 오프라인 질문 모드로 자동 전환한다.

## 2. 캐릭터 초상화·배경 — 절차적 3D 생성
이미지 파일을 쓰지 않고 코드(Three.js)로 그린다.
- 망자 19명, '나', 염라대왕, 저승 직원(도깨비), 유령을 같은 화풍(툰 셰이딩 + 먹선 + 수채 후처리)으로 모델링했다.
- 카드 초상화는 같은 3D 모델을 한지 배경에 렌더링해 만든다. 그래서 얼굴·복장이 3D 장면과 카드에서 항상 같다.
- 표정 텍스처(눈·눈썹·입·주름·홍조)는 `src/three/face.ts`에서 캔버스로 그린다.
- 배경(밤하늘, 먼 산, 기와지붕 전각, 관문, 일월오봉도 병풍, 단청, 창호지)은 `src/three/textures.ts`와 `src/three/architecture.ts`에서 생성한다.

## 3. 개발 — Claude Code
기획서(SPEC)와 아트 콘셉트·콘티 이미지를 바탕으로 Claude Code가 구현했다.
- 대상: 판정 엔진, 단위 테스트, React UI, 3D 장면, 효과음 합성.

## (선택) 일러스트 교체용 이미지 생성 프롬프트
나중에 이미지 생성 AI로 일러스트를 만들 때 쓸 수 있도록 공통 스타일을 정리해 둔다.
- 공통 스타일:
  > Korean traditional ink-wash and soft watercolor illustration, warm and friendly afterlife office, purple night, paper lanterns, hanji paper texture, chest-up portrait, 3/4 view, consistent face size, no gore, no skulls
- 망자별 문구: `{이름}, {나이}세, {의상 설명}, {표정}`
  - 예: `82-year-old Korean grandmother, gray curly perm, pink hanbok, gentle closed-eye smile, hands clasped`
- 염라대왕: `jovial strict Korean king of the underworld, black myeollyugwan crown with bead strings, thick black beard, dark purple robe with gold cloud pattern, office boss vibe`
- 엔딩 4종: `reborn – sunrise beyond a hanok gate`, `heir – handing over a red seal`, `hell – red-lit queue`, `officer – endless paperwork under gray sky`
