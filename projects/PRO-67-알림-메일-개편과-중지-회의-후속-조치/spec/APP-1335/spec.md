# APP-1335 — web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1335/web-이벤트-스트림-provider-힌트별-쿼리-무효화-숨은-탭-모으기-폴링-복귀)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

web은 서버가 바뀐 사실을 알 길이 없어 쿼리마다 `refetchInterval`로 묻는다. 서버가 사용자 단위 스트림 `GET /v1/events`를 열면(I01), 이를 받아 힌트에 맞는 쿼리만 다시 읽게 하는 자리가 필요하다. 또 `invalidateQueries`는 화면이 숨겨져 있어도 활성 쿼리를 바로 다시 읽기 때문에, 힌트를 그대로 무효화로 옮기면 방치된 탭이 힌트마다 요청한다. 트랙 C에 속한다. 이 이슈가 끝나면 로그인한 제품 화면에 연결이 하나 열려 있고, 힌트가 오면 해당 쿼리만 다시 읽히며, 연결이 끊기거나 서버가 응답하지 않아도 폴링이 원래 간격으로 돌아와 화면이 멈추지 않는다.

## 하는 것

- [ ] 이벤트 provider 하나를 워크스페이스를 바꿔도 다시 연결되지 않는 층에 둔다(후보: `app/(product)/w/layout.tsx` 신설, 지금은 `loading.tsx`만 있다). 마케팅 면과 로그인 전 화면에는 두지 않는다. 탭 하나에 연결 하나다
- [ ] 연결은 공용 transport `lib/api/sse.ts`의 `getEventStream()`을 쓴다(GET, 401이면 갱신 뒤 재시도). 네이티브 `EventSource`를 쓰지 않는다
- [ ] 힌트를 zod union으로 파싱하는 protocol을 둔다. **모르는 이벤트 이름과 필드는 무시한다**(노트 토픽 protocol이 모르는 타입에서 던져 조용히 버려 온 선례를 반복하지 않는다)
- [ ] 힌트 → 무효화할 쿼리 판정자를 순수 함수로 둔다(`note.changed`, `notes.changed`, `chats.changed`, `notifications.changed`, `membership.changed`, `resync`). 단위 테스트가 한 표를 그대로 검증한다
- [ ] **(S4)** `ready`를 받으면 첫 연결은 구독 전에 읽은 **이 스트림이 소유한** 쿼리를 한 번 다시 검증한다(구독 전에 이미 나간 요청과의 경합). **(S7)** 재연결은 이 스트림이 소유한 쿼리만 전체 무효화하고 재연결과 재조회 모두 0\~3초 지터를 둔다. 유휴 타이머는 40초, 재연결 백오프는 기존 채팅 상수를 재사용하되 **포기하지 않고** 간격 상한을 둔다. 깨끗한 종료(최대 수명·드레인)는 짧은 지터 뒤 곧바로 다시 붙는다. 서버가 `404`·`501`이면 재시도를 멈춘다(롤링 배포 중 옛 인스턴스). 서버가 `degraded`를 보내거나 연결을 닫으면 원래 폴링으로 돌아온다. 지금 `getEventStream()`은 HTTP 상태와 `Retry-After`를 구조적으로 보존하지 않으므로 503 처리를 위해 transport를 바꾼다(S7)
- [ ] 「스트림이 건강한가」를 provider가 알리고, 전환 대상 쿼리가 `refetchInterval`을 `건강하면 느슨한 안전망 간격, 아니면 원래 간격`으로 고르는 공용 헬퍼를 둔다. 종료 상태에서 멈추는 쿼리별 게이트는 건드리지 않는다
- [ ] 숨은 탭에서는 힌트를 모으기만 하고 화면이 다시 보일 때 한 번 반영한다. 같은 쿼리의 연속 힌트는 250\~500ms 안에서 합쳐 한 번만 무효화한다
- [ ] 노트 소켓(STOMP)이 열린 노트는 같은 쿼리를 이미 무효화하므로 힌트의 `meeting`·`analysis` 중 겹치는 쪽을 건너뛴다
- [ ] 개발·목 환경용 SSE 핸들러(`lib/mocks/sse-handler.ts`)에 `GET /v1/events`(`ready`, 하트비트, 가끔 힌트) 시나리오를 더하고, 계약의 이벤트 이름과 protocol을 대조하는 테스트를 둔다

## 안 하는 것

* 각 쿼리의 `refetchInterval` 전환: I03, I04, I09
* 알림 UI: I09, I10
* 녹음 세션 3초, 소켓 끊김 뒤 노트 3초, 워크스페이스 멤버십 30초, 데스크톱 활성 회의 보고 30초의 변경
* 힌트에 값을 싣거나 힌트를 상태로 쓰는 것

## 완료 기준

