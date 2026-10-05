# 사용자 질문·요청 대조

이 문서는 PRO-55 대화에서 나온 요구를 설계·이슈·실제 증거와 연결한다. Linear가 우선순위와 작업 상태의 정본이며, 이 표의 구현 확인은 완료 선언이 아니다. 설치와 실제 운영 왕복은 실행 증거가 있어야 수용한다.

| 질문·요청 | 반영한 판단과 문서 | 확인한 것과 남은 검증 |
|---|---|---|
| 웹을 재사용하고 앱 업데이트 부담을 줄이기 | PRD·architecture, APP-890 | 운영 HTTPS 웹을 여는 packaged Mac 앱 확인. native 기능 변경에는 앱 업데이트 필요 |
| 기존 노트테이킹 서비스 방식 조사 | 프로젝트 docs/research.md | Granola·Otter·Fireflies·Fathom 공식 설명 조사. 제품 내부 구현 실측과 구분 |
| Mac·Windows 사운드 캡처 | APP-892·896, QA | 두 입력·PCM·권한 경계 테스트. 실제 두 OS와 Zoom/Webex 상대방 소리 검증 남음 |
| Zoom·Webex 등 native 기능 | architecture·contract | OS 시스템 소리 캡처 채택. 특정 앱 선택·통화 제어·자동 녹음은 capability로 분리 |
| Apple 개발자 없이 설치·실행 가능한지 | rollout·research, APP-895 | unsigned preview와 Developer ID 서명·공증 배포 구분. 실제 설치 안내·다운로드·Gatekeeper 검증 남음 |
| 일반 다운로드·brew·GitHub 배포 | rollout, APP-895 | Releases 파일·checksum·자체 tap 계획. 실제 파일·URL·SHA·설치 명령 수용 전 미완료 |
| Electron 인증을 따로 처리해야 하는지 | APP-891·893 spec | 시스템 브라우저 + 서버 중개 + PKCE·state·일회용 코드. packaged 운영 왕복 남음 |
| Google Cloud OAuth 변경 가능 여부 | APP-891·893 spec | 기존 서버 HTTPS callback·기본 scopes 재사용. client secret은 서버만 보유. 현재 설정 수정 불필요 |
| AWS SSO·Secrets 확인 | APP-891 조사 | 계정·secret metadata와 필수 키 존재·Google client 일치만 확인. 값 출력·교체 없음 |
| Vercel plugin 설치·로그인 확인 | APP-890·893·895 | 설치·연결·프로젝트 설정 읽기 확인. custom installer pnpm 버전 위험 재현 후 exact pin·frozen install 통과. 새 cloud 배포 남음 |
| 웹·Electron 최적화 | APP-890·893·897 | 웹 빌드 크기·trace에서 Electron 혼입 없음 확인. local PCM queue·음량 빈도 제한. 신규 변경 후 재측정 필요 |
| 앱 아이콘·여백·macOS 형태 | APP-895 | 둥근 사각형 원화와 작은 크기 비교 검토. 최종 ICNS/ICO·packaged Dock 검증 남음 |
| docs projects/PRD/spec 작성 | PRD·docs·spec/APP-N | 프로젝트 문서와 이슈 spec이 전용 docs branch에 있음. 프로젝트 main 승격 전 PRO checkpoint와 구분 |
| project branch와 worktree | APP-890~897 | PRO 기반 APP branch·별도 code/docs worktree 사용 |
| Linear In Progress/Todo·우선순위·blocking | Linear PRO-55 | 기존 관계를 API로 다시 확인. High 핵심 인증·캡처·통합·수용, Medium 메뉴·배포·공통 타입. 신규 APP-897은 관련 관계로 연결 |
| 독립·적대적 리뷰 | APP-896 및 각 spec | 외부 main frame 탐색·pnpm 설치·동시 OAuth·영상 노출 문제 발견 및 수정. 최종 전체 diff·실제 OS 리뷰 남음 |
| 인증 흐름 시각화 | APP-893 설계와 대화 diagram | 시스템 브라우저→서버→앱 코드 교환 설명. prerelease 복귀 scheme은 공식 권고에 따라 app.heymoa로 보강 |
| 억지 분리 없는 모노레포 개선·Orval | APP-897 | 양쪽 중복 bridge DTO만 type-only package로 분리. Orval은 실제 Electron 소비자 없고 웹 fetcher·React Query 결합으로 유지 |
| proper 인증 자료 검색·적용 | APP-891·893 | RFC 8252·9700, Google OAuth 정책·server guide, Electron session 문서 확인. state/PKCE·쿠키 채널·역순 도메인 scheme에 반영 |
| moa contracts 갱신 규칙 | contracts/README.md, finalizing-an-issue | 서버 code→clean OpenAPI→docs server mirror→web internal 제외 mirror→Orval 순서 확인. APP-891에서 server mirror 갱신, APP-893에서 web 소비자 갱신 예정 |
| MCP 충돌 | APP-891·893 운영 경계 검토 | /mcp 별도 Order(2) Bearer 체인, 쿠키 체인 Order(3)와 분리 확인. MCP 코드 diff 없음. 현재 server base에 agent OAuth metadata/authorize/token/register가 없어 그 기능 검증을 주장하지 않음 |

## 확인한 증거

- APP-890 web PRO squash `50a4c5896cf8b01514da1478b8e5e338e206aed5`, docs PRO `b603361b4538c0d808a41aabe53a01d6a6db23f2`.
- APP-890 웹 2,018 tests·lint/typecheck/build·Playwright 81 tests. 로컬 Node experimental webstorage 옵션 영향은 실제 운영 Node와 구분해 기록했다.
- APP-893 현재 desktop 테스트는 PKCE/state·callback·취소·만료·중복·API 경로 제한·쿠키 포함·redirect 거부·refresh 실패를 검사한다. 이 테스트는 실제 Google 로그인과 설치 수용을 대신하지 않는다.
- APP-891 동시 웹↔앱 Google 로그인·위조 state·취소 시 다른 채널 쿠키 보존 회귀를 독립 리뷰했다. 최종 clean 전체 build와 계약 checkpoint는 담당자가 완료 뒤 기록한다.

## 완료 판정

기록과 구현을 구분한다. 실제 Mac·Windows 설치·로그인·회의 소리 캡처, 메뉴 종료 보호, Releases 다운로드·checksum·brew 수용과 운영 배포 검증이 모두 확보되기 전 PRO-55 전체 완료로 처리하지 않는다. 사용자의 질문은 위 표와 연결하고, 새로운 결정이 생기면 해당 spec과 Linear 관계를 함께 갱신한다.
