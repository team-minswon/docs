# 아키텍처 변경 제안

- 관련 정본: [`architecture/system-architecture/`](../../../architecture/system-architecture/README.md), [`architecture/application-architecture/`](../../../architecture/application-architecture/README.md), [`contracts/agent-chat-flow.md`](../../../contracts/agent-chat-flow.md)
- 영향받는 서비스: `heymoa-server`, `heymoa-ai`, `heymoa-web`

이 문서는 두 가지 질문에 답한다. 첫째, 앱 안 에이전트가 heymoa 데이터를 바꿀 때 어느 서비스가 무엇을 책임지는가. 둘째, `heymoa-ai`의 채팅 agent 안에서 도구·컨텍스트·지시문을 누가 정하는가.

## 현재 책임

```mermaid
flowchart LR
    WEB["heymoa-web<br/>채팅 패널 · 승인 카드"] -->|"질문 · 승인"| SERVER["heymoa-server<br/>턴 중계 · 승인 행 저장"]
    SERVER -->|"턴 · 재개 요청"| AI["heymoa-ai<br/>LangGraph 채팅 agent"]
    AI -->|"읽기만"| SERVER
    AI -->|"승인 뒤 쓰기"| EXT["Linear · GitHub API"]
    WEB -.->|"검토 · 할 일 · 화자 · 회의 편집<br/>사람이 화면에서 직접"| SERVER
```

에이전트의 쓰기는 외부 도구로만 나간다. heymoa 안의 변경은 사람이 화면에서 공개 API(`/v1/...`)로만 한다. `/internal/v1`에 있는 쓰기는 분석 결과 적용과 분석 callback뿐이다.

ai 안에서는 profile 하나가 세 가지를 함께 정한다.

| profile이 정하는 것 | 현재 |
|---|---|
| 지시문 | `chat/note` · `chat/project` · `chat/workspace` 세 벌이 대부분 겹친다 |
| 턴 앞 컨텍스트 | 지도(`TurnMap`) 하나이고, 노트 상태를 모른다 |
| 도구 | explorer 순서와 provider 목록. 세 profile이 같은 목록을 쓴다 |

profile은 턴 요청의 `noteIds` · `projectIds`가 있는지 없는지로만 고른다. 그래서 고를 수 있는 profile이 셋을 넘지 못한다.

## 바뀐 책임

```mermaid
flowchart LR
    WEB["heymoa-web<br/>승인 카드 · 승인 뒤 화면 갱신"] -->|"질문 · 승인"| SERVER["heymoa-server<br/>턴 중계 · 노트 상태 스냅샷"]
    SERVER -->|"턴 · 재개 요청<br/>+ 노트 상태"| AI["heymoa-ai<br/>heymoa provider"]
    AI ==>|"승인 뒤 쓰기<br/>요청자 이름으로"| WRITE["heymoa-server<br/>쓰기 서비스"]
    WRITE -->|"권한 없음 · 확정됨 · 버전 충돌"| AI
    AI -->|"승인 뒤 쓰기"| EXT["Linear · GitHub API"]
    MCP["외부 에이전트 MCP<br/>PRO-54 후속"] -.->|"나중에 같은 서비스를 재사용"| WRITE
```

굵은 화살표가 새로 생기는 경로다. 판정(권한·잠금·버전·검토 상태)은 server의 쓰기 서비스 한 곳에서 한다. ai는 판정하지 않고, 거절을 우리 말로 바꿔 모델에게 돌려줄 뿐이다.

### ai 안의 세 층

```mermaid
flowchart TB
    SNAP["턴 시작 때 찍은 노트 상태"] --> PICK{"profile 고르기"}
    PICK --> CTX["컨텍스트 층<br/>상황 블록 + 상태별 보조 블록"]
    PICK --> INS["지시 층<br/>기본 지시문 + 상태별 안내 절"]
    PICK --> STR["모델 강도"]
    TOOLS["도구 층<br/>매 턴 같은 카탈로그"]
    CTX --> ORC["오케스트레이터"]
    INS --> ORC
    STR --> ORC
    TOOLS --> ORC
    ORC --> HP["heymoa provider<br/>검토 · 할 일 · 화자 · 회의 · 메일"]
    ORC --> LP["linear · github provider"]
```

profile은 도구를 갖지 않는다. 컨텍스트 블록, 안내 절, 모델 강도만 고른다.

| 층 | 무엇을 싣나 | 상태에 따라 바뀌나 |
|---|---|---|
| 도구 | 읽기 탐색 agent, `heymoa` provider, 외부 provider. 막는 것은 연동 키 유무와 server 판정뿐이다 | 바뀌지 않는다 |
| 컨텍스트 | 상황 블록(요청자, 시각, 범위 노트와 그 상태)과 지금의 지도. 여기에 상태별 보조 블록을 하나 더한다 | 바뀐다 |
| 지시 | 기본 지시문 한 벌과 상태별 안내 절 | 바뀐다 |

