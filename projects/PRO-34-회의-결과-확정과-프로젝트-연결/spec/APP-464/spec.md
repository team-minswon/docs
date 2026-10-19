# APP-464 — 회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-464/회의-뒤-검토-화면-요약-그래프-섹션별-항목-관리-수정-기록-전체-할-일)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

PRO-34 서버(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue>)는 회의 뒤 분석 결과로 검토본을 만들고, 사람은 검토에서 항목 · 담당 · 기한을 고치고 대체 · 기존 할 일 변경 제안 중 받을 것을 고른 뒤 확정 한 번으로 끝냅니다. AI(<issue id="d5438acd-2503-4c4b-ac02-e6c2f05a97e7" href="https://linear.app/minswon/issue/APP-577/회의-명제-클러스터와-명제-기반-요약-영역">APP-577</issue>)는 항목을 주제로 묶은 요약을 냅니다. 회의 하나에서 항목이 50\~100개 나오므로, 줄마다 고르는 검토 화면은 부담이 너무 큽니다.

web `pro-34` 에 있던 첫 구현(`8e5ecdd`)은 web 이 제안한 계약(관계 판정 · 재점검 · 승인 게이트)을 가정해 서버 계약과 맞지 않았습니다. 2026-09-14 에 버리고 `pro-34` 를 `dev` 최신(`95d01d0`)에서 다시 세웠습니다.

이 이슈가 끝나면 사용자는 요약 탭에서 분석 진행을 보고, 요약 · 그래프 두 보기로 회의를 훑고, 결정 · 할 일 · 이슈·질문 섹션에서 필요한 것만 고치고 항목에 붙은 제안을 처리한 뒤 「검토 완료」로 확정합니다. 프로젝트를 가로지르는 할 일도 한 화면에서 봅니다.

## 하는 것

- [ ] 계약 미러를 docs `pro-34/specs` 공개 계약으로 갱신하고 MSW 목을 맞춥니다
- [ ] 분석 진행 상태(화자 분리 중 · 분석 중 · 분석 실패 · 검토 가능 · 확정)와 분석 재요청을 보입니다
- [ ] **요약 보기** — 개요와 주제, 결정 · 할 일 · 이슈·질문 · 참고 섹션. 할 일의 담당 · 기한은 칸에서 바로 고치고, 담당이 이름 없는 화자면 화자 이름 붙이기로 이어집니다
- [ ] **항목에 붙은 제안** — 결정에는 이전 결정 대체(끝내기 · 유지), 할 일에는 기존 할 일 변경(값을 고쳐 반영 · 유지). 반영은 할 일 API 로 합니다. 바꾸는 쪽은 초록, 유지는 먹색으로 구분합니다
- [ ] **그래프 보기** — 주제별로 뭉친 항목과 주제 안 관계를 힘 기반 배치로 그립니다
- [ ] 항목을 누르면 **수정 기록 → 인용된 스크립트 줄**을 트리로 펼칩니다
- [ ] 「검토 완료」는 회의 시작자에게만 보이고, 저장 중 · 거절 · 실패를 구분합니다
- [ ] **할 일 · 전체 프로젝트** — 기한별 목록, 완료 · 수정, 할 일 이력
- [ ] 요약 조회 · 이전 결정 내용 · 선택 저장 · 이슈·질문 담당·기한은 <issue id="eac30d77-6217-400e-9b0d-d54e3c8f34f4" href="https://linear.app/minswon/issue/APP-592/검토-화면-서버-계약-보강-회의-요약-조회-분석-제안-내용과-선택-이슈질문-담당기한">APP-592</issue> 계약 제안 모양으로 화면을 먼저 만들고, 서버가 나오면 연결합니다

## 안 하는 것

* 관계를 수락 · 기각하는 화면과 확정 뒤 재점검 표시를 두지 않습니다(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue> 에서 폐기)
* 검토 수정의 누가 · 언제는 보이지 않습니다. 서버가 검토 항목 이력 표를 기각했습니다(<issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue>). 원래 값 → 지금 값만 보입니다
* 회의 평가, 프로젝트 개념 요약, 커뮤니티, 결정 변화 타임라인, 프로젝트 지도는 만들지 않습니다
* 담당 · 기한 · 충돌을 브라우저에서 판정하지 않습니다
* 워크스페이스 단위 할 일 조회 API 를 요청하지 않습니다. 프로젝트마다 조회해 합칩니다

## 완료 기준

- [ ] 목 환경에서 분석 중 → 검토 가능 → 수정 · 제안 처리 → 검토 완료까지 화면으로 끝까지 조작됩니다
- [ ] 항목 100개 · 주제 8개 목에서 요약 · 그래프 보기가 그려지고, 항목을 누르면 수정 기록과 스크립트가 펼쳐집니다
- [ ] 기존 할 일 변경을 반영하면 할 일 이력에 남고, 오래된 판이면 거절이 보입니다
- [ ] 이름 없는 화자에 이름을 붙이면 담당 표시가 그 이름으로 바뀝니다
- [ ] 회의 시작자가 아닌 참석자에게 「검토 완료」가 보이지 않습니다
- [ ] <issue id="eac30d77-6217-400e-9b0d-d54e3c8f34f4" href="https://linear.app/minswon/issue/APP-592/검토-화면-서버-계약-보강-회의-요약-조회-분석-제안-내용과-선택-이슈질문-담당기한">APP-592</issue> 가 반영되면 요약 · 제안 선택 · 이슈·질문 담당·기한이 서버와 연결됩니다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 가 통과합니다

## 사용자 요구사항 (2026-09-14)

- [ ] Claude Design 캔버스(검토 중 · 요약 / 그래프 / 할 일 · 전체 프로젝트 / 할 일 이력)와 같은 디자인입니다
- [ ] 분석 진행 로딩 → 요약 · 그래프 확인 → 항목 내용 수정 · 빼기 · 더하기 → 제안 처리 → 검토 완료가 한 화면 흐름으로 이어집니다
- [ ] 목만으로 모든 기능을 끝까지 조작하고 테스트할 수 있습니다(목 서버를 지나는 통합 테스트 포함)
- [ ] 모듈 단위 컴포넌트 · 테스트와 커버리지를 확인할 수 있습니다
- [ ] 인터랙션마다 절제된 전이가 있고, 움직임을 줄인 환경에서는 바로 바뀝니다
- [ ] 모바일(약 390px)에서도 깨지지 않습니다
- [ ] 반복되는 UI 는 공용 컴포넌트로 묶고, 주석은 이슈 번호가 아니라 도메인 말로 설명합니다

