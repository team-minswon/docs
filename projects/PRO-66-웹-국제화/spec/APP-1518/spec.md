# APP-1518 — 영어 신규 가입의 기본 워크스페이스 이름과 공유 메일 제목이 한국어로 남습니다

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1518/영어-신규-가입의-기본-워크스페이스-이름과-공유-메일-제목이-한국어로-남습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

화면과 시스템 메일 본문은 영어를 지원하지만 신규 가입 기본 워크스페이스 이름은 한국어 접미사로 생성됩니다. 회의록 공유 메일도 수신자별 영어 본문과 달리 제목·첨부 파일명은 한국어로 남습니다.

## 하는 것

- [ ] 웹·데스크톱 가입 요청의 언어를 인증 왕복에서 보존하고 신규 사용자와 기본 워크스페이스 생성에 반영합니다.
- [ ] 수신자별로 정한 메일 언어를 제목과 첨부 파일명에도 적용합니다.

## 안 하는 것

* 기존 사용자가 저장하거나 변경한 워크스페이스·회의록 이름을 일괄 번역하지 않습니다.
* 사용자가 첨부한 PDF 본문을 서버에서 번역하지 않습니다.

## 완료 기준

- [ ] 영어 가입은 영어 기본 워크스페이스 이름을 생성하고 한국어·언어 미지정 가입은 기존 정책대로 동작합니다.
- [ ] 한국어·영어 수신자가 섞인 공유 메일에서 본문·제목·첨부 이름의 언어가 일치합니다.
- [ ] OAuth 언어 보존과 기본 이름·메일 회귀 테스트 및 서버 빌드가 통과합니다.

---

* 선행: <issue id="90fb8591-c090-47f5-a9db-58ff7199d524" label="APP-1283" href="https://linear.app/minswon/issue/APP-1283/사용자-언어-설정과-데스크톱-인증-완료-화면-현지화" />·<issue id="5b9201e3-59cd-4ada-96e9-c1e8c6d6ef0f" label="APP-1509" href="https://linear.app/minswon/issue/APP-1509/시스템-메일이-받는-사람의-언어와-상관없이-한국어로만-나갑니다" /> 완료
* 후속: 웹 메일 미리보기 정합성 수정
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 우선순위: 3 Medium — 영어 경로에서 남은 사용자 노출 문구 수정입니다.
```

### Linear 댓글 원문

#### 댓글 3576fdf1-46ab-492f-9bd3-357811f3ec2f

```json
{
  "id": "3576fdf1-46ab-492f-9bd3-357811f3ec2f",
  "attachments": [],
  "createdAt": "2026-11-09T06:40:25.007Z",
  "updatedAt": "2026-11-09T06:40:24.980Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
구현·로컬 squash·dev push 및 운영 Fargate 배포를 완료했습니다. GitHub PR은 만들지 않았습니다.

- 생성 문구: https://github.com/team-minswon/heymoa-server/commit/2c5980c61a9697f8be9943ed3738d3b6fb7fbbfd
- 배포 이미지: https://github.com/team-minswon/heymoa-server/commit/913357418d6dbc03e0399024cdd6f8a8be71d18e
- 운영 배포: https://github.com/team-minswon/heymoa-server/actions/runs/42571687256 (ECS task definition 163, 2/2 healthy, rollout 완료)

신규 가입의 언어를 state와 묶어 계정·기본 워크스페이스 이름에 적용하고 기존 계정·이름은 보존합니다. 공유 메일 제목·본문·첨부 파일명은 받는 사람 계정 언어를 따릅니다. 데스크톱 로그인은 앱 언어, 외부 연동은 계정 언어를 유지하며 앱이 받는 authorizeUrl 형식은 바꾸지 않았습니다. 새 DB 마이그레이션은 없습니다.

검증: 전체 spotlessCheck build 통과, 언어별 신규 가입·기존 계정 보존·혼합 수신자 메일·OAuth state·구버전 DTO 경계 테스트 통과, Claude·Codex 리뷰 반영. 이미지 빌드의 기존 OpenTelemetry 다운로드 504는 고정 버전·SHA256을 유지한 제한 재시도로 보완했고 새 CI는 성공했습니다.

사용자 요청으로 CloudWatch·Grafana MCP·RDS 읽기 전용으로 배포 영향을 확인했습니다. 앱 ERROR 0, 새 태스크·ALB healthy, Grafana 알림 8개 normal/ok입니다. 기동 시 기존에도 있던 Envoy 경고와 실사용 세션 1건의 재연결/봉인 상태는 따로 확인했으며, 사용자가 확인 후 조사 종료를 지시했습니다. DB 변경 없이 ROLLBACK했고 임시 SSM 터널과 lab 인스턴스도 원상 정리했습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1518",
  "uuid": "04045607-7cea-415c-8c16-dd3d8d41c626",
  "title": "영어 신규 가입의 기본 워크스페이스 이름과 공유 메일 제목이 한국어로 남습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1518/영어-신규-가입의-기본-워크스페이스-이름과-공유-메일-제목이-한국어로-남습니다",
  "gitBranchName": "feature/app-1518-영어-신규-가입의-기본-워크스페이스",
  "createdAt": "2026-11-09T05:15:28.165Z",
  "updatedAt": "2026-11-09T06:40:27.103Z",
  "archivedAt": null,
  "completedAt": "2026-11-09T06:40:27.089Z",
  "startedAt": "2026-11-09T05:15:28.256Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Bug"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-09T05:15:28.165Z",
      "endedAt": "2026-11-09T06:40:27.098Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-09T06:40:27.098Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "minswon",
  "assigneeId": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1283",
        "title": "사용자 언어 설정과 데스크톱 인증 완료 화면 현지화"
      },
      {
        "id": "APP-1509",
        "title": "시스템 메일이 받는 사람의 언어와 상관없이 한국어로만 나갑니다"
      },
      {
        "id": "APP-1287",
        "title": "데스크톱 앱 언어 선택과 앱 문구 영어판"
      },
      {
        "id": "APP-1519",
        "title": "영어 로그인 언어 전달과 회의록 공유 메일 미리보기 정합성 수정"
      }
    ],
    "duplicateOf": null
  }
}
```
