- 날짜: 2026-07-12 (근거: 문서 파일명 날짜, 본문 §4.2)
- 상태: 유효
- 영역: contract
- 관련 이슈: 「번호 이전 시기」 (이후 APP-146,APP-147이 생성 OpenAPI에서 같은 작업을 잇는다)

## 요약

응답 봉투를 성공 스키마와 실패 스키마로 갈라 「data도 error도 없는 응답」을 계약에서 없앤다. 성공은
`success: true` enum에 endpoint별 `data`가 required, 실패는 공통 `AppErrorResponse`에 `success: false`
enum과 required `error`다. 당시 `data`와 `error`가 둘 다 optional이라 계약이 사실상 아무것도 약속하지
않았고, 생성 타입이 전부 nullable이 돼 호출부마다 방어 코드가 붙었다.

## 맥락

계약이 실제보다 느슨해서 서버가 무엇을 보내도 유효했다. 성공인데 data가 없는 문서도, data와 error가
함께 있는 문서도 스키마상 통과했다. 그 계약에서 orval이 뽑아낸 타입은 전부 nullable이라 클라이언트가
계약을 믿을 수 없었다. 여기에 operation 이름을 orval 추론에 맡긴 상태여서 User·Auth 훅 이름이 계약이
아니라 생성기 규칙에 달려 있었고, 문서에는 YAML 중복 key까지 남아 있었다.

## 결정

- 성공 응답: `success`는 `true` enum, endpoint별 `data`는 required.
- 실패 응답: 공통 `AppErrorResponse`, `success`는 `false` enum, `error`는 required.
- 공통 4xx/5xx 응답이 `AppResponse_Unit`을 참조하지 않는다.
- endpoint별 example로 HTTP status와 가능한 `AppErrorType`을 못박는다.
- 모든 operation에 명시적이고 고유한 `operationId`를 준다 — **특히 User·Auth의 이름을 orval 추론에
  맡기지 않는다.**

## 대안

- 생성 코드 쪽에서 타입을 좁힌다. 계약이 여전히 거짓말을 하고, 서버 구현이 그 거짓말을 따를 수 있다.

## 감수한 것

- 성공 스키마가 endpoint마다 하나씩 생겨 `AppResponse_*` 컴포넌트가 endpoint 수만큼 늘어난다.
- `operationId`를 사람이 전부 붙이고 고유성까지 지켜야 한다. 새 operation에서 빠뜨리면 훅 이름이 조용히
  바뀌고, 그것을 잡는 것은 계약 테스트뿐이다.
- 계약이 좁아진 만큼 서버가 계약을 어기면 클라이언트가 방어 없이 깨진다. 느슨한 계약이 사고를 감춰주던
  자리가 사라졌다.
- endpoint별 오류 example을 유지해야 해서, 새 `AppErrorType`이 생길 때마다 어느 endpoint의 example에
  넣을지를 계약 작성자가 매번 판단한다.

## 이후

`success` 하나로 성공·실패가 갈리는 타입이 되어 클라이언트 분기가 계약에서 결정된다. 훅 이름도 계약이
소유하게 됐다.
