# APP-1554 — 데스크톱 업데이트 분석 이벤트와 수신 검증

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1554/데스크톱-업데이트-분석-이벤트와-수신-검증)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

데스크톱 업데이트는 설정 메뉴 진입만 계측하고 자동 업데이트 선택·확인·다운로드·재시작·구버전 안내 동작은 분석할 수 없습니다. heymoa-web에서 기존 분석 동의와 개인정보 제한을 유지하며 누락 이벤트를 보완합니다.

## 하는 것

- [X] 설정 행동과 업데이트 상태 전이, 구버전 안내 노출·설치 파일 클릭을 계측합니다.
- [X] 진행률/하트비트로 이벤트가 반복되지 않게 하고 실패·재시작 차단을 구분합니다.
- [X] 테스트·운영 배포 후 QA 식별자로 실제 제품 경로를 실행하고 PostHog 수신을 확인합니다.

## 안 하는 것

* 데스크톱 바이너리 변경·강제 설치, 개인 정보와 원시 예외 메시지 수집

## 완료 기준

- [X] 관련 단위·브라우저 검사와 전체 머지 검사를 통과합니다.
- [X] 운영 배포 SHA와 실제 PostHog 이벤트 수신 증거를 기록합니다.

사용자 요청 계측 개선이므로 Medium으로 지정합니다.
```

### Linear 댓글 원문

#### 댓글 7ae323b2-c5a4-443f-9bd7-7dfce15817f8

```json
{
  "id": "7ae323b2-c5a4-443f-9bd7-7dfce15817f8",
  "attachments": [],
  "createdAt": "2026-11-11T06:20:02.417Z",
  "updatedAt": "2026-11-11T06:20:02.365Z",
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
완료: [7390425f](https://github.com/team-minswon/heymoa-web/commit/7390425fb579e3a33cd03855f65d16a0140aa6af), [a93aec0e](https://github.com/team-minswon/heymoa-web/commit/a93aec0e98866c88c287003cc9e1d6a302356be5)를 main에 배포했습니다. 최종 deployment dpl_BhUmFJREV6s7SbeP55MLTAPZKEsC는 READY이고 heymoa.app alias도 이 배포를 가리킵니다.

된 것
- 자동 업데이트 변경·확인 클릭·상태 전이·요청 실패·재시작 요청·재시작 차단·구버전 안내 노출·설치 파일 클릭의 8종을 공용 track()으로 보냅니다. 분석 거부·테스트 워크스페이스 제외를 유지하고 개인정보·원시 오류 메시지는 보내지 않습니다.
- 설정을 닫아도 전역 구독이 상태 전이를 관찰하며, 진행률·heartbeat는 중복 집계하지 않습니다. 초기 snapshot은 initial=true로 구분합니다. 재시작 직전 이벤트는 즉시 beacon으로 보내고, 차단은 source=state/request로 구분합니다.
- 최종 QA distinct_id=app1554-1794377924601, 2026-11-11 15:18:47~48 KST의 업데이트 이벤트 15건(8종)을 실제 PostHog 659761에서 조회했습니다. qa_run·is_qa=true, 상태 checking/downloading/ready/installing/error와 두 차단 source가 모두 확인됐습니다.
- [실제 요청 거부 이벤트](https://us.posthog.com/project/659761/events/01a1c942-4c95-7770-99aa-941d2c159c0e/2026-11-11T06%3A18%3A47.949Z)
- 단위3645개·타입·lint(기존2경고)·production build·인증11·OAuth27 통과했습니다. 전체 화면301건 중 알림 파일257/289 병렬 실패는 파일 단독19개 통과로 기록했습니다. 최신 앱 대역을 보완한 legacy 검사도 통과했습니다.

검증 범위와 제한
- 실제 배포 UI를 격리 브라우저에서 클릭했고 API/네이티브 bridge는 QA 대역을 사용했습니다. SDK가 자동화 세션을 봇으로 제외하므로 QA 문서 인스턴스에서만 opt_out_useragent_filter=true를 사용했습니다. 운영 SDK·프로젝트 필터는 변경하지 않았습니다.
- 실제 고객 데이터와 설치 앱은 변경하지 않았고 네이티브 설치·재시작을 다시 실행하지 않았습니다. 이번 변경은 웹 계측이며 0.1.4 바이너리를 교체할 필요가 없습니다.
- 배포 로그의 15:18:46/48 AuthRefreshError 두 건은 위 QA의 합성 인증 쿠키로 서버 렌더에 접근한 요청과 정확히 대응합니다. 이를 실제 사용자 장애 또는 새 업데이트 실패로 보고하지 않습니다.
```

#### 댓글 aedc1b59-030c-471f-9b19-7944766f68cf

```json
{
  "id": "aedc1b59-030c-471f-9b19-7944766f68cf",
  "attachments": [],
  "createdAt": "2026-11-11T06:17:55.807Z",
  "updatedAt": "2026-11-11T06:17:55.784Z",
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
첫 운영 배포 7390425f에서 8종 새 이벤트의 실제 PostHog 수신을 확인했습니다. QA distinct_id는 app1554-1794377727870이며 2026-11-11 15:15 KST에 사용자 행동을 통해 발생한 13건의 업데이트 이벤트가 조회됩니다. qa_run과 is_qa=true도 확인했습니다.

수신 검사에서 Playwright QA 브라우저가 SDK 봇 필터에 제외되는 것을 확인해 QA 문서의 SDK 인스턴스에서만 opt_out_useragent_filter=true로 바꿨습니다. 운영 설정·프로젝트 필터는 변경하지 않았습니다. 배포한 제품 UI를 사용하고 API 응답과 네이티브 bridge만 QA 대역으로 격리했습니다. 실제 고객 데이터·설치 상태는 변경하지 않았습니다.

재시작 버튼 활성화 후 네이티브가 거부하는 경우의 계측도 a93aec0e로 보완했습니다. 상태에 따른 비활성화(source=state)와 실제 요청 거부(source=request)를 구분합니다. 단위 3645개, 타입·lint·빌드, 인증11·OAuth27 통과. 최종 전체 화면 검사의 알림 파일 :257/:289 병렬 실패는 코드 변경 없이 파일 단독19개 통과했으며 기존 기록과 같습니다. 최종 배포와 요청 거부 source의 실제 수신을 확인 중입니다.
```

#### 댓글 47649db8-26c9-4944-b0ca-ee32ed83a7f7

```json
{
  "id": "47649db8-26c9-4944-b0ca-ee32ed83a7f7",
  "attachments": [],
  "createdAt": "2026-11-11T06:06:44.813Z",
  "updatedAt": "2026-11-11T06:08:41.327Z",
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
전체 화면 검사 301개 중 최신 앱 대역 검사와 notification-modal.spec.ts:289가 실패했습니다. 최신 앱 대역은 새 전역 상태 구독에서 사용하는 getUpdateState Promise·구독 해제 반환값이 빠져 있어 실제 bridge 계약에 맞췄습니다. 두 파일을 --workers=1로 재실행해 24개 모두 통과했습니다. 알림 파일은 코드 변경 없이 단독 통과해 저장소 기준에 따라 병렬 실행 흔들림으로 기록합니다. 인증 11개·OAuth 27개와 최종 빌드·타입 검사도 통과했습니다.
```

#### 댓글 b6997c0f-18c5-4a53-87fa-97d6b8c3f0bc

```json
{
  "id": "b6997c0f-18c5-4a53-87fa-97d6b8c3f0bc",
  "attachments": [],
  "createdAt": "2026-11-11T05:59:39.993Z",
  "updatedAt": "2026-11-11T05:59:39.955Z",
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
기존 업데이트 작업용 워크트리를 최신 dev 기준 브랜치로 재사용합니다. 공용 track()의 동의·테스트 사용자 제외 정책을 유지하며, 설정 행동·상태 전이·구버전 안내를 계측합니다. 진행률/heartbeat 중복과 원시 오류 메시지 유출을 검사하고, 배포한 제품 화면에서 QA bridge를 사용해 발생시킨 이벤트를 실제 PostHog에서 조회하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1554",
  "uuid": "a49db2d2-a8f8-4c48-8d8c-969c504f0b38",
  "title": "데스크톱 업데이트 분석 이벤트와 수신 검증",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1554/데스크톱-업데이트-분석-이벤트와-수신-검증",
  "gitBranchName": "feature/app-1554-데스크톱-업데이트-분석-이벤트와-수신",
  "createdAt": "2026-11-11T05:59:19.245Z",
  "updatedAt": "2026-11-11T07:49:14.909Z",
  "archivedAt": null,
  "completedAt": "2026-11-11T06:08:40.294Z",
  "startedAt": "2026-11-11T05:59:19.305Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-11T05:59:19.245Z",
      "endedAt": "2026-11-11T06:08:40.313Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-11T06:08:40.313Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1553",
        "title": "구버전 데스크톱 앱의 업데이트 안내"
      },
      {
        "id": "APP-1551",
        "title": "데스크톱 앱 업데이트 설정과 녹음 보호 설치"
      },
      {
        "id": "APP-1567",
        "title": "데스크톱 회의 팝업 고정·이동·투명도와 업데이트 안내 개선"
      }
    ],
    "duplicateOf": null
  }
}
```