## 위험과 열린 질문

* <issue id="eac30d77-6217-400e-9b0d-d54e3c8f34f4" href="https://linear.app/minswon/issue/APP-592/검토-화면-서버-계약-보강-회의-요약-조회-분석-제안-내용과-선택-이슈질문-담당기한">APP-592</issue> 제안이 바뀌면 먼저 만든 요약 · 제안 화면 일부를 다시 맞춥니다
* 계약 미러를 통째로 바꾸면 요약 탭의 `getLatestAnalysis` 응답과 검토 항목의 담당 · 기한 필드 이름이 바뀌어 기존 화면을 함께 고쳐야 합니다
* spec(`spec/APP-464/spec.md`)은 옛 흐름이라 다시 써야 합니다
* web `pro-34` 는 PRO-34 가 `dev` 에 병합될 때 함께 들어갑니다

---

* 선행: <issue id="4fdd276d-87b3-42bd-a49e-69195b0691a1" href="https://linear.app/minswon/issue/APP-563/회의-뒤-분석-흐름의-서버-계기와-이력-화자-분리-완료-요청-담당기한-구조화-검토에서-고르는-확정-구형-분석-생성-제거">APP-563</issue>, <issue id="d5438acd-2503-4c4b-ac02-e6c2f05a97e7" href="https://linear.app/minswon/issue/APP-577/회의-명제-클러스터와-명제-기반-요약-영역">APP-577</issue> (완료), <issue id="eac30d77-6217-400e-9b0d-d54e3c8f34f4" href="https://linear.app/minswon/issue/APP-592/검토-화면-서버-계약-보강-회의-요약-조회-분석-제안-내용과-선택-이슈질문-담당기한">APP-592</issue> (서버 계약 보강)
* 관련: <issue id="015987dd-4818-4017-a1d1-567924c795b7" href="https://linear.app/minswon/issue/APP-557/실시간-정리-레일의-proposals-계약-도입-context-candidates-contextcandidatechanged">APP-557</issue> — 실시간 정리 레일 계약 전환
* PRD: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/prd.md` — docs `docs/pro-34/specs` @ `6e7e7ff`
* APP 브랜치 base: `pro-34/회의-결과-확정과-프로젝트-연결` (web, `dev` `95d01d0` 에서 다시 세움)
```

### Linear 댓글 원문

#### 댓글 5c33f056-90c2-4b80-86ff-0a41df768b68

```json
{
  "id": "5c33f056-90c2-4b80-86ff-0a41df768b68",
  "attachments": [],
  "createdAt": "2026-09-14T14:56:42.061Z",
  "updatedAt": "2026-09-14T14:56:42.017Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

````markdown
⑤ 완료

머지: [`4ffe785`](https://github.com/team-minswon/heymoa-web/commit/4ffe785) → web `pro-34/회의-결과-확정과-프로젝트-연결` (squash, feature/app-464-review-summary-graph)

```mermaid
flowchart LR
  A[분석 진행<br/>화자 분리 · 분석 중 · 실패 재요청] --> B[검토 가능]
  B --> S[요약 보기<br/>개요 · 주제 목차 · 결정 · 할 일 · 이슈·질문 · 참고]
  B --> G[그래프 보기<br/>주제별 배치 · 확대 · 이동]
  S --> E[항목 수정 · 제외 · 추가<br/>담당 · 기한]
  S --> P[줄 아래 제안<br/>끝내기 · 반영 · 유지 → decisions 저장]
  G --> T[수정 기록 → 스크립트]
  E --> C{검토 완료}
  P --> C
  C -->|저장 · 반영 · 조회 · 미선택 제안이 남으면 막고 까닭 표시| C
  C --> D[확정됨]
