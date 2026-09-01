# 후보와 apply 실행 상태

갱신: 2026-08-28

## 후보 상태

```mermaid
stateDiagram-v2
    [*] --> OPEN: CREATE
    OPEN --> OPEN: AMEND / CORRECT
    OPEN --> OPEN: REAFFIRM\n근거만 추가
    OPEN --> RETRACTED: RETRACT
    OPEN --> RESOLVED: RESOLVE\nQUESTION만
    RETRACTED --> [*]
    RESOLVED --> [*]
```

- `RETRACTED`와 `RESOLVED`는 모두 저장상 `CLOSED`다.
- 닫힌 후보는 새 자동 분석의 변경 대상이 아니다.
- `REAFFIRM`은 의미 revision 수를 올리지 않지만 다음 snapshot의 근거 상태는 바꾼다.

## apply run 상태

```mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: runKey와 payloadHash 등록
    IN_PROGRESS --> APPLIED: 모두 적용 또는 정상 empty
    IN_PROGRESS --> PARTIAL_RECORDED: 적용과 drop이 함께 있음
    IN_PROGRESS --> REJECTED_OUTPUT: 모든 output drop
    IN_PROGRESS --> REJECTED_STALE: snapshot 전제 변경
    IN_PROGRESS --> REJECTED_INVALID: 요청 불변식 위반
```

| 상태 | 의미 | AI 진행 처리 |
|---|---|---|
| `APPLIED` | 유효 output을 모두 적용했다. 정상 empty도 포함한다. | watermark 전진 |
| `PARTIAL_RECORDED` | 유효 항목은 적용하고 잘못된 항목은 격리했다. | watermark 전진, drop 관측 |
| `REJECTED_OUTPUT` | 모델 output이 모두 거절됐다. | 해당 시도 결과로 기록하고 재시도 정책 적용 |
| `REJECTED_STALE` | snapshot 뒤 원장이 바뀌었다. | 새 snapshot과 새 runKey로 다시 판단 |
| `REJECTED_INVALID` | payload나 operation 규칙이 틀렸다. | 같은 bytes를 반복하지 않고 계약 오류로 처리 |

같은 `runKey`와 같은 `payloadHash`는 최초 terminal 응답을 재생한다. 같은 key에 다른 hash나 다른 노트를 넣으면 기존 run을 바꾸지 않고 충돌로 거절한다.
