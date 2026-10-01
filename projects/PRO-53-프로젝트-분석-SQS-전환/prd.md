# PRO-53 프로젝트 분석 SQS 전환

> **변경 요약**: 프로젝트 지식이 바뀔 때마다 server 가 ai 에 HTTP 로 직접 요청하고, 실패하면 요약이 「생성 중」에 멈추던 상태 → 회의 종료 후 분석과 같이 큐로 요청해 자리가 날 때 처리하고, 실패는 재시도·DLQ 로 남는다.

- 영향받는 제품·서비스: `heymoa-server`, `heymoa-ai`, AWS SQS, `heymoa-lab`
- 변경되는 계약: `contracts/specs/openapi3-ai.yml` 에서 `POST /internal/v1/project-analyses` 제거, `contracts/specs/openapi3-server.yml` 에 내부 `GET /internal/v1/project-analyses/{requestId}` 추가
- 근거 문서: [PRO-51 APP-751](../PRO-51-실시간-전사-끊김-복구/spec/APP-751/spec.md), [APP-756](../PRO-51-실시간-전사-끊김-복구/spec/APP-756/spec.md)

## 왜 지금

프로젝트 분석은 지금 프로젝트 개념 요약 하나(`CONCEPT_SUMMARY`)다. 승인, 설명 수정, 할 일 변경이 일어나면 server 가 요청을 남기고 곧바로 ai 에 `POST /internal/v1/project-analyses` 를 보낸다. 같은 구조의 회의 분석은 APP-751·752 로 큐로 옮겨 자리 부족 유실과 배포 중 끊김을 고쳤다. 프로젝트 분석에는 그 방어가 없다.

- POST 가 실패하면 요약이 `GENERATING` 에 남고 다시 보내는 수단이 없다. 다음 지식 변경이 와야 재시도된다.
- ai 의 분석 자리(`LimitedSingleFlight`)가 차면 요청이 `ACCEPTED` 로 버려진다.
- ai 태스크가 배포로 내려가면 백그라운드 실행이 끊기고 재전달이 없다.
- 회의 큐 소비자와 프로젝트 HTTP 가 같은 자리 풀을 나눠 쓴다. 큐 몫을 전체−1 로 줄여 프로젝트 몫을 남기는 임시 장치가 이 때문에 생겼다. 프로젝트도 큐가 되면 이 장치가 성립하지 않는다.

## 사용자 결과

```mermaid
flowchart LR
    CHANGE["프로젝트 지식 변경"] --> QUEUE["요청이 큐에 쌓인다"]
    QUEUE --> RUN["ai 가 자리 날 때 요약 생성"]
    RUN --> DONE["개념 요약 갱신"]
    RUN -->|"ai 배포·장애"| AGAIN["메시지가 다시 나타나 다른 태스크가 처리"]
    QUEUE -->|"더 새 요청이 있음"| SKIP["옛 요청은 LLM 을 안 쓰고 버림"]
```

사용자가 보는 화면은 바뀌지 않는다. 요약 생성이 ai 배포나 몰림 때문에 조용히 사라지지 않는다.

## 현재와 목표

| 관점 | 현재 | 프로젝트 완료 뒤 | 근거·검증 |
|---|---|---|---|
| 사용자 | 요약이 생성 중에 멈추면 다음 변경까지 그대로 | 일시 실패는 재시도로 끝난다 | 시험: ai 재시작 중 요청 |
| 시스템 | HTTP 동기 POST, 자리 풀 공유, 재시도 없음 | 큐 + 아웃박스, 큐마다 자리 풀 분리, DLQ | 단위·통합·pair·lab |
| 운영 | HTTP 차단기와 접수 응답 | 큐 깊이·DLQ·로그 신호 | 회의 분석과 같은 신호 |

## 하는 것

- 프로젝트 분석 요청이 server 아웃박스를 거쳐 전용 큐 `heymoa-project-analysis`(DLQ 포함)로 간다.
- ai 가 프로젝트 요청을 전용 소비자로 받아 자리가 날 때 처리하고, 본문은 server 에 되묻는다.
- 회의 분석과 프로젝트 분석의 ai 실행 자리를 분리해 서로 자리를 빼앗지 않게 한다.
- 더 새 요청이 있는 옛 요청은 되묻기에서 걸러 LLM 호출을 아낀다.
- 시험 환경(MiniStack, ai pair)과 heymoa-lab 이 새 큐를 알도록 갱신한다.

## 안 하는 것

- 프로젝트 분석 결과(callback)를 큐로 돌려보내기: 회의 분석과 같이 HTTP callback 을 유지한다.
- 요약 생성 방식·프롬프트 변경.
- 오토스케일 설정.
- 큐 대기 시간 상한을 읽기 시점에 실패로 판정하는 장치(회의 분석의 `request-timeout`): 지식이 바뀔 때마다 새 요청이 생기는 구조라 필요성이 없고, 필요해지면 후속으로 정한다.

## 영향과 위험

| 대상 | 바뀌는 것 | 발생할 수 있는 문제 | 확인 방법 |
|---|---|---|---|
| 배포 순서 | 큐 생성 → ai → server | ai 먼저 나가면 옛 server 의 HTTP POST 가 막힌다 | 베타라 짧은 공백을 받아들이고, 다음 지식 변경이 재요청한다 |
| 자리 풀 | 회의 4 · 프로젝트 1 로 분리 | 프로젝트 몰림에 1 자리가 병목 | 프로젝트 큐 깊이와 `queued_ms` 로그 |
| 아웃박스 공용 | 이벤트 하나 추가 | 소비자 없는 이벤트로 시험 드레인이 터짐 | server IT 전체 실행 |

## 다 됐다고 판단하는 기준

- [ ] 지식 변경 → 요약 갱신이 server·ai 를 큐로 거쳐 lab 에서 끝까지 돈다.
- [ ] ai 배포(force-new-deployment) 중에도 요청이 유실되지 않고 다른 태스크에서 처리된다.
- [ ] ai `pytest -m pair`, server 시험(MiniStack), ai 검사 넷이 통과한다.
- [ ] 배포 뒤 DLQ 0, 로그에 요청 본문 없음.

## 관련 문서

[PRO-47 SQS 도입](../PRO-47-SQS-도입/prd.md) · [APP-751](../PRO-51-실시간-전사-끊김-복구/spec/APP-751/spec.md) · [APP-756](../PRO-51-실시간-전사-끊김-복구/spec/APP-756/spec.md)
