# APP-1386 — 후속 운영 보안 — CloudTrail · GuardDuty · RDS 비밀 회전·삭제 보호 · /internal ALB 차단

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1386](https://linear.app/minswon/issue/APP-1386/후속-운영-보안-cloudtrail-guardduty-rds-비밀-회전삭제-보호-internal-alb-차단). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

삭제·보관과 직접 걸리지는 않지만 같은 조사에서 나온 운영 보안 공백이다. CloudTrail trail이 없어 운영자의 비밀 조회·SSM 명령이 기본 90일 이벤트 기록에만 남고 GuardDuty는 꺼져 있다. RDS 마스터 비밀 회전이 꺼져 있고(README는 「7일마다」라고 적음) 삭제 보호도 꺼져 있다. ALB 443 리스너는 경로 조건 없이 모두 전달해 `/internal/**`가 인터넷에 열려 있고, 정적 토큰 하나가 새면 노트 id만으로 전사·분석 본문을 읽을 수 있다. 다른 단계와 독립이라 한 이슈로 묶어 여유가 될 때 처리한다.

## 하는 것

- [ ] 다중 리전 CloudTrail trail(로그 파일 검증 켬)을 전용 S3 버킷에 둔다. `heymoa-audio` `notes/`에 S3 데이터 이벤트(또는 서버 접근 로그)를 비용 확인 뒤 켠다. GuardDuty를 켠다
- [ ] RDS: 회전을 켜기 전에 server·ai가 회전 뒤 새 비밀로 다시 접속하는지 확인하고, 되면 회전을 켠다(아니면 앱 쪽 대책을 따로 남긴다). `DeletionProtection`을 켠다
- [ ] ALB: 차단 전 접근 로그로 외부에서 `/internal`을 부르는 정상 호출이 없는지 확인하고(pyannote 웹훅 경로 포함), `/internal/*` 고정 응답(403·404) 규칙을 기본 전달보다 앞에 둔다
- [ ] heymoa-server `deploy/app/README.md`를 실제 값으로 고친다

## 안 하는 것

* pgaudit·운영자 DB 계정 분리·RLS: 범위 밖
* 음성 버킷 정책·수명주기: <issue id="a10e38b6-a9c7-4255-ba33-33ea4155d1cf" href="https://linear.app/minswon/issue/APP-1375/heymoa-audio-음성-30일-수명주기와-버킷-정책-강화">APP-1375</issue>

## 완료 기준

- [ ] `describe-trails`·`get-event-selectors`·`guardduty list-detectors` 결과가 이슈에 있다
- [ ] `describe-secret`의 회전 설정과 `describe-db-instances`의 삭제 보호가 켜짐이고, 회전 한 번 뒤 server·ai가 정상 접속한다
- [ ] 외부에서 `/internal/...` 요청이 ALB에서 거절되고 ai→server 내부 호출은 정상이다

---

* 대상: 운영 설정 · 담당: 에이전트(사람 승인 뒤 AWS CLI 적용)
* 선행: 없음
* 후속: 없음
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I15 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I15-ops-security-followups.md` @ `1ce8ca65`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1386",
  "uuid": "e8b50f74-4a34-49e6-adaf-968adb9677bd",
  "title": "후속 운영 보안 — CloudTrail · GuardDuty · RDS 비밀 회전·삭제 보호 · /internal ALB 차단",
  "projectMilestone": {
    "id": "e1612869-b725-4388-8182-30f78f77b689",
    "name": "후속"
  },
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1386/후속-운영-보안-cloudtrail-guardduty-rds-비밀-회전삭제-보호-internal-alb-차단",
  "gitBranchName": "feature/app-1386-후속-운영-보안-cloudtrail-guardduty-rds-비밀-회전삭제",
  "createdAt": "2026-10-22T12:04:32.312Z",
  "updatedAt": "2026-10-23T03:26:53.119Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T03:26:53.083Z",
  "startedAt": "2026-10-23T03:25:57.891Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "Improvement"
  ],
  "attachments": [
    {
      "id": "f3ed02fe-88d0-49a2-823c-7a6f93204a65",
      "title": "[APP-1386] CloudTrail·GuardDuty 켬 — 설정·비용 추정 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/286"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-22T12:04:32.312Z",
      "endedAt": "2026-10-23T03:25:57.911Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-23T03:25:57.911Z",
      "endedAt": "2026-10-23T03:26:53.102Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T03:26:53.102Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1375",
        "title": "heymoa-audio 음성 30일 수명주기와 버킷 정책 강화"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-77",
    "uuid": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
    "name": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-69-데이터-보관-최소화와-계정워크스페이스-삭제-99a804703f9e"
  }
}
```


### 댓글



#### ff2be19d-cfb9-4eb7-8b46-46492a31d47a


```json
{
  "id": "ff2be19d-cfb9-4eb7-8b46-46492a31d47a",
  "attachments": [],
  "createdAt": "2026-10-23T03:27:08.774Z",
  "updatedAt": "2026-10-23T03:27:08.749Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
2026-10-23 CloudTrail·GuardDuty 부분만 적용했습니다(사람 승인 뒤 CLI 로 적용).

**된 것**
- 적용 전 상태: trail 없음(조직 trail 포함, `describe-trails --include-shadow-trails` 결과 빈 목록), GuardDuty detector 없음. Organizations 조회는 권한이 없어 소속 여부는 확인하지 못함
- CloudTrail `heymoa-audit`: 다중 리전, 관리 이벤트(읽기·쓰기), 로그 파일 검증 켬, `IsLogging=true`. 첫 로그는 12:26 KST 에 도착
- 데이터 이벤트는 advanced selector 로 `arn:aws:s3:::heymoa-audio/` 의 GetObject·PutObject·DeleteObject 만 기록. 30일 요청 약 14.4만 건이라 월 약 $0.15
- 로그 버킷 `heymoa-cloudtrail-110080810555`: 퍼블릭 차단, SSE-S3, TLS 강제, 이 trail(SourceArn)만 쓰기 허용, 365일 뒤 만료. CloudWatch Logs 연동은 안 함
- GuardDuty: ap-northeast-2 detector `e591db64816f42c28eae9e9cfde0ed11` ENABLED. 기본 데이터 원본과 S3 보호만 켬. EBS Malware·RDS·Runtime·EKS·Lambda 보호는 끔
- EventBridge `heymoa-guardduty-high`(severity ≥ 7) → SNS `heymoa-alerts`. 토픽 정책에 이 규칙 SourceArn 한정 publish 허용 문장을 추가함
- docs #286 병합: cloud-architecture README 에 한 단락 추가

**안 된 것 / 이번 범위 아님**
- RDS 비밀 회전·삭제 보호, `/internal` ALB 차단, server `deploy/app/README.md` 수정은 이번 범위가 아닙니다
- GuardDuty 다른 리전은 비용 때문에 켜지 않았습니다
- 30일 체험이 끝난 뒤의 GuardDuty 비용은 아직 확인하지 못했습니다. 체험 기간 중 콘솔의 사용량 추정치로 확인해야 합니다
- 경보 경로(→ OnCall → Slack)는 실제 발견으로 시험하지 않았습니다. 샘플 발견을 만들면 #alert 에 알림이 가기 때문입니다
```
