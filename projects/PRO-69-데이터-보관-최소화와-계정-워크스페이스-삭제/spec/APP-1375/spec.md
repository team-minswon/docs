# APP-1375 — heymoa-audio 음성 30일 수명주기와 버킷 정책 강화

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1375/heymoa-audio-음성-30일-수명주기와-버킷-정책-강화)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

`heymoa-audio`의 수명주기 규칙은 `share-mails/` 30일 하나뿐이고 음성과 미완료 멀티파트 조각에는 규칙이 없다. 버전 관리는 꺼져 있다(2026-10-22 실측). 켜져 있으면 지워도 이전 버전이 남아 삭제가 숨김이 된다. 음성 전용 버킷은 따로 만들지 않고 암호화는 SSE-S3를 유지한다(사용자 결정). 기존 버킷에 접두어 수명주기와 정책 강화만 건다. 이 이슈가 끝나면 어떤 이유로 남은 음성도 30일 뒤 지워지고 버킷 접근이 서버 태스크 역할로 좁혀진 것이 기록된다.

## 하는 것

- [ ] `notes/` 접두어에 30일 만료 규칙을 더한다(`share-mails/` 규칙은 유지). `notes/warmup/`을 같은 규칙에 넣을지 확인한다
- [ ] 버킷 전체에 미완료 멀티파트 업로드 정리 규칙(짧은 기간)을 더한다
- [ ] 버전 관리가 꺼져 있음을 다시 확인한다. 켜져 있으면 비현재 버전 만료도 건다
- [ ] 버킷 정책을 강화한다: TLS 강제 유지, 퍼블릭 차단 4개·ACL 끔 확인, 서버 태스크 역할만 Put/Get/Delete/List 하도록 최소 권한을 확인하고 넓은 허용이 있으면 좁힌다
- [ ] 암호화가 SSE-S3(버킷 키)인지 확인하고 그대로 둔다. pyannote 전달이 1시간 presigned URL뿐인지 확인한다
- [ ] 적용한 규칙과 확인 명령을 heymoa-server `deploy/app/README.md`의 S3 절에 반영한다(「음성 수명주기 없음(보류)」 문장 정정)

## 안 하는 것

* 음성 전용 버킷 분리·서버 버킷 설정 분리: 하지 않는다(사용자 결정)
* SSE-KMS 전환: 하지 않는다(사용자 결정)
* CloudTrail·S3 데이터 이벤트: 후속(<issue id="e8b50f74-4a34-49e6-adaf-968adb9677bd" label="APP-1386" href="https://linear.app/minswon/issue/APP-1386/후속-운영-보안-cloudtrail-guardduty-rds-비밀-회전삭제-보호-internal-alb-차단" />)

## 완료 기준

- [ ] `aws s3api get-bucket-lifecycle-configuration` 결과에 `share-mails/`·`notes/`·미완료 멀티파트 규칙이 있다
- [ ] `get-bucket-versioning`이 꺼짐, `get-bucket-encryption`이 SSE-S3, `get-bucket-policy`·`get-public-access-block` 결과가 이슈에 있다
- [ ] README의 S3 절이 실제 규칙과 같다

---

* 대상: 운영 설정 · 담당: 에이전트(사람 승인 뒤 AWS CLI 적용)
* 선행: 없음
* 후속: <issue id="f619e20d-523a-465d-9b0d-33eb4256b81f" label="APP-1376" href="https://linear.app/minswon/issue/APP-1376/차다인-님-문의-답변-발송" />, <issue id="9e40c091-80f0-43e1-9d82-5cf363d0de46" label="APP-1385" href="https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거" />
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I04 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I04-ops-audio-lifecycle-policy.md` @ `1ce8ca65`
```

### Linear 댓글 원문

#### 댓글 3e24036a-486e-4e1f-b202-83ba77739d84

