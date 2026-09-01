# PRO-33 계약 안내

갱신: 2026-08-28

이 폴더는 repo 사이 계약의 의미와 정본 위치를 안내한다. 원문 YAML을 다시 복제하지 않고, 구현 이슈별 검토 원문을 직접 연결한다. 최종 계약 정본은 [`contracts/`](../../../../contracts/)와 각 구현 repo의 생성물이다.

## 계약 정본

| 경계 | 설명 | 계약 정본 | 구현 정본 |
|---|---|---|---|
| server → AI 확정 전사 | 변경 노트 discovery와 노트별 segment pull | [server OpenAPI](../../../../contracts/specs/openapi3-server.yml) | server REST Docs 생성물 |
| server ↔ AI 후보 분류 | snapshot, 멱등 apply, 결과 불명 recovery | [server OpenAPI](../../../../contracts/specs/openapi3-server.yml) | server REST Docs 생성물 |
| server → web 후보 조회 | 현재 head, successful range, revision 이력 | [server OpenAPI](../../../../contracts/specs/openapi3-server.yml) | server REST Docs 생성물 |
| server → web 실시간 신호 | 기존 Note topic의 후보 변경·배치 적용 message | [web–server AsyncAPI](../../../../contracts/specs/asyncapi-web-server.yml) | server `asyncapi.yml`과 계약 테스트 |
| server → AI 종료 분석 | optional 후보 원장을 보조 입력으로 넣고 채택 출처를 돌려받음 | [AI OpenAPI](../../../../contracts/specs/openapi3-ai.yml), [server OpenAPI](../../../../contracts/specs/openapi3-server.yml) | AI request/callback schema·server REST Docs 생성물 |

## 계약별 변경 의도

### APP-451

discovery는 어느 노트가 바뀌었는지 알려 주는 힌트이고, segment 조회가 데이터와 종료 경계의 정본이다. server는 소비자 cursor를 저장하지 않는다. AI가 노트별 처리 순서를 소유한다.

### APP-453

snapshot은 batch, 바로 앞 문맥, 열린 후보 head, `snapshotKey`를 한 번의 일관된 읽기로 묶는다. apply는 `runKey`와 `payloadHash`로 같은 요청을 한 번만 반영하며, 결과가 불명확하면 GET으로 저장 상태를 먼저 확인한다.

AI `dev`는 `contextFromSequence`를 숫자 또는 `null`로 항상 싣는다. server는 이전 producer의 omission도 받지만, 명시 `null`과 생략은 payload hash가 다르므로 같은 값처럼 정규화하지 않는다.

AI의 shortlist 알고리즘은 `v3`이다. 현재 server apply 계약이 `shortlistVersion=v1`만 받아 AI adapter가 wire에서 `v3 → v1`로 바꾸고, 선택 channel도 `RECENCY → RECENT`, `KEYWORD → KIND_LEXICAL`, `SEMANTIC → HYBRID`로 바꿔 보낸다. 이는 알고리즘 동치가 아니라 호환 shim이다.

### APP-459

REST snapshot이 현재 상태의 정본이다. Note topic은 빠른 신호이며 replay나 at-least-once를 보장하지 않는다. web은 후보 message를 `(candidateId, revision)`으로, 배치 message를 `eventId`로 중복 제거하고 gap이 나면 REST를 다시 읽는다.

목록의 `lastEvidenceSequence`는 후보 전체의 최신 근거 순서이고, revision 이력의 같은 이름은 해당 revision 시점의 값이다. 같은 필드명이라도 schema 설명을 분리한다.

### APP-458

server·AI `dev`는 종료 분석 요청에 실시간 후보 원장을 optional 보조 입력으로 넣고, 결과 항목이 참고한 후보 revision을 돌려주는 계약을 구현했다. 원장이 잘못돼도 요청은 전사만으로 계속된다. 별도 후처리 재분류와 diff는 구현하지 않았다.

## 미확정 계약

| 항목 | 현재 상태 | 문서 처리 |
|---|---|---|
| shortlist wire version | AI 내부는 `v3`, server wire는 `v1`이다. | 호환 shim을 명시하고 두 값을 같은 알고리즘으로 설명하지 않는다. |
| server 계약 대조 | AI 테스트가 docs `origin/main`을 fetch해 직접 읽는다. `REQUIRE_CONTRACT_TESTS=1`이면 읽기 실패를 skip하지 않는다. | 배포 서버 revision pin으로 과장하지 않고 빌드 계약 대조로 표현한다. |
| 후처리 diff | PRD·Linear에는 있으나 producer와 schema가 없다. | APP-459 OpenAPI·AsyncAPI에 `POSTPROCESS`나 diff DTO를 미리 넣지 않는다. |
| APP-497 operation feed | 문제와 cursor 원칙만 있고 endpoint 구현이 없다. | 제안 시퀀스만 남기며 OpenAPI에는 넣지 않는다. |

## 호환성 원칙

- 필드 추가 전 strict web parser와 AI consumer가 새 schema를 이해하도록 먼저 배포한다.
- payload hash 대상 필드는 optional처럼 보여도 생략과 `null`을 구분한다.
- public `revisionSource`는 생산자가 생기기 전까지 `LIVE`만 허용한다.
- 새 broker, replay cursor, 전달 재시도 보장을 계약에 약속하지 않는다.
