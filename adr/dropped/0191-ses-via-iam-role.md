- 날짜: 2026-08-04 (근거: APP-377 생성일 = 완료일, Linear 문서 「EC2 IAM Role에 SES 권한 추가」 생성일과 동일)
- 상태: 유효
- 영역: infra
- 관련 이슈: APP-148, APP-183, APP-377

## 요약
초대 메일 SES 발송을 배선하면서 배포 문서가 액세스 키 발급을 안내하고 있었지만 프로덕션은 이미 EC2 IAM Role로 Secrets Manager를 읽고 있었다. 액세스 키를 새로 만들지 않고 `heymoa-ec2-role`에 인라인 정책 `heymoa-ses-send`를 추가해 IMDS 임시 자격증명으로 SES를 부른다. 장기 크리덴셜을 새로 만들지 않는다는 이유다. 배포 문서도 실제와 맞게 고친다.

## 맥락
초대 메일 SES 발송을 실제로 배선하는 단계에서 배포 문서가 액세스 키를 발급받아 넣는 것처럼
적혀 있었다. 프로덕션은 이미 EC2 IAM Role로 Secrets Manager를 읽고 있었다
(APP-377 제목이 이 불일치 자체다).

## 결정
액세스 키를 새로 만들지 않는다. `heymoa-ec2-role`에 인라인 정책 `heymoa-ses-send`를 추가해
IMDS 임시 자격증명으로 SES를 부른다. 기존 `heymoa-server-secret-read`(`secretsmanager:GetSecretValue`)와
같은 방식이다. 배포 문서도 실제와 맞게 고친다.

## 대안
- Access Key 발급 — 장기 크리덴셜을 새로 만들지 않는다는 이유로 기각.

## 감수한 것
- 발송 권한이 EC2 인스턴스에 묶인다. EC2 밖(로컬·다른 런타임)에서는 같은 경로로 SES를 부를 수 없다.
- `heymoa-ec2-role` 하나에 권한이 계속 쌓여 인스턴스에서 코드를 실행할 수 있는 사람이 Secrets Manager와 SES를 함께 갖는다.

## 이후
`heymoa-ec2-role`이 인라인 정책 둘(`heymoa-server-secret-read`, `heymoa-ses-send`)과
관리형 `CloudWatchAgentServerPolicy`를 갖게 됐다. 마지막 것은 CloudWatch 철수 이후에도
붙어 있는 잔재다.