```

**된 것**

- **흐름 · 요약 보기**
  - 요약 탭이 분석 흐름 상태로 갈려, 분석 진행 → 요약 · 그래프 → 검토 → 확정이 한 화면에서 이어집니다. 목 통합 테스트와 e2e로 확인했습니다.
  - 요약 보기는 개요, 주제 목차, 네 섹션(결정 · 할 일 · 이슈·질문 · 참고)으로 섭니다.
  - 제안(대체 · 기존 할 일 변경)은 줄을 펼치지 않아도 줄 아래에 섭니다.
  - 회의 중에 풀린 이슈 · 질문은 「해결됨」으로 표시합니다.
  - 섹션마다 마크다운 복사가 있습니다.
- **그래프 보기**
  - 주제별 힘 기반 배치, 범례(안건 · 역할 · 관계), 확대 · 축소 · 이동 · 핀치를 지원합니다.
  - 항목을 고르면 수정 기록 → 스크립트가 섭니다. e2e로 확인했습니다.
- **서버 계약(APP-592) 반영**
  - 요약 조회 생성 훅
  - 제안 선택 서버 저장(`decisions`), 확정 본문 `endNodeIds` 제거
  - 대체 대상 내용과 출처 표시
  - 이슈 · 질문 담당 · 기한
- **확정 안전장치**
  - 아래가 남으면 「검토 완료」를 막고 까닭을 적습니다.
    - 저장 중
    - 기존 할 일 반영 중
    - 기존 할 일 조회 대기 · 실패
    - 안 고른 제안
  - 확정 거절 사유는 확정 줄과 확인창에 남깁니다.
- **할 일 · 전체 프로젝트**
  - 프로젝트를 가로지르는 목록을 서버에서 미리 읽습니다.
  - 완료 · 수정 · 이력 시트를 지원합니다. 저장은 받아들여졌을 때만 편집을 닫습니다.
- **목 · 화면 품질**
  - MSW 목만으로 전 기능을 조작할 수 있습니다(흐름 · 검토본 CAS · 선택 · 확정 · 할 일). 목 미리보기는 `/mock-review`입니다.
  - 좁은 화면(390px) 상단바를 두 줄로 나눴고, 전이는 200ms ease-out · `motion-reduce`입니다.
  - 캔버스와 1440 · 390에서 나란히 캡처해 대조했습니다.
- **검증** (모두 exit 0)

  | 검증 | 결과 |
  | --- | --- |
  | test:run | 1643 |
  | lint | 통과 |
  | typecheck | 통과 |
  | build | 통과 |
  | e2e | 70 |

  `codex exec review --base origin/pro-34/…`는 10회차에서 통과했습니다(1~9회차 지적은 ④ 댓글 참고).

**안 된 것**

- **실서버 연동 확인.** server와 ai의 pro-34를 함께 띄워야 요약이 채워집니다. web은 `NEXT_PUBLIC_API_BASE_URL`만 바꾸면 붙습니다.
- **pro-34 → dev 병합.** PRO-34 병합 시점에 server · ai와 맞춰 따로 합니다.
- **spec 갱신.** docs `spec/APP-464/spec.md`는 옛 흐름이라 다시 써야 합니다.
- **캔버스와 남은 차이.**
  - 할 일 이력 시트 바탕이 공용 Sheet 기본값이라 옅은 회색입니다.
  - 프로젝트 이름은 이동할 프로젝트 경로가 없어 링크가 아닙니다.
- **그래프 컴포넌트 단위 커버리지 약 64%.** 포인터 조작이라 e2e로 보완했습니다.

**설계와 달라진 것**

- **(사용자 요청)** 주제 칩 → 제목이 보이는 주제 목차, 할 일 줄의 주제 칸 제거, 동작 이름(수정 · 제외 · 제외 취소 · 추가), 섹션별 마크다운 복사, 좁은 화면 상단바 두 줄.
- **(codex 7회차 · ③ 기록)** 안 고른 제안이 남으면 확정을 막습니다. 항목마다 검토해야 확정되게 하는 조건은 사용자 결정(검토 영역 최소화)에 따라 넣지 않았습니다.
- **(APP-592 반영)** 제안 선택이 화면 상태에서 서버 저장으로, 확정 본문이 `endNodeIds` 없이 바뀌었습니다.
````

#### 댓글 03fec097-025a-4675-8b93-50dc3fc7255b

```json
{
  "id": "03fec097-025a-4675-8b93-50dc3fc7255b",
  "attachments": [],
  "createdAt": "2026-09-14T14:51:27.162Z",
  "updatedAt": "2026-09-14T14:51:27.143Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
④ 머지 전 codex 리뷰 8 · 9회차 — 같은 base

**8회차** — P2 2건을 `71ece93`에서 반영했습니다.

- **다른 참석자의 변경이 열린 화면에 반영되지 않는 문제.** 흐름 상태 조회를 「분석 실패」와 「검토 가능」에서도 15초마다 다시 합니다. 다른 곳에서 재요청하거나 확정한 결과가 열린 화면에 옮겨 옵니다. 분석이 도는 단계는 3초, 확정 뒤에는 조회하지 않습니다(`flowPollInterval`).
- **요약을 불러오는 동안의 그래프 보기.** 요약이 오기 전에는 「주제 묶음이 없다」 대신 그래프 판 크기의 자리표시를 둡니다.

**9회차** — 캐시 갱신 누락 P2 2건을 반영했습니다.

- **기존 할 일 반영 뒤.** 할 일 목록과 함께 그 할 일의 이력 캐시도 다시 읽습니다.
- **확정 뒤.** 노트의 프로젝트를 아직 몰라도 할 일 목록과 할 일 이력 조회를 통째로 다시 읽습니다(`isProjectTaskQueryKey`).

회귀 테스트는 폴링 간격, 요약 대기 중 그래프 자리표시(목 통합), 할 일 쿼리 키 판별을 더했습니다. typecheck · lint · 관련 단위 328건은 모두 exit 0이었습니다. 10회차를 이어서 돌렸습니다.
```

#### 댓글 8bf479b7-666a-4c02-ad17-7ec976dc2067

```json
{
  "id": "8bf479b7-666a-4c02-ad17-7ec976dc2067",
  "attachments": [],
  "createdAt": "2026-09-14T14:37:41.080Z",
  "updatedAt": "2026-09-14T14:37:41.054Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
④ 머지 전 codex 리뷰 7회차 — 같은 base

지적은 P1 1건, P2 2건, P3 1건이었습니다.

**P1 — 안 고른 제안을 둔 채 확정되는 문제 (③ 설계와 다르게 간 것 포함)**

codex는 두 가지를 확정 차단 조건으로 제안했습니다.
- 안 고른 제안
- 검토하지 않은 항목

이 중 **안 고른 제안만** 반영했습니다(`unchosenSuggestionCount`, `confirmBlockReason`). 포함 항목에 고를 수 있는데 아직 고르지 않은 대체나 기존 할 일 변경이 남아 있으면 「검토 완료」를 막고 「고르지 않은 제안이 N개 남았습니다」라고 적습니다.

다음 제안은 고를 수 없으므로 세지 않습니다. 세면 확정이 영영 막히기 때문입니다.
- 다른 확정이 이미 끝낸 대체
- 대상 할 일을 찾지 못한 할 일 변경

**항목마다 검토해야 확정되게 하는 조건은 넣지 않았습니다.** 사용자 결정과 반대이기 때문입니다. 2026-09-14에 사용자는 「사용자 검토 영역이 너무 많다」며 줄마다 검토하는 방식을 거절했고, 사람이 고르는 것은 대체 · 기존 할 일 변경뿐이며 나머지는 제안대로 확정한다고 정했습니다.

**P2 · P3**

- **확정 거절 사유.** 사라지는 토스트 대신 확정 줄과 확인창에 남깁니다. 전역 토스트는 꺼서 두 번 뜨지 않게 했습니다.
- **그래프 「다른 주제에도 속함」 선.** 계약대로 안건이 있으면 안건에서 잇습니다.
- **(P3) 노드가 하나뿐인 그래프.** 가장자리로 쏠리지 않고 가운데에 둡니다.

목 통합 테스트와 e2e는 남은 제안을 유지로 고른 뒤 확정하도록 바꿨습니다. 회귀 테스트는 아래를 더했습니다.
- 고를 수 있는 미선택 제안 수 세기
- 확정 막음 문구
- 거절 사유 표시
- 안건 기준 연결선
- 한 점 가운데 배치

typecheck · lint · 관련 단위 321건은 모두 exit 0이었습니다.
```

#### 댓글 5004d9b4-52fa-4ca0-9095-09da6540a971

```json
{
  "id": "5004d9b4-52fa-4ca0-9095-09da6540a971",
  "attachments": [],
  "createdAt": "2026-09-14T14:26:57.880Z",
  "updatedAt": "2026-09-14T14:26:57.861Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
④ 머지 전 codex 리뷰 5 · 6회차 — 같은 base

**5회차** — P2 2건을 `0de3768`에서 반영했습니다.

- **확정 조건.** 포함 항목에 기존 할 일 변경 제안이 있으면, 그 할 일 조회가 성공할 때까지 「검토 완료」를 막고 막은 까닭을 적습니다. 조건은 `confirmBlockReason` 순수 함수로 뺐고 단위 테스트로 지킵니다.
- **읽기 전용 요약.** 재요약이 실패해 있어도 「다시 시도」를 두지 않습니다(`RetryStrip`).

**6회차** — P2 2건을 반영했습니다.

- **할 일 화면 서버 선조회.** 프로젝트마다의 할 일을 서버에서 미리 읽어 `HydrationBoundary`로 넘깁니다(`prefetchTasksRoute`). 규칙 `architecture`의 첫 렌더 데이터 선조회에 해당합니다.
- **지워진 프로젝트.** 필터로 고른 프로젝트가 지워지면 필터와 할 일 추가 기본값이 전체로 돌아갑니다.

두 회차 모두 typecheck · lint · 관련 단위가 exit 0이었습니다. 7회차를 이어서 돌렸습니다.
```

#### 댓글 9c3d8dbe-3132-47a5-b476-7a0e7d5ea933

```json
{
  "id": "9c3d8dbe-3132-47a5-b476-7a0e7d5ea933",
  "attachments": [],
  "createdAt": "2026-09-14T14:15:38.793Z",
  "updatedAt": "2026-09-14T14:15:38.772Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
④ 머지 전 codex 리뷰 4회차 — 같은 base

확정 · 반영 · 저장이 겹칠 때 잠금이 빠진 P2 5건을 `85cfc72`에서 반영했습니다.

- **확정을 막는 조건.** 아래 경우에는 「검토 완료」를 막고, 막은 까닭을 확정 줄에 적습니다.
  - 저장이 끝나지 않았을 때
  - 기존 할 일 반영이 도는 중일 때(`useIsMutating`)
  - 프로젝트 정보가 없어 할 일 변경 제안이 안 섰을 때
- **제외한 항목.** 기존 할 일 반영을 막습니다.
- **다른 항목 저장 중.** 검토본 저장은 한 번에 하나라서, 한 항목이 저장 중이면 모든 줄의 조작을 잠급니다. 전에는 다른 줄에서 누른 조작이 조용히 버려졌습니다.
- **선택 저장 실패 뒤.** 할 일에는 반영했는데 선택 저장이 실패한 동안에는 「유지」를 막습니다(`ChoiceToggle keepDisabled`).

회귀 테스트는 다른 항목 저장 중 줄 잠금, 확정 막음 까닭 표시, 「유지」만 막기를 더했습니다. typecheck · lint · 관련 단위 315건은 모두 exit 0이었습니다.

5회차에서는 지적이 2건으로 줄었고, 이어서 고쳤습니다.
- 할 일 조회가 끝나기 전 확정 → `confirmBlockReason`
- 읽기 전용 요약의 다시 시도
```

#### 댓글 d44f3517-b721-4eba-b937-29dd961dea44

```json
{
  "id": "d44f3517-b721-4eba-b937-29dd961dea44",
  "attachments": [],
  "createdAt": "2026-09-14T13:57:25.082Z",
  "updatedAt": "2026-09-14T13:57:25.062Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
④ 머지 전 codex 리뷰 3회차 — 같은 base

P2 5건을 `d731f02`에서 반영했습니다.

- **반영 후 「유지」 전환.** 기존 할 일을 반영한 뒤에는 토글을 잠급니다. 전에는 「유지」로 바꿀 수 있어 기록과 실제 할 일이 갈렸습니다.
- **재요청 · 확정 성공 뒤 흐름 캐시.** 요청이 받아들여지면 흐름 캐시를 먼저 옮깁니다(`moveFlowStatus`). 뒤따르는 조회가 실패해도 화면이 「분석 실패」나 「검토 중」에 머물지 않습니다.
- **캐시가 있을 때 할 일 재조회 실패.** 읽어 둔 목록은 두고 실패를 함께 알립니다.
- **동시 저장 추적.** 할 일 저장 중 상태를 할 일마다 따로 셉니다. 전에는 마지막 저장만 기억해 먼저 저장 중인 줄이 풀렸습니다.

회귀 테스트를 더했습니다.
- `moveFlowStatus` 단위 테스트
- 목록에서 두 줄을 잇달아 저장해도 각 줄이 제 저장이 끝날 때까지 잠기는지

typecheck · lint · 관련 단위 303건은 모두 exit 0이었습니다.

4회차에서 확정 · 반영 · 저장이 겹칠 때의 잠금 P2 5건이 나와 이어서 고치고 있습니다.
- 프로젝트 정보 대기 중 확정
- 반영 중 확정
- 제외 항목의 반영
- 다른 항목 저장 중 조작
- 선택 저장 실패 뒤 「유지」
```

#### 댓글 efba1c93-06ed-468d-a08f-0bd0907bbf33

```json
{
  "id": "efba1c93-06ed-468d-a08f-0bd0907bbf33",
  "attachments": [],
  "createdAt": "2026-09-14T13:47:08.143Z",
  "updatedAt": "2026-09-14T13:47:08.120Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
④ 머지 전 codex 리뷰 2회차 — 같은 base

P2 4건을 `5c0a6bb`에서 반영했습니다.

- **할 일 저장 직후 옛 판 재전송.** 저장 응답이 오고 목록을 다시 읽는 동안에도 그 줄을 잠급니다. 풀어 두면 옛 판으로 또 보내 자기 저장과 충돌했습니다.
- **프로젝트 이름.** 이름이 바뀌면 할 일 목록을 새로 묶습니다. 전에는 메모 키에 판만 있어 옛 이름이 남았습니다.
- **담당 후보 조회 실패.** 검토 화면과 할 일 목록에 「담당으로 고를 사람 목록을 불러오지 못했습니다」와 다시 시도를 둡니다.
- **스크립트 조회 실패.** 수정 기록 단계를 그리지 않고 다시 시도만 둡니다. 전에는 단계마다 「스크립트 없음」이 그려졌습니다.

회귀 테스트는 수정 기록 스크립트 실패와 담당 후보 조회 실패(목 통합)를 더했습니다. typecheck · lint · 관련 단위 301건은 모두 exit 0이었습니다.

3회차에서 새 P2 5건이 나와 이어서 고치고 있습니다. 모두 요청이 성공한 뒤 재조회가 실패하거나 동시에 조작하는 경계입니다.
- 반영 후 「유지」 전환
- 재요청 · 확정 성공 뒤 흐름 캐시
- 캐시가 있을 때 할 일 재조회 실패
- 동시 저장 추적
```

#### 댓글 01c35b34-a48a-411c-92b9-1518caad4df6

```json
{
  "id": "01c35b34-a48a-411c-92b9-1518caad4df6",
  "attachments": [],
  "createdAt": "2026-09-14T13:36:13.971Z",
  "updatedAt": "2026-09-14T13:36:13.915Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
④ 머지 전 codex 리뷰 1회차 — `codex exec review --base origin/pro-34/회의-결과-확정과-프로젝트-연결` (feature/app-464-review-summary-graph)

지적 5건이 모두 P2였고, `51fae01`에서 모두 고쳤습니다.

- **기존 할 일 반영이 반만 저장되는 경우.** 할 일 PUT은 성공하고 선택(`APPLIED`) 저장만 실패하면 제안이 조용히 「안 고름」으로 남았습니다. 이제 이 경우를 알리고, 반영을 한 번 더 누르면 할 일은 그대로 두고 선택만 저장합니다.
- **노트를 옮겨도 검토 보드 상태가 남는 경우.** 흐름 상태가 같은 노트끼리 옮기면 주제 필터, 보기, 펼친 줄이 그대로 넘어갔습니다. 보드 key에 `noteId`를 넣었습니다.
- **조회 실패가 「없음」으로 보이는 경우.** 요약, 스크립트, 기존 할 일 조회가 실패했을 때 없는 것처럼 표시하지 않고, 불러오는 중이면 자리표시를, 실패하면 다시 시도를 둡니다.
- **할 일 이력 시트에서 고친 내용이 사라지는 경우.** 저장이 받아들여졌을 때만 편집을 닫습니다. 이를 위해 `useTaskUpdate.save`가 저장 결과를 돌려주도록 바꿨습니다.
- **읽기 전용 요약의 「요약 만들기」 버튼.** 지난 노트가 404일 때도 이 버튼을 두지 않습니다.

회귀 테스트를 더했습니다.
- 목 서버 통합 테스트: 요약 조회 실패, 선택 저장 실패 뒤 다시 저장
- 시트 테스트: 저장 거절 시 편집 내용 유지
- 요약 테스트: 읽기 전용 404

최종 검증 결과는 아래와 같습니다. `personal-chat`(APP-558)과 smoke의 게스트 연결 테스트가 한 번씩 시간 초과로 실패했고, 두 파일 모두 단독 재실행에서 통과했습니다(exit 0).

| 검증 | 결과 |
| --- | --- |
| test:run | 1622/1623 |
| lint | 0 |
| typecheck | 0 |
| build | 0 |
| e2e | 69/70 |

2회차 리뷰를 이어서 돌렸습니다.
```

#### 댓글 40671dd9-9bee-4f2c-b7f1-927856d21214

```json
{
  "id": "40671dd9-9bee-4f2c-b7f1-927856d21214",
  "attachments": [],
  "createdAt": "2026-09-14T10:05:18.312Z",
  "updatedAt": "2026-09-14T10:05:18.284Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. web `pro-34` 를 `dev` 최신(`95d01d0`)에서 다시 세우고 옛 구현 `8e5ecdd` 는 버렸습니다(원래 커밋은 `feat/app-464/proposal-review-commit-ui` 에 남아 있습니다). 작업 브랜치는 `feature/app-464-review-summary-graph` 입니다.

순서
1. 계약 미러를 docs `pro-34/specs` 공개 계약으로 갱신하고, 바뀐 필드로 깨지는 요약 탭 · 목을 맞춥니다
2. 할 일 · 전체 프로젝트 화면(공개 계약만 씁니다)
3. 요약 보기 — 섹션별 항목 관리 · 항목에 붙은 제안 · 수정 기록 → 스크립트 트리
4. 그래프 보기
5. APP-592 계약 제안 모양으로 만든 요약 · 선택 저장 · 이슈·질문 담당·기한을 서버 반영 뒤 연결합니다
```

#### 댓글 62308544-1813-4527-a793-bae8c1b5c0fd

```json
{
  "id": "62308544-1813-4527-a793-bae8c1b5c0fd",
  "attachments": [],
  "createdAt": "2026-09-09T21:37:42.796Z",
  "updatedAt": "2026-09-09T21:37:42.768Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**설계와 달라진 것 (③, 추가)** — 화면 뼈대를 다시 잡았습니다. spec 정정은 docs `docs/app-464/proposal-review-commit-ui` 최신 커밋.

**뼈대** AI 요약(줄글, 문장마다 각주) → 결정 → 할 일 → 미결(이슈·답 없는 질문) → 그 밖에(안건·보고·인사이트, 접힘, 유형별 하위 섹션) → 승인. 유형 7개 머리글도, 레일의 결론·논의 중·참고도 쓰지 않습니다. 항목 추가는 섹션마다 있고 유형은 섹션이 정합니다. 명제 앞 아이콘은 뺐습니다.

**실시간 레일도 같은 문법으로** 제목·설명·필터 칩·카드 상자·"내용 정정 · 수정 N" 메타를 걷었고, 같은 세 묶음 + 그 밖에입니다. 답이 나온 질문은 답이 위, 질문이 아래에 흐리게 딸립니다.

**결정 둘**
- 회의 평가 축은 잠정 보류합니다. 승인 판단에 쓰이지 않고 성적표로 읽힐 위험이 있어 화면에 자리를 만들지 않습니다.
- 클러스터 결과 축이 먼저입니다(APP-461 spec 「분석 산출물」). 요약 문단 하나 = 클러스터 하나, 섹션이 길 때만 목록 안 주제 라벨. 세 번째 머리글 층으로 세우지 않습니다.

**목 시드**는 실제 회의 크기로 늘렸습니다(검토본 32항목, 요약 5문장, 레일 45건). 이 두 축의 public 계약은 아직 없어 web은 자리만 비워 둡니다.
```

#### 댓글 a5633c51-0ccd-4bca-a1c6-f42a356638a9

```json
{
  "id": "a5633c51-0ccd-4bca-a1c6-f42a356638a9",
  "attachments": [],
  "createdAt": "2026-09-09T16:16:31.608Z",
  "updatedAt": "2026-09-09T16:16:31.501Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**설계와 달라진 것 (③, 추가)** — `feature/app-464-review-editorial @ 59ec9fb`.

검토본을 유형 7개 머리글이 아니라 레일과 같은 세 묶음으로 세웁니다. 결론(결정·할 일)만 본문이고, 논의 중(안건·이슈·질문)과 참고(보고·인사이트)는 개수만 보이는 접힌 줄입니다. 유형은 줄 앞 아이콘으로 내렸고 「고침」「직접 추가」 표시는 뺐습니다. 제외한 항목은 자기 자리에 숨기고 「제외 N개」로 폅니다. 한 회의에 명제가 100개를 넘어도 읽을 것은 결론뿐이 되게 한 판단입니다. 안건별 묶기는 안건 소속 관계 계약이 오면 붙입니다.

codex 리뷰 13회차까지 지적 없음(추가 6회차는 검토본 단위 저장 잠금·접힘 시 줄 유지·재조회 대기). 게이트 5종 통과: vitest 1500, e2e 70.
```

#### 댓글 ffd04287-7a47-46e9-83ae-0f2a6c6173fa

```json
{
  "id": "ffd04287-7a47-46e9-83ae-0f2a6c6173fa",
  "attachments": [],
  "createdAt": "2026-09-09T15:38:58.703Z",
  "updatedAt": "2026-09-09T15:38:58.676Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**리뷰 회차와 게이트 (④)** — 브랜치 `feature/app-464-review-editorial @ 0c23101` (origin push 완료).

**codex exec review --base dev** 6회차, 마지막 회차 지적 없음. 전부 P2였고 한 계열입니다 — 편집기 하나가 들고 있는 미저장 초안과 서버 판(CAS)의 경합입니다.
1. 읽기만 하는 참여자가 남의 변경을 못 받음 → 30초 폴링 + 창 포커스 재조회. 전사 조회 실패를 근거 없음과 구분 → 근거 줄에 로딩·실패·다시 시도
2. 편집 중 폴링이 새 판을 받아 오면 그 판으로 저장해 남의 변경을 덮음 → 편집을 연 순간의 판을 CAS 기준으로 고정. 늦은 조회가 저장 응답을 덮음 → 저장 시작 시 `cancelQueries`
3. 충돌 뒤 초안을 버려야만 재시도 가능 → 서버 값을 보여 주고 「최신 판 위에 저장」
4. 그 버튼으로 포커스가 갈 때 blur 저장이 먼저 돎 → relatedTarget으로 건너뜀. 충돌 뒤 저장은 최신 판 기준
5. 거절 뒤 재조회가 끝나기 전에 재시도 가능 → 재조회 완료까지 줄의 잠금 유지
6. Enter 저장이 textarea를 비활성화하며 내는 blur가 두 번째 PATCH → 동기 ref 잠금

**게이트** — `pnpm test:run` 1494 통과, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm test:e2e` 70 통과. 첫 두 번의 전체 실행에서 personal-chat 간헐 실패(APP-558)가 한 번씩 났고 단독·재실행에서는 통과했습니다.

**남은 결정** — 머지 대상입니다. `pro-34` 브랜치에 첫 구현 squash `8e5ecdd`가 있어 이 브랜치를 그 자리에 대신 넣으려면 `pro-34`를 dev로 되돌린 뒤 다시 squash해야 합니다. origin에 push된 커밋이라 확인 뒤에 합니다.
```

#### 댓글 3aa9e375-9a4e-4dc9-9140-2a846f823be8

```json
{
  "id": "3aa9e375-9a4e-4dc9-9140-2a846f823be8",
  "attachments": [],
  "createdAt": "2026-09-09T15:13:52.994Z",
  "updatedAt": "2026-09-09T15:13:52.960Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**설계와 다르게 갔습니다 (③)** — 첫 구현을 버리고 실제 server 계약 위에서 다시 만듭니다. 브랜치 `feature/app-464-review-editorial`(base dev `54916b7`), spec 정정 docs `docs/app-464/proposal-review-commit-ui @ 1f3c0da`.

**왜 버렸나**
- server 계약(docs origin/main #73, PR #74)이 web이 제안한 모델과 다릅니다. 검토본 응답은 `reviewId·reviewVersion·items[]`뿐이고 안건 영역·준비 상태·회의 평가·관계·승인 게이트가 없습니다. 승인은 `POST /v1/notes/{noteId}/approval`에 AI 비교 결과(`comparison·additions·updates·relations`)를 되돌려 보내는 다른 모델이고, 비교 결과·평가·개념 요약의 public GET은 아직 없습니다.
- 첫 구현의 핵심(관계 판정 reducer·승인 게이트·재판정 폴링·영역 준비 상태)이 전부 존재하지 않는 계약 위에 있었고, 그 위에 재마운트 땜질이 32커밋 중 20커밋이었습니다.
- 화면도 카드·배지·상시 버튼 문법이라 DESIGN.md의 editorial과 어긋났습니다. 사용자 판단은 "기존 요약 탭 UI는 유지하고 방식만 바꾼다"였습니다.

**지금 만든 것**
- 계약 미러를 origin/main으로 갱신하고(45 → 48 경로) `pnpm orval`. 검토본 조회·생성·항목 추가·수정을 생성 훅으로 직접 씁니다. 임시 어댑터 없음.
- `summary` 탭의 기존 문법 그대로입니다 — 세리프 섹션 머리글과 개수, 글줄 항목, 각주형 근거(인용 `segmentId`를 전사 조회로 풀어 보임), hover에서 서는 수정·제외/복원.
- 편집은 Enter·blur 완료 단위로 저장하고 응답을 Query 캐시에 바로 씁니다. 거절은 그 줄에 인라인, 편집기는 닫히지 않습니다. 모듈 보관소·저장 큐·잠금 맵 없음. summary 탭은 `keepMounted`.
- 시작자만 컨트롤을 보고 최종 판정은 서버 403입니다. 검토본이 없으면 시작자에게 「검토본 만들기」.

**보류한 것 (계약이 origin/main에 오면)**
- 회의 전체 승인, 관계 목록·1-hop 뷰, 회의 평가, 프로젝트 개념 요약 route.

**정리할 것**
- `pro-34` 브랜치의 첫 구현 squash `8e5ecdd`는 이 브랜치로 대체합니다. 되돌림은 확인 뒤에 합니다.
```

#### 댓글 9c962620-e61b-4c6d-99eb-427639d50201

```json
{
  "id": "9c962620-e61b-4c6d-99eb-427639d50201",
  "attachments": [],
  "createdAt": "2026-09-09T00:49:55.339Z",
  "updatedAt": "2026-09-09T00:49:55.285Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**막힘·우회 (④)** — PRO 통합 checkpoint. dev 병합과 Done 은 보류합니다.

**어디까지 됐나**
- 구현 브랜치 `feat/app-464/proposal-review-commit-ui` @ `19eb323` 을 PRO 브랜치 `pro-34/회의-결과-확정과-프로젝트-연결` 에 squash 했습니다: `8e5ecdd`.
- 마지막 관문: `pnpm test:run` 1542 통과, `pnpm verify` 통과, `pnpm test:e2e` 75 통과. codex 리뷰 26회차에서 지적 없음.
- spec: docs `docs/app-464/proposal-review-commit-ui` @ `2c97bf3` (PR 은 계약 확정 뒤에 엽니다).

**무엇이 막혀 있나**
server public API(검토본 조회·항목·관계·승인·개념 요약)가 아직 없습니다. 지금 화면은 `lib/notes/meeting-review/contract·api·query-keys` 임시 어댑터와 MSW 목으로만 검증됐습니다. **제품 통합은 미완**이고, 계약이 docs 에 checkpoint 되면 `ADAPTER.md` 절차로 어댑터 셋만 교체합니다. AI APP-461(`7c9d66ef`, docs `fd30f0c`)·server APP-462(`c7e4c682`)는 저장 단위이고 HTTP DTO 가 다음입니다.

**provider 연결에 필요한 것 (server → docs checkpoint)**
1. 공개 경로 8개의 실제 DTO: `GET /v1/notes/{id}/meeting-review`, `POST/PATCH …/meeting-review/items(/{itemId})`, `PATCH …/meeting-review/relations/{id}`, `POST …/relations/recheck`(202), `POST/GET …/meeting-approval`, `GET /v1/projects/{id}/concept-summary`, `POST …/concept-summary/refresh`(202).
2. 영역 준비 상태 enum(`NOT_READY|GENERATING|READY|EMPTY|FAILED|STALE`)과 개념 요약 상태 6종의 확정 이름.
3. CAS 필드(`expectedReviewVersion`·`expectedItemRevision`·`expectedRelationRevision`)와 409 봉투의 `current`(항목/관계/검토본 버전) 형태.
4. 승인 거부 코드(`UNREVIEWED_ITEMS`·`UNREVIEWED_RELATIONS`·`STALE_RELATIONS`·`REQUIRED_RELATION_FAILED`·`REVIEW_VERSION_CONFLICT`·`PROJECT_VERSION_CONFLICT`)와 `Idempotency-Key` 처리, `projectApprovalVersion: null` 의미.
5. 권한 오류 코드(`FORBIDDEN`·`NOT_MEETING_PARTICIPANT`·`PROJECT_ACCESS_DENIED`)와 승인 항목 업무 상태(`OPEN|COMPLETED|CANCELLED`)가 승인본 조회에 실리는지.
6. 준비 완료 신호. 지금은 폴링(생성 중 4초, 승인 전 안전 폴링 30초)입니다. noteTopic 메시지가 생기면 `note-topic-protocol.ts` 에 붙입니다.

**반복 지적의 구조 원인**
codex 15~25회차 지적 12건 중 7건이 같은 원인입니다: **노트 단위 관심사(미저장 편집·초안·저장 큐·승인 진행)를 컴포넌트 인스턴스 상태로 들고 있는데, `NoteRouteSurface` 가 side↔full 에서 Sheet/div 를 갈아 끼우고 탭 이동이 패널을 언마운트합니다.** 지적마다 한 조각씩 모듈 보관소로 올렸습니다(`edits-store` · `draft-store` · `saveQueue` · `approvalInFlight`). 나머지 3건은 **TanStack Query 가 재조회 실패 뒤에도 `data` 를 남기는데 화면이 `!data` 를 먼저 보는** 순서 문제였습니다.

후속으로 두 가지를 제안합니다(별도 이슈로 냅니다).
- 노트 단위 상태를 `useSyncExternalStore` 로 읽는 보관소 하나로 합치거나, `NoteRouteSurface` 가 side↔full 에서 요소 종류를 바꾸지 않게 해 재마운트 자체를 없애는 것. 후자가 한 번에 이 계열을 닫습니다.
- 조회 화면의 상태 판정(`loading | forbidden | error | 내용+재조회 실패 | ready`)을 공용 helper 로 빼서 `MeetingReview`·`ProjectConceptSummary` 가 같은 순서를 쓰게 하는 것.
```

#### 댓글 1da34d62-cf6e-436e-8e2c-3d285031889a

```json
{
  "id": "1da34d62-cf6e-436e-8e2c-3d285031889a",
  "attachments": [],
  "createdAt": "2026-09-08T11:29:56.070Z",
  "updatedAt": "2026-09-08T11:29:56.033Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**착수** — 브랜치 `feat/app-464/proposal-review-commit-ui` (base `pro-34/회의-결과-확정과-프로젝트-연결`, dev @ 54916b7에서 새로 만듦), plan `docs/issues/APP-464-proposal-review-commit-ui/plan.md` @ `e251e1f`

순서는 다섯입니다.
1. `lib/notes/meeting-review/` 계약 어댑터(제안 zod · 임시 `api.ts` · 화면용 selector · 편집 reducer · 1-hop 배치 순수 함수). 미러와 orval 생성물은 건드리지 않습니다 — 계약이 없습니다.
2. MSW 목: 8경로와 시드(미검토·오래된 관계·사람 추가·프로젝트 레벨 대체·근거 없음·평가 실패를 하나씩).
3. 검토·확정 화면을 `summary` 탭 안에. 구식 analysis는 「이전 분석」으로 접습니다.
4. 프로젝트 개념 요약 route `app/w/[workspaceId]/projects/[projectId]`와 사이드바 링크.
5. e2e 두 벌. 단계마다 해당 디렉터리 vitest만, 전문은 마지막 관문에서 한 번입니다.

server 실제 계약이 오면 어댑터 셋(`contract` · `api` · `query-keys`)만 orval 훅으로 갈아끼웁니다(APP-459 ADAPTER 선례). 머지 전에 안 오면 임시 어댑터인 채로 머지하고 교체를 후속 이슈로 냅니다.
```

#### 댓글 9839ad79-3ddc-440a-8a0a-42911fa8451a

```json
{
  "id": "9839ad79-3ddc-440a-8a0a-42911fa8451a",
  "attachments": [],
  "createdAt": "2026-09-08T11:26:32.356Z",
  "updatedAt": "2026-09-08T11:26:32.306Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
**설계 확정** — spec: docs `docs/app-464/proposal-review-commit-ui` @ `f7a5ebc`, 경로 `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-464/spec.md`. 소비자 계약 제안은 같은 폴더 `docs/openapi.yaml`(검토용, 실제 계약 아님).

**정한 것**
- 검토·확정 화면은 노트 `summary` 탭 안입니다. 구식 analysis는 「이전 분석」으로 접어 둡니다.
- 프로젝트 개념 요약은 새 route `app/w/[workspaceId]/projects/[projectId]`, 워크스페이스 셸 안입니다.
- 관계는 목록 + 양쪽 비교이고, 선택 항목의 직접 연결 1-hop만 펼치는 작은 SVG 연결 뷰를 둡니다. 그래프 캔버스·라이브러리 없음, `kind` 분기 없음(label·방향·근거만).
- 편집은 완료 단위로 저장하고 응답의 검토본 revision으로 CAS를 잇습니다. 충돌은 로컬 편집 보존 + 서버 값 대조, 자동 덮기·버리기 없음. 승인 전 미저장 편집은 저장 성공 뒤에만 승인 요청.
- 승인 버튼은 `meetingStartedBy`로 노출하되 최종 판정은 server 응답입니다.
- server 설계 checkpoint(APP-460 @ d9de03b · APP-462 @ 19af842)의 어휘를 그대로 씁니다: 검토 항목 별도 ID/revision, optional `originalProposalRef`, 열린 `kind` + `label`·`definitionVersion`, tagged ref, 평가 실패 비차단·필수 관계 실패 차단, 요약은 파생 설명.

**일부러 안 한 것**
- 새 `review` 탭, 사이드바/시트형 요약, 전체 그래프, 키 입력마다 저장, 충돌 시 자동 덮기. 이유는 spec 「검토한 다른 안」.

**server %22에 넘긴 것 (미확정 wire)**
`docs/openapi.yaml`의 public 8경로: `GET/…/meeting-review`, `POST/PATCH …/meeting-review/items`, `PATCH …/meeting-review/relations/{id}`, `POST …/relations/recheck`, `POST/GET …/meeting-approval`, `GET/POST …/projects/{id}/concept-summary(/refresh)`. 영역 상태 enum(`NOT_READY|GENERATING|READY|EMPTY|FAILED|STALE`), CAS 필드(`expectedReviewVersion`·`expectedItemRevision`), 거부 사유 코드, 개념 요약 상태 6종. 준비 완료 신호는 폴링으로 시작합니다.

**착수 조건**
server가 위 제안을 대조해 실제 계약 초안을 docs에 checkpoint하면 MSW로 구현을 시작합니다. 그 전에는 plan까지만 씁니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-464",
  "uuid": "76c576d3-e0c7-4a6b-ad62-81865c1c4334",
  "title": "회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-464/회의-뒤-검토-화면-요약-그래프-섹션별-항목-관리-수정-기록-전체-할-일",
  "gitBranchName": "feature/app-464-회의-뒤-검토-화면-요약-그래프-섹션별-항목-관리",
  "createdAt": "2026-08-20T03:01:12.002Z",
  "updatedAt": "2026-10-01T17:27:26.906Z",
  "archivedAt": null,
  "completedAt": "2026-09-14T14:56:14.197Z",
  "startedAt": "2026-09-14T10:04:11.914Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Feature"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-08-20T03:01:12.002Z",
      "endedAt": "2026-09-07T05:52:07.219Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-07T05:52:07.219Z",
      "endedAt": "2026-09-08T11:28:03.254Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-08T11:28:03.254Z",
      "endedAt": "2026-09-11T04:31:02.306Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-11T04:31:02.306Z",
      "endedAt": "2026-09-14T10:04:11.930Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-14T10:04:11.930Z",
      "endedAt": "2026-09-14T14:56:14.219Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-14T14:56:14.219Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "3c8f74f4-c44c-4494-9c40-707df374c0e7",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-592",
        "title": "검토 화면 서버 계약 보강 — 회의 요약 조회 · 분석 제안 내용과 선택 · 이슈·질문 담당·기한"
      },
      {
        "id": "APP-569",
        "title": "회의 뒤 분석의 AI 판정 — 담당·기한 매핑 · 충돌 리트리버 · 회의 간 관계 연결 · 커뮤니티"
      },
      {
        "id": "APP-563",
        "title": "회의 뒤 분석 흐름의 서버 계기와 이력 — 화자 분리 완료 요청 · 담당·기한 구조화 · 검토에서 고르는 확정 · 구형 분석 생성 제거"
      },
      {
        "id": "APP-462",
        "title": "analysis 회의 단위 확정과 지식 그래프·agent 조회 반영"
      },
      {
        "id": "APP-460",
        "title": "명제 기반 analysis·회의 평가 저장과 연결 검토"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-827",
        "title": "회의 간 연결 — 후보·검증 2단계 · 닫음/바꿈/이어짐 · 안건 이어짐 (ai)"
      },
      {
        "id": "APP-607",
        "title": "AI lane 고도화의 화면 반영 — 분석·검토 · 진행 · 내부·외부 근거"
      },
      {
        "id": "APP-577",
        "title": "회의 명제 클러스터와 명제 기반 요약 영역"
      },
      {
        "id": "APP-568",
        "title": "승인 지식 관계 확장 조회 API — frontier 묶음의 홉 제한 관계·끝점 · 승인 판 CAS"
      },
      {
        "id": "APP-565",
        "title": "승인 지식 후속 — 다단계 읽기 Graph Retriever와 프로젝트 간 연결·정제 제안"
      },
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      }
    ],
    "duplicateOf": null
  }
}
```
