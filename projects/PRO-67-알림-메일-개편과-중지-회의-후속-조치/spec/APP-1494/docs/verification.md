# SES 반송 진단 검증

조사일: 2026-11-04 (KST)

관련 이슈: [APP-1494](https://linear.app/minswon/issue/APP-1494) · 설계: [spec](../spec.md)

## 구현과 운영 정본

- 애플리케이션: [server PR #551](https://github.com/team-minswon/heymoa-server/pull/551)
- 큐별 정책과 원문 로그 차단 순서: [server PR #552](https://github.com/team-minswon/heymoa-server/pull/552)
- 운영 절차·보존 기간·롤백: server `deploy/app/README.md`의 「SES 전달 이벤트 진단」
- 큐·정책·경보의 정본: server `deploy/app/ses-feedback.yml`

## 코드 검증

`./gradlew spotlessCheck build`가 통과했다. 전체 4,284개 테스트에서 실패·오류가 없었다.
새 단위 시험은 정상 전달·반송·여러 수신 도메인·중복·비정상 입력·허용 목록 밖의 값·삭제 실패를 확인한다.
실제 SQS 통합 시험은 정상 문자열 수신·수동 삭제와 파싱 실패의 재전달·DLQ 이동을 확인하며,
프레임워크 로그에도 시험 주소·본문이 남지 않는지 검사한다.

사용자 지정 `gpt-6.1-sol`, reasoning medium, service tier priority 적대적 리뷰에서
PR #551의 `9a2a877b`, PR #552의 최종 `0a8298bb` 모두 P1·P2가 없었다. 리뷰 원문은 각 PR 댓글에 있다.

## 인프라 검증

CloudFormation 스택 `heymoa-ses-feedback`이 `CREATE_COMPLETE`가 됐다.
실제 큐 속성에서 SSE-SQS 암호화와 템플릿의 보존 기간이 적용됐음을 확인했다.
EventBridge 규칙의 대상은 전용 진단 큐이며 전송 실패의 DLQ도 연결돼 있다.
IAM 시뮬레이션에서 server task role의 일반 큐 수신·삭제는 허용되고 DLQ 수신·삭제는 거부됐다.

SQS는 한 정책 statement에 복수 리소스를 허용하지 않는다. 큐와 DLQ에 각자 정확한 ARN 하나를 담은
정책을 적용한다. `validate-template`만으로는 이 서비스 제약을 검사하지 못하므로 실제 스택 생성 결과를 함께 확인해야 한다.

기존 `heymoa-ses-events`의 원문 Logs 대상을 제거하고 규칙을 껐다. 기존 로그 그룹의 데이터는 삭제하지 않았다.
SES의 기존 CloudWatch 대상과 건수·비율 경보는 유지했다. EventBridge 대상에는 렌더링 실패도 포함했다.

## 운영 검증

server `heymoa-server:155`에 애플리케이션 커밋 `8171376a`를 배포했다.
배포 워크플로가 성공했고 ECS rollout `COMPLETED`, 실행 2개·대기 0개, ALB healthy 2개를 확인했다.
인프라 정본의 큐 정책 수정은 `5e38944b`이며 애플리케이션 코드는 바꾸지 않았다.
배포 직전 SSM 경유 읽기 전용 세션으로 `transcription_sessions status='ACTIVE'`가 0건임을 확인했다.

00:14 KST에 SES 메일박스 시뮬레이터 반송을 한 번 요청했다. 실수신자에게 보내지 않았다.
SES 접수 ID는 `010c01a1a1f96c32-98dcb4a0-5e9c-4ac9-a58f-99107d767559-000000`이다.
같은 ID가 `SEND` INFO와 `BOUNCE` ERROR에 모두 남았다. 반송 로그에는
`domain=simulator.amazonses.com`, `bounceType=Permanent`, `bounceSubType=General`, `statusCode=5.1.1`이 있었다.
수신 주소 전체·헤더·본문·원문 진단 코드는 없었다. 처리 뒤 일반 큐의 대기·처리 중 메시지와 DLQ 적재는 없었다.

- 00:15:21: [상세 진단 알림](https://heymoa.grafana.net/a/grafana-irm-app/alert-groups/I18E9RBCS9PNG)이 Slack #alert에 도착했다.
- 00:15:48: [기존 반송 건수 알림](https://heymoa.grafana.net/a/grafana-irm-app/alert-groups/ID3JJF8BWGNDU)이 같은 채널에 도착했다. CloudWatch에서도 반송 1건으로 ALARM 전환을 확인했다.
- 00:20:22: 상세 진단 알림이 소스에 의해 자동 해제됐다. 이후 추가 반송과 예상하지 않은 서버 ERROR는 없었다.
- 00:30:50: 기존 건수 알림도 소스에 의해 자동 해제됐다. CloudWatch는 00:30:47에 OK로 돌아왔다. 기존 경보 규칙을 유지한 상태에서 두 시험 알림 모두 해제된 것을 확인했다.

기존 오류 알림은 ID를 마스킹하고 긴 메시지를 줄인다. Slack에는 도메인·유형·상태 코드가 보이며,
전체 SES 발송 ID는 알림의 「로그 보기」 링크에서 확인한다.

기존 CloudWatch 경보는 결측 구간에서 추가 과거 실측값도 평가할 수 있어 해제가 표기된 주기보다
늦을 수 있다([AWS 결측 데이터 평가](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/alarms-and-missing-data.html)).
시험 뒤 경보를 강제로 해제하거나 0 지표를 발행하지 않고 원래 평가 결과를 확인한다.

시험 시각 이후 서버 CloudWatch 로그에서 시험 주소가 검색되지 않았다.
`SEND`와 `BOUNCE`의 Tempo 트레이스도 각각 실제 span을 확인했으며 시험 주소·제목·본문이 없었다.
이 검증은 해당 시험 로그와 두 트레이스 표본에 대한 확인이다.

## 검증 한계

과거 이벤트는 소급 수집하지 않는다. 11월 3일 기존 반송의 수신자·사유는 현재 기록으로 확정할 수 없다.
SES → EventBridge의 최선형 전달과 큐의 중복 전달을 수용하며, 이 경로는 완전한 메일 전달 원장이 아니다.
업무 상태나 재발송을 수행하지 않는다. 운영에 비동기 삭제 장애를 주입하지 않았다.
