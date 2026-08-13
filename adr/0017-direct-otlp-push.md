- 날짜: 2026-07-28 (근거: APP-254·APP-255 생성일 = 완료일)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-248, APP-254, APP-255, APP-405

## 요약
Grafana Cloud로 신호를 보내는 표준 구성은 호스트에 Collector(Grafana Alloy)를 두는 것이다. 서비스가 둘이고 EC2도 두 대인 규모에서는 과하다고 보고 두 앱이 OTLP 게이트웨이로 직접 push 한다. 프로토콜은 http/protobuf, 인증 헤더는 `base64("인스턴스ID:glc_토큰")`, 히스토그램은 Free 한도의 active series를 태우지 않도록 base2 exponential로 고정한다. Alloy를 다시 볼 기준(로그 유실 2회 / egress 월 $20 초과 / 서비스 3개 이상 등)도 함께 적었다.

## 맥락
Grafana Cloud로 로그·메트릭·트레이스를 보내려면 수집 계층이 필요하다. 표준 구성은
Collector(Grafana Alloy)를 호스트에 두고 앱이 로컬로 보내는 것이다. 서비스가 둘뿐이고
EC2도 두 대다.

## 결정
Collector를 두지 않고 **두 앱이 OTLP 게이트웨이로 직접 push** 한다.
- 프로토콜은 http/protobuf — 게이트웨이가 gRPC를 받지 않는다
- 인증 헤더는 `base64("인스턴스ID:glc_토큰")` — `glc_` 토큰을 그대로 넣으면 401
- 히스토그램은 `base2_exponential_bucket_histogram` — 기본 explicit bucket은
  (라우트 × 메서드 × 코드)마다 18 series를 만들어 Free 한도(10K active series)를 태운다.
  **Java는 대문자, Python은 소문자여야 한다**

## 대안
- Grafana Alloy(Collector) 도입 — 서비스 2개 규모에서 과함. 다시 볼 기준을 명시했다:
  파일에만 로그가 있는 상황 2회 / egress 월 $20 초과 / 서비스 3개 이상 또는 k8s /
  호스트 메모리·디스크 장애 / 에러 트레이스 보존이 병목.

## 감수한 것
로그 유실 가능성, tail sampling 불가(= "에러만 100% 보존"을 구현할 수 없다),
호스트 메모리·디스크 메트릭 공백, 크레덴셜 분산, EC2별 egress 개별 부담.

여기에 더해 전송 설정이 앱마다 흩어져 Java/Python이 서로 다른 표기(대문자/소문자)를 요구하고 게이트웨이 인증·프로토콜·히스토그램 종류를 두 앱이 각자 맞게 들고 있어야 한다. 전송이 앱 프로세스 안에 있으므로 전송이 죽어도 앱은 멀쩡히 돌고 그것을 알려줄 중간 계층이 없다.

## 이후
두 번 깨졌다.
1. 메트릭 temporality를 `delta`로 두자 배치 하나가 400이 되면서 그 안의 HTTP 메트릭까지 통째로 버려졌다.
2. `OTEL_INSTRUMENTATION_MICROMETER_ENABLED` 기본값이 false라 손으로 만든 계측 15종이
   열흘간 한 건도 도달하지 않았다. APP-405(2026-08-07) 「배포한 관측 신호의 절반이
   Grafana에 닿지 않습니다 — 커스텀 메트릭 전량과 requestId」.

추가로 `GRAFANA_CLOUD_OTLP_TOKEN`만 `docker restart`로 안 바뀐다. 앱이 아니라 `deploy.sh`가
읽어 컨테이너 환경변수로 넣고 `opentelemetry-instrument`가 프로세스 시작 시점에 읽기 때문이다.
OTLP가 401로 계속 실패하는데 앱은 멀쩡히 도는 모양이 되고, 관측이 죽은 것을 관측할 방법이 없다.
