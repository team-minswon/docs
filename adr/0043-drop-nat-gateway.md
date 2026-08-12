- 날짜: 2026-07-18 (근거: Linear 문서 「AWS (아키텍처 / 비용 / 성능 / 권한)」 생성일. APP-61 「AWS 인프라 구축」은 2026-07-18 생성 / 2026-07-19 완료)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-60, APP-61

## 요약

원안인 EC2 private + NAT Gateway는 트래픽이 사실상 없는 MVP 단계에서 NAT 하나가 월 $47+를 고정으로 먹는다. NAT을 만들지 않고 EC2를 public subnet에 직접 두되 RDS만 private에 남기고, 인터넷 노출은 보안그룹으로 막는다.

## 맥락
원안은 EC2를 private subnet에 두고 NAT Gateway로 아웃바운드를 내보내는 교과서 구성이었다.
트래픽이 사실상 없는 MVP 단계에서 NAT Gateway 하나가 월 $47+를 고정으로 먹는다.

## 결정
NAT Gateway를 만들지 않고 EC2를 public subnet(`10.30.0.0/20`, `10.30.16.0/20`)에 직접 둔다.
private subnet 2개도 애플리케이션용으로는 만들지 않고, RDS만 private에 남긴다.
인터넷 노출은 보안그룹(`heymoa-app-sg`, `heymoa-ai-sg`)으로 막는다.

## 대안
- 원안: EC2 private + NAT Gateway — 월 $47+ 때문에 기각.

## 감수한 것
- EC2가 인터넷에 직접 노출돼 보안그룹 하나가 유일한 방어선이 됐다. `heymoa-app-sg`가 22번 포트를 `0.0.0.0/0`에 열어둔 채 남아 있는 것이
  cloud-architecture.md §4에 경고로 기록돼 있다(접속은 SSM만 쓰므로 닫을 수 있다).
- 보안그룹 설정 실수 하나가 곧바로 인터넷 노출이 된다. 네트워크 계층의 완충이 없다.

## 이후
기본 유지비가 월 약 $41.93로 억제됐다.
