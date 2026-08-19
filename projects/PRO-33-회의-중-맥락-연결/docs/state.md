# 상태와 전이

갱신: 2026-08-19

회의 맥락의 수명주기, 사건 처리 상태, 결과의 신뢰 단계를 하나의 값으로 합치지 않는다. 예를 들어 분석이 실패해도 맥락은 계속 진행 중일 수 있고, ai 제안을 성공적으로 저장해도 그 내용은 아직 승인본이 아니다.

## 상태 정의

### 회의 맥락 수명주기

| 상태 | 뜻 | 진입 조건 | 종료 조건 |
|---|---|---|---|
| `OPEN` | 회의 시작 맥락이 고정되고 발화를 받는 중 | 회의 시작·권한 확인 완료 | 종료 요청 |
| `CLOSING` | 새 입력을 닫고 현재 버전과 실패 범위를 고정하는 중 | 종료 요청 수락 | 인계본 고정 또는 종료 실패 |
| `HANDOFF_PARTIAL` | 불변 인계 revision은 발행됐지만 실패·처리 중 범위가 남아 있음 | 일부 입력이 `FAILED`·`PENDING`인 채 종료 | 새 revision 발행, 복구 완료 또는 복구 불가 판정 |
| `HANDED_OFF` | 최신 인계 revision의 모든 수락 입력이 적용·명시적 실패로 고정됨 | 인계 revision 저장 완료 | 삭제 또는 보존 정책 적용 |
| `CLOSE_FAILED` | 첫 인계 revision도 만들지 못했지만 원 기록과 성공 범위는 남아 있음 | 종료 인계 저장 실패 | 재시도 성공 또는 복구 불가 판정 |
| `RECOVERY_EXHAUSTED` | 남은 실패 범위를 더 처리할 수 없고 그 사실을 최종 revision에 고정함 | 복구 불가 판정 | 삭제 또는 보존 정책 적용 |

### 입력 처리 상태

| 상태 | 뜻 | 진입 조건 | 종료 조건 |
|---|---|---|---|
| `RECEIVED` | 끝난 전사를 정본에 보존함 | 전사 수락 | 분석 시작 |
| `PROCESSING` | ai가 사건·근거 변화를 제안하는 중 | 분석 요청 수락 | 성공 또는 실패 |
| `APPLIED` | 제안을 중복·순서·수정 우선순위에 맞게 반영함 | server의 적용 완료 | 종료 인계에 포함 |
| `FAILED` | 해당 입력 범위를 처리하지 못함 | 분석·적용 실패 | 재시도 또는 실패 범위 인계 |

### 사건 표현의 신뢰 단계

| 단계 | 뜻 | 프로젝트 기억 사용 |
|---|---|---|
| `AI_PROPOSAL` | ai가 원 기록에서 만든 잠정 표현 | 불가 |
| `HUMAN_EDITED_PROPOSAL` | 사람이 일부 의미를 고친 잠정 표현 | 불가 |
| `REVIEW_INPUT` | 종료 인계본에 고정된 후보 | 불가. 회의 후 검토의 입력일 뿐 |

`REVIEWED`·`APPROVED`·현재 프로젝트 상태는 이 프로젝트의 전이가 아니다. 회의 후 최종 검토만 그 단계를 만들 수 있다.

## 전이

```mermaid
stateDiagram-v2
    [*] --> OPEN: 시작 스냅숏 고정
    OPEN --> OPEN: 전사·사건·정정 누적
    OPEN --> CLOSING: 회의 종료 요청
    CLOSING --> HANDED_OFF: 수락 입력이 모두 적용·명시적 실패
    CLOSING --> HANDOFF_PARTIAL: 실패·처리 중 범위 포함 revision 발행
    CLOSING --> CLOSE_FAILED: 인계 실패
    CLOSE_FAILED --> HANDED_OFF: 같은 종료 요청 재시도
    CLOSE_FAILED --> HANDOFF_PARTIAL: 부분 인계 재시도 성공
    HANDOFF_PARTIAL --> HANDOFF_PARTIAL: 복구 결과를 새 revision으로 발행
    HANDOFF_PARTIAL --> HANDED_OFF: 남은 입력 처리 완료
    HANDOFF_PARTIAL --> RECOVERY_EXHAUSTED: 복구 불가 범위 고정
```

```mermaid
stateDiagram-v2
    [*] --> AI_PROPOSAL: 사건 제안 적용
    AI_PROPOSAL --> AI_PROPOSAL: 새 근거·자동 재분석
    AI_PROPOSAL --> HUMAN_EDITED_PROPOSAL: 사람 정정
    HUMAN_EDITED_PROPOSAL --> HUMAN_EDITED_PROPOSAL: 정정과 양립 가능한 근거 추가
    AI_PROPOSAL --> REVIEW_INPUT: 종료 인계
    HUMAN_EDITED_PROPOSAL --> REVIEW_INPUT: 수정 포함 인계
```

## 금지된 전이와 동시성

- 종료 요청을 수락하면 새 입력을 받지 않는다. 이미 수락한 입력은 `APPLIED`·`FAILED`·`PENDING` 가운데 하나로 첫 인계 revision에 포함한다.
- `HANDOFF_PARTIAL`·`HANDED_OFF`에서 `OPEN`으로 돌아가지 않는다. 누락 보완은 새 인계 revision으로 남기며 이미 소비한 revision을 조용히 교체하지 않는다.
- `HUMAN_EDITED_PROPOSAL`을 늦은 ai 결과로 `AI_PROPOSAL`로 되돌리지 않는다.
- `REVIEW_INPUT`을 자동으로 승인된 프로젝트 기억으로 옮기지 않는다.
- 같은 입력을 동시에 처리하면 입력 식별자로 하나만 적용한다. 다른 입력이 순서를 바꾸어 도착하면 회의 전체 수락 순서·인과 선행·사람 정정 버전을 기준으로 수렴한다.
- 필드 미제공은 현재 값을 유지한다. 명시적 해제·삭제·철회 연산만 값을 없앨 수 있다.
- 사건 유형·내용·안건 관계의 경합에서 어느 사람 필드를 고정할지는 미확인이며 구현 spec 전에 정한다.

## 관측

- 각 입력의 마지막 수락·분석 시작·적용·실패 시각과 사유를 남긴다.
- 맥락별 마지막 정상 입력, 재시도 대상, 중복 억제, 역순 거부, 사람 정정 보호 결과를 확인할 수 있어야 한다.
- 어떤 상태가 얼마나 오래 멈추면 장애로 볼지는 실제 통합 지연을 측정하기 전에 수치로 정하지 않는다.
