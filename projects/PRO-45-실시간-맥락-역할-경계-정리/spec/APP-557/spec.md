# 실시간 정리 레일의 proposals 계약 도입

> 이 설계가 끝나면 web의 실시간 정리 레일이 server가 실제로 내는 명제 목록과 `proposal.changed` 이벤트로 다시 그려지고, web 코드 안에서 옛 「후보」 어휘가 사라진다.

- 이슈: [APP-557](https://linear.app/minswon/issue/APP-557) — 부모 없음, 선행 [APP-543](https://linear.app/minswon/issue/APP-543)
- 프로젝트: [PRO-45 실시간 맥락 역할 경계 정리](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음. web의 미러 두 벌(`heymoa-web/openapi3.yml` · `heymoa-web/asyncapi.yml`)만 정본을 따라간다
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` 의 `GET /v1/notes/{noteId}/proposals` · `GET /v1/notes/{noteId}/proposals/{proposalId}/revisions` · `contracts/specs/asyncapi-web-server.yml` 의 noteTopic 메시지 `ProposalChanged` · `TranscriptAnalysisRunApplied` · [ADR-0018](../../../../adr/0018-after-commit-best-effort.md) — 소켓 전달은 best-effort 이고 web 은 REST 로 수렴한다
- 읽은 문서: docs `origin/main @ f8cecd9`

## 문제

PRO-45 의 server 쪽(APP-543)이 실시간 맥락 후보의 public 계약을 명제(proposal) 어휘로 바꿨다. 경로·operationId·스키마 이름·필드 이름·noteTopic 메시지 이름이 바뀌었다. 정본의 diff 를 열어 대조한 결과 두 REST operation 은 이름만 바뀌었고 타입·enum·정렬 규칙·봉투는 같다. 같은 미러 갱신에 딸려 오는 다른 public 경로 넷(워크스페이스 멤버 · 알림 읽음 · 화자 지정)은 파라미터 description 만 달라졌다.

**noteTopic 메시지 둘은 이름만 바뀐 것이 아니다.** 옛 메시지가 싣던 outbox `eventId`(둘 다)와 `changeOrdinal`(`context.candidate.changed`)이 새 계약에 없다 — APP-546 이 발행을 outbox 복사본 없이 원장 행에서 투영하게 바꾸면서 메타가 사라졌고, docs 미러도 그렇게 갱신됐다. 처음 이 spec 은 「구조가 그대로」라고 적었고 그 위에 세운 첫 구현은 두 필드를 계속 필수로 요구해 정본의 예제 프레임을 전부 거부했다. codex 리뷰가 잡았다. web 이 그 메타에 기대던 자리는 둘이다 — 활동 이력의 React 키와 run 적용 이벤트의 중복 판정.

PRO-45 PRD 는 「web 은 아직 public 후보 계약을 한 곳도 쓰지 않으므로 web 이 붙기 전에 이름을 바꾼다」를 전제했다. 이 전제는 이미 깨져 있었다. web 의 APP-454 가 옛 계약(`context-candidates` · `context.candidate.changed`) 위에 실시간 정리 레일을 세웠고, 그 코드가 dev 에 있다. server pro-45 가 dev 에 오른 지금 web dev 의 레일은 다음처럼 동작한다.

| 경로 | 지금 일어나는 일 | 근거 |
|---|---|---|
| REST 스냅샷 | 옛 경로가 404 라 `apiFetch` 가 던지고 쿼리가 `isError` 로 빠진다. 레일이 빈다 | `lib/api/fetcher.ts` · `note-realtime-provider.tsx` 의 `snapshotQuery` |
| noteTopic 이벤트 | `proposal.changed` 프레임이 `noteTopicEventSchema` 의 discriminatedUnion 에 없어 파싱이 던지고, `note-topic-client.ts` 가 그 예외를 삼킨다. 조용히 무시된다 | `lib/notes/note-topic-client.ts` 의 subscribe 콜백 |

web 이 배포 창을 버티도록 둔 완화는 「모르는 필드 무시」(`contract.ts` 의 `z.object`)뿐이다. 이름이 바뀌면 그 완화는 통하지 않는다.

옛 어휘를 쓰는 web 파일은 `app/` · `components/` · `lib/`(생성물 제외) · `e2e/` 에서 31개다. 계약 어댑터 경계(`lib/notes/context-candidates/ADAPTER.md`)는 REST 훅 교체는 좁게 가두었지만, 어휘 자체는 카드·레일·전사 뷰·목·랜딩 데모·e2e 까지 퍼져 있다.

## 설계

**미러를 정본에서 다시 뜬다.** `heymoa-web/openapi3.yml` 은 `contracts/specs/openapi3-server.yml` 에서 `/internal/**` 경로와 그 경로에서만 닿는 스키마·보안 스킴을 뺀 것이고, `heymoa-web/asyncapi.yml` 은 `contracts/specs/asyncapi-web-server.yml` 을 그대로 둔 것이다. 무엇을 빼야 하는지는 web 의 `lib/api/openapi-contract.test.ts` 가 판정한다(internal 경로 0건, internal 전용 스키마·보안 스킴 없음). 손으로 고치지 않고 정본 사본에서 자른다.

**훅은 생성물이 정한다.** `pnpm orval` 이 `orval.config.ts` 의 `tags-split` 대로 server 태그 `Proposals` 아래 훅과 MSW 를 만든다. 옛 `context-candidates` 생성 디렉터리는 사라진다. 생성물은 편집하지 않는다.

**web 안의 어휘를 전면 교체한다.** `lib/notes/context-candidates/` 는 `lib/notes/proposals/` 가 되고, zod 스키마·파생 타입·reducer 상태·selector·presentation·컴포넌트·목·픽스처·e2e 의 식별자가 명제 어휘를 따른다. 필드는 계약이 정한 이름 그대로다(`proposalId` · `citations` · `runId` · `runs` · `resolvesProposalId`). web 만의 별칭을 두지 않는다.

**어댑터 경계는 그대로 쓴다.** REST 는 생성 훅 → provider 의 `select` 에서 두 겹 봉투를 벗기고 zod 를 한 번 더 지난다. WS 는 `note-topic-protocol.ts` 의 discriminatedUnion 에 `proposal.changed` 와 `transcript-analysis-run.applied` 가 들어가고 같은 zod 를 쓴다. zod 가 남는 이유와 생성 타입과의 방향성 가드는 `ADAPTER.md` 가 이미 적어 둔 절차 그대로다 — 이번에도 그 절차를 따른다.

**이벤트 메타 없이 중복을 가른다.** `proposal.changed` 의 중복·역순 판정은 이미 `(proposalId, revision)` 이었고, 활동 이력의 키도 같은 쌍으로 만든다. `transcript-analysis-run.applied` 의 중복 판정은 `range.runId` 다. reducer 상태의 「본 run 목록」이 그 키를 쓴다. 목과 테스트도 계약에 없는 필드를 싣지 않는다 — 목이 옛 메타를 더하면 파서 결함이 가려진다.

**관대함의 범위는 유지한다.** 스키마는 계속 `z.object` 로 모르는 필드를 무시한다. 배포 창에서 server 가 필드를 더하는 경우는 여전히 이 완화로 버틴다. 이름 변경은 이 완화 밖이고, 그것은 배포 순서로 받는다(아래 「실패와 되돌리기」).

**화면은 바뀌지 않는다.** 카드·레일·coverage row·전사 뷰의 생김새와 동작은 그대로다. 사용자에게 보이는 문구에 「후보」가 있으면 데이터 계약과 무관하므로 이번에 손대지 않는다.

**picture 한 장은 필요 없다.** 데이터 흐름(REST 스냅샷 + WS 이벤트 → reducer → 화면)이 그대로이고 이름만 바뀐다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 경계 매핑 — provider 의 `select` 와 WS 파서에서만 새 이름을 옛 내부 이름으로 되돌리고 나머지 코드는 「후보」로 둔다 | 파일 5~6개로 끝나지만 web 만 영원히 다른 어휘를 쓴다. PRO-45 의 목표가 「세 레포가 같은 어휘」이고, web 레일은 2주 된 코드라 지금이 바꾸기 가장 싼 시점이다 |
| 이중 수용 — WS 두 이름을 모두 파싱하고 REST 는 404 면 옛 경로로 재시도한다 | dev 는 이미 새 계약만 서빙하고 옛 경로는 server 에서 사라져 검증할 상대가 없다. 코드가 늘고 나중에 지우는 작업이 또 생긴다 |
| 실제 server 를 띄우는 짝 검사를 web 에 신설한다 | web 에는 그 기반이 없고, 계약 드리프트는 `openapi-contract.test.ts` · `contract-consistency.test.ts` 와 타입 가드가 잡는다. 실제 server 확인은 손으로 한 번 하고 완료 댓글에 남긴다 |
| 미러 갱신을 이 이슈에서 빼고 이름 교체만 한다 | 미러 없이는 훅이 생성되지 않는다. 미러가 정본보다 뒤처진 상태가 이 이슈의 원인이다 |

## 범위 밖

- 명제 어휘에 맞춘 화면 문구·디자인 재설계. 레일의 생김새는 유지한다. 필요하면 별도 이슈다
- 확정 검토·수정 화면(APP-464, PRO-34). 명제를 소비하는 다른 화면이다
- PRO-45 PRD 원문의 깨진 전제 정정. PRD 는 docs `pro-45` 브랜치에 있고 아직 main 에 없다. 이 spec 의 「문제」가 사실을 남기고, PRD 정정은 이 이슈의 finalize 때 같은 브랜치에서 한다
- `asyncapi-web-server.yml` 의 채팅 SSE 구간. 이번 정본 변경에 없다
- 같이 들어오는 다른 public 경로 넷의 화면 변경. description 만 바뀌어 훅 재생성으로 끝난다

## 실패와 되돌리기

**감지.** 계약 드리프트는 세 층에서 잡힌다. 미러가 정본과 다르면 `openapi-contract.test.ts` · `contract-consistency.test.ts` 가, zod 와 생성 타입이 갈리면 `contract.ts` 의 방향성 가드가 `tsc` 에서, 런타임 형태가 다르면 provider 의 `select` 가 던져 쿼리가 `isError` 로 빠진다. WS 프레임이 계약 밖이면 `note-topic-client.ts` 가 삼키므로 **런타임에서 조용하다** — 이것은 기존 판단(프레임 하나가 이후 이벤트를 끊지 않게)이고 유지한다. 대신 REST 정본이 `CONTEXT_SAFETY_POLL_MS` 주기로 수렴하므로 이벤트가 전부 무시돼도 레일은 늦게라도 맞는다(ADR-0018).

**배포 창.** 배포 순서는 ai → server → web 이다. server 가 새 계약으로 올라간 뒤 web 이 올라가기 전까지 레일은 REST 404 로 빈다. 이 창은 이중 수용을 버렸으므로 코드로 좁히지 않고 **server 와 web 을 함께 배포하는 것**으로 받는다. 사용자가 이 위험을 수용했다. 반대 순서(web 먼저)는 새 web 이 옛 server 에 404 를 받아 같은 모양이므로 순서를 바꿔도 창은 사라지지 않는다.

**되돌리기.** web 만의 변경이고 데이터는 건드리지 않는다. 되돌리는 비용은 squash 커밋 하나를 revert 하는 것이다. 다만 revert 하면 옛 계약으로 돌아가 dev 의 server 와 다시 어긋나므로, 되돌릴 이유가 생기면 server 를 같이 되돌려야 한다.

**픽스처.** `lib/notes/context-candidates/__fixtures__/synthetic-ledger-snapshot.json` 은 옛 계약의 실제 스냅샷이다. 키를 손으로 바꾸면 값이 어긋나도 테스트가 통과할 수 있다. 새 계약으로 server dev 에서 한 번 더 받아 갈아끼우는 것을 우선하고, 받을 수 없으면 키 치환으로 두되 그 사실을 완료 댓글에 적는다.

## 열린 질문

- [x] `synthetic-ledger-snapshot.json` 을 새 계약으로 다시 받을 수 있는가 — 구현 시점에 로컬 server 가 없어 키 치환으로 갔다. 값은 건드리지 않았고 `synthetic-ledger-snapshot.test.ts` 의 판정(카드 수 · 포화 · coverage gap)이 변경 전과 같다. 나중에 다시 받으면 픽스처만 갈아끼운다

## 성공 기준

- [ ] `heymoa-web/openapi3.yml` 의 public 경로 집합이 docs `origin/main` 의 `openapi3-server.yml` 에서 `/internal/**` 을 뺀 것과 같고, `heymoa-web/asyncapi.yml` 이 `asyncapi-web-server.yml` 과 같다
- [ ] `app/` · `components/` · `lib/`(생성물 제외) · `e2e/` 에서 `context-candidate` · `ContextCandidate` · `candidateId` · `context.candidate.changed` · `context.classification.batch.applied` 검색이 0건이다
- [ ] `lib/api/generated/` 에 `context-candidates` 디렉터리가 없고 `proposals` 디렉터리가 있다
- [ ] 기존 e2e 세 벌(`context-candidates.spec.ts` · `synthetic-ledger-rail.spec.ts` · `live-partial.spec.ts` 의 후속 이름)이 MSW 로 새 이름의 REST·WS 를 흘려 통과한다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 가 통과한다
- [ ] server dev 를 상대로 노트 화면을 열면 레일이 명제 목록을 그리고, 새 명제가 생기면 새로고침 없이 카드가 나타난다. 손으로 한 번 확인하고 완료 댓글에 적는다
