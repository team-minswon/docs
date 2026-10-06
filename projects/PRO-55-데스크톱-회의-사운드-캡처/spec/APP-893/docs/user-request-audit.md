# 사용자 질문·요청 대조

갱신: 2026-10-06

이 문서는 PRO-55 대화에서 나온 요구를 설계·이슈·실제 증거와 연결한다. Linear가 우선순위와 작업 상태의 정본이며, 이 표의 구현 확인은 완료 선언이 아니다. 설치와 실제 운영 왕복은 실행 증거가 있어야 수용한다.

| 질문·요청 | 반영한 판단과 문서 | 확인한 것과 남은 검증 |
|---|---|---|
| 웹을 재사용하고 앱 업데이트 부담을 줄이기 | PRD·architecture, APP-890 | 운영 HTTPS 웹을 여는 packaged Mac 앱 확인. native 기능 변경에는 앱 업데이트 필요 |
| 기존 노트테이킹 서비스 방식 조사 | 프로젝트 docs/research.md | Granola·Otter·Fireflies·Fathom 공식 설명 조사. 제품 내부 구현 실측과 구분 |
| Mac·Windows 사운드 캡처 | APP-892·896, QA | 두 입력·PCM·권한 경계 테스트. 실제 두 OS와 Zoom/Webex 상대방 소리 검증 남음 |
| Zoom·Webex 등 native 기능 | architecture·contract | OS 시스템 소리 캡처 채택. 특정 앱 선택·통화 제어·자동 녹음은 capability로 분리 |
| Apple 개발자 없이 설치·실행 가능한지 | rollout·research, APP-895 | unsigned 베타와 Developer ID 서명·공증 배포 구분. 공개 다운로드·checksum·현재 Mac 설치를 확인했으며, 새 사용자 Gatekeeper 수용과 다른 OS 검증은 남음 |
| 일반 다운로드·brew·GitHub 배포 | rollout, APP-895 | 베타 Releases 파일·URL·SHA256SUMS와 자체 cask 게시, brew tap/info/fetch 검증 완료. 현재 녹음 중 앱을 교체하는 brew install은 실행하지 않음 |
| Electron 인증을 따로 처리해야 하는지 | [APP-891](../../APP-891/spec.md)·[APP-893](../spec.md) | 시스템 브라우저 + 서버 중개 + PKCE·state·일회용 코드. Mac ARM 실제 로그인·앱 복귀 확인. Windows와 외부 연결 수용은 별도 |
| Google Cloud OAuth 변경 가능 여부 | APP-891·893 spec | 기존 서버 HTTPS callback·기본 scopes 재사용. client secret은 서버만 보유. 현재 설정 수정 불필요 |
| AWS SSO·Secrets 확인 | APP-891 조사 | 계정·secret metadata와 필수 키 존재·Google client 일치만 확인. 값 출력·교체 없음 |
| Vercel plugin 설치·로그인 확인 | [APP-890](../../APP-890/spec.md)·[APP-893](../spec.md)·[출시 근거](../../../docs/rollout.md) | 연결·설정 확인, installer exact pin·frozen install 검증. 최신 운영 배포·설치 근거는 QA 문서에서 확인 |
| 웹·Electron 최적화 | APP-890·893·897 | 웹 빌드 크기·trace에서 Electron 혼입 없음 확인. local PCM queue·음량 빈도 제한. 신규 변경 후 재측정 필요 |
| 앱 아이콘·여백·macOS 형태 | [APP-895](../../APP-895/spec.md)·[QA](../../../docs/qa.md) | ICNS/ICO·template 생성, 설치 hash·재실행 확인. 파일 시안과 실제 Dock glyph 관찰은 구분 |
| docs projects/PRD/spec 작성 | PRD·docs·spec/APP-N | 프로젝트 PRD·설계·이슈 spec·QA를 docs PR170으로 main에 병합. 이후 변경은 전용 작업 트리에서 검증 후 반영 |
| project branch와 worktree | APP-890~897 | PRO 기반 APP branch·별도 code/docs worktree 사용 |
| Linear In Progress/Todo·우선순위·blocking | Linear PRO-55 | 기존 관계를 API로 다시 확인. High 핵심 인증·캡처·통합·수용, Medium 메뉴·배포·공통 타입. 신규 APP-897은 관련 관계로 연결 |
| 독립·적대적 리뷰 | APP-896 및 각 spec | 외부 main frame 탐색·pnpm 설치·동시 OAuth·영상 노출 문제 발견 및 수정. 최종 통합 diff 독립 리뷰 완료. 실제 Windows·Intel Mac 수용은 남음 |
| 인증 흐름 시각화 | APP-893 설계와 대화 diagram | 시스템 브라우저→서버→앱 코드 교환 설명. prerelease 복귀 scheme은 공식 권고에 따라 app.heymoa로 보강 |
| 억지 분리 없는 모노레포 개선·Orval | APP-897 | 양쪽 중복 bridge DTO만 type-only package로 분리. Orval은 실제 Electron 소비자 없고 웹 fetcher·React Query 결합으로 유지 |
| proper 인증 자료 검색·적용 | APP-891·893 | RFC 8252·9700, Google OAuth 정책·server guide, Electron session 문서 확인. state/PKCE·쿠키 채널·역순 도메인 scheme에 반영 |
| moa contracts 갱신 규칙 | [계약 갱신 규칙](../../../../../contracts/README.md)·[APP-903](../../APP-903/spec.md) | 서버 code→clean OpenAPI→docs mirror→web internal 제외 mirror→Orval. 최초 인증 소비자 동기화 완료, 후속 유입 제한 계약은 서버 PR349·docs PR169와 웹 생성물에 반영 완료 |
| MCP 충돌 | APP-891·893 운영 경계 검토 | /mcp 별도 Order(2) Bearer 체인, 쿠키 체인 Order(3)와 분리 확인. MCP 코드 diff 없음. 현재 server base에 agent OAuth metadata/authorize/token/register가 없어 그 기능 검증을 주장하지 않음 |
| 첫 방문 refresh 예외·Grafana 확인 | [APP-901](https://linear.app/minswon/issue/APP-901)·[APP-902](https://linear.app/minswon/issue/APP-902)·[QA](../../../docs/qa.md) | 익명 session probe와 보호 API의 401을 구분한다. 쿠키 없는 synthetic refresh의 MISSING_TOKEN 관측은 과거 모든 실패의 원인이나 실제 사용자 오류율을 입증하지 않는다 |
| 서버·웹 테스트가 유의미한지, 시간 처리와 임시 코드 검토 | [서버 테스트 감사](../../APP-891/test-audit.md)·[앱 테스트 감사](test-quality-audit.md) | 독립 PKCE 벡터·동시 DB 교환·쿠키 채널과 취소/만료를 검증한다. 실제 OS와 운영 Google 수용을 mock 테스트로 대체하지 않는다 |
| workspace 모든 노트·할 일 버튼 지연, agent 제목 아래 빈 공간 | [APP-899](../../APP-899/spec.md)·[APP-908](../../APP-908/spec.md) | 화면 이동·레이아웃 검증과 표시 개선을 기록했다. 빈 workspace 확인을 많은 데이터의 지연 측정으로 확대하지 않는다 |
| desktop 로그아웃 시 버튼 버벅임·캐시 처리 | [APP-905](../../APP-905/spec.md) | 전환 상태와 실패 복구를 정리하고 회귀를 검증했다. 임의 새로고침·전체 캐시 폐기를 추가하지 않는다 |
| 타임라인 근거 펼침 motion·공간 후 텍스트, 글꼴·색·녹음 중지 | [APP-907](../../APP-907/spec.md)·[APP-908](../../APP-908/spec.md)·[APP-906](https://linear.app/minswon/issue/APP-906) | 웹·팝오버의 단계적 펼침과 reduced motion, 주황 계열·글꼴·중지 표현을 맞춘다. APP-906은 이슈에 연결하고 공통 동작·검증은 해당 UI spec과 QA에 기록했다 |
| 자동 최신 추종·아래 화살표·탭 첫 진입 위치 | [APP-911](../../APP-911/spec.md)·[APP-912](../../APP-912/spec.md) | 진입 시 최신, 위로 읽을 때 위치 유지, 화살표로 추종 복귀. 빈 초기 snapshot 뒤 첫 항목과 노트 재방문 회귀도 검증 |
| 회의 중 메뉴바 실시간 타임라인·와이어프레임 | [APP-907](../../APP-907/spec.md) | 운영 웹 optional reporter와 native 팝오버를 연결한다. 실제 회의 데이터 수용과 단순 설치·fixture 검증은 구분 |
| desktop 웹과 운영 웹 버전 동일 여부·Vercel desktop 빌드 제외 | [책임 경계](../../../docs/architecture.md)·[출시](../../../docs/rollout.md) | packaged 앱은 운영 HTTPS 웹을 연다. 열린 문서는 재탐색 전 이전 번들일 수 있다. Vercel 웹 빌드와 수동 native Actions는 별개 |
| heymoa-web local squash, dev/main push, desktop만 Actions | [APP-895](../../APP-895/spec.md)·[출시](../../../docs/rollout.md) | 기능별 로컬 squash 후 dev/main push와 Vercel 자동 배포. 원격 작업 브랜치·웹 PR 없이 desktop 수동 artifact workflow 사용 |
| Homebrew tap 빈 이유·간결한 사용법·게시 계정 | [APP-895](../../APP-895/spec.md)·[출시](../../../docs/rollout.md) | team-minswon/homebrew-tap에 간결한 README·cask를 게시했다. 베타 Release는 minswon-official 브라우저 계정으로 게시하고 파일·SHA·brew fetch를 확인했다. alstn113 Release 금지 |
| 중복 HeyMoa·Audio·Electron 표시 정리 | [APP-895](../../APP-895/spec.md)·[QA](../../../docs/qa.md) | shipping 앱·개발 Electron·QA fixture·LaunchServices 기록을 구분한다. 설치와 재실행 증거만으로 모든 잔여 앱 제거를 완료했다고 판정하지 않는다 |
| 로그인 링크를 다른 브라우저에 복사·Google 로딩 잔류 | [APP-891](../../APP-891/spec.md)·[APP-893](../spec.md)·[QA](../../../docs/qa.md) | 시작 ticket 1회 소비와 OAuth 요청 쿠키 때문에 진행 중 URL 이관은 재시도 경로가 아니다. Mac 로그인 성공은 확인했으나 과거 spinner의 단일 원인은 확정하지 않았다 |
| 로그인 시작 DB 누적 위험·RDS 직접 조치 필요 여부 | [APP-903](../../APP-903/spec.md) | 저장 전 공유 유입 제한·bounded SKIP LOCKED 정리·관측을 구현·검증. 실제 악용·DB 증가 실측이나 운영 데이터 삭제를 주장하지 않는다 |
| 전사 조회 지연·Next.js·부분 조회·서버 미리 조립 | [APP-909](../../APP-909/spec.md)·[APP-910](../../APP-910/spec.md) | 잠정 갱신의 확정 목록 반복 렌더를 줄였다. 첫 조회 지연은 미실측. 이미 발화로 저장하므로 새 전체 조립 계층 대신 조회·응답·렌더 비용부터 분리 |
| 설치 첫 실행 권한 안내 | [APP-913](../../APP-913/spec.md) | native 로컬 온보딩·권한 상태 조회·OS별 설정 안내와 완료 저장을 구현하고 현재 설치 앱 화면을 확인했다. 기존 Mac 마이크 권한이 승인된 환경의 관찰이며 신규 OS 승인·Windows 권한 수용은 별도 |
| Playwright 검증과 로그인 세션 설명 | [실제 사용 검증과 마감 조건](../../../docs/qa.md#실제-사용-검증과-남은-마감-조건) | CUA Playwright로 브라우저별 계정 메뉴·로그인 화면을 대조했다. 인앱 preview 로그인과 Chrome 운영 로그인은 확인했지만 지정 운영검증 노트의 스모크는 미실행이다. ‘세션 없음’을 전체 로그인 상태로 일반화한 설명을 정정했다 |
| 남은 이슈를 Done으로 마무리 | [실제 사용 검증과 마감 조건](../../../docs/qa.md#실제-사용-검증과-남은-마감-조건) | 설치 앱의 중지된 테스트 노트에서 전사·정보·타임라인 표시를 추가 확인했다. 입력별 PCM, 외부 연동, 종료 보호, 지속 성능, 실제 Windows 수용과 운영 전사 측정은 각 이슈의 합격 증거를 확보한 뒤 닫는다 |

## 확인한 증거

- APP-890 web PRO squash `50a4c5896cf8b01514da1478b8e5e338e206aed5`, docs PRO `b603361b4538c0d808a41aabe53a01d6a6db23f2`.
- APP-890 웹 2,018 tests·lint/typecheck/build·Playwright 81 tests. 로컬 Node experimental webstorage 옵션 영향은 실제 운영 Node와 구분해 기록했다.
- APP-893 현재 desktop 테스트는 PKCE/state·callback·취소·만료·중복·API 경로 제한·쿠키 포함·redirect 거부·refresh 실패를 검사한다. 이 테스트는 실제 Google 로그인과 설치 수용을 대신하지 않는다.
- APP-891 동시 웹↔앱 Google 로그인·위조 state·취소 시 다른 채널 쿠키 보존 회귀를 독립 리뷰했다. 최종 전체 build와 계약 검사 결과는 최신 QA 절에 기록했다.

## 완료 판정

기록과 구현을 구분한다. 2026-10-06 사용자가 Windows 실기기 검증 취소와 완료한 작업 중심의 마감을 요청하여 기존 전체 OS 수용 조건을 변경했다. 프로젝트는 확보한 구현·배포·검증 범위로 완료하고, 실제 Windows 수용 취소 및 다른 미실행·미측정 항목은 [프로젝트 마감 범위](../../../docs/qa.md#프로젝트-마감-범위-확정)에 보존한다. 미실행 검증을 통과한 것으로 바꾸지 않는다.

외부 초안 대조 보고서 `pro-55-linear-preview-audit.md`의 초기 미배포·미로그인 설명은 당시 source에 대한 기록이다. 현재 배포·설치 기준은 [QA](../../../docs/qa.md)의 최신 통합 절이 소유한다. 초기 초안의 미체크 항목이나 CI 성공만으로 Linear 완료 여부를 결정하지 않는다.


## 2026-10-06 최종 공개·운영 확인

공개 베타와 tap 설치 경로는 [APP-895 checkpoint](../../APP-895/spec.md)에 갱신했다. 운영 웹은 `2e14edb`, 배포된 native 앱은 `497c8d9`이다. 서버 PR349/contract PR169와 운영 task revision79 배포가 완료됐다. 저장 전 제한 검증에서 start 10회 성공·11번째 429/Retry-After를 확인했고, 이후 운영 정리 로그에서 생성된 10행 삭제·backlog0·실패0을 관찰했다. 이 제한된 관찰을 전체 운영 DB 규모나 다른 WAF의 부재 증거로 확대하지 않는다. 실제 미검증 OS·입력·성능 항목은 Linear In Progress에 남긴다.
