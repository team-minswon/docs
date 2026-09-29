# apply 거절이 lane을 세우지 않고, 서버가 거절할 payload를 투영이 만들지 않는다

- 이슈: [APP-506](https://linear.app/minswon/issue/APP-506)
- 프로젝트: [PRO-33 회의 중 맥락 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 읽은 문서: docs `origin/main @ a257b7e`

## 무엇이 문제인가

통합 스택에서 회의 두 건의 실시간 분석이 영구히 멈췄다. 경로는 둘이 겹쳐 있다.

**거절 처리가 없다.** server의 apply 거절(HTTP 422 `CONTEXT_APPLY_INVALID`)은
`terminal_error`가 `REJECTED_INVALID`로 정상 파싱한다. 그런데
`outcomes.apply_result`의 처리표에는 `APPLIED` · `PARTIAL_RECORDED` ·
`REJECTED_OUTPUT` · `REJECTED_STALE`만 있고 `REJECTED_INVALID`가 없다. 표에 없는
값은 「계약과 다른 응답」과 같은 칸으로 떨어져 lane이 `BLOCKED_CONTRACT`로 서고,
벗어나는 경로가 없다. worker는 1초마다 그 회의를 폴링하며 아무것도 하지 않는다.

**거절될 payload를 우리가 만든다.** 멈춘 run의 payload를 ai DB
`live_context_attempts`에서 꺼내 확인했다. CORRECT delta가 evidence
`REFUTES` 한 건으로 나갔는데, server `ContextApplyValidator`는 CORRECT에
SUPPORTS와 REFUTES가 둘 다 있어야 통과시킨다(최소 2건). 대상 후보의
ordinal·revision·status는 전부 일치했다 — 어긋난 것은 role 조합뿐이다.

이것은 한 건이 아니라 구조다. ai는 `wire.py`에서 연산별 role 검증을 의도적으로
걷어냈다 — 라벨 검증이 멀쩡한 명제를 죽여 실측에서 467건 중 17건을 잃었기
때문이다. 그러나 server는 연산별 불변식을 그대로 강제한다. 그 결과 걷어내기
전에는 항목 하나를 잃었지만, 지금은 항목 하나 때문에 payload 전체가 거절되고
lane이 죽는다. CREATE에 CONDITIONS 하나만 실려도(걷어낸 이유가 된 바로 그 모양)
같은 422가 난다.

server가 어느 규칙에 걸렸는지는 응답에 없다(`details: null`). 원인은 ai에 영속된
payload와 server 검증 코드를 대조해서만 알 수 있었다.

## 이렇게 만든다

셋을 한 방향으로 고친다: **불변식 위반은 payload가 아니라 항목 단위로, apply
전에 죽는다. 그래도 거절되면 lane이 아니라 시도가 죽는다.**

```mermaid
flowchart LR
    A[모델 출력] --> B["투영<br/>(`project.py`)<br/>CORRECT에 SUPPORTS 파생"]
    B --> C["검증<br/>(`validation.py`)<br/>어긴 항목만 drop"]
    C --> D[apply]
    D -->|"422 거절"| E["시도 ABANDONED<br/>다음 배치 진행"]
    D -->|"스키마 위반 응답"| F[lane BLOCKED_CONTRACT]
```

1. **거절 처리.** `outcomes.apply_result` 처리표에 `REJECTED_INVALID`를
   `REJECTED_OUTPUT`과 같은 종료로 넣는다 — 시도는 ABANDONED, watermark는
   그 구간 끝으로 전진, lane은 산다. 거절 사유(`error.code`)와 구간이 dispatch
   관측 로그에 남는다. 지금은 `error_type=none`으로 찍혀 거절이 있었다는 사실
   자체가 ai 로그에 없다.
2. **연산별 role 규칙을 한 곳의 표로.** `reading/validation.py`에 연산 →
   허용·필수 role 표와 검사 함수 하나를 두고, delta를 확정하는 기존 경로에서
   부른다. 값은 server `ContextApplyValidator`와 1:1이다 — CREATE·REAFFIRM·
   RESOLVE 결과는 SUPPORTS 1건 이상, CORRECT는 SUPPORTS와 REFUTES 둘 다,
   RETRACT는 RETRACTS만, AMEND에는 REFUTES·RETRACTS 금지. 어긴 항목은 다른
   drop 사유들과 같은 자리에서 `INVALID_EVIDENCE_ROLE`로 drop된다 — payload가
   아니라 항목 하나만 죽고, drop은 server 계약의 정식 어휘로 신고된다.
   wire 모델(문법)에는 손대지 않는다 — 규칙이 모델 여섯에 흩어지면 server
   표와 대조할 수 없고, 다음 규칙 변경이 여섯 곳을 고치게 된다.
3. **CORRECT의 SUPPORTS 파생.** 투영에서 REPLACE에 REFUTES만 있으면 같은 batch
   줄에 SUPPORTS를 함께 단다. 정정의 정의상 옛 내용을 뒤집는 그 발화가 새
   내용의 근거다 — 모델에게 두 번 묻지 않고 파생한다는 기존 원칙의 연장이다.
   evidence가 이미 상한(3건)이면 파생하지 않고 검증이 drop한다.

걷어낼 때의 근거(라벨은 간선이지 노드의 유효조건이 아니다)는 그래프 관점에서
여전히 참이다. 그래도 거르는 것은, server가 강제하는 한 클라이언트만 완화하면
손실이 항목에서 lane으로 커지기 때문이다. `wire.py`의 role 설명에는 검증이 사는
자리를 가리키는 문장만 더한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| server 검증을 완화해 role을 간선 라벨로 수용 | 후보 정본과 apply 검증은 server 소유다. 계약 변경 왕복이 크고, 진행 중인 APP-497과 겹친다. CREATE+CONDITIONS 류(17/467)의 구제는 이 길이 열릴 때 server 이슈로 다룬다 |
| drop 없이 전부 파생으로 구제 | CORRECT 외의 조합은 파생할 근거가 없다. CONFIRM에 REFUTES가 실린 것은 모순이라, 라벨을 바꿔 살리면 근거를 지어내는 것이 된다 |
| 거절된 구간을 재분류해 재시도 | 불변식 위반은 결정적이라 같은 입력은 같은 거절을 낳는다. 다음 배치가 곧 오고 후보는 남아 있다 |
| 막힌 lane 자동 복구 | `resume_lane` 수동 경로가 이미 있고, 막힌 두 건은 끝난 테스트 회의다. 자동 복구는 원인이 남아 있으면 즉시 다시 막힌다 |

## 범위 밖

- server가 거절 사유를 남기는 관측성 — APP-507. 사유는 로그와 run 행에만 두고 오류 응답의 `details` 는 `null` 그대로다(아래 「APP-507」)
- shortlist 선별의 3축 전환과 색인 — APP-514
- `ContextApplyValidator` 규칙 자체의 변경 — server 소유

## 어떻게 실패하나

**파생한 SUPPORTS가 의미상 틀릴 수 있다.** 발화가 옛 내용을 뒤집기만 하고 새
내용을 지지하지 않는 경우 근거 라벨이 오염된다. evidence는 revision에 남으므로
후보 이력에서 사람이 볼 수 있고, 파생만 되돌리면 그 뒤의 같은 delta는 drop으로
돌아간다 — 무엇을 잃는지가 바뀔 뿐 쌓인 데이터가 깨지지는 않는다. 정정 delta를
통째로 잃는 쪽이 더 큰 손실이라는 판단은 사용자가 확인했다.

**옮긴 규칙이 server보다 엄격하면** server가 받았을 항목을 ai가 미리 죽인다.
규칙을 `ContextApplyValidator`에서 1:1로 옮기고 pair 검사로 대조해 감지한다.

**ABANDONED는 되돌릴 수 없다.** watermark가 전진하므로 거절된 배치의 변경은
영구히 사라진다. `REJECTED_OUTPUT`이 이미 받는 위험과 같고, 로그의 거절
사유로 감지한다. 셋이 함께 배포되면 규칙에 걸릴 것이 뻔한 거절은 apply 전에
drop으로 걸러지므로, 이 경로까지 오는 거절은 드물어야 정상이다.

## 열린 질문

- [x] 없습니다

## 다 됐다고 판단하는 기준

- [ ] apply가 422를 받은 뒤 같은 회의의 다음 배치가 `attempt_status=PROCESSED`로 처리되고 후보 수가 늘어난다
- [ ] REFUTES만 실린 REPLACE가 SUPPORTS 파생으로 CORRECT가 되어 apply를 통과한다
- [ ] 파생으로 복구할 수 없는 role 조합은 `INVALID_EVIDENCE_ROLE` drop으로 나가고 payload는 통과한다
- [ ] 422를 받은 시도의 거절 사유와 구간이 dispatch 로그로 식별된다
- [ ] 스키마가 실제로 어긋난 응답에서는 여전히 `BLOCKED_CONTRACT`로 선다

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 증상: 통합 스택에서 회의 `0REJS4ZMNNGYK`(10:08:15Z 거절, 후보 13건에서 정지)와 `0REKM93BSNGY0`(12:13:49Z 거절, 발화 335번까지 쌓였는데 분석은 228번에서 정지)가 422 `CONTEXT_APPLY_INVALID` 뒤 `BLOCKED_CONTRACT` 로 섰다. `outcomes.apply_result` 처리표에 `REJECTED_INVALID` 가 없어 거절이 계약 위반 칸으로 떨어졌다.
- 422 의 원인(ai 의 `live_context_attempts` payload 원문으로 확인): run `0REJW3TG7JEYW` 은 CREATE delta 에 `CONDITIONS` evidence, run `0REKRVE79QXVM` 은 CORRECT delta 에 evidence 가 `REFUTES` 1건뿐이었다. ai 가 `wire.py` 에서 연산별 role 검증을 걷어낸(라벨 검증이 명제 467건 중 17건을 죽이던 것) 반면 server 는 연산별 불변식을 그대로 강제해서 생긴 균열이다.
- heymoa-ai [PR #126](https://github.com/team-minswon/heymoa-ai/pull/126) → `proj-33` squash `96a50e5`. spec 은 docs #33. 검사 넷 1,933 passed, codex 1회차 P1·P2 0건.
- 남은 것: pair 대조는 `heymoa-app:local` 이미지가 없어 미실행. server 의 evidence 중복 금지 규칙은 범위 밖이라 중복이면 여전히 422 지만 lane 은 살고 사유가 남는다. 막힌 통합 스택 lane 2건은 끝난 테스트 회의라 `resume_lane` 수동 복구로 뒀다.

### APP-507 — server 가 거절 사유를 로그와 run 행에 남긴다

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

APP-507 은 위 두 거절의 원인을 server 쪽에서 가리려던 heymoa-server 이슈다. spec 없이 이슈 본문으로 진행해 여기에 붙인다.

- 증상·원인: apply 거절 뒤 남는 것이 WARN 한 줄뿐이었다 — `문맥 분류 run 거절: noteId=0REKM93BSNGY0, runKey=0REKRVE79QXVM, rejection=INVALID, httpStatus=422, errorCode=CONTEXT_APPLY_INVALID`. `ContextApplyValidator` 가 20개 넘는 조건을 복합 `if` 하나로 묶어 같은 `invalid()` 로 던졌고, `JdbcContextClassificationStore`·`ApplyContextClassificationRunHandler` 도 인자 없는 `ContextApplyInvalidException()` 을 던졌으며, `GlobalExceptionHandler` 가 `PayloadHashException` 과 함께 `CONTEXT_APPLY_INVALID` 하나로 접었다. run 행의 `terminal_body` 는 같은 응답 본문이고 요청 payload 는 `payload_hash` 로만 남아, 원인 후보를 배제할 근거가 어디에도 없었다.
- 고친 방식: 거절 조건 40여 개를 `ContextApplyRejectReason` 식별자로 나눠 예외가 싣게 했다. `RejectContextClassificationRunHandler` 의 WARN 에 `reason=` 키를 붙이고, V39 가 `context_classification_runs.rejection_reason`(`VARCHAR(64)`, NULL 허용)에 저장한다. `PAYLOAD_HASH_MISMATCH` 는 run 시작 전에 던져져 행이 없으므로 로그에만 남는다. validator 를 통과한 뒤 저장에서 걸린 것은 `STORE_` 접두어로 따로 뒀다 — 같은 규칙이라도 저장 단계에서 걸렸다는 것 자체가 validator 의 구멍이기 때문이다.
- 안 한 것: 사유를 오류 응답의 `error.details` 에 싣지 않았다(검증 내부 구조를 계약에 넣지 않는다). 응답은 그대로 `CONTEXT_APPLY_INVALID` 에 `details: null` 이라 계약 미러가 움직이지 않았다. payload 원문도 저장하지 않았다(회의 내용이 그대로 남는다 — 사유 식별자로 부족하면 따로 다룬다).
- 규명: 계측을 넣고 통합 스택에서 재현하는 대신, ai 가 `live_context_attempts`(heymoa_ai DB)에 저장해 둔 payload 원문을 회수해 검증 규칙과 대조했다(더 싸고 확실했다). 두 위반 모두 snapshot 상태와 무관하게 확정 거절되는 종류라 정적 대조로 특정된다.
  - `0REJW3TG7JEYW`: CREATE delta 의 evidence 가 line 46 `SUPPORTS` + line 48 `CONDITIONS`(둘 다 BATCH)인데 CREATE 는 SUPPORTS·REFERENCES 만 허용한다 → `EVIDENCE_ROLE_NOT_ALLOWED`.
  - `0REKRVE79QXVM`: CORRECT delta 의 evidence 가 `REFUTES` 1건인데 CORRECT 는 SUPPORTS+REFUTES 짝 최소 2건이다 → `EVIDENCE_COUNT_INVALID`.
  - server 판정은 계약대로였다. 처방은 ai 가 보내기 전에 위반 delta 를 drop 하는 것(계약의 drop 사유 `INVALID_EVIDENCE_ROLE` 이 그 자리)이라 APP-506 이 처리했다.
- 이슈가 의심한 후보 넷은 모두 원인이 아니었다.
  - `shortlist.size > 12`: 두 run 모두 12 로 상한 이내.
  - 후보 `status != OPEN`·`ordinal` 불일치: 거절 시점 스냅샷의 후보 25건이 전부 `OPEN`, ordinal 1~25 연속.
  - evidence 의 role↔source 짝(window 줄을 `SUPPORTS` 로 인용): 두 payload 의 evidence line 이 전부 BATCH.
  - `calculatedPayloadHash != payloadHash`: 그 경로는 run 시작 전에 던져 run 행을 안 만든다(기존 IT `재계산 payloadHash가 다르면 tx1 run도 만들지 않는다`). 관측한 거절 둘은 모두 `REJECTED_INVALID` run 행이 있어 코드 구조만으로 배제된다.
- 기존 거절 행 2건은 `rejection_reason` 이 NULL 이다 — 복원 근거가 없어 V39 가 채우지 않고(주석에 명시, 그래서 NOT NULL 도 안 걸었다) 그 2건의 원인은 위 규명으로만 알려져 있다. 되돌리기는 새 마이그레이션의 `DROP COLUMN` 이고 잃는 것은 사유 이력뿐이다.
- heymoa-server [PR #176](https://github.com/team-minswon/heymoa-server/pull/176) → `proj-33` squash(이슈 댓글의 SHA 는 `69aa44e`, 지금 heymoa-server 이력에서는 `667ab1a2`). 단위 테스트 3건과 IT 2건을 늘렸고 `spotlessCheck build` 가 초록이었다.
- 그 뒤: 식별자 집합은 이 이슈가 만든 그대로가 아니다. APP-543(줄 맵·shortlist·해시 제거와 `segmentId` 인용, server #192)이 shortlist·line map·해시 계열을 없앴고 APP-547 이 연산별 role 규칙의 거절을 걷어, 지금 `dev` 의 `TranscriptAnalysisRejectReason` 은 19개이며 위 `EVIDENCE_*` 둘은 없다. APP-549 가 사유를 run 조회 응답의 `rejectionReason` 으로 열었다.

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. docs/contracts/ 가 정본이다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
