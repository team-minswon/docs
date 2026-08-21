# TSID wire 계약을 canonical 64-bit 문자열 하나로 좁히고, spec 뒤 promotion에서 공통 golden과 계약을 승격한다

- 이슈: [APP-467](https://linear.app/minswon/issue/APP-467) — 부모 [APP-452](https://linear.app/minswon/issue/APP-452)
- 프로젝트: [PRO-33 실시간 회의 맥락 분류](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai
- 계약 변경: 이번 APP-467 writing-a-spec PR은 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md`만 바꾼다. spec merge 뒤 별도 APP-467 contract-promotion PR이 actual golden JSON, `contracts/common-conventions.md`, docs patch version, changelog를 소유한다
- 읽은 문서: docs `origin/main @ c81b6aa`

## 무엇이 문제인가

현재 docs server 계약과 server docs fixture는 TSID를 13자리 Crockford Base32 문자열로만 본다. 이 규칙은 첫 글자도 나머지 글자와 같이 `0-9A-HJKMNP-TV-Z`로 허용한다.

canonical 64-bit TSID를 13자리 Crockford Base32 문자열로 표현하면 첫 글자는 상위 4bit만 담으므로 `0-9A-F`만 가능하다. 첫 글자 `G`, `H`, `J`부터 `Z`까지는 64-bit canonical 문자열이 아니다. 지금 계약은 이 값을 통과시켜 parser가 다른 값으로 정규화하는 경로를 연다.

heymoa-ai도 같은 문제가 있다. `events.py`는 넓은 TSID pattern을 쓰고, `analysis.py`의 ingress ID는 길이 1..32자만 검사한다. 따라서 계약과 AI ingress가 둘 다 canonical TSID만 받는다는 보장을 주지 않는다.

APP-452 spec과 plan에 있던 parse 뒤 canonical round-trip equality 문구는 이 spec으로 대체된다. APP-469는 heymoa-ai 구현을 strict-before-parse로 바꾸고, APP-452 parent acceptance도 같은 기준으로 갱신한다.

이번 APP-467 writing-a-spec PR은 문제와 결정, 후속 owner, promotion 순서만 확정한다. 이 PR에서 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md` 밖의 계약 파일이나 golden JSON을 만들지 않는다.

### 실측

`tsidpy.TSID.from_string()`은 입력을 그대로 거절하지 않고 정규화한다.

| 입력 | parser 결과 | 의미 |
|---|---|---|
| `G000000000000` | `0000000000000` | canonical 밖 첫 글자가 wrap/truncate되어 다른 wire ID와 충돌한다 |
| `ZZZZZZZZZZZZZ` | `FZZZZZZZZZZZZ` | high first digit가 canonical 최댓값 쪽으로 접힌다 |
| `0hzx2k7m9q4ae` | `0HZX2K7M9Q4AE` | lowercase가 uppercase로 바뀐다 |

Hypersistence/JDK 생성기와 `tsidpy` 생성기는 canonical uppercase 13자 문자열을 만든다. 문제는 generator가 아니라 wire 입력을 parser에 넣기 전에 strict validation하지 않는 경계다.

## 이렇게 만든다

wire canonical TSID는 `^[0-9A-F][0-9A-HJKMNP-TV-Z]{12}$`를 full-match하는 문자열이다. 입력 처리자는 trim, case conversion, ambiguous character substitution, numeric coercion을 하지 않는다. 들어온 값이 문자열 그대로 이 규칙을 통과하지 못하면 명시적인 validation error로 거절한다.

`validate_tsid_wire`는 JSON type 확인과 canonical full-match만 맡는다. valid와 invalid 모두 parser 호출은 0회다. `parse_tsid` wrapper는 선택 경로다. 먼저 `validate_tsid_wire`를 호출하고, valid 입력에서만 parser를 1회 호출한 뒤 parser canonical output이 원문과 정확히 같은지 확인한다. invalid 입력은 validate-only 경로와 parse wrapper 경로 모두 parser 호출 0회다.

generator 출력은 생성 직후 같은 validator를 postcondition으로 통과해야 한다. postcondition이 실패하면 해당 값은 wire 응답, event, DB에 발행하지 않는다.

wire manifest는 다음 경계를 모두 포함한다.

| 경계 | 포함하는 ID |
|---|---|
| REST request ingress | path, query, body, header에 실리는 모든 도메인 TSID |
| trusted server REST response body | APP-452 snapshot의 `candidateId`, `segmentId`, `noteId` 같은 server-origin 도메인 TSID |
| STOMP | destination parameter, `sessionId`, `noteId` |
| AsyncAPI | payload에 실리는 모든 도메인 TSID |
| heymoa-ai outbound | `approvalId`를 포함해 heymoa-ai가 server/web으로 내보내는 도메인 TSID |

APP-467은 project spec과 공통 golden을 소유한다. 이번 writing-a-spec PR은 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md`만 수정한다. spec merge 뒤 APP-467 contract-promotion PR이 actual golden JSON, `contracts/common-conventions.md`, docs patch version, changelog를 만든다. 그 promotion PR은 APP-468과 APP-469가 제공한 source-owned 산출물을 원본과 대조해 하나의 docs commit으로 합친다.

APP-468은 server source를 소유한다. 범위는 DocsFixtures, REST validator, root `asyncapi.yml`, DB audit/migration이다. APP-468은 `clean openapi3` 산출물과 STOMP mirror artifact를 제공한다. APP-467 promotion은 이 산출물을 source와 대조해 docs commit에 반영한다.

APP-469는 heymoa-ai source를 소유한다. 범위는 AI adapter/code, AI hand-owned `openapi3-ai.yml`, chat SSE contract patch다. APP-469는 Python validator와 AI outbound approval 경계를 같은 golden으로 검증하고, APP-452 parent acceptance를 strict-before-parse 기준으로 갱신한다. APP-452와 APP-469는 trusted server response body 검증을 application DTO와 ontology 진입 전 구현한다. APP-467 promotion은 APP-469가 제공한 hand-owned contract patch를 source와 대조해 같은 docs commit에 반영한다.

공통 golden artifact는 APP-467 promotion PR에서 versioned machine-readable JSON object로 만든다. 경로는 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/tsid-golden-vectors.json`이다. top-level exact keys는 `schemaVersion`, `cases` 둘뿐이고 extra field는 reject한다. `schemaVersion`은 JSON integer `1`이다. `cases`는 non-empty array다. 각 case의 exact keys는 `name`, `input`, `valid` 셋뿐이고 extra field는 reject한다. `name`은 non-empty unique string, `valid`는 JSON boolean이다. `input`은 JSON type을 보존하므로 string, null, number를 문자열로 바꾸지 않는다.

golden artifact의 canonical bytes는 UTF-8과 LF line ending으로 고정한다. raw bytes의 SHA-256과 docs commit을 pin한다. consumer CI는 pinned docs commit을 별도 checkout 또는 export한 뒤 explicit local path에서 exact bytes를 읽는다. 파일 누락, docs commit 불일치, SHA mismatch가 있으면 validator 실행 전에 실패한다. runtime network fetch는 금지한다.

golden artifact는 최소한 아래 범주를 포함한다.

| 범주 | 값 |
|---|---|
| valid | `0000000000000`, `0HZX2K7M9Q4AE`, `FZZZZZZZZZZZZ` |
| invalid length | 12자, 14자 |
| invalid first digit | 첫 글자 `G`, 첫 글자 `Z` |
| forbidden alphabet | `I`, `L`, `O`, `U` |
| normalization trap | lowercase, leading/trailing whitespace, hyphen, Unicode lookalike |
| non-string | empty string, null, numeric value |
| alias collision | `G000000000000`, `ZZZZZZZZZZZZZ`, `0hzx2k7m9q4ae` |

DB manifest는 APP-468이 base commit에 고정한 Flyway schema 전체 inventory로 만든다. 현재 실측은 25 tables, 69 columns다. 이 숫자는 base commit이 바뀌면 재산출한다. 누락 방지 예시는 `accounts.user_id`, `sessions.user_id`, `agent_chat_approvals.note_id`다. `agent_chat_approvals.note_id`는 V14 table과 V18 column 조합에서 온다.

rollout은 APP-468/APP-469 source 검증, APP-467 promotion commit, 두 repo의 docs commit과 golden raw SHA pin, base-commit-pinned stored-value audit 0 fail-closed pre-deploy gate, Release N strict deploy, trusted internal/data metric 기준 one full release 0, N+1 DB CHECK 순서다. public invalid traffic은 deploy 후 gate metric에서 분리한다. CHECK 전에는 application rollback으로 되돌릴 수 있다. CHECK 뒤에는 strict-compatible release끼리만 app rollback할 수 있다. pre-strict app으로 되돌리려면 CHECK를 먼저 제거하는 forward Flyway compensating migration이 필수다. audit 없는 rewrite는 계속 금지한다.

```mermaid
flowchart LR
    S["APP-467 writing-a-spec PR<br/>spec.md only"] --> V["APP-468/APP-469<br/>source 검증"]
    V --> P["APP-467 contract-promotion PR<br/>golden + common convention<br/>version + changelog"]
    P --> C["두 repo pin<br/>docs commit + golden raw SHA"]
    C --> A["base-commit-pinned<br/>stored-value audit 0<br/>fail-closed pre-deploy gate"]
    A --> N["Release N<br/>strict deploy"]
    N --> O["trusted internal/data metric<br/>one full release 0"]
    O --> D["N+1 DB CHECK"]
```

AI outbound에서 invalid `approvalId`가 만들어지면 server fallback과 별개로 기존 SSE `error{code=INTERNAL,message=요청을 처리하지 못했습니다.}`를 정확히 1회 emit한 뒤 종료한다. `tool_approval_request`와 `message_end`는 emit하지 않는다. raw invalid ID와 Pydantic detail은 노출하지 않는다.

server가 upstream invalid `approvalId`를 받으면 DB 등록과 web passthrough를 둘 다 금지하고 기존 SSE `error{code=INTERNAL,message=요청을 처리하지 못했습니다.}`를 terminal로 낸다. `message_end`, raw invalid ID, Pydantic detail은 노출하지 않는다.

STOMP failure semantics는 경계마다 다르다. note topic의 invalid `noteId` SUBSCRIBE는 membership/application 호출 없이 silent reject한다. transcription connect의 invalid `sessionId`는 stream handler/repo 호출 없이 reply-id queue에 terminal `STT_CONNECTION_FAILED`를 낸다. audio/stop에서 아직 session이 바인딩되지 않은 invalid message는 silent drop한다. session이 바인딩된 뒤 invalid 또는 mismatched `sessionId`가 오면 handler에 전달하지 않고 bound canonical session을 `INVALID_CLIENT_MESSAGE` terminal로 종료한다.

REST body는 방향을 나눠 본다. request ingress invalid TSID는 400으로 거절한다. trusted server response body의 invalid TSID는 parser나 canonicalization을 하지 않고 upstream contract violation으로 fail-closed한다. APP-452 snapshot의 `candidateId`, `segmentId`, `noteId` 같은 ID가 invalid이면 APP-466 `BLOCKED_CONTRACT`로 끝내고 retry하지 않는다. watermark는 유지하고 model 호출과 apply는 0회다. 이 검증은 APP-452/APP-469가 application DTO와 ontology 진입 전에 수행한다.

이 변경은 계약 breaking patch다. 단, 이번 APP-467 writing-a-spec PR은 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md`만 바꾼다. actual golden JSON, `contracts/common-conventions.md`, docs patch version, changelog는 spec merge 뒤 APP-467 contract-promotion PR에서 함께 승격한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 이번 APP-467 writing-a-spec PR에서 계약 파일과 golden JSON까지 같이 바꾼다 | 이 PR의 범위는 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md` only다. 실제 계약 승격은 spec merge 뒤 APP-467 contract-promotion PR이 맡는다 |
| 기존 넓은 regex를 유지한다 | canonical 밖 첫 글자를 parser가 다른 값으로 접어 alias collision을 만든다 |
| lowercase와 ambiguous character를 canonicalize한 뒤 수용한다 | 원 입력 오류를 숨기고 서로 다른 wire ID를 같은 ID로 합친다 |
| `validate_tsid_wire`가 parser까지 호출한다 | validate-only 경로에서 valid와 invalid 모두 parser 0회여야 parser normalization trap을 구조적으로 막는다 |
| parser round-trip equality만으로 막는다 | parser가 이미 입력을 바꾼 뒤라 invalid 입력에서도 parser가 호출된다. APP-469는 strict-before-parse로 APP-452의 옛 문구를 대체한다 |
| generator 출력은 generator library를 믿고 그대로 발행한다 | generator bug나 dependency 변경이 wire/DB로 바로 나간다. 생성 직후 validator postcondition이 최후 방어선이어야 한다 |
| 각 repo가 golden vector를 복사한다 | Kotlin과 Python fixture가 독립 파일이 되어 drift를 감지하지 못한다 |
| consumer CI가 docs raw URL을 runtime fetch한다 | 네트워크와 branch 내용이 검증 입력이 되어 재현성이 깨진다. pinned docs commit의 local exact bytes만 검증 입력이어야 한다 |
| APP-467 promotion이 source 검증 없이 generated mirror만 합친다 | APP-468/APP-469가 제공한 source-owned 산출물을 원본과 대조해야 generated mirror와 hand-owned contract patch가 떠돌지 않는다 |
| server와 AI를 한 이슈에서 모두 바꾼다 | repo, PR, rollout, rollback 경계가 다르다. APP-468과 APP-469가 source를 소유하고 APP-467 promotion이 하나의 docs commit으로 합친다 |
| trusted internal/data metric과 public invalid traffic을 같은 gate로 본다 | public invalid traffic은 외부 오입력이라 one full release 0 gate를 영원히 막을 수 있다. gate는 trusted producer/internal wire/stored-data violation만 본다 |
| 기존 DB 값을 자동 rewrite한다 | rewrite는 비가역 지점이다. audit 없이 실행하면 alias collision이 실제로 어떤 row를 가리키는지 판단할 근거가 없다 |
| DB CHECK를 strict producer/consumer보다 먼저 넣는다 | CHECK 전에는 application rollback으로 되돌릴 수 있지만, CHECK 뒤 rollback은 compensating migration이 필요하다 |

## 범위 밖

- **이번 APP-467 writing-a-spec PR의 파일 범위** — `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md` only다. actual golden JSON, `contracts/common-conventions.md`, docs patch version, changelog는 이 PR에서 만들지 않는다.
- **APP-467 contract-promotion PR** — spec merge 뒤 actual golden JSON, `contracts/common-conventions.md`, docs patch version, changelog를 만들고 APP-468/APP-469 산출물을 원본 대조해 하나의 docs commit으로 합친다.
- **server source와 DB** — [APP-468](https://linear.app/minswon/issue/APP-468). DocsFixtures, REST validator, root `asyncapi.yml`, DB manifest/audit/migration, `clean openapi3` 산출물, STOMP mirror artifact를 맡는다.
- **heymoa-ai source와 hand-owned contract** — [APP-469](https://linear.app/minswon/issue/APP-469). AI adapter/code, AI hand-owned `openapi3-ai.yml`, chat SSE contract patch, Python validator, APP-452 parent acceptance 갱신을 맡는다. APP-452/APP-469는 trusted server response body 검증을 application DTO와 ontology 진입 전에 구현한다.
- **invalid stored row 복구 판단** — APP-468 audit 결과가 있어야 결정할 수 있다. 이 spec은 자동 rewrite를 금지하는 경계까지만 정한다.
- **계약 schema 본문 작성** — 정본은 `contracts/`다. 이 spec은 바뀌는 규약과 검증 기준을 설명하고 schema를 복사하지 않는다.

## 어떻게 실패하나

| 실패 | 감지 | 되돌리는 비용 |
|---|---|---|
| 이번 writing-a-spec PR에서 spec 밖 파일이 섞임 | APP-467 diff에 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md` 밖 변경이 보인다 | spec 밖 변경을 제거한다. 계약 승격은 별도 APP-467 promotion PR에서 한다 |
| APP-467 promotion이 source-owned 산출물을 원본 대조 없이 합침 | APP-468/APP-469 source 검증 결과와 promotion diff가 연결되지 않는다 | promotion을 멈추고 source owner가 제공한 산출물과 다시 대조한다 |
| base-commit-pinned stored-value audit가 0이 아님 | Release N strict deploy 전 pre-deploy gate가 실패한다 | fail-closed로 deploy를 멈춘다. audit 없는 rewrite는 하지 않고 mapping과 복구 판단을 별도로 한다 |
| audit를 빠져나간 invalid stored row가 Release N 뒤 발견됨 | trusted internal/data invalid metric이 잡는다 | strict app rollback 뒤 mapping과 복구 판단을 별도로 한다. automatic rewrite는 금지한다 |
| public invalid traffic이 gate metric에 섞임 | one full release 0 gate가 외부 오입력으로 실패한다 | public invalid traffic을 gate에서 분리하고 trusted producer/internal wire/stored-data violation만 본다 |
| invalid stored row가 N+1 DB CHECK 적용 때 발견됨 | APP-468 migration이 fail-closed한다 | CHECK가 적용되지 않았으므로 데이터 변경은 없다. mapping과 복구 판단을 별도로 해야 한다 |
| CHECK 뒤 pre-strict app으로 rollback함 | pre-strict app이 CHECK와 맞지 않는 값을 쓰려고 하면 DB가 거절한다 | strict-compatible release끼리만 app rollback할 수 있다. pre-strict app으로 되돌리려면 CHECK를 먼저 제거하는 forward Flyway compensating migration이 필수다 |
| REST ingress가 invalid TSID를 받음 | REST validator가 canonical full-match 실패를 잡는다 | 400으로 거절한다. DB와 downstream event에는 쓰지 않는다 |
| trusted server response body가 invalid TSID를 담음 | APP-452 snapshot의 `candidateId`, `segmentId`, `noteId` 같은 ID를 application DTO와 ontology 진입 전에 검증한다 | parser/canonicalization 없이 upstream contract violation으로 fail-closed한다. APP-466 `BLOCKED_CONTRACT`, no retry, watermark 유지, model/apply 0회다 |
| note topic invalid `noteId` SUBSCRIBE가 들어옴 | STOMP destination validator가 잡는다 | membership/application 호출 없이 silent reject한다 |
| transcription connect invalid `sessionId`가 들어옴 | connect validator가 잡는다 | stream handler/repo 호출 없이 reply-id queue에 terminal `STT_CONNECTION_FAILED`를 낸다 |
| audio/stop에서 미바인딩 invalid message가 들어옴 | binding 전 validator가 잡는다 | silent drop한다 |
| 바인딩 뒤 invalid 또는 mismatched `sessionId`가 들어옴 | bound canonical session과 message session 비교가 실패한다 | handler에 전달하지 않고 bound canonical session을 `INVALID_CLIENT_MESSAGE` terminal로 종료한다 |
| server가 upstream invalid `approvalId`를 받음 | AsyncAPI payload validator와 server event consumer가 잡는다 | DB 등록과 web passthrough를 둘 다 금지하고 기존 SSE `error{code=INTERNAL,message=요청을 처리하지 못했습니다.}`를 terminal로 낸다. `message_end`, raw invalid ID, Pydantic detail은 노출하지 않는다 |
| AI outbound에서 invalid `approvalId`가 만들어짐 | generator postcondition 또는 outbound validator가 잡는다 | server fallback과 별개로 기존 SSE `error{code=INTERNAL,message=요청을 처리하지 못했습니다.}`를 정확히 1회 emit한 뒤 종료한다. `tool_approval_request`와 `message_end`는 emit하지 않고 raw invalid ID와 Pydantic detail은 노출하지 않는다 |
| Kotlin과 Python golden 결과가 갈림 | 같은 docs commit과 artifact SHA를 읽은 validator의 pass/fail 결과가 다르다 | file missing, docs commit 불일치, SHA mismatch를 먼저 실패로 처리한다. 그 뒤 adapter 차이를 고친다 |
| parser가 validate-only 경로에서 호출됨 | validate-only spy가 valid/invalid 모두 0회가 아니라는 test가 실패한다 | `validate_tsid_wire`를 type+fullmatch만 하도록 고친다 |
| parser가 invalid parse wrapper 경로에서 호출됨 | invalid vector별 parse wrapper spy가 0회가 아니라는 test가 실패한다 | parse wrapper가 validation 실패 뒤 parser를 호출하지 않게 고친다 |
| generated mirror를 수동 patch함 | APP-468 diff에서 DocsFixtures/REST/root `asyncapi.yml`/code 변경 없이 generated OpenAPI만 바뀐다 | 수동 patch를 버리고 `clean openapi3` 결과로 다시 만든다 |
| DB manifest가 일부 컬럼만 본다 | base commit Flyway schema 전체 inventory와 diff에서 빠진 TSID 후보가 나온다 | inventory를 재산출한다. 현재 누락 방지 예시는 `accounts.user_id`, `sessions.user_id`, `agent_chat_approvals.note_id`다 |
| DB rewrite를 audit 없이 실행함 | 실행 전에는 감지되지 않는다. 실행 뒤에는 원 wire ID와 canonical ID 대응을 잃는다 | 비가역이다. 그래서 이 spec은 audit 없는 rewrite를 금지하고 fail-closed를 요구한다 |

## 열린 질문

- [ ] 없습니다

## 다 됐다고 판단하는 기준

- [ ] 이번 APP-467 writing-a-spec PR diff가 `projects/PRO-33-회의-중-맥락-연결/spec/APP-467/spec.md` only다
- [ ] spec merge 뒤 APP-467 contract-promotion PR이 actual golden JSON, `contracts/common-conventions.md`, docs patch version, changelog를 소유한다
- [ ] APP-467 promotion commit이 APP-468/APP-469 source-owned 산출물을 원본 대조해 하나의 docs commit으로 합친다
- [ ] APP-468이 DocsFixtures, REST validator, root `asyncapi.yml`, DB manifest/audit/migration, `clean openapi3` 산출물, STOMP mirror artifact를 제공한다
- [ ] APP-469가 AI adapter/code, AI hand-owned `openapi3-ai.yml`, chat SSE contract patch, Python validator, APP-452 parent acceptance 갱신을 제공한다
- [ ] common golden artifact의 top-level exact keys는 `schemaVersion`, `cases`이고 extra field는 reject된다
- [ ] common golden artifact의 `schemaVersion`은 JSON integer `1`이고 `cases`는 non-empty array다
- [ ] common golden artifact case exact keys는 `name`, `input`, `valid`이고 extra field는 reject된다
- [ ] common golden artifact case `name`은 non-empty unique string, `valid`는 JSON boolean, `input`은 JSON type을 그대로 보존한다
- [ ] common golden artifact의 UTF-8/LF canonical bytes SHA-256과 docs commit이 pin된다
- [ ] Kotlin과 Python validator가 pinned docs commit을 별도 checkout/export한 explicit local path에서 exact bytes로 읽고, 파일 누락·docs commit 불일치·SHA mismatch부터 실패한다
- [ ] consumer validator가 runtime network fetch를 하지 않는다
- [ ] `0000000000000`, `0HZX2K7M9Q4AE`, `FZZZZZZZZZZZZ`이 valid로 통과한다
- [ ] 12자, 14자, 첫 글자 `G`/`Z`, `I`/`L`/`O`/`U`, lowercase, leading/trailing whitespace, hyphen, Unicode lookalike, empty string/null/non-string, alias collision 입력이 validation error로 거절된다
- [ ] `validate_tsid_wire`는 valid와 invalid 모두 parser spy가 0회다
- [ ] optional `parse_tsid` wrapper는 validation 후 valid 입력에서만 parser spy가 1회이고 parser canonical output이 원문과 같다
- [ ] optional `parse_tsid` wrapper는 invalid 입력에서 parser spy가 0회다
- [ ] generator 출력이 생성 직후 같은 validator postcondition을 통과해야 wire 응답, event, DB에 발행된다
- [ ] wire manifest가 REST request ingress path/query/body/header, trusted server REST response body, STOMP destination parameter/sessionId/noteId, AsyncAPI payload, AI outbound approvalId를 포함한다
- [ ] server upstream invalid `approvalId`는 DB 등록과 web passthrough를 둘 다 금지하고 기존 SSE `error{code=INTERNAL,message=요청을 처리하지 못했습니다.}` terminal로 끝난다
- [ ] server upstream invalid `approvalId`는 `message_end`, raw invalid ID, Pydantic detail을 노출하지 않는다
- [ ] AI outbound invalid `approvalId`는 server fallback과 별개로 기존 SSE `error{code=INTERNAL,message=요청을 처리하지 못했습니다.}`를 정확히 1회 emit한 뒤 종료한다
- [ ] AI outbound invalid `approvalId`는 `tool_approval_request`와 `message_end`를 emit하지 않고 raw invalid ID와 Pydantic detail을 노출하지 않는다
- [ ] REST invalid TSID는 400으로 거절된다
- [ ] trusted server response body의 invalid TSID는 parser/canonicalization 없이 upstream contract violation으로 fail-closed된다
- [ ] APP-452 snapshot의 invalid `candidateId`, `segmentId`, `noteId`는 APP-466 `BLOCKED_CONTRACT`, no retry, watermark 유지, model/apply 0회로 끝난다
- [ ] APP-452/APP-469가 trusted server response body 검증을 application DTO와 ontology 진입 전에 구현한다
- [ ] note topic invalid `noteId` SUBSCRIBE는 membership/application 호출 없이 silent reject된다
- [ ] transcription connect invalid `sessionId`는 stream handler/repo 호출 없이 reply-id queue terminal `STT_CONNECTION_FAILED`로 끝난다
- [ ] audio/stop 미바인딩 invalid message는 silent drop된다
- [ ] 바인딩 뒤 invalid 또는 mismatched `sessionId`는 handler에 전달되지 않고 bound canonical session이 `INVALID_CLIENT_MESSAGE` terminal로 종료된다
- [ ] DB manifest가 base commit에 고정한 Flyway schema 전체 inventory로 만들어지고, base commit 변경 시 현재 실측 숫자 25 tables/69 columns를 재산출한다
- [ ] DB manifest 누락 방지 검토에 `accounts.user_id`, `sessions.user_id`, `agent_chat_approvals.note_id`가 포함된다
- [ ] `agent_chat_approvals.note_id`가 V14 table과 V18 column 조합에서 온다는 점이 누락 방지 예시에 반영된다
- [ ] APP-452 spec/plan의 parse 뒤 round-trip 문구가 superseded 되었고, APP-469가 strict-before-parse 기준으로 parent acceptance까지 갱신한다
- [ ] APP-468/APP-469 source 검증, APP-467 promotion commit, 두 repo의 docs commit+golden raw SHA pin, base-commit-pinned stored-value audit 0 fail-closed pre-deploy gate, Release N strict deploy, trusted internal/data metric 기준 one full release 0, N+1 DB CHECK 순서가 지켜진다
- [ ] base-commit-pinned stored-value audit가 0이 아니면 Release N strict deploy가 fail-closed로 멈춘다
- [ ] trusted internal/data metric 기준 one full release 0은 deploy 후 gate다
- [ ] public invalid traffic은 deploy 후 one full release 0 gate metric에서 분리된다
- [ ] CHECK 전 rollback은 application rollback으로 가능하다
- [ ] CHECK 뒤에는 strict-compatible release끼리만 app rollback할 수 있다
- [ ] CHECK 뒤 pre-strict app으로 되돌리려면 CHECK를 먼저 제거하는 forward Flyway compensating migration이 필수다
- [ ] invalid stored row가 발견되면 migration이 fail-closed하고 자동 rewrite가 실행되지 않는다
