# 에이전트 채팅 턴의 실패 경계

> 중지가 LLM 대기를 곧바로 끊고, 승인 한 번이 외부 쓰기 한 번을 넘지 않으며, 멈추거나 잘린 LLM 응답이 성공 대신 실패로 끝난다.

- 이슈: [APP-722](https://linear.app/minswon/issue/APP-722)
- 프로젝트: 없음(미분류)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: `contracts/specs/asyncapi-web-server.yml`(채팅 `error` 의 `code` 는 자유 문자열) · `contracts/specs/asyncapi-server-ai.yml`(server 가 세우는 취소 키, ai 가 쓰는 프레임)
- 읽은 문서: docs `origin/main @ 1222367`

## 문제

기준은 에이전트 채팅 신뢰성 기준 D-29 다(로컬 `agentchat/분석/08-SLO.md`). 불변식 N1 은 승인 한 번에 외부 쓰기 최대 한 번, N3 은 끝나지 않거나 거짓인 표시가 없는 것, 목표 S4 는 중지 클릭부터 LLM 생성이 멈출 때까지 p95 10초 이하다. dev 의 턴 실행이 셋을 어긴다.

| 기준 | 지금 코드 | 관측 |
|---|---|---|
| S4 | `TurnRuns._run`(`application/services/turn_runs.py`)은 사건 하나를 받은 뒤에만 `TurnStream.is_cancelled` 를 본다. LLM 이 다음 청크를 기다리는 동안에는 아무도 취소 키를 안 본다 | 장치에서 중지부터 LLM 연결이 닫히기까지 114.8초 |
| N1 | `ChatMessageService.resolve_approval` 은 멈춘 카드의 승인 id 를 턴 락 **밖에서** 대조하고, 락은 그 뒤 `__call__` 이 잡는다 | 장치 `github-twice` 에서 승인 1 에 GitHub 이슈 2 개 |
| N3 | 채팅 모델(`infrastructure/llm/models.py` 의 `build`)은 `ChatOpenAI` 스트림을 그대로 쓴다. 진행 없는 스트림은 langchain·SDK 시간 상한까지 매달리고, `response.completed` 없이 끝나거나 `status` 가 `incomplete` 인 응답도 그대로 답이 된다 | 코드 읽기로 확인. 잘린 답이 COMPLETED 로 굳은 표본은 따로 세지 않았다 |

N1 이 새는 경로는 이렇다. 첫 재개 호출이 실패해 server 가 claim 을 되돌리고 사람이 다시 누르면 재개 둘이 락 밖 대조를 둘 다 통과한다. 첫 재개가 락을 잡고 도구를 실행한 뒤 다음 카드에서 멈추면, 락 뒤에서 기다리던 둘째 재개가 그 새 카드에 첫 카드의 결정을 넣어 실행한다. 사람이 보지 않은 쓰기가 나간다.

## 설계

### 중지 감시

`TurnRuns._run` 이 턴 태스크마다 감시 태스크 하나를 같이 띄운다. 감시는 생성자 인자 `watch_seconds`(기본 `CANCEL_WATCH_SECONDS`, `turn_runs.py`) 간격으로 `is_cancelled(turn_id)` 를 보고, 서 있으면 턴 태스크를 취소한다. 취소는 LLM 스트림의 `await` 에 바로 닿고, `aclosing` 이 사건 소스를 닫아 세션과 턴 락이 풀린다. 감시가 낸 취소로 끝난 턴은 아무 프레임도 쓰지 않는다 — server 가 이미 `turn_cancelled` 를 썼다. 감시가 낸 것이 아닌 취소(프로세스 종료)는 그대로 올린다. 감시 안의 `is_cancelled` 실패는 삼키고 다음 간격에 다시 본다. 턴이 끝나면 감시도 취소한다. 사건마다 보던 기존 판정은 그대로 둔다.

server 는 바꾸지 않는다. 중지 뒤 취소 키를 세우는 일은 이미 한다(`asyncapi-server-ai.yml`).

### 락 안 재대조

`ChatMessageService.__call__` 이 턴 락을 잡은 뒤, 재개일 때 `AgentRunner.pending_approval` 을 한 번 더 부른다. 결과가 재개의 `approval_id` 와 다르면 세션을 열지 않고 아무 사건도 내지 않고 끝난다. 그 턴은 먼저 들어간 재개가 끝낸다. 락 밖 대조는 남긴다 — `202` 전에 404 를 낼 수 있는 자리가 거기뿐이다.

### LLM 진행 감시

`infrastructure/llm/progress.py` 에 `ChatOpenAI` 하위 클래스를 두고 `_astream` 에서 청크를 감시한다. 채팅 그래프가 쓰는 모델만 이 클래스로 만든다(`ModelRegistry.chat_model` 에 켜는 인자를 두고 `agent/chatbot/builder.py` 두 자리가 켠다). 분석·실시간 맥락 노드는 그대로다.

- **진행**은 사람이 볼 수 있는 조각이다. 답 글자(`text`), 추론 요약 글자(`reasoning.summary`), 도구 호출 조각(id·이름·비지 않은 인자). `response.created` 처럼 내용 없는 청크는 진행이 아니다.
- **완료 신호**는 langchain 이 `response.completed`·`response.incomplete` 에서 내는 끝 청크(`chunk_position == "last"`)이고, 그 `response_metadata.status` 가 `completed` 여야 한다.
- 첫 진행 뒤, 마지막 진행에서 `PROGRESS_GAP_SECONDS`(`progress.py`) 동안 다음 진행이 없으면 실패한다. 첫 진행 전에는 새 상한을 걸지 않는다. 정상 턴의 첫 청크가 120~150초 걸리는 것을 받는다.
- 끝 청크 없이 스트림이 끝나거나, 끝 청크의 `status` 가 `completed` 가 아니면 실패한다. 잘린 답을 답으로 넘기지 않는다.

실패는 새 도메인 예외 둘로 낸다(`heymoa.domain.exceptions`). 무진행은 `_CODES`(`application/policies/failures.py`) 에서 `TIMEOUT`, 완료 신호 없음은 `LLM_PROVIDER_ERROR` 로 나간다. 두 예외는 `DomainError` 라서 `GraphSession.stream` 이 `TurnFailed` 로 바꾸고, 그 턴은 COMPLETED 가 아니라 실패로 끝난다. 둘은 로그의 사유 문장으로 가린다. 새 실패 코드는 없다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| server → ai 제어 채널(ctl Pub/Sub)로 중지를 밀어 넣기 | server 와 ai 둘 다 바꿔야 한다. 1초 간격 감시만으로 S4 를 넉넉히 채운다 |
| server 승인 행에 `decision` 열을 두고 재개를 서버에서 막기 | server claim 은 이미 조건부 UPDATE 다. 새는 곳은 ai 가 락 밖에서만 대조하는 자리라 ai 에서 막는 것이 맞다 |
| 무진행·잘림에 새 실패 코드 | 계약 문서와 web 표시가 같이 바뀐다. 기존 `TIMEOUT`·`LLM_PROVIDER_ERROR` 로 뜻이 맞는다 |
| langchain `stream_chunk_timeout` 을 줄이기 | 첫 청크 전에도 돌아서 정상 턴의 긴 첫 대기를 자른다. 내용 없는 청크도 시계를 되돌린다 |
| 모든 모델 자리에 진행 감시 | 분석 노드는 이 이슈의 기준 밖이고, 잘린 구조화 출력을 지금 어떻게 다루는지 따로 봐야 한다 |

## 범위 밖

- ai → server 박동, 동시 턴 상한, 영수증 대장. 재설계(`실험/agentchat-v1`)에 있지만 D-29 기준으로 과한 방어다.
- 첫 진행 상한과 첫 진행 전 재시도. 정상 턴의 첫 청크 대기를 받는다.
- Valkey 를 못 읽는 동안의 턴 굳히기는 APP-721 이 다룬다. 끝난 턴의 도구 행·카드 표시는 APP-724 가 다룬다.

## 실패와 되돌리기

- **감시가 정상 턴을 끊는 경우.** 취소 키가 서 있을 때만 끊는다. 키는 server 가 중지 뒤에만 세운다. 잘못 끊으면 그 턴은 프레임 없이 끝나고 server 워치독이 굳힌다.
- **감시 비용.** 도는 턴마다 간격당 Valkey 왕복 하나다. 동시 턴 수에 비례한다.
- **락 안 재대조가 정상 재개를 막는 경우.** 락 안에서 본 승인 id 가 다르면 이미 다른 재개가 그 카드를 소비했다는 뜻이다. 조용히 끝난 재개의 요청 쪽 턴은 먼저 들어간 재개가 프레임을 쓴다.
- **진행 감시가 정상 턴을 죽이는 경우.** 첫 진행 뒤 사람이 볼 조각 없이 긴 추론이 끼면 `TIMEOUT` 으로 끝난다. 감지는 로그 사유와 `error` 코드 `TIMEOUT` 의 빈도다. 되돌리기는 채팅 모델을 켜는 인자를 끄는 한 줄이다.
- 되돌릴 수 없는 지점은 없다. 저장 형식과 계약이 안 바뀐다.

## 열린 질문

- 없습니다

## 성공 기준

- [ ] 청크를 주지 않는 가짜 LLM 소스에 취소 키를 세우면 턴 태스크가 감시 간격(`TurnRuns` 의 `watch_seconds`, 시험은 짧은 값을 주입) 안에 끝나고 소스가 닫힌다
- [ ] 같은 승인으로 재개 둘을 겹쳐 넣으면 도구 실행이 한 번이고, 둘째 재개는 사건을 하나도 내지 않는다
- [ ] 첫 진행 뒤 진행이 `PROGRESS_GAP_SECONDS` 동안 없으면 `code_of` 가 `TIMEOUT` 을 낸다(시계 주입)
- [ ] 끝 청크 없이 끝나거나 `status` 가 `incomplete` 인 응답은 `code_of` 가 `LLM_PROVIDER_ERROR` 를 낸다
- [ ] 첫 진행 전의 긴 대기는 실패하지 않는다
