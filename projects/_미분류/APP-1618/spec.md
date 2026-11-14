# APP-1618 — 계약 문서가 실제와 어긋남 — 연결 티켓 빠진 STOMP 미러, 이벤트 스트림 계약 없음, 문의·운영자 오류 응답 누락, 절차 문서 불일치

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1618/계약-문서가-실제와-어긋남-연결-티켓-빠진-stomp-미러-이벤트-스트림-계약-없음-문의운영자-오류-응답-누락-절차-문서)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

2026-11-14 계약 전체 점검(REST·실시간·docs 안내, 보고 `결제-기능-추가/조사/자료/계약-점검-*-2026-11-14.md`)에서 동작은 맞지만 계약 문서가 거짓이거나 빠진 곳이 나왔습니다. server·docs 쪽 문서만 고칩니다(런타임 코드 변화 없음).

## 하는 것

- [ ] server `asyncapi.yml`: 연결 티켓(<issue id="1d698ee9-eb33-4b2e-8781-c5bd4c993728" label="APP-1546" href="https://linear.app/minswon/issue/APP-1546/실시간-소켓-연결-티켓-발급과-핸드셰이크-검사" />) 반영에 맞춰 `info.version` 을 올리고, 없어진 `chat.lock`·공유 챗 문장과 `STT_CONNECTION_FAILED` 설명을 실제에 맞춤. `realtime/.../asyncapi/AGENTS.md` 의 24 kHz·48,000 byte 를 16 kHz·32,000 byte 로.
- [ ] REST 문서 시험: `POST /v1/feedbacks` 의 429 `FEEDBACK_RATE_LIMITED`·400, `/v1/admin/**` 세 경로의 비운영자 404 `NOT_FOUND`, 답변 등록의 404 `FEEDBACK_NOT_FOUND`·400. `allowedActions[]`·`rejected[].reason` 의 값 목록을 enum 으로.
- [ ] docs 합본 `asyncapi-web-server.yml`: STOMP 구간을 server 원본에서 다시 복사(티켓 인증 포함), `noteSubscriptionFeedback` 의 servers 누락, 사용자 이벤트 스트림 `GET /v1/events` 채널 추가(지금 계약이 어디에도 없음).
- [ ] docs `contracts/README.md`·`openapi3-ai.yml` 머리말·`server-web.md`·`common-conventions.md`: 상태 표(STOMP 🟢 거짓, web asyncapi 사본 행 없음, 미결 8 해소, 갱신 순서, asyncapi-server-ai 수치, SHA), 인증 문장(STOMP 는 티켓), 깨진 경로.
- [ ] server `pr-flow`: 미러 순서·`/internal` 3경로 숫자·STOMP 구간 범위·docs PR 절차 문장, 그리고 `clean openapi3` 뒤 docs 미러와 `diff` 하는 확인 한 줄.

## 안 하는 것

* STOMP 구간을 합본에서 떼어 별도 파일로 두기(파일 구조 변경, 별도 결정)
* 스키마 이름 통합(`StartTranscriptionSessionResponse`/`TranscriptionSessionResponse` 등), 요청 DTO nullable 정책, 안 쓰는 operation 정리
* ai 쪽 계약 내용 대조

## 완료 기준

- [ ] `./gradlew build`·`clean openapi3` 통과, 경로 수 기록, asyncapi 검증 통과
- [ ] docs 미러·합본·README 가 server 와 일치, web 사본 갱신

---

