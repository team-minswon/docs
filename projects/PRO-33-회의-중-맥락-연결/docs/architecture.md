# PRO-33 구현 구조

갱신: 2026-08-28

이 문서는 PRO-33에 한정한 repo 사이 책임과 2026-08-28 server·AI `dev` 구현 연결을 설명한다. 서비스 전체 구조의 정본은 [`architecture/`](../../../architecture/)에 있고, API 정본은 루트 [`contracts/`](../../../contracts/README.md)에 있다.

## 한눈에 보는 흐름

```mermaid
flowchart LR
    T["server<br/>확정 전사"] -->|pull| D["AI dispatch<br/>APP-466"]
    D --> C["AI classifier<br/>APP-452"]
    C -->|멱등 apply| L["server candidate ledger<br/>APP-453"]
    L -->|REST snapshot| W["web context rail<br/>APP-454 미확인"]
    L -->|Note topic 신호| W
    L -->|보조 원장 snapshot| A["종료 분석<br/>APP-458 구현"]
    A -. "후처리 diff는 미구현" .-> W
```

## repo별 소유권

| repo | 소유하는 것 | 소유하지 않는 것 |
|---|---|---|
| `heymoa-server` | 확정 전사 조회, 후보 snapshot과 멱등 apply, 후보·revision·근거 원장, 공개 조회, Note topic 전달 | AI 배치 시점, 모델 호출, Viewer의 로컬 상태 |
| `heymoa-ai` | 처리 watermark, 배치 마감, 문맥·shortlist 구성, 모델 출력 검증, 적용 결과 복구 | 후보 저장 정본, WebSocket 전달, 사용자 권한 |
| `heymoa-web` | REST snapshot 표시, 실시간 message 병합, 중복·역순·gap 복구, 근거 이동 | 후보 판정, revision 생성, 전달 보장 |

## 확인한 구현 기준선

### server

`dev @ 11d2ea01`에 APP-451·453·459가 모두 병합됐다. V30이 회의 종료 경계, V31이 후보 원장, V32가 종료 분석 원장 출처, V37이 전달 outbox를 소유한다. 공개 REST와 Note topic relay도 같은 `dev`에 있다.

### AI

`dev @ dbeece5`에 APP-452·466과 종료 분석 원장 소비·출처 반환이 병합됐다. APP-466은 `contextFromSequence`를 명시하고, canonical TSID `runKey`와 RFC 8785 payload hash를 저장한 뒤 apply한다. 계약 검사는 docs `origin/main`을 fetch해 직접 읽는다.

### web

이번 동기화의 정본은 server·AI `dev`다. web 현재 구현은 조사하지 않았으므로 APP-454 spec의 목표 외에 완료 상태를 단정하지 않는다.

## 구조를 이렇게 나눈 의도

- server는 저장된 사실과 권한을, AI는 처리 진행과 모델 실행을 소유한다. 한 서비스가 다른 서비스의 내부 진행 상태를 추측하지 않게 한다.
- 실시간 전달은 지연을 줄이는 신호일 뿐이다. 저장된 REST snapshot을 복구 정본으로 두면 broker replay 없이도 누락을 회복할 수 있다.
- 후보 저장과 outbox 생성을 같은 트랜잭션에 묶고 실제 전달을 분리한다. 후보는 저장됐지만 message가 유실된 경우에도 REST로 회복할 수 있다.
- 종료 분석은 전사를 정본, 실시간 원장을 보조 입력으로 둔다. 실시간 분석 장애가 회의 후 결과까지 막지 않게 한다.

## 현재 연결과 활성화 경계

1. server `dev`는 APP-451·453·459와 APP-458의 server 부분을 함께 제공한다.
2. AI `dev`는 APP-452·466과 APP-458의 AI 부분을 함께 제공한다.
3. AI의 `LIVE_CONTEXT_ENABLED`는 기본 `false`다. 계약 대조와 실제 모델 품질 gate 후에 연다.
4. server Note topic은 best-effort다. web은 유실·재연결 후 REST snapshot으로 수렴해야 한다.

## 미확인

- 실제 배포에서 `LIVE_CONTEXT_ENABLED`를 열 조건과 배포 revision
- server wire의 shortlist `v1` 호환 shim을 내부 `v3`로 올릴 전환 순서
- APP-458의 별도 재분류 run, diff 산출, public revision 출처를 누가 소유할지
- APP-497의 증분 operation feed를 PRO-33 운영 최적화로 포함할지
