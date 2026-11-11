# APP-1491 — PostHog 이벤트 전송의 자체 도메인 프록시 연결

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1491/posthog-이벤트-전송의-자체-도메인-프록시-연결)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

웹 SDK가 PostHog의 수집 도메인으로 직접 전송하고 있어 광고 차단 기능에 의해 요청이 막힐 수 있습니다. 관리형 프록시와 Cloudflare의 DNS 연결을 사용해 자체 도메인으로 전송하되, 현재 배너만으로 실제 누락률을 단정하지 않습니다.

## 하는 것

- [X] 관리형 프록시와 DNS·TLS 연결을 검증합니다.
- [X] heymoa-web의 SDK 수집 주소와 관리 화면 주소를 분리합니다.
- [X] 분석 거부, 익명 ID 연결, 속성 필터와 수집 제한을 유지합니다.

## 안 하는 것

* 서버 이벤트·새 추적 이벤트·자동 수집·세션 녹화는 변경하지 않습니다.
* 기존 누락 데이터를 복구하거나 실제 누락률을 추정하지 않습니다.

## 완료 기준

- [X] 초기화·수집 거부 회귀 테스트와 저장소 필수 검증을 통과합니다.
- [X] 자체 도메인의 TLS·수집 응답을 확인하고 운영 반영 여부를 기록합니다.

우선순위는 실제 누락률이 아직 측정되지 않았고 서비스 기능은 유지되므로 Medium으로 지정합니다.
```

### Linear 댓글 원문

#### 댓글 590fa3d1-956a-4a50-bcad-32c728ac59aa

```json
{
  "id": "590fa3d1-956a-4a50-bcad-32c728ac59aa",
  "attachments": [],
  "createdAt": "2026-11-03T07:48:39.435Z",
  "updatedAt": "2026-11-03T07:53:35.301Z",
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
머지·운영 배포: https://github.com/team-minswon/heymoa-web/commit/77243610681103b0221164a1dc6db76b2ec852f6
Vercel: https://vercel.com/minswon/heymoa-web/9NbGSAo9JY2QoKf6KH9AdzwVkyTC — READY, heymoa.app 반영

**된 것**
- t.heymoa.app 관리형 프록시 Live, Cloudflare DNS-only CNAME과 TLS 확인.
- 배포된 실제 웹의 https://t.heymoa.app/e/ 전송에서 HTTP 200 확인.
- 검증 방문의 utm_content=app1491_proxy_20261103 페이지뷰 3건이 HeyMoa 프로젝트 659761에 수신된 것을 조회로 대조했습니다. 가입·결제 이벤트는 만들지 않았습니다.
- 수집 거부·URL 쿼리 제거·익명 ID 연결·자동 수집 제한을 유지했습니다.
- 단위 3,385개, lint·타입 검사·빌드 통과. 전체 E2E의 병렬 실패 8건이 포함된 7개 파일은 단일 작업자로 129개 통과·1개 제외를 확인했습니다.

**안 된 것**
- 실제 누락률 측정과 과거 누락 이벤트 복구는 범위에 포함하지 않았습니다.

**설계와 달라진 것**
- SDK 연결 방식은 같습니다. 관리형 워크트리 도구의 하위 저장소 경로 제한은 저장소 기본 Git 워크트리로 격리해 진행했습니다.

병렬에서만 실패한 위치: agent-panel.spec.ts:132, notification-modal.spec.ts:281, smoke.spec.ts:223, synthetic-ledger-rail.spec.ts:93, term-dictionary.spec.ts:10, timeline-follow.spec.ts:4·60, transition-geometry.spec.ts:43.
```

#### 댓글 2c8e211d-b72c-4712-aa49-247102e04ec4

```json
{
  "id": "2c8e211d-b72c-4712-aa49-247102e04ec4",
  "attachments": [],
  "createdAt": "2026-11-03T07:13:52.658Z",
  "updatedAt": "2026-11-03T07:13:52.631Z",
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
관리형 프록시 `t.heymoa.app`과 Cloudflare의 DNS-only CNAME을 생성했고, DNS 조회 및 PostHog의 Live 상태를 확인했습니다. 배너는 일반 안내이며 실제 누락률은 아직 측정하지 않았습니다.

웹 코드 변경 전 관리형 워크트리를 만들려 했으나 Codex의 작업공간 도구가 현재 프로젝트 루트(`/Users/kms/Desktop/heymoa`) 아래의 별도 저장소(`heymoa-web`)를 sourceRoot로 허용하지 않아 생성하지 못했습니다. 다른 작업의 워크트리는 변경하지 않았습니다.
웹 SDK의 api_host·ui_host 변경, 저장소 검증 및 운영 배포는 남아 있습니다. 코드 수정 없이 Todo로 되돌려 실제 완료 상태와 구분합니다.
```

#### 댓글 99e70c00-e20a-41a8-95a7-f45205c1e73c

```json
{
  "id": "99e70c00-e20a-41a8-95a7-f45205c1e73c",
  "attachments": [],
  "createdAt": "2026-11-03T07:12:20.435Z",
  "updatedAt": "2026-11-03T07:12:20.411Z",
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
웹 SDK의 기존 초기화·거부·익명 ID 연결 테스트부터 확인하겠습니다.
PostHog 관리형 프록시와 Cloudflare CNAME은 생성했으며, TLS와 수집 경로를 확인한 뒤 SDK 주소를 연결하겠습니다.
자동 수집·세션 녹화 등 현재 개인정보 보호 설정은 유지하고 저장소의 필수 검증을 실행하겠습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1491",
  "uuid": "bbcd64b1-b42a-423f-b1e9-74d369b673ce",
  "title": "PostHog 이벤트 전송의 자체 도메인 프록시 연결",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1491/posthog-이벤트-전송의-자체-도메인-프록시-연결",
  "gitBranchName": "feature/app-1491-posthog-이벤트-전송의-자체-도메인",
  "createdAt": "2026-11-03T07:11:29.278Z",
  "updatedAt": "2026-11-03T14:10:49.625Z",
  "archivedAt": null,
  "completedAt": "2026-11-03T07:48:42.253Z",
  "startedAt": "2026-11-03T07:11:39.040Z",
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
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-03T07:11:29.278Z",
      "endedAt": "2026-11-03T07:11:39.040Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-03T07:11:39.040Z",
      "endedAt": "2026-11-03T07:13:54.177Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-03T07:13:54.177Z",
      "endedAt": "2026-11-03T07:35:04.388Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-03T07:35:04.388Z",
      "endedAt": "2026-11-03T07:48:42.281Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-03T07:48:42.281Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
