- 날짜: 2026-07-15 (근거: 두 문서 파일명 날짜 — 15초 상한과 2초 인하가 같은 날짜의 두 설계에 걸쳐 있다)
- 상태: 유효
- 영역: server
- 관련 이슈: (번호 이전 시기)

## 요약

commit 경계를 브라우저 타이머 대신 서버가 실제 수신한 PCM byte 수로 만들고, 강제 commit 상한을 15초에서 2초로 낮춘다. 탭 throttling이나 렌더링 정지에 좌우되지 않는 기준이 필요했다. 15초 상한에서는 녹음 초반에 provider delta가 아예 발생하지 않아 UI가 처리할 수 있는 partial 계약이 있어도 화면에 아무것도 뜨지 않았다.

## 맥락

`gpt-realtime-whisper` 세션은 `turn_detection: null`로 동작한다. server VAD가 없고 수동 commit을 사용한다. commit 전에는 전사가 시작되지 않는다. 브라우저는 녹음 중 commit을 부르지 않고 서버는 15초가 쌓이거나 stop을 받을 때만 commit했으므로, 녹음 초반에는 provider delta가 아예 발생하지 않았다. 그리고 브라우저 쪽 시계는 믿을 수 없다. 탭 throttling과 렌더링 정지가 타이머를 멈춘다.

## 결정

commit 경계를 두 조건으로 만든다.

1. 브라우저가 무음을 감지해 `commit` command를 보낸다.
2. 마지막 commit 이후 쌓인 PCM이 상한에 도달하면 서버가 강제 commit한다.

상한 판정 기준은 시계가 아니라 **서버가 실제 수신한 PCM byte 수**다. 「Browser 타이머는 추가하지 않는다. 탭 throttling이나 일시적인 렌더링 정지와 무관하게 서버가 실제 수신한 PCM 길이를 기준으로 commit한다.」

상한은 `transcription.openai.max-commit-audio-duration` 설정으로 두고 기본값을 15초에서 **2초**로 낮춘다. 빈 buffer에 대한 commit은 성공적으로 무시한다. stop 시 남은 2초 미만 buffer도 마지막으로 commit한 뒤 final drain을 기다린다.

## 대안

- 브라우저 타이머로 주기 commit: 탭 throttling과 렌더링 정지에 좌우돼 배제.
- server VAD에 맡기기: 이 모델이 지원하지 않는다(`turn_detection: null`).
- 15초 상한 유지: 녹음 초반 partial이 나오지 않아 배제.

## 감수한 것

- 대가를 문서가 직접 적었다 — 「2초 commit은 지속적인 한 문장을 2초 단위 provider item으로 나눈다. 이는 현재 모델의 manual commit 요건 안에서 목록형 회의 기록에 예측 가능한 낮은 지연을 제공하는 선택이다.」 낮은 지연을 문장 완결성과 맞바꿨다.
- 이어지는 발화가 잘게 쪼개져 저장되므로 이벤트 수와 세그먼트 수가 는다. commit 경계가 곧 `sequence`·`startedAtMs`·`endedAtMs`의 경계이므로 이 상한이 저장되는 세그먼트의 입자 크기를 그대로 결정한다.
- 상한이 설정 값이라 이 값을 바꾸면 저장된 전사의 모양이 배포 시점 전후로 달라진다. 같은 노트 안에 입자 크기가 다른 세그먼트가 섞일 수 있다.
- 잘게 쪼갠 만큼 provider 호출 횟수도 는다.
