- 날짜: 2026-07-24 (근거: APP-146 완료일 · 설계 문서 파일명 날짜)
- 상태: 유효
- 영역: contract
- 관련 이슈: APP-146, APP-147

## 요약

생성된 OpenAPI에서 properties 없는 bare `object`를 전부 없애고, 경로마다 인라인으로 반복되던 오류 본문을
`AppError`·`AppErrorDetail` 컴포넌트로 추출한다. 생성 품질을 "산출물 사정"이 아니라 계약의 일부로
본다. 소비자가 계약을 못 믿으면 계약이 아니다.

## 맥락

문서화 테스트와 `OpenApi3Normalizer`가 만든 스펙에 타입 없는 `object`가 31개 남아 있었다. 실측한 피해가
분명했다. orval이 그 필드를 `{ [key: string]: unknown }`으로 뽑아 web에서 캐스팅으로 메워야 했다.
`requestSchema`를 선언 안 한 자리에는 `v1-workspaces-workspaceId-invitations1055786918` 같은 자동생성
이름이 그대로 web 파일명이 됐다. example 누락 12건은 orval `mock.useExamples`가 faker 난수를 뱉게 만들었다.

## 결정

- bare object를 제거해 필드 타입을 스펙에 드러낸다.
- 공통 오류 본문을 `AppError` / `AppErrorDetail`로 추출한다. descriptor가 `error.details[].field` 같은
  인라인 경로를 걷기 때문에 metadata 적용이 끝난 뒤 후처리로 들어올린다.
- 항상 null인 필드(성공 envelope의 `error`, `AppErrorResponse.data`)는 `nullable` + `enum: [null]`로
  좁힌다. 표기 후보를 실제 도구 동작으로 측정해서 골랐다.
- 초대 생성 operation의 `requestSchema`를 헬퍼 한 곳에서 선언한다 — 문서 리소스 7개 중 하나라도 빠지면
  자동생성 이름이 이긴다.

## 대안

- **`allOf: [$ref AppError]` + `nullable`** — 최초 계획이었으나 실측에서 탈락했다. null이 거부돼
  자기 응답을 위반한다.
- **`nullable`만** — 빈 스키마라 아무 값이나 통과하고, 생성 타입도 `unknown | null`로 그대로 남는다.
- **`type: object` + `nullable` 유지(원래 상태)** — 임의 객체도 통과한다. 검증도 생성도 둘 다 틀린다.
- **web에서 타입을 손으로 보강** — 생성물 밖에 사본이 생긴다.
- **그대로 두기** — 소비자가 계약을 못 믿게 된다.

## 감수한 것

- normalizer에 순서 의존이 생겼다. `AppError` 추출을 metadata 적용 뒤 후처리로 넣었기 때문에, 앞
  단계가 바뀌면 이 후처리가 조용히 빗나갈 수 있다. 지금은 `OpenApi3NormalizerTest`가 유일한 방어다.
- web 미러 갱신을 별도 이슈(APP-147)로 미뤄서, 그 사이 server 스펙과 web 사본이 어긋난 상태로 있었다.
  계약 사본이 셋(server 빌드 산출물 · `docs/contracts` 미러 · web)이라는 구조 자체는 이 결정이 못 줄인다.
- 무의미한 반복(`nullable: false`)과 빈 root `tags`를 알면서 남겼다. 고치면 diff가 수백 줄 늘어 이번
  변경이 묻히기 때문이다. "안 고친 자리를 안다"는 사실만 이슈에 남았다.
- `enum: [null]`은 낯선 표기다. 정확하지만, 스펙을 읽는 사람이 왜 이렇게 썼는지는 이 카드 밖에 없다.

## 이후

APP-147이 web 미러를 갱신하고 orval을 재생성했다. 결과는 생성 모델 167→136, `{ [key: string]: unknown }`
31→0, 자동생성 스키마 이름 1→0, example 누락 12→0이다. 이후 오류 처리도 코드 한
곳(`lib/api/error-message.ts`)에서 봉투를 읽는 방식으로 정리됐다. web이 코드별 문구를 다시 만들면 서버가
바뀔 때마다 갈라진다.
