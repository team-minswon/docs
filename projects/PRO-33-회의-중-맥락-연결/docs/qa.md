# PRO-33 검증 기준

갱신: 2026-08-28

## 조사에서 확인한 검증

| 범위 | 결과 |
|---|---|
| server 전체 검사·OpenAPI 생성 | 2026-08-28 `./gradlew clean openapi3` 성공 |
| server OpenAPI 미러 | 새로 생성한 `build/api-spec/openapi3.yml`과 docs `origin/main` 미러의 git blob hash 일치 |
| APP-453 오류 코드와 HTTP 대응 | 구현과 spec 6종 일치 |
| snapshot 전송 상한 | 40 segments, NFC 20,000 code points 구현·spec 일치 |
| 후보 content 경계 | NFC 500 code points, `o200k_base` 512 tokens fixture 존재 |
| APP-459 membership·정렬·successful range·failure code | 구현과 spec 일치 |
| Note topic message | 후보 변경과 successful batch 두 type의 계약 테스트 존재 |

server 결과는 이번 동기화에서 직접 실행했다. 나머지는 `dev` 코드·테스트와 기존 실행 기록을 조사한 결과다. AI 유료 평가와 web 검사는 이번에 실행하지 않았다.

## 반드시 검증할 케이스

### 입력과 배치

- 진행 중 노트, 최근 종료 노트, 종료 창을 지난 미완 노트를 각각 회수한다.
- 빈 회의는 모델·apply 없이 완료한다.
- sequence 누락·중복·경계 초과 page를 거절한다.
- token·시간·종료·backlog page 각 gate가 발화 중간을 자르지 않는다.

### 분류와 apply

- CREATE·AMEND·CORRECT·RETRACT·RESOLVE·REAFFIRM의 근거 역할을 검증한다.
- 유효·무효 output 혼합은 부분 적용, 전부 무효는 전체 output 거절이 된다.
- 같은 key·같은 hash 재요청은 같은 결과, 다른 hash는 충돌이 된다.
- 회의 종료와 마지막 apply가 겹쳐도 마지막 batch가 stale로 버려지지 않는다.
- 후보가 있는 노트를 삭제할 때 V31·V32·V37이 만든 자식 row가 함께 정리된다.

### 전달과 Viewer

- 후보 message 중복·역순을 무시하고 revision gap에서 한 번만 refetch한다.
- reconnect 뒤 REST snapshot으로 candidate와 applied range를 회복한다.
- 정상 empty batch, partial, raw saturation, semantic saturation을 구분한다.
- malformed outbox 한 건이 뒤 message 전달을 막지 않는다.
- STOMP 실패 뒤 REST로 회복한다.
- 권한 상실 뒤 REST와 topic 모두 후보 내용을 노출하지 않는다.

### 종료 분석

- 후보 원장이 유효하면 결과 항목의 `sourceCandidates`를 저장한다.
- 원장 segment·상태·필드가 잘못되면 원장만 격리하고 전사 분석은 계속한다.
- 원장을 추가했을 때 결과 항목 수가 부당하게 줄어드는 회귀를 비교 평가한다.
- 후처리 diff가 구현되면 사람 수정 보존과 추가·수정·유지 대응을 검증한다.

## 아직 실행하지 않은 게이트

- AI `dev`의 전체 검사 넷과 비과금 전체 pytest 재실행
- AI `dev`의 docs `origin/main` 계약 대조를 `REQUIRE_CONTRACT_TESTS=1`로 실행
- web의 실제 server·STOMP 권한 회수 통합 E2E
- 비공개 평가 세션과 유료 실전사 A/B
- APP-458 후처리 diff E2E — 구현과 계약이 없음

출처와 실행 기록이 확인되기 전에는 18-case·23-case·88-session 같은 숫자를 프로젝트 완료 증거로 쓰지 않는다. AI `dev`의 offline 18-case oracle도 matcher 배선을 증명할 뿐 실제 모델 품질을 증명하지 않는다.
