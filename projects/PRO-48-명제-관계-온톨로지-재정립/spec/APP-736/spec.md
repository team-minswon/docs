# 실시간 명제 분리·연결 운영 — 스트림 소비 · 시도 로그 · 규칙·Jev 필터 · Jev 관계 판정

> 실시간 lane 을 「서버는 저장·멱등·불변식, AI 는 판정·커서」로 다시 세운다. 전사는 Valkey Stream 으로 받고, 시도는 상태 기계가 아니라 로그이며, cycle 마다 LLM 호출 하나로 명제를 분리하고 Jev 호출 하나로 거르고 잇는다.

- 이슈: [APP-736](https://linear.app/minswon/issue/APP-736) — 부모 [APP-600](https://linear.app/minswon/issue/APP-600)
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI workflow 품질 고도화](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server(임시 브랜치) — web 은 없음
- 계약 변경: `contracts/specs/asyncapi-server-ai.yml` 에 server → ai 채널 `heymoa:live:{noteId}`(확정 전사·회의 종료·재처리 요청) 추가. REST 계약(`openapi3-server.yml`·`openapi3-ai.yml`)은 바꾸지 않는다 — 점수는 명제 revision `metadata` 로 싣는다. 서버 임시 브랜치가 발행을 넣은 뒤 미러한다
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` 의 `applyTranscriptAnalysisRun`(revision·citation `metadata` 는 서버가 해석하지 않는 JSON 객체, `drops` 는 자유 형식 배열) · [ADR-0008](../../../../adr/0008-analysis-results-table-is-idempotency-cache.md)(서버 결과 표가 멱등 캐시) · [ADR-0018](../../../../adr/0018-after-commit-best-effort.md)(발행은 best-effort, 소비자는 REST 로 수렴) · [ADR-0006](../../../../adr/0006-db-row-as-queue.md)(분석 잡 큐는 DB row — 이 설계는 실시간 lane 에 한해 그 결정 밖으로 나간다) · [ADR-0010](../../../../adr/0010-poll-for-job-completion.md) · 서버 임시 브랜치 `test/pro-48-relation-events` 의 `relation-events` API(정본 미반영, 제약으로만 본다)
- 읽은 문서: docs `origin/main @ 82418ef` · PRD `origin/docs/pro-48/proposition-relation-ontology @ d0a55c0` · APP-600 spec `origin/docs/app-600/live-proposition-retrieval @ d086464`

## 문제

실시간 lane 은 확정 전사를 1 초 폴링으로 끌어와 배치로 자르고 LLM 을 한 번 불러 명제를 만들어 서버에 apply 한다. 관계 단계는 `LIVE_RELATIONS_ENABLED` 가 기본 꺼짐이다. 실측은 heymoa-ai `feat/app-600/live-proposition-retrieval` 의 `docs/issues/APP-600-live-proposition-retrieval/worklog.md` 에 회차별로 있다.

| 무엇 | 실측 | 어떻게 쟀나 |
|---|---|---|
| 생성량 | 운영 학생 모델이 실제 한국어 12 세션에서 발화당 명제 0.49 개, 95 세션 전체에서 0.23 개(세션 중앙값 0.23, 최대 1.6) | `tests/replay` 로 게이트에 학생 분류기를 올려 재생 |
| 운영 게이트의 실제 모양 | 95 세션에서 배치 평균 2.85 줄, 1 줄 배치 29%. 시간 게이트가 83% 를 터뜨린다 | 같은 재생기에 FakeClassifier, 문턱 12 종 |
| 게이트를 올리면 | 300 토큰/40 초에서 명제 −27%, cycle −51%. 12 세션 두 회차 11승 1패 | 위 재생, 골든 없는 항만 |
| 관계 구조 | 배치 3 ＋ 묶어 묻기가 cycle 당 관계 호출 초과 0, 커버리지 45% → 70%. sonnet·학생·Codex 세 모델에서 같다. Jev 로 옮기면 문턱 0.3 에서 간선·커버리지·손댈 명제가 LLM 판정과 못 가르고 지연 p50 225ms | g8 골든 셋(회의 8), 조건마다 세 회차 부호 검정 |
| 필터 | 「바로 앞 발화가 물음이고 근거 발화는 물음이 아닌 명제」 규칙이 지울 것 31% 를 손실 4% 로. Jev Noul 하나가 지울 것을 AUC 0.81 로 가른다. 셋으로 쪼개면 0.75 로 나쁘다 | g8 학생 회차 12 개, 명제 936 개 |
| 운영 실패 | 24 시간 cycle 1,175 개 중 약 2% — 출력 전부 버림 1.0%(서버가 AI 의 버림을 `REJECTED_OUTPUT` 으로 해석), 8 초 마감에 걸린 모델 호출 0.8% | Loki `실시간 dispatch 결과`, Prometheus `heymoa_live_context_drop_total` |
| 처리 지연 | 95 세션 3,335 cycle 에서 p95 7.4 초 · p99 9.7 초 · 15 초 초과 0.39% | 재생의 `cycleMsSamples` |

구조 진단은 코드에서 읽었다. 논리 오류가 나는 자리 다섯 중 넷이 「AI 가 서버 것을 한 벌 더 들고 맞추는」 구조에서 나온다.

| 자리 | 지금 | 대가 |
|---|---|---|
| 시도 원장 두 벌 | `live_context_attempts` 가 서버 `transcript_analysis_runs` 와 같은 `runId` 로 상태 6 종·재시도·재발행 횟수·payload 바이트를 든다. ADR-0008 은 서버 표가 멱등 캐시라고 못 박았다 | 회수·정합 코드 230 줄, 전이 규칙 위반이 `ValueError` 로 |
| 쓰기 도중 떨어지는 마감 | cycle kill 이 apply 직후 기록 중에 떨어질 수 있어 durable 전이를 shield 하고 재생한다 | `deadlines`·`transitions`·`reconciliation` |
| 가짜 실패 | AI 가 전부 걸러 「변경 0·버림 n」을 보내면 서버가 거절로 해석하고 AI 는 `ABANDONED` 로 닫는다 | 실패 1.0%, 재처리 요구 |
| 피드 루프 | cycle 이 방금 만든 명제를 서버에서 커서로 되받아 색인한다 | 커서·정지 플래그·인스턴스 간 잠금·이중 소비(#178) |
| 폴링 휴리스틱 | 빈 답 건너뛰기 계단, 목록 밖 회의 휴면 | discovery 의 타이밍 규칙, 정책 값 셋 |

짐작 둘. 실제 회의에서 Jev 점수가 합성 셋보다 낮게 몰리는 원인은 사람 판정 전까지 모른다. 관계 간선의 질은 수로만 봤고 정답률은 사람 판정 60 개가 남아 있다.

## 설계

**경계.** 서버는 저장·멱등·원장 불변식·발행. AI 는 판정·배치 게이트·소비 커서. 서버 것을 AI 가 복제하지 않는다.

```mermaid
sequenceDiagram
    participant S as heymoa-server
    participant V as Valkey Stream heymoa:live:{noteId}
    participant L as live lane (consumer group)
    participant M as LLM(분류)
    participant J as Jev
    S->>V: XADD 확정 전사 · 회의 종료 · 재처리 요청
    L->>V: XREADGROUP (ack 안 한 메시지 = 진행 중 배치)
    L->>L: 배치 게이트 (policies.live)
    L->>M: 분리 — 명제·종류·근거 (호출 1)
    L->>L: 답변 규칙 (코드)
    L->>J: 필터 Noul × 새 명제 ＋ 관계 Noul × (직전 배치 도착 × 후보 × 관계) (호출 1)
    L->>S: apply(runId) · relation-events
    S-->>L: 적용 결과 (변경 0 이면 「적용 0」)
    L->>V: XACK 배치의 메시지
    Note over L: 실패는 ack 없이 pending 에 남고 다음 tick 이 XAUTOCLAIM 으로 다시 든다
```

**소비.** 노트마다 스트림 하나. 서버가 확정 전사 한 줄, 회의 종료, 재처리 요청을 메시지로 발행한다. AI 인스턴스들은 consumer group 하나로 읽고, 한 노트의 순서는 스트림이 보장한다. 발행은 서버 원장의 발행 표시와 스위퍼로 한다 — V45 가 `transcript_analysis_runs.published_at` 에 둔 모양 그대로, 확정 전사·종료·재처리 행에 `published_at` 을 두고 스위퍼가 미발행 행을 스트림에 다시 넣는다(커밋 뒤 best-effort 발행이 커밋과 발행 사이에 죽으면 영영 안 나가는 ADR-0018 의 구멍을 막는다). 그래도 정합성 폴링이 남는다 — 주기는 `policies.live` 의 값이고, 서버 `maxSequence` 와 마지막 ack 한 sequence 를 맞대 빈 자리를 REST 로 채운다. 이 폴링은 지금의 1 초 폴링이 아니라 놓친 이벤트를 줍는 안전장치다.

**배치와 시도.** 게이트(토큰·시간·경계)는 지금 정책 그대로이고 값만 관계 포함 값(150/30 후보)으로 바꾼다. ack 하지 않은 메시지 묶음이 곧 진행 중인 배치다. 시도는 상태 기계가 아니라 **로그**다 — `STARTED → PROCESSED / FAILED(사유)` 셋에 배달 횟수만 붙는다. 서버 apply 는 지금처럼 `runId` 로 멱등이고, 결과 불명이면 `recover_run(runId)` 로 한 번 되묻는다(이미 있는 어댑터). 워터마크는 마지막 ack 한 sequence 이고 `live_context_progress` 에 남는다. 마감은 모델 호출과 Jev 호출의 timeout 뿐이고 쓰기는 끝까지 한다 — cycle 전체를 죽이는 마감과 그 재생 장치는 없앤다. 처리 지연 목표는 p95 ≤ 15 초이고 이것은 지표다. 15 초를 넘긴 배치는 느린 것이지 잃는 것이 아니다 — 손실 목표는 0 이다.

**재시도와 재처리.** 실패한 배치는 ack 되지 않아 pending 에 남고 다음 tick 이 다시 든다. 배달 횟수가 `policies.live` 의 상한을 넘으면 `FAILED` 로 로그에 남기고 ack 한다 — 이것은 버리는 것이 아니라 **대기 칸으로 옮겨 그 노트의 다음 배치를 막지 않는 것**이다. 포기하는 선은 없다. `FAILED` 로그가 곧 재처리의 outbox 다 — 행에 `next_attempt_at`·`republished_at` 을 두고, 정합성 폴링이 relay 로서 backoff 가 지난 행을 같은 스트림에 재처리 요청으로 다시 XADD 한 뒤 표시한다. 표시가 있어 폴링이 겹쳐 돌아도 한 창에 한 번만 넣고, `PROCESSED` 가 될 때까지 멈추지 않는다. backoff 는 배달 횟수마다 두 배로 늘고 상한이 있다(`policies.live`). 회의 종료 메시지도 같은 재발행을 한 번 더 시키는 계기일 뿐이다. 재발행은 **원래 메시지 단위**로 넣어 배치 게이트가 다시 자르게 한다 — 실패 구간을 통째로 한 배치로 만들면 그 크기 때문에 다시 실패한다. 인증·계약 오류는 재시도로 안 풀리므로 lane 이 `BLOCKED` 로 서고, 배포·재기동으로 풀리면 `FAILED` 구간이 같은 경로로 처리된다. 운영자 트리거는 두지 않는다. 필터가 버린 명제와 변경 0 개 배치는 실패가 아니다.

**빈 배치.** 변경 0 개 배치도 apply 를 보낸다. 서버는 변경 0·버림 있는 run 을 `REJECTED_OUTPUT` 으로 닫고 run 을 남기는데, AI 는 그것을 「적용 0」(처리)으로 읽고 회의 뒤 준비 판정도 그 run 을 성공 반영으로 센다. apply 를 생략하면 서버에 run 이 없어 준비 판정이 그 구간을 못 덮는다. 서버가 「적용 0」을 따로 부르면 AI 쪽 해석 한 줄을 지운다.

**색인.** apply 응답이 명제 id 를 안 싣는다. 그래서 cycle 머리에서 서버 스냅숏의 명제를 `candidate_index` 에 넣고, 끝에서 임베딩을 채우며, 회의의 마지막 배치 뒤에만 스냅숏을 한 번 더 읽는다.

**분리.** 지금의 분류 호출과 프롬프트를 그대로 쓴다.

**규칙 필터.** 「근거 발화 바로 앞이 물음이고 근거 발화 자체는 물음이 아닌 명제」를 버린다. application 의 정책 함수 하나다.

**Jev 판정.** application 에 명제 판정 port 하나, infrastructure 에 Jev 어댑터 하나(OpenRouter decisions 엔드포인트). 한 cycle 의 질문을 한 호출에 싣는다 — 새 명제마다 필터 Noul 하나, 직전 배치의 도착 명제 × 후보 × 관계마다 Noul 하나. 기준 문장은 `policies/relations.yml` 의 `holds`·`not_holds`. 문턱과 `max_targets` 는 `application/policies` 의 값이고 Jev 점수는 확률이 아니라 순위로 읽는다. 질문 수는 도착 × 후보 × 관계의 곱이라 상한 없이 커진다 — 한 호출의 질문 수 상한(`max_questions_per_call`)을 정책에 두고, 넘으면 관계 `priority` 순으로 자르고 잘린 수를 지표로 남긴다. 분류 프롬프트는 지금의 예산(앞 맥락 300 토큰·배치 줄 수·후보 12 칸 1,500 토큰·명제 본문)이 그대로 상한이다. 첫 배포는 버림·통과 두 칸이며 점수는 revision `metadata` 에 내부용으로만 싣는다. Jev 실패·timeout 은 전부 통과·관계 없음이고 lane 은 계속 돈다. 기존 LLM 관계 판정은 정책 스위치로만 남긴다.

**피드 루프.** 없앤다. `transcript_units` 는 검색용 파생이라 그대로다.

**연결.** 관계 사건은 서버 임시 브랜치의 relation-events API 로 보낸다(어댑터는 이미 있다). `LIVE_RELATIONS_ENABLED` 기본값을 켠다.

**남는 AI 상태.** 노트당 워터마크·경계·lane 상태 셋(`live_context_progress`)과 시도 로그 하나(`live_context_attempts` 를 로그 모양으로 줄임). 피드 커서·정지 플래그·payload·재발행 횟수 열은 지운다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 지금 구조 위에 필터·관계·재처리를 얹기(첫 plan) | 논리 오류의 원인 넷(시도 원장 두 벌·쓰기 도중 마감·가짜 실패·피드 루프)이 그대로 남고 층만 는다. 사용자 결정으로 바닥부터 간다 |
| SQS FIFO | 노트별 순서·재시도·죽은 편지가 내장돼 있지만 서버·AI 양쪽에 새 의존과 IAM 이 붙고 큐 지연이 수백 ms 다. Valkey 는 양쪽에 이미 있고 채팅 lane 이 같은 모양으로 돈다. 소비자를 port 뒤에 두어 뒤에 바꿀 수 있게 한다 |
| 폴링 유지(주기만 조정) | 회의 수에 비례하는 빈 왕복과 타이밍 휴리스틱이 남는다. ADR-0010 은 1 회성 완료 신호 결정이고 회의 중 이어지는 전사는 그 전제 밖이다 |
| 폴링 완전 제거 | 발행이 best-effort 라 놓친 이벤트를 줍는 길이 없다 |
| 시도 상태 기계를 유지하고 재처리만 추가 | 재처리의 절반이 가짜 실패를 되돌리는 일이 된다. 원인을 지우는 편이 작다 |
| 관계를 LLM 묶어 묻기(D1)로 제품화 | 구조 지표가 Jev 와 같고 호출이 cycle 당 2 로 늘며 프롬프트·스키마 제품화가 더 든다 |
| Jev 물음을 셋으로 쪼개고 가중 적합 | 실측 AUC 0.75 대 단일 0.81 |
| 세 칸(버림·검토·확정) 첫 배포 | 실제 회의에서 확정 0.9 이상이 4~7% 라 표시가 정보를 못 준다 |
| 관계를 명제 `metadata` 에 실어 서버 API 없이 | PRD 의 「관계 이력 정본은 서버」와 승인·기각 생애주기를 못 지킨다 |
| 마감 15 초를 kill 로 | 목표를 마감으로 쓰면 꼬리를 버려 명제를 잃는다(APP-645). 목표는 지표, 마감은 호출 timeout 뿐 |

## 범위 밖

- 서버의 relation-events·스트림 발행·「적용 0」의 본 구현 — 검토 뒤 재구현, AI 어댑터 이관은 [APP-737](https://linear.app/minswon/issue/APP-737).
- 명제 종류 정의 문장과 프롬프트 compiler — 부모 APP-600.
- 화면 — [APP-607](https://linear.app/minswon/issue/APP-607). 점수는 화면에 보이지 않는다.
- 확정 칸과 문턱 재적합 — 사용자 승인·삭제 기록이 쌓인 뒤.
- 회의 뒤 분석·채팅 lane 의 같은 정리 — 이 spec 은 실시간 lane 만.

## 실패와 되돌리기

| 변경 | 실패 감지 | 되돌리는 방법과 비용 | 못 되돌리는 지점 |
|---|---|---|---|
| 스트림 소비 | 정합성 폴링이 이벤트 없이 새 전사를 발견한 횟수, pending 체류 시간 | 소비자 스위치를 끄면 정합성 폴링 주기를 1 초로 내려 지금과 같아진다 | 없음. 전사 원본은 서버 DB 에 있다 |
| Valkey 유실(재시작·메모리) | 정합성 폴링이 서버 `maxSequence` 와 ack 위치의 차이를 본다 | 폴링이 빈 자리를 REST 로 채운다 | 유실 구간의 처리 지연이 폴링 주기만큼 늘 뿐 |
| 시도 로그로 축소 | `FAILED` 잔량(회의 종료 뒤 폴링 세 주기가 지나도 0 이 아니면 재처리 경로가 깨진 것), 같은 구간의 재처리 회차 수, `recover_run` 호출 수 | 마이그레이션은 열 삭제라 down 가능 | 결과 불명 시도가 서버에 run 을 남긴 채 다시 배달되면 `runId` 멱등이 막는다(ADR-0008) |
| 마감을 호출 timeout 으로만 | 15 초 초과 비율, pending 체류 p95 | 정책 값. 초과가 늘면 줄이는 것은 timeout 이 아니라 게이트나 모델이다 | 없음 |
| 판정 질문 수 상한 | 잘린 질문 수 지표, 분류 프롬프트 토큰 p95·최대 | 정책 값 | 잘린 관계 질문은 그 cycle 에서 안 묻는다 |
| 피드 루프 제거 | `candidate_index` 와 서버 명제 수의 차이 지표 | 되돌리기 어렵다 — cycle 색인이 빠뜨린 명제는 정합성 폴링 뒤 서버 스냅숏에서 채운다 | 없음. 서버가 정본이다 |
| 게이트 값 | 발화당 명제 지표, 뷰어 지연 보고 | 정책 값 | 없음 |
| 규칙·Jev 필터 | 사용자가 「빠졌다」고 직접 추가한 명제가 회의당 1 개를 넘음 | 문턱을 내린다 | 버린 명제는 되살리지 않는다 |
| Jev 관계 판정 | 관계 기각률이 LLM 때보다 높거나 간선 60 개 사람 판정에서 낮음 | 스위치를 LLM 으로 | 저장된 관계 사건은 무효화로만 |
| TypeSafe 로 본문 전송 | — | 스위치 끔 | 이미 보낸 본문 |

수용하기로 확인한 위험: Jev 는 alpha 엔드포인트다(port 뒤, 스위치) · 실제 회의의 필터 순도는 사람 판정 전까지 합성 근거뿐이라 첫 판은 보수적 문턱 · 회의 본문이 TypeSafe 로 간다(열린 질문) · Valkey 내구성은 정합성 폴링으로 덮는다 · 서버 임시 브랜치가 발행과 「적용 0」을 넣기 전까지 lane 은 폴링과 apply 생략으로 돈다.

## 열린 질문

- [ ] 회의 본문을 TypeSafe 로 보내도 되는가 — `allowed_providers` 에 typesafe. 사장님 답으로 닫힌다
- [ ] 서버 임시 브랜치에 스트림 발행(발행 표시 ＋ 스위퍼, V45 모양)과 「적용 0」이 언제 들어가는가 — 그 전까지 소비자 스위치 꺼짐·apply 생략
- [ ] 스트림 메시지의 필드 — AI 가 먼저 정했다: `kind`(transcript·ended·reprocess)·`sequence`·`segmentId`·`text`·`finalizedAt`·`reprocess`·`boundarySequence`·`fromSequence`·`toSequence`, 채널 `heymoa:live:{noteId}`, 소비자 그룹 `heymoa-ai`. 발행하는 쪽은 노트 id 를 집합 `heymoa:live:pending` 에도 올린다(끝난 회의의 스트림을 AI 가 찾는 길). 서버 임시 브랜치가 이 모양으로 발행하고 `asyncapi-server-ai.yml` 에 미러
- [ ] 실제 회의 필터 순도 — `review-90-marks.json` 과 `filter_probe.py`
- [ ] Jev 관계 간선 정답률 — `edge-60-marks.json` 과 `edge_review_score.py`
- [ ] 정합성 폴링 주기·배달 횟수 상한·backoff 시작값과 상한·되돌리기 숫자 — 배포 첫 주 실측
- [ ] `max_questions_per_call` — g8 회귀 셋의 cycle 당 질문 수 분포로 정한다

## 성공 기준

- [ ] AI 의 실시간 상태가 노트당 `live_context_progress` 셋(워터마크·경계·lane 상태)과 시도 로그 하나뿐이고, 시도 상태가 셋(`STARTED`·`PROCESSED`·`FAILED`)이다
- [ ] 짝 검사에서 스트림 발행 → 소비 → apply → ack 가 돌고, 소비자를 죽였다 살리면 pending 배치가 같은 순서로 다시 처리된다
- [ ] 짝 검사에서 관계를 켠 채 cycle 당 LLM 호출 1 · Jev 호출 1 이고, g8 회귀 셋에서 관계 커버리지 55% 이상(Jev 0.3 실측 55~61%)
- [ ] 실제 회의 12 세션 재생에서 통과 칸 명제가 게이트·필터 전 대비 40% 이상 줄고, g8 골든 936 개에서 살릴 것 손실 10% 아래
- [ ] 95 세션 재생 3,335 cycle 기준 p95 ≤ 15 초(15 초 초과 비율은 지표로만), 변경 0 개 배치가 실패를 만들지 않는다
- [ ] 짝 검사에서 모델 호출을 강제로 실패시킨 배치가 배달 상한 뒤 `FAILED` 로 옮겨지고, backoff 뒤 폴링이 재발행해 `PROCESSED` 가 된다. 회의 종료 뒤 `FAILED` 잔량 0
- [ ] 재생에서 분류 프롬프트 토큰 최대가 예산 안이고, 관계를 켠 cycle 의 Jev 질문 수가 상한 안이며 잘린 수가 지표에 남는다
- [ ] `live_dispatch`·`persistence/live` 의 코드 줄이 지금(약 1,300)의 3 분의 2 아래다
- [ ] 검사 넷과 짝 검사가 통과하고 부모 브랜치를 거쳐 dev 에 squash 된다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다. 코드 심볼을 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다.
-->
