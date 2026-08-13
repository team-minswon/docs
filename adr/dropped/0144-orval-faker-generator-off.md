- 날짜: 2026-07-27 (근거: APP-244 완료일 2026-07-27)
- 상태: 유효
- 영역: web
- 관련 이슈: APP-244, APP-204

## 요약

orval의 faker 제너레이터를 끄고 MSW 생성만 남긴다. `*.faker.ts` 15파일 약 1,600줄이 생성 폴더 밖에서
참조 0건인데, 단순히 죽은 코드라서가 아니라 쓰면 안 되는 코드여서 지운다. 하네스 규칙이 orval
기본 목 응답 사용을 금지하고 있고 생성돼 있는 코드는 다음 사람에게 "쓰라는 것"으로 읽힌다.

## 맥락

계약 파이프라인의 원래 산출물은 "TanStack Query + MSW + Faker"였다. 2026-07-27 생성 산출물을 전수
감사한 결과 계약 42개 오퍼레이션은 전부 도달하고 생성 모델 152개에 고아가 없었다 — 죽은 코드는
faker 하나뿐이었다. `*.faker.ts` 15파일 1,615줄이 `lib/api/generated` 밖에서 참조 0건이었다. `*.msw.ts`만
`lib/mocks/rest-handlers.ts`에서 6개 쓰이고 있었다.

동시에 rule `api-data`가 orval 기본 목 응답 사용을 금지하고 있었다. 무작위 `success: false`가 나와
인증이 깨지기 때문이다.

## 결정

`orval.config.ts`의 `mock.generators`를 `[{ type: "msw", useExamples: true }]`로 두어 faker 생성을 끈다.
바이트가 아까워서 지우는 게 아니다. 덫이라서 지운다. 쓰면 안 되는 코드를 1,600줄 생성해 두면 다음 사람이
"생성돼 있으니 쓰라는 것"으로 읽는다.

시드를 고정한 faker 사용(`lib/mocks/db.ts`, `lib/mocks/chat-stream.ts`)은 그대로 정당하다. 금지 대상은
무작위성이지 faker 자체가 아니다.

## 대안

- **생성만 하고 안 쓰기** — 지금 상태다. 다음 사람이 "이미 목이 있네"로 읽는다.
- **faker 목을 실제로 채택** — 무작위 응답이 인증·게이트를 깬다. APP-204에서 nullable 한쪽 값만 주는
  문제로도 같은 성질이 드러났다.

## 감수한 것

- 목 응답이 `useExamples`로만 만들어져 계약에 example이 없는 필드는 목이 빈약해진다. 다양한 값이
  필요하면 `lib/mocks/`에 손으로 써야 한다.
- 되돌리기가 설정 한 줄이라 쉬운데, 그때 이 결정의 이유(무작위 `success: false`가 인증을 깬다)를
  모르면 같은 덫을 다시 판다. 방어는 문서 한 줄뿐이다.
- msw 제너레이터가 faker 산출물에 의존하지 않는다는 확인이 둘 다 켜 둔 상태의 관찰이었다.
  `*.msw.ts`가 자기 `...ResponseMock` 함수를 갖고 있어 `.faker.ts`를 import하지 않았지만, 재생성 후
  다시 확인해야 하는 조건부 판단이었다.
- 문서가 설정보다 늦게 따라온다. `INSTRUCUTRE.md`에 "+ Faker" 문구가 남아 문서와 설정이 어긋난
  상태로 남았다.

## 이후

계약 파이프라인 설명이 「openapi3.yml → orval → TanStack Query + MSW」로 줄었다.

`INSTRUCUTRE.md`의 "+ Faker" 문구는 아직 그대로다.
