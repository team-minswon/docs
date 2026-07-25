# Codex 프로젝트 스킬 거버넌스 설계

- 날짜: 2026-07-26
- 범위: 이 저장소에서 시작하는 Codex 세션
- 원칙: 프로젝트에는 사용 정책과 요구 플러그인을 선언하고, 설치와 인증은 사용자 영역에 둔다.

## 목표

- 이 저장소에서는 `superpowers:*` 스킬을 사용하지 않는다.
- 제품 관리 작업에는 `pm-*` 스킬을 우선 사용한다.
- 문서화 작업에는 저장소 Markdown, Google Drive·Docs, Notion 스킬을 우선 사용한다.
- 신규 참여자가 필요한 플러그인과 설치 상태를 한 문서에서 확인할 수 있게 한다.

## 구성

### `AGENTS.md`

저장소 전체에 적용되는 Codex 작업 정책을 정의한다.

- `superpowers:*` 스킬은 호출하거나 작업 절차에 적용하지 않는다.
- PM 작업은 목적에 맞는 `pm-*` 스킬을 선택한다.
- 로컬 문서는 기존 Markdown 구조와 규약을 따른다.
- Google 문서는 `google-drive:*`, Notion 문서는 `notion:*` 스킬을 사용한다.
- 외부 서비스에 쓰기 작업을 수행할 때는 해당 커넥터의 승인 규칙을 따른다.

직접적인 사용자 요청과 상위 시스템 정책은 이 파일보다 우선한다.

### `.codex/plugins.md`

프로젝트에서 기대하는 플러그인 집합과 확인 방법을 기록한다.

- PM: `pm-ai-shipping`, `pm-data-analytics`, `pm-execution`,
  `pm-go-to-market`, `pm-market-research`, `pm-marketing-growth`,
  `pm-product-discovery`, `pm-product-strategy`, `pm-toolkit`
- 문서화: `google-drive`, `notion`

플러그인 설치·활성화와 Google·Notion 인증은 사용자별 Codex 상태다.
저장소 파일은 이를 자동 변경하지 않는다.

## 동작

1. 사용자는 필요한 플러그인을 Codex CLI 또는 데스크톱 앱에서 설치한다.
2. 저장소를 신뢰하고 새 Codex 세션을 시작한다.
3. Codex는 루트 `AGENTS.md`를 읽고 이 저장소의 스킬 선택 정책을 적용한다.
4. 필요한 플러그인이 없으면 `.codex/plugins.md`를 따라 설치하고 새 세션을 시작한다.

## 선택하지 않은 방식

- 플러그인 캐시 심볼릭 링크: 사용자별 절대 경로와 캐시 버전에 의존한다.
- 스킬 파일 복제: 원본 플러그인 업데이트와 분리되고 라이선스·동기화 관리가 늘어난다.
- 프로젝트 설정에서 플러그인 설치 강제: 현재 Codex는 프로젝트별 플러그인
  설치·활성화 상태를 네이티브 설정으로 제공하지 않는다.

## 검증

- `AGENTS.md`에 `superpowers:*` 제외와 PM·문서화 라우팅이 명시되어 있다.
- `.codex/plugins.md`의 요구 플러그인과 `codex plugin list` 결과를 비교할 수 있다.
- 새 세션에서 PM 또는 문서화 요청 시 적합한 스킬이 선택된다.
- 외부 문서 쓰기는 사용자 승인과 연결 권한 없이 실행되지 않는다.
