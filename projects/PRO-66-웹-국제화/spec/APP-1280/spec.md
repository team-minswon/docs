# APP-1280 — 랜딩 영어판과 한국어 문구 정리

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1280/랜딩-영어판과-한국어-문구-정리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

랜딩(`components/heymoa/landing/`, 28개 파일)과 사이트 제목·설명·키워드(`lib/site.ts`), 루트 공유 이미지 alt가 한국어 문장을 코드에 담고 있습니다. 랜딩 헤드라인은 해요체와 합니다체가 섞여 있습니다. 이 이슈가 끝나면 `/en`이 영어 랜딩이 되고, 마일스톤 1을 사람이 화면으로 확인할 수 있습니다.

## 하는 것

- [ ] 랜딩 문구를 언어 파일로 옮기면서 한국어 원문을 `architecture.md` 문구 기준(합니다체, 나열·글머리표 정리)으로 다시 씁니다
- [ ] 영어 문구를 같은 기준으로 씁니다
- [ ] 사이트 제목·설명·키워드, OpenGraph `locale`, 루트 공유 이미지 alt, 구조화 데이터의 `inLanguage`를 언어별로 냅니다
- [ ] 랜딩 이름공간을 영어 키 완전성 테스트 대상에 더합니다

## 안 하는 것

* 다운로드·약관·가이드: I03, I04
* 랜딩 디자인·구성 변경. 문장 길이가 달라 깨지는 배치만 고칩니다

## 완료 기준

- [ ] `/en`의 본문, `<title>`, description, OpenGraph가 영어이고 화면 검사에서 한국어가 남지 않습니다
- [ ] `/` 랜딩에서 한 화면 안 해요체·합니다체 혼용, 가운뎃점 명사 나열, 한두 줄짜리 글머리표 안내가 없습니다(바뀐 문장 목록을 PR에 첨부)
- [ ] 1440px·1024px에서 영어·한국어 랜딩이 넘치거나 겹치지 않습니다
- [ ] `pnpm verify`, `pnpm test:run`이 통과합니다
- [ ] **사람 확인**: 배포 뒤 `/en`, 푸터 언어 전환, 영어 404, 한국어 기존 주소를 사람이 화면으로 확인하고 이슈에 남깁니다. 이 확인이 마일스톤 2·3 web 이슈의 착수 조건입니다

## 위험과 열린 질문

* 요청·질문 문장의 높임 꼴 결정(프로젝트 문서 README 열린 결정)이 이 이슈부터 적용됩니다. 착수 전에 닫습니다

---

* 선행: <issue id="95840958-865a-49e4-a562-0400a4fbe852" label="APP-1279" href="https://linear.app/minswon/issue/APP-1279/%EC%9B%B9-%EA%B5%AD%EC%A0%9C%ED%99%94-%EA%B8%B0%EB%B0%98%EA%B3%BC-%EB%A7%88%EC%BC%80%ED%8C%85-%EB%A3%A8%ED%8A%B8-%EB%B6%84%EB%A6%AC" />
* 후속: <issue id="093295fd-ff31-40a0-b429-0c7c3b23822b" label="APP-1281" href="https://linear.app/minswon/issue/APP-1281/다운로드약관개인정보처리방침-영어판" />, <issue id="a4f66cd0-188c-4ae8-b409-566aee8fdc04" label="APP-1282" href="https://linear.app/minswon/issue/APP-1282/사용-가이드-영어판과-언어별-검색계측" />, <issue id="9840eae5-b7c7-46aa-8985-b6672fc1db4c" label="APP-1285" href="https://linear.app/minswon/issue/APP-1285/제품-면-언어-결정과-계정-언어-연동" />
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(문구 기준), `projects/PRO-66-웹-국제화/docs/rollout.md`

Source: PRO-66-I02 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I02-landing-en.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 dfb440c7-30eb-4960-866c-a6f7333bcbbd

```json
{
  "id": "dfb440c7-30eb-4960-866c-a6f7333bcbbd",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:14.470Z",
  "updatedAt": "2026-10-21T13:18:14.448Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/f5a73c43 (dev·main, 2026-10-21)

**된 것**
- `/en` 랜딩이 영어로 보이고(한글 0건 e2e), 한국어 랜딩 문구를 합니다체로 정리했습니다
- 영어 히어로에서 버튼이 두 줄로 밀리던 것(오른쪽 칸 440px), 말풍선 줄꺾임, 외톨이 줄을 고쳤습니다

**안 된 것**
- 영어 문구 원어민 검수는 하지 않았습니다
- 제품 앱과 어긋나는 랜딩 입력창 안내 문구는 I07/I08에서 맞춰야 합니다(보류)

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1280",
  "uuid": "e0cae22b-916d-419f-9245-32b8931701d2",
  "title": "랜딩 영어판과 한국어 문구 정리",
  "projectMilestone": {
    "id": "472b1c54-1de6-49a0-a5d5-bf36d159b689",
    "name": "1 · 국제화 기반과 랜딩"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1280/랜딩-영어판과-한국어-문구-정리",
  "gitBranchName": "feature/app-1280-랜딩-영어판과-한국어-문구-정리",
  "createdAt": "2026-10-21T11:23:45.698Z",
  "updatedAt": "2026-11-07T04:52:28.508Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T13:18:15.811Z",
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Feature"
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
      "startedAt": "2026-10-21T11:23:45.698Z",
      "endedAt": "2026-10-21T13:18:15.821Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T13:18:15.821Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      },
      {
        "id": "APP-1282",
        "title": "사용 가이드 영어판과 언어별 검색·계측"
      },
      {
        "id": "APP-1281",
        "title": "다운로드·약관·개인정보처리방침 영어판"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1279",
        "title": "웹 국제화 기반과 마케팅 루트 분리"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1516",
        "title": "영어 랜딩 시연의 범례 쪽지와 손글씨 겹침 정정"
      },
      {
        "id": "APP-1291",
        "title": "영어판이 PUBLISHED_LOCALES 를 켜기 전까지 noindex 이고 sitemap·hreflang 에서 빠진다"
      }
    ],
    "duplicateOf": null
  }
}
```
