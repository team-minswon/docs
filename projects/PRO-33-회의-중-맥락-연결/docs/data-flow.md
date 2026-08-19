# 데이터 흐름

갱신: 2026-08-19

## 데이터와 정본

| 데이터 | 생성 | 정본 | 파생·캐시 | 삭제 주체 |
|---|---|---|---|---|
| 끝난 전사 | 회의 기록 | 기존 회의 기록 경로 | ai 분석 입력 | 노트·회의 삭제 정책 |
| 시작 스냅숏 | 사용자가 확정한 브리핑을 server가 수락 | server | 현재 권한으로 거른 Push Agent·ai용 조립 결과 | server |
| 사건 변화 이력 | ai 제안을 server가 수락 | 잠정 제안과 적용 이력의 정본인 server. 프로젝트 사실의 정본은 아님 | 현재 사건 표현 | server |
| 사람 정정 | 권한 있는 사용자 | server | 정정을 반영한 현재 표현 | server |
| 실패 범위 | server·ai | server | 복구 대상·사용자 상태 표시 | server |
| 종료 인계 | server | server의 논리 인계와 불변 revision | 회의 후 분석 입력 | server |
| 첨부 자료 | 첨부파일 프로젝트 | 후속 첨부파일 계약 | 맥락에는 권한 있는 버전 참조·출처·확인 시각·읽기 상태만 보존 | 첨부파일 소유 주체 |

## 흐름

```mermaid
flowchart LR
    BRIEF["사용자가 확정한 브리핑<br/>추가·제거·수정·순서"] --> SNAP["시작 스냅숏"]
    RECORD["끝난 전사"] --> JOURNAL[("server 맥락 이력")]
    SNAP --> JOURNAL
    JOURNAL --> AI["ai 사건 제안"]
    AI --> JOURNAL
    HUMAN["사람 정정"] --> JOURNAL
    JOURNAL --> VIEW["현재 사건 표현"]
    JOURNAL --> HANDOFF["종료 인계 revision"]
    HANDOFF --> POST["회의 후 전체 분석"]
    POST --> REVIEW["최종 검토"]
```

## 정상 흐름 sequence

```mermaid
sequenceDiagram
    participant User as 회의 시작자
    participant Record as 회의 기록
    participant Server as server
    participant AI as ai
    participant Post as 회의 후 분석
    participant Review as 최종 검토

    User->>Server: 회의 시작·확정 브리핑
    Server->>Server: 사용자 편집 결과 고정·현재 권한 확인
    loop 끝난 전사마다
        Record->>Server: 전사·순서 식별자
        Server->>Server: 원 기록 선보존
        Server->>AI: 맥락·현재 사건·관계·사람 수정과 분석
        AI-->>Server: 사건 생성·보완·근거 기여·관계 제안
        Server->>Server: 검증 후 사건 변화 이력 적용
    end
    User->>Server: 회의 종료
    Server->>Server: 수락 입력 상태·인계 revision 고정
    Server-->>Post: 사건·근거·관계·수정·실패·처리 중 범위
    Post-->>Review: 전체 분석 결과·원 인계 계보·차이
```

## 사람 정정과 늦은 자동 결과 sequence

```mermaid
sequenceDiagram
    participant AI as ai
    participant Server as server
    participant User as 권한 있는 사용자
    participant Consumer as 공동 Viewer·Push Agent·회의 후 분석

    AI-->>Server: 사건 버전 2 제안
    Server-->>User: 사건 버전 2 제공
    User->>Server: 버전 2의 유형·내용 정정
    Server->>Server: 사람 정정 버전 3 보존
    AI-->>Server: 늦게 도착한 버전 2 재분석
    Server->>Server: 중복 제거·정정 필드 보호
    Server-->>Consumer: 사람 정정을 포함한 현재 버전
```

## 부분 실패·복구·종료 후 revision sequence

```mermaid
sequenceDiagram
    participant Record as 회의 기록
    participant Server as server
    participant AI as ai
    participant Post as 회의 후 분석

    Record->>Server: 전사 10
    Server->>AI: 전사 10 분석
    AI--xServer: 분석 실패
    Server->>Server: 입력 10·마지막 정상 9·실패 사유 보존
    Record->>Server: 전사 11
    Server->>Server: 전사 저장·회의 진행 계속
    Server->>AI: 실패 범위 10 재처리
    alt 재처리 성공
        AI-->>Server: 입력 10 결과
        Server->>Server: 중복 없이 적용·실패 해소
    else 종료까지 실패·처리 중
        Server->>Server: revision 1에 APPLIED·FAILED·PENDING 고정
    end
    Server-->>Post: revision 1·누락 범위·재시도 가능 여부
    opt 종료 뒤 복구 성공
        AI-->>Server: 실패 범위 결과
        Server->>Server: 이전 revision을 바꾸지 않고 revision 2 생성
        Server-->>Post: revision 2·supersedes revision 1
    end
```

## 유실·중복·정정

- 입력 순서의 빈자리는 자동으로 전사 유실로 판단하지 않는다. 회의 전체 수락 순서, 원 세션·전사 버전·인과 선행, 시각과 세션 상태를 함께 보고 누락 범위를 판단한다. APP-398이 해결되지 않은 다중 세션 자료는 정상 순서로 간주하지 않는다.
- 중복 입력과 중복 ai 결과는 각각의 식별자로 하나만 적용한다.
- 역순으로 도착한 결과는 새 근거를 추가할 수는 있지만 사람 정정·현재 버전·종료 인계를 과거로 되돌리지 못한다.
- ai가 다른 유형·묶음·상태를 제안하면 기존 이력을 교체하지 않고 새 변화로 남긴다.
- 필드 미제공은 기존 값을 유지하고, 삭제·해제·철회는 명시 연산으로만 적용한다.

## 보존과 삭제

- 보존 기간은 현재 회의·노트 보존 정책과 같아야 하며, 근거 없이 수치를 새로 만들지 않는다.
- 노트·회의 삭제는 시작 스냅숏, 사건 이력, 근거 연결, 사람 정정, 실패 범위, 모든 인계 revision과 파생 표현에 함께 전파돼야 한다.
- 참조한 프로젝트 항목·첨부 원본 삭제는 시작 당시 스냅숏을 다시 쓰지 않되 새 읽기·검색·AI 입력·인계에서 본문과 표시용 요약을 제거하고 참조 무효 상태로 바꾼다.
- 삭제 시작 즉시 새 읽기·검색·AI 입력·발행·인계·복구에서 대상을 제외한다.
- 삭제 감사는 본문을 복제하지 않고 요청 주체·범위·시각·결과만 남긴다.
- 복구본에서 삭제한 맥락이 다시 인출되면 복구 성공으로 판정하지 않는다.
