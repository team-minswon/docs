- 날짜: 2026-07-27 (근거: APP-210·APP-241 완료일. 드리프트 실측은 2026-07-26 APP-209)
- 상태: 유효
- 영역: web
- 관련 이슈: APP-209, APP-210, APP-241

## 요약

제품 면과 오버레이는 `--radius-panel/block/control/chip` 4단 스케일만 쓰고 Tailwind 기본 radius ramp를
쓰지 않는다. 스케일 밖 값이 섞이면 겹치는 면에서 눈에 띄기 때문이다. 금지는 문서가 아니라
`lib/design-tokens.test.ts`가 강제한다.

## 맥락

APP-209의 v5 SPEC 드리프트 실측에서 60여 곳이 Tailwind 기본 radius ramp(`rounded-xl` = 22.4px 등)를
쓰고 있었다. 값이 섞이면 한 컴포넌트 안에서 드러난다 — 다이얼로그 footer가 `-mx-4 -mb-4`로 패널
밖까지 번져 패널의 아래 모서리를 자기 radius로 덮어서, 위는 16 아래는 22.4인 다이얼로그가 됐다
(실측 2026-07-27: `[role=dialog]` 16px, 그 안 footer `0 0 22.4px 22.4px`).

## 결정

제품 면·오버레이는 `--radius-panel/block/control/chip` 4단 스케일만 쓴다. Tailwind 기본
ramp(`rounded-(sm|md|lg|xl|2xl|3xl)`) 사용을 `lib/design-tokens.test.ts`가 `dialog.tsx`·
`alert-dialog.tsx`에서 금지한다. `ui/card.tsx`는 마케팅 면 전용(`components/heymoa/primitives.tsx`만
사용)이라 제외한다.

## 대안

- **어긋난 곳만 개별 수정** — 60여 곳이라 다시 샌다.
- **Tailwind ramp를 스케일 값으로 재정의** — 마케팅 면까지 같이 묶인다.

## 감수한 것

- 한 번에 옮기는 방식이 "컨테이너"라는 축으로만 훑어서 축 밖을 남겼다. APP-210은 컨테이너의
  radius를 모았고 footer는 별도 컴포넌트라 지나쳤다. 밖까지 번지는 구조여서 코드가 아니라 화면에서만
  드러났다. 결국 APP-241을 따로 파야 했다.
- 금지가 두 파일에만 걸린다. 테스트가 보는 것은 `dialog.tsx`·`alert-dialog.tsx`뿐이라, 나머지
  파일이 기본 ramp로 되돌아가도 회귀를 아무도 안 잡는다. 강제의 범위와 규칙의 범위가 다르다.
- 같은 레포에 radius 규칙이 두 벌이 됐다. 제품 면은 4단 스케일, 마케팅 면은 Tailwind ramp다.
  어느 면인지를 사람이 알아야 한다. 두 면이 만나는 컴포넌트가 생기면 판단이 필요하다.
- 스케일이 4단이라 그 사이 값이 필요해지면 스케일을 늘리는 것 말고 길이 없다. 예외를 허용하지
  않는 대신 새 형태 요구가 올 때마다 토큰 정본을 건드리게 된다.

## 이후

형태 값이 코드 토큰 정본에 실제로 묶였고 회귀는 테스트가 잡는다. 남아 있던 footer는 APP-241이
`rounded-b-xl` → `rounded-b-panel`로 맞춰 닫았다.
