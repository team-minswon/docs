# APP-1250 — 광고 전환으로 쓸 신규 가입과 첫 녹음을 GA4 가 구분해 받지 못합니다

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1250/광고-전환으로-쓸-신규-가입과-첫-녹음을-ga4-가-구분해-받지-못합니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
GA4에 신규 가입과 사용자 첫 녹음을 구분해 보내고, PostHog 요약 열람을 실제 결과 표시 시점으로 정리했습니다. 웹 dev 반영: [https://github.com/team-minswon/heymoa-web/commit/5d90538a9196170c9657b5789537a14f999d4a42](<https://github.com/team-minswon/heymoa-web/commit/5d90538a9196170c9657b5789537a14f999d4a42>)

* `sign_up`: <issue id="8216bb43-310a-42e8-ac59-c377cc743cb3" label="APP-1249" href="https://linear.app/minswon/issue/APP-1249/광고-전환을-정확히-셀-수-있도록-서버가-신규-가입과-첫-녹음을-확정해-알려주지-않습니다" /> 서버가 붙인 `signup=1`을 인증 성공 후 한 번 소비해 GA4로만 전송합니다.
* `first_recording`: 새 세션 응답 `firstRecording=true`를 받은 즉시 GA4로만 전송합니다. 서버 세션 생성 기준이며 마이크 연결 성공과 구분합니다.
* GA 스크립트 로딩 전 대기열, 수집 거부 시 대기열 삭제, 확인된 시험 워크스페이스 제외를 적용했습니다. 회원·워크스페이스 식별자는 GA 전환에 싣지 않습니다.
* PostHog 가입은 서버 `user_signed_up`, 녹음은 웹 `recording_started`를 유지합니다. `summary_viewed`는 준비된 요약이 표시될 때만 보냅니다.
* GA 마케팅 전환 탐색·라이브러리 보고서와 PostHog 가입→첫 녹음→분석 완료(summary=true)→요약 열람(7일) 퍼널을 저장했습니다. 시험 유입 기본 제외와 해석 설명을 반영했습니다. 내부 사용자 cohort는 0명으로 별도 계정을 추측해 제외하지 않았습니다.

단위 2753개·E2E149개·타입·린트·빌드 통과, codex 2회차 추가 결함 없음. 운영 웹 배포와 실제 GA 전환 수신 검증은 남았습니다. 서버 신호는 <issue id="8216bb43-310a-42e8-ac59-c377cc743cb3" label="APP-1249" href="https://linear.app/minswon/issue/APP-1249/광고-전환을-정확히-셀-수-있도록-서버가-신규-가입과-첫-녹음을-확정해-알려주지-않습니다" />에서 별도로 완료했으며 웹 작업이 그 변경을 소비합니다.
```

### Linear 댓글 원문

#### 댓글 eafeb9b2-80d8-4827-bb9a-1278a9293970

```json
{
  "id": "eafeb9b2-80d8-4827-bb9a-1278a9293970",
  "attachments": [],
  "createdAt": "2026-10-19T02:21:50.244Z",
  "updatedAt": "2026-10-19T02:22:19.947Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ dev 반영 완료

머지: https://github.com/team-minswon/heymoa-web/commit/5d90538a9196170c9657b5789537a14f999d4a42

**된 것**
- 신규 가입 URL 표식 소비→GA sign_up, 서버 firstRecording→GA first_recording을 추가했습니다. GA 초기화 지연 대기열과 거부 시 삭제, 확인된 테스트 워크스페이스 제외를 적용했습니다.
- summary_viewed는 생성 완료된 요약이 표시될 때만 보냅니다. 빈 탭·같은 열람 중 조회 갱신은 제외합니다. 계약 미러·생성 모델·목도 갱신했습니다.
- 전체 단위 235파일/2753개, E2E 149개, 타입·린트·빌드를 통과했습니다. GA 형식 수정 후 관련 97개와 타입·린트·빌드도 재통과했습니다. codex 2회차는 추가 결함이 없었습니다.
- GA 탐색/라이브러리 보고서와 PostHog 마케팅 대시보드 활성화 퍼널을 저장했습니다. 시험 유입 기본 제외 및 지표 해석 설명을 반영했습니다. APP-1249 서버 PR #488의 머지와 이슈 완료 상태도 확인했습니다.

**안 된 것**
- 웹 main 승격·운영 배포는 하지 않았습니다. 웹 운영 배포 후 실제 신규 가입·첫 세션 GA 수신을 확인해야 합니다. Preview 자동 배포는 재개하지 않았습니다.
- 내부 사용자 cohort는 0명입니다. 계정 목록을 추측해 일반 사용자를 제외하지 않았으며 기존 가입자는 신규 가입 퍼널 분모에 포함되지 않습니다.
- 분석·검색 정본 문서는 docs 전용 워크트리에 수정 초안으로 남겼습니다. docs 커밋·push는 하지 않았습니다.

**설계와 달라진 것**
- GA 첫 녹음은 서버 세션 생성, PostHog 녹음은 연결 성공이라는 차이를 명시했습니다. 서버 판정의 정확히 한 번이 GA 전달 보장을 뜻하지는 않습니다.
```

#### 댓글 295228b5-c096-496b-b6f3-6cebe6ee15d7

```json
{
  "id": "295228b5-c096-496b-b6f3-6cebe6ee15d7",
  "attachments": [],
  "createdAt": "2026-10-19T02:17:35.837Z",
  "updatedAt": "2026-10-19T02:20:06.493Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
④ 검증 우회 및 리뷰

- GA `first_recording`은 APP-1249의 세션 생성 응답을 받는 즉시 보냅니다. 서버 표식이 생성 때 소비되므로 마이크 연결 성공까지 미루면 연결 실패 시 전환이 사라집니다. PostHog `recording_started`는 기존대로 연결 성공 기준입니다.
- E2E 1차 147/149 → 전체 재검증 149/149 통과입니다. 화자 연결은 병렬 실행 시 타임아웃이었고, JSON-LD 검증은 MockProvider가 초기 HTML 본문을 비우는 환경과 충돌했습니다. 제품 코드는 그대로 두고 해당 검증만 준비된 브라우저 DOM을 보도록 고쳤습니다. 운영 방식 로컬 빌드 서버에서도 다운로드·약관·개인정보의 JSON-LD HTML을 별도로 확인했습니다.
- 호스트 Node의 실험적 localStorage 때문에 단위 테스트는 `NODE_OPTIONS=--no-experimental-webstorage`로 실행합니다. 전체 235파일·2753개 통과입니다.
- codex 리뷰 1회차: gtag 기본 함수의 일반 배열 명령을 Google 표준 arguments 객체로 고쳤습니다. spy 없이 실제 dataLayer 항목 형식을 검증하는 테스트를 보강했고 관련 97개 테스트를 통과했습니다. 2회차 리뷰 예정입니다.
- PostHog에 가입→첫 녹음→분석 완료(summary=true)→요약 열람(7일) 퍼널 및 확인된 시험 유입 기본 제외를 반영했습니다. 내부 사용자 cohort는 0명이며 팀원 계정을 추측해 제외하지 않았습니다. GA 탐색과 보고서도 저장했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1250",
  "uuid": "cfec0ab4-10de-4fb9-831a-5562b1cac513",
  "title": "광고 전환으로 쓸 신규 가입과 첫 녹음을 GA4 가 구분해 받지 못합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1250/광고-전환으로-쓸-신규-가입과-첫-녹음을-ga4-가-구분해-받지-못합니다",
  "gitBranchName": "feature/app-1250-광고-전환으로-쓸-신규-가입과-첫",
  "createdAt": "2026-10-19T01:44:52.572Z",
  "updatedAt": "2026-10-19T07:50:37.832Z",
  "archivedAt": null,
  "completedAt": "2026-10-19T02:21:48.671Z",
  "startedAt": "2026-10-19T01:44:52.616Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "eddefc44-5722-4c4e-92ef-f9dd1698d8ad",
      "title": "[APP-1250] 분석 이벤트와 마케팅 퍼널 운영 기준을 정리했습니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/231"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-19T01:44:52.572Z",
      "endedAt": "2026-10-19T02:21:48.688Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-19T02:21:48.688Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1258",
        "title": "운영 가입·첫 녹음 전환과 중복 제외 검증"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1249",
        "title": "광고 전환을 정확히 셀 수 있도록 서버가 신규 가입과 첫 녹음을 확정해 알려주지 않습니다"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1256",
        "title": "Meta 전환용 가입·최초 녹음 신호가 PostHog에 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
