- 날짜: 2026-07-11 (근거: 문서 파일명 날짜)
- 상태: 유효
- 영역: contract
- 관련 이슈: 「번호 이전 시기」

## 요약

실시간 partial은 DB에 저장하지 않고 연결 상태로만 두며, Spring이 OpenAI `completed`를 받아 저장에
성공한 final segment만 영속 원본이다. partial도 provider delta를 그대로 흘리지 않고 서버가 item별로
누적한 전체 문자열 snapshot으로 보낸다. 확정 전 텍스트가 전사 원본에 섞이면 안 되고, delta를
브라우저가 이어붙이면 재연결·유실 때 클라이언트마다 다른 문자열이 남기 때문이다.

## 맥락

브라우저 → Spring → OpenAI Realtime을 중계하는 구조라 STT는 같은 발화에 대해 delta를 계속 흘린다.
브라우저는 언제든 새로고침되거나 끊길 수 있고, Spring은 끊긴 뒤 10~30초 grace 동안만 OpenAI 연결과
partial 상태를 유지한다. partial은 살아남는 것을 전제할 수 없는 값이었다. 무엇이 원본인지가
하나로 정해지지 않으면 이후 요약·검색의 입력도 정해지지 않는다.

## 결정

- partial은 연결 상태이고 DB에 저장하지 않는다.
- Spring이 OpenAI `completed`를 받아 저장한 final segment만 영속 원본이다.
- partial은 provider delta를 그대로 노출하지 않는다. 서버가 item별 delta를 누적해 **현재 전체 문자열
  snapshot**을 보내고, 브라우저는 같은 `itemId`의 행을 append가 아니라 교체한다.
- final을 받으면 그 `itemId`의 partial을 지우고 `segmentId` 기준으로 upsert한다.

## 대안

- delta를 그대로 중계하고 브라우저가 이어붙인다 — 재연결·유실 시 클라이언트마다 다른 문자열이 남는다.
- partial도 저장한다 — 확정 전 텍스트가 전사 원본에 섞인다.

## 감수한 것

- 서버가 item별 delta 누적 상태를 연결마다 메모리에 들고 있어야 하고, 그 상태는 서버가 죽거나 grace가
  끝나면 그대로 사라진다.
- 확정되지 못한 마지막 발화도 함께 사라진다. 사용자가 화면에서 본 partial이 저장된 전사에는 없을 수
  있고, 그 차이를 설명할 계약상 자리가 없다.
- partial을 매번 전체 snapshot으로 보내므로 문장이 길어질수록 같은 문자열을 반복해서 실어 보낸다.
- final 저장이 실패하면 사용자에게 보이던 텍스트가 그대로 유실된다. 저장 성공한 것만 원본이라는
  정의의 뒷면이다.

## 이후

전사 원본의 정의가 「서버가 저장에 성공한 final」로 하나가 됐다. 브라우저는 partial을 버려도 되므로
재연결 복구가 REST 재조회만으로 끝난다.
