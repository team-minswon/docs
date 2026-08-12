# PRO-11 Linear GitHub 연동 이슈 생성

> **무엇을 바꾸는가**: 회의에서 나온 할 일을 손으로 옮겨야 한다 → 챗봇이 승인을 받아 이슈를 직접 만든다

- 닿는 곳: ai · server · web
- 계약 변경: 있음 (`/v1/workspaces/{id}/integrations` 조회·authorize·해제와 고정 콜백 `/v1/integrations/{provider}/callback`, `POST /v1/agent-chats/{chatId}/approvals/{approvalId}`, SSE 도구 이벤트 4종, 챗 히스토리의 `role=TOOL`·`toolEvent`, 공유 챗봇 응답의 `pendingApproval`)
- 관련 ADR: server-only-oauth-credentials · workspace-scoped-integrations · profile-scoped-tools · approval-204-is-relay-not-confirmation · tool-approval-and-execution-are-two-records · approval-expires-in-300s-as-rejection · note-profile-external-tools

## 왜 지금

회의에서 나온 할 일을 Linear·GitHub로 옮기려면 사람이 손으로 다시 적어야 한다.
챗봇이 외부 도구를 부르려 해도 그 계정의 자격 증명을 둘 자리가 없다.
도구 루프는 APP-108이 놨지만 게이트가 없어, 쓰기 도구가 승인 없이 그대로 실행된다.
이슈를 만들려 해도 팀·프로젝트를 조회할 도구가 없어 챗봇이 사용자에게 Linear 팀 ID를 되묻는다.

## 시나리오

ADMIN이 설정 다이얼로그 연동 섹션에서 Linear·GitHub를 연결한다. MEMBER는 연결 상태와 연동한 사람만 본다.
회의 중 챗봇에 "이거 이슈로 만들어줘"라고 하면 챗봇이 팀·프로젝트를 스스로 조회해 고르고 쓰기 직전에 승인 카드가 뜬다.
카드에는 도구 이름·요약과 300초 상한 문구가 있고, 승인하면 버튼이 잠긴 채 "확정 대기 중"이 되었다가 실행 결과가 대화에 남는다.
관전자에게는 "승인 대기" 배지만 보이고 버튼이 없다. 만료·권한·회의 종료로 카드가 죽으면 사유가 카드 안에 남는다.

## 흐름

server가 OAuth 왕복을 처리해 워크스페이스별 토큰을 AES-256-GCM으로 저장하고 채팅 요청마다 단기 access token을 `tool_credentials`로 동봉한다.
heymoa-ai의 `_tools` 노드가 tool_call의 `kind`가 write면 **실행 전에** `interrupt()`를 걸고 `approvalId`를 만들어 `tool_approval_request`로 내보낸다.
server relay가 그 이벤트로 `agent_chat_approvals` 행을 등록하고 web으로 passthrough한다. 대기 동안에는 heartbeat가 SSE를 살린다.
입력자가 승인 API를 부르면 server가 행을 PENDING→RESOLVING으로 원자적 claim한 뒤 heymoa-ai에 중계하고, AI가 `Command(resume=…)`로 그래프를 재개한다.
확정과 실행 결과의 단일 출처는 스트림의 `tool_approval_resolved`·`tool_call_result`이고, server가 그것을 `role=TOOL` 메시지로 대화에 tee한다.

## 하는 것

- Linear·GitHub OAuth 연동과 토큰 암호화 보관·refresh (APP-68), 워크스페이스 스코프 재작업 (APP-104)
- 쓰기 도구 승인 게이트와 외부 도구 실행, `meeting` profile (APP-79), `note` profile에도 외부 도구 부착 (APP-291)
- 승인 중계 — 승인 응답 API, 승인 행 등록·확정, TOOL tee, 공유 챗봇 pendingApproval 폴링 (APP-107), approvalId를 13자 TSID로 통일 (APP-137)
- 연동 설정 UI와 ADMIN/MEMBER 분기 (APP-115), OAuth 복귀 처리 (APP-194), 승인 카드 open/submitted/invalidated 세 상태 (APP-114)
- 대상 조회 도구 — `linear.list_teams`·`list_team_options`로 팀·프로젝트를 사용자에게 묻지 않는다 (APP-247)
- 담당자와 우선순위, 라벨, 마감일, 상태 지정과 `linear.update_issue` 신설 (APP-253)

## 안 하는 것

- GitHub 레포 조회 도구 — 빈 조회가 연동자 개인의 레포 이름을 공유 대화 checkpoint에 남기고 GitHub에 "이 워크스페이스의 레포"라는 개념이 없어 조직 소속으로 가를 수 없다. 연동 시 기본 대상을 저장하는 별도 이슈가 제대로 된 답이다.
- 도구가 라벨을 자동으로 합치기 — `labelIds`가 교체 시맨틱이지만 도구가 대신 합치면 채팅으로 라벨을 뗄 수 없어진다. 모델과 docstring에 맡긴다.
- MCP 어댑터 전환 — 전환선(도구 15개·provider 3개)에 안 닿았고, MCP가 `kind`를 안 줘서 승인 게이트가 이름 문자열 매칭으로 퇴화한다.
- provider-side 토큰 revoke와 다중 계정 — 워크스페이스·provider당 연동은 1개다. 도구 카탈로그를 web에 내려주는 API는 APP-125로 남았다.
- 승인 레지스트리의 분산화 — in-process 전제이고, 인스턴스가 둘 이상이 되면 Redis pub/sub으로 바꾼다 (ADR 0021).
- 중계 실패 시 claim 되돌리기 — 전송 결과가 불명확한 실패에서 되돌리면 같은 쓰기 도구가 두 번 실행될 수 있다. 회수는 워치독 몫이다.

## 다 됐다고 판단하는 기준

승인 전 외부 호출이 0회임이 테스트로 고정된다. 쓰기 도구를 부르게 하고 승인 없이 끝낸 뒤 mock 호출 수를 단언한다.
거절과 타임아웃도 `error`가 아니라 `message_end`로 정상 종료하고 대화가 이어진다.
팀 ID를 사용자에게 묻지 않고 "이슈 만들어줘" → 승인 카드 → 생성까지 완주하며, 만들어진 Linear 이슈에 담당자와 우선순위, 라벨, 프로젝트가 실제 필드로 붙는다.
미연동 provider의 도구가 모델에게 보이지 않고, checkpoint 행에 토큰이 남지 않는다.

## 이슈

- APP-68
- APP-79
- APP-104
- APP-107
- APP-114
- APP-115
- APP-137
- APP-188
- APP-194
- APP-247
- APP-253
- APP-291
- APP-320
