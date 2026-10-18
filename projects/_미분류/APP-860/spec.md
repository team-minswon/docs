# 토큰 갱신 호출에 요청 시한

> web 의 토큰 갱신 호출(`POST /v1/auth/refresh`)에 15초 시한을 걸어, 갱신 응답이 안 오면 모든 401 경로가 같이 멈추는 일을 막는다.

- 갱신: 2026-10-08
- 이슈: [APP-860](https://linear.app/minswon/issue/APP-860)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거: 통합 `시간-제약/감사-2026-10-03.md` 의 web 시한 없음 항목

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 이슈에는 PR·병합 기록이 없다.

- 문제: `refreshAuthOnce`(`lib/api/fetcher.ts`)는 모든 401 재시도와 채팅 SSE 연결 전 갱신이 같은 `refreshPromise` 를 공유하고 `.finally` 에서만 풀린다. 갱신 `fetch` 가 안 끝나면 이후 모든 401 경로가 같이 멈추는데, 에러가 나지 않아 react-query 재시도도 에러 UI 도 없다. 채팅 SSE 의 40초 유휴 타이머도 abort 신호가 갱신 대기에 전달되지 않아 이 대기를 풀지 못한다. `proxy.ts` 의 SSR 선행 갱신도 시한이 없어 응답이 안 오면 문서 요청이 묶인다. 근거는 코드 읽기이고 실제로 난 적이 있다는 근거와 운영의 갱신 응답 지연 분포는 없다(priority Medium).
- server 는 갱신을 외부 호출 없는 트랜잭션 하나로 처리하고 최대 지연은 Hikari 풀 대기 5초(`connection-timeout: 5000`)라, 정상일 때 15초 시한이 발동할 일은 없다고 본다.
- 하기로 한 것: 갱신 `fetch` 직전(안쪽, `whenActivated()` 의 prerender 대기가 시한에 먹히지 않게)에 `AbortSignal.timeout` 15초를 만든다. `TimeoutError`·`AbortError` 는 기존 `.catch` 로 `AuthRefreshError(false)`(일시 실패)로 접히고 `.finally` 가 `refreshPromise` 를 풀어 다음 호출이 새 갱신을 시작한다. `proxy.ts` 선행 갱신에도 같은 시한을 걸고, 실패는 기존 `catch` 가 쿠키를 건드리지 않고 `NextResponse.next()` 로 넘기는 경로를 쓴다. 서버 파일이 클라이언트 모듈을 import 하지 않는다.
- 하지 않기로 한 것: 일반 `apiFetch` 기본 시한, SSE 연결(`sse.ts`)의 갱신 대기 signal 연동, `lib/auth/server.ts` 의 `/users/me` 시한(값과 파급이 달라 별도 판단), `AuthRefreshError` 영어 문구 정리, server 변경.
- 시험 기준: `lib/api/fetcher.test.ts` 에서 시한/abort reject 시 `expired: false`·세션 게이트 닫힘(두 에러 모두), 동시 두 호출은 `fetch` 한 번이고 시한 뒤 둘 다 reject 되며 세 번째가 새 `fetch` 를 만든다, prerender 문서에서 `prerenderingchange` 뒤에 시한이 시작된다, 비-ok 본문을 읽다 abort 돼도 `expired` 는 `false`. `proxy.test.ts` 에서 갱신 `fetch` 가 `AbortError` 면 쿠키를 건드리지 않고 `next()` 를 돌려준다. 이슈 안에서 구현·검증 결과는 기록되지 않았다.
- 위험: 시한 뒤 일시 실패한 쿼리는 최대 2번 더 재시도되어 서버가 느릴 때 부하가 쌓일 수 있다. 영어 토스트 「Authentication refresh failed.」 빈도가 늘 수 있고, `initialUser` 가 `null` 이면 시한 뒤 UI 가 잠깐 비로그인으로 보일 수 있다(게이트·로그아웃 요청은 안 나간다). 시한이 너무 짧으면 서버가 새 access 쿠키를 만든 뒤 응답이 버려질 수 있으나 refresh 토큰이 고정이라(APP-624, 운영 배포 여부는 server dev 코드로만 확인) 재시도는 안전하다. `AbortSignal.timeout` 은 Safari 16 미만에 없다(지원 하한 미확인). vitest 가짜 타이머와의 상호작용이 불확실해 결정적 시험이 필요하면 `AbortController` + `setTimeout`(`finally` 해제)을 쓴다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-860/토큰-갱신-호출에-요청-시한-refreshauthonce-proxy-갱신)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

web 의 토큰 갱신 호출(`POST /v1/auth/refresh`)에는 요청 시한이 없다. `refreshAuthOnce`(`lib/api/fetcher.ts`)는 모든 401 재시도와 채팅 SSE 연결 전 갱신이 같은 `refreshPromise` 를 공유하는데, `.finally` 에서만 풀려서 fetch 가 안 끝나면 이후 모든 401 경로가 같이 멈춘다. 에러가 나지 않아 react-query 재시도도 에러 UI 도 없고, 채팅 SSE 의 40초 유휴 타이머는 이 갱신 대기를 풀지 못한다(abort 신호가 갱신 대기에 전달되지 않는다). `proxy.ts` 의 SSR 선행 갱신도 시한이 없어 응답이 안 오면 문서 요청이 묶인다.

