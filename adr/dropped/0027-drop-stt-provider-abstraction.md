- 날짜: 2026-07-15 (근거: 문서 파일명 날짜)
- 상태: 뒤집힘 (부분 — 2026-07-17에 공급자가 OpenAI Realtime에서 ElevenLabs로 바뀌었다. 「추상화를 만들지 않는다」는 본 결정은 그 교체에서도 지켜져 유효하고, 확정된 공급자·모델·오디오 포맷만 더는 참이 아니다)
- 영역: server
- 관련 이슈: (번호 이전 시기 — 2026-07-13 APP-33 전사 MVP 설계를 대체)

## 요약

공급자 교체를 위한 STT 추상화를 전부 걷어내고 OpenAI Realtime 구체 구현으로 간다. 공급자가 아직 하나도 붙지 않은 상태에서 공급자 중립 client/connection/event와 Fake·`AudioArchive`·범용 `AudioFormat`이 먼저 들어와 있었고, 테스트가 실제 계약이 아니라 그 추상화를 검증하고 있었다. 교체 가능성보다 현재 제품의 실시간 전사 흐름, 장애 처리, 검증 가능성을 우선한다.

## 맥락

transcription 코드가 「STT 공급자와 원본 오디오 저장소가 정해지지 않은 MVP」를 전제로 만들어져 있었다. 그 결과 `StreamingSttClient`, `StreamingSttConnection`, 공급자 중립 이벤트, `FakeStreamingSttClient`, `AudioArchive`, 범용 `AudioFormat`이 실제 요구보다 먼저 들어왔고, 테스트도 그 추상화를 검증하느라 mock과 fixture가 많았다. 정작 공급자는 아직 하나도 붙지 않았고, 붙일 대상인 `gpt-realtime-whisper`는 다른 모델과 같은 native realtime delta 계약을 보장하지 않는다.

## 결정

OpenAI Realtime을 실제 구현 대상으로 확정하고 교체용 추상화를 걷어낸다. 「공급자 교체 가능성보다 현재 제품의 실시간 전사 흐름, 장애 처리와 검증 가능성을 우선한다.」

- `OpenAiRealtimeTranscriptionClient`와 `OpenAiRealtimeTranscriptionConnection`은 구체 클래스다. 범용 client/connection/event 인터페이스도, 모델 전략도, provider 인터페이스도 만들지 않는다.
- 모델은 `gpt-realtime-whisper`, language는 `ko`, latency/accuracy는 `delay=low`로 고정한다.
- 오디오는 PCM16 / 24 kHz / mono / little-endian으로 고정한다. 서버는 WebM/Opus decode도 resampling도 하지 않는다. REST 요청의 `mimeType`, `sampleRate`, `channels`와 application의 범용 `AudioFormat`, 세션의 MIME/sample rate/channel 컬럼을 제거한다.
- OpenAI SDK나 별도 provider SDK를 추가하지 않고 Java 21 표준 `HttpClient.WebSocket`으로 구현한다. endpoint만 테스트용 mock 서버로 교체 가능하게 두고 model과 wire protocol은 고정한다.
- 세부 OpenAI 오류를 domain enum에 넣지 않는다. end reason은 `READY_TIMEOUT`·`CLIENT_DISCONNECTED`·`CLIENT_PROTOCOL_ERROR`·`OPENAI_ERROR`·`INTERNAL_ERROR` 다섯뿐이고, provider의 error code와 `event_id`, `item_id`는 구조화 로그에만 남긴다.
- 삭제 대상: `StreamingSttClient`/`Connection`/`Event`, `FakeStreamingSttClient`, `AudioArchive`/`AudioArchiveSink`/`FakeAudioArchive`, `AudioFormat`, 공급자 중립 변환 전용 DTO와 fixture.

경계를 어디까지 걷어내는지도 못박는다 — 「Repository와 QueryDao interface는 프로젝트의 persistence boundary 규칙이므로 유지한다. 제거 대상은 미래 STT 공급자를 위한 추상화이지, 기존 application-persistence 경계가 아니다.」

## 대안

- 공급자 중립 계층 유지: 교체 가능성보다 현재 흐름, 장애 처리, 검증 가능성을 우선한다며 배제.
- `gpt-4o-transcribe`, `gpt-4o-mini-transcribe`, `whisper-1`을 설정만 바꿔 끼우는 호환 모델로 취급: 「같은 방식의 native realtime delta 계약을 보장하지 않으므로 호환 모델로 간주하지 않는다」.
- OpenAI SDK 도입: 표준 `HttpClient.WebSocket`으로 충분해 배제.

## 감수한 것

- 공급자를 바꾸려면 코드를 고쳐야 한다. 「OpenAI 외 STT 공급자 지원」과 「자동 provider failover」가 명시적 제외 범위가 됐다.
- OpenAI의 wire protocol이 코드 곳곳에 직접 박힌다. DTO, 오디오 포맷, 세션 설정, 오류 처리가 전부 이 공급자 모양이다. 상대가 프로토콜을 바꾸면 걸리는 자리도 그만큼 넓다.
- 오디오 포맷을 PCM16 / 24 kHz / mono로 고정하면서 서버가 decode·resampling을 아예 못 하게 됐다. 다른 포맷을 보내는 클라이언트는 붙일 수 없다.
- 표준 `HttpClient.WebSocket`을 쓰기로 해서 재연결·백프레셔 같은 것을 SDK가 아니라 우리가 적어야 한다.

## 이후

이 문서는 2026-07-13 APP-33 전사 MVP 설계의 Note 모델·접근 권한 결정은 유지하되 공급자 미정 구조·오디오 archive·테스트 전략을 **대체**하며, 충돌 시 전사 영역에서는 이 문서를 따른다고 명시했다.

이틀 뒤 「실시간 STT 공급자를 OpenAI Realtime에서 ElevenLabs 실시간 API로 바꾼다」가 공급자를 교체하면서 이 카드가 예고한 비용("공급자를 바꾸려면 코드를 고쳐야 한다")을 그대로 치렀다 — 커밋 하나가 OpenAI 구현 5개 파일을 지웠고, 종료 사유 `OPENAI_ERROR`도 `STT_PROVIDER_ERROR`로 개명됐다. 추상화를 되살리지 않는다는 규칙만 살아남았다.
