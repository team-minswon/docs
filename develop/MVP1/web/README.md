# heymoa-web — MVP1 구조

> 갱신일: **2026-07-26** · 조사 기준 커밋 **[`87e0834`](https://github.com/team-minswon/heymoa-web/commit/87e08347a31496c14fcd4f389b6841414b1c4ec6)** (`dev`, 2026-07-24)
> 파일 목록: [INDEX.md](INDEX.md) · 교차 서비스 정본: [../README.md](../README.md)

이 문서는 **무엇을 소유하고 어디에 붙어 있는가**만 적는다. 구현 상세는 위 커밋의 영구 링크로 대체한다.
아래 "확인한 사실"은 해당 커밋을 읽어 확인한 것이고, "제안"은 아직 실행되지 않은 판단이다.

---

## 확인한 사실

### 책임

heymoa-web은 HeyMoa 3-서비스 중 **유일한 사용자 접점**이다. Next.js App Router 앱이며 자체 영속 저장소를 갖지 않는다.

| 소유한다 | 소유하지 않는다 |
|---|---|
| 화면·상호작용, 라우팅, SSR/hydration 경계 | 도메인 영속 상태 — 단일 출처는 heymoa-server |
| 브라우저 전용 능력: 마이크 캡처 → PCM16 인코딩, AudioWorklet 레벨 미터 | LLM 호출·프롬프트 — heymoa-ai 소유, web은 직접 호출하지 않는다 |
| 실시간 표현 계층: STOMP 전사 이벤트 reducer, SSE 채팅 스트림 파서 | 인증 토큰 발급·검증 — server가 HttpOnly cookie로 내려준다 |
| 계약에서 생성한 API 클라이언트와 MSW 목 | `/internal/**` 경로 — `openapi3.yml`에서 제외되어 생성물에 없다 |

- 계약 우선(contract-first): [`openapi3.yml`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/openapi3.yml)(34경로·44 operation) → `pnpm orval` → TanStack Query 훅 + MSW 핸들러 + faker.
- `lib/api/generated/**`는 생성물이며 손으로 고치지 않는다. 생성 규칙은 [`orval.config.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/orval.config.ts).
- 레포 자체 규약은 [`AGENTS.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/AGENTS.md), 아키텍처 결정은 [`docs/frontend-architecture.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/frontend-architecture.md), 디자인 규약은 [`DESIGN.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/DESIGN.md)에 있다.

### 구성

| 층 | 위치 | 하는 일 |
|---|---|---|
| route | [`app/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/app) | Server Component. params 해석·서버 prefetch·`HydrationBoundary`만 한다. 워크스페이스 셸은 [`app/w/[workspaceId]/layout.tsx`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/app/w/%5BworkspaceId%5D/layout.tsx)가 소유하고, 같은 경로의 `page.tsx`는 `null`을 반환한다 |
| 전역 provider | [`app/providers.tsx`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/app/providers.tsx) | `MockProvider → QueryClientProvider → RecordingProvider → AuthProvider` 순서 고정 |
| feature UI | [`components/{workspace,notes,transcription,chat,settings,notification,auth}/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/components) | Client Component. 제품 의미를 안다 |
| primitive | [`components/ui/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/components/ui) · [`components/heymoa/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/components/heymoa) | shadcn/ui 기반. 제품 의미를 모른다 |
| 생성 API | [`lib/api/generated/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/api/generated) | 태그별 훅·모델·MSW. 태그 → 경로 대응은 [`docs/generated-api-map.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/generated-api-map.md) |
| transport | [`lib/api/fetcher.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/api/fetcher.ts) · [`lib/api/sse.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/api/sse.ts) · [`lib/transcription/socket.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/transcription/socket.ts) | REST mutator / SSE-over-POST / STOMP. 연결과 401 재발급만 알고 이벤트 의미는 모른다 |
| protocol | [`lib/transcription/protocol.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/transcription/protocol.ts) · [`lib/chat/stream-protocol.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/chat/stream-protocol.ts) | AsyncAPI 계약의 zod discriminated union. 파싱 실패는 에러다 |
| 순수 로직 | [`lib/transcription/transcript-reducer.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/transcription/transcript-reducer.ts) · [`lib/notes/meeting-state.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/notes/meeting-state.ts) · [`lib/format/date.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/format/date.ts) | 이벤트 → 화면 상태 투영, 회의 상태 판정, hydration-safe 포매팅 |
| 목 | [`lib/mocks/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/mocks) | MSW REST·WebSocket·SSE + 상태 저장 목 DB. server 없이도 전 흐름이 돈다 |

**상태 경계** — 서버 상태는 TanStack Query가 단독 소유한다. 전역 client 상태는 인증(`AuthProvider`)과 활성 녹음(`RecordingProvider`) 둘뿐이고, 20Hz 오디오 레벨은 `RecordingMeterContext`로 분리해 전사 화면이 그 주기로 리렌더되지 않게 한다. 폴링은 별도 추상화 없이 `refetchInterval` + `enabled` 게이팅으로만 한다(세션 reconcile 3s, 활성 전사 2.5s, 공유 챗 잠금).

### 입출력

```mermaid
flowchart LR
  subgraph browser["브라우저 · heymoa-web"]
    direction TB
    Route["app/** Server Component<br/>prefetch + HydrationBoundary"]
    Feature["components/** Client Component"]
    QueryLayer["TanStack Query<br/>서버 상태 단일 소유"]
    Fetcher["lib/api/fetcher.ts<br/>REST mutator · 401 refresh"]
    Sse["lib/api/sse.ts<br/>postEventStream"]
    Stomp["lib/transcription/socket.ts<br/>STOMP + PCM16"]
    Msw["lib/mocks/**<br/>MSW · NEXT_PUBLIC_API_MOCKING"]
    Route --> Feature --> QueryLayer --> Fetcher
    Feature --> Sse
    Feature --> Stomp
    Msw -. "목 모드에서 가로챔" .-> Fetcher
    Msw -. "목 모드에서 가로챔" .-> Stomp
  end

  Proxy["proxy.ts<br/>SSR 전 토큰 갱신"] --> Route
  Fetcher -->|"REST /v1/** · cookie"| Server
  Sse -->|"POST → text/event-stream"| Server
  Stomp -->|"/ws/transcriptions"| Server
  Server["heymoa-server<br/>유일한 public edge"] -->|"내부 REST · SSE passthrough"| Ai["heymoa-ai"]
  Server -->|"302 OAuth"| Ext["Google · Linear · GitHub"]
```

**들어오는 것**

| 경계 | 방식 | 코드 |
|---|---|---|
| REST `/v1/**` | `access_token` cookie, 401 시 `/v1/auth/refresh` 후 1회 재시도 | [`lib/api/fetcher.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/api/fetcher.ts) |
| 실시간 전사 | STOMP over WebSocket, `{API_BASE_URL}/ws/transcriptions` | [`components/transcription/recording-provider.tsx`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/components/transcription/recording-provider.tsx) |
| 챗봇 응답 2종 | SSE-over-POST. `EventSource`는 GET 전용이고 orval은 스트리밍 훅을 만들지 못해 수기 구현 | [`lib/api/sse.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/api/sse.ts) |
| SSR 인증 | `proxy.ts`가 렌더 전 만료 판정 후 갱신 쿠키를 요청·응답 양쪽에 병합 | [`proxy.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/proxy.ts) |
| OAuth 복귀 | Google 로그인·워크스페이스 연동 모두 server의 302를 타므로 `window.location` 이동 | [`lib/auth/paths.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/auth/paths.ts) |

**나가는 것** — 사용자 화면과, 마이크에서 만든 PCM16 프레임(기본 24kHz 리샘플·100ms 배치)이다. 배치는 40–100ms 범위로 강제되고 STOMP 백로그가 96KB를 넘으면 전송을 조인다. 인코딩은 [`lib/transcription/audio.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/transcription/audio.ts).

**server/ai와의 계약** — web은 heymoa-ai를 직접 호출하지 않는다. 계약 정본은 이 저장소의 [contracts/](../contracts/README.md)이고, 레포 안의 `openapi3.yml`·`asyncapi.yml`은 그 미러다. `openapi3.yml`은 [`contracts/openapi3-server.yml`](../contracts/openapi3-server.yml)에서 `/internal/**` 3경로를 제거한 사본이며 손으로 고치지 않는다.

**생성 훅을 쓸 수 없는 3개 operation**(확인됨, `docs/generated-api-map.md` 근거):

| operation | 이유 | 대신 쓰는 것 |
|---|---|---|
| `POST /v1/agent-chats/{chatId}/messages` | 응답이 `text/event-stream` | `postEventStream()` |
| `POST /v1/notes/{noteId}/chat/messages` | 응답이 `text/event-stream` | `postEventStream()` |
| `GET .../integrations/{provider}/authorize` | 302 리다이렉트 — 본문이 HTML이라 JSON 파싱이 깨진다 | `window.location` 이동 |

### 인프라 의존성

| 종류 | 값 | 근거 |
|---|---|---|
| 런타임 | Next.js `16.2.11` · React `19.2.4` · TypeScript 5 · pnpm | [`package.json`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/package.json) |
| 환경 변수 | `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_API_MOCKING` — 코드가 참조하는 것은 이 둘뿐 | [`.env.example`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/.env.example) |
| 미들웨어 | Next.js 16이라 `proxy.ts`를 쓴다. `middleware.ts`를 만들면 404 루프가 난다 | [`AGENTS.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/AGENTS.md) |
| 브라우저 능력 | `getUserMedia`, `AudioWorklet`, WebSocket, `ReadableStream` — 녹음은 마이크 권한 필수 | [`lib/transcription/audio.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/transcription/audio.ts) |
| 외부 스크립트 | `@vercel/analytics`, `@vercel/speed-insights`, Google Analytics `G-YL06KCCE4N` | [`app/layout.tsx`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/app/layout.tsx) |
| 폰트 | `next/font/google` — Inter · Geist Mono · EB Garamond (빌드 시 fetch) | [`app/layout.tsx`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/app/layout.tsx) |
| 서비스 도메인 | `https://heymoa.app` | [`lib/site.ts`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/lib/site.ts) |

**목 모드는 인프라 의존을 0으로 만든다.** `NEXT_PUBLIC_API_MOCKING=enabled`면 REST·WebSocket·SSE 전부를 MSW가 처리하고, SSR 경로에서는 `getCurrentUserForSsr()`이 고정 목 사용자를 돌려주며, `proxy.ts`의 토큰 갱신은 건너뛴다. 즉 **server 없이도 전 흐름이 브라우저에서 돈다** — 마이크 권한만 실제로 필요하다.

### 검증

CI 워크플로는 레포에 없다(`.github/` 없음 — 확인됨). 커밋 전 로컬에서 다음을 실행하는 것이 규약이다.

```bash
pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e
```

`pnpm build`는 Next가 포함하는 파일만 타입 체크하므로 `pnpm typecheck`가 따로 필요하고, `pnpm test:e2e`(Playwright)는 vitest(jsdom)가 지나지 않는 MSW 서비스 워커 경로를 덮는다. 계약을 바꾼 경우 `pnpm orval`과 `pnpm asyncapi:validate`를 추가로 돌린다. 기준 커밋에 테스트 파일 64개가 있다.

### MVP1 산출물

MVP1 web 이슈 대응은 [pm/6-sprints/mvp-1-baseline.md](../../../pm/6-sprints/mvp-1-baseline.md)의 web 표가 정본이다. 각 이슈의 설계·계획 원문은 레포 안에 남아 있다.

- 설계 스펙: [`docs/superpowers/specs/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/superpowers/specs)
- 실행 계획: [`docs/superpowers/plans/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/superpowers/plans)
- 화면별 기능 노트: [`docs/`](https://github.com/team-minswon/heymoa-web/tree/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs) — `meeting-end-summary.md` · `shared-chat.md` · `personal-chat.md` · `tool-approval.md` · `integrations-notifications-members.md` · `note-hub-side-panel.md`
- operation → 화면 → 실패 표시 매핑: [`docs/api-surface.md`](https://github.com/team-minswon/heymoa-web/blob/87e08347a31496c14fcd4f389b6841414b1c4ec6/docs/api-surface.md)

### 알려진 결함

- **공유 챗봇 `chatKind` 정합 (APP-172)** — MVP1 → 2 이월. 원장은 [pm/2-product/open-issues.md](../../../pm/2-product/open-issues.md).

---

## 제안 (아직 실행되지 않음)

- **배포 경로가 레포에 기록되어 있지 않다.** `@vercel/analytics`·`@vercel/speed-insights`와 `heymoa.app` 도메인이 Vercel 호스팅을 가리키지만, `vercel.json`도 `.github/workflows/`도 없어 **어디서 어떻게 빌드·배포되는지 레포만으로는 확인할 수 없다.** 배포 주체·환경 변수 주입 지점을 [../README.md](../README.md)의 인프라 절에 한 번만 적고 여기서는 링크하는 편이 낫다.
- **검증 체크리스트가 사람 손에만 의존한다.** 규약은 `AGENTS.md`에 있지만 이를 강제하는 CI가 없다. MVP2에서 `pnpm test:run && lint && typecheck && build` 최소 게이트를 붙이는 것을 제안한다.
- **`NEXT_PUBLIC_API_BASE_URL`이 비면 조용히 저하된다.** `isAuthApiConfigured`가 `false`가 되어 로그인 버튼이 비활성으로 떨어지고 SSR 사용자 조회가 `null`을 반환한다. 배포 시점 환경 변수 검증을 두는 편이 낫다.

---

## 참조

- 파일 목록: [INDEX.md](INDEX.md)
- 교차 서비스 정본: [../README.md](../README.md)
- 계약 registry: [contracts/README.md](../contracts/README.md)
- 3-서비스 설계 근거: [superpowers/specs/2026-07-21-heymoa-service-contracts-design.md](../../../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md)
- 채팅 요청 경로: [contracts/agent-chat-flow.md](../contracts/agent-chat-flow.md)
