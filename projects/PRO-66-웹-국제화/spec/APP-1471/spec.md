# 관계 사건 라벨·사유의 회의 언어 반영

> 영어 회의의 실시간 관계 사건이 영어 라벨·사유로 원장에 남고, 한국어 회의는 지금과 같다.

- 이슈: [APP-1471](https://linear.app/minswon/issue/APP-1471)
- 프로젝트: [PRO-66 웹 국제화](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: [server–ai 경계](../../../../contracts/server-ai.md) · [server 계약](../../../../contracts/specs/openapi3-server.yml)의 `POST /internal/v1/notes/{noteId}/relation-events` · [APP-1298 설계](../APP-1298/spec.md)
- 읽은 문서: docs `origin/main @ 14f2f2b5`, heymoa-ai `origin/dev @ 86c9c1e68`

## 문제

영어 전체 파이프라인 실측(짝 스택 + OpenRouter, AMI ES2010·ES2003 영어 8회의)에서 영어 출력에 한글이 섞인 곳은 관계 사건의 `label`·`reason` 둘뿐이었다. 명제·요약·안건·채팅 답에는 한글이 없었다.

코드에서 확인한 원인이다. 경로는 `src/heymoa/` 기준이다.

| 자리 | 지금 |
|---|---|
| `application/services/live_link/relation_link.py`의 `_events` | 새 간선의 사유로 근거 관계는 고정 문자열 「결정의 이유」, 그 밖은 `RelationRule.label`을 넣는다 |
| `infrastructure/server/relation_ledger.py`의 `_to_body` | 모든 사건의 `label`에 `RelationRule.label`을 싣는다 |
| `infrastructure/policies/relations.yml` | `label`이 한국어 하나뿐이고, 영어 묶음도 같은 파일을 읽는다 |

웹은 이 값을 그리지 않는다. 검토 요약 API와 채팅 에이전트가 관계를 읽을 때 영어 사용자에게 보인다. 서버는 `label`이 비어 있지 않으면 받는다.

## 설계

APP-1298의 영어 코드 문구 방식을 따른다. 한국어 기본은 지금 자리(`relations.yml`)에 두고, 영어는 `infrastructure/policies/phrases/en.yml`의 `code/` 키로 둔다. 영어 묶음을 읽을 때 관계 정책의 라벨을 그 문구로 바꾼다. 채팅 진행 줄(`ProgressLines`)을 영어 묶음에서 바꾸는 것과 같은 자리다. 필수 키는 `code_texts`가 관계 칸 이름마다 요구하므로, 빠지면 기동이 막힌다.

근거 관계의 사유 「결정의 이유」는 라벨과 다른 문자열로 유지하고, 같은 방식으로 언어별로 고른다. 사유는 표시 문자열이기만 한 것이 아니다. 사람이 기각한 관계를 다시 제안하지 않는 판정(`application/services/relations/lifecycle.py`의 `rejected_evidence`)이 관계와 사유 쌍으로 막는다. 그래서 한국어 사유를 바꾸면 배포 시점에 열려 있던 회의에서 이미 기각된 근거 관계가 다시 제안될 수 있다. 한국어 사유는 그대로 둔다. 특례 문자열은 코드 상수에서 관계 정책의 선택 칸으로 옮기고, 영어 묶음이 라벨과 함께 바꾼다.

언어는 노트 snapshot의 `language`에서 온다. 관계 걸음은 `_events`에서 이미 snapshot을 읽으므로 새로 읽지 않는다. 관계 걸음과 원장 어댑터는 언어별 관계 정책을 받아 그 노트 언어의 것으로 사유와 라벨을 고른다. 판정·후보·반응 규칙은 언어와 무관하고 두 묶음이 같은 값이다.

```mermaid
flowchart LR
    S[노트 snapshot 언어] --> L[관계 걸음 _events]
    P[언어별 관계 정책] --> L
    L -->|사유 = 그 언어 라벨| R[원장 어댑터]
    P --> R
    R -->|label = 그 언어 라벨| V[서버 관계 사건]
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `relations.yml`의 `label`을 언어별 사전(`ko`·`en`)으로 | 영어 문구가 `en.yml`과 정책 파일 두 곳으로 갈린다. APP-1298이 영어 문구를 `en.yml` 한 파일로 모았다 |
| 사건 VO에 라벨을 싣고 원장이 그대로 보냄 | 끝점 변화 반응(lifecycle)이 만드는 사건에도 라벨을 채워야 하고, 원장 이력과의 같음 비교에 라벨이 끼어든다 |
| 서버가 종류 코드로 라벨을 번역 | 서버가 라벨을 해석하지 않는 지금 계약을 바꾼다. 결함은 AI가 보내는 값이다 |
| 사유를 비우고 라벨만 보냄 | 사유는 채팅 에이전트가 읽는 정보이고 기각 판정의 키다. 한국어 회의의 동작이 바뀐다 |
| 근거 관계 특례를 없애고 사유를 라벨로 통일 | 기각 판정이 관계와 사유 쌍으로 막아, 배포 시점에 열린 회의의 기각된 관계가 다시 제안된다. 구현 중 단위 테스트가 잡았다 |

## 범위 밖

- 회의 뒤 프로젝트 관계의 라벨(`domain/value_objects/project_relation.py`의 「대체」·「공존」 등). 같은 결함일 수 있으나 이번 실측에서 프로젝트 관계가 0건이라 보이지 않았다. 확인한 뒤 따로 다룬다
- 이미 원장에 한국어로 남은 영어 노트의 사건. 고쳐 쓰지 않는다
- 웹 화면 문구. 웹 레포 몫이다

## 실패와 되돌리기

영어 문구 키가 빠지면 `load_languages`가 기동을 막으므로 배포 전에 드러난다. 노트 언어를 잘못 고르면 사건이 다른 언어 라벨로 남는다. 짝 검사의 영어 노트 한 건이 이것을 잡는다.

되돌리기는 코드 되돌림 하나다. 데이터를 지우거나 고치지 않는다. 다만 배포 뒤 쌓인 영어 사건은 영어로 남는다. 서버는 라벨을 해석하지 않으므로 두 언어 라벨이 섞여도 동작은 같다.

한국어 회의의 라벨과 사유는 바이트까지 그대로다. 노트 언어는 회의 중에 바뀌지 않는다.

받는 위험이 하나 있다. 배포 순간에 열려 있던 영어 회의는 배포 전 근거 관계 사유가 「결정의 이유」였고 배포 뒤에는 영어 사유다. 그 회의 안에서 사람이 기각한 근거 관계가 한 번 다시 제안될 수 있다. 그 회의가 끝나면 사라지는 일회성 창이고, 영어 회의는 APP-1298 직후라 수가 적다. 옛 사유를 함께 기각 키로 보는 호환 코드는 이 창 하나를 위해 남기지 않는다. tester가 찾았다.

## 열린 질문

없습니다.

## 성공 기준

- [ ] 영어 노트의 관계 사건 `label`·`reason`에 한글이 0자다
- [ ] 한국어 노트의 관계 사건 `label`·`reason`은 지금과 같다
- [ ] 영어 관계 라벨 키가 하나라도 빠지면 기동이 막힌다

---

## Linear 원문 보존 (2026-11-14)

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1471/관계-사건-라벨사유의-회의-언어-반영)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

````markdown
## 배경

영어 회의에서도 실시간 관계 사건의 `label`·`reason`이 한국어("구체화", "결정의 이유")로 서버에 갑니다. `relation_link.py:239`가 사유를 한국어로 박아 두고, `relation_ledger.py:161`이 `relations.yml`의 한국어 라벨을 그대로 보내기 때문입니다. 웹은 이 값을 그리지 않지만, 검토 요약 API(`GET /v1/notes/{id}/meeting-review/summary`)와 채팅 에이전트가 관계를 읽을 때 영어 사용자에게 한국어가 보입니다. 10-29 영어 전체 파이프라인 실측(ES2010·ES2003, 8회의)에서 영어 출력에 한글이 섞인 곳은 이 둘뿐이었습니다.

```mermaid
flowchart LR
    A[영어 노트] --> B[관계 연결] -->|"label=구체화<br/>reason=결정의 이유"| C[서버 관계 사건]
    C --> D[검토 요약 API · 채팅 에이전트]
```

## 바꾸는 것

| 자리 | 지금 | 바꾼 뒤 |
| -- | -- | -- |
| 관계 종류별 라벨 | `relations.yml` 한국어 하나 | 언어별 라벨, 노트 언어로 선택(<issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" /> 방식) |
| 「결정의 근거」 사유 | 코드에 한국어 고정 | 같은 언어별 선택 |
| 서버 | — | 변경 없음. 라벨이 비어 있지만 않으면 받습니다 |

## 완료 기준

* 영어 노트의 관계 사건 `label`·`reason`에 한글 0자
* 한국어 노트는 지금과 같음
* 짝 검사에서 영어 노트 한 건으로 확인
````

### Linear 댓글 원문

#### 댓글 01689b25-7ba3-4242-8137-e2e19cd366ba

```json
{
  "id": "01689b25-7ba3-4242-8137-e2e19cd366ba",
  "attachments": [],
  "createdAt": "2026-10-30T10:13:01.458Z",
  "updatedAt": "2026-10-30T10:13:01.409Z",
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
⑤ 완료

- 구현: #294 → `dev` `30334984d` (squash)
- spec: 구현 중 한 번 고쳤습니다. 근거 관계 사유 「결정의 이유」가 기각 판정의 키라서 특례를 없애지 않고 언어별 정책 칸으로 옮겼습니다. docs `main` `6fea1642`
- 검증: ruff·mypy·lint-imports 통과, 단위 5152·통합 503·짝 108 통과, Codex 교차 리뷰 P1·P2 없음. 실측 스택에서 영어 회의 관계 라벨·사유 한글 0자, 한국어 회의는 기존 값 그대로
- 받은 위험: 배포 순간 진행 중이던 영어 회의에서는 기각한 근거 관계가 한 번 다시 제안될 수 있습니다
- 남은 것: 회의 뒤 프로젝트 관계 라벨(「대체」 등)은 이번 실측에서 0건이라 확인하지 못했습니다
```

#### 댓글 10360338-6a90-4240-89eb-1207aad86c5d

```json
{
  "id": "10360338-6a90-4240-89eb-1207aad86c5d",
  "attachments": [],
  "createdAt": "2026-10-30T09:19:41.402Z",
  "updatedAt": "2026-10-30T09:19:41.381Z",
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
① 착수

- 브랜치: `fix/app-1471/relation-label-language` ← `dev` (`pro-66/웹-국제화`는 이미 dev에 들어갔고 뒤처져 있어 base로 쓰지 않습니다)
- plan: `docs/issues/APP-1471-relation-label-language/plan.md` @ `865da97cf`
- 순서: ① 영어 라벨 문구와 기동 검사 → ② 관계 걸음·원장이 노트 언어로 고르기 → ③ 짝 스택 영어 노트 확인
```

#### 댓글 2a776309-94ba-4be7-9a3f-6b5200622ba9

```json
{
  "id": "2a776309-94ba-4be7-9a3f-6b5200622ba9",
  "attachments": [],
  "createdAt": "2026-10-30T09:17:32.443Z",
  "updatedAt": "2026-10-30T09:17:32.364Z",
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
② 설계 확정

- 영어 라벨은 `phrases/en.yml`의 `code/` 키로 둡니다(APP-1298 방식). 영어 묶음을 읽을 때 관계 정책의 라벨을 그 문구로 바꾸고, 키가 빠지면 기동이 막힙니다.
- 관계 걸음과 원장 어댑터가 언어별 관계 정책을 받아 노트 snapshot의 언어로 사유·라벨을 고릅니다. 서버와 계약은 바꾸지 않습니다.
- 근거 관계의 「결정의 이유」 특례는 없애고, 사유도 그 언어의 라벨로 통일합니다. 한국어 회의의 근거 관계 사유가 「판단 근거」로 바뀝니다.
- 일부러 안 하는 것: 회의 뒤 프로젝트 관계 라벨(「대체」 등, 실측 0건이라 확인 뒤 따로), 이미 쌓인 사건 고쳐 쓰기, 웹 문구.

spec: docs `docs/app-1471/relation-label-language` @ `8cec9ea1` (`projects/PRO-66-웹-국제화/spec/APP-1471/spec.md`)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1471",
  "uuid": "90a5276d-001b-41ed-8454-98a4f9c72166",
  "title": "관계 사건 라벨·사유의 회의 언어 반영",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1471/관계-사건-라벨사유의-회의-언어-반영",
  "gitBranchName": "feature/app-1471-관계-사건-라벨사유의-회의-언어-반영",
  "createdAt": "2026-10-30T09:06:31.157Z",
  "updatedAt": "2026-10-30T10:12:42.057Z",
  "archivedAt": null,
  "completedAt": "2026-10-30T10:12:42.014Z",
  "startedAt": "2026-10-30T09:19:23.662Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Bug"
  ],
  "attachments": [
    {
      "id": "d2cd12af-c8db-4d4e-8bf9-4b632b46692f",
      "title": "APP-1471 아티팩트 파일(dev)",
      "subtitle": "",
      "url": "https://github.com/team-minswon/heymoa-ai/blob/dev/docs/issues/APP-1471-relation-label-language/artifact.html"
    },
    {
      "id": "7708acd9-7703-42c3-9528-0e9e97f06ad7",
      "title": "APP-1471 아티팩트",
      "subtitle": "Try out Artifacts created by Claude users",
      "url": "https://claude.ai/artifact/1YHjBmx2VG47DDsVnxo3yx"
    },
    {
      "id": "139bda70-bc7f-4802-8777-977a91256383",
      "title": "[APP-1471] 관계 사건 라벨·사유의 회의 언어 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/294"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-30T09:06:31.157Z",
      "endedAt": "2026-10-30T09:19:23.684Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-30T09:19:23.684Z",
      "endedAt": "2026-10-30T10:12:42.047Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-30T10:12:42.047Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1471",
  "uuid": "90a5276d-001b-41ed-8454-98a4f9c72166",
  "title": "관계 사건 라벨·사유의 회의 언어 반영",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "parentId": null,
  "createdAt": "2026-10-30T09:06:31.157Z",
  "updatedAt": "2026-10-30T10:12:42.057Z",
  "url": "https://linear.app/minswon/issue/APP-1471/관계-사건-라벨사유의-회의-언어-반영"
}
```