- [ ] 힌트를 받으면 해당하는 쿼리만 무효화되고 나머지는 건드리지 않음을 단위·컴포넌트 테스트로 확인한다. 모르는 이벤트 이름과 필드를 만나도 연결이 계속 동작한다
- [ ] 스트림이 끊겼다 다시 붙으면 변환 대상 전체가 지터를 두고 다시 읽힌다. 온라인 복귀·창 복귀에도 같다(테스트)
- [ ] 화면이 숨겨진 동안 도착한 힌트는 요청을 만들지 않고, 다시 보일 때 쿼리당 한 번만 요청한다(테스트)
- [ ] 서버가 `404`를 주는 시나리오에서 재시도를 멈추고 폴링이 원래 간격으로 돈다. `5xx`·연결 끊김에서는 간격을 늘려 계속 재연결하는 동안 원래 간격으로 폴링한다(테스트)
- [ ] 로그인한 제품 화면을 연 탭 하나에 연결이 하나만 열리고, 워크스페이스를 바꿔도 다시 연결되지 않는다(e2e 또는 네트워크 확인)
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 위험과 열린 질문

* 「스트림이 건강하다」의 정의와 느슨한 안전망 간격(60초에서 시작)은 spec이 정한다.
* 게이트가 `false`인 쿼리(종료 상태에서 멈추는 쿼리 등)는 안전망 폴링이 덮지 못한다. 그래서 「60초 안에 모든 화면이 수렴한다」는 보장은 하지 않는다.
* 마운트 위치가 워크스페이스를 바꿀 때 다시 마운트되는지는 App Router 동작에 달려 있고 실행해 보지 않았다(`미확인`).

---

