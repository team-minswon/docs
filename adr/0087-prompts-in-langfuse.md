- 날짜: 2026-07-23 (근거: APP-130 완료일 2026-07-23. 부모 APP-129는 2026-07-28 완료)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-129, APP-130, APP-292

## 요약
프롬프트 지시문 6개가 코드 상수로 박혀 있어 수정에 배포가 필요하고 버전별 품질 비교도 안 됐다.
6개를 Langfuse 프롬프트로 올려 런타임에 당겨 쓰되, Langfuse가 죽거나 키가 없는 환경에서도 서비스가
뜨도록 코드 상수를 fallback으로 남긴다. 게이트는 `resolve_prompt` 로더 하나이고, `langfuse` import는
import-linter 계약으로 `infrastructure`에만 묶는다.

## 맥락
프롬프트 지시문 6개(`chat/meeting`·`chat/note`·`chat/workspace`·`analysis/overview`·`analysis/action_items`·`analysis/insights`)가 코드에 상수로 박혀 있다. 프롬프트를 고치려면 배포가 필요하고, 버전별 품질 비교도 안 된다.

## 결정
6개를 Langfuse 프롬프트로 올리고 런타임에 당겨 쓴다. 게이트는 로더 하나 — `resolve_prompt(name, fallback, settings)`가 Langfuse 키가 있으면 `get_prompt(..., fallback=<코드상수>)`, 없으면 코드 상수 그대로를 준다. 등록 스크립트가 **같은 코드 상수**를 Langfuse로 밀어 두 곳이 안 갈리게 한다. `langfuse` import는 `infrastructure`에만 두고 `domain`·`application`에서는 import-linter forbidden 계약으로 금지한다.

## 대안
- **Langfuse만 정본으로 (fallback 없음)** — Langfuse가 죽거나 키가 없는 환경(개발·테스트)에서 서비스가 안 뜬다.
- **코드 상수만 유지** — 프롬프트 수정에 배포가 필요하고 버전 델타를 못 본다.

## 감수한 것
프롬프트 정본이 두 곳(코드 상수·Langfuse production 라벨)에 존재하게 됐고, 등록 스크립트로 밀어도 UI에서 고치면 갈린다. 그 드리프트가 새 문제로 남아 APP-292로 따로 팠다. 실행 프롬프트가 런타임 외부 조회에 의존하게 된 것도 함께 받아들였다.

## 이후
프롬프트 지시문에 변수가 없어서(전사·목록은 `CachedPrompt.prefix`로 이미 분리) `get_langchain_prompt()` 변환이 필요 없었다. trace와 프롬프트 버전을 잇는 링크는 APP-132에서 붙었다.
