# 클라우드 아키텍처 (CA)

갱신: 2026-10-23

화면과 애플리케이션의 책임은 각각 [정보 아키텍처](../information-architecture/)와 [애플리케이션 아키텍처](../application-architecture/)에 있다. 여기서는 서비스가 어느 네트워크 경계에 놓이고 외부와 어떤 길로 통신하는지만 다룬다.

## 전체 구성

<Diagram id="ca-current" caption="AWS 구성" />

2026-10-07 판은 [2026-09-29 판](2026-09-29.md)과 견주어 브라우저·SQS 노드가 생기고 Cloudflare·GitHub Actions 노드가 빠졌으며, 서비스 이름에 버전(RDS PostgreSQL 18.4, Valkey 9.1)이 붙지 않는다. 이 그림은 그림 원본에서 가져왔고 AWS 콘솔로 다시 대조하지 않았다 — 미확인.

## 요청 상한 — server 앞 Service Connect

server 태스크로 들어오는 요청은 ALB → Service Connect Envoy(ingress) → 앱 순서로 지난다. 응답 헤더 `server: envoy` 가 그 흔적이다. ALB 에서 오는 요청도 이 Envoy 를 지나므로, Service Connect 의 요청당 상한이 브라우저 요청에도 걸린다.

| 설정 | 값 | 이유 |
|---|---|---|
| `heymoa-server` 서비스 `serviceConnectConfiguration.services[portName=http].timeout.perRequestTimeoutSeconds` | **1800** | 채팅 SSE emitter 의 절대 상한 `SSE_TIMEOUT_MS`(30분)에 맞춘다. `0`(무제한)은 쓰지 않는다 |
| 같은 자리 `idleTimeoutSeconds` | 기본 300 | SSE·STOMP 하트비트가 10초라 걸리지 않는다 |
| `heymoa-ai` 서비스 Service Connect 상한 | 기본(요청 15초) | server → ai 는 `202` 만 보는 짧은 호출이다 |

이 값은 콘솔·CLI(`aws ecs update-service --service-connect-configuration`)로만 있고 인프라 정의 파일이 없다. 바꿀 때 `namespace`·`logConfiguration` 을 함께 넣어야 하고, 바꾸면 새 배포가 일어난다.

**1800 으로 올린 까닭.** 기본값은 요청 15초다. 이 상한은 응답이 끝날 때까지의 절대 시각이라 프레임이 흐르고 있어도 끊는다. 2026-09-29 운영 chatloop 에서 긴 채팅 턴의 SSE 가 스트림을 연 지 16.01~16.04초에 `ERR_HTTP2_PROTOCOL_ERROR` 로 끊기고 다시 붙었다(81턴 중 13턴). Envoy 가 15초에 앱 쪽 연결을 끊고, 약 1초 뒤 ALB 가 브라우저 쪽 HTTP/2 스트림을 `0x2` 로 리셋한 것이다. ALB 로그의 `/events` 가운데 15.9초를 넘긴 22건이 전부 16.0초 `0x2` 였고, 09-27~29 HTTP 약 11만 건 중 16.1초를 넘긴 응답은 0건이었다. 조사는 [APP-754](https://linear.app/minswon/issue/APP-754)에 있다.

**곁효과.** 상한은 서비스 전체에 걸린다. 15초에 504 로 끊던 느린 일반 API(09-28 `target_processing_time` 15.00초 안팎의 504 22건)가 이제 앱 자체 타임아웃이나 ALB `idle_timeout`(120초)까지 기다린다. 끊는 자리가 Envoy 에서 앱 쪽 판단으로 옮겨 갔다.

**검증 (2026-09-29).** 적용 뒤 19:00~19:08 운영 chatloop 40턴에서 16초를 넘긴 6턴(최대 20.5초)이 전부 재연결 없이(`sse=1`) 끝났고, 같은 창에 server 로그 `Broken pipe` 는 0건이었다.

## 감사 기록과 위협 탐지 — CloudTrail·GuardDuty

2026-10-23 에 켰다([APP-1386](https://linear.app/minswon/issue/APP-1386)). 그 전에는 trail 도 GuardDuty detector 도 없었다(조직 trail 도 보이지 않았고, Organizations 조회는 권한이 없어 소속 여부는 미확인). CloudTrail 은 다중 리전 trail `heymoa-audit` 하나가 관리 이벤트(읽기·쓰기)와 음성 버킷 `heymoa-audio` 객체의 `GetObject`·`PutObject`·`DeleteObject` 데이터 이벤트만 남긴다(advanced event selector 로 그 버킷 ARN 에 한정, 멀티파트 `UploadPart` 와 일괄 `DeleteObjects` 는 빠진다). 로그 파일 검증을 켰고, 전용 버킷 `heymoa-cloudtrail-110080810555` 는 퍼블릭 차단·SSE-S3·TLS 강제·이 trail 만 쓰기 허용 정책·365일 뒤 만료다. 로그가 작아 Glacier 전환은 객체당 전환 요금이 절약분보다 커서 쓰지 않았고, CloudWatch Logs 연동도 비용 때문에 하지 않았다. GuardDuty 는 ap-northeast-2 에만 detector 를 켜고 기본 데이터 원본(CloudTrail 관리 이벤트·VPC 흐름 로그·DNS 로그)과 S3 보호만 쓴다. Malware(EBS)·RDS 로그인·Runtime·EKS·Lambda 보호는 꺼 두었고 다른 리전도 켜지 않았다. 심각도 7 이상 발견만 EventBridge 규칙 `heymoa-guardduty-high` 가 SNS `heymoa-alerts`(→ Grafana OnCall → Slack)로 보낸다. 비용 추정: CloudTrail 은 관리 이벤트 첫 사본이 무료이고, `heymoa-audio` 요청이 09-23~10-23 30일에 Get 6.4만·Put 7.6만·Delete 0.4만 건(S3 요청 지표)이라 데이터 이벤트가 월 약 $0.15, 로그 보관은 월 $0.1 아래다. GuardDuty 는 30일 무료 체험 뒤 요금이 붙는데 VPC 흐름·DNS 로그 양을 아직 재지 않아 금액은 미확인이다 — 체험 기간 중 GuardDuty 콘솔의 사용량 추정치로 확인한다.
