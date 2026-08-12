- 날짜: 2026-07-11 (근거: 문서 본문 §7.5 명시)
- 상태: 유효
- 영역: contract · server
- 관련 이슈: 「번호 이전 시기」

## 요약

final segment 저장의 멱등성을 `(transcription_session_id, provider_item_id)` unique constraint로 걸고,
그 provider item id는 외부 계약에 노출하지 않는다. STT provider의 확정 이벤트 재전송은 정상 흐름에
포함되므로 중복 저장을 DB가 막아야 하고, 반대로 provider 내부 id를 공개 계약에 실으면 provider 교체가
곧 계약 파괴가 된다.

## 맥락

재연결과 provider 재전송이 있으므로 같은 final이 두 번 오는 것은 예외가 아니라 정상 흐름이다.
애플리케이션 레벨 중복 검사로는 동시 저장 경합을 막을 수 없어 제약을 DB에 걸 수밖에 없었다. 그런데
멱등 키로 쓸 수 있는 안정적인 값은 provider가 준 item ID 하나뿐이고, 이 값은 provider 소유라 계약에
넣는 순간 provider가 바뀔 때 계약이 함께 깨진다.

## 결정

OpenAI provider의 item ID는 서버 내부에 보존하고 `(transcription_session_id, provider_item_id)`
unique constraint로 final 저장을 멱등 처리한다. 외부 계약에는 노출하지 않는다. 실시간 이벤트의
`itemId`는 partial↔final 상관용 값일 뿐이라 HeyMoa 리소스 id가 아니고 **TSID 규칙을 적용하지 않는다**.

## 대안

- 애플리케이션에서 중복을 검사한다 — 동시 저장 경합을 못 막는다.
- provider item id를 그대로 `segmentId`로 쓴다 — provider 교체 시 계약이 깨진다.

## 감수한 것

- 서버가 provider 소유의 값을 자기 테이블에 계속 보관해야 한다. provider를 바꾸면 이 컬럼의 의미도
  기존 데이터도 함께 무의미해지고, 멱등 키를 무엇으로 다시 잡을지가 그때 다시 문제가 된다.
- 「이 계약의 id는 전부 13자 TSID」라는 단순한 규칙에 예외가 하나 생겼다. 실시간 이벤트의 `itemId`는
  계약에 남되 TSID가 아니어서, opaque 상관용 값이라는 설명을 계약이 계속 달고 다녀야 한다.
- 중복 여부의 판정이 provider가 item을 어떻게 나누느냐에 묶인다. provider가 같은 발화를 다른 item으로
  쪼개 보내면 제약은 통과하고 중복은 남는다.

## 이후

「PK를 `String`으로 바꾸고 Hypersistence Utils의 `@Tsid`가 값을 만들게 한다」의 TSID 규칙에서
명시적으로 빠지는 필드가 하나 생겼고, 그 이유가 계약에 적혔다.
