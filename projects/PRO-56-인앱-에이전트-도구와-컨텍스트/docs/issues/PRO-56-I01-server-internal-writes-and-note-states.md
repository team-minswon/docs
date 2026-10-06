---
draftId: PRO-56-I01
title: 에이전트 쓰기용 내부 경로와 턴 노트 상태
repository: heymoa-server
dependsOn: []
---

# PRO-56-I01 — 에이전트 쓰기용 내부 경로와 턴 노트 상태

## 배경

앱 안 에이전트가 heymoa 데이터를 바꿀 길이 없다. 검토 항목·할 일·화자 지정·회의 생성 서비스는 모두 있지만 공개 API(`/v1/...`)로만 열려 있다. `/internal/v1`의 쓰기는 분석 결과 적용과 분석 callback뿐이다. 채팅 lane 계약(`contracts/agent-chat-flow.md` §3)도 「ai → server HTTP는 없다」고 정해 두었다.

에이전트는 노트가 지금 어떤 단계인지도 모른다. 턴 요청에는 `noteIds`·`projectIds`만 실린다. 회의 진행 상태는 ai가 노트 문맥을 읽을 때 따라오지만, 분석·검토 흐름 상태는 공개 API(`/v1/notes/{noteId}/analyses/flow`)에만 있다.

이 작업이 끝나면 ai는 승인받은 쓰기를 요청자 이름으로 server에 보낼 수 있다. server는 화면 편집과 같은 서비스로 판정한다. 턴 요청에는 턴을 시작할 때 찍은 노트 상태가 실린다.

```mermaid
flowchart LR
    AI["heymoa-ai"] ==>|"내부 쓰기<br/>requestedBy · 쓰기 키"| CTRL["내부 컨트롤러<br/>모양만 바꿈"]
    CTRL --> SVC["기존 서비스<br/>권한 · 잠금 · 상태 · 버전 검사"]
    MCP["MCP 쓰기<br/>PRO-54 후속"] -.-> SVC
    TURN["턴 시작"] --> SNAP["USER 행에 노트 상태 저장"]
    SNAP --> REQ["시작 · 재개 요청에 같은 값"]
```

## 하는 것

- [ ] **계약 정본을 먼저 고친다.** `agent-chat-flow.md` §3 경계 규칙과 시퀀스, `openapi3-ai.yml`의 턴·재개 요청 노트 상태, `openapi3-server.yml`의 내부 쓰기 경로. 미러가 구현보다 먼저 docs `main`에 들어간다
- [ ] **턴 노트 상태**: `SendAgentChatMessageService`가 턴을 만들 때 범위 노트마다 회의 진행 상태(`meetingStatus`)와 분석 흐름 상태(`ReadMeetingAnalysisFlowHandler`가 판정하는 값)를 찍어, USER 행에 범위(`scope`)와 함께 저장한다. `DispatchAgentChatHandler`의 시작 요청과 `ToolApprovalResolutionHandler`의 재개 요청은 이 저장값을 싣는다. 재개 때 다시 판정하지 않는다
- [ ] **내부 쓰기 경로**: 아래 서비스를 `requestedBy` 사용자로 부르는 내부 컨트롤러를 각 모듈에 둔다. 판정은 서비스가 하고 컨트롤러는 모양만 바꾼다

  | 행동 | 부르는 서비스 |
  |---|---|
  | 검토 항목 수정 | `UpdateMeetingReviewItemService` |
  | 할 일 생성·수정 | `CreateProjectTaskService` · `UpdateProjectTaskService` |
  | 화자 지정(구간·라벨) | `AssignSegmentSpeakerService` · `AssignNoteSpeakerService` |
  | 회의 생성 | `CreateNoteService` |
  | 회의 결과 메일 | 아래 메일 경로 |

- [ ] **같은 요청은 한 번만**: ai가 싣는 쓰기 키가 같으면 두 번째 요청은 반영하지 않고 첫 결과를 돌려준다
- [ ] **회의 결과 메일**: 초대 전용 `SendInvitationEmailHandler`·`SesInvitationEmailSender`를 메일 종류를 받는 발송기로 일반화한다. 새 outbox 이벤트로 `heymoa-outbound` 큐를 탄다. 수신자는 워크스페이스 멤버와 그 회의 참석자만 받고, 범위 밖 주소가 하나라도 섞이면 전부 거절한다. 발신은 `no-reply@heymoa.app`, 회신 주소는 요청자다. 초대 메일처럼 발송 한도를 둔다
- [ ] **지표**: 메일 종류별 발송 성공·실패, 내부 쓰기 결과(성공·거절 코드별)

## 안 하는 것

- 채팅 쓰기 도구와 상황 블록 — PRO-56-I02, PRO-56-I04
- 승인 뒤 화면 갱신 — PRO-56-I03
- MCP 쓰기 도구 — PRO-54의 후속이다. 여기서는 판정을 서비스에 두어 재사용할 수 있게만 한다
- 검토 확정(`POST /v1/notes/{noteId}/approval`)의 내부 경로 — 에이전트는 확정하지 않는다
- 개인 메일 계정 발송과 바깥 주소 발송
- 회의 생성 때 녹음 세션을 만드는 것 — 노트까지만 만든다

## 완료 기준

- [ ] 계약 미러 커밋이 구현 PR보다 먼저 docs `main`에 있고, PR 본문에 그 SHA를 적는다
- [ ] API 테스트: 멤버가 아닌 요청자, 확정된 검토, 낡은 `expectedRevision`, 범위 밖 메일 수신자가 각각 공개 API와 같은 오류 코드로 거절된다
- [ ] API 테스트: 같은 쓰기 키로 두 번 보내면 변경 이력과 outbox 이벤트가 하나씩만 생긴다
- [ ] 승인 대기 중에 분석 흐름 상태가 바뀌어도 재개 요청의 노트 상태는 턴 시작 때 값과 같다
- [ ] 노트 상태 필드를 모르는 지금의 ai와 함께 돌아도 채팅 턴과 승인 재개가 지금처럼 끝난다
- [ ] 메일 DLQ를 다시 흘려도 발송 기록이 있는 메일은 다시 나가지 않는다

## 관련 문서

- PRD: `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
- 프로젝트 문서: [`architecture.md`](../architecture.md), [`contract.md`](../contract.md), [`security.md`](../security.md), [`observability.md`](../observability.md)

## 위험과 열린 질문

- 쓰기 키를 어디에 기록할지(새 표인지, 승인 행인지) spec에서 정한다
- 노트 상태를 USER 행의 `scope` 항목에 붙일지, 칸을 따로 둘지 spec에서 정한다
- 게스트 참석자가 받을 메일의 범위를 spec에서 정한다
- 계약 원칙(§3)을 바꾸는 일이라 docs 검토 PR에서 server 담당의 동의가 먼저 필요하다
