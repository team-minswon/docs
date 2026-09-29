# 개념 요약 실패에 사유를 남기고 없는 설명을 인용하라고 권하지 않는다

> `INVALID_OUTPUT` 하나가 덮고 있던 다섯 갈래를 로그에서 가르고, 설명이 없는 프로젝트에 설명 인용을 제시하지 않는다.

- 이슈: [APP-675](https://linear.app/minswon/issue/APP-675)
- 선행: [APP-672](https://linear.app/minswon/issue/APP-672)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 읽은 문서: docs `origin/main @ 0c6fe5a`

## 문제

APP-672 로 입력 상한을 올리자 개념 요약이 다시 돌기 시작했다. 렌더 입력은 221,525자로 상한(500,000)의 44%다. **입력은 더 이상 문제가 아니다.**

그런데 2026-09-22 19:27 KST 에 7번 돌아 **1번만 성공**했다.

| 결과 | 건수 |
|---|---|
| SUCCEEDED | 1 |
| INVALID_OUTPUT | 6 |

### 여섯 번 실패했는데 여섯 번 다 왜인지 모른다

`ValueError` 를 내는 자리가 다섯인데 전부 `INVALID_OUTPUT` 이 된다.

| 어디 | 문구 |
|---|---|
| `require_item` (승인항목) | 승인항목 번호가 모델 입력에 없습니다 |
| `resolve_approved` | 승인항목 revision이 모델 입력과 다릅니다 |
| `require_item` (근거) | 승인 근거 번호가 모델 입력에 없습니다 |
| `validate_project_summary` | 요약의 원본 설명·revision이 입력에 없습니다 |
| `validate_project_summary` | 요약의 승인항목·근거가 현재 입력에 없습니다 |

**문구는 이미 갈려 있다. 로그가 안 찍을 뿐이다** — `code=INVALID_OUTPUT error_type=ValueError` 가 전부다.

### 설명이 없는데 설명을 인용하라고 권한다

문제의 프로젝트는 `description` 이 **빈 문자열**이다. 그런데

- 렌더러가 `"description": null` 을 그대로 싣는다
- 출력 스키마가 `DescriptionOutput` 을 **무조건** 제시한다
- 프롬프트가 「프로젝트 설명과 현재 승인 항목을 바탕으로」라고 말한다

모델이 설명을 인용하면 `validate_project_summary` 가 **반드시** 거절한다. 없는 것을 인용하라고 권한 셈이다.

## 설계

### 사유를 남기되 남의 것은 안 남긴다

거절 문구 다섯은 고정 문자열이고 사용자가 쓴 글을 보간하지 않는다. `require_item` 의 `what` 도 「승인항목」·「승인 근거」 둘뿐이다. 그래서 그대로 실어도 안전하다.

**`ValidationError` 는 다르다.** Pydantic 이 거절한 입력을 메시지에 통째로 싣는다. 명시적으로 뺀다.

### 설명이 없으면 그 선택지를 안 준다

`ApprovedOnlySummaryOutput` 을 더해 `sources` 에서 `DescriptionOutput` 을 뺀다. 프롬프트를 고치는 대신 **스키마에서 제거**한다 — 모델이 지시를 무시해도 낼 수 없는 모양이 낫다.

## 안 하는 것

- **재시도를 안 넣는다.** 같은 입력에 같은 모델이면 같은 실패를 반복할 가능성이 크다.
- **항목 700개를 번호로 인용시키는 구조를 안 건드린다.** 계측이 붙어야 그게 원인인지 알 수 있다.

## 구현 중에 잡힌 것

첫 구현은 `str(error) if isinstance(error, ValueError) else "없음"` 이었다. **기존 검사가 빨개졌다** — `test_출력_실패는_빈_성공으로_숨기거나_본문을_로그에_쓰지_않습니다[private-body]` 가 「비공개 원본 본문」이 로그에 없어야 한다고 단언한다.

Pydantic 의 `ValidationError` 도 `ValueError` 라서 거절한 입력이 메시지에 실렸다. **사유를 남기려다 본문을 흘릴 뻔했다.** 그 검사가 없었으면 그대로 나갔다.

## 검증

- 실패 로그에 사유가 실리는 것을 본다
- 설명이 빈 프로젝트에 `DescriptionOutput` 이 스키마에서 빠지는 것을 본다
- 검사 넷

## 배포 뒤 볼 것

다음 `INVALID_OUTPUT` 의 `reason=` 이 무엇인지. **그 분포가 다음 수리를 정한다.** 설명 인용이 원인이 아니었다면 남은 넷 중 하나이고, 그때는 인용 구조 자체를 본다.

## 이어진 수정 (APP-683)

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 이 수정 뒤 사유 로그가 원인을 짚었다: `reason=승인항목 설명에는 중복 없는 실제 근거가 필요합니다`. 출력 스키마는 `ApprovedOutput.evidence`·`StatementOutput.sources` 의 빈 배열을 허용하는데 도메인(`ApprovedSource`·`SummaryStatement`)이 거절했다. 당시 최근 6시간 29건 중 성공 7건, 누적 실패 갈래는 근거 중복·누락 4, 설명 출처 누락 1.
- 데이터 탓이 아니었다. 운영 `meeting_items` 1,172건의 항목당 근거 수는 1개 247·2개 405·3개 520·0개 0.
- [APP-683](https://linear.app/minswon/issue/APP-683) 은 두 필드에 `min_length=1` 을 걸고, 중복 근거는 어댑터(`_source`)에서 순서를 지켜 접고(도메인 불변식은 그대로), 빈 근거와 중복 근거의 오류 문장을 갈랐다. server 의 `isEvidenceDistinct` 는 안 건드렸다 — ai 가 접어 보내면 통과한다. heymoa-ai [#171](https://github.com/team-minswon/heymoa-ai/pull/171) `a4430dfd`.
- 후속(2026-09-23): 그 뒤에도 운영 10회 중 8회가 `INVALID_OUTPUT` 이었고 lab 에서 같은 스냅숏을 다시 돌려 28회 중 9회로 재현했다. 원인은 계약 모순 둘이었다 — 모델이 문장과 함께 `unavailable_reason` 에 단서(「설명이 없어 목적은 확정 불가」)를 적는 것(운영 실패 8건 중 7건), 근거 0개인 승인항목(인용 없는 승인 질문·손으로 추가한 할 일)에 evidence 1개 이상을 요구해 모델이 옆 항목 근거 번호를 빌려 오는 것.
- 고친 방식(heymoa-ai [#174](https://github.com/team-minswon/heymoa-ai/pull/174) `5179b3d6`): 문장이 있으면 사유를 버리고, 근거 0개 항목을 인용한 출처만 뺀다. evidence 1개 이상 규칙은 출력 스키마·ai DTO·전선·server `@NotEmpty` 네 곳에 걸려 있고 풀면 모든 항목의 근거 연결이 약해져 그대로 둔다. lab 24/24 통과, 운영 배포 heymoa-ai td:18.
