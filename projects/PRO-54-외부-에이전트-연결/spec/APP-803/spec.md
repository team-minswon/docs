# APP-803 — MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-803/mcp-엔드포인트를-열고-개인-토큰으로-위임을-찾아-요청마다-권한을-다시-판정한다-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

에이전트가 붙을 자리가 없다. server 의 보안 체인은 actuator 를 빼면 쿠키 인증(사용자)과 `/internal/**`(ai) 둘이라, 외부 에이전트가 들고 오는 토큰을 받을 체인이 따로 필요하다. 이 이슈는 도구 없이 「붙고, 누구인지 알고, 막을 것을 막는」 자리까지 만든다. 도구는 PRO-54-I03(읽기)·PRO-54-I04(화면 열기)가 얹는다.

## 하는 것

- [ ] MCP 구현체를 고른다 — Spring AI MCP 서버(2.0.x)와 MCP Java SDK(2.0)가 server 조합(Spring Boot 4.1.1·Kotlin 2.3·Java 25)에서 도는지 먼저 실측한다. 결과와 선택을 ADR 로 남긴다(번호는 작성할 때)
- [ ] 세션 없이 동작하게 연다 — ECS 태스크가 여럿이라 고정 세션에 기대지 않는다
- [ ] `/mcp` 전용 보안 체인 — 쿠키 체인과 섞지 않는다. Bearer 토큰 → 해시 → 연결 자격 → 위임을 찾고, 회수·만료면 401
- [ ] 요청마다 위임한 사람이 그 워크스페이스의 **지금** 멤버인지 다시 확인한다. 위임 시점의 권한을 믿지 않는다
- [ ] 표준이 요구하는 Origin 검사를 한다
- [ ] 위임별 요청 상한 — 넘으면 거절하고 다시 시도 시각을 준다. 값은 여기서 정한다(선례: <issue id="68f3021b-c38c-422a-beb6-a328a2beb331" href="https://linear.app/minswon/issue/APP-776/초대-메일이-횟수-제한-없이-발송되는-문제">APP-776</issue> 초대 발송 상한)
- [ ] 사용 내역을 본문 없이 남긴다 — 위임, 시각, 도구 이름, 결과 건수, 소요 ms, 성공·실패. 질문·답·전사는 남기지 않는다
- [ ] 마지막 사용 시각을 <issue id="9047ecc1-12f3-4b77-8163-0a6d56c77594" href="https://linear.app/minswon/issue/APP-801/워크스페이스-위임과-개인-토큰을-만들고-회수한다-server">APP-801</issue> 이 정한 간격으로 갱신한다
- [ ] MCP 경계 계약을 어디에 둘지 정한다 — docs `contracts/` 의 기존 두 경계(server↔web·server↔ai) 밖이다

## 완료 기준

- [ ] Claude Code 로 로컬 server 에 `--header "Authorization: Bearer …"` 로 붙어 도구 목록을 받는다
- [ ] 토큰 없음·틀림·회수·만료·멤버 아님 다섯 경우가 모두 거절되고, 응답이 서로를 구분해 존재를 드러내지 않는다
- [ ] 상한을 넘기면 거절되고 다른 위임은 영향받지 않는다
- [ ] 사용 내역 행에 질문·답 본문이 없다 — 시험으로 확인한다

---

* 선행: <issue id="9047ecc1-12f3-4b77-8163-0a6d56c77594" href="https://linear.app/minswon/issue/APP-801/워크스페이스-위임과-개인-토큰을-만들고-회수한다-server">APP-801</issue>
* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md`
* 이슈 지도: docs `projects/PRO-54-외부-에이전트-연결/docs/issue-map.md`

Source: PRO-54-I02 · docs `projects/PRO-54-외부-에이전트-연결/docs/issues/PRO-54-I02-mcp-endpoint-and-auth.md` @ `7745dc1`
```

### Linear 댓글 원문

#### 댓글 cac538e5-0dc0-401f-b3a3-8815477c76fd

