- 날짜: 2026-07-31 (근거: APP-298 완료일 2026-07-31)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-258, APP-261, APP-263, APP-274, APP-298, APP-316

## 요약

레이어 정리를 폴더 이관 대신 재설계로 한다. 흐름은 서비스 넷(`services/`)이 소유하고 갈아끼울
수 있는 단위는 능력별로 잘라 `interfaces/`에 둔다. 폴더는 결과로 나온다. 폴더만 옮겨서는 안 고쳐지는
결함이 열둘이었고 port가 `ChatAgent.stream(turn)` 하나뿐이라 그래프를 통째로 바꾸는 것 말고는
아무것도 갈아끼울 수 없었기 때문이다.

## 맥락

지금 코드는 폴더를 옮겨도 안 고쳐지는 결함이 열둘이다(`defects.md`). chat은 `application`이 24줄인데
`adapters`가 2,042줄이다. 흐름이 전부 `adapters/graph.py` 안에 있어서다. `adapters`는 "어디에도 안
들어가는 것"의 쓰레기통이 됐고 역할별 Agent나 서브그래프를 붙일 자리가 없다. port는
`ChatAgent.stream(turn)` 하나뿐이다.

바로 앞 이슈(APP-263)가 최상위를 관심 영역 슬라이스(`analysis`/`chat`/`platform`)로 뒤집었는데, 원래
문제 제기는 "레이어별로 코드가 안 나뉘어 있다"였다. 슬라이스로 뒤집으면서 그 문제가 그대로 남았다.

## 결정

이관이 아니라 재설계다. 폴더는 결과로 나온다.

- **흐름은 서비스 넷이 소유한다** — `TranscriptAnalysisService` · `TranscriptIndexingService` ·
  `ChatMessageService` · `ApprovalService`. 시스템이 뭘 하는지가 파일 넷으로 읽힌다.
- **갈아끼울 수 있는 단위를 능력별로 자른다** — `TranscriptAnalyzer` · `TranscriptSearch` ·
  `TextMeasure` · `AnalysisArchive` · `AnalysisNotifier` · `AgentRunner` · `ApprovalGate`. 폴더 이름은
  `interfaces/`, 흐름은 `services/`.
- 색인은 분석이 쓰는 안쪽 단계다. 밖에서 받는 요청이 아니다. 파일을 가른 이유는 요약과 결과를
  주고받지 않아서다. 같은 전사를 읽을 뿐이라 한 그래프에 있을 이유가 없다.
- 동작 보존 기준은 `behaviors.md`가 진다.
- 분석 큐를 걷어내고 `BackgroundTasks`로 옮긴다.

조건: 이동 커밋과 로직 커밋을 섞지 않는다. 이동 커밋은 `git diff -M`으로 rename만 나와야 한다.
checkpoint 스키마(`ChatState`의 키)는 건드리지 않는다. 바꾸면 진행 중인 대화가 전부 깨진다.

## 대안

- **폴더만 재배치(원래 APP-263 범위)** — 결함 열둘이 하나도 안 없어진다. 이관은 자리만 바꾼다.
- **`analysis`·`chat`·`platform` 슬라이스 축(APP-258이 잠정 채택)** — 되돌려졌다. 레이어를 최상위에
  두는 쪽으로 다시 갔다.

## 감수한 것

- 이동과 로직 변경이 한 이슈에 함께 들어가 diff가 커졌다. 그래서 "이동 커밋과 로직 커밋을 섞지
  않는다"를 규칙으로 따로 못박아야 했다. 규칙이 필요했다는 것 자체가 비용이다.
- 최상위 폴더 이름이 `domain`·`application`처럼 흔한 단어라, 같은 이름의 서드파티가 설치되면 가려질
  수 있다. 컨테이너로만 띄운다는 전제로 감수했다.
- 인터페이스 일곱과 서비스 넷이 생기면서 파일과 간접층이 늘었다. 아직 갈아끼울 일이 없는 능력까지
  경계를 갖는다.
- 재설계가 하네스 문서를 거짓으로 만들었다. v003 `rules/writing-code.md`의 레이어 표가 통째로 낡았고
  그것이 하네스를 고치지 않고 다시 쓰기로 한 근거 중 하나가 됐다.
- checkpoint 스키마를 못 건드린다는 제약 안에서 use case를 꺼내야 했다. 재설계의 가장 위험한 부분이
  가장 손을 못 대는 부분과 겹쳤다.
- 큐를 걷어내면서 동시 실행 상한이라는 손잡이도 함께 사라졌다(`ANALYSIS_WORKERS`). 그 자리를
  advisory lock으로 메워야 했다.

## 이후

`ANALYSIS_WORKERS`가 사라졌고 그 자리를 `PgSingleFlight` advisory lock이 메웠다. 후속 결정은
「분석에 동시 실행 상한을 두지 않는다」.

후속으로 `Any`·타입 억제 제거(APP-271), Settings 분해(APP-272), 방어 코드 감량(APP-273), SSE 이벤트
정의 단일화(APP-274)가 이어졌다.

APP-274에서는 짝을 선언하는 방향이 뒤집혔다. 이슈는 도메인 이벤트에 wire 이름을 붙이라고 했는데,
그러면 domain이 계약 어휘를 알게 된다. 대신 wire 모델이 `source`로 짝을 선언하게 했다. presentation은
domain을 import할 수 있지만 반대는 안 되므로 의존을 그쪽으로 흘려보내는 편이 싸다.

APP-261의 이관도 같은 이유로 취소됐다. `WRITE_TOOLS`는 `ToolSpec.kind`에서 파생되는 값이라
domain으로 올리면 SPECS와 갈라지거나 domain이 `ToolSpec`을 알게 된다. `select_profile`은 키 판정까지만
올렸다. 반환값 `AgentProfile`이 프롬프트·도구를 든 infrastructure 객체다.
