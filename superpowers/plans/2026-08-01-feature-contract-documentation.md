# 기능별 전체 왕복 계약 문서화 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web → Server → Agent → Server → Web 전체 왕복을 사용자 기능 6개로 나누고, 각 기능의 정상 흐름·계약·예제·오류·상태 변화를 그림과 함께 설명한다.

**Architecture:** `develop/MVP1/features/`는 기능별 읽기 계층이다. 필드 정본은 기존 OpenAPI·AsyncAPI, 공통 규칙은 `interfaces/`, 제품 판단은 `pm/`, 실제 동작은 기준 commit 코드에 남겨 복제 정본을 만들지 않는다. 각 기능은 `README.md`에서 전체 흐름을 설명하고 `examples.md`, `errors.md`에서 실행 예제와 실패를 분리한다.

**Tech Stack:** Markdown, Mermaid, OpenAPI 3, AsyncAPI, 저장소 상대 링크 검사 Python 스크립트

## Global Constraints

- 문서는 한국어로 작성하고 기술 용어·식별자는 원문을 유지한다.
- 모든 새 문서 상단에 `갱신일: 2026-08-01`과 근거 기준 commit(`web@87e0834`, `server@bf192cc`, `ai@60ee59a`)을 적는다.
- `openapi3-server.yml`은 생성물 미러이므로 수정하지 않는다.
- 스키마 전체를 복제하지 않고 operation·component 정본을 상대 링크로 연결한다.
- 모든 기능에서 `계약상 흐름 / 현재 구현 / 차이·후속 조치`를 병렬 표기한다.
- 근거 수준은 `구현 확인`, `계약 정의`, `계획`, `불일치`, `확인 불가`로 명시한다.
- 사용자 작업이 있는 dirty worktree를 보존하고 계획에 명시된 파일 외에는 수정하지 않는다.
- 커밋과 push는 사용자가 별도로 요청하기 전까지 실행하지 않는다.
- 기능 하나가 끝날 때마다 Markdown 구조, Mermaid fence, 상대 링크를 검증한다.

---

### Task 1: 기능 문서 랜딩과 인덱스

**Files:**
- Create: `develop/MVP1/features/README.md`
- Create: `develop/MVP1/features/INDEX.md`
- Modify: `develop/MVP1/INDEX.md`

**Interfaces:**
- Consumes: `develop/MVP1/README.md`, `develop/MVP1/interfaces/INDEX.md`, `develop/MVP1/contracts/INDEX.md`
- Produces: 여섯 기능 폴더의 공통 읽기 순서, 근거 표기법, 정본 링크와 INDEX 라우팅

- [ ] **Step 1: 기존 경계와 기준 commit을 재확인한다**

Run:

```bash
rtk sed -n '1,220p' develop/MVP1/README.md
rtk sed -n '1,220p' develop/MVP1/interfaces/INDEX.md
rtk sed -n '1,220p' develop/MVP1/contracts/INDEX.md
```

Expected: public edge, 데이터 소유권, 계약 원본·미러 방향과 세 기준 commit이 현재 설계 스펙과 일치한다.

- [ ] **Step 2: 기능 랜딩을 작성한다**

`features/README.md`에 목적, 전체 Web↔Server↔Agent 개요 Mermaid, 여섯 기능 비교표, `계약/구현/차이` 읽는 법, 근거 수준, 정본 경계를 작성한다. 여섯 기능 비교표에는 진입 API, 내부 통신, 응답 방식(SSE/REST/callback), 주요 영속 상태를 넣는다.

- [ ] **Step 3: INDEX와 상위 라우팅을 작성한다**

`features/INDEX.md`에 `README.md`와 여섯 폴더를 등록하고 “이럴 때 읽는다”를 채운다. `develop/MVP1/INDEX.md`에는 `features/`를 “기능별 전체 왕복 계약·예제·오류”로 한 행 추가한다.

- [ ] **Step 4: 랜딩 구조를 검증한다**

Run:

