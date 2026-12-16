# HeyMoa docs

HeyMoa의 제품 기획, 서비스 간 계약, 아키텍처 문서를 모은 저장소입니다. 코드는 각 구현 저장소에, 구현 세부 설계는 그 저장소의 `docs/`에 둡니다.

문서 사이트: https://tech.heymoa.app

## 구조

| 폴더 | 내용 |
|---|---|
| [product/](product/README.md) | 비전, 로드맵, 유저 플로우, 요구사항, 결정 기록 |
| [architecture/](architecture/README.md) | 정보 구조, 애플리케이션·시스템·클라우드 아키텍처 |
| [flows/](flows/README.md) | 회의 처리 흐름, AI 에이전트 실행 구조 |
| [adr/](adr/) | 설계 결정 기록(ADR) |
| [contracts/](contracts/README.md) | 웹·서버·AI 서버 사이 통신 계약(OpenAPI, AsyncAPI)의 원본 |
| [projects/](projects/) | 프로젝트별 기획과 이슈 초안 |
| [site/](site/README.md) | 위 문서를 발행하는 Docusaurus 사이트 |

## 구현 저장소

| 저장소 | 역할 | 이 저장소와의 관계 |
|---|---|---|
| [heymoa-server](https://github.com/team-minswon/heymoa-server) | 백엔드 API 서버 | REST·WebSocket 계약을 빌드에서 생성해 `contracts/`로 옮깁니다 |
| [heymoa-web](https://github.com/team-minswon/heymoa-web) | 웹과 데스크톱 앱 | `contracts/`의 서버 계약으로 API 클라이언트를 생성합니다 |
| [heymoa-ai](https://github.com/team-minswon/heymoa-ai) | 회의 분석과 AI 에이전트 | `contracts/`의 AI 계약을 받아 구현합니다 |

## 원칙

- 같은 사실을 두 곳에 적지 않습니다. 원본은 하나이고 나머지는 링크합니다.
- 폴더마다 `README.md` 하나만 둡니다. 목차와 사이드바는 문서 사이트가 생성합니다.

작업 규칙은 [AGENTS.md](AGENTS.md)에 있습니다.
