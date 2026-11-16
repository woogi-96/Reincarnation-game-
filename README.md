# 저승 접수창구

> 야근하다 쓰러져 눈을 떠 보니 저승이었다. 그런데 일손이 모자란단다.
> 49일 동안 심판관 알바를 잘 해내면 환생, 못 하면… 영원히 저승 공무원.

저승 관공서 창구에서 망자들의 행적을 보고 **천국 · 환생 · 지옥** 도장을 찍는 모바일 웹 게임입니다.
한국 전통 설화 × 수묵 수채화 × 블랙코미디. 2026 saaskr 게임 어워드 출품작입니다.

## 특징
- **3D 수묵 수채화 무대**: 보랏빛 밤하늘과 안개, 기와지붕 전각, 冥府 관문, 초롱, 일월오봉도 병풍, 귀여운 유령을 Three.js로 그립니다. 툰 셰이딩, 먹선 외곽선, 종이 질감 후처리를 씁니다.
- **3D 캐릭터 23종**: 망자 19명, 나, 염라대왕, 도깨비 직원, 유령.
  - 머리카락 가닥, 한복·정장·패딩 같은 의상 디테일, 표정 텍스처, 눈 깜빡임, 말하기, 의심도에 따른 땀방울이 있습니다.
  - 카드 초상화도 같은 모델로 렌더링해서 화풍이 하나로 통일됩니다.
- **판정 엔진**: SPEC 4장을 구현했습니다.
  - 일차별로 규칙이 늘어납니다(생명 구함, 조작 카드, 뇌물, 아는 사람).
  - 사정 봐주기, 49일차 자기 심판, 엔딩 4종이 있습니다.
- **AI NPC 심문**: Claude API로 망자에게 자유롭게 질문합니다.
  - 실패하면 오프라인 질문 모드로 자동 전환합니다.
- **모바일 우선**: 360~460px 세로 화면 기준이고, 판정 버튼은 하단에 고정되며 터치 영역은 44px 이상입니다. 데스크톱에서는 가운데에 배치됩니다.

## 실행
```bash
npm install
npm run dev          # http://localhost:5173
npm test             # 판정 엔진 단위 테스트
npm run build        # dist/ (Vercel 배포용)
npm run build:single # dist-single/index.html — 공모전 업로드용 단일 HTML 파일
```

URL 옵션:
- `?offline=1`: 오프라인 질문 모드를 강제합니다(심사·시연용).
- `?api=https://배포주소`: 단일 HTML 파일에서 배포된 AI 심문 API를 씁니다.

## AI 심문 설정 (Vercel)
1. Vercel 환경변수에 `ANTHROPIC_API_KEY`를 등록합니다. 이 키는 서버리스 함수에서만 쓰고 브라우저에는 노출되지 않습니다.
2. `api/interrogate.ts`
   - `GET`: 사용 가능 여부를 확인합니다.
   - `POST`: `{ soulId, question, history }`를 받아 `{ reply, revealTruth, suspicion }`를 돌려줍니다.
3. 페르소나는 `server-data/personas.ts`에만 있습니다. 서버는 `soulId`로만 찾고, 클라이언트가 보낸 설정은 신뢰하지 않습니다.
4. 키가 없거나 오류가 나거나 5초가 지나면 자동으로 오프라인 질문 모드가 됩니다.

## 폴더 구조
```
api/interrogate.ts        서버리스 함수 (Claude API)
server-data/personas.ts   NPC 페르소나 (서버 전용)
src/data/days.ts          일차·망자 데이터 (19명 + 나)
src/engine/               verdict.ts · selfCard.ts · ending.ts (+ 단위 테스트)
src/state/gameReducer.ts  게임 상태 (useReducer)
src/components/           화면 5개 + 바텀시트 2개 + 공통 컴포넌트
src/three/                3D 무대 · 캐릭터 · 건축 · 텍스처 · 수채 후처리
src/audio/sfx.ts          WebAudio 합성 효과음
design/                   아트 콘셉트·콘티·기획서·공모 요강 원본
docs/asset-prompts.md     AI 활용 내역
```
