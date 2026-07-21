# Hermes PM 운영 문서

Hermes `default` 프로필을 Slack의 PM Agent로 사용하고, 여러 원본을 직접 조회한 뒤 승인된 작업을 같은 대화에서 실행하기 위한 운영 기준이다.

## 핵심 원칙

- Notion: 왜 만드는지, 무엇을 만들지
- Linear: 누가, 언제 수행하는지
- `docs`: 서비스가 어떻게 연결되는지
- 각 코드 저장소: 실제 구현 방법과 검증 결과
- Slack: 요청, 제안, 승인, 결과 확인
- Hermes: 원본을 소유하지 않고 연결·비교·실행

Hermes는 여러 원본을 읽을 수 있지만, 쓰기는 승인된 대상에만 수행한다. 기존 내용을 자동으로 이동하거나 삭제하지 않는다.

## 문서

- [운영 모델](operating-model.md): PM Agent, 회의 준비, 승인과 실패 처리
- [Slack 운영](../slack/README.md): 채널, 스레드, 승인 형식과 Gateway 설정
- [Linear 운영](../linear/README.md): 이슈 형식, 상태 판단과 MCP 도구 범위
- [Notion 운영](../notion/README.md): 초기 구조, 회의록과 자동화 단계
- [GitHub·repo 운영](../github/README.md): 구현 근거와 읽기 전용 접근
- [Slack–Hermes 실행 계획](../plans/2026-07-21-slack-hermes-operations-implementation.md)
- [AI 개발 워크플로 설계](../designs/2026-07-21-ai-development-workflow-design.md)

## 현재 상태

2026-07-22 홈서버 확인 결과다.

| 항목 | 상태 |
|---|---|
| Hermes | v0.19.0, `default` 프로필 Gateway 실행 중 |
| Slack | Socket Mode 연결 완료, 팀원 3명 allowlist 설정됨 |
| Slack 채널 제한 | `#heymoa-pm`만 허용, 홈 채널로 설정됨 |
| Linear | OAuth MCP 연결 완료, 52개 도구가 모두 노출된 상태 |
| Notion | Hermes에 연결되지 않음 |
| Google Calendar | Hermes에 연결되지 않음 |
| PM Skill | `default` 프로필에 `heymoa-pm` 설치됨 |
| 홈서버 저장소 | `heymoa-web`, `heymoa-server`, `heymoa-ai` 존재 |
| 공통 `docs` | 홈서버에 별도 checkout 없음 |

## 적용 상태와 다음 순서

1. [x] `#heymoa-pm` 생성과 Hermes Bot 초대
2. [x] 팀원 3명·PM 채널 allowlist와 스레드 대화 적용
3. [x] `heymoa-pm` Skill 설치와 쓰기 제안 테스트
4. [ ] Notion과 Google Calendar 연결
5. [ ] 회의 준비를 2~3회 수동 실행
6. [ ] 결과가 안정되면 회의 전 Cron 등록

Calendar 연결, 코드 변경, PR 생성·리뷰는 초기 범위에서 제외한다.

## 적용 상태 구분

이 폴더는 승인된 운영 설계를 기록한다. 문서에 적힌 MCP 제한, Slack 채널과 Cron은 실제 홈서버 설정을 변경한 뒤에만 적용된 것으로 간주한다.
