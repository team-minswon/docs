# Understand Anything — 코드베이스 지식 그래프 스킬

갱신: 2026-07-26

| 항목 | 값 |
|---|---|
| 상태 | `reference` |
| 자료 유형 | web |
| 원문 URL | https://github.com/Egonex-AI/Understand-Anything |
| 작성자·채널 | Egonex-AI (GitHub repository) |
| 게시일 | 미확인 (repository 생성일: 2026-03-15) |
| 확인일 | 2026-07-26 |
| Source revision | `2cda14e89535049e49120198886bc0b82e9e630f` |
| Content hash | 위 revision의 README SHA-256: `b5f411781b131fd16cc712100dd5ffc3f97bb3e22a5aba5e2b14a549d42fc86a` |
| 라이선스 | MIT |

## 확인한 사실

- GitHub 공개 저장소이며 기본 branch는 `main`, 라이선스는 MIT다.
- 2026-07-26에 확인한 README는 Claude Code, Codex, Cursor, Copilot, Gemini CLI, Hermes 등 여러 coding-agent 환경의 설치 경로를 안내한다.
- 분석 산출물은 기본적으로 `.ua/knowledge-graph.json`에 두며, 기존 `.understand-anything/` 디렉터리가 있는 프로젝트는 그 경로를 계속 사용한다고 설명한다.
- HeyMoa 공식 문서의 [Hermes Knowledge Graph Harness 구현 계획](../../tools/plans/2026-07-26-hermes-knowledge-graph-harness.md)은 이 스킬을 Codex 분석 단계의 도구로 명시한다.

## 자료가 주장하는 핵심 내용

- Tree-sitter로 import, 함수·클래스, 호출 관계 같은 구조적 사실을 추출하고 LLM으로 요약, 태그, 아키텍처 계층, 도메인 흐름과 guided tour를 생성한다.
- 최초 전체 분석 후에는 변경 파일만 다시 분석하는 증분 갱신을 지원한다고 설명한다.
- 구조·도메인 그래프 탐색, fuzzy/semantic search, 변경 영향 분석, 코드 설명, 온보딩 가이드와 dashboard를 제공한다고 소개한다.
- 생성한 graph JSON을 Git으로 공유하면 팀원이 분석 pipeline을 다시 실행하지 않고 viewer로 열람할 수 있다고 설명한다.
- 큰 저장소의 최초 분석은 token 사용량이 클 수 있으며 local model 사용을 대안으로 안내한다.

> 위 기능과 성능은 upstream README의 설명이다. HeyMoa 환경에서의 정확도·비용·보안·대규모 저장소 성능을 별도로 검증한 결과가 아니다.

## HeyMoa 인사이트

- 이 스킬은 사람이 읽는 공식 문서를 대체하기보다 세 구현 저장소의 구조 탐색과 영향 분석을 돕는 **파생 인덱스 생성기**로 두는 것이 적합하다. 최종 근거는 계속 실제 code/test/SHA와 `docs/main` 원문이어야 한다.
- upstream이 제안하는 graph 직접 commit 방식보다, HeyMoa의 승인된 운영 경계처럼 disposable source checkout에서 분석하고 검증된 결과만 docs 전용 publisher가 승격하는 방식이 코드 저장소 오염과 권한 확장을 줄인다.
- Tree-sitter 구조 정보와 LLM 의미 요약을 분리해 다루면, 결정적인 관계 정보와 비결정적 해석을 같은 신뢰도로 오인하는 위험을 줄일 수 있다.
- graph freshness는 생성 시점의 source SHA와 함께 검증해야 한다. 오래된 graph를 최신 구현 근거로 사용해서는 안 된다.

## 관련 문서

- [Hermes Knowledge Graph Harness 구현 계획](../../tools/plans/2026-07-26-hermes-knowledge-graph-harness.md)
- [Hermes 지식 그래프 운영](../../tools/hermes/knowledge-graph/README.md)
- [서비스 계약 설계의 지식 그래프 로드맵](../../../superpowers/specs/2026-07-21-heymoa-service-contracts-design.md#9-지식-그래프-로드맵)

## 확인할 점

- 실제 pilot에서 세 저장소별 전체·증분 분석 시간, token 사용량, graph 크기와 실패율은 어느 정도인가?
- Tree-sitter가 지원하지 않거나 부분 지원하는 언어·framework에서 관계 누락을 어떻게 검출할 것인가?
- source SHA 불일치, working tree 변경, incomplete graph를 publisher가 모두 차단하는지 운영 pilot 증빙이 필요하다.
- 외부 provider에 source가 전달되는 조건과 local model 사용 시 품질 차이를 보안 검토에 포함해야 한다.
- 운영 자동화 전에 upstream 버전 또는 commit을 고정하고, 업데이트 시 schema·installer·skill 변경을 검토할 필요가 있다.
