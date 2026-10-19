# 운영에서 외부 에이전트 OAuth 를 켜고, 에이전트마다 주소 등록부터 도구 호출까지 이어지는지 확인한다

- 이슈: [APP-932](https://linear.app/minswon/issue/APP-932) — 선행 [APP-889](https://linear.app/minswon/issue/APP-889) · 후속 [APP-933](https://linear.app/minswon/issue/APP-933) · 관련 [APP-885](https://linear.app/minswon/issue/APP-885)·[APP-886](https://linear.app/minswon/issue/APP-886)·[APP-887](https://linear.app/minswon/issue/APP-887)·[APP-888](https://linear.app/minswon/issue/APP-888) · 선례 [APP-921](https://linear.app/minswon/issue/APP-921)(운영 플래그 켜기)
- 프로젝트: [PRO-54 외부 에이전트 연결](../../prd.md) — 「다 됐다고 판단하는 기준 · 2단계」
- 영향받는 서비스: heymoa-server · heymoa-web (web 은 새 코드 없이 승격만 한다)
- 계약 변경: 없음. OAuth 경로·동의 API·연결 목록의 `credentialKind` 는 APP-885~887 이 docs 미러에 이미 넣었다
- 읽은 문서: docs `origin/main @ 0b6938d` · heymoa-server `dev @ 84860654`·`pro-54/외부-에이전트-연결 @ cced0b5c` 의 `.github/workflows/deploy.yml`·`ci.yml`·`deploy/ecs/taskdef.json`·`application.yml`·`AgentOAuthProperties`·`AgentOAuthEndpoints`·`ResolveAgentDelegationHandler` · heymoa-web `dev = main @ 56b9097`·`pro-54/외부-에이전트-연결 @ e1dc273` · Anthropic [Building custom connectors via remote MCP servers](https://support.anthropic.com/en/articles/11503834-building-custom-connectors-via-remote-mcp-servers) · OpenAI [Authentication](https://developers.openai.com/plugins/build/auth)

## 무엇이 문제인가

**OAuth 코드는 두 레포의 프로젝트 브랜치에만 있고, 운영은 그 브랜치를 모른다.** 2026-10-06 git 과 배포 기록에서 확인한 값이다.

| | 프로젝트 브랜치 `pro-54/외부-에이전트-연결` | 운영 |
|---|---|---|
| heymoa-server | `cced0b5c`. dev 보다 3 커밋 앞서고(APP-885·886·887) 9 커밋 뒤처졌다 | `84860654` = dev 끝. `deploy.yml` 마지막 실행(10:32 UTC)의 입력 SHA |
| heymoa-web | `e1dc273`. dev 보다 2 커밋 앞서고(APP-888·889) 1 커밋 뒤처졌다 | `56b9097` = main = dev. Vercel 운영 배포 |

**server 의 OAuth 는 설정 하나로 통째로 켜고 꺼진다.** `agent-oauth.enabled` 기본값은 `false` 이고, 인가 서버 보안 체인·인가 기록 저장소·동의 API·정리 스케줄러 등 OAuth 부품은 모두 `@ConditionalOnBooleanProperty("agent-oauth.enabled")` 로만 등록된다. 꺼져 있으면 `/mcp` 와 나머지 경로는 지금과 같고, OAuth access 토큰(`hmo_`)은 서버가 모르는 토큰이라 401 이다. 개인 토큰(`hm_`)은 켜짐과 상관없이 같은 길로 판정된다(`ResolveAgentDelegationHandler`).

**web 은 운영 server 에 없는 필드를 읽는다.** APP-889 의 연결 목록은 응답의 `credentialKind` 로 「개인 토큰」/「OAuth」 뱃지를 그린다. 이 필드는 APP-886 이 넣었고 server dev 에는 없다(`credentialKind` 를 쓰는 파일이 dev 0 개, pro-54 2 개). web 이 server 보다 먼저 운영에 나가면 기존 개인 토큰 연결의 뱃지가 빈 칸으로 보인다. 이슈 본문의 「전제: web PRO-54 가 먼저 운영에」와 APP-889 spec 「운영 순서」 그림은 web 을 먼저 두었다.

**운영 설정은 커밋된 태스크 정의가 정한다.** `deploy.yml` 은 사람이 SHA 를 넣어 돌리는 `workflow_dispatch` 이고, 그 커밋의 `deploy/ecs/taskdef.json` 에서 이미지만 바꿔 새 리비전을 등록한다. 콘솔에서 고친 태스크 정의는 다음 배포가 덮는다. 이미지는 dev push 마다 `ci.yml` 의 `image` 잡이 그 SHA 태그로 굽는다. 운영 플래그는 이미 이 파일에 있다 — `INVITATION_EMAIL_ENABLED`, APP-921(server#356)이 한 줄로 켠 `ANALYSIS_TWO_PHASE`. 지금 태스크 정의에는 `AGENT_OAUTH_ENABLED` 가 없다.

**web 의 OAuth 안내는 빌드 때 정해진다.** `NEXT_PUBLIC_AGENT_OAUTH_GUIDE` 가 정확히 `enabled` 일 때만 켜지고, `NEXT_PUBLIC_*` 는 빌드에 박힌다. Vercel 운영 환경에 이 값이 없으면 꺼짐이다(값이 있는지는 아직 보지 않았다 — 2단계에서 화면으로 확인한다).

**마이그레이션 3 개가 함께 나간다.** `V20261005_1629`·`V20261006_1156`·`V20261006_1438` 은 테이블을 더하기만 한다. dev 의 최신 마이그레이션(`V20261006_1832`)보다 번호가 낮지만 `spring.flyway.out-of-order: true` 라 적용된다.

**claude.ai 의 돌아갈 주소는 바뀔 수 있다.** Anthropic 도움말은 지금 콜백이 `https://claude.ai/api/mcp/auth_callback` 이고 앞으로 `https://claude.com/api/mcp/auth_callback` 로 바뀔 수 있으니 둘 다 허용하라고 권한다. server 의 허용 호스트 기본값(`AgentOAuthProperties.allowedRedirectHosts`)은 `claude.ai`·`chatgpt.com` 이다. ChatGPT 는 `https://chatgpt.com/connector_platform_oauth_redirect` 를 쓰고, 인가 서버가 발급자 식별 조건을 못 맞추면 `https://chatgpt.com/connector/oauth/{callback_id}` 를 쓴다 — 어느 쪽이든 호스트는 `chatgpt.com` 이다.

## 이렇게 만든다

네 단계로 나눠 배포하고, 단계마다 운영 모습을 확인한 뒤 다음으로 간다. 배포와 push 는 단계마다 사용자 승인을 받고 실행한다.

```mermaid
sequenceDiagram
    participant S as heymoa-server
    participant W as heymoa-web
    participant A as 에이전트(사용자)
    Note over S: 1단계 · PRO-54 dev 반영 · OAuth 꺼진 채 배포
    S->>S: 기준선 — 메타데이터 404 · 개인 토큰 정상 · credentialKind 응답
    Note over W: 2단계 · PRO-54 dev → main · 안내 꺼진 채 Vercel 운영
    W->>S: 목록이 「개인 토큰」 뱃지로 보임
    Note over S: 3단계 · taskdef AGENT_OAUTH_ENABLED=true PR · 배포
    S->>S: 메타데이터 200 · 개인 토큰 계속 정상
    Note over A: 4단계 · Claude Code · Codex · claude.ai · ChatGPT
    A->>S: 주소 등록 → 로그인·동의 → 도구 호출 · 회수 401 · 1시간 뒤 refresh
    Note over W: 이후 APP-933 — 운영 안내 켜기
```

### 1단계 — server PRO-54 를 dev 에 반영하고 OAuth 꺼진 채 배포한다

- server `pro-54/외부-에이전트-연결` 을 `origin/dev` 로 rebase 한다. 시험 fixture `Fixtures.kt` 생성자 인자에서 충돌이 나면 양쪽 인자를 다 남긴다(APP-888 로컬 병합에서 같은 자리가 났다). `./gradlew spotlessCheck build` 전체를 통과시킨다.
- PR(`pro-54/외부-에이전트-연결` → `dev`)을 열고 **Rebase and merge** 로 합친다. PRO 브랜치는 APP 별 커밋을 남기는 규칙이라 squash 하지 않는다(레포 설정에서 rebase merge 가 켜져 있음을 확인했다).
- 배포 직전에 운영 SHA(`84860654` 또는 그 뒤 배포된 값)와 배포할 SHA 사이의 커밋을 다시 본다. PRO-54 의 3 커밋 말고 다른 커밋이 끼어 있으면 목록을 사용자에게 보이고 함께 내보낼지 묻는다.
- 그 SHA 의 이미지가 생긴 뒤 `deploy.yml` 을 그 SHA 로 실행한다.
- 운영 기준선을 확인하고 이 SHA 를 「꺼짐 기준 SHA」로 Linear 에 남긴다.
  - `https://api.heymoa.app/.well-known/oauth-protected-resource/mcp`·`https://api.heymoa.app/.well-known/oauth-authorization-server` 가 404 다.
  - 사용자의 기존 개인 토큰 연결로 `/mcp` 의 `tools/list` 가 온다. 데이터를 읽는 도구는 부르지 않는다.
  - 서버 로그에 마이그레이션 3 개가 적용됐다.

### 2단계 — web PRO-54 를 운영에 내보낸다 (안내 꺼짐)

- web `pro-54/외부-에이전트-연결` 을 `origin/dev` 로 rebase 하고 전체 관문을 통과시킨다 — `pnpm test:run`·`lint`·`typecheck`·`build`·`test:e2e`, 그리고 OAuth 화면 e2e 설정 `playwright.oauth.config.ts`.
- `dev` 를 PRO 브랜치로 fast-forward 해 push 하고, 이어서 `main` 을 `dev` 로 fast-forward 해 push 한다. `main` push 가 Vercel 운영 배포다. web 은 PR 이 없는 레포라 이 순서가 병합 절차다.
- 운영 확인(사용자 로그인 화면)
  - 설정 › 계정 › 외부 에이전트 목록의 기존 연결에 「개인 토큰」 뱃지가 보인다(1단계가 먼저라 빈 칸이 없다).
  - 「새 연결」을 누르면 지금의 개인 토큰 폼이 열린다 — 안내 설정이 운영에서 꺼져 있다는 확인이다.
- `/oauth/authorize`·`/oauth/consent` 화면도 함께 나가지만 server OAuth 가 꺼져 있어 그리로 보내는 곳이 없다. 직접 열면 동의 API 가 없어 「연결 요청을 찾을 수 없습니다」 끝 카드가 뜬다.

### 3단계 — 운영 OAuth 를 켠다

- server dev 에 PR 하나를 연다. `deploy/ecs/taskdef.json` 의 `environment` 에 `AGENT_OAUTH_ENABLED=true` 한 줄을 넣는다(APP-921 과 같은 모양).
- 같은 PR 에서 `AgentOAuthProperties.allowedRedirectHosts` 기본값에 `claude.com` 을 더한다(`claude.ai`·`claude.com`·`chatgpt.com`). Anthropic 이 claude.ai 콜백이 `claude.com` 으로 바뀔 수 있으니 둘 다 허용하라고 권하기 때문이다. Anthropic 소유 도메인이라 그 주소로 코드를 받는 쪽도 claude 뿐이다. 허용 목록 시험이 기본값을 고정하고 있으면 함께 고친다.
- 병합 → 이미지 → `deploy.yml` 로 그 SHA 를 배포한다. 워크플로 요약의 「직전 이미지」 SHA 를 「끄기 SHA」로 Linear 에 남긴다.
- 운영 확인
  - 메타데이터 둘이 200 이고, `resource` 가 `https://api.heymoa.app/mcp`, 인가 서버 `issuer` 가 `https://api.heymoa.app` 이다.
  - 토큰 없는 `/mcp` 가 401 이고 `WWW-Authenticate` 에 `resource_metadata` 가 실린다.
  - 사용자의 개인 토큰 연결로 `tools/list` 가 여전히 온다.

### 4단계 — 에이전트별로 운영에서 확인한다

- 위임은 검증 워크스페이스 `0R1Q3TMN6P4QY` 로 한다. prod 설정 `app.metrics.test-workspace-ids` 의 시험 워크스페이스라 사용자 지표에 섞이지 않는다.
- **Claude Code·Codex CLI** — 사용자 평소 설정을 건드리지 않게 임시 설정 폴더(`CLAUDE_CONFIG_DIR`·`CODEX_HOME`)에서 web 안내 문자열 그대로 등록한다.
  - `claude mcp add --transport http heymoa https://api.heymoa.app/mcp` 뒤 로그인, `codex mcp add heymoa --url https://api.heymoa.app/mcp`.
  - 로그인·동의는 사용자가 운영에 로그인한 브라우저에서 허락한다.
  - 모델은 부르지 않는다. Claude Code 는 `claude mcp list` 의 연결 상태와 연결 목록의 「마지막 사용」 갱신으로, Codex 는 저장한 access 토큰으로 `tools/list` 와 읽기 도구 하나(`list_projects`)를 불러 본다. 토큰은 임시 폴더에만 두고 출력하지 않는다.
- **claude.ai** — 사용자가 커넥터 설정의 「사용자 지정 커넥터 추가」에 `https://api.heymoa.app/mcp` 를 넣고 로그인·동의한 뒤, 대화에서 도구를 부르게 한다. 등록된 클라이언트의 돌아갈 주소 호스트(`claude.ai`/`claude.com`)를 기록한다.
- **ChatGPT** — 개발자 모드를 쓸 수 있는 요금제 계정이 있으면 claude.ai 와 같이 확인하고 그 요금제를 적는다. 없으면 「확인 못 함」과 OpenAI 도움말의 조건을 Linear 에 적는다.
- **회수** — 설정 화면에서 Codex 연결을 회수하고, Codex 토큰의 다음 `/mcp` 호출이 401 이며 Claude Code 연결은 그대로인지 본다.
- **refresh** — 연결하고 1시간(access 토큰 수명)이 넘은 뒤 다시 허락하지 않고 이어지는지 본다. Claude Code 는 `claude mcp list`, Codex 는 가짜 모델 제공자로 `codex exec` 를 띄워 세션 시작의 MCP 연결에서 갱신하게 한다(APP-887 에서 쓴 방법).
- 확인이 끝나면 시험 연결을 모두 회수하고 임시 설정 폴더를 지운다(Claude Code 는 `claude mcp logout` 뒤).

### 끄는 길

- **운영에서 끄기**는 `deploy.yml` 을 「끄기 SHA」로 다시 실행하는 것이다. 배포 워크플로가 안내하는 되돌리기 절차와 같다. 켜기 뒤 dev 에 다른 배포가 있었다면 그 SHA 는 그것까지 되돌리므로, 그때는 `AGENT_OAUTH_ENABLED` 를 `false` 로 바꾸는 PR 을 배포한다.
- **켰다 끈 뒤의 동작은 로컬에서 본다.** 3단계 배포 SHA 로 로컬 compose(일회용 DB)를 켜서 OAuth 연결을 만든 뒤 `AGENT_OAUTH_ENABLED=false` 로 다시 띄운다. 기대하는 모습은 `hmo_` 토큰 401, 개인 토큰 정상, 메타데이터 404, 연결 목록에 OAuth 연결이 「활성」으로 남음이다. 다시 켜면 만료 전 토큰이 다시 통한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 이슈 본문·APP-889 spec 대로 web 먼저 | 운영 server 에 `credentialKind` 가 없어 server 가 나갈 때까지 기존 연결의 종류 뱃지가 빈 칸이다. OAuth 가 꺼진 server 는 동작이 같으므로 server 를 먼저 내면 빈 칸이 생기지 않는다 |
| web 이 `credentialKind` 없이도 버티게 고치기 | 순서만 바꾸면 필요 없는 방어 코드를 더하고 APP-933 에서 다시 지워야 한다 |
| server 반영과 OAuth 켜기를 한 배포로 | 꺼진 상태를 운영에서 한 번도 못 보고, 문제가 나면 PRO-54 코드 탓인지 켜기 탓인지 가를 수 없다. 끄기 SHA 가 PRO-54 이전이 되어 web 목록이 다시 빈 뱃지가 된다 |
| `application.yml` prod 프로필에서 켜기 | 운영 플래그(`INVITATION_EMAIL_ENABLED`·`ANALYSIS_TWO_PHASE`)는 태스크 정의에 모여 있다. 자리가 갈리면 운영에서 무엇이 켜졌는지 한 파일로 못 본다 |
| 콘솔에서 태스크 정의 고치기 | 다음 배포가 `taskdef.json` 으로 덮는다. 켠 시점이 이력에 안 남는다 |
| 운영에서 실제로 껐다 다시 켜 보기 | 배포가 두 번 더 들고 그동안 OAuth 연결이 401 이다. 끄기는 배포 워크플로의 되돌리기 절차 그대로라 운영에서 새로 볼 것이 적고, 켰다 끈 뒤의 동작은 같은 커밋으로 로컬에서 볼 수 있다 |
| web 승격을 따로 이슈로 | web 에 새 코드가 없는 PRO 마무리 절차이고, APP-889 완료 댓글에서 운영 배포를 이 이슈로 넘겼다. 「이슈 하나는 레포 하나」(APP-889 spec)의 예외로 두는 이유다 |
| server PRO 브랜치를 squash 로 합치기 | 레포 레지스트리 규칙상 PRO 브랜치는 rebase merge 로 APP 별 커밋을 남긴다 |
| `claude.com` 은 콜백이 바뀐 것이 보일 때 더하기 | 바뀌는 순간 claude.ai 연결이 모두 등록 거절되고, OAuth 전용 지표가 없어 사용자 제보로만 안다 |
| 허용 호스트를 태스크 정의 환경변수로 덮기 | 허용 정책의 정본이 코드 기본값과 태스크 정의 두 자리로 갈린다. 기본값 하나를 고치면 로컬·시험·운영이 같다 |
| 사용자 평소 Claude Code·Codex 설정으로 확인 | 사용자 설정에 운영 서버 항목과 토큰이 남는다. 임시 설정 폴더는 확인 뒤 지우면 흔적이 없다. 그 대가로 Claude Code·Codex 는 모델 없이 연결·도구 호출까지만 보고, 모델이 도구를 고르는 끝-끝은 claude.ai 에서 본다 |

## 범위 밖

- web 운영 안내 켜기와 꺼짐 갈래 정리 — [APP-933](https://linear.app/minswon/issue/APP-933)
- 개인 토큰 연결 변경 — 그대로 둔다(PRD 「정한 것」 6)
- OAuth 전용 관측 지표(등록·동의·갱신 수) — 지금 코드에 없다. 이번에는 운영 확인과 서버 로그로 본다. 필요해지면 새 이슈로 낸다
- CIMD(클라이언트 메타데이터 문서) — PRO-54 초안 I13, 발행 보류
- APP-889 spec 의 「운영 순서」 그림 — 이 spec 의 순서가 대신한다. 다른 APP 의 spec 은 이 PR 에서 고치지 않는다

## 어떻게 실패하나

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| server rebase 뒤 빌드·시험 실패 | `./gradlew spotlessCheck build` 종료 코드 ≠ 0, PR CI | 배포 전이라 없음 | 고치고 다시 돌린다 |
| 1단계 배포에서 기동·마이그레이션 실패 | `deploy.yml` 의 「Wait for the rollout」 가 `FAILED` | ECS 서킷 브레이커가 직전 리비전으로 되돌린다. 짧은 배포 창 | 로그(`{service_name="heymoa-server"}`)로 원인을 보고 고친 SHA 로 다시 배포 |
| 다른 사람의 dev 변경이 같이 나감 | 배포 직전 `운영 SHA..배포 SHA` 커밋 목록 | 의도하지 않은 변경이 운영에 나간다 | 목록을 보이고 사용자가 정한다. 나간 뒤면 그 변경 담당자와 함께 되돌린다 |
| 2단계 뒤 운영 web 화면 이상 | Vercel 배포 상태, 2단계 운영 확인 | 제품 화면 전체 | Vercel 의 직전 운영 배포로 되돌린다(사용자, Vercel 화면). 이어서 원인을 고친다 |
| 켜기 뒤 개인 토큰 연결이 깨짐(보안 체인 순서 등) | 3단계의 개인 토큰 `tools/list` 확인, 서버 로그 401·500 | 기존 개인 토큰 사용자 전부 | 「끄기 SHA」로 즉시 다시 배포 |
| claude.ai 콜백이 허용 목록 밖 호스트로 바뀜 | claude.ai 연결 화면 오류, 서버 로그의 등록 거절 | claude.ai 연결만 안 된다. `claude.com` 은 3단계에서 미리 허용하므로 그 밖의 호스트일 때만 해당한다 | 허용 호스트 기본값에 그 호스트를 더하는 배포 |
| 자체 등록 상한에 걸림 | 등록 응답 429, 로그 | claude.ai·ChatGPT 는 자기 서버 IP 로 등록해 사용자들이 상한을 나눈다(IP 당 시간 60, 전체 하루 1000). 운영 확인 정도로는 닿지 않는다 | 상한 설정을 올리는 배포 |
| 켠 뒤 끄면 OAuth 연결이 목록에 「활성」으로 남지만 쓸 수 없다 | 로컬 끄기 확인에서 본다 | APP-933 전에는 안내가 꺼져 있어 OAuth 연결은 사실상 시험 연결뿐이다 | 다시 켜면 만료 전 토큰은 살아난다. 오래 꺼 둘 거면 시험 연결을 회수한다 |

**되돌리지 않는 지점은 1단계의 마이그레이션이다.** 테이블 3 개는 옛 SHA 로 되돌려도 남는다. 옛 코드는 그 테이블을 읽지 않아 무해하고, 다시 PRO-54 를 배포해도 이미 적용된 마이그레이션은 다시 돌지 않는다.

**켠 뒤에는 개인 토큰이 만료·회수된 Claude Code 가 OAuth 로그인을 시작한다.** 401 응답의 `resource_metadata` 를 보고 인가 서버를 찾기 때문이다. 동의 화면이 2단계에서 이미 운영에 있으므로 의도한 동작이다 — 이 이슈가 web 을 OAuth 켜기보다 먼저 내보내는 이유다.

**감지의 한계.** OAuth 전용 지표가 없어서, 운영 확인 밖에서 다른 사용자의 동의·갱신이 실패하면 서버 로그의 오류와 사용자 제보로만 안다. APP-933 전에는 안내가 꺼져 있어 일반 사용자가 OAuth 로 들어올 길은 위의 Claude Code 경우뿐이다.

## 열린 질문

- [ ] 사용자가 검증 워크스페이스 `0R1Q3TMN6P4QY` 의 멤버인가 — 4단계 직전에 사용자에게 확인한다. 아니면 위임할 워크스페이스를 정한다
- [ ] ChatGPT 개발자 모드를 쓸 수 있는 요금제 계정이 있는가 — 4단계 직전에 사용자에게 확인한다. 없으면 「확인 못 함」과 조건만 적는다

## 다 됐다고 판단하는 기준

- [ ] 1단계 뒤 운영: 메타데이터 둘이 404, 개인 토큰 `tools/list` 정상, 마이그레이션 3 개 적용. 「꺼짐 기준 SHA」가 Linear 에 적혀 있다
- [ ] 2단계 뒤 운영: 기존 연결에 「개인 토큰」 뱃지가 보이고 「새 연결」은 개인 토큰 폼이다
- [ ] 3단계 뒤 운영: 메타데이터 둘이 200(`resource`·`issuer` 가 `api.heymoa.app`), 토큰 없는 `/mcp` 401 에 `resource_metadata`, 개인 토큰 `tools/list` 정상. 허용 호스트 기본값에 `claude.com` 이 들어 있다. 「끄기 SHA」가 Linear 에 적혀 있다
- [ ] Claude Code·Codex CLI·claude.ai 가 운영에서 주소 등록 → 로그인·동의 → 도구 호출까지 간다
- [ ] ChatGPT 는 확인한 요금제 조건과 결과(또는 「확인 못 함」과 그 조건)가 Linear 에 적혀 있다
- [ ] 운영에서 연결 하나를 회수하면 그 에이전트의 다음 호출이 401 이고 다른 연결은 그대로다
- [ ] 연결하고 1시간이 지난 뒤 다시 허락하지 않고 이어진다
- [ ] 로컬에서 3단계 SHA 로 켰다 끈 뒤 `hmo_` 401·개인 토큰 정상·메타데이터 404 이고, 다시 켜면 이어진다
- [ ] 시험 연결이 모두 회수됐고 임시 설정 폴더가 지워졌다

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-932/운영-외부-에이전트-oauth-켜기와-에이전트별-연결-확인-server)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 제품 결과

운영에서 Claude Code·Codex CLI·[claude.ai](<http://claude.ai>)·ChatGPT 가 HeyMoa MCP 주소만 등록하고, HeyMoa 로그인과 동의를 거쳐 도구를 부른다. 토큰을 복사하지 않는다.

## 왜 필요한가

OAuth 인가 서버(<issue id="646ebbab-db1c-400d-9ba6-1077b61d953e" href="https://linear.app/minswon/issue/APP-885/oauth-인가-서버-골격과-클라이언트-자체-등록-server">APP-885</issue>·886·887)는 server 프로젝트 브랜치 `pro-54/외부-에이전트-연결` 에만 있고, 운영 설정 `agent-oauth.enabled` 는 꺼져 있다. 동의 화면(<issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue>)이 운영에 나가기 전에 켜면, 개인 토큰이 만료된 에이전트가 401 안내를 보고 아직 없는 동의 화면으로 사용자를 데려간다. 그래서 web 이 먼저 나간 뒤 켜야 한다.

## 하는 것

- [ ] server `pro-54/외부-에이전트-연결` 을 dev 로 rebase 해 OAuth 가 꺼진 채 운영에 배포한다. 시험 fixture `Fixtures.kt` 생성자 인자에서 단순 충돌이 난다(양쪽을 다 남긴다, <issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue> 로컬 병합에서 확인)
- [ ] web PRO-54(<issue id="54fe2fb0-8c55-4cd8-b869-09e14def91fc" href="https://linear.app/minswon/issue/APP-888/외부-에이전트-연결-동의-화면-web">APP-888</issue>·889)를 dev·main 으로 올려 안내 설정(`NEXT_PUBLIC_AGENT_OAUTH_GUIDE`)이 꺼진 채 운영에 내보낸다. server 가 먼저다 — web 목록이 읽는 `credentialKind` 가 운영 server 에 없으면 종류 뱃지가 비어 보인다
- [ ] 운영에서 `agent-oauth.enabled` 를 켠다
- [ ] 운영 확인
  * 보호 리소스·인가 서버 메타데이터가 200
  * Claude Code·Codex CLI·[claude.ai](<http://claude.ai>) 가 주소 등록 → 로그인·동의 → 도구 호출까지 간다
  * ChatGPT 는 커스텀 커넥터를 쓸 수 있는 요금제 계정으로 확인하고, 확인한 요금제 조건을 적는다
  * 연결 하나를 회수하면 그 에이전트의 다음 호출이 401 이다
  * access 토큰(1시간)이 끝난 뒤 refresh 로 다시 허락 없이 이어진다

## 안 하는 것

* web 의 OAuth 안내 켜기와 안내 정리 — <issue id="4018f3c0-9121-4c23-aaf6-6d96807329f1" href="https://linear.app/minswon/issue/APP-933/운영-oauth-연결-안내-켜기와-안내-한-갈래로-정리-web">APP-933</issue>
* 개인 토큰 연결 변경 — 그대로 둔다(PRD 「정한 것」 6)

## 완료 기준

- [ ] 운영에서 Claude Code·Codex CLI·[claude.ai](<http://claude.ai>) 가 주소 등록부터 도구 호출까지 간다. ChatGPT 는 확인한 요금제 조건과 결과가 적혀 있다
- [ ] 운영에서 연결 하나를 회수하면 그 에이전트의 다음 호출이 401 이다
- [ ] 문제가 생기면 `agent-oauth.enabled` 를 끄는 것으로 지금 상태(개인 토큰만)로 돌아감을 확인했다

## 의존 관계

* 선행: <issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/%EC%99%B8%EB%B6%80-%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8-%EC%97%B0%EA%B2%B0-%ED%99%94%EB%A9%B4%EC%9D%98-oauth-%EC%97%B0%EA%B2%B0-%EB%AA%A9%EB%A1%9D%EA%B3%BC-%EC%95%88%EB%82%B4-%EC%A0%84%ED%99%98-web">APP-889</issue>
* 후속: <issue id="4018f3c0-9121-4c23-aaf6-6d96807329f1" href="https://linear.app/minswon/issue/APP-933/%EC%9A%B4%EC%98%81-oauth-%EC%97%B0%EA%B2%B0-%EC%95%88%EB%82%B4-%EC%BC%9C%EA%B8%B0%EC%99%80-%EC%95%88%EB%82%B4-%ED%95%9C-%EA%B0%88%EB%9E%98%EB%A1%9C-%EC%A0%95%EB%A6%AC-web">APP-933</issue> (운영 OAuth 연결 안내 켜기와 안내 한 갈래로 정리, web)

## 관련 문서

* PRD: docs `projects/PRO-54-외부-에이전트-연결/prd.md` — 「다 됐다고 판단하는 기준 · 2단계」
* <issue id="9eb8e70f-2764-4b29-8733-4e1e0b0066fe" href="https://linear.app/minswon/issue/APP-889/%EC%99%B8%EB%B6%80-%EC%97%90%EC%9D%B4%EC%A0%84%ED%8A%B8-%EC%97%B0%EA%B2%B0-%ED%99%94%EB%A9%B4%EC%9D%98-oauth-%EC%97%B0%EA%B2%B0-%EB%AA%A9%EB%A1%9D%EA%B3%BC-%EC%95%88%EB%82%B4-%EC%A0%84%ED%99%98-web">APP-889</issue> spec 「운영 순서」: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-889/spec.md`
* spec: docs `projects/PRO-54-외부-에이전트-연결/spec/APP-932/spec.md` (docs#183)
```

### Linear 댓글 원문

#### 댓글 8b7ae42b-6712-4246-a6d7-03019eb27ab8

```json
{
  "id": "8b7ae42b-6712-4246-a6d7-03019eb27ab8",
  "attachments": [],
  "createdAt": "2026-10-07T06:47:20.647Z",
  "updatedAt": "2026-10-07T06:47:20.452Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
⑤ 완료 — PR: server [#357](https://github.com/team-minswon/heymoa-server/pull/357)(PRO-54 dev 반영) · [#358](https://github.com/team-minswon/heymoa-server/pull/358)(켜기) · docs [#183](https://github.com/team-minswon/docs/pull/183)(spec) · [#184](https://github.com/team-minswon/docs/pull/184)(계약 문구) · web dev·main `35c6795`

**된 것**
- **배포 순서**
  1. server 를 OAuth 꺼진 채 배포했습니다. `3fdd53a7`, 태스크 정의 82.
  2. web PRO-54 를 dev·main 으로 올려 Vercel 운영에 냈습니다. `35c6795`, 안내 꺼짐. 기존 연결에 「개인 토큰」 뱃지가 보이는 것까지 화면으로 확인했습니다.
  3. OAuth 를 켰습니다. `18e63d7e`, 태스크 정의 83, `AGENT_OAUTH_ENABLED=true`, 허용 호스트에 `claude.com` 추가.
  - **끄기 SHA = `3fdd53a7c6827efdadf7b3e1de6d42ac12ea8416`**
- **운영 메타데이터 (켜기 뒤)**
  - 보호 리소스 메타데이터에 `authorization_servers: https://api.heymoa.app`·`scopes_supported: mcp:read` 가 생겼습니다.
  - 인가 서버 메타데이터가 401 → 200 이 됐습니다(`issuer` api.heymoa.app, PKCE S256).
  - 토큰 없는 `/mcp` 401 에 `resource_metadata` 가 실립니다.
  - 기존 개인 토큰 연결은 그대로 동작했습니다.
- **에이전트별 운영 확인** (워크스페이스 minswon 팀)

| 에이전트 | 등록·로그인·동의 → 토큰 | 도구 호출 |
|---|---|---|
| Claude Code 2.1.285 | ✅ | 연결(`initialize`)까지 — 모델 없는 임시 설정 |
| Codex CLI 0.160 | ✅ | 연결까지 — 토큰이 키체인에 있어 직접 호출 불가 |
| claude.ai (커스텀 커넥터, DCR) | ✅ Anthropic 서버에서 | ✅ 사용 내역 「연결 확인」「프로젝트 목록」 |
| ChatGPT 데스크톱 앱 (MCP 서버 추가) | ✅ | ✅ 사용 내역 「프로젝트 목록」 |

- **refresh**
  - 연결 1시간 뒤 Claude Code·Codex 가 다시 허락 없이 `grantType=refresh_token` 으로 이어졌습니다.
  - 처음 허락과 같은 인가 기록이라 새 연결이 생기지 않았습니다.
- **회수**
  - 설정 화면에서 Codex 연결을 회수하자, 아직 만료 전이던 access 토큰의 다음 `POST /mcp` 가 401 이었습니다.
  - 그 뒤 MCP 연결도 refresh 도 없었습니다. 같은 시각 Claude Code 는 연결이 유지됐습니다.
- **끄는 길**
  - 켜기 커밋 이미지로 로컬(일회용 DB)에서 켜고 → 끄고 → 다시 켰습니다.
  - 끈 상태는 OAuth 토큰 401, 개인 토큰 200, `authorization_servers` 없음, 인가 서버 메타데이터 401 이었습니다. 운영의 꺼짐 기준선과 같습니다.
  - 다시 켜면 같은 토큰이 다시 통했습니다.
- **정리**
  - 시험 연결은 모두 회수했고, 임시 설정 폴더는 로그아웃 뒤 지웠습니다.
  - server·web·docs 의 병합된 브랜치와 워크트리, 로컬 시험 이미지를 지웠습니다.

**안 된 것**
- **ChatGPT 웹(chatgpt.com)의 커스텀 커넥터는 확인하지 못했습니다.**
  - team.minswon 계정의 웹 설정(「플러그인」)에는 개발자 모드가 없었습니다.
  - 데스크톱 앱의 「플러그인 › 추가 › MCP 서버 추가」로만 연결됐습니다. 이 연결은 OpenAI 서버를 거치지 않고, 사용자 컴퓨터의 Codex 엔진(`codex-mcp-client/0.160.1`)이 붙습니다.
  - 그래서 OpenAI 서버에서 오는 ChatGPT 연결(`chatgpt.com` 콜백)은 운영에서 보지 못했습니다.
- **claude.ai 의 refresh 는 관측하지 못했습니다.** Anthropic 서버는 다음 사용 때 갱신하는 것으로 보입니다.
- **OAuth 전용 관측 지표**는 spec 범위 밖이라 두지 않았습니다. 이번 확인은 서버 로그와 HTTP 지표로 했습니다.

**설계와 달라진 것**
- 순서(server 먼저), 꺼짐 기준선(메타데이터 404 가 아니라 200/401), 운영 배포를 사용자가 누르는 것은 ③ 댓글 그대로입니다.
- 위임 워크스페이스는 검증 워크스페이스(`0R1Q3TMN6P4QY`, 사용자가 멤버 아님)가 아니라 minswon 팀으로 했습니다.
- Codex 는 저장한 토큰으로 도구를 직접 부르려 했지만, 0.160 이 토큰을 키체인에 두어 서버 로그의 연결 기록으로 대신 확인했습니다.
- ChatGPT 는 개발자 모드 커넥터 대신 데스크톱 앱의 MCP 서버 추가로 확인했습니다(위 「안 된 것」).

**APP-933(안내 켜기)에 넘길 관찰**
- 이미 개인 토큰 헤더로 HeyMoa 를 등록한 사용자는 OAuth 항목을 더해도 에이전트가 두 HeyMoa 중 개인 토큰 쪽을 골랐습니다. claude.ai 대화와 ChatGPT 앱 모두 그랬습니다.
- Claude Code 는 `Authorization` 헤더가 있으면 OAuth 로 넘어가지 않습니다(「OAuth fallback is disabled when headers.Authorization is set」).
- 그래서 OAuth 안내에는 「기존 개인 토큰 등록을 먼저 지우라」는 문장이 필요합니다.
```

#### 댓글 11abb97d-ef47-47d1-b1e7-fb69a398784f

```json
{
  "id": "11abb97d-ef47-47d1-b1e7-fb69a398784f",
  "attachments": [],
  "createdAt": "2026-10-06T15:46:56.849Z",
  "updatedAt": "2026-10-06T15:46:56.785Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
③ 1단계(server OAuth 꺼짐 배포) 결과와 설계와 달라진 것 두 가지

**1단계 결과**
- server#357 이 dev 에 들어갔습니다.
  - 병합이 squash 로 되어 dev 에 커밋 하나(`f6e2c796`)로 남았습니다. 같은 트리의 rebase 결과 `3fdd53a7`(APP-885·886·887 커밋 셋)로 dev 를 force push 해 되돌렸습니다. 코드 변화는 없습니다.
  - rebase 중 dev 의 `ConcurrentOAuthFlowTest`(PRO-55) 6개가 실패했습니다. APP-885 가 Google 로그인 콜백의 `returnTo` 를 인코딩하게 바꾼 것과 엇갈렸기 때문이고, 시험 기대값만 맞췄습니다. 전체 시험 2,921개가 통과했습니다.
- 운영 배포 `3fdd53a7` → 태스크 정의 `heymoa-server:82`, 성공. **꺼짐 기준 SHA = `3fdd53a7c6827efdadf7b3e1de6d42ac12ea8416`**, 직전 운영 = `84860654`.
- 운영 기준선
  - 마이그레이션 3개가 적용됐습니다(`out of order`). 배포 뒤 오류 로그는 0줄이고, 경고는 Flyway `outOfOrder` 안내 2줄뿐입니다.
  - 토큰 없는 `/mcp` 는 401(`WWW-Authenticate: Bearer`)입니다.
  - 사용자 개인 토큰 MCP 연결은 「Connected」입니다.

**설계와 달라진 것**
1. **꺼짐 기준선의 메타데이터는 404 가 아닙니다.** spec·plan 은 메타데이터 두 주소가 404 라고 적었는데 틀렸습니다.
   - 보호 리소스 메타데이터(`/.well-known/oauth-protected-resource/mcp`)는 **200** 이지만 `authorization_servers` 가 없습니다. web 쿠키 로그인 체인의 `oauth2ResourceServer { jwt }` 가 붙이는 Spring Security 기본 필터의 응답이고, PRO-54 이전 코드에도 같은 체인이 있습니다. APP-885 의 메타데이터 필터는 OAuth 를 켤 때만 등록됩니다.
   - 인가 서버 메타데이터는 **401** 입니다. 서버에 없는 경로인데, 로그인 안 된 요청은 없는 경로에서도 404 대신 401 을 받습니다.
   - 그래서 켜기 뒤 확인은 「보호 리소스 메타데이터에 `authorization_servers`·`scopes_supported` 가 생기고 인가 서버 메타데이터가 401 → 200」으로 봅니다.
2. **운영 배포는 사용자가 누릅니다.** 결정 5에서는 「승인 후 제가 실행」이었지만, `deploy.yml` 의 「배포는 사람이 누릅니다」에 맞춰 바꿨습니다. 저는 SHA 를 드리고 실행을 지켜본 뒤 확인합니다. 공유 브랜치(dev) force push 도 사용자가 실행했습니다.

다음은 2단계 web PRO-54 dev·main 승격(안내 꺼짐)입니다.
```

#### 댓글 6a8613b7-90da-4dbc-9416-cc6d2fa3539d

```json
{
  "id": "6a8613b7-90da-4dbc-9416-cc6d2fa3539d",
  "attachments": [],
  "createdAt": "2026-10-06T14:23:50.362Z",
  "updatedAt": "2026-10-06T14:23:50.326Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
① 착수 — plan: server `docs/issues/APP-932-enable-agent-oauth-in-prod/plan.md` (spec @ docs `aa26fe5`)

- server `pro-54/외부-에이전트-연결` 을 dev 로 rebase 하고 전체 빌드를 돌리는 것부터 시작합니다. 충돌은 `Fixtures.kt` 하나로 예상합니다.
- 그다음 순서는 PR `[PRO-54]`(Rebase and merge) → OAuth 꺼진 채 배포·기준선 → web PRO-54 dev·main 승격 → 켜기 PR → 운영 OAuth 켜기 → 에이전트별 확인입니다.
- 켜기 PR 은 PRO 병합 뒤 dev 에서 딴 `feat/app-932/enable-agent-oauth-in-prod` 로 엽니다. PRO-48 → APP-921 과 같은 모양입니다.
- 같은 PR 에서 허용 호스트에 `claude.com` 을 더하므로, docs `contracts/server-agent.md` 의 허용 호스트 문구도 docs PR 로 먼저 고칩니다.
- 운영 배포·force push·web push 는 단계마다 승인을 받고 실행합니다.
```

#### 댓글 b6ba220f-b002-4da1-aea3-c13d6651ab99

```json
{
  "id": "b6ba220f-b002-4da1-aea3-c13d6651ab99",
  "attachments": [],
  "createdAt": "2026-10-06T14:13:34.907Z",
  "updatedAt": "2026-10-06T14:13:34.797Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
② 설계 확정 — spec: https://github.com/team-minswon/docs/pull/183 (`projects/PRO-54-외부-에이전트-연결/spec/APP-932/spec.md`)

**정한 것**
- **순서를 바꿨습니다.** server(OAuth 꺼짐) 배포 → web PRO-54 dev·main 승격(안내 꺼짐) → server OAuth 켜기 → 에이전트별 운영 확인 → APP-933 입니다.
  - web 목록이 읽는 `credentialKind` 가 운영 server 에 없어서, web 이 먼저 나가면 기존 연결의 종류 뱃지가 비어 보입니다.
  - OAuth 가 꺼진 server 는 지금과 똑같이 동작하므로 server 를 먼저 냅니다. 이슈 본문 「하는 것」도 이 순서로 고쳤습니다.
- **web 승격은 이 이슈의 한 단계입니다.** web 에는 새 코드가 없고, rebase → 전체 관문 → dev → main 만 합니다.
- **켜기는 server PR 하나입니다.**
  - `deploy/ecs/taskdef.json` 에 `AGENT_OAUTH_ENABLED=true` 를 넣습니다. APP-921 이 `ANALYSIS_TWO_PHASE` 를 켠 방식과 같습니다.
  - 같은 PR 에서 허용 호스트 기본값에 `claude.com` 을 더합니다. Anthropic 도움말이 claude.ai 콜백이 claude.com 으로 바뀔 수 있다고 안내하기 때문입니다.
- **끄기는 켜기 배포의 「직전 이미지」 SHA 를 다시 배포하는 것입니다.**
  - 운영에서는 1단계 직후의 모습을 기준선으로 남깁니다. 메타데이터 404, 개인 토큰 정상입니다.
  - 켰다 끈 뒤의 동작은 로컬 compose 에서 같은 커밋으로 확인합니다.
- **운영 확인은 이렇게 나눕니다.**
  - 위임은 검증 워크스페이스 `0R1Q3TMN6P4QY` 로 합니다.
  - Claude Code·Codex 는 임시 설정 폴더에서 모델 없이 확인합니다.
  - claude.ai·ChatGPT 는 사용자 계정으로 확인합니다.
  - refresh 는 연결하고 1시간 뒤에 봅니다.
  - 배포와 push 는 단계마다 승인을 받고 실행합니다.

**일부러 안 하는 것**
- web 에 `credentialKind` 방어 코드 넣기
- server 반영과 OAuth 켜기를 한 배포로 하기
- `application.yml`·콘솔에서 켜기
- 운영에서 실제로 껐다 켜 보기
- OAuth 전용 관측 지표

**남은 확인 (4단계 직전)**
- 검증 워크스페이스 멤버 여부
- ChatGPT 개발자 모드를 쓸 수 있는 요금제 계정
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-932",
  "uuid": "a463b8bd-a1d9-49a4-a7c3-7b94dc3e9a52",
  "title": "운영 외부 에이전트 OAuth 켜기와 에이전트별 연결 확인 (server)",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-932/운영-외부-에이전트-oauth-켜기와-에이전트별-연결-확인-server",
  "gitBranchName": "feature/app-932-운영-외부-에이전트-oauth-켜기와-에이전트별-연결",
  "createdAt": "2026-10-06T13:07:38.149Z",
  "updatedAt": "2026-10-07T11:06:57.183Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T06:47:22.249Z",
  "startedAt": "2026-10-06T14:13:20.376Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Feature"
  ],
  "attachments": [
    {
      "id": "42db3157-44c8-460b-906a-c825abc485ea",
      "title": "[APP-932] 운영 외부 에이전트 OAuth 켜기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/358"
    },
    {
      "id": "a2a3727e-eaba-4a70-821e-1e714581b53b",
      "title": "외부 에이전트 OAuth 허용 호스트 기본값에 claude.com 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/184"
    },
    {
      "id": "3fc423e9-4f8a-4a22-81c5-ad9b8b7718bd",
      "title": "운영 외부 에이전트 OAuth 켜기와 에이전트별 연결 확인 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/183"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-06T13:07:38.149Z",
      "endedAt": "2026-10-06T14:13:20.376Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T14:13:20.376Z",
      "endedAt": "2026-10-06T14:13:22.920Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T14:13:22.920Z",
      "endedAt": "2026-10-06T14:16:04.862Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T14:16:04.862Z",
      "endedAt": "2026-10-06T14:16:23.070Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-06T14:16:23.070Z",
      "endedAt": "2026-10-06T14:23:48.883Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T14:23:48.883Z",
      "endedAt": "2026-10-06T17:14:15.203Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T17:14:15.203Z",
      "endedAt": "2026-10-06T17:15:49.162Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T17:15:49.162Z",
      "endedAt": "2026-10-07T06:47:22.268Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T06:47:22.268Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-54] 외부 에이전트 연결",
  "projectId": "9c293be4-c07f-45c0-adc9-66ee94e28a77",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-933",
        "title": "운영 OAuth 연결 안내 켜기와 안내 한 갈래로 정리 (web)"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-889",
        "title": "외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 (web)"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-921",
        "title": "회의 뒤 분석 요약 먼저 받기 · 두 요청 · 회의 중 관계 서버 원장 · 승인 지식 변경분 조회 (server)"
      },
      {
        "id": "APP-885",
        "title": "OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)"
      },
      {
        "id": "APP-888",
        "title": "외부 에이전트 연결 동의 화면 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```