* 사용자 2026-11-14 「heymoa/docs랑 heymoa-server web 의 계약들 전체 점검하고 검토 개선해봐」「하고 쭉 배포까지 ㄱㄱ」
```

### Linear 댓글 원문

#### 댓글 d36cbfc9-835b-4bf2-81c7-d665c74b0fd3

```json
{
  "id": "d36cbfc9-835b-4bf2-81c7-d665c74b0fd3",
  "attachments": [],
  "createdAt": "2026-11-14T09:15:28.040Z",
  "updatedAt": "2026-11-14T09:15:27.944Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: server [team-minswon/heymoa-server#572](https://github.com/team-minswon/heymoa-server/pull/572) → dev `dbda1b97`, docs [team-minswon/docs#332](https://github.com/team-minswon/docs/pull/332) `28eb61e4`, web `5ce99cc8`(origin/main)

**된 것**
- server `asyncapi.yml` 3.4.0(티켓 뒤 버전, 없어진 chat.lock 문장, STT_CONNECTION_FAILED 설명), 검증 안내 16 kHz. asyncapi 검증 오류 0.
- REST 문서 시험: 문의 접수 429·400, 운영자 경로 셋의 404·400, 답변 등록 404 `FEEDBACK_NOT_FOUND`. `allowedActions[]`·`rejected[].reason` 이 enum 으로 실림(배열 원소 enum 지원 `itemEnumValues` 추가). 177경로 그대로.
- docs: 미러 교체, 합본 5.1.0(STOMP 구간 재복사·티켓 인증·사용자 이벤트 스트림 `GET /v1/events` 채널 신설·servers 보완), README 상태 표·미결·갱신 순서, 인증 문장·깨진 경로.
- pr-flow: 절차 문장 정정, `clean openapi3` 뒤 docs 미러와 diff 하는 명령(워크트리에서도 동작 확인 — 병합 뒤 바이트 같음).
- web 사본 두 개(openapi3·asyncapi)를 새 미러로 갱신. web 게이트·e2e 312·11·27건 통과.

**안 된 것**
- 런타임 코드 변화가 없어 서버 배포는 하지 않았습니다.
- STOMP 구간을 합본에서 떼기, 스키마 이름 통합, 요청 DTO nullable 정책, 안 쓰는 operation 정리는 결정이 필요해 남겼습니다.
- `/v1/events` 이벤트를 자동으로 검증하는 시험은 없습니다(docs README 미결 5).

**설계와 달라진 것**
- pr-flow 에 「WebSocket 계약을 바꾸면 `info.version` 을 올린다」 한 줄을 더했습니다(미러 누락이 4일 안 걸린 원인).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1618",
  "uuid": "14353045-717d-495c-baff-e3ec504c32cb",
  "title": "계약 문서가 실제와 어긋남 — 연결 티켓 빠진 STOMP 미러, 이벤트 스트림 계약 없음, 문의·운영자 오류 응답 누락, 절차 문서 불일치",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1618/계약-문서가-실제와-어긋남-연결-티켓-빠진-stomp-미러-이벤트-스트림-계약-없음-문의운영자-오류-응답-누락-절차-문서",
  "gitBranchName": "feature/app-1618-계약-문서가-실제와-어긋남-연결-티켓",
  "createdAt": "2026-11-14T08:49:07.658Z",
  "updatedAt": "2026-11-14T12:01:40.020Z",
  "archivedAt": null,
  "completedAt": "2026-11-14T09:07:21.997Z",
  "startedAt": "2026-11-14T08:49:07.877Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "97be46d3-b4cb-493a-a1e1-73ebb12b5871",
      "title": "[APP-1618] 계약 문서를 실제에 맞춤 — asyncapi 버전·설명, 문의·운영자 오류 응답, 미러 절차",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/572"
    },
    {
      "id": "c0b3aec1-e9e8-4496-b55d-3c1129ac2104",
      "title": "[APP-1618] 계약 미러·합본·안내를 실제에 맞춤",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/332"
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
      "startedAt": "2026-11-14T08:49:07.658Z",
      "endedAt": "2026-11-14T09:07:22.015Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-14T09:07:22.015Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1620",
        "title": "계약 점검 후속 — STOMP 계약을 합본에서 분리, 같은 모양 스키마 통합, 안 쓰는 공개 API 3개 삭제"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1618",
  "uuid": "14353045-717d-495c-baff-e3ec504c32cb",
  "title": "계약 문서가 실제와 어긋남 — 연결 티켓 빠진 STOMP 미러, 이벤트 스트림 계약 없음, 문의·운영자 오류 응답 누락, 절차 문서 불일치",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-14T08:49:07.658Z",
  "updatedAt": "2026-11-14T12:01:40.020Z",
  "url": "https://linear.app/minswon/issue/APP-1618/계약-문서가-실제와-어긋남-연결-티켓-빠진-stomp-미러-이벤트-스트림-계약-없음-문의운영자-오류-응답-누락-절차-문서"
}
```
