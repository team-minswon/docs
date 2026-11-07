# 영어 랜딩 시연의 범례 쪽지와 손글씨 겹침 정정

> 영어 랜딩 히어로 시연의 열린 질문 장면에서 창 왼쪽 쪽지 둘이 겹쳤다. 배치는 두고 영어 문구 두 개를 한국어와 같은 줄 수로 줄였다.

- 이슈: [APP-1516](https://linear.app/minswon/issue/APP-1516)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 구현: heymoa-web 로컬 `dev` 커밋 `e4f23d01` (squash 머지, 다음 main 반영에 포함)
- 읽은 문서: docs `origin/main @ c8ab309`, web `origin/dev @ b958e9de`

## 문제

히어로 시연(`components/heymoa/landing/hero-stage.tsx`)의 열린 질문 장면에서 창 왼쪽에 쪽지 둘이 같은 자리에 선다. 범례 쪽지(A)는 `top: var(--a)` 로 위에서부터, 01:48 의 말에 붙는 손글씨와 회의실 말풍선 묶음(B)은 `bottom: 96px` 로 아래에서부터 자리를 잡는다. 두 쪽지 사이 간격은 문구 길이로만 정해진다.

한국어는 범례 제목 1줄, 손글씨 2줄이라 32~39px 이 빈다. 영어는 범례 제목 「Sorted like this」가 2줄, 손글씨 「Not every remark becomes an item」이 3줄로 접혀 약 40px 길어졌고, 1280×720 에서 6px 겹치고 1440×900 · 1920×1080 에서 맞닿았다.

## 고친 방식

`messages/en/landing.json` 두 키만 바꿔 한국어와 같은 줄 수로 맞췄다.

| 키 | 전 | 후 |
|---|---|---|
| `notes.legend` | Sorted like this | Sorted into |
| `notes.idle` | Not every remark becomes an item | Not every line is an item |

헤드리스 Chromium 으로 같은 장면의 간격을 쟀다. 1280×720 34px, 1440×900 41px, 1536×864 83px, 1920×1080 41px 이다.

## 안 한 것

- 쪽지 배치 코드는 바꾸지 않았다. 한국어판은 지금도 겹치지 않고, 영어 문구만 길이가 어긋났다.
- 범례 안 필터 이름 「Open questions」는 앱 필터 이름과 같아야 하므로 그대로 두었다.

## 배포 뒤 확인할 것

- `/en` 히어로 시연이 열린 질문 장면(01:48)에 왔을 때 범례 쪽지와 손글씨가 떨어져 있는지 본다.
