# 주기마다 모델에게 보여 준 명제 목록 기록

> 끝나면 실시간 분류의 시도 원장 한 행에 그 주기의 모델 입력 번호 표(앞 맥락·배치·선별 명제)와 판정 결과가 남아, 회의 하나의 선별을 시간순으로 되짚고 중복 명제의 원인을 검색과 프롬프트 중 어디로 돌릴지 가릴 수 있다. 선별·렌더·모델 호출·apply 계약은 바뀌지 않는다.

- 이슈: [APP-540](https://linear.app/minswon/issue/APP-540) — related [APP-538](https://linear.app/minswon/issue/APP-538) · [APP-543](https://linear.app/minswon/issue/APP-543) · [APP-545](https://linear.app/minswon/issue/APP-545) · [APP-554](https://linear.app/minswon/issue/APP-554)
- 프로젝트: [PRO-45 실시간 맥락 역할 경계 정리](https://linear.app/minswon/project/bca75b57-97c0-4b34-bf76-57f273cb89d8) — PRD 는 [PRO-33 실시간 회의 맥락 분류](../../../PRO-33-회의-중-맥락-연결/prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: [ADR-0001](../../../../adr/0001-tsid-external-id.md) — 시도 키 `run_key` 가 TSID 라 시간순 정렬이 곧 주기 순서다 · [APP-543 spec](../../../PRO-33-회의-중-맥락-연결/spec/APP-543/spec.md) — apply 요청에서 `shortlist` 를 걷어냈고, 선별 정보는 서버로 가지 않는다 · heymoa-ai `harness/v005-2026-08-19/rules/persistence.md` — 정본 복제 금지, 질의 목록·예산·볼륨을 plan 에 먼저 적는 규칙
- 읽은 문서: docs `origin/main @ bc5559e` · heymoa-ai `origin/pro-45/실시간-맥락-역할-경계-정리` (APP-554 PR #144 병합 뒤)

## 문제

실시간 분류는 주기마다 열린 명제 전체에서 일부를 골라 모델에게 보인다(`application/services/live/retrieval.py::retrieve_proposals`). 모델이 기존 명제를 가리킬 수 있는 수단은 그 목록의 자리 번호뿐이라(`application/dto/live/model_input.py::ModelInput` — "순서가 곧 번호"), 목록에 없는 명제는 지목할 문법 자체가 없고 새로 만드는 것 말고는 할 수 있는 일이 없다.

그래서 같은 이야기가 명제 둘로 갈렸을 때 원인을 가릴 수 없다. 선별이 원래 명제를 안 올려서 모델이 새로 만든 것인지, 올렸는데도 모델이 못 알아본 것인지가 갈리지 않는다. 앞이면 검색을, 뒤면 프롬프트를 고쳐야 하는 정반대 작업인데 판정할 자료가 없다.

**모델이 본 것은 어디에도 남지 않는다.** pro-45 브랜치 기준으로 확인한 사실이다.

| 무엇 | 지금 |
|---|---|
| 선별 결과 | 집계 셋(`ShortlistReport.size`·`unindexed`·채널별 수)만 로그와 OTel 카운터로 나간다. 명제 단위는 없다. 로그 보존은 CloudWatch 14일(`deploy/README.md`) |
| 시도 원장 `live_context_attempts` | `run_key`(TSID, PK)·note·구간·상태·payload·실패 사유. 모델 입력은 없다. 행은 모델 호출 뒤 서버 PUT 전에 INSERT 되고(`live_dispatch/execution.py::_run_cycle` → `_save_prepared`), 거절된 주기도 같은 행에 `ABANDONED` 와 사유로 남는다 |
| 지목된 기존 명제 | `Change.target`(id·revision)으로 주기 끝까지 메모리에 있다가 `DispatchNoteReport` 를 만들며 버려진다 |
| 새로 만들어진 명제 | apply 응답에 id 가 없다. 피드가 한 틱 뒤에 `transcript_units.candidate_ids` 로 이어 주고, 그 행에 같은 `run_key` 가 있다(`persistence/search/proposal_index.py`) |
| 회의 하나의 주기를 나열하는 경로 | 없다. `LiveProgressRepository` 는 단건·미해결만 읽고, `presentation/api/v1/` 에 조회 면이 없다 |
| 보존·정리 | 어느 표에도 없다. `live_context_progress` 는 영구 보존이 설계다(`migrations/versions/0008` 주석) |

이 값의 정본은 heymoa-ai 다. 원래 서버 이슈였으나 APP-543 이 apply 요청에서 `shortlist` 를 걷어내 서버가 그 값을 받지 않게 되었고, 애초에 만든 쪽이 관측을 가져야 한다.

두 가지는 이슈 본문과 코드가 어긋난다. 이슈가 말하는 "색인이 낡아 제외된 후보 수"는 코드에 없고, 가장 가까운 값은 `ModelInput.unindexed`(열린 명제 중 색인이 아직 모르는 수)다. 토큰 예산 때문에 밀린 명제는 `_select_within_budget` 이 세지 않고 건너뛴다.

APP-538 plan 8단계가 "시도 원장에 최소 지표"를 이 이슈로 넘기며 범위를 "선별 목록"에서 "모델 입력의 번호 표 전체"로 넓혔다. APP-554 가 앞 맥락에 번호 공간을 열어 인용과 탈락이 전부 번호로 적히므로, 번호 표가 없으면 그 시도를 되읽을 수 없다.

## 설계

로직은 바꾸지 않는다. 주기가 이미 손에 쥔 값을 원장 행에 같이 적고, 그것을 읽는 스크립트 하나를 둔다.

```mermaid
sequenceDiagram
    participant C as 주기 실행
    participant M as 모델
    participant L as 시도 원장 DB
    participant S as heymoa-server
    C->>M: 모델 입력(앞 맥락·배치·선별 명제)
    M-->>C: 판정 결과
    Note over C: 번호 표·변경·탈락을 JSON 으로 조립<br/>실패하면 오류 종류만 남기고 계속
    C->>L: INSERT 시도 행 + metadata (같은 문장)
    C->>S: PUT apply
    S-->>C: 적용 / 거절
    C->>L: UPDATE 상태·실패 사유 (기존)
```

### 저장 자리

`live_context_attempts` 에 jsonb 컬럼 `metadata` 를 더한다. `transcript_units`·`candidate_index` 가 정식 컬럼 밖 속성을 `metadata` 에 두는 것과 같은 규칙이다(heymoa-ai `docs/design/erd.md`). 마이그레이션 한 장, 표 추가 없음. 옛 앱이 모르는 컬럼이라 되돌린 앱의 INSERT 는 그대로 통과한다.

값은 `save_prepared`·`promote_prepared` 가 쓰는 INSERT 한 문장에 함께 실린다(`persistence/live/statements.py::attempt_values`). 별도 UPDATE 를 두지 않는다. 회수 경로(`recover_attempt`)는 모델을 다시 부르지 않으므로 처음 INSERT 한 값이 그대로 남는다.

### 담는 것

모델이 그 주기에 본 것과 낸 것을 **식별자와 번호로만** 적는다. 전사 본문·명제 내용은 넣지 않는다. 정본은 heymoa-server 이고 원장에서 본문을 읽기 시작하면 정본이 두 벌이 된다(`persistence.md` "정본을 복제하지 않습니다").

| 묶음 | 항목 | 어디서 오나 |
|---|---|---|
| 앞 맥락 | 줄 순서대로 세그먼트 id | `ModelInput.window` |
| 배치 | 줄 순서대로 세그먼트 id | `ModelInput.batch` |
| 선별 명제 | 슬롯 순서대로 명제 id·revision·올린 축(`SelectionChannel`)·근거 원문 세그먼트 id 목록 | `ModelInput.proposals` — `said` 는 지금 비어 있고 자리만 둔다 |
| 선별에서 빠진 수 | 색인이 모르는 명제 수, 토큰 예산으로 밀린 명제 수 | `ModelInput.unindexed` · `_select_within_budget` 에 카운터 하나를 더해 `ModelInput` 에 실린다 |
| 변경 | 출력 순번·연산·대상 슬롯·세우는 종류 | `ClassificationResult.changes` — 대상 슬롯은 `Change.target.id` 를 `ModelInput.proposals` 에서 찾아 되돌린다 |
| 탈락 | 출력 순번·사유·대상 슬롯 | `ClassificationResult.drops` — 대상 슬롯은 파서의 `Dropped.target` 을 application 의 `Dropped` 까지 올린다. 원문(`raw`)은 넣지 않는다 |
| 버전 | 모델·프롬프트·선별 버전 | `ClassificationResult.model_version`·`prompt_version`·`shortlist_version` |

JSON 키 이름은 plan 이 정한다. 계약 어휘(`ordinal`·`snapshotKey`·`candidateId`)를 다시 들이지 않고 이 레포의 말로 짓는다. 모델 출력의 자리 번호 `output_ordinal` 은 우리 개념이라 그대로 쓴다(APP-554 spec).

조립은 application 층의 순수 함수 하나다. `ClassificationResult` 를 받아 JSON 값으로 바꾸고, `PreparedAttempt` 에 실려 어댑터가 컬럼에 쓴다. 파서의 `Dropped.lane`·`index` 는 읽는 곳이 없으므로 지운다(APP-545 가 이 이슈로 넘긴 판정).

크기는 정책이 이미 묶는다. 슬롯 수 `ClassificationPolicy.max_shortlist_items`, 앞 맥락 줄 수 `LiveContextPolicy.max_context_segments`, 변경·탈락 수는 출력 상한. 따로 잠그지 않는다.

### 이어 읽기

지목된 명제는 `metadata` 안 변경 목록의 대상 슬롯으로 읽는다. 새로 만들어진 명제는 새 값을 두지 않고 `transcript_units.run_key` ↔ `candidate_ids` 를 `run_key` 로 조인해 읽는다. 이 조인은 피드 한 틱 뒤에 채워지고, 회수 경로로 끝난 주기는 `_record_batch` 를 건너뛰어 비어 있다. 그 구멍은 이 이슈가 메우지 않고 스크립트 출력에 빈 값으로 드러낸다.

### 읽는 경로

`scripts/` 에 스크립트 하나. note id 를 받아 `live_context_attempts` 를 `run_key` 순으로 읽고 주기마다 한 줄 JSONL 을 찍는다. 각 줄에 선별 슬롯·변경·탈락·상태·실패 사유·(조인된) 새 명제 id 가 실린다. 끝에 회의 단위 지목 비율을 낸다. 기존 `scripts/verify_live_context.py` 와 같은 자리이고 서비스 API 면적을 늘리지 않는다. 질의 두 개(원장 나열, `transcript_units` 조인)의 조건·빈도·예산·볼륨은 plan 이 표로 적는다(`persistence.md` "설계는 질의에서 시작합니다").

### 실패

JSON 조립은 payload 조립(`_write_request`)과 **다른** try 안에 둔다. `_write_request` 의 예외 처리는 lane 을 `BLOCKED_CONTRACT` 로 막는 경로라 관측 실패가 거기로 흘러가면 안 된다. 조립이 실패하면 `metadata` 에 오류 종류 하나만 남기고 INSERT 는 그대로 진행한다. 실패 종류는 기존 dispatch 로그(`observability/live_dispatch.py`)에 필드 하나로 더한다.

### 보존

정하지 않는다. 원장 행이 이미 영구 보존이고 어느 표에도 정리 장치가 없다. 주기당 크기는 **짐작**으로 수 KB 이내다(식별자 12건 + 세그먼트 id 수십 건 + 변경 몇 건). 실측은 plan 이 pair 실행 뒤 `pg_column_size` 로 재고, 되돌리는 조건은 "열린 질문"에 둔다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 별도 표, 선별 명제 하나가 한 행 | SQL 집계는 쉬워지지만 표·FK·인덱스가 하나 더 늘고 주기당 INSERT 가 최대 12개다. 되짚는 단위가 "시도 하나"이고 APP-538 plan 이 이미 `metadata` 컬럼으로 자리를 잡아 두었다 |
| 저장하지 않고 구조화 로그만 채운다 | 코드는 가장 적지만 14일 뒤 사라지고, `transcript_units` 와 SQL 로 이어 읽을 수 없다. 완료 기준 "회의 단위 지목 비율"을 로그 질의로 내려면 매번 손으로 짜야 한다 |
| 축별 rank·융합 점수까지 남긴다 | `retrieve_proposals` 안에서 버려지는 값이라 `ShortlistedProposal` 모양을 바꿔야 한다. "검색이 올렸는가"는 있고 없음으로 답이 나고, 순위가 필요한 것은 선별 회수율 개선 후속이다. 그때 더한다 |
| 새로 만들어진 명제 id 를 피드 틱에서 원장 행에도 복사한다 | 같은 값이 `transcript_units.candidate_ids` 와 두 벌이 된다. `run_key` 조인 하나로 읽힌다 |
| `deltas[].metadata` 로 선별 채널을 서버에 싣는다 | APP-543 이 그 자리를 열어 두었지만 지목된 delta 에만 붙고 목록 전체는 못 싣는다. 이슈가 "이 값은 서버로 가지 않는다"고 정했다 |
| 회의가 끝나면 `metadata` 만 NULL 로 비운다 | 정리 경로가 하나 새로 생긴다. 부피가 실측되기 전에 만드는 장치는 추측이다 |
| `metadata` 를 별도 UPDATE 로 뒤에 쓴다 | 왕복이 하나 늘고 그 UPDATE 자체가 또 하나의 실패 지점이 된다. 같은 INSERT 에 실으면 행이 있는 한 값도 있다 |
| 이슈 문구대로 "낡은 색인" 판정을 새로 만든다 | 선별 로직 변경이다. 있는 값(`unindexed`)과 카운터 하나(예산으로 밀린 수)로 같은 물음에 답한다 |

## 범위 밖

- 선별 방식·렌더·프롬프트·출력 문법. 이 이슈는 관측만이다. 선별 회수율 개선은 후속(미발행)
- 근거 원문 `said` 를 채우고 렌더하는 배관. APP-554 가 "540 이 받는 것을 기본"으로 넘겼지만 모델 입력을 바꾸는 일이라 관측 회차와 섞지 않는다. 별도 이슈로 발행한다. 이 이슈는 번호 표에 `said` 자리만 열어 두어 그 이슈가 채우면 기록이 따라간다
- apply 요청·응답 계약. 서버로 가는 것은 없다
- 옛 회의 백필. 배포 전 주기는 `metadata` 가 비어 있다
- 화면. web 이 이 값을 읽는 일은 없다
- HTTP 조회 면. 스크립트로 충분하다
- 시도 원장의 `snapshot_key`·`payload_hash` 삭제. 다음 배포의 후속 마이그레이션(APP-522 자리)이고 이 마이그레이션에 섞지 않는다
- eval. 모델 입력이 바뀌지 않으므로 이 이슈로 eval 을 돌리지 않는다

## 실패와 되돌리기

**감지.** 세 층이다.

- 기록 자체 — 통합 테스트(APP-538 plan 이 지목한 `tests/integration/test_live_context_persistence.py`)가 INSERT 뒤 `metadata` 의 번호 표가 `ModelInput` 과 같은지, 조립 실패 시 오류 종류만 남고 행은 있는지 본다
- 이어 읽기 — pair 실시간 lane 을 한 회의 돌린 뒤 스크립트가 주기를 시간순으로 찍고 지목 비율을 낸다. 회수 경로 주기의 빈 조인이 빈 값으로 보인다
- 배포 뒤 — dispatch 로그의 조립 실패 필드가 0 이 아니면 조립 코드가 어떤 입력에서 깨지는지 본다. 원장 행 수와 `metadata IS NULL` 행 수의 차이가 배포 전 회의 수와 맞는지 본다

**감지하지 못하는 것.** 번호 표는 맞는데 스크립트의 지목 비율 정의가 물음과 어긋나는 경우다. 정의는 열린 질문에 있고, plan 이 확정하면 그 정의로 테스트 하나를 고정한다.

**되돌리기.** 컬럼 추가만이라 앱을 되돌려도 옛 앱은 그 컬럼을 모르고 INSERT 가 통과한다. `deploy/README.md` "되돌린 앱과의 호환" 표의 어느 줄에도 걸리지 않는다 — 새 앱이 안 읽게 된 칸이 아니라 옛 앱이 모르는 칸이다. 되돌린 동안의 주기는 `metadata` 가 비고, 그것은 데이터 손실이 아니라 관측 공백이다. 마이그레이션 downgrade 는 컬럼을 지우며 그동안 쌓인 관측값이 사라진다. 원장 상태·payload 는 건드리지 않으므로 회수·재시도에는 영향이 없다.

**수용한 위험.** 회수 경로 주기의 새 명제 조인이 빈다는 것, 스크립트가 원장 컬럼을 직접 읽는다는 것(`payload` 를 조회원으로 쓰지 말라는 규칙은 실패 재현용 바이트에 대한 것이고 `metadata` 는 읽으라고 만드는 컬럼이다), 보존을 정하지 않는다는 것. 셋 다 사용자가 확인했다.

## 열린 질문

- [ ] `metadata` 안 키 이름. 계약 어휘를 피하고 이 레포 말로 — plan 이 정한다
- [ ] 지목 비율의 정의. 기본 안은 분모 = 회의 전체 주기의 선별 슬롯 수 합, 분자 = 변경의 대상이 된 고유 슬롯 수. 분모를 "열린 명제 수"로 할지는 스크립트를 첫 회의에 돌려 본 뒤 정한다
- [ ] 되돌리는 조건의 숫자. 월 부피 얼마를 넘으면 보존 정책을 여는가 — plan 이 pair 실행 뒤 `pg_column_size` 실측을 적고, 그 값의 N 배를 조건으로 둔다
- [ ] `ClassificationResult.analysis`(모델이 두 배열보다 먼저 채운 진단 칸)도 함께 남길지. 아무것도 안 낸 주기를 설명하는 유일한 값이지만 자유 텍스트라 크기가 정책으로 묶이지 않는다. 기본 안은 이번에는 넣지 않고, 빈 주기 분석이 필요해질 때 상한과 함께 더한다

## 성공 기준

- [ ] pair 실시간 lane 을 한 회의 돌린 뒤 스크립트가 그 note 의 주기를 `run_key` 순으로 나열하고, 각 주기에 선별 슬롯(명제 id·revision·축)이 실려 있다
- [ ] 각 선별 명제가 어느 축으로 올라왔는지 `metadata` 에서 조회된다
- [ ] 변경 목록의 대상 슬롯이 그 주기의 선별 슬롯 안에 있고, 스크립트가 회의 단위 지목 비율을 숫자로 낸다
- [ ] 거절된 주기(서버 422)의 행에도 `metadata` 가 있고 `failure` 와 함께 읽힌다
- [ ] 조립을 강제로 실패시킨 단위 테스트에서 행은 INSERT 되고 `metadata` 에 오류 종류만 남는다
- [ ] `metadata` 어디에도 전사 본문·명제 내용이 없다 — 통합 테스트가 문자열 필드 부재를 단언한다
- [ ] 파서의 `Dropped` 에 `lane`·`index` 가 없고, application 의 `Dropped` 가 대상 슬롯을 든다
- [ ] 골든 fixture 의 기대값이 바이트까지 같다 — 모델 입력·출력이 바뀌지 않았다는 판정
- [ ] 검사 넷 통과

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. 필드 목록뿐 아니라 식별자 형식과 정규식도 마찬가지다.
  무엇이 원본이고 무엇이 미러인지는 docs contracts/README.md 의 owner·source 표가 정한다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다. 코드 심볼을 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다. 의문문으로 달지 않는다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