```bash
rtk rg -n '^#|^##|```mermaid|personal-chat|shared-chat|context-retrieval|read-tools|write-tool-approval|meeting-analysis' develop/MVP1/features/README.md develop/MVP1/features/INDEX.md
rtk git diff --check -- develop/MVP1/features develop/MVP1/INDEX.md
```

Expected: 여섯 기능이 모두 라우팅되고 whitespace 오류가 없다.

---

### Task 2: 개인 Agent 채팅 스펙

**Files:**
- Create: `develop/MVP1/features/personal-chat/README.md`
- Create: `develop/MVP1/features/personal-chat/examples.md`
- Create: `develop/MVP1/features/personal-chat/errors.md`
- Modify: `develop/MVP1/features/INDEX.md`

**Interfaces:**
- Consumes: `createAgentChat`, `getActiveAgentChat`, 개인 메시지 public API, `sendAgentChatMessage`, agent SSE 8종, note/workspace context API
- Produces: 세션 생성부터 `message_end` 저장까지 개인 채팅 전체 왕복 설명

- [ ] **Step 1: 계약 operation과 공통 규칙을 추출한다**

Run:

```bash
rtk rg -n '/v1/agent-chats|operationId: "(createAgentChat|getActiveAgentChat|sendAgentChatMessage)|message_(start|end)|tool_call|error' develop/MVP1/contracts/openapi3-server.yml develop/MVP1/contracts/openapi3-ai.yml develop/MVP1/contracts/asyncapi-web-server.yml
rtk sed -n '1,260p' develop/MVP1/contracts/agent-chat-flow.md
```

Expected: public 세션·메시지 API, internal 메시지 API, SSE 이벤트, 종료 규약의 위치가 확인된다.

- [ ] **Step 2: 전체 흐름과 상태를 작성한다**

`README.md`에 세션 생성/재사용, cookie 인증, 권한 검사, USER tee, 단기 credential 전달, context pull, checkpoint load/save, SSE passthrough, `message_end.content` ASSISTANT tee를 번호로 연결한다. 다음 Mermaid를 각각 하나씩 둔다: 전체 sequence, 세션·스트림 state, 정상/치명 오류 flowchart, Server DB와 Agent checkpoint 소유권.

- [ ] **Step 3: 계약·구현·차이 표를 작성한다**

`chatKind=personal`, `scope=workspace|note`, server→ai 인증 공백, 60초 upstream idle, 종료 이벤트, 빈 `message_end.content`, credential 비영속화를 비교한다. 계약이나 코드 근거가 없는 timeout/status는 `확인 불가`로 표시한다.

- [ ] **Step 4: 정상 예제를 작성한다**

`examples.md`에 세션 생성, 메시지 전송, note scope, workspace scope, `message_start → token → message_end`, 도구 없는 멀티턴 예제를 계약의 실제 path·field·enum으로 작성한다. 토큰·cookie·TSID는 명시적인 가짜 값으로 표시한다.

- [ ] **Step 5: 오류 예제를 작성한다**

`errors.md`에 미인증, 권한 없음, 존재하지 않는 chat, Agent 연결 실패, 60초 무행, SSE `error`, `message_end` 없는 종료, 빈 content, 브라우저 취소를 다룬다. 각 사례에 감지 서비스, Web 표시, USER/ASSISTANT 저장 여부, checkpoint 영향, 재시도 주체를 적는다.

- [ ] **Step 6: 개인 채팅 문서를 검증한다**

Run:

```bash
rtk rg -n '```mermaid|계약상 흐름|현재 구현|차이·후속 조치|확인 불가|message_end|checkpoint|재시도' develop/MVP1/features/personal-chat/*.md
rtk git diff --check -- develop/MVP1/features/personal-chat develop/MVP1/features/INDEX.md
```

Expected: 네 종류의 그림, 병렬 비교, 정상·실패 저장 규칙이 모두 존재한다.

---

### Task 3: 공유 Agent 채팅 스펙

**Files:**
- Create: `develop/MVP1/features/shared-chat/README.md`
- Create: `develop/MVP1/features/shared-chat/examples.md`
- Create: `develop/MVP1/features/shared-chat/errors.md`
- Modify: `develop/MVP1/features/INDEX.md`

**Interfaces:**
- Consumes: 공유 메시지·히스토리 public API, 개인 채팅과 같은 internal SSE, ACTIVE 게이트, 입력 잠금, `chatKind` 계약
- Produces: 입력자와 관전자를 모두 포함한 공유 채팅 전체 왕복 설명

- [ ] **Step 1: 공유 채팅 path와 게이트 근거를 확인한다**

Run:

```bash
rtk rg -n '/v1/notes/\{noteId\}/chat|shared|chatKind|pendingApproval|lock|IN_PROGRESS|meetingStartedBy' develop/MVP1/contracts develop/MVP1/interfaces develop/MVP1/contracts/agent-chat-flow.md
```

Expected: public message/history path, ACTIVE 정의, 입력 잠금, 관전자 polling, `chatKind` 불일치 근거가 확인된다.

- [ ] **Step 2: 입력자·관전자 전체 흐름을 작성한다**

`README.md`에 입력자의 SSE 왕복과 관전자의 history polling을 하나의 sequence diagram에 구분한다. ACTIVE 검증, lock 획득·갱신·해제, note context pull, USER/ASSISTANT/TOOL tee 게이트 차이를 단계별로 설명한다.

- [ ] **Step 3: 상태·오류 시각화를 작성한다**

회의 상태와 입력 잠금 상태를 별도 Mermaid state diagram으로 작성한다. 정상 종료, error, timeout, 승인 대기, 회의 종료가 lock과 저장에 미치는 영향을 flowchart로 연결한다.

- [ ] **Step 4: 계약·구현 차이를 기록한다**

계약의 `chatKind=shared`와 현재 server DTO 미전송으로 Agent가 `personal`을 선택하는 APP-172 결함을 같은 표에 둔다. `scope=note`만으로 공유 profile을 판별할 수 없는 이유와 실제 영향을 적는다.

- [ ] **Step 5: 예제와 오류를 작성한다**

`examples.md`에는 입력자 메시지, 관전자 history polling, lock 표시, 정상 해제를 작성한다. `errors.md`에는 회의 비ACTIVE 409, 동시 입력 충돌, 비멤버, 종료 중 race, stream 단절, `chatKind` 불일치 결과를 작성한다.

- [ ] **Step 6: 공유 채팅 문서를 검증한다**

Run:

```bash
rtk rg -n '입력자|관전자|ACTIVE|lock|chatKind|APP-172|```mermaid|계약상 흐름|현재 구현' develop/MVP1/features/shared-chat/*.md
rtk git diff --check -- develop/MVP1/features/shared-chat develop/MVP1/features/INDEX.md
```

Expected: 두 사용자 역할, 두 상태 축, 알려진 결함과 실제 영향이 빠짐없이 보인다.

---

### Task 4: 컨텍스트 조회 스펙

**Files:**
- Create: `develop/MVP1/features/context-retrieval/README.md`
- Create: `develop/MVP1/features/context-retrieval/examples.md`
- Create: `develop/MVP1/features/context-retrieval/errors.md`
- Modify: `develop/MVP1/features/INDEX.md`

**Interfaces:**
- Consumes: `getInternalNoteContext`, `getInternalWorkspaceNotes`, `X-Internal-Token`, Agent runtime context
- Produces: note/workspace scope별 pull과 checkpoint 비영속화 설명

- [ ] **Step 1: 두 internal 조회 schema를 확인한다**

Run:

```bash
rtk sed -n '50,192p' develop/MVP1/contracts/openapi3-server.yml
rtk rg -n '컨텍스트|context|매 턴|X-Internal-Token|checkpoint' develop/MVP1/interfaces/server-ai.md develop/MVP1/interfaces/common-conventions.md
```

Expected: 두 path의 입력·응답, 인증, 매 턴 pull과 저장 금지 규칙이 확인된다.

- [ ] **Step 2: scope 분기와 데이터 소유권을 작성한다**

`README.md`에 `note`는 전사+요약 전체, `workspace`는 노트 목록+agentic 검색이라는 분기를 flowchart로 작성한다. 매 턴 pull sequence와 Server 원본/Agent 파생 저장 diagram을 추가한다.

- [ ] **Step 3: 병렬 비교와 예제를 작성한다**

진행 중 회의 최신 snapshot, 전사의 checkpoint 비저장, 두 조회의 `X-Internal-Token`, cross-DB query 금지를 비교표로 설명한다. `examples.md`에는 두 GET 요청과 응답, 다음 턴에서 갱신된 note snapshot을 작성한다.

- [ ] **Step 4: 오류를 작성한다**

`errors.md`에 token 누락·불일치, note/workspace 없음, 권한/멤버십 변화, Server timeout, 빈 전사·미완료 요약, 부분 컨텍스트 처리 여부를 계약 근거 수준과 함께 작성한다.

- [ ] **Step 5: 컨텍스트 문서를 검증한다**

Run:

```bash
rtk rg -n 'note|workspace|X-Internal-Token|매 턴|checkpoint|원본|파생|```mermaid|확인 불가' develop/MVP1/features/context-retrieval/*.md
rtk git diff --check -- develop/MVP1/features/context-retrieval develop/MVP1/features/INDEX.md
```

Expected: 두 scope의 차이, 매 턴 최신화, 인증과 비영속화가 설명된다.

---

### Task 5: 조회 도구 실행 스펙

**Files:**
- Create: `develop/MVP1/features/read-tools/README.md`
- Create: `develop/MVP1/features/read-tools/examples.md`
- Create: `develop/MVP1/features/read-tools/errors.md`
- Modify: `develop/MVP1/features/INDEX.md`

**Interfaces:**
- Consumes: 채팅 SSE의 `tool_call_start`, `tool_call_result`, workspace integration credential 규칙
- Produces: 승인 없는 조회 도구의 credential 발급부터 최종 답변까지의 왕복 설명

- [ ] **Step 1: 도구 이벤트와 credential 근거를 확인한다**

Run:

```bash
rtk rg -n 'tool_call_start|tool_call_result|toolCredentials|runtime context|조회|read' develop/MVP1/contracts develop/MVP1/interfaces develop/MVP1/decision
```

Expected: SSE event 필드, 조회 자동 실행, 단기 credential의 요청 스코프 제한이 확인된다.

- [ ] **Step 2: 조회 도구 sequence와 저장 경계를 작성한다**

`README.md`에 Server refresh/access token 처리, Agent runtime context, 외부 API 호출, 두 tool event, 후속 token, `message_end`를 sequence diagram으로 작성한다. credential이 Server에는 장기 원본, Agent에는 요청 중 단기 값이라는 소유권 그림을 추가한다.

- [ ] **Step 3: 예제와 오류를 작성한다**

`examples.md`에 검색 성공, 결과 0건, 여러 결과와 URL 반환 SSE를 작성한다. `errors.md`에 연동 없음, refresh 실패, 외부 401/403/429/5xx, malformed result를 다루고 도구 오류 후 채팅 스트림이 계속되는 계약을 보여준다.

- [ ] **Step 4: 조회 도구 문서를 검증한다**

Run:

```bash
rtk rg -n '승인 없이|tool_call_start|tool_call_result|credential|401|429|스트림.*계속|```mermaid' develop/MVP1/features/read-tools/*.md
rtk git diff --check -- develop/MVP1/features/read-tools develop/MVP1/features/INDEX.md
```

Expected: 승인 흐름과 혼동되지 않고, credential 비밀정보 및 도구 실패 경계가 보인다.

---

### Task 6: 쓰기 도구 승인 스펙

**Files:**
- Create: `develop/MVP1/features/write-tool-approval/README.md`
- Create: `develop/MVP1/features/write-tool-approval/examples.md`
- Create: `develop/MVP1/features/write-tool-approval/errors.md`
- Modify: `develop/MVP1/features/INDEX.md`

**Interfaces:**
- Consumes: public/internal approval API, `tool_approval_request`, `tool_approval_resolved`, `tool_call_result`, LangGraph interrupt
- Produces: 승인 요청·재검증·interrupt 재개·외부 변경·감사 기록의 전체 왕복 설명

- [ ] **Step 1: 승인 계약을 확인한다**

Run:

```bash
rtk rg -n '/approvals/\{approvalId\}|resolveToolApproval|tool_approval_(request|resolved)|approvalId|300초|멤버십|claim' develop/MVP1/contracts develop/MVP1/interfaces
```

Expected: public/internal path, 13자 TSID, 300초 상한, 승인자·멤버십·ACTIVE 재검증이 확인된다.

- [ ] **Step 2: 정상 승인·거절 sequence를 작성한다**

`README.md`에 열린 SSE, interrupt, 승인 카드, 별도 REST 승인, Server 재검증, Agent 즉시 응답, 실제 도구 실행, TOOL tee를 표시한다. 승인과 거절을 같은 그림에서 분기하고, 공유 채팅에서는 ACTIVE+claim transaction과 AI HTTP 호출의 락 밖 실행을 설명한다.

- [ ] **Step 3: 상태와 race를 시각화한다**

`PENDING → APPROVED|REJECTED|EXPIRED|CANCELLED` state diagram과 “승인 직후 회의 종료”, “SSE 단절 후 늦은 승인”, “외부 변경 후 TOOL 기록” flowchart를 작성한다. TOOL tee가 ACTIVE 게이트를 타지 않는 감사 이유를 명시한다.

- [ ] **Step 4: 예제와 오류를 작성한다**

`examples.md`에 승인, 거절, 만료, 공유 채팅 관전자 표시의 REST+SSE 전문을 작성한다. `errors.md`에 관전자 승인 403, 탈퇴 후 승인, 잘못된 approvalId, 이미 종료된 run 404, 중복 승인, downstream 실패, stream 단절을 작성한다.

- [ ] **Step 5: 쓰기 승인 문서를 검증한다**

Run:

```bash
rtk rg -n 'interrupt|300초|13자 TSID|멤버십|ACTIVE|claim|TOOL tee|403|404|```mermaid' develop/MVP1/features/write-tool-approval/*.md
rtk git diff --check -- develop/MVP1/features/write-tool-approval develop/MVP1/features/INDEX.md
```

Expected: 권한 재검증, run 수명, 외부 변경과 감사 기록의 순서가 명확하다.

---

### Task 7: 회의 분석 스펙

**Files:**
- Create: `develop/MVP1/features/meeting-analysis/README.md`
- Create: `develop/MVP1/features/meeting-analysis/examples.md`
- Create: `develop/MVP1/features/meeting-analysis/errors.md`
- Modify: `develop/MVP1/features/INDEX.md`

**Interfaces:**
- Consumes: `createAnalysis`, analysis callback, `analysisId`, callback URL origin 검증, Server watchdog
- Produces: 회의 종료부터 결과 저장까지 `202 + callback` 배치 흐름 설명

- [ ] **Step 1: 분석 양방향 계약을 확인한다**

Run:

```bash
rtk sed -n '1,114p' develop/MVP1/contracts/openapi3-ai.yml
rtk sed -n '1,55p' develop/MVP1/contracts/openapi3-server.yml
rtk sed -n '20,110p' develop/MVP1/interfaces/server-ai.md
```

Expected: dispatch payload, 202, callback payload/status, `X-Internal-Token`, 멱등성과 watchdog 규칙이 확인된다.

- [ ] **Step 2: 분석 lifecycle과 데이터 흐름을 작성한다**

`README.md`에 `analysis_job INSERT(PENDING) → Agent 202 → RUNNING → callback → SUCCEEDED|FAILED` sequence와 state diagram을 작성한다. 전사 push, callback origin 검증, Agent 인메모리 큐, Server DB 원본, markdown 요약 저장을 표시한다.

- [ ] **Step 3: 멱등·재시도·복구를 작성한다**

같은 `analysisId` 재요청, 완료 캐시 hit와 callback 재발송, 중복 callback 무시, 1분 watchdog/10분 timeout, Agent 재시작 유실을 flowchart로 설명한다. `202`가 완료가 아니라 접수임을 시작 부분과 예제에 반복 확인한다.

- [ ] **Step 4: 예제와 오류를 작성한다**

`examples.md`에 최초 접수, 동일 ID 재요청, 성공 callback, 실패 callback을 작성한다. `errors.md`에 callback origin 불일치 400, dispatch 거부, Agent crash, callback token 오류, 중복 callback, 늦은 callback, 운영 base URL 불일치를 작성한다.

- [ ] **Step 5: 분석 문서를 검증한다**

Run:

```bash
rtk rg -n '202|analysisId|callback|X-Internal-Token|origin|멱등|watchdog|1분|10분|```mermaid|확인 불가' develop/MVP1/features/meeting-analysis/*.md
rtk git diff --check -- develop/MVP1/features/meeting-analysis develop/MVP1/features/INDEX.md
```

Expected: 접수와 완료가 분리되고, 양방향 인증·멱등·복구 책임이 보인다.

---

### Task 8: 전체 계약·예제·링크 일관성 검증

**Files:**
- Modify: `develop/MVP1/features/README.md`
- Modify: `develop/MVP1/features/INDEX.md`
- Modify: `develop/MVP1/INDEX.md`
- Modify only if a documented discrepancy satisfies all four required elements: `pm/2-product/open-issues.md`

**Interfaces:**
- Consumes: Tasks 1–7의 20개 기능 문서와 기존 계약 정본
- Produces: 누락 없는 라우팅, 계약과 맞는 예제, 깨지지 않은 링크, 근거가 분리된 최종 문서 세트

- [ ] **Step 1: 파일과 갱신일 완전성을 검사한다**

Run:

```bash
rtk rg --files develop/MVP1/features -g '*.md' | sort
rtk rg -L '갱신일.*2026-08-01' develop/MVP1/features -g '*.md'
```

Expected: root 2개와 기능별 3개씩 총 20개 Markdown이며, 갱신일 누락 출력이 없다.

- [ ] **Step 2: operation·event·status 예제를 정본과 대조한다**

Run:

```bash
rtk rg -n 'POST |GET |event:|HTTP/1.1|status:|operationId' develop/MVP1/features
rtk rg -n '^/|operationId:|summary:|^[[:space:]]+[0-9]{3}:' develop/MVP1/contracts/openapi3-server.yml develop/MVP1/contracts/openapi3-ai.yml
rtk rg -n 'message_start|token|tool_call_start|tool_approval_request|tool_approval_resolved|tool_call_result|message_end|error' develop/MVP1/contracts/asyncapi-web-server.yml
```

Expected: 문서의 path, method, event, status가 계약에 존재하거나 `현재 구현/확인 불가`로 명시된다.

- [ ] **Step 3: Mermaid와 병렬 비교 누락을 검사한다**

Run:

```bash
rtk rg -L '```mermaid' develop/MVP1/features/*/README.md
rtk rg -L '계약상 흐름' develop/MVP1/features/*/README.md
rtk rg -L '현재 구현' develop/MVP1/features/*/README.md
rtk rg -L '차이·후속 조치' develop/MVP1/features/*/README.md
```

Expected: 누락 파일 출력이 없다.

- [ ] **Step 4: 저장소 표준 상대 링크 검사를 실행한다**

Run:

```bash
python3 - <<'PY'
import re, pathlib, urllib.parse
files=[p for p in pathlib.Path('.').rglob('*') if p.suffix in ('.md','.html') and '.git' not in p.parts and ('mirrors' not in p.parts or p.name=='INDEX.md')]
pat=re.compile(r'\[[^\]]*\]\(([^)\s]+)\)'); bad=[]
for f in files:
    for m in pat.finditer(f.read_text()):
        t=m.group(1)
        if t.startswith(('http://','https://','#','mailto:')): continue
        t=urllib.parse.unquote(t.split('#')[0])
        if t and not (f.parent/t).resolve().exists(): bad.append(f'{f}\t{m.group(1)}')
print(f'파일 {len(files)} / 깨진 링크 {len(bad)}')
[print('  ✗',b) for b in bad]
PY
```

Expected: `깨진 링크 0`.

- [ ] **Step 5: 문서 불일치를 네 요소로 분류한다**

새로 발견한 불일치마다 문서 인용, 코드 인용, 영향받는 주체, 구체 수정을 모두 확보한다. 네 요소가 있으면 `pm/2-product/open-issues.md`에 등재하고, 하나라도 없으면 기능 문서에서 `확인 불가` 조사 질문으로 남긴다.

- [ ] **Step 6: 최종 diff를 검토한다**

Run:

```bash
rtk git diff --check -- develop/MVP1/features develop/MVP1/INDEX.md superpowers/specs/2026-08-01-feature-contract-documentation-design.md superpowers/plans/2026-08-01-feature-contract-documentation.md superpowers/INDEX.md
rtk git status --short
rtk git diff --stat
```

Expected: whitespace 오류가 없고, 기존 사용자 변경은 그대로이며, 이 작업의 변경은 설계·계획·features·필요한 INDEX에 한정된다. 커밋과 push는 하지 않는다.
