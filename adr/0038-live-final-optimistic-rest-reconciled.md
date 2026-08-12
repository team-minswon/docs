- 날짜: 2026-07-15 (근거: 문서 파일명 날짜, 본문 §4.1)
- 상태: 유효
- 영역: contract · web
- 관련 이슈: (번호 이전 시기)

## 요약

실시간 final은 낙관적으로 먼저 보여주되 화면의 정본은 REST 재조회로 맞춘다. 같은 전사가 WebSocket과 REST 두 경로로 들어오는데, 실시간만 믿으면 끊긴 구간이 영원히 비고 REST만 폴링하면 실시간성이 사라진다.

## 맥락

같은 전사가 WebSocket `final` 이벤트와 `GET /v1/notes/{noteId}/transcript` 두 경로로 들어온다. WebSocket은 끊기고 REST는 느리다. 둘 중 무엇을 화면의 정본으로 삼을지 정하지 않으면 두 경로가 서로 덮어쓴다. 그리고 소켓이 `completed` 없이 닫히는 경로가 계약에 실제로 있으므로, 정리 책임을 서버에 미룰 수 없다.

## 결정

- 저장된 REST transcript가 **기준 데이터**다.
- 실시간 final은 즉시 낙관적으로 표시하되 `segmentId`로 중복을 제거한다.
- `final` 또는 `completed`를 받으면 transcript query를 invalidate해 서버 저장 결과와
  재조정한다.
- `completed` 없이 비정상 close되면 세션을 실패로 표시하고 audio capture를 항상 정리한다.
  `stop` 대기에도 클라이언트 timeout을 두고, timeout 뒤에도 자원을 정리한 다음 transcript를
  invalidate한다.

## 대안

- 실시간 이벤트만으로 화면을 만든다: 끊긴 구간이 영원히 비어 있다.
- REST만 폴링한다: 실시간성이 사라진다.

## 감수한 것

- 화면이 잠시 서버에 없는 것을 보여준다. 낙관 표시와 REST 재조회 사이에는 화면과 DB가 어긋난 구간이 항상 있다.
- 중복 제거가 `segmentId` 하나에 걸려 있다. 서버가 같은 세그먼트에 다른 id를 주면 같은 줄이 두 번 뜬다.
- `final`·`completed`마다 transcript query를 invalidate하므로 실시간 중에 REST 재조회가 반복된다.
- 비정상 close와 `stop` timeout에서 audio capture·socket 자원을 정리하는 책임이 전부 클라이언트에 남았다. 그 경로를 빠뜨리면 마이크가 잡힌 채로 남는다.

## 이후

"복구의 기준은 REST"라는 규칙이 클라이언트 쪽에 먼저 섰고, 서버 팬아웃도 이후 같은 기준으로 정리됐다. 토픽으로 나가는 것이 둘(DB를 바꾼 사실, 유실돼도 되는 실시간 표현)이라 전달 보장 수준을 정해야 했다.
