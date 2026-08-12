# PRO-15 관측 스택 Grafana 이관

> **무엇을 바꾸는가**: 로그가 CloudWatch에 흩어져 있다 → Grafana에서 로그·메트릭·트레이스를 함께 본다

- 닿는 곳: ai · server
- 계약 변경: 없음
- 관련 ADR: langfuse-over-langsmith · langsmith-tracing · defer-correlation-header · alarm-with-swallowed-failures · cloudwatch-agent-file-tail · log-reduction-first · stacktrace-unexpected-only · direct-otlp-push · drop-cloudwatch-for-grafana · keep-full-trace-sampling · rds-secret-read-per-deploy · secrets-manager-migration

## 왜 지금

분석 디스패치가 10시간 동안 100% 실패했는데 아무도 몰랐다. 발견 경로는 CloudWatch를 붙인 직후 로그를 훑다가였다.
서버 로그 406,505줄 중 98.1%가 스택 프레임이라 실제 신호가 묻힌다. 외부 호출 클라이언트 4개는 로거조차 없다.
남는 지연 수치는 분석의 접수→완료 하나뿐이라 "채팅 응답이 3분 걸린다"는 제보를 숫자로 확인할 방법이 없다.
로그는 CloudWatch, 메트릭·트레이스는 다른 곳에 두면 조사할 때 두 곳을 오가야 한다.

## 시나리오

장애가 나면 Grafana 한 곳에서 두 서비스의 로그·메트릭·트레이스를 함께 본다.
채팅 한 턴의 최초 응답 시간과 전체 소요가 로그 한 줄에 같이 남아 느린 원인이 추론인지 도구 왕복인지 가른다.
LLM 실행 내부는 Langfuse에서 노드별 입출력, 토큰, 소요로 보고 `run_key`로 찾는다.

## 흐름

heymoa-server와 heymoa-ai가 각자 OTel로 계측하고 호스트 Collector 없이 OTLP 게이트웨이로 Grafana Cloud에 직접 push한다.
로그·메트릭·트레이스가 전부 그 한 곳으로 간다. EC2의 파일 로그는 14일 남기되 포렌식 사본이고 Grafana로 백필되는 경로가 아니다.
ai의 LLM 실행 내부는 별도로 Langfuse가 받는다. 로그는 접수, 큐 대기, 완료, 실패의 서비스 흐름을 본다. Langfuse는 그래프 노드의 입출력을 본다.
운영 설정은 EC2의 `.env.prod`가 아니라 Secrets Manager에서 온다.

## 하는 것

- 로그를 먼저 감량한다. 예상된 4xx·인증거절에서 스택트레이스를 빼고 요청 맥락을 MDC로 대신한다. 로거가 없던 외부 호출 클라이언트 4개에 로그를 넣는다 (APP-216 · APP-311)
- 최초 응답 시간을 잰다. 채팅은 요청→내용 있는 첫 토큰, 분석은 접수→첫 섹션 완료. `TurnMetrics` 하나를 둘이 같이 쓴다 (APP-199)
- server와 ai를 OTel로 계측해 Grafana Cloud에 붙이고 운영 설정을 Secrets Manager로 옮긴다 (APP-254 · APP-255 · APP-260)
- CloudWatch 전송을 중단하고 로그 그룹, IAM, 배포 README를 정리한다 (APP-256 · APP-275 · APP-276)
- Langfuse로 LLM 실행을 추적한다. 노드 입출력을 마스킹하지 않고 활성 trace가 없으면 아예 부르지 않아 키 없는 환경의 로그를 더럽히지 않는다 (APP-123 · APP-251)
- 배포 후 Grafana에 닿지 않던 커스텀 메트릭 전량과 requestId를 복구한다 (APP-405)

## 안 하는 것

- 호스트에 Collector(Grafana Alloy)를 두지 않는다. 서비스 둘·EC2 두 대 규모에 과하다. 로그 유실 2회, egress 월 $20 초과, 서비스 3개 이상이 되돌리는 기준이다
- 트레이스 샘플링을 낮추지 않는다. Collector가 없어 tail sampling이 안 되므로 낮추면 에러 트레이스도 같이 깎인다. egress 실측과 샘플링률 결정(APP-257)은 Canceled로 닫혀 재검토 대상으로 남았다
- 두 서비스를 잇는 correlation 헤더를 아직 넣지 않는다 (APP-176, Backlog)
- 실패를 삼키는 경로에 알람을 붙이지 않았다. "삼키는 코드에는 알람을 짝지어 둔다"는 원칙만 세우고 실행 이슈(APP-221)는 Canceled로 닫혔다
- Agent 관측 계약, 실행 경로 계측, Grafana Agent Dashboard, Alert, Slack 전달은 뒤로 뺐다 (APP-301 · APP-302 · APP-303 · APP-304 · APP-388, Backlog)

## 다 됐다고 판단하는 기준

- 로그·메트릭·트레이스를 Grafana 한 곳에서 보고 CloudWatch 로그 그룹이 0개다
- 서버 로그가 4.24GB/월에서 0.021GB/월로 줄고 스택트레이스는 예상 못 한 500에만 남는다
- 채팅 한 턴에 최초 응답 시간과 전체 소요가 로그 한 줄에 같이 남고 턴이 실패하거나 토큰이 하나도 없어도 지표가 남는다
- 분석의 첫 섹션 완료가 전체 완료와 구분되어 남는다
- 관측 코드가 예외를 내도 SSE와 분석이 정상으로 끝난다
- Langfuse에서 노드별 소요·토큰을 `run_key`로 찾을 수 있고 키가 없으면 아무것도 나가지 않는다

## 이슈

- APP-123
- APP-176
- APP-199
- APP-206
- APP-216
- APP-248
- APP-251
- APP-254
- APP-255
- APP-256
- APP-260
- APP-275
- APP-276
- APP-301
- APP-302
- APP-303
- APP-304
- APP-311
- APP-388
- APP-405