server 는 갱신을 트랜잭션 하나(외부 호출 없음)로 처리하고 최대 지연은 Hikari 풀 대기 5초(`connection-timeout: 5000`)다. 정상일 때 15초 시한이 발동할 일은 없다고 본다. 이런 멈춤이 실제로 났다는 근거는 없고 코드상 가능성이다.

## 하는 것

- [ ] `refreshAuthOnce` 의 갱신 `fetch` 직전에 15초 시한(`AbortSignal.timeout`)을 만든다. `whenActivated()` 의 prerender 대기가 시한에 먹히지 않게 `fetch` 호출 안쪽에서 만든다
- [ ] 시한 초과(`TimeoutError`)와 abort(`AbortError`)는 기존 `.catch` 로 `AuthRefreshError(false)`(일시 실패)로 접히게 하고, `.finally` 가 `refreshPromise` 를 풀어 다음 호출이 새 갱신을 시작하는지 시험으로 고정한다
- [ ] `proxy.ts` 의 SSR 선행 갱신 `fetch` 에 같은 시한을 건다. 실패는 기존 `catch` 가 쿠키를 건드리지 않고 `NextResponse.next()` 로 넘기는 경로를 그대로 쓴다. 서버 파일이 클라이언트 모듈을 import 하지 않게 한다

## 안 하는 것

* 일반 `apiFetch` 기본 시한, SSE 연결(`sse.ts`)의 갱신 대기 signal 연동, `lib/auth/server.ts` 의 `/users/me` 시한: 값과 파급이 달라 별도 판단한다.
* `AuthRefreshError` 영어 문구 정리: 시한으로 빈도가 늘 수 있는 부작용으로 열린 질문에 둔다.
* server 쪽 변경.

## 완료 기준

- [ ] `lib/api/fetcher.test.ts`: `fetch` 가 시한/abort 로 reject 되면 `expired: false` 이고 세션 게이트가 닫혀 있다(`TimeoutError`·`AbortError` 둘 다)
- [ ] 동시에 두 번 호출하면 `fetch` 가 한 번만 나가고, 시한 뒤 둘 다 reject 되며 세 번째 호출이 새 `fetch` 를 만든다
- [ ] prerender 문서에서 `prerenderingchange` 뒤에 시한이 시작된다
- [ ] 비-ok 응답의 본문을 읽다 abort 되어도 `expired` 가 `false` 로 접힌다
- [ ] `proxy.test.ts`: 갱신 `fetch` 가 `AbortError` 로 거절되면 쿠키를 건드리지 않고 `next()` 를 돌려준다
- [ ] `pnpm test:run` · `pnpm lint` · `pnpm typecheck` · `pnpm build` 통과(로컬)

## 위험과 열린 질문

* priority 는 근거 자료가 없어 `3 Medium`. 이슈 근거는 코드 읽기이고 운영의 갱신 응답 지연 분포는 미확인이다.
* 시한 뒤 일시 실패한 쿼리는 최대 2번 더 재시도된다(서버가 느릴 때 부하가 쌓일 수 있다). 영어 문구 「Authentication refresh failed.」 토스트 빈도가 늘 수 있다. `initialUser` 가 `null` 이면 갱신 시한 뒤 UI 가 잠깐 비로그인으로 보일 수 있다(게이트·로그아웃 요청은 나가지 않는다).
* 시한이 너무 짧으면 서버가 새 access 쿠키를 만든 뒤 응답을 버릴 수 있다. refresh 토큰이 고정(<issue id="d837b08e-d2ff-4cd3-8987-babdd34b6b2f" href="https://linear.app/minswon/issue/APP-624/refresh-token-회전을-없애고-값을-고정한다-1차-동작-전환">APP-624</issue>)이라 재시도는 안전하다. <issue id="d837b08e-d2ff-4cd3-8987-babdd34b6b2f" href="https://linear.app/minswon/issue/APP-624/refresh-token-회전을-없애고-값을-고정한다-1차-동작-전환">APP-624</issue> 의 운영 배포 여부는 server dev 코드로만 확인했다(운영 미확인).
* `AbortSignal.timeout` 은 Safari 16 미만에 없다(지원 하한 미확인). vitest 가짜 타이머와의 상호작용이 불확실해, 결정적 시험이 필요하면 `AbortController` + `setTimeout`(`finally` 해제)을 쓴다.

---

* 선행: 없음
* 후속: 없음
* 근거: 통합 `시간-제약/감사-2026-10-03.md` 의 web 시한 없음 항목 · 병렬 조사 3건(web 호출 전수, server 갱신 처리, 시한 파급)
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-860",
  "uuid": "37c2f7ed-ae41-4061-879d-27b42dc9ccee",
  "title": "토큰 갱신 호출에 요청 시한 — refreshAuthOnce · proxy 갱신",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-860/토큰-갱신-호출에-요청-시한-refreshauthonce-proxy-갱신",
  "gitBranchName": "feature/app-860-토큰-갱신-호출에-요청-시한-refreshauthonce-proxy",
  "createdAt": "2026-10-03T10:07:09.634Z",
  "updatedAt": "2026-10-05T08:41:53.415Z",
  "archivedAt": null,
  "completedAt": "2026-10-03T10:10:29.020Z",
  "startedAt": null,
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
      "startedAt": "2026-10-03T10:07:09.634Z",
      "endedAt": "2026-10-03T10:10:29.047Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-03T10:10:29.047Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
