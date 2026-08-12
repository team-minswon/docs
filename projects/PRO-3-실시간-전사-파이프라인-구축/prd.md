# PRO-3 실시간 전사 파이프라인 구축

> **무엇을 바꾸는가**: 회의 음성이 그대로 흘러간다 → 말하는 동안 전사가 화면에 쌓인다

- 닿는 곳: ai
- 계약 변경: 있음 (Note·전사 세션 REST 경로와 Note 확정 전사 조회, raw WebSocket의 binary 오디오·JSON 제어·응답 프로토콜 신설)
- 관련 ADR: drop-stt-provider-abstraction

## 왜 지금

회의 음성을 받을 자리가 없다. Note 도메인도, 전사 세션의 수명주기도, 오디오를 받을 연결도 없다.
STT 공급자와 원본 오디오 저장소는 아직 정하지 않았고 그 결정을 기다리면 파이프라인 전체의 검증이 막힌다.
전사를 여러 차례 중지하고 다시 시작했을 때 결과가 어디에 남는지, 비정상 종료가 무엇으로 표시되는지도 정해져 있지 않다.

## 시나리오

사용자가 Project 아래에 제목을 적어 Note를 만들고 전사를 시작한다.
말하는 동안 임시 전사가 화면에 먼저 뜨고 확정된 문장은 저장된 뒤에 화면에 남는다.
중지했다가 다시 시작하면 새 세션이 열리고 여러 세션의 확정 전사가 하나의 Note 타임라인으로 보인다.
연결이 비정상으로 끊기면 그 세션은 원인과 함께 중단으로 남는다.

## 하는 것

- Project 하위 Note 생성과 목록·상세·수정, Note가 있는 Project의 삭제 차단 (APP-33)
- 전사 세션 생성·상태 조회와 `READY`·`ACTIVE`·`COMPLETED`·`INTERRUPTED` 상태 전이 (APP-31, APP-47, APP-48)
- raw WebSocket으로 binary 오디오 수신, cookie 기반 WS 인증과 Origin 검증 (APP-30, APP-13)
- 임시 전사는 저장하지 않고 화면 갱신으로만 보내고 확정 전사는 DB commit이 성공한 뒤에만 내보낸다 (APP-33)
- application에 외부 인프라 경계만 정의하고 local/test는 Fake STT·Fake 오디오 아카이브로 채운 뒤 (APP-33), Google Cloud STT V2와 S3 영속 오디오를 붙인다 (APP-36, APP-49)
- heymoa-ai 스캐폴드(FastAPI + `heymoa_ai` DB)와 전사 종료 안정화·서버 진단 로그, 워크스페이스·전사 UI/라우팅 안정화 (APP-69, APP-46, APP-51, APP-52)

## 안 하는 것

- 공급자별 오디오 코덱의 선택·변환과 재표본화, 다자간 음성·영상 통화와 WebRTC (APP-33)
- 동일 전사 세션 재연결과 이어 보내기, pause/resume 프로토콜 — 중지는 일시 정지가 아니라 세션 종료다 (APP-33)
- 여러 브라우저의 실시간 참관과 broadcast, STOMP topic·message broker와 구독 모델 (APP-33)
- 요약·결정 사항과 액션 아이템, Note 최종 확정, Note 삭제·보관·복구, 참석자·회의 맥락과 태그 (APP-33)
- 다중 서버 WebSocket 라우팅과 분산 lease, 프로세스 강제 종료 후 남은 `ACTIVE` 세션 자동 복구 (APP-33)
- 노트 재개(Resume) 검증·차단 도메인 로직 — APP-28이 Canceled됐다

## 다 됐다고 판단하는 기준

- Note가 존재하는 Project를 삭제하면 `409 Conflict`로 거부된다.
- REST로 `READY` 세션을 만들고 인증된 WebSocket으로 `ACTIVE`로 전환하면, 브라우저 binary frame이 STT와 아카이브까지 도달한다.
- partial은 저장되지 않고 final은 `TranscriptSegment` commit 이후에만 전달된다.
- 정상 중지는 `COMPLETED`, 비정상 종료는 원인과 함께 `INTERRUPTED`로 남고 여러 세션의 확정 전사가 하나의 Note transcript로 복구된다.

## 이슈

- APP-30
- APP-31
- APP-33
- APP-46
- APP-47
- APP-48
- APP-49
- APP-51
- APP-52
- APP-69
