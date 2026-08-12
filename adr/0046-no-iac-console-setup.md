- 날짜: 2026-07-18 (근거: Linear 문서 「AWS (아키텍처 / 비용 / 성능 / 권한)」 생성일)
- 상태: 뒤집힘 (부분 — 2026-07-28 「.env.prod를 Secrets Manager로 이관」 결정이 앱 설정 전체를 Secrets Manager로 옮겨 「RDS 자격증명만」이 더는 참이 아니다. IaC를 안 쓴다는 본 결정은 유효)
- 영역: infra
- 관련 이슈: APP-60, APP-61

## 요약

형상이 EC2 두 대 + RDS 하나뿐이라 Terraform을 들이는 값이 콘솔에서 손으로 잡는 값보다 크다고 판단했다. IaC 없이 콘솔·수기로 구성하고 `docs/architecture/cloud-architecture.md`가 형상의 정본 역할을 하며, 비밀 중에서는 RDS 자격증명만 Secrets Manager(7일 자동 회전)에 둔다.

## 맥락
형상이 EC2 두 대 + RDS 하나뿐이다. Terraform 같은 도구를 들이는 값이 콘솔에서 손으로 잡는
값보다 크다고 판단했다.

## 결정
Terraform/IaC를 도입하지 않고 콘솔·수기 설정으로 구성한다. `docs/architecture/cloud-architecture.md`가
그 형상의 정본 역할을 한다. 비밀 중에서는 RDS 자격증명만 Secrets Manager(7일 자동 회전)에 둔다.

## 대안
- 전면 IaC — 형상 규모 대비 도구 도입 비용이 크다는 이유로 기각.

## 감수한 것
- 여러 문서가 같은 대가를 반복해서 지적한다. nginx 설정과 CloudWatch Agent 설치가 어느 레포에도
  없어 인스턴스를 재생성하면 소실되고, 무엇이 달라졌는지 비교할 기준이 없다.
- 형상의 정본이 실물이 아니라 문서라서, 문서와 실제가 어긋나도 알아챌 방법이 없다.
- 되돌릴 때는 실물을 import 하는 것부터 시작해야 한다고 ADR 0004에 명시돼 있다.

## 이후
cloud-architecture.md §8이 이 문제를 "미확인·열려 있는 것" 1번 항목으로 올려두고 있다.
2026-07-28 「.env.prod를 Secrets Manager로 이관」이 앱 설정 전체를 옮기면서 RDS 자격증명만이라는 단서가 더는 참이 아니게 됐다.