```json
{
  "id": "cac538e5-0dc0-401f-b3a3-8815477c76fd",
  "attachments": [],
  "createdAt": "2026-10-01T08:22:34.264Z",
  "updatedAt": "2026-10-01T08:22:34.148Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
완료했습니다. PR: https://github.com/team-minswon/heymoa-server/pull/323 (dev `d62b4503`) · ADR-0024: https://github.com/team-minswon/docs/pull/139

**된 것**
- `/mcp` 를 MCP Java SDK 2.0.1 코어의 세션 없는 서블릿 전송으로 열었습니다. 쿠키 체인과 섞지 않는 전용 보안 체인(순서 2)이고, 쿠키 체인은 3 으로 밀었습니다
- 토큰 없음·틀림·회수·만료·멤버 아님 다섯 경우가 같은 401 입니다 — 응답 본문이 하나인 것을 시험으로 확인했습니다
- 위임당 분당 60회 상한, 넘으면 429 + `Retry-After`. 다른 위임은 영향받지 않습니다(시험)
- 사용 내역 `agent_delegation_usages` 는 도구 이름·건수·소요 ms·성공 여부만 남기고 본문 열이 없습니다. 형식이 틀린 호출, HTTP 200 에 실린 JSON-RPC 오류, 응답 전에 끊긴 연결도 남습니다
- 브라우저 Origin 은 토큰을 보기 전에 403. Origin·401·429 로 끝난 요청은 사용으로 세지 않고 상한에도 들지 않습니다
- 연결 정보 도구 `get_connection` 하나(읽기 전용 표시)
- **완료 기준의 실제 연결**: 로컬 server 에 Claude Code 2.1.274 와 Codex CLI 0.157.1 이 개인 토큰으로 붙어 도구 목록을 받고 `get_connection` 을 불렀습니다. DB 에 사용 내역이 본문 없이 남고 마지막 사용·만료 연장이 찍혔습니다
- MCP 경계 계약의 자리: 도구 정의(server 코드)가 원본이고, 프로젝트 기억을 읽는 도구가 생기는 APP-805 에서 docs `contracts/` 에 바깥 경계 문서를 새로 둡니다(ADR-0024)
- 전체 빌드 2,496건 중 2,495 통과. codex 로컬 6회 + GitHub 봇 리뷰 반영

**안 된 것**
- 배포 환경에서의 확인 — 배포가 아직 손이라 dev/prod 에서 붙여 보지 않았습니다
- claude.ai·ChatGPT 연결 — 2단계(OAuth) 일입니다
- 사용 내역 보존 기간 — 정리 없이 쌓입니다(위임당 분당 60행이 상한). 행 수가 문제가 될 때 정리 배치를 둡니다
- 상한은 세고 쓰기까지 잠그지 않아, 같은 순간에 몰린 요청은 몇 건 넘을 수 있습니다. 남용 방어에는 충분하다고 봤습니다
- 없는 도구를 부른 요청의 `tool_name` 은 `null` 입니다(실행되지 않은 이름은 남기지 않음, PR 리뷰 답글에 이유)
- 전체 빌드의 실패 1건 `DeleteNoteServiceIT` 는 이 변경과 무관한 기존 실패입니다(나노초 `Instant` 와 DB 마이크로초 비교)

**설계와 달라진 것**
- 위 ③ 댓글 그대로입니다 — APP-801 의 `resolve` 를 판정(읽기)과 사용 기록 `markUsed`(행 락 · 잠근 채 다시 봄)로 나눴고, Origin 검사를 SDK 가 아니라 토큰 필터 맨 앞에서 합니다

다음은 APP-805(읽기 도구)·APP-806(화면 열기)이 이 체인 위에 도구를 얹습니다.
```

#### 댓글 0d45d913-d93f-43e7-bb71-eec3c28466f0

```json
{
  "id": "0d45d913-d93f-43e7-bb71-eec3c28466f0",
  "attachments": [],
  "createdAt": "2026-10-01T08:16:15.655Z",
  "updatedAt": "2026-10-01T08:16:15.589Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

````markdown
**설계와 달라진 것** — 리뷰(codex 6회)를 반영하면서 착수 댓글의 순서 2와 Origin 검사 자리가 바뀌었습니다. PR: https://github.com/team-minswon/heymoa-server/pull/323 · ADR-0024: https://github.com/team-minswon/docs/pull/139

**1. APP-801 의 `ResolveAgentDelegationHandler` 를 둘로 나눴습니다**
- 착수 때는 `resolve` 한 번이 위임을 잠그고 거절 판정과 사용 기록(만료 연장)을 같이 하는 그대로 쓰려 했습니다
- 그러면 요청 상한(429)에 걸린 요청도 사용으로 세져, 새어 나간 토큰이 429 만 받으면서 유휴 만료를 계속 미룹니다
- 지금은 `resolve` 가 **판정만(읽기, 잠그지 않음)** 하고, 상한을 통과한 요청에만 `markUsed` 가 **위임 행을 잠그고 사용을 기록**합니다
- 판정과 기록 사이에 회수가 끼어들 수 있어 `markUsed` 가 잠근 채 살아 있는지 다시 보고, 그새 회수됐으면 같은 401 로 끝냅니다. APP-801 이 막은 「사용 기록이 회수를 덮어씀」은 잠금이 기록 쪽으로 옮겨 가 그대로 막힙니다

**2. Origin 검사를 SDK 검사기가 아니라 토큰 필터 맨 앞에서 합니다**
- SDK 에서 거절하면 그 전에 사용 기록과 상한 집계가 끝나 있어, Origin 이 실린 요청이 만료를 미루고 정상 호출의 상한을 채웁니다
- SDK 전송의 검사기는 기본값(검사 없음)으로 둡니다. 허용 Origin 없음은 그대로입니다

**3. 사용 내역의 「실패」 판정을 넓혔습니다**
- MCP 는 없는 도구·없는 메서드를 HTTP 200 에 JSON-RPC 오류로 답해, 상태 코드만 보면 성공으로 남았습니다. 응답 본문의 오류도 봅니다
- 클라이언트가 응답 전에 끊어도 사용 내역을 남깁니다 — 안 그러면 끊는 요청이 상한에 들지 않습니다

```mermaid
flowchart LR
    O{"Origin 있나"} -->|"예"| X403["403"]
    O -->|"아니오"| R{"토큰 → 위임 판정<br/>(읽기만)"}
    R -->|"거절"| X401["401"]
    R --> L{"분당 60회 미만"}
    L -->|"아니오"| X429["429"]
    L --> M{"사용 기록<br/>(행 락 · 다시 봄)"}
    M -->|"그새 회수"| X401
    M --> T["도구 처리"] --> U["사용 내역<br/>(끊겨도 남김)"]
