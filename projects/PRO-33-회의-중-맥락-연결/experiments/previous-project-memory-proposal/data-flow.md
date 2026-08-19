# PRO-33 데이터 흐름

갱신: 2026-08-19

## 정본 표

| 데이터 | 생성 | 정본 | 파생 |
|---|---|---|---|
| final transcript segment | 회의 기록 | heymoa DB | 상태 델타 입력·검색 projection |
| analysis run·prompt hash | server | heymoa DB | 관측·실패 집계 |
| live line·transition·evidence | ai 계산, server 검증·적용 | heymoa DB | 화면 projection |
| emitted event | server | heymoa DB 발행 원장 | PRO-34 projection·Notifier |
| post result | ai | server가 보존한 run·차이 | 회의 기록 후보 |
| human confirmation | 사용자 | heymoa DB | 승인 항목 반영 효과 |
| approved item·relation·evidence | server | 승인 지식 그래프 | ai 검색 투영 |
| search chunk·embedding | ai | heymoa_ai DB의 재구축 가능 투영 | Retriever 후보 |

## 실시간

~~~mermaid
sequenceDiagram
    participant Record as 기록
    participant Server as server
    participant AI as ai 상태 델타
    participant DB as heymoa
    participant Push as PRO-34

    Record->>Server: final segment
    Server->>DB: 원본·input ID
    Server->>Server: 조각 병합·다섯 맥락 층
    Server->>AI: 현재 화면·직전 결과·이번 segment batch
    AI-->>Server: delta ordinal·transition·evidence role
    Server->>DB: 검증 후 원자 커밋
    Server->>DB: emitted event
    Server-->>Push: cutoff 다음 meeting event sequence
~~~

## 후처리와 사람 확인

~~~mermaid
sequenceDiagram
    participant Server as server
    participant Post as ai post
    participant Put as ai knowledge proposal
    participant Web as web
    participant DB as heymoa
    participant Index as heymoa_ai

    Server->>Post: 종료 run·줄·근거·전사 참조
    Post->>Post: regress → rekind → derive → check
    Post-->>Server: stable diff·경고
    Server->>DB: post result·diff 멱등 저장
    Server->>Put: 고정 review revision·선택한 승인 맥락
    Put-->>Server: typed effect·target·base revision·근거
    Server->>DB: review effect proposal 저장
    Server-->>Web: 회의 기록 후보·차이
    Web->>Server: verdict·target·base revision·근거
    Server->>DB: confirmation과 승인 효과 원자 반영
    Server->>DB: projection outbox commit
    Server-->>AI: source revision UPSERT
    AI->>Index: projection·embedding 적용
~~~

## 승인 그래프와 챗봇

~~~mermaid
sequenceDiagram
    participant Web as web
    participant Chat as 챗봇 orchestration
    participant Server as heymoa-server
    participant DB as heymoa DB
    participant AI as heymoa-ai
    participant IDX as heymoa_ai DB

    Web->>Server: confirmation + base revision + evidence
    Server->>DB: confirmation·approval revision·graph·outbox 원자 commit
    Server-->>AI: self-contained UPSERT revision
    AI->>IDX: text projection + embedding + apply log
    Chat->>Server: 질의 + project scope
    Server->>AI: 허용 scope + candidate budget
    par keyword
        AI->>IDX: pg_trgm rank
    and vector
        AI->>IDX: pgvector rank
    end
    AI->>AI: RRF
    AI-->>Server: source IDs·revisions·ranks·citations
    Server->>DB: 권한·삭제·승인 revision batch 재검사
    Server-->>Chat: 답변 맥락 + 지식/전사 citation
~~~

후처리와 사람 행동을 한 transaction으로 묶지 않는다. ai run은 재실행할 수 있고, 사람 행동은 불변 감사 기록이다. 승인 항목 반영만 server transaction으로 원자 처리한다. 질문별 hop 계획·재귀 순회·답변 생성·first token은 이 흐름 다음의 챗봇 영역이다.

## 재실행

- 같은 input을 같은 run으로 재시도하면 하나로 수렴한다.
- prompt hash나 workflow revision이 다르면 새 run이다.
- 다른 run의 line은 kind·본문 유사도로 자동 합치지 않는다.
- 사람 판정은 target run과 prompt hash를 보존하며 다른 run으로 자동 복사하지 않는다.
- 재실행 결과는 기존 실시간 화면을 소급 수정하지 않는다.

## 삭제

~~~mermaid
flowchart LR
    DELETE["server 삭제 revision"] --> SOURCE["원본 제외"]
    DELETE --> LIVE["line·transition·발행 제외"]
    DELETE --> APPROVED["승인 항목·근거 처리"]
    DELETE --> PUSH["PRO-34 projection 제거"]
    DELETE --> INDEX["ai tombstone"]
    INDEX --> GUARD["늦은 UPSERT 거부"]
~~~

삭제 시작 시 새 분석·발행·후처리·검색에서 즉시 제외한다. 물리 삭제와 감사 보존의 구체 기간은 기존 보존 정책을 따른다.
