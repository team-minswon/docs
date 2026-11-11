# 실시간 소켓 연결 티켓

> 클라이언트가 REST 로 짧게 사는 연결 티켓을 받아 `/ws/transcriptions` 를 연다. 소켓 인증이 접근 토큰 쿠키에서 떨어져, 실시간 서버를 다른 서비스·도메인으로 옮겨도 인증을 다시 바꾸지 않는다.

- 이슈: [APP-1546](https://linear.app/minswon/issue/APP-1546) (server) · [APP-1547](https://linear.app/minswon/issue/APP-1547) (web)
- 프로젝트: [PRO-74 heymoa-server 안정화와 구조 정리](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 `POST /v1/realtime/tickets` 추가(생성물 미러), server 루트 `asyncapi.yml` 의 연결 인증 설명
- 근거 계약·ADR: `contracts/specs/asyncapi-web-server.yml`(소켓 메시지는 바꾸지 않는다)
- 읽은 문서: docs `origin/main @ b3001ea8`

## 문제

- `/ws/transcriptions` 핸드셰이크는 일반 보안 필터 체인을 지나고, `CookieBearerTokenResolver` 가 읽은 접근 토큰 쿠키(JWT)로 인증한다. 인증 결과의 `UserAuthenticationToken`(이름 = userId)이 STOMP 세션 Principal 이 된다.
- 그래서 소켓을 받는 서버는 API 와 같은 도메인·같은 쿠키에 묶인다. 실시간 서버를 떼어 내는 확장 구조와 맞지 않는다.
- 쿠키가 만료된 채 다시 붙으면 브라우저는 401 을 보지 못하고 연결 실패로만 안다. 이 문제는 APP-1543 이 연결 전 토큰 갱신(`refresh-before-reconnect`)으로 메웠다.
- PRO-74 검토는 「쿠키+Origin 으로 충분, 재부착 왕복만 는다」며 도입하지 않았다. 이번에 사용자가 게이트웨이 분리 대비로 결정을 바꿨다.

## 설계

**티켓**
- HS256 JWT 로 만든다. 클레임은 `sub`(userId), `aud`(소켓 용도), `exp`, `iat`, `jti` 이다.
- 수명과 `aud` 값은 server 코드 상수가 정한다. 수명은 연결 직전에 받아 바로 쓰는 시간이다.
- 서명 키는 접근 토큰 비밀값에서 용도 문자열로 파생한 **별도 키**다. 그래서 두 검사기는 서로의 토큰을 서명 단계에서 거절한다.
  - 새 비밀값을 만들지 않으므로 Secrets Manager·태스크 정의를 바꾸지 않는다.
  - 접근 토큰 비밀값을 교체하면 티켓 키도 함께 바뀐다. 티켓은 수명이 짧아 영향이 그 수명 안에서 끝난다.
- 티켓은 저장하지 않는다. 일회용 검사도 하지 않는다.

**발급**
- `POST /v1/realtime/tickets` 를 쓴다. 기존 쿠키 인증 체인 안에 있다.
- 응답은 티켓과 만료 시각이다.

**검사**
- `/ws/transcriptions` 요청에 `ticket` 쿼리가 있을 때만 티켓 검사 필터가 동작한다.
  - 통과하면 `UserAuthenticationToken.authenticated(userId)` 를 보안 문맥에 넣는다. 그 뒤 Principal 흐름(컨트롤러·소켓 레지스트리·탈퇴 소켓 끊기)은 그대로다.
  - 실패하면 401 을 낸다. 이유(만료·서명·용도)는 WARN 로그와 지표로 남기고, 티켓 원문은 남기지 않는다.
- 티켓이 있으면 `CookieBearerTokenResolver` 는 그 요청에서 쿠키를 읽지 않는다. 만료된 쿠키가 같이 붙어 와도 티켓이 우선한다.
- 티켓이 없으면 지금처럼 쿠키로 인증한다(이행 경로).
- Origin 검사(`setAllowedOrigins`)는 그대로 둔다.

**web (APP-1547)**
- 녹음 소켓과 노트 토픽 소켓은 연결을 시도할 때마다 `beforeConnect` 에서 티켓을 받아 주소에 붙인다.
- 티켓 요청이 401 이면 fetcher 의 기존 갱신 경로를 탄다. 갱신 토큰까지 만료됐으면 세션 게이트를 연다.
- 티켓 요청이 401 이 아닌 이유로 실패하면(네트워크 오류, 404·5xx) 티켓 없이 붙는다. 이때 쿠키 경로로 인증되므로, server 를 되돌려도 web 이 끊기지 않는다.
- 이 흐름이 APP-1543 의 `refresh-before-reconnect` 를 대신한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 지금처럼 쿠키만 (PRO-74 결정) | 실시간 서버를 다른 도메인이나 서비스로 옮길 때 다시 바꿔야 한다 |
| Valkey `SET NX` 로 일회용 검사 | 연결마다 Valkey 를 거쳐야 해서, Valkey 장애가 녹음 시작 실패로 이어진다. 연결 뒤 재검증과 탈퇴 소켓 끊기가 이미 있어 얻는 것은 「수명 안의 재사용 차단」뿐이다 |
| DB 에 무작위 티켓 해시 저장 (데스크톱 로그인 방식) | 연결·재부착마다 DB 쓰기가 생긴다. 로그인처럼 드문 흐름에 맞는 방식이다 |
| STOMP `CONNECT` 헤더로 토큰 전달 | 핸드셰이크를 인증 없이 열고 Principal 을 CONNECT 에서 정해야 한다. 소켓 레지스트리와 탈퇴 끊기가 기대하는 핸드셰이크 Principal 흐름을 바꾼다 |
| Secrets Manager 에 새 서명 키 추가 | 운영 비밀값과 태스크 정의를 바꿔야 한다. 파생 키로도 두 토큰이 서로 통과하지 못한다 |

## 범위 밖

- 쿠키 연결 경로 제거: web 이 옮겨 가고 지표로 확인한 뒤 별도 이슈로 한다.
- 일회용 검사: 재사용 문제가 관측되면 다시 검토한다.
- 소켓 메시지 계약 변경: 하지 않는다.

## 실패와 되돌리기

**감지**
- 티켓 거절 지표·WARN 로그(이유별)
- 핸드셰이크 401
- 녹음 재부착 실패 지표

**되돌리기**
- 데이터를 바꾸지 않으므로 어느 시점에서든 되돌릴 수 있다.
- 배포 순서는 server → web 이다.
  - server 만 배포된 동안 web 은 쿠키로 붙는다.
  - web 을 되돌리면 쿠키 경로로 돌아간다.
  - server 를 먼저 되돌려도 web 은 티켓 요청 실패 뒤 쿠키로 붙는다.
- 수용한 위험: 티켓이 쿼리 문자열이라 ALB 접근 로그와 HTTP 트레이스 속성에 남을 수 있다. 수명이 짧아 받아들인다.

## 열린 질문

- [ ] HTTP 트레이스의 `url.query` 수집 여부. 운영 Grafana 트레이스에서 확인한다.

## 성공 기준

- [ ] 유효한 티켓으로 연결·노트 구독·녹음 메시지가 동작한다. server 통합 시험과 로컬 web 연동으로 확인한다.
- [ ] 만료·변조·다른 용도 티켓과, 티켓 자리에 넣은 접근 토큰이 핸드셰이크에서 401 을 받는다. 티켓을 쿠키에 넣은 REST 요청도 401 을 받는다.
- [ ] 티켓 없이 쿠키만 있어도 연결된다.
- [ ] 운영 배포 뒤 핸드셰이크 거절과 ERROR 로그가 배포 전보다 늘지 않는다.

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1546/실시간-소켓-연결-티켓-발급과-핸드셰이크-검사)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`/ws/transcriptions` 핸드셰이크는 REST 와 같은 접근 토큰 쿠키(JWT, 30분)로 인증합니다. 그래서 소켓을 받는 쪽이 API 와 같은 도메인·같은 쿠키 정책에 묶이고, 쿠키가 만료된 채 재부착하면 브라우저는 401 을 못 보고 연결 실패로만 압니다(<issue id="a9c6fe82-f565-410f-b743-7498506903f5" label="APP-1543" href="https://linear.app/minswon/issue/APP-1543/30분-넘은-녹음이-끊기면-접근-토큰-만료로-재부착에-실패할-수-있습니다" /> 이 재연결 전 갱신으로 메운 문제).

이 작업이 끝나면 클라이언트는 REST 로 짧은 연결 티켓을 받아 소켓을 엽니다. 나중에 실시간 게이트웨이를 다른 서비스·도메인으로 떼어 내도 인증을 다시 바꾸지 않습니다. PRO-74 검토에서는 「쿠키+Origin 으로 충분」이라 도입하지 않기로 했지만, 사용자가 게이트웨이 분리 대비로 도입을 결정했습니다.

## 하는 것

- [ ] `POST /v1/realtime/tickets` — 쿠키로 인증한 사용자에게 30초짜리 연결 티켓(JWT, `aud=ws`, 접근 토큰과 다른 서명 키)을 발급
- [ ] `/ws/transcriptions?ticket=` 핸드셰이크에서 서명·만료·`aud` 를 검사하고 그 사용자로 STOMP Principal 을 정함
- [ ] 티켓이 없으면 지금처럼 쿠키로 받는 이행 경로 유지(web 배포 전후 모두 연결)
- [ ] 접근 토큰 검사기가 티켓을, 티켓 검사기가 접근 토큰을 받지 않음
- [ ] 루트 `asyncapi.yml` 연결 인증 문장과 openapi 계약 갱신

## 안 하는 것

* 일회용(재사용 금지) 저장소 검사 — 연결마다 Valkey 의존이 생기고, 연결 뒤 재검증·탈퇴 소켓 끊기가 이미 있어 이득이 작음
* 쿠키 경로 제거 — web 이 티켓으로 옮긴 뒤 별도 이슈
* web 변경 — 후속 web 이슈

## 완료 기준

- [ ] 유효 티켓으로 연결·구독·녹음 메시지가 지금과 같이 동작(통합 시험)
- [ ] 만료·변조·다른 `aud`·접근 토큰을 티켓으로 쓴 경우 핸드셰이크 거절, 티켓을 쿠키로 쓴 REST 요청 401(시험)
- [ ] 티켓 없이 쿠키만으로 연결이 계속 됨(시험)
- [ ] `./gradlew spotlessCheck build` 통과, 운영 배포 뒤 핸드셰이크 거절·ERROR 로그 증가 없음

---

* 선행: 없음
* 후속: <issue id="51d2e73d-28dd-4ac6-a4fd-7af9f08c6b86" label="APP-1547" href="https://linear.app/minswon/issue/APP-1547/실시간-소켓을-연결-티켓으로-여는-클라이언트" />
```

### Linear 댓글 원문

#### 댓글 a531982b-2a13-4585-b5b8-348e3900e13b

```json
{
  "id": "a531982b-2a13-4585-b5b8-348e3900e13b",
  "attachments": [],
  "createdAt": "2026-11-10T13:17:17.327Z",
  "updatedAt": "2026-11-10T13:17:17.286Z",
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
머지: https://github.com/team-minswon/heymoa-server/pull/564 (dev `c19ef268`), 운영 배포 완료(13:13Z 롤아웃 COMPLETED). docs: https://github.com/team-minswon/docs/pull/328

**된 것**
- `POST /v1/realtime/tickets` 와 `/ws/transcriptions?ticket=` 핸드셰이크 검사가 운영에 반영됐습니다. 실제 STOMP 핸드셰이크 시험으로 확인한 경우는 티켓만, 깨진 쿠키+티켓, 만료 티켓, 티켓 자리의 접근 토큰, 티켓을 쿠키로 쓴 REST 401, 쿠키만입니다.
- 배포 뒤 15분 동안 server 로그는 INFO 만 나왔고 WARN·ERROR 는 0건입니다.

**안 된 것**
- 운영에서 직접 시험하지 않았습니다(운영 시험 금지). 실제 티켓 연결은 사용자가 녹음할 때 `heymoa.realtime.ticket.rejected` 지표와 WARN 로그로 확인해야 합니다.
- 트레이스의 `url.query` 수집 여부(spec 열린 질문)는 아직 확인하지 않았습니다.
- 쿠키 연결 경로 제거는 후속입니다.

**설계와 달라진 것**
- 탈퇴한 사용자 티켓 거절(`revoked`)을 더했습니다. 접근 토큰 검사와 맞추려는 것입니다.
- 만료 여유를 0으로 뒀습니다. 기본 60초 여유가 티켓 수명보다 길기 때문입니다.
- 거절 로그와 지표는 필터가 아니라 검사기에서 남깁니다.
```

#### 댓글 b21644c6-5988-4f57-b906-3632716183ac

```json
{
  "id": "b21644c6-5988-4f57-b906-3632716183ac",
  "attachments": [],
  "createdAt": "2026-11-10T12:40:56.557Z",
  "updatedAt": "2026-11-10T12:40:56.513Z",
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
② 설계 확정

- 연결 티켓은 HS256 JWT(`sub`·`aud`·`exp`·`jti`)입니다. 서명 키는 접근 토큰 비밀값에서 용도별로 파생한 별도 키이고, 새 비밀값은 만들지 않습니다.
- 티켓은 저장하지 않고 일회용 검사도 하지 않습니다. Valkey 장애가 녹음 시작 실패로 번지지 않게 하려는 것입니다.
- 핸드셰이크에 `ticket` 이 있으면 티켓으로 인증하고, 없으면 지금처럼 쿠키로 인증합니다(이행 경로).
- web 은 티켓 요청이 401 이 아닌 이유로 실패하면 쿠키로 붙습니다. 그래서 server 를 되돌려도 안전합니다.
- 배포 순서는 server → web 입니다.

spec: docs `docs/app-1546/ws-ticket` @ `fb9b859b` (`projects/PRO-74-server-안정화와-구조-정리/spec/APP-1546/spec.md`)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1546",
  "uuid": "1d698ee9-eb33-4b2e-8781-c5bd4c993728",
  "title": "실시간 소켓 연결 티켓 발급과 핸드셰이크 검사",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1546/실시간-소켓-연결-티켓-발급과-핸드셰이크-검사",
  "gitBranchName": "feature/app-1546-실시간-소켓-연결-티켓-발급과",
  "createdAt": "2026-11-10T12:38:33.748Z",
  "updatedAt": "2026-11-10T13:17:17.286Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T13:00:22.635Z",
  "startedAt": "2026-11-10T12:38:53.757Z",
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
      "id": "7f110e83-fff7-40a8-94ef-910606740e9c",
      "title": "[APP-1546] 실시간 소켓 연결 티켓 spec 과 계약 미러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/328"
    },
    {
      "id": "1fa4f1c3-597b-460c-a092-4a8940f04165",
      "title": "[APP-1546] 실시간 소켓 연결 티켓 발급과 핸드셰이크 검사",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/564"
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
      "startedAt": "2026-11-10T12:38:33.748Z",
      "endedAt": "2026-11-10T12:38:53.768Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-10T12:38:53.768Z",
      "endedAt": "2026-11-10T13:00:22.658Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T13:00:22.658Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-74] heymoa-server 안정화와 구조 정리",
  "projectId": "63dda584-7312-4924-8fb1-2b6b856ca125",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1547",
        "title": "실시간 소켓을 연결 티켓으로 여는 클라이언트"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1543",
        "title": "30분 넘은 녹음이 끊기면 접근 토큰 만료로 재부착에 실패할 수 있습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
