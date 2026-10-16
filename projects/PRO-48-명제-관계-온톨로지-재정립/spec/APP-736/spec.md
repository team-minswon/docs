# 실시간 명제 분리·연결 운영 — 폴링 소비 · 시도 로그 · 규칙·Jev 필터 · Jev 관계 판정

갱신: 2026-10-03

> **현재 상태** (기준: heymoa-ai `origin/dev @ 7e88aa35`, 2026-10-03)
>
> - **소비·시도 로그·재처리는 이 문서대로 들어갔다.** 1 초 폴링, `STARTED → PROCESSED / FAILED` 시도 로그, 배달 상한 3, backoff 30~1800 초, `scripts/live_reprocess.py` 가 그대로다(#197, APP-600 에 흡수).
> - **필터·게이트·관계는 착륙 뒤 다르게 바뀌었다.** 게이트 두 벌은 300 토큰/20 초 하나와 6 초 조용함 게이트로 합쳐졌다(APP-775 #226, APP-761 #235). 새 명제 거름은 Jev 대신 모델 정밀 판정이 맡는다(APP-773 #224). 관계 판정은 분류 cycle 밖 흐름이 되었고, 관계 이력은 서버가 아니라 heymoa-ai DB 에 쌓인다(APP-775 #206·#218). `LIVE_RELATIONS_ENABLED` 코드 기본값은 이제 **켬**이다(APP-774 #222).
> - 관련 이슈: APP-736(완료, APP-600 #197 에 흡수) · APP-737(보관, APP-766 이 흡수) · APP-761 · APP-762(보관) · APP-766 · APP-773 · APP-775 · APP-601.

## 한눈에 — 설계와 지금 코드

| 항목 | 이 문서의 설계 | 지금 코드 | 판정 |
|---|---|---|---|
| 전사 소비 | 1 초 폴링, follow-list ＋ `/transcript` | 같음 (`policies/heymoa.yml` `live.poll_interval_seconds: 1.0`) | 그대로 |
| 시도 기록 | `STARTED`·`PROCESSED`·`FAILED` 로그 | 같음 (`domain/value_objects/live_dispatch.py` `AttemptStatus`) | 그대로 |
| 재처리 | 배달 상한 3, backoff 30 초 두 배·상한 1800 초, 포기선 없음 | 같음 (`heymoa.yml` `delivery_limit`·`reprocess_backoff_*`) | 그대로 |
| 회의 겹침 막기 | 회의별 advisory lock | 회의당 열린 시도 하나(부분 유니크 인덱스)로 바뀜 (`docs/decisions/2026-09-30-live-open-attempt-guard.md`, APP-766 #199) | 다르게 |
| 배치 게이트 | 관계 꺼짐 300/20 · 켜짐 150/30 두 벌 | 300/20 하나 ＋ 조용함 6 초 (`heymoa.yml` `live.gate`) | 다르게 |
| 새 명제 거름 | 답변 규칙 ＋ Jev Noul 하나 | 답변 규칙 ＋ 모델 정밀 판정(`judge_source: model`). Jev 는 새 명제 거름에서 빠짐 (`policies/live.yml` `precision_judge`) | 다르게 |
| 관계 판정 위치 | 분류 cycle 안, 도착 명제마다 | cycle 밖 별도 흐름. 적용 신호와 5 초 폴링으로 시작 (`application/services/relations/flow.py`, `heymoa.yml` `relation_poll_seconds`) | 다르게 |
| 관계 이력 저장 | 서버 relation-events(APP-606) | heymoa-ai DB `relation_events` 표. `RELATION_LEDGER=database` 기본 (`infrastructure/config/settings.py`, 마이그레이션 0024) | 다르게 |
| 관계 스위치 기본값 | 꺼짐 | 코드 기본 **켬**. 운영 시크릿 값은 미확인 (`settings.py` `live_relations_enabled`) | 다르게 |
| 마이그레이션 | `0020` 하나 | `0020` 뒤로 `0022`(실행 임대)·`0024`(관계 원장)·`0025`(관계 임대)가 더 붙음 (`migrations/versions/`) | 다르게 |

## 2026-09-29 착륙 때 바뀐 것

spec 원안과 첫 착륙(#197) 사이에 바뀐 것이다.

| 무엇 | spec 원안 | 착륙 |
|---|---|---|
| 전사 소비 | Valkey Stream · consumer group · 서버 발행 표시·스위퍼 | 1 초 폴링. follow-list 로 회의를 고르고 `/transcript` 로 읽음. 서버 계약·코드 변경 없음 |
| 재처리 | pending 을 `XAUTOCLAIM`, `FAILED` 구간을 XADD 로 재발행 | 폴링이 `next_attempt_at` 지난 구간을 REST 로 다시 읽어 재처리 intake 에 넣음 |
| 운영자 개입 | 운영자 트리거 없음 | `scripts/live_reprocess.py`가 `pull_waiting`으로 `next_attempt_at`만 당김. 회의 종료 때도 같은 동작 |
| 게이트·지연 | 관계 포함 150 토큰/30 초 하나 | 관계 꺼짐 300/20, 켜짐 150/30. 체감 지연 p95 30 초·처리 지연 p95 15 초는 지표 |
| 판정·관계 | TypeSafe 전송 미정, 관계 기본 켬 | `judge_enabled: true`, 회의 본문을 TypeSafe 로 보냄. 관계는 기본 꺼짐이며 APP-737 뒤에 켬 |

## 착륙 뒤 바뀐 것 (2026-09-30 ~ 10-02)

| 날짜 | 이슈·PR | 무엇이 바뀌었나 |
|---|---|---|
| 09-30 | APP-766 #199 (APP-737 흡수) | 모델 호출 동안 DB 연결을 쥐지 않는다. advisory lock 을 지우고 열린 시도 하나가 잠금 노릇을 한다. tick 장벽도 없앴다 |
| 10-01 | APP-774·APP-775 #206 | 관계 판정을 분류 cycle 밖 그래프로 뺐다. 회의당 하나만 돌고, 도는 사이 온 변화는 합쳐 한 번 더 돈다 |
| 10-01 | APP-775 #218 | 관계 이력을 heymoa-ai DB `relation_events` 에 쌓는다(0024). 서버 API 를 기다리지 않는다 |
| 10-01 | APP-774 #222 | `LIVE_RELATIONS_ENABLED` 코드 기본값을 켬으로 바꿨다 |
| 10-02 | APP-773 #224 | 분류를 추출 → 정밀 판정 두 단계로 나눴다. `judge_source: model` 이면 Jev 가 새 명제 거름에서 빠진다 |
| 10-02 | APP-775 #226 | 관계용 게이트(150/30)를 지우고 300/20 하나로 합쳤다 |
| 10-02 | APP-775 #227 | 관계를 켠 배포에서 사고가 났다(아래 「연결」). 진행 중 회의만 판정하고 회의 임대(0025)를 둔 뒤, 운영 시크릿으로 관계를 껐다 |
| 10-02 | APP-761 #235 | 마지막 발화 뒤 6 초 조용하면 20 초를 기다리지 않고 배치를 세운다(`quiet_seconds: 6.0`) |

- 이슈: [APP-736](https://linear.app/minswon/issue/APP-736) — 부모 [APP-600](https://linear.app/minswon/issue/APP-600)
- 프로젝트: PRO-48 명제·관계 온톨로지와 AI workflow 품질 고도화
- 영향받는 서비스: heymoa-ai — heymoa-server · web 은 없음
- 계약 변경: 없음. 기존 REST 계약(`contracts/specs/openapi3-server.yml`·`openapi3-ai.yml`)을 그대로 쓴다
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` 의 `applyTranscriptAnalysisRun` · [ADR-0008](../../../../adr/0008-analysis-results-table-is-idempotency-cache.md)(서버 결과 표가 멱등 캐시) · heymoa-ai `docs/decisions/2026-09-29-live-polling-reprocess.md` · `docs/decisions/2026-09-29-live-batch-gate-without-relations.md`(10-02 갱신) · `docs/decisions/2026-09-30-live-open-attempt-guard.md` · `docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`
- 읽은 문서: docs `origin/main @ 82418ef` · PRD `origin/docs/pro-48/proposition-relation-ontology @ d0a55c0` · APP-600 spec `origin/docs/app-600/live-proposition-retrieval @ d086464` · heymoa-ai 착륙 PR #197 · 현재 상태 대조 heymoa-ai `origin/dev @ 7e88aa35`

## 문제

실시간 lane(회의 중 명제를 만드는 처리 줄기)은 이렇게 돈다. 확정 전사를 1 초 폴링으로 끌어오고, 배치로 자르고, LLM 을 한 번 불러 명제를 만들고, 서버에 apply(적용 요청)한다.

원안은 이 소비를 Valkey Stream 으로 바꾸려 했다. 그러나 서버 발행·스위퍼·계약이 없었고, 배포 정책도 스트림 소비를 끈 상태였다. 재처리 relay 만 스트림에 묶으면 착륙 경로에서 `FAILED` 대기 칸을 다시 들 수 없다.

### 실측

| 무엇 | 실측 | 어떻게 쟀나 |
|---|---|---|
| 생성량 | 운영 학생 모델이 실제 한국어 12 세션에서 발화당 명제 0.49 개, 95 세션 전체에서 0.23 개(세션 중앙값 0.23, 최대 1.6) | `tests/replay` 로 게이트에 학생 분류기를 올려 재생 |
| 운영 게이트의 실제 모양 | 95 세션에서 배치 평균 2.85 줄, 1 줄 배치 29%. 시간 게이트가 83% 를 터뜨린다 | 같은 재생기에 FakeClassifier, 문턱 12 종 |
| 게이트를 올리면 | 300 토큰/40 초에서 명제 −27%, cycle −51%. 12 세션 두 회차 11승 1패 | 위 재생, 골든 없는 항만 |
| 관계 구조 | 배치 3 ＋ 묶어 묻기가 cycle 당 관계 호출 초과 0, 커버리지 45% → 70%. Jev 문턱 0.3 에서 간선·커버리지·손댈 명제가 LLM 판정과 못 가르고 지연 p50 225ms | g8 골든 셋(회의 8), 조건마다 세 회차 부호 검정 |
| 필터 | 「바로 앞 발화가 물음이고 근거 발화는 물음이 아닌 명제」 규칙이 지울 것 31% 를 손실 4% 로. Jev Noul 하나가 지울 것을 AUC 0.81 로 가른다 | g8 학생 회차 12 개, 명제 936 개 |
| 처리 지연 | 95 세션 3,335 cycle 에서 p95 7.4 초 · p99 9.7 초 · 15 초 초과 0.39% | 재생의 `cycleMsSamples` |
| 착륙 검증 | 명제 747 → 437(−42%), 회의별 12–0. pair 33 passed | 실제 회의 12 세션 재생 · 서버 dev 와 짝 검사 |
| 착륙 뒤: 조용함 게이트 6 초 | 체감 p95 29.2 → 24.0 초(12–0), 명제 +8%, 토큰 1.44 배. 3 초는 13.2 초였으나 명제 +19%·토큰 1.89 배로 탈락 | 12 세션 재생 (APP-761 #235 커밋 메시지, `heymoa.yml` 주석) |
| 착륙 뒤: 게이트 하나로 | 관계 쌍 102 대 114(−10%, 흔들림 안), 체감 p95 30~32 초 대 39~40 초 | 운영 모델 재생, 회의 3 × 게이트 둘 (APP-775 #226 커밋 메시지) |

### 구조 진단

코드에서 읽었다. 논리 오류가 나는 자리 다섯 중 넷이 「AI 가 서버 것을 한 벌 더 들고 맞추는」 구조에서 나온다. 아래는 착륙 **전** 모습이다.

| 자리 | 그때 | 대가 |
|---|---|---|
| 시도 원장 두 벌 | `live_context_attempts` 가 서버 `transcript_analysis_runs` 와 같은 `runId` 로 상태 6 종·재시도·payload 를 든다 | 회수·정합 코드와 전이 규칙이 겹친다 |
| 쓰기 도중 떨어지는 마감 | cycle kill 이 apply 직후 기록 중에 떨어질 수 있어 durable 전이를 shield 하고 재생한다 | `deadlines`·`transitions`·`reconciliation` |
| 가짜 실패 | AI 가 전부 걸러 「변경 0·버림 n」을 보내면 서버가 거절로 해석하고 AI 는 실패로 닫는다 | 같은 발화를 다시 처리한다 |
| 피드 루프 | cycle 이 방금 만든 명제를 서버에서 커서로 되받아 색인한다 | 커서·정지 플래그·인스턴스 간 잠금·이중 소비 |
| 폴링 휴리스틱 | 빈 답 건너뛰기 계단, 목록 밖 회의 휴면 | discovery 의 타이밍 규칙, 정책 값 셋 |

짐작 둘이 남는다.

- 실제 회의에서 Jev 점수가 합성 셋보다 낮게 몰리는 원인은 사람 판정 전까지 모른다.
- 관계 간선의 질은 수로만 봤다. 정답률은 사람 판정 60 개가 남아 있다.

## 설계

**경계.** 서버는 저장·멱등·원장 불변식을 맡는다. AI 는 판정·배치 게이트·소비 커서를 맡는다. 서버 것을 AI 가 복제하지 않는다.

지금 코드의 흐름은 아래와 같다. 관계 판정은 분류 cycle 이 끝난 뒤 따로 돈다(APP-775).

```mermaid
sequenceDiagram
    participant S as 서버
    participant L as 실시간 처리기
    participant M as 추출 모델
    participant P as 정밀 판정 모델
    participant R as 관계 흐름
    participant J as Jev 판정기
    participant D as heymoa-ai DB
    L->>S: 진행 중 회의와 원장 회의 조회
    L->>S: 대기 칸 구간 또는 워터마크 다음 전사 조회
    L->>L: 300 토큰 · 20 초 · 조용함 6 초로 배치
    L->>D: 회의당 열린 시도 하나 열기
    L->>M: 명제 · 종류 · 근거 추출
    L->>P: 새 결정 · 할 일 · 현안 정밀 판정
    L->>L: 답변 규칙 적용
    L->>S: 명제 변경 적용
    S-->>L: 적용 결과
    L->>D: 시도 닫기
    opt 관계 스위치가 켜져 있을 때
        L-->>R: 적용 신호 또는 5 초 폴링
        R->>D: 회의 임대 잡기
        R->>J: 도착 명제와 후보의 관계 판정
        R->>D: 관계 사건 덧붙이기
    end
    Note over L: 실패는 같은 구간을 바로 다시 들고<br/>상한 3 에 닿으면 대기 칸으로 옮긴다
    Note over L,S: 대기 칸은 시간이 되거나 운영자 · 회의 종료가 당기면<br/>REST 로 다시 읽는다
```

### 소비

`poll_interval_seconds`(1 초)마다 discovery 로 볼 회의를 고르고 `/transcript` 로 워터마크 다음을 읽는다. 서버 follow-list 는 진행 중 회의와 원장에 남은 회의를 준다. 목록 밖 원장 회의는 `noteId` 로 콕 집어 묻는다.

만들지 않는 것: Valkey Stream·consumer group·`XREADGROUP`·`XAUTOCLAIM`·서버 발행 표시·스위퍼·`heymoa:live:{noteId}` 채널. 서버 계약과 코드는 바꾸지 않는다.

### 배치

- **폐기 — 게이트 두 벌.** 원래는 `LIVE_RELATIONS_ENABLED` 로 게이트 두 벌(꺼짐 300/20, 켜짐 150/30)을 골랐다. 관계 판정이 cycle 밖으로 빠지면서 관계 호출 수가 배치 크기와 무관해졌기 때문에 지웠다(APP-775 #226, `docs/decisions/2026-09-29-live-batch-gate-without-relations.md` 10-02 갱신).
- **지금.** 게이트는 300 토큰 / 20 초 하나다. 마지막 발화 뒤 6 초가 조용하면 20 초를 기다리지 않고 배치를 세운다(`policies/heymoa.yml` `live.gate.quiet_seconds`, APP-761 #235).
- 실제 회의는 토큰 300 이 거의 차지 않는다. 그래서 시간 상한이 곧 게이트다.
- **아직 구현 안 됨 — 스마트 배칭.** 도는 cycle 이 없으면 의미 단위 끝에서 곧바로 시작하는 group commit 과 처리·문맥 창 분리는 APP-762 에 있었다. APP-762 는 보관됐고 조용함 게이트가 그 자리를 일부 대신한다. 이후 계획은 미확인이다.

### 시도

시도는 상태 기계가 아니라 로그다. 상태는 셋뿐이고 배달 횟수만 붙는다.

```mermaid
stateDiagram-v2
    [*] --> STARTED: 회의당 열린 시도 하나
    STARTED --> PROCESSED: 적용 성공<br/>또는 변경 0 개
    STARTED --> FAILED: 모델 실패<br/>배달 상한 3 도달
    STARTED --> STARTED: 상한 전 실패<br/>같은 구간 다시 들기
    FAILED --> STARTED: next_attempt_at 지남<br/>또는 pull_waiting
    PROCESSED --> [*]
```

- 배달 상한은 3 이다(`heymoa.yml` `live.delivery_limit`).
- 서버 apply 는 `runId` 로 멱등이다. 결과를 모르면 `recover_run(runId)` 로 되묻는다.
- 마감은 모델 호출과 판정 호출에만 건다(`model_timeout_seconds: 60`, `judge_timeout_seconds: 10`). 쓰기는 끝까지 한다.
- 처리 지연 p95 15 초와, 배치 대기를 더한 체감 지연 p95 30 초는 지표다. kill 선이 아니다.
- **다르게 들어감 — 회의 겹침 막기.** 회의별 advisory lock 대신 시도 로그의 부분 유니크 인덱스(`ix_live_context_attempts_open`, 회의당 `STARTED` 하나)가 잠금이다. 모델을 부르기 전에 시도를 열고, 이미 열려 있으면 그 태스크는 멈춘다. 죽은 태스크의 시도는 `attempt_stale_seconds`(180 초)로 가린다(`docs/decisions/2026-09-30-live-open-attempt-guard.md`, APP-766 #199).

### 재시도와 재처리

결론: 실패 구간은 같은 폴링이 다시 든다. 포기선은 없다.

1. 실패한 배치는 워터마크를 그대로 둔다. 다음 tick 이 같은 구간을 다시 든다.
2. 배달 상한에 닿으면 `FAILED` 대기 칸으로 옮긴다. 워터마크는 전진시켜 다음 배치를 막지 않는다.
3. `next_attempt_at` 이 지나면 폴링이 그 구간을 `/transcript` 로 다시 읽는다. 아직 `PROCESSED` 가 덮지 않은 줄만 재처리 intake 에 넣는다.
4. backoff 는 30 초부터 회차마다 두 배로 늘고 1800 초에서 멈춘다(`reprocess_backoff_seconds`·`reprocess_backoff_max_seconds`).
5. 회의 종료를 처음 보면 `pull_waiting` 으로 대기 칸을 지금으로 당긴다.
6. 회의 뒤 분석 준비 판정은 덮이지 않은 대기 구간이 있으면 `NOT_READY` 다.

운영자는 `scripts/live_reprocess.py` 로 회의 또는 구간을 지정한다. 이 명령은 `pull_waiting` 으로 `next_attempt_at` 만 당긴다. 직접 처리하거나 재발행하지 않는다. 이미 닫힌 구간은 다시 들지 않는다.

필터가 버린 명제와 변경 0 개 배치는 실패가 아니다.

### 빈 배치

변경 0 개 배치도 apply 한다. 서버가 변경 0·버림 있는 run 을 `REJECTED_OUTPUT` 으로 닫아도 AI 는 `ApplyStatus.is_applied` 로 처리 완료로 읽는다. 회의 뒤 준비 판정도 그 run 을 성공 반영으로 센다.

### 색인

apply 응답은 명제 id 를 싣지 않는다. 그래서 cycle 머리에서 서버 스냅숏의 명제를 `candidate_index`(후보 검색용 색인)에 넣는다. 임베딩과 끝난 회의의 마지막 명제는 cycle 밖 색인 작업이 채운다(`heymoa.yml` `index_interval_seconds: 5.0`). 피드 루프는 없앤다.

### 분리와 필터

결론: 추출 프롬프트는 그대로 두고, 답변 규칙과 정밀 판정이 새 명제를 거른다.

- **그대로.** 기존 분류 호출과 프롬프트(`live/context`)를 유지한다.
- **그대로 — 답변 규칙.** 「근거 발화 바로 앞이 물음이고 근거 발화 자체는 물음이 아닌 명제」를 코드 규칙으로 버린다(`application/services/live/screening.py`).
- **다르게 들어감 — 새 명제 거름.** 원안은 `judge_enabled: true` 로 새 명제마다 Jev Noul 하나를 묻는 것이었다. 지금은 분류 그래프의 `precision-judge` 노드(정밀 판정)가 새 결정·할 일·현안을 한 호출로 다시 보고 유지·종류 변경·버림을 정한다(`policies/live.yml` `precision_judge`, `judge_source: model`, 상한 8 개·15 초, APP-773 #224). 이유는 한 프롬프트에 추출과 거르기를 함께 시키면 놓친 결정·할 일이 2.4 배(13 회의 두 회차 합 12 → 29)였기 때문이다(`docs/issues/APP-773-two-stage-classification/plan.md`).
- 정밀 판정 호출이 실패하거나 상한을 넘으면 추출 결과를 그대로 쓴다.
- Jev 명제 거름 코드는 남아 있다. `judge_source: jev` 로 돌리면 다시 쓴다. 되돌리는 조건은 실제 회의 재생에서 놓친 결정·할 일이 판정 없는 추출보다 늘 때다.
- `judge_enabled: true` 는 그대로다(`heymoa.yml`). 지금은 주로 관계 판정자(Jev)를 세우는 스위치로 쓰인다. 회의 본문은 계속 TypeSafe 로 간다.
- Jev 실패·timeout 은 통과로 처리해 lane 을 계속 돌린다.

### 연결

결론: 관계 판정은 cycle 밖 흐름이고, 이력은 heymoa-ai DB 에 쌓이며, 코드 기본값은 켬이다. 운영에서 켜져 있는지는 미확인이다.

- **원안(폐기).** 관계 판정을 `LIVE_RELATIONS_ENABLED` 기본 꺼짐으로 착륙시키고, 서버 relation-events 본 구현 APP-606 뒤 APP-737 에서 켠다. 켜면 도착 명제와 후보를 Jev 로 판정하고 `gate_with_relations` 를 쓴다. — 폐기 이유: 관계 판정이 cycle 밖으로 빠졌고, 서버 API 대신 AI DB 원장을 쓰기로 했다(사용자 결정 2026-10-01). APP-737 은 APP-766 이 흡수한 뒤 보관됐다.
- **지금 — 위치.** 관계 판정은 분류 cycle 밖 그래프다. 적용 신호와 5 초 폴링으로 시작하고, 회의당 하나만 돈다. 도는 사이 온 변화는 합쳐 두었다가 한 번 더 돈다(APP-775 #206, `application/services/relations/flow.py`).
- **지금 — 판정자.** `policies/relations.yml` 의 `judge: jev` 다. Jev 판정자가 조립돼 있지 않으면 LLM 으로 물러선다(`infrastructure/container/live_lanes.py`).
- **지금 — 이력.** heymoa-ai DB `relation_events` 표에 쌓는다(마이그레이션 0024). `RELATION_LEDGER=database` 가 기본이고 `server` 로 바꾸면 서버 API 어댑터를 쓴다. 최종 관계는 회의 뒤 분석의 RELATIONS callback 본문으로 서버에 간다(`docs/decisions/2026-10-01-relation-ledger-in-ai-db.md`).
- **지금 — 사고와 방어.** 10-02 01:00 KST 배포에서 관계를 켜자 20 분 동안 Jev 판정 3,598 회·대기 40,721 건·원장 충돌 205 건이 났다. 끝난 회의 명제를 소급 판정했고, 두 태스크가 같은 회의를 겨뤘다. 그 뒤 진행 중 회의만 판정하고, 판정 전에 회의 임대(0025)를 잡는다(APP-775 #227 커밋 메시지).
- **지금 — 스위치.** 코드 기본값은 켬이다(`infrastructure/config/settings.py` `live_relations_enabled`, APP-774 #222). #227 은 운영 시크릿으로 「APP-601 뒤까지」 껐고, APP-601(#229)은 「배포 뒤 켤지 정한다」고 남겼다. **지금 운영 값은 미확인이다.**

### 남는 AI 상태와 마이그레이션

- 노트당 `live_context_progress` 셋(워터마크·경계·lane 상태)과 `live_context_attempts` 시도 로그 하나가 남는다.
- 피드 커서·정지 플래그·payload·재발행 횟수 열은 지운다.
- 이 이슈의 마이그레이션은 dev 의 `0018`·`0019` 뒤를 잇는 `0020` 하나다(`migrations/versions/0020_live_attempt_log.py`).
- 그 뒤 다른 이슈가 붙인 것: `0022_run_leases`(APP-766, 회의·프로젝트 분석 실행 임대) · `0024_relation_events`(APP-775, 관계 원장) · `0025_relation_leases`(APP-775, 관계 흐름 회의 임대). `0021`·`0023` 은 실시간 lane 과 무관하다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| Valkey Stream 소비 | 서버 발행·스위퍼·계약이 없고 실제 배포 경로는 폴링뿐이었다. 재처리까지 스트림에 묶으면 대기 칸이 다시 들지 않는다 |
| SQS FIFO | 노트별 순서·재시도·죽은 편지가 내장돼 있지만 서버·AI 양쪽에 새 의존과 IAM 이 붙는다 |
| 폴링 완전 제거 | 현재 서버가 전사를 발행하지 않으므로 소비 경로가 사라진다 |
| 시도 상태 기계를 유지하고 재처리만 추가 | 재처리의 절반이 가짜 실패를 되돌리는 일이 된다. 서버 원장과 중복되는 전이를 지우는 편이 작다 |
| 관계를 LLM 묶어 묻기로 제품화 | 구조 지표가 Jev 와 같고 호출과 프롬프트·스키마 제품화가 더 든다 |
| Jev 물음을 셋으로 쪼개고 가중 적합 | 실측 AUC 0.75 대 단일 0.81 |
| 세 칸(버림·검토·확정) 첫 배포 | 실제 회의에서 확정 0.9 이상이 4~7% 라 표시가 정보를 못 준다 |
| 관계를 명제 `metadata` 에 실어 서버 API 없이 | PRD 의 「관계 이력 정본은 서버」와 승인·기각 생애주기를 못 지킨다. (이후 AI DB 작업 원장 ＋ 회의 뒤 본문 전달로 정본 요건을 맞췄다 — `2026-10-01-relation-ledger-in-ai-db.md`) |
| 마감 15 초를 kill 로 | 목표를 마감으로 쓰면 꼬리를 버려 명제를 잃는다. 목표는 지표, 마감은 호출 timeout 뿐이다 |
| 한 프롬프트에 추출과 거르기를 함께 (착륙 뒤 APP-773 에서 검토) | 잡음은 55~70% 줄었지만 놓친 결정·할 일이 2.4 배였다 |

## 범위 밖

| 항목 | 그때 계획 | 지금 |
|---|---|---|
| 서버 relation-events 본 구현과 AI 연결 | APP-606 · APP-737. 그 전까지 관계 스위치는 꺼 둠 | APP-737 보관. 관계 이력은 AI DB 로 감. 서버 API 전환 조건은 웹 실시간 표시가 필요할 때 |
| 모델 호출 동안 DB 연결을 쥐지 않는 변경 | [APP-766](https://linear.app/minswon/issue/APP-766) | 들어감(#199) |
| 게이트 스마트 배칭과 Fargate 확장 | [APP-761](https://linear.app/minswon/issue/APP-761) | 조용함 게이트 6 초는 들어감(#235). Fargate 자동 확장은 아직 구현 안 됨. 스마트 배칭(APP-762)은 보관 |
| 명제 종류 정의 문장과 프롬프트 compiler | 부모 APP-600 | APP-600 spec 의 「현재 상태」 참조 |
| 화면 | [APP-607](https://linear.app/minswon/issue/APP-607). 점수는 화면에 보이지 않는다 | 변화 없음 |
| 확정 칸과 문턱 재적합 | 사용자 승인·삭제 기록이 쌓인 뒤 | 변화 없음 |
| 회의 뒤 분석·채팅 lane 의 같은 정리 | 이 spec 은 실시간 lane 만 다룬다 | 회의 뒤 분석은 APP-774 가 실행 임대·LangGraph 로 따로 정리했다 |

## 실패와 되돌리기

| 변경 | 실패 감지 | 되돌리는 방법과 비용 | 못 되돌리는 지점 |
|---|---|---|---|
| 폴링 소비 | follow-list 와 `/transcript` 오류, 워터마크 정체, 체감 지연 p95 | 기존 REST 경로 안에서 discovery·게이트 정책을 조정한다 | 없음. 전사 원본은 서버 DB 에 있다 |
| 시도 로그와 대기 칸 | `FAILED` 잔량, 같은 구간의 재처리 회차, `recover_run` 호출 수 | `0020` down. 지운 payload 는 돌아오지 않지만 서버 run 이 정본이다 | 결과 불명 시도가 서버에 run 을 남겨도 `runId` 멱등이 중복 적용을 막는다 |
| 재처리 폴링 | 기한이 지난 대기 칸이 다시 들지 않거나 회의 종료 뒤 남는다 | 운영자 명령으로 `next_attempt_at` 을 당기고 원인을 고친 뒤 같은 폴링으로 다시 든다 | 없음. 덮이지 않은 전사는 서버에서 다시 읽는다 |
| 열린 시도 하나로 겹침 막기 | 살아 있는 태스크의 시도를 남이 회수해 닫힌 시도에 쓰려는 `ValueError` | 나이를 늘리기 전에 heartbeat 있는 임대를 다시 본다(ADR 2026-09-30) | 없음 |
| 호출 timeout 만 유지 | 처리 지연 15 초 초과 비율, 체감 지연 p95 | timeout 이 아니라 게이트나 모델을 조정한다 | 없음 |
| 게이트(300/20 ＋ 조용함 6 초) | 발화당 명제 수, cycle 수, cycle 당 토큰, 체감 지연 p95 | 운영 토큰·명제가 재생보다 크게 늘면 `quiet_seconds` 를 비운다. 지연이 문제면 시간 상한부터 내린다 | 없음 |
| 답변 규칙·정밀 판정 필터 | 사용자가 「빠졌다」고 직접 추가한 명제가 회의당 1 개를 넘음. 재생에서 놓친 결정·할 일 증가 | `judge_source: jev` 로 돌리거나 `precision_judge.enabled` 를 끈다 | 버린 명제는 되살리지 않는다 |
| Jev 관계 판정 | 관계 기각률이나 사람 판정이 기존보다 낮음, `relation_flow.skipped` 급증 | `LIVE_RELATIONS_ENABLED=false` 로 끈다 | 저장된 관계 사건은 무효화로만 되돌린다 |
| TypeSafe 로 본문 전송 | 판정 제공자 오류와 정책 위반 | `judge_enabled` 를 끈다 | 이미 보낸 본문 |

수용한 위험:

- Jev 는 alpha 엔드포인트다.
- 실제 회의의 필터 순도는 사람 판정 전까지 합성 근거뿐이다.
- 회의 본문을 TypeSafe 로 보낸다.
- 폴링 지연은 체감 지연 지표로 본다.
- 관계는 서버 본 구현 전까지 끈다. — **다르게 들어감:** 서버 본 구현 없이 AI DB 원장으로 켤 수 있게 됐다. 운영 값은 미확인.

## 열린 질문

- [x] 회의 본문을 TypeSafe 로 보내도 되는가 — 2026-09-29 사용자 결정으로 허용했고 `judge_enabled: true`로 착륙했다.
- [x] 서버에 스트림 발행·스위퍼·AsyncAPI 채널을 넣는가 — 넣지 않고 기존 1 초 REST 폴링을 유지한다.
- [x] 재처리 정책 값은 무엇인가 — 배달 상한 3, backoff 30 초부터 두 배·상한 1800 초, 포기선 없음으로 착륙했다.
- [x] 관계를 첫 배포에서 켜는가 — 끈다. ~~APP-606 뒤 APP-737에서 켠다.~~ 이후 코드 기본값은 켬(APP-774 #222), 운영은 사고 뒤 시크릿으로 끔(#227). 지금 운영 값은 미확인.
- [ ] 실제 회의 필터 순도 — `review-90-marks.json` 과 `filter_probe.py`로 확인한다. 정밀 판정(APP-773)으로 바뀐 뒤의 순도도 같이 봐야 한다. APP-773 확인 실행(회의 둘·한 회차)은 버림 5 중 틀림 1 이고, 잡음·놓침 합계는 판정하지 못했다.
- [ ] Jev 관계 간선 정답률 — `edge-60-marks.json` 과 `edge_review_score.py`로 확인한다.
- [ ] `max_questions_per_call` — g8 회귀 셋의 cycle 당 질문 수 분포로 정한다. 지금 값은 64 다(`policies/live.yml`).

## 성공 기준

- [x] AI 의 실시간 상태가 노트당 `live_context_progress` 셋과 `live_context_attempts` 시도 로그 하나이고, 시도 상태가 `STARTED`·`PROCESSED`·`FAILED` 셋이다.
- [x] 짝 검사에서 1 초 폴링이 follow-list 로 회의를 고르고 `/transcript`의 워터마크 다음을 apply 한다.
- [x] 짝 검사에서 모델 호출 실패가 배달 상한 3 뒤 `FAILED` 대기 칸으로 옮겨지고, 기한이 지나면 폴링이 REST 로 덮이지 않은 구간을 다시 읽어 `PROCESSED`로 닫는다.
- [x] 회의 종료와 `scripts/live_reprocess.py`가 `pull_waiting`으로 `next_attempt_at`만 당기며, 대기 구간이 있으면 회의 뒤 분석 준비 판정이 `NOT_READY`다.
- [x] ~~관계가 꺼진 게이트는 300 토큰/20 초, 켜진 게이트는 150/30이며, `LIVE_RELATIONS_ENABLED` 기본값은 꺼짐이다.~~ #197 에서 충족했으나 이후 폐기. 지금은 게이트 300/20 하나 ＋ 조용함 6 초, 관계 스위치 코드 기본값 켬.
- [x] 실제 회의 12 세션 재생에서 명제가 747개에서 437개로 42% 줄었고 회의별 비교가 12–0이다.
- [x] 서버 dev 와 pair 33 passed, 착륙 PR은 heymoa-ai #197이다.
- [x] 이 이슈의 마이그레이션은 dev 의 `0018`·`0019` 뒤를 잇는 `0020` 하나다.
- [ ] g8 골든에서 살릴 것 손실과 관계 간선 품질을 사람 판정으로 확인한다.

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다. 착륙 변경 표·현재 상태 블록의 날짜는 사용자 요청에 따른 예외다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다.
-->
