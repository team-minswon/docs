- 날짜: 2026-07-15 (근거: 문서 파일명 날짜)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: (번호 이전 시기)

## 요약

partial은 저장하지 않고 final만 DB 커밋에 성공한 뒤에 내보내며, 순서와 시각은 provider가 아니라 서버가 commit 시점에 매긴 `sequence`로 확정한다. OpenAI가 서로 다른 발화의 completion 순서를 보장하지 않아 순서를 provider에게 맡기면 회의록이 뒤섞인다. provider가 주는 시각도 실제 발화 시각이 아닌 추정치다.

## 맥락

실시간 전사에는 두 종류의 결과가 있다. 화면에 흘려보내는 partial과 기록으로 남는 final이다. 그리고 OpenAI는 「서로 다른 발화의 completion 순서를 보장하지 않는다」. 우리가 저장을 확정하기 전에 브라우저로 먼저 보내면 화면에 있는 것과 DB에 있는 것이 갈린다. 순서를 provider에게 맡기면 회의록이 뒤섞인다. 원본 오디오도 보관하지 않으므로 나중에 되짚어 순서를 고칠 수단이 없다.

## 결정

- partial은 연결 중 UI 표시 전용이며 저장하지 않는다. `partial.text`에는 delta 원문 대신 `utteranceId`별 **누적 snapshot**이 실린다. 브라우저는 같은 `utteranceId`의 표시를 통째로 교체하면 된다.
- final은 DB 트랜잭션 커밋에 성공한 **뒤에만** 브라우저로 보낸다. 이미 저장된 final은 이후 세션이 중단돼도 유지한다.
- 순서와 시각은 서버가 commit 시점에 확정한다 — local `sequence`, `startedAtMs`, `endedAtMs`. 이 시각은 「음성 인식 모델이 추정한 실제 발화 시각이 아니라 session 시작 기준 PCM 구간」이다.
- completed가 역순으로 도착해도 `item_id`를 local commit 정보와 연결해 `sequence` 기준으로 DB와 브라우저 이벤트를 정리한다. 같은 `item_id`의 중복 completed는 무시한다.
- OpenAI `item_id`·`event_id`와 서버가 만든 `utteranceId`는 런타임 correlation과 로그에만 쓰고 DB에는 저장하지 않는다.
- 빈 completed transcript는 저장하지도 final로 보내지도 않고 해당 commit만 완료 처리한다. final 저장 실패는 세션 전체를 `INTERNAL_ERROR`로 중단한다.

## 대안

- partial도 저장: 제품 요구는 표시뿐이라 배제(partial은 연결 중 UI 표시 전용이며 저장하지 않는다).
- provider가 준 시각·순서 사용: 완료 순서가 보장되지 않고 시각도 추정치라 배제. PCM byte 수 기준 계산으로 대체.
- provider ID를 DB에 보관: OpenAI provider ID는 저장하지 않는다.

## 감수한 것

- 화면에 보이던 partial은 연결이 끊기면 그대로 사라진다. 확정되지 않은 발화를 되살릴 방법이 없다.
- 전사 시각은 발화 시각이 아닌 녹음 구간을 가리킨다. 나중에 실제 발화 타임스탬프가 필요해지면 다른 근거를 찾아야 한다.
- provider ID를 저장하지 않으므로 사후에 우리 세그먼트와 OpenAI 쪽 item을 대조할 수 없다. 대조는 로그가 남아 있는 동안에만 가능하다.
- final을 커밋 뒤에 보내므로 화면에 뜨는 시점이 DB 트랜잭션에 묶인다. 저장이 늦으면 표시도 같이 늦는다.
- final 저장이 한 번 실패하면 세션 전체가 `INTERNAL_ERROR`로 끝난다. 부분 저장을 허용하지 않은 대가다.

## 이후

`startedAtMs`·`endedAtMs`가 고정 PCM byte로 항상 계산되므로 nullable이 아니게 됐고, `(transcription_session_id, sequence)` 유니크 제약이 순서의 정본이 됐다.
