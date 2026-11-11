# APP-1549 — 웹 테스트 전수 점검과 중복·불안정 검사 정리

갱신: 2026-11-11

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1549/웹-테스트-전수-점검과-중복불안정-검사-정리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

웹 배포 전 검증에서 화면이 정상인데 네트워크 유휴·고정 시간·정확한 픽셀값 대기로 실패하는 브라우저 테스트가 반복됩니다. 단위·컴포넌트·브라우저 검사가 중복되거나 구현 문구에 결합된 부분까지 점검해, 실제 회귀를 잡는 신뢰할 수 있는 검증으로 정리합니다.

## 하는 것

- [X] 웹 테스트·설정·실행 절차 전체를 분류하고 중복·소스 문자열 검사·고정 대기·환경 의존을 점검합니다.
- [X] 실제 동작 확인을 유지하면서 불필요한 검사를 제거·통합하고 불안정한 준비·대기·격리 방식을 수정합니다.
- [X] 실패 기록과 변경 전후 검사 수·실행 결과를 남기고 로컬 통합 후 main 푸시를 완료합니다.

## 안 하는 것

* 운영 인증·결제·녹음 등의 회귀 검증을 단순히 통과시키기 위해 끄거나, 실패를 일괄 skip·retry로 숨기지 않습니다.
* 서버·AI 저장소와 새 제품 기능은 변경하지 않습니다. 검증 중 재현한 이미지 확대 창의 포커스 복원 스크롤 버그는 공통 컴포넌트에서 수정했습니다.

## 완료 기준

- [X] 동일 사용자 흐름을 겹쳐 검사하는 부분의 유지·제거 근거를 확인할 수 있습니다.
- [X] 반복 실패 지점을 조건 기반 대기와 독립된 목 환경으로 검증하며 전체 필수 게이트를 통과합니다.
- [X] 배포 전 확인 명령과 생성 산출물 제외가 서로 충돌하지 않습니다.

사용자 요청에 따른 검증 신뢰도 개선으로 우선순위 Medium입니다.
```

### Linear 댓글 원문

#### 댓글 b5a7d08f-e4e6-436b-83cf-93cd73ee7de7

```json
{
  "id": "b5a7d08f-e4e6-436b-83cf-93cd73ee7de7",
  "attachments": [],
  "createdAt": "2026-11-10T23:41:21.981Z",
  "updatedAt": "2026-11-10T23:41:21.889Z",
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
원격 반영 완료: origin/main = d418b271cbe33bddb5d7d8288b54a140ad7d062b. APP-1548 세션 리플레이·공고와 APP-1549 검증 정리를 함께 올렸고 dev 브랜치는 push하지 않았습니다. 원격 main 해시와 로컬 dev의 일치를 확인했습니다. Vercel 운영 배포 완료·실제 Replay 수신은 확인하지 않았으며, 녹화는 11/18 이후 새 버전 명시 동의 조건을 그대로 유지합니다.
```

#### 댓글 fe3eb62d-9f95-474e-87e6-d1db759937a5

```json
{
  "id": "fe3eb62d-9f95-474e-87e6-d1db759937a5",
  "attachments": [],
  "createdAt": "2026-11-10T23:40:53.161Z",
  "updatedAt": "2026-11-10T23:40:53.138Z",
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
④ 검증 완료

단위·컴포넌트 297파일 3,628개 통과. 브라우저 전체는 기본 화면 294개 + 세션·브라우저 왕복 11개 + OAuth·동의·갱신 27개 = 332개 통과했습니다. retries=0, skip 추가 없이 통과했습니다. lint 오류 0·기존 경고 2개, typecheck·일반 production build·git diff --check도 통과했습니다.

실패 원인은 networkidle·HMR·준비 전 키보드 입력·임의 지연으로 스켈레톤 측정·배포 번들 파일명 가정·정상 RSC prefetch 집계로 구분했습니다. 소스 텍스트/필드 목록 고정과 랜덤 캔버스 픽셀 검사는 정리하되 실제 인증·계약·녹음 실패 경계와 PDF 바이트 동일성은 유지했습니다. 가이드 이미지 확대 창의 포커스 복원 시 스크롤 이동은 실제 제품 버그여서 공통 컴포넌트에서 고쳤습니다.

⑤ 로컬 dev squash 완료: d418b271. 검증한 feature 트리와 dev 트리가 같습니다. 아직 이 댓글 시점에는 원격 push·운영 배포 전입니다. 실서버·Electron 기동·운영 Replay 실제 수신 검증은 이번 범위에서 수행하지 않았습니다.
```

#### 댓글 28e7eb6e-4119-4a89-926e-b6e465fb9532

```json
{
  "id": "28e7eb6e-4119-4a89-926e-b6e465fb9532",
  "attachments": [],
  "createdAt": "2026-11-10T23:31:36.780Z",
  "updatedAt": "2026-11-10T23:31:36.733Z",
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
③ 실제 재현 중 테스트 오탐과 제품 결함을 구분했습니다.
- 긴 가이드 이미지 확대 창을 닫으면 기본 포커스 복귀가 문서를 약 220px 이동시키는 실제 결함이 있었습니다. 기존 기하 검사는 유지하고 HelpZoomDialog에서 preventScroll로 포커스를 복귀하도록 수정합니다.
- 정상 prefetch를 RSC 내비게이션으로 세던 검사와 번들러가 바꾸는 PDF 워커 파일명에 의존하던 검사는 각각 현재 경로 내비게이션·실제 worker 이벤트와 결과 PDF 바이트를 검증하도록 바꿉니다.
- 가이드 본문을 한 테스트에서 전부 그리는 중복 검사는 제거하고 실제 페이지 렌더는 페이지별 사례로 나눕니다. 데이터 계약·인증·녹음 검증은 유지합니다.
기능 추가나 실계정 동작 변경은 없습니다.
```

#### 댓글 d8d097d6-b862-4adb-956c-b413d0f0142f

```json
{
  "id": "d8d097d6-b862-4adb-956c-b413d0f0142f",
  "attachments": [],
  "createdAt": "2026-11-10T23:11:27.785Z",
  "updatedAt": "2026-11-10T23:11:27.738Z",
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
웹 전체 테스트 목록과 실행 설정을 먼저 분류하겠습니다. 현재 main 푸시 전 실행에서 반복된 networkidle 시간 초과와 병렬 실행 실패를 근거로, 중복·구현 문자열 검사·고정 시간·정확한 픽셀 단정을 점검합니다.
기존 정상 사용자 흐름과 인증·녹음·데이터 변경의 회귀 검증은 유지하고, 결과를 확인하는 조건으로 대기를 바꾸겠습니다. 이미 검증된 Replay 변경과 함께 dev 통합 후 main 푸시까지 진행합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1549",
  "uuid": "a04c2391-8d3c-4456-a1e5-316a2796fbee",
  "title": "웹 테스트 전수 점검과 중복·불안정 검사 정리",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1549/웹-테스트-전수-점검과-중복불안정-검사-정리",
  "gitBranchName": "feature/app-1549-웹-테스트-전수-점검과-중복불안정",
  "createdAt": "2026-11-10T23:11:00.405Z",
  "updatedAt": "2026-11-10T23:41:19.872Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T23:40:54.728Z",
  "startedAt": "2026-11-10T23:11:00.533Z",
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
      "startedAt": "2026-11-10T23:11:00.405Z",
      "endedAt": "2026-11-10T23:40:54.748Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T23:40:54.748Z",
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
        "id": "APP-1548",
        "title": "민감정보를 가린 PostHog 세션 리플레이 도입"
      }
    ],
    "duplicateOf": null
  }
}
```