```json
{
  "id": "3e24036a-486e-4e1f-b202-83ba77739d84",
  "attachments": [],
  "createdAt": "2026-10-22T15:08:30.404Z",
  "updatedAt": "2026-10-22T15:08:30.343Z",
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
## 운영 적용 (2026-10-23 00:06 KST, `--profile heymoa`)

적용 전 설정은 JSON 으로 백업했고(에이전트 scratchpad `app-1375/*.before.json`), 되돌리기는 `ROLLBACK.sh`(수명주기를 `share-mails-30d` 하나로, 정책을 TLS Deny 하나로).

| 항목 | 전 | 후 |
|---|---|---|
| 버전 관리 | 빈 출력(한 번도 안 켬) | 그대로 — 꺼짐 확인 |
| 암호화 | SSE-S3(AES256) + 버킷 키, SSE-C 차단 | 그대로 |
| 퍼블릭 차단 | 4개 true, `BucketOwnerEnforced`(ACL 끔) | 그대로 |
| 수명주기 | `share-mails-30d` | `share-mails-30d` · `notes-recording-30d`(`notes/` 30일) · `abort-incomplete-multipart-1d`(버킷 전체) |
| 버킷 정책 | `DenyInsecureTransport` | + `DenyObjectReadWriteExceptServerTask`(태스크 역할 밖 `GetObject`·`GetObjectVersion`·`PutObject`·`RestoreObject` Deny) |

- IAM 확인: `heymoa-audio` 를 허용하는 역할은 `heymoa-ecs-task-role`(Put/PutTagging/Get/Delete + ListBucket) 하나뿐. ai·lab·loadgen·배포 역할은 다른 버킷이거나 S3 없음. 넓은 허용은 관리자 SSO 뿐이라 정책으로 객체 읽기·쓰기를 막고 목록·삭제는 남겼다.
- 정책 시뮬레이션(`simulate-principal-policy` + 새 정책): 태스크 역할 Get/Put/Delete/List 허용, SSO 역할 Get/Put explicitDeny·Delete/List 허용. 적용 뒤 SSO 로 `head-object` 거부 확인.
- `notes/warmup/` 은 서버가 목록만 읽고(`AudioStoreWarmup`) 쓰지 않아 객체 0개 — `notes/` 규칙에 그대로 포함.
- pyannote 전달은 `AssembleDiarizationJobService.PRESIGN_TTL` 1시간 presigned URL 하나뿐(태스크 역할 서명이라 새 정책에서도 통과).
- 적용 시점 버킷: `notes/*/sessions/` 51,898개(11.9GB), `notes/*/merged/` 162개(5.1GB), `share-mails/` 4개, 녹음이 있는 노트 176개.
- README S3 절 정정: server 브랜치 `feature/app-1374-recording-purge` 커밋 `21ab7ba7d`(PR 은 APP-1374 와 묶음).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1375",
  "uuid": "a10e38b6-a9c7-4255-ba33-33ea4155d1cf",
  "title": "heymoa-audio 음성 30일 수명주기와 버킷 정책 강화",
  "projectMilestone": {
    "id": "2356eab2-c75a-47ad-b0e8-63534172d939",
    "name": "2 · 음성 남기지 않기"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1375/heymoa-audio-음성-30일-수명주기와-버킷-정책-강화",
  "gitBranchName": "feature/app-1375-heymoa-audio-음성-30일-수명주기와-버킷",
  "createdAt": "2026-10-22T12:03:58.765Z",
  "updatedAt": "2026-10-22T15:37:40.638Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T15:37:40.609Z",
  "startedAt": "2026-10-22T15:04:52.023Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-22T12:03:58.765Z",
      "endedAt": "2026-10-22T15:04:52.049Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T15:04:52.049Z",
      "endedAt": "2026-10-22T15:37:40.630Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T15:37:40.630Z",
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
    "blocks": [
      {
        "id": "APP-1385",
        "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거"
      },
      {
        "id": "APP-1376",
        "title": "차다인 님 문의 답변 발송"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1374",
        "title": "회의 음성 삭제 — 화자 분리 종결 뒤 녹음 전용 삭제 · 기존 음성 일괄 삭제"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1375",
  "uuid": "a10e38b6-a9c7-4255-ba33-33ea4155d1cf",
  "title": "heymoa-audio 음성 30일 수명주기와 버킷 정책 강화",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:03:58.765Z",
  "updatedAt": "2026-10-22T15:37:40.638Z",
  "url": "https://linear.app/minswon/issue/APP-1375/heymoa-audio-음성-30일-수명주기와-버킷-정책-강화"
}
```
