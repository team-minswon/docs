# PRO-33 데이터 흐름

갱신: 2026-08-19

## 정본 표

| 데이터 | 생성 | 정본 | 파생 |
|---|---|---|---|
| final transcript segment | 회의 기록 | heymoa DB | S3 입력·검색 chunk |
| analysis run·prompt hash | server | heymoa DB | 관측·실패 집계 |
| live line·transition·evidence | ai 계산, server 검증·적용 | heymoa DB | 화면 projection |
| emitted event | server | heymoa DB 발행 원장 | PRO-34 projection·Notifier |
| post result | ai | server가 보존한 run·차이 | 회의 기록 후보 |
| human confirmation | 사용자 | heymoa DB | 승인 항목 반영 효과 |
| approved item·evidence | server | 기존 회의 항목 정본 | ai 검색 투영 |
| search chunk·embedding | ai | heymoa_ai DB의 재구축 가능 투영 | Retriever 후보 |

## 실시간

~~~mermaid
sequenceDiagram
    participant Record as 기록
    participant Server as server
    participant AI as ai S3
    participant DB as heymoa
    participant Push as PRO-34

    Record->>Server: final segment
    Server->>DB: 원본·input ID
    Server->>Server: 조각 병합·다섯 맥락 층
    Server->>AI: S3 request
    AI-->>Server: deltas·transitions·evidence IDs
    Server->>DB: 검증 후 원자 커밋
    Server->>DB: emitted event
    Server-->>Push: cutoff 다음 meeting event sequence
~~~

## 후처리와 사람 확인

~~~mermaid
sequenceDiagram
    participant Server as server
    participant AI as ai post
    participant Web as web
    participant DB as heymoa
    participant Index as heymoa_ai

    Server->>AI: 종료 run·줄·근거·전사 참조
    AI->>AI: regress → rekind → derive → check
    AI-->>Server: 추가·보정·경고
    Server-->>Web: 회의 기록 후보·차이
    Web->>Server: verdict·target·base revision·근거
    Server->>DB: confirmation과 승인 효과 원자 반영
    Server-->>Index: source revision UPSERT
~~~

후처리와 사람 행동을 한 transaction으로 묶지 않는다. ai run은 재실행할 수 있고, 사람 행동은 불변 감사 기록이다. 승인 항목 반영만 server transaction으로 원자 처리한다.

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