### profile을 고르는 순서

| 순서 | profile | 조건 | 보조 블록 |
|---|---|---|---|
| 1 | 회의 중 | 범위에 회의 진행 중이거나 일시정지된 노트가 있다 | 최근 전사 몇 줄 |
| 2 | 검토 | 범위에 검토 가능한 노트가 있다 | 검토 요약, 이름 없는 화자 수, 담당·기한이 빈 할 일 수 |
| 3 | 노트 | 그 밖의 노트가 있다 | 없음 |
| 4 | 프로젝트 | 프로젝트만 있다 | 없음 |
| 5 | 워크스페이스 | 둘 다 없다 | 없음 |

보조 블록은 정책 파일에 선언한다. 블록을 하나 더할 때 그래프 코드를 고치지 않는다.

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| heymoa 데이터 변경의 판정 | `heymoa-server` 쓰기 서비스 | 화면 편집과 같은 서비스를 거친다. 권한·잠금·버전 검사를 내부 경로용으로 따로 만들지 않는다 |
| 쓰기 서비스의 재사용 | `heymoa-server` | 채팅 전용 컨트롤러에 판정을 두지 않는다. MCP가 같은 서비스를 부를 수 있어야 한다 |
| 승인 | 대화 소유자 | 쓰기는 승인 카드를 지난 뒤에만 실행한다. 에이전트는 검토를 확정하지 않는다 |
| 노트 상태 | `heymoa-server`가 턴 시작 때 찍는다 | 승인 뒤 재개할 때도 같은 값을 보낸다. 재개 때 profile이 바뀌면 그래프와 checkpoint가 어긋난다 |
| 도구 목록 | `heymoa-ai` 카탈로그 | 상태에 따라 바뀌지 않는다. 프롬프트 앞부분이 고정되어야 캐시가 맞는다 |
| 상황 블록의 위치 | `heymoa-ai` | 고정된 지시문·도구 뒤에 둔다. 앞에 두면 턴마다 캐시가 깨진다 |
| 화면 갱신 | `heymoa-web` | 승인한 변경이 성공하면 해당 화면의 캐시를 무효화한다. 실패하면 무효화하지 않는다 |
| 연동 토큰 | `heymoa-server` 소유 | `toolCredentials`는 지금처럼 runtime context로만 흐른다. heymoa 내부 쓰기는 토큰이 필요 없다 |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 승인 뒤 server가 저장된 인자로 직접 실행한다 | server에 도구 → 서비스 실행기가 새로 생기고, 실행 결과를 ai에 돌려줄 경로도 새로 필요하다. 승인 카드 흐름이 외부 쓰기와 heymoa 쓰기로 갈라진다 |
| heymoa 쓰기 도구를 오케스트레이터에 직접 붙인다 | 승인 게이트, 재승인 중복 방지, 취소 보호가 provider 루프 안에만 있다. 오케스트레이터에 다시 심어야 하고, 오케스트레이터 맥락이 도구 수만큼 커진다 |
| profile마다 도구를 걸러 보인다 | 같은 규칙이 server와 ai에 두 벌로 생긴다. 도구 목록이 턴마다 바뀌어 캐시가 깨진다 |
| web이 화면 식별 값(`surface`)을 보낸다 | server가 이미 노트 상태를 안다. 클라이언트 값을 믿을 필요가 없고, web 요청 형식을 바꾸지 않아도 된다 |
| ai가 profile을 고르기 전에 노트 상태를 묻는다 | 턴마다 왕복이 하나 늘고, 재개 때 값이 바뀌는 문제가 남는다 |

## 영향과 정본 반영

- `heymoa-server`: 채팅 lane에 내부 쓰기 경로가 생기고, 턴 행에 노트 상태 스냅샷이 붙는다. 메일 발송기는 초대 전용 인터페이스를 일반화한다
- `heymoa-ai`: profile 정책 파일, 지시문 파일, 도구 카탈로그, 채팅 그래프 조립이 바뀐다. import-linter 계약은 바뀌지 않는다. 새 server 어댑터는 `infrastructure/server/`에 둔다
- `heymoa-web`: 승인 뒤 화면 갱신. 턴 요청 형식은 바뀌지 않는다
- 짝 검사: 새 쓰기 경로는 heymoa-server 컨테이너와 함께 띄운 짝 검사로만 끝까지 확인된다
- [ ] `architecture/system-architecture/`에 채팅 lane의 ai → server 쓰기 경로를 더한다
- [ ] `contracts/agent-chat-flow.md`의 경계 규칙을 고친다. 무엇을 고치는지는 [계약 변경 제안](contract.md)에 있다
