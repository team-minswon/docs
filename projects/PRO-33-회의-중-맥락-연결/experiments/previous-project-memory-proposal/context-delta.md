# 전사에서 상태 델타까지

갱신: 2026-08-19

이 문서는 final 전사 한 건이 이전 맥락을 이어 후보 줄·전이·근거가 되는 과정을 설명한다.

예시의 `L-7`은 본문 유사도로 `K-41`을 발견한 줄이 아니다. 사용자가 회의 시작 때 이전 승인 결정 `K-41`을 선택했고, server가 `K-41`을 층 1 snapshot에 고정한 후 `L-7`을 연 것이다. 연결 계보는 `K-41 → meeting start snapshot → L-7`로 남는다.

## 끝의 종류

| 표기 | 의미 | 아닌 것 |
|---|---|---|
| STT `<end>` | 발화 하나가 final segment로 확정됨 | 안건·결정·회의 종료 |
| LangGraph `END` | 현재 segment batch의 델타 계산이 끝남 | DB commit·발행·승인 |
| `WITHDRAWN` | 후보 줄이 명시적 근거로 철회됨 | 행 삭제 |
| 회의 `CLOSED` | 실시간 입력 범위가 고정됨 | 미검토 후보의 자동 승인 |

## 맥락 다섯 층

| 층 | 내용 | 갱신 | 소유 |
|---|---|---|---|
| 0 | 시스템 규칙·출력 schema | 배포 | ai prompt revision |
| 1 | 회의·프로젝트·참가자·사람이 선택한 이전 승인 맥락 | 회의 시작 | server snapshot |
| 2 | 현재 열린 후보 줄 | 줄 생성·제자리 수정 | server 후보 정본 |
| 3 | 직전 final 발화와 그 발화가 건드린 줄 | 매 호출 | server sequence |
| 4 | 이번 final segment batch의 text·segment IDs | 매 호출 | server 전사 정본 |

층 2는 줄을 삭제·재정렬하지 않고 append 또는 제자리 수정한다. 사람 화면의 순위와 모델 입력 순서는 다르다. 이 규칙이 반복 prompt prefix를 안정적으로 유지한다.

## 연속 예시

```text
이전 화면
L-7 [DECISION · PROPOSED] 전 플랫폼 8월 21일 출시

sequence 101 / S-101 / "웹은 21일 가능한데"
→ L-7 AMENDED
→ "웹 8월 21일, 모바일 일정 재논의"
→ evidence(S-101, CONDITIONS)

sequence 102 / S-102 / "모바일은 QA 때문에 9월 4일로 바꾸죠"
→ L-7 AMENDED
→ "웹 8월 21일, 모바일 9월 4일 출시"
→ evidence(S-102, SUPPORTS)

sequence 103 / S-103 / "그렇게 합시다"
→ L-7 STATE_ADVANCED: PROPOSED → AGREED
→ evidence(S-103, SUPPORTS)
```

segment는 세 개지만 후보 줄은 하나다. 반대로 한 segment가 일정 결정과 QA 할 일 두 줄의 근거가 될 수도 있다.

## 실시간 workflow

```mermaid
sequenceDiagram
    participant STT
    participant S as heymoa-server
    participant A as heymoa-ai
    participant DB as heymoa DB
    participant P as PRO-34

    STT->>S: final segment S-103, sequence=103
    S->>DB: segment·input batch 멱등 저장
    S->>S: 층 1~4 조립
    S->>A: screen + previous + current batch
    A->>A: build-context → invoke-model
    A->>A: parse-deltas → apply-deltas → END
    A-->>S: delta·transition proposal
    S->>S: segment IDs 근거 연결·revision 검사
    S->>DB: line·transition·evidence·event outbox commit
    S-->>P: committed event sequence
```

AI는 segment ID를 생성하지 않고 server DB에 쓰지 않는다. server가 요청에 들어 간 실제 segment IDs를 적용 결과에 붙인다.

## 델타와 전이

AI delta는 `line_id?`, `kind`, `content`, `state`, `evidence_role`, `value?`, `mention?`, `mention_role?`, `extra`를 낸다. 코드는 before/after를 비교해 다음 전이를 만든다.

| 전이 | 조건 |
|---|---|
| `OPENED` | 기존 line ID 없음 |
| `STATE_ADVANCED` | 상태 순서가 앞으로 이동 |
| `AMENDED` | 내용 변경 |
| `REAFFIRMED` | 내용·상태 같음 |
| `WITHDRAWN` | 명시적 철회 근거가 있음 |

상태는 `PROPOSED → CONDITIONED → AGREED → WITHDRAWN`로만 전진한다. `AGREED`는 AI 관찰이며 사람 승인이 아니다.

## 재처리·장애

- 같은 `meeting_id + input_batch_id`는 한 번만 수락한다.
- 같은 `run_id + delta_ordinal`은 한 번만 적용한다.
- 같은 멱등 키에 다른 payload hash가 오면 거부한다.
- 늦은 AI 결과가 더 높은 line revision이나 사람 수정을 덮지 못한다.
- timeout·malformed output·저장 충돌은 빈 정상 결과가 아니라 실패 범위로 남긴다.
- AI 장애가 전사 저장·회의 진행·종료를 막지 않는다.
