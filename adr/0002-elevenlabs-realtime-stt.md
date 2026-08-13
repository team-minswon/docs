- 날짜: 2026-07-17 (근거: heymoa-server 커밋 `9dcff38 feat(transcription): migrate realtime STT to ElevenLabs STOMP`, 2026-07-17 11:58 KST)
- 상태: 유효
- 영역: server
- 관련 이슈: (번호 이전 시기 — 커밋 9dcff38, 이슈 번호 없음)

## 요약

실시간 STT 공급자를 OpenAI Realtime에서 ElevenLabs 실시간 API로 바꾼다. 「공급자 교체를 위한 STT
추상화를 전부 걷어내고 OpenAI Realtime 구체 구현으로 간다」가 이틀 전 결정이었고, **그 결정이 예고한
비용을 곧바로 치렀다** — 커밋 하나가 OpenAI 구현 5개 파일을 지우고 ElevenLabs 구현을 세웠다. 그러면서도
공급자 중립 계층은 되살리지 않았다.

## 맥락

2026-07-15에 교체용 추상화를 전부 걷어내며 OpenAI Realtime(`gpt-realtime-whisper`, PCM16/24kHz/mono)을
구체 구현으로 확정했다. 이틀 뒤 공급자를 바꿨다.

**교체 사유는 어느 문서에도 남아 있지 않다.** 커밋 메시지는 한 줄이고 본문이 없으며, 설계 문서도 이슈
번호도 붙지 않았다. 2026-08-01 STT 벤더 비교가 "현재 쓰는 ElevenLabs"를 전제로 쓰였으니 그 사이에
확정됐다는 것만 확인된다. 지금 근거로 쓸 수 있는 것은 코드 diff뿐이고, **왜 OpenAI를 떠났는지는
미확인이다.**

diff가 말하는 것은 셋이다 — ① OpenAI wire protocol 구현 전체가 삭제되고 ElevenLabs 구현이 신설됐다
② 구간 확정 파라미터(무음 임계·무음 지속)가 우리 설정으로 올라왔다 ③ 도메인 종료 사유에서 공급자
이름이 빠졌다.

## 결정

실시간 STT는 ElevenLabs `wss://api.elevenlabs.io/v1/speech-to-text/realtime` 하나로 고정한다.

- **공급자 중립 계층은 되살리지 않는다.** 두 번째 공급자를 붙이면서도 「교체 가능성보다 현재 제품의
  실시간 전사 흐름, 장애 처리, 검증 가능성을 우선한다」를 그대로 지킨다. `ElevenLabsRealtime*`은
  구체 클래스이고 interface도 provider 전략도 만들지 않는다.
- 구간 확정 파라미터를 우리 설정이 소유한다 — `connect-timeout 5s`, `final-drain-timeout 10s`,
  `vad-silence-threshold 1s`, `vad-threshold 0.4`. 「구간 확정을 사용자 조작에서 떼어내 자동으로
  한다」의 임계값이 여기 산다.
- 도메인 종료 사유에서 공급자 이름을 없앤다. `OPENAI_ERROR` → `STT_PROVIDER_ERROR`. 마이그레이션이
  기존 행을 UPDATE하고 CHECK 제약을 다시 건다(`READY_TIMEOUT`·`CLIENT_DISCONNECTED`·
  `CLIENT_PROTOCOL_ERROR`·`STT_PROVIDER_ERROR`·`INTERNAL_ERROR` 다섯).
- API 키는 `ELEVENLABS_API_KEY` 환경변수로만 받고, 실제 API를 때리는 검증은 `elevenlabs-smoke` 태그
  opt-in 테스트로 격리해 상시 CI에서 뺀다.

## 대안

기록 없음. 비교 문서도 후보 목록도 이 시점에는 없다. 2026-08-01 STT 벤더 비교(Soniox 외 후보 5종)는
이 교체보다 2주 뒤 문서라 **이 결정의 근거가 아니다** — 오히려 이 결정의 결과를 재검토한 문서다.

## 감수한 것

- **교체 사유가 기록되지 않았다.** 다음 공급자 판단에서 "왜 OpenAI를 떠났는가"를 처음부터 다시
  조사해야 한다. 남은 것은 코드 diff뿐이다.
- 두 번째 교체를 하면서도 추상화를 안 만들었으므로 세 번째 교체도 같은 크기의 커밋이 된다.
- 공급자 이름이 도메인 enum에서 사라졌을 뿐, wire protocol은 여전히 DTO·오디오 포맷·오류 처리에
  그대로 박혀 있다.
- ElevenLabs는 한도 수치를 하나도 공개하지 않는다. 세션 상한도 큐 상한도 우리가 프로덕션 로그로
  실측해야 알게 됐다.
- 실시간 API에 **화자 분리 파라미터가 없다.** 화자 분리를 하려면 공급자를 바꾸거나 우리가 붙여야 한다.
- 공식 SDK에 auto-reconnect가 없어 재연결이 앱 책임으로 넘어왔다.

## 이후

「전사가 회의 중간에 끊겼는데 한 증상 아래 원인이 셋이었다」가 세션 상한 3,600초·처리 큐 상한 약 20초를
프로덕션 로그 실측으로 정본화했다 — 공식 문서가 아니라 실측이 근거가 된 것이 이 교체의 직접적인
결과다. 「원본 오디오를 저장하지 않고, 그 직접적인 결과로 실시간 연결도 자동 재시도하지 않는다」와
합쳐져 끊기면 앱이 다시 여는 구조가 됐다.

화자 분리 부재는 2026-08-01 STT 벤더 비교로 이어졌다 — "교체할 이유는 가격이 아니라 화자 분리다"가
그 문서의 한 줄 결론이고, Soniox 교체(S-015)와 pyannote 자체 서빙(S-016)이 서로 반대 방향의 제안으로
동시에 열려 있다.
