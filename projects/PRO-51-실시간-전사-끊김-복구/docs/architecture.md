# 구조 — 세션과 부착

> 답하는 질문: 녹음 한 번이 여러 연결에 걸칠 때 누가 무엇을 들고, 어디서 저장을 확인하나. 코드 정본은 `heymoa-server` `transcription/` 패키지와 `asyncapi.yml`, `heymoa-web` `lib/transcription/`.

## 한 장

```mermaid
flowchart LR
    subgraph WEB["heymoa-web (녹음자 탭)"]
        CAP["캡처<br/>0.1초 조각 · 번호 seq"] --> BUF["재전송 버퍼<br/>메모리 5분 · 영수증 전 조각만"]
        BUF --> SOCK["STOMP 소켓<br/>부착 하나"]
    end
    subgraph SRV["heymoa-server (ECS 태스크 둘 중 하나)"]
        SOCK -->|"audio(seq)"| ING["AudioIngestHandler"]
        ING --> DUR["DurableAudioWriter<br/>flush 5초 / 1MB"]
        DUR -->|"PutObject"| S3[("S3 오브젝트<br/>(세션, epoch, 번호 범위)")]
        DUR -->|"ack durableThroughSeq"| SOCK
        ING -->|"실시간 조각만"| BR["SonioxBranch<br/>업체 스트림 하나"]
        BR <-->|"wss"| SONIOX["Soniox"]
        BR --> ACC["UtteranceAccumulator<br/>&lt;end&gt; 에서 발화"]
        ACC --> SEG[("transcript_segment")]
        LEASE["리스 스케줄러<br/>5초마다 now+15초"] --> SESS[("transcription_sessions<br/>owner_epoch · lease_until · owner_client_id")]
        DRAIN["드레인 스케줄러<br/>ECS DesiredStatus 2초"] -->|"flush 뒤 reattach"| SOCK
    end
    SEG -->|"실시간 분석 폴링"| AI["heymoa-ai live lane"]
```

## 역할

| 부품 | 들고 있는 것 | 끊기면 |
|---|---|---|
| 브라우저 재전송 버퍼 | 영수증(`durableThroughSeq`) 전 조각 | 다시 붙어 그다음부터 보낸다. 창(30초) 밖이면 버린다 |
| 부착(attachment) | 소켓 하나, 에포크 하나, 업체 갈래 하나 | detach: S3 flush + 업체 finish(3초) 병렬(D-11). 세션은 열려 있다 |
| 세션 | 녹음 한 번. 에포크·리스·주인 탭 | 리스가 식고 abandon-after(60초, D-14) 뒤 워치독이 `HEARTBEAT_TIMEOUT` 으로 닫는다 → 회의 PAUSED, 봉인 TRUNCATED |
| S3 오브젝트 | 조각 번호 범위. 겹치면 큰 에포크가 이긴다 | 불변. 급사해도 실린 좌표로 행을 되살린다 |
| 업체 갈래 | 실시간 조각, 따라잡기 줄(3초, D-13) | 재연결 백오프 1→30초 + 지터. 끊긴 동안 공백 기록(D-15) |
| 발화 | `<end>` 에서 저장, 불변 | 급사면 쓰던 발화 하나를 잃는다(S2 는 범위 밖, D-20) |

## 이 프로젝트가 바꾸는 경계

| 경계 | 지금 (재설계 브랜치) | 뒤 | 결정 |
|---|---|---|---|
| 회의 종료 ← 전사 세션 | 만료 안 된 열린 세션이면 녹음 중(APP-694) | (READY && !만료) \|\| (ACTIVE && 리스) | D-10 |
| 전사 세션 → 발화 저장 | ACTIVE + INTERRUPTED/MEETING_ENDED 가 늦은 발화를 받음 | ACTIVE 만 | D-10 |
| 부착 → 업체 | detach·supersede 는 close() | finish(3초), 가상 스레드 | D-11 |
| 드레인 → 업체 | 드레인 중 조각 버림 | 옛 갈래에만 넣음 | D-12 |
| 브라우저 → 업체 | 다시 붙으면 가장 오래된 약 3초 | 가장 새 3초 | D-09 |
| REST 시작 | 같은 사용자 ACTIVE + 리스 살아 있음 → 409 | 같은 탭이면 곧바로 닫고 새 세션 | D-16 |
| 노트 전사 조회 | 소리 공백만 LOST 줄 | 전사 공백 줄 추가 | D-15 |

## 계약

- **WebSocket** `asyncapi.yml`(heymoa-server 루트가 원본, docs 합본 미러는 두지 않는다): 재설계로 2.1.0 → 3.2.0. 이 프로젝트에서 connect 헤더(부착 이유·끊긴 시간, D-17)가 더해진다. 필드 이름은 기존 헤더(`clientInstanceId`, `resendFromSeq`)의 camelCase 를 따른다.
  - **구현에서 바뀜**: 버전은 3.3.1 까지 올랐다(APP-696 3.2.0 · APP-697 3.3.0 · APP-699 3.3.1). 합본 미러도 두었다 — `contracts/specs/asyncapi-web-server.yml` 전사 구간에 옮겼고 합본 `info.version` 은 5.0.0. connect 헤더는 `reconnectReason`·`disconnectedMs`·`pendingChunks` 셋, error 에 `reason`(`MEETING_ENDED`·`SESSION_CLOSED`)이 더해졌다.
- **REST** `contracts/specs/openapi3-server.yml` 미러: 전사 세션 시작 요청 본문 `clientInstanceId`(D-16), 노트 전사 조회 응답의 전사 공백(D-15). 구현 뒤 `./gradlew clean openapi3` 로 만들어 이슈와 같은 흐름에서 옮긴다.
- **DB**: 재설계 마이그레이션 `V20260925_1611__transcription_attachment_epoch.sql`(에포크·리스·주인 탭, `audio_objects` 유일 제약 교체), 전사 공백 표(D-15) — `V20260926_1728__transcript_gaps.sql` 의 `transcript_gaps`(kind `TRIM`·`NOT_SENT`·`UNANSWERED`), 조회 응답 필드는 `transcriptGaps`. Flyway 시각 번호 규약을 따른다.
- **server ↔ ai**: 바뀌지 않는다. 불변식만 지킨다 — ai 가 종료 경계를 본 뒤 그 회의의 전사 행 수와 순번은 늘지 않는다.
