- 날짜: 2026-07-28 (근거: APP-256·APP-275·APP-276 생성일 = 완료일. Linear 「전사가 중간에 끊기는 이유」가 2026-07-30 시점에 "CloudWatch 로그 그룹 0개"로 재확인)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-248, APP-254, APP-255, APP-256, APP-275, APP-276

## 요약
CloudWatch Logs를 도입한 지 하루 만에 관측 스택 전체를 Grafana Cloud로 가져가는 안이 섰다. 로그는 CloudWatch, 메트릭·트레이스는 Grafana로 갈라두면 조사할 때 두 곳을 오가야 한다. 철수 이유는 비용이 아니라 일원화다. CloudWatch 전송을 중단하고 로그 그룹·IAM·README를 정리하며 EC2에 14일 남기는 파일 로그는 포렌식 사본이지 Grafana로 백필되는 경로가 아님을 명시한다.

## 맥락
CloudWatch Logs를 도입한 지 하루 만에 관측 스택 전체를 Grafana Cloud로 가는 안(APP-248)이 섰다.
로그는 CloudWatch, 메트릭·트레이스는 Grafana로 갈라두면 조사할 때 두 곳을 오가야 한다.
cloud-architecture.md는 철수 이유를 "비용이 아니라 일원화 때문"이라고 명시한다.

## 결정
CloudWatch 전송을 중단하고(APP-256, 경로 2종) 로그 그룹을 삭제하며 IAM을 정리하고(APP-275)
배포 README의 CloudWatch 절을 제거한다(APP-276). 로그·메트릭·트레이스를 전부 Grafana Cloud로 보낸다.
파일 로그(`/var/log/heymoa/app.log`, `/var/log/heymoa-ai/app.log`)는 EC2에 14일 남기되
**포렌식 사본이지 Grafana로 백필되는 경로가 아니라는 것**을 명시한다.

## 대안
- CloudWatch 유지 + Grafana 병행 — 조사 시 두 곳을 오가야 해서 기각.
- 앞선 CloudWatch 도입 결정 → 「CloudWatch 수집은 awslogs 로그 드라이버가 아니라 Agent가 파일을 tail 하는 방식으로 한다」 (뒤집힘)

## 감수한 것
하루 전에 붙인 것을 다시 걷어내는 일이라 도입·철수 양쪽의 작업이 통째로 낭비됐다. 관측이 외부 SaaS 한 곳에 묶여 그쪽이 죽으면 남는 것은 EC2의 파일 로그뿐이고, 그 파일은 Grafana로 백필되지 않는다. 실제로 조사할 때 SSM으로 EC2에 들어가 직접 읽어야 했다. 정리 뒤에도 `CloudWatchAgentServerPolicy`는 `heymoa-ec2-role`에 붙어 있어 IAM이 완전히 깨끗하지는 않다.

## 이후
2026-07-30 전사 끊김 조사 시점에 "CloudWatch 로그 그룹은 **0개**"임이 확인됐고
그 조사 자체를 SSM으로 EC2에 들어가 파일 로그를 직접 읽는 방식으로 수행해야 했다.
되돌리려면 `systemctl start amazon-cloudwatch-agent` 한 줄이다
(`CloudWatchAgentServerPolicy`가 `heymoa-ec2-role`에 아직 붙어 있다).
