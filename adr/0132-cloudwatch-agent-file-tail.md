- 날짜: 2026-07-27 (근거: Linear 문서 「heymoa-server CloudWatch Logs 도입」 생성일, APP-206 완료일과 동일)
- 상태: 뒤집힘
- 영역: infra
- 관련 이슈: APP-206

## 요약
컨테이너 로그를 CloudWatch로 보내는 표준 경로(docker `awslogs` 드라이버)는 compose·`deploy.sh`·앱 코드를 건드리고 `docker logs`를 죽인다. 그래서 CloudWatch Agent가 이미 있는 바인드 마운트 파일을 tail 하게 해 세 곳을 무변경으로 남겼다. 설정에는 `retention_in_days`와 `multi_line_start_pattern`을 필수로 넣고, `agent.run_as_user`는 나중에 최소 권한으로 내릴 길을 막지 않도록 일부러 비웠다.

## 맥락
컨테이너 로그를 CloudWatch로 보내는 표준 경로는 docker의 `logging.driver`를 `awslogs`로 바꾸는 것이다.
그러면 compose·`deploy.sh`·앱 코드를 건드려야 하고 `docker logs`가 죽는다.
콘솔과 파일을 둘 다 수집하면 같은 로그에 이중으로 과금되는 함정도 있다.

## 결정
CloudWatch Agent가 이미 있는 바인드 마운트의 로그 **파일을 tail** 하게 한다.
compose·`deploy.sh`·앱 코드 무변경, `docker logs`도 살아남는다.
설정에서는 `retention_in_days`와 `multi_line_start_pattern`을 필수로 넣는다.
로그 그룹 기본값이 "만료 없음"이고, `CloudWatchAgentServerPolicy`에 `logs:PutRetentionPolicy`가
포함돼 있어 수동 단계가 통째로 사라진다. 반대로 `agent.run_as_user`는 **명시하지 않는다** —
root로 박아두면 나중에 최소 권한으로 내릴 길만 막힌다.

## 대안
- docker `logging.driver`를 `awslogs`로 교체 — 세 곳을 고쳐야 하고 `docker logs`를 잃는다.
- 콘솔 + 파일 이중 수집 — 같은 로그에 두 번 과금.

## 감수한 것
표준 경로에서 벗어나 EC2 호스트에 CloudWatch Agent라는 별도 구성요소를 하나 더 두게 됐다. 로그가 파일로 떨어진 뒤에 읽히므로 수집이 파일 경로·바인드 마운트 유지에 묶이고, `multi_line_start_pattern`이 어긋나면 스택트레이스가 줄 단위로 쪼개진다. `CloudWatchAgentServerPolicy` 관리형 정책도 세분화 없이 통째로 붙였다.

## 이후
도입 다음 날(2026-07-28) CloudWatch 자체가 걷혔다. 이 결정은 그와 함께 무효가 됐다
→ 「CloudWatch Logs를 걷어내고 관측을 Grafana Cloud로 단일화한다」.
`CloudWatchAgentServerPolicy` 관리형 정책은 `heymoa-ec2-role`에 아직 붙어 있고,
되돌리려면 `systemctl start amazon-cloudwatch-agent` 한 줄이라고 cloud-architecture.md §3이 적어둔다.