* 선행: <issue id="a98b0e30-c7d5-4572-8a4c-ea7e3dddf3dd" label="APP-1331" href="https://linear.app/minswon/issue/APP-1331/%EC%82%AC%EC%9A%A9%EC%9E%90-%EB%8B%A8%EC%9C%84-%EC%9D%B4%EB%B2%A4%ED%8A%B8-%EC%8A%A4%ED%8A%B8%EB%A6%BC-get-v1events-%EA%B6%8C%ED%95%9C-%EC%9E%AC%ED%99%95%EC%9D%B8-%EC%97%B0%EA%B2%B0-%EC%88%98%EB%AA%85-%EB%B6%84%EC%84%9D%ED%9A%8C%EC%9D%98-%EC%83%81%ED%83%9C-%ED%9E%8C%ED%8A%B8-%EC%9B%90%EC%B2%9C" /> (PRO-67-I01)
* 후속: <issue id="4452222f-080c-4b7f-911e-da3d6243f211" label="APP-1339" href="https://linear.app/minswon/issue/APP-1339/분석-흐름-최신-분석의-힌트-갱신-전환" /> (PRO-67-I03), <issue id="a5920b2f-8c9d-4485-b813-c31743a04b45" label="APP-1344" href="https://linear.app/minswon/issue/APP-1344/채팅-목록-노트-목록-알림-개수의-힌트-갱신-전환" /> (PRO-67-I04)
* 트랙(마일스톤): C · 이벤트 스트림
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(A), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(스트림), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`
* web 하네스 `rules/architecture.md`의 실시간 네 계층 규칙(transport·protocol·reducer·provider를 합치지 않는다, 폴링은 TanStack Query가 소유한다)

Source: PRO-67-I02 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I02-web-events-provider.md` @ `1b02d393`
```

### Linear 댓글 원문

#### 댓글 534679a8-89db-44fd-9271-4a025ab67a32

```json
{
  "id": "534679a8-89db-44fd-9271-4a025ab67a32",
  "attachments": [],
  "createdAt": "2026-10-22T03:06:35.218Z",
  "updatedAt": "2026-10-22T03:06:35.171Z",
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

````markdown
로컬 dev 병합: `b09e6bd3`(병합 커밋 `6e1d7936`). 아직 운영에 안 나갔습니다.

```mermaid
flowchart LR
  T["getEventStream /v1/events<br/>(실패에 httpStatus·retryAfterMs)"] --> P["parseUserEvent<br/>모르는 이름·필드 무시"]
  P -->|ready| H["healthy=true<br/>첫 연결: 소유 쿼리 재검증<br/>재연결: 0~3초 지터 뒤"]
  P -->|힌트| Q["targetsForHint → 대상 집합<br/>300ms 합치기 · 숨은 탭은 보일 때"]
  Q --> I["invalidateQueries(filterOf)"]
  P -->|degraded| U["healthy=false"]
  T -->|끊김·5xx| B["백오프(포기 없음, 15초 상한, 503 Retry-After)"]
  T -->|404·501·429·인증 실패| S["멈춤 — 지금 간격 폴링"]
```

**된 것**
- provider 를 새 `app/(product)/w/layout.tsx` 에 둠 — e2e 에서 워크스페이스를 바꿔도 새 연결이 없고 열린 연결은 하나(개발 모드 StrictMode 의 첫 연결은 곧바로 끊겨 열린 수로 셈). 로그인했을 때만 연결
- 힌트 표: `note.changed` analysis → 분석 흐름·최신 분석 / meeting → 노트·워크스페이스 목록(노트 소켓 열린 노트는 건너뜀, `note-realtime-provider` 가 등록) / `notes.changed` → 워크스페이스·프로젝트 목록 / `chats.changed` → 채팅 목록 / `notifications.changed` → 안 읽은 개수·열린 모달 첫 쪽만(불러온 목록은 그대로) / `membership.changed` → 워크스페이스 목록 / `resync` → 소유 쿼리 전체
- `useEventStreamHealthy()`·`hintedInterval(healthy, ms)`(건강하면 60초 안전망, 아니면 원래 간격, `false` 게이트는 그대로)
- 목 `GET /v1/events`(ready·15초 하트비트·60초마다 `notifications.changed`), 계약(`/v1/events` 설명)과 이벤트 이름 대조 테스트, 미러 재동기화(docs `c44a53ee`)
- 테스트: 표 단위 검증·쿼리 필터가 대상만 집음, provider(ready 재검증·힌트 합치기·모르는 이벤트 계속, 숨은 탭 모으기, 끊김 뒤 재연결 전체 재검증, degraded·깨끗한 종료, 404 멈춤·5xx/503 계속, 온라인 복귀 즉시 재연결), transport 503 `Retry-After`
- 게이트: vitest 3041 · lint · typecheck · build 통과, e2e 225 통과 · `meeting-review.spec.ts:147`·`smoke.spec.ts:2566` 은 `--workers=1` 단독 통과

**안 된 것**
- 운영 server 는 스트림이 꺼져 있어(404) 지금은 연결을 한 번 시도하고 멈춥니다. 탭마다 첫 화면에 404 요청이 한 번 남습니다. 켜는 것은 server 플래그 `user-event-stream.enabled`
- 실제 쿼리의 `refetchInterval` 전환은 I03(APP-1339)·I04(APP-1344)
- 창 포커스 복귀 때 따로 소유 쿼리를 다시 읽지는 않습니다(연결이 살아 있으면 힌트가 덮고, 끊겼으면 재연결의 ready 가 다시 읽음. 각 쿼리의 기존 포커스 재조회는 그대로)

**설계와 달라진 것**
- 없습니다
````

#### 댓글 905c9647-1bb6-41a7-9bd3-0bac1b851aca

```json
{
  "id": "905c9647-1bb6-41a7-9bd3-0bac1b851aca",
  "attachments": [],
  "createdAt": "2026-10-22T02:45:50.608Z",
  "updatedAt": "2026-10-22T02:45:50.558Z",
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
착수합니다(브랜치 `pro-67/notification-modal`, APP-1345 위). server `/v1/events` 는 dev 병합·운영 미배포·기본 꺼짐(404) 이라 404 면 재시도를 멈추고 지금 폴링 그대로인 것이 첫 조건입니다.

1. transport `getEventStream()` 이 던지는 실패에 HTTP 상태·`Retry-After` 를 싣는다(채팅 쪽 동작은 그대로)
2. protocol(zod, 모르는 이름·필드 무시) · 힌트 → 무효화 대상 순수 함수 표(server `UserEventHint` 다섯 + ready·resync·degraded)
3. provider 를 `app/(product)/w/layout.tsx`(워크스페이스를 바꿔도 다시 마운트되지 않는 층)에 두고, 로그인한 경우만 연결. ready·재연결 지터·40초 유휴·백오프(포기 없음, 상한)·404/501/429 중단·숨은 탭 모으기·250~500ms 합치기·STOMP 열린 노트의 `meeting` 건너뛰기
4. 「건강」 공용 헬퍼(건강하면 60초 안전망, 아니면 원래 간격) — 실제 쿼리 전환은 I03·I04
5. 목 SSE `GET /v1/events`, 계약 이름 대조 테스트
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1335",
  "uuid": "4def5b6b-0a7e-46bd-a681-9e427637ee94",
  "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀",
  "projectMilestone": {
    "id": "2eb9a569-e14e-4a9b-9349-637e3bb3709d",
    "name": "C · 이벤트 스트림"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1335/web-이벤트-스트림-provider-힌트별-쿼리-무효화-숨은-탭-모으기-폴링-복귀",
  "gitBranchName": "feature/app-1335-web-이벤트-스트림-provider-힌트별-쿼리",
  "createdAt": "2026-10-21T23:37:05.727Z",
  "updatedAt": "2026-10-23T06:03:26.557Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T03:06:36.627Z",
  "startedAt": "2026-10-22T02:45:46.693Z",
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
      "startedAt": "2026-10-21T23:37:05.727Z",
      "endedAt": "2026-10-22T02:45:46.733Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T02:45:46.733Z",
      "endedAt": "2026-10-22T03:06:36.649Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T03:06:36.649Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1331",
        "title": "사용자 단위 이벤트 스트림 `GET /v1/events` — 권한 재확인 · 연결 수명 · 분석·회의 상태 힌트 원천"
      }
    ],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1335",
  "uuid": "4def5b6b-0a7e-46bd-a681-9e427637ee94",
  "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:37:05.727Z",
  "updatedAt": "2026-10-23T06:03:26.557Z",
  "url": "https://linear.app/minswon/issue/APP-1335/web-이벤트-스트림-provider-힌트별-쿼리-무효화-숨은-탭-모으기-폴링-복귀"
}
```
