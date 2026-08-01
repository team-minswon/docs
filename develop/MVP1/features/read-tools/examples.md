# 조회 도구 실행 예제

> 갱신일: 2026-08-01
> tool payload의 정확한 필드는 [AsyncAPI](../../contracts/asyncapi-web-server.yml)가 정본이다.

## 1. Linear 조회 성공

```text
event: tool_call_start
data: {"toolCallId":"call_01","tool":"linear.search_issues","summary":"배포 관련 이슈 검색"}

event: tool_call_result
data: {"toolCallId":"call_01","status":"success","summary":"APP-123 배포 롤백 기준","url":"https://linear.app/heymoa/issue/APP-123"}

event: token
data: {"delta":"관련 이슈는 APP-123입니다."}

event: message_end
data: {"messageId":"0K9GVJT2C4Q3B","content":"관련 이슈는 APP-123입니다."}

```

`linear.search_issues`와 payload는 설명 예시다. 실제 등록 tool 이름과 event schema가 다르면 Agent 구현과 AsyncAPI를 우선한다.

## 2. 결과 없음

```text
event: tool_call_result
data: {"toolCallId":"call_02","status":"success","summary":"검색 결과 0건","url":null}

event: message_end
data: {"messageId":"0K9GVJT2C4Q4C","content":"조건에 맞는 이슈를 찾지 못했습니다."}

```

0건은 도구 실패가 아니라 성공한 조회 결과다.

## 3. 연동 만료

```text
event: tool_call_result
data: {"toolCallId":"call_03","status":"error","summary":"Linear 연동이 만료되었습니다.","url":null}

event: message_end
data: {"messageId":"0K9GVJT2C4Q5D","content":"Linear 연동이 만료되어 조회하지 못했습니다. 다시 연결한 뒤 시도해주세요."}

```

도구 실패 후에도 stream은 `message_end`로 정상 종료한다.