```

Origin·401·429 로 끝난 요청은 사용으로 세지 않고 상한에도 들지 않습니다. 각 변경마다 그 동작을 되돌리면 그 시험만 실패하는 것을 확인했습니다.
````

#### 댓글 0a7e2313-736a-4264-95b1-177440df3bb3

```json
{
  "id": "0a7e2313-736a-4264-95b1-177440df3bb3",
  "attachments": [],
  "createdAt": "2026-10-01T07:09:20.676Z",
  "updatedAt": "2026-10-01T07:09:20.642Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 브랜치 `feature/app-803-mcp-엔드포인트를-열고-개인-토큰으로-위임을-찾아` (dev `6633d7fe`). plan 문서는 따로 쓰지 않습니다.

**이슈가 「여기서 정한다」고 남긴 값**
- 요청 상한: 위임 하나당 **분당 60회**. 넘으면 429 와 다시 시도 시각. 태스크가 여럿이라 DB 에서 셉니다(APP-776 과 같은 방식)
- 범위에 **연결 정보 도구 하나**를 더합니다 — 「지금 어느 워크스페이스에 연결돼 있나」만 돌려주는 읽기 도구입니다. 프로젝트 기억은 읽지 않고, 이것으로 Claude Code 시연과 「사용 내역에 본문이 없다」를 실제 도구 호출로 시험합니다

**순서**
1. 구현체 실측 — 조사 결과 MCP Java SDK 2.0.1 의 `mcp` 가 Jackson 3 모듈을 쓰고(Boot 4 와 같은 줄), 코어에 상태 없는 서블릿 전송(`HttpServletStatelessServerTransport`)·요청 맥락 추출기·Origin 검사기가 있습니다. Spring AI 스타터 없이 이것만으로 도는지 먼저 붙여 봅니다. 결과는 ADR 로 남깁니다
2. `/mcp` 전용 보안 체인과 토큰 필터 — `/internal` 체인과 같은 모양으로, 토큰 → APP-801 의 `ResolveAgentDelegationHandler`(회수·만료·멤버 아님 거절, 사용 기록) → 위임을 도구에 넘깁니다
3. 요청 상한과 본문 없는 사용 내역
4. 연결 정보 도구, Claude Code 로 실제로 붙여 보기
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-803",
  "uuid": "33a64189-c0d9-49cc-8d77-873bb63a0001",
  "title": "MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-803/mcp-엔드포인트를-열고-개인-토큰으로-위임을-찾아-요청마다-권한을-다시-판정한다-server",
  "gitBranchName": "feature/app-803-mcp-엔드포인트를-열고-개인-토큰으로-위임을-찾아",
  "createdAt": "2026-10-01T06:17:23.440Z",
  "updatedAt": "2026-10-05T06:28:07.478Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T08:21:55.962Z",
  "startedAt": "2026-10-01T07:05:02.807Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "ffc3c3d0-69a6-4c40-ac68-da8c8ed44117",
      "title": "heymoa-server #323",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/323"
    },
    {
      "id": "124c1ba6-c3dd-424b-b9db-8f2e7cdb7b75",
      "title": "[APP-803] 외부 에이전트 연결을 MCP 로 열고 SDK 코어의 세션 없는 전송으로 붙인다 (ADR-0024)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/139"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-01T06:17:23.440Z",
      "endedAt": "2026-10-01T07:05:02.831Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T07:05:02.831Z",
      "endedAt": "2026-10-01T08:21:55.976Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T08:21:55.976Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-54] 외부 에이전트 연결",
  "projectId": "9c293be4-c07f-45c0-adc9-66ee94e28a77",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [
      {
        "id": "APP-885",
        "title": "OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)"
      },
      {
        "id": "APP-806",
        "title": "화면 열기 요청에 상태를 바꾸지 않고 HeyMoa 화면 주소만 돌려준다 (server)"
      },
      {
        "id": "APP-805",
        "title": "위임한 워크스페이스의 프로젝트 기억을 출처·신뢰 등급과 함께 읽는 도구를 연다 (server)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-801",
        "title": "워크스페이스 위임과 개인 토큰을 만들고 회수한다 (server)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-825",
        "title": "외부 에이전트 연결의 사용 내역(도구 이름·건수·성공 여부)을 읽는 API 가 없다 (server)"
      },
      {
        "id": "APP-804",
        "title": "설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
