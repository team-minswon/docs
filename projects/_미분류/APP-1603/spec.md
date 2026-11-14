# APP-1603 — 모바일 사용 가이드의 상단 버튼과 설치 탭이 화면 밖으로 넘칩니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1603/모바일-사용-가이드의-상단-버튼과-설치-탭이-화면-밖으로-넘칩니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

SEO 점검 중 데스크톱 가이드를 375px 화면으로 열면 문서 폭이 455px까지 늘어나 가로 스크롤이 생겼습니다. 상단의 다운로드·시작 버튼 묶음이 검색과 로고를 밀고, 설치 탭의 자동 최소 너비가 긴 명령어 폭을 유지합니다. 한국어·영어 모두 공용 컴포넌트를 사용합니다. 읽기는 가능하지만 모바일 가독성을 해쳐 우선순위는 Medium입니다.

## 하는 것

- [X] 좁은 상단바에서 로고·검색·시작 동작을 유지하고 다운로드 보조 버튼을 데스크톱 폭에 표시합니다. 본문의 다운로드 링크는 유지합니다.
- [X] 설치 탭의 최소 너비를 화면에 맞추고 긴 명령어 스크롤은 코드 블록 안에 한정합니다.
- [X] 두 언어의 좁은 화면에서 본문 넘침, 검색 접근, 설치 탭 전환을 검사합니다.

## 안 하는 것

* 색상·폰트·탐색 구조를 새로 디자인하거나 언어별 문구를 줄이지 않습니다.
* 서버 데이터나 색인 정책을 변경하지 않습니다.

## 완료 기준

- [X] 한국어·영어 320px·375px에서 문서 가로 스크롤이 없습니다.
- [X] 검색 버튼이 접근 가능한 이름을 유지하고 탭 내용을 읽을 수 있습니다.
- [X] 기존 큰 화면과 필수 검증이 통과하고 별도 커밋으로 통합합니다.

관련: <issue id="ae35fd53-3f08-4cc3-8e9a-80d2e27d11f0" label="APP-1601" href="https://linear.app/minswon/issue/APP-1601/데스크톱-공개-가이드가-예전-팝업과-자동-업데이트-기본값을-안내합니다" />
```

### Linear 댓글 원문

#### 댓글 fc5cb86d-d8af-45ee-9d26-edefca731a98

```json
{
  "id": "fc5cb86d-d8af-45ee-9d26-edefca731a98",
  "attachments": [],
  "createdAt": "2026-11-12T08:19:36.554Z",
  "updatedAt": "2026-11-12T08:47:27.807Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/0b6d28752510c7531ed881a247d48cd66424ffb8

**된 것**
좁은 화면에서는 상단 로고·검색을 아이콘으로 표시하고 접근 가능한 이름을 유지합니다. 다운로드 보조 버튼은 큰 화면에 두며, 본문의 설치·다운로드 링크는 그대로입니다. 기존 상단 높이·색상·폰트와 큰 화면 배치를 유지했습니다. 설치 탭의 겹친 그리드에 minmax(0,1fr), 각 패널에 min-w-0를 적용해 긴 명령어가 문서 전체를 밀지 않습니다. 탭 높이 보존과 코드 안 가로 스크롤을 유지합니다.

한국어·영어 각각 320px·375px에서 문서 너비 일치, 로고·검색의 화면 내 위치, Mac/Windows 탭 전환, 검색 입력 포커스를 자동 검사했습니다. 375px 실제 캡처도 두 언어를 확인했습니다. 처음 375px→455px 넘침은 수정 후 375px로 일치합니다.

**검증**
최종 전체 단위 301파일·3,671개, 타입 검사, 린트 오류 0(기존 경고 2), 별도 운영 빌드 통과입니다. 전체 브라우저 309개·인증 11개·OAuth 27개가 모두 통과했고, 기존 1440/1024 탭 높이·검색 전환 검사도 유지됩니다. dev에 이슈별 squash 통합 후 검증한 브랜치와 파일 트리가 동일합니다.

**안 된 것**
사용자 요청에 따라 2026-11-12 운영 배포까지 완료했습니다. 아래 배포 확인을 참고하세요. 실제 모바일 기기·모든 브라우저, 실사용 CWV와 검색 성과 변화는 미측정입니다. 녹음·결제 기능은 바꾸지 않았습니다.

**설계와 달라진 것**
없습니다.

**운영 배포 확인 (2026-11-12)**
사용자 요청으로 검증한 세 커밋을 origin/main에 한 번 push했습니다. 운영 배포 dpl_2SQK1JjPwChcv1VYHcJSCPqY9h7v가 READY이며 heymoa.app·www.heymoa.app에 커밋 0b6d28752510c7531ed881a247d48cd66424ffb8이 연결됐습니다.
한국어 /help/start/desktop과 영어 /en/help/start/desktop에서 새 안내·기본 업데이트 문구·기존 시연 제거·수정일·가이드 검색 색인을 확인했습니다. 운영 사이트맵의 86 URL은 모두 200이며 언어·canonical·색인 허용이 정상입니다. 두 가이드의 ko/en/x-default 대응과 사이트맵 lastmod 2026-11-12가 정상입니다.
팀 프로필 Ego Lite에서 두 언어의 320·375·1440px 문서 폭과 마크업 표시, Mac/Windows 설치 탭·검색 결과를 확인했습니다. 영어판에 의도하지 않은 한글은 없었습니다. Google 실제 URL 테스트는 한국어 오후 5:44, 영어 오후 5:46에 각각 색인 가능·유효한 탐색경로로 통과했습니다. 기존 두 URL도 Google 등록 상태입니다. 새 내용의 Google 검색결과 재수집·순위 변화까지 확인한 것은 아니며 별도 색인 생성 요청은 하지 않았습니다.
해당 배포의 조회 시점 최근 10분 오류·치명 로그는 없었습니다. 실사용 CWV와 실제 모바일 기기 검증은 남아 있습니다.
```

#### 댓글 ed4330f0-6c4d-4ee6-9746-cdeddb7543ce

```json
{
  "id": "ed4330f0-6c4d-4ee6-9746-cdeddb7543ce",
  "attachments": [],
  "createdAt": "2026-11-12T08:13:53.506Z",
  "updatedAt": "2026-11-12T08:13:53.490Z",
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
375px에서 455px 문서 폭과 화면 밖으로 밀린 상단 CTA를 재현했습니다.
기존 색·폰트·높이를 유지하고, 좁은 폭에서는 로고·검색을 아이콘으로 줄이며 데스크톱 다운로드 보조 버튼은 큰 화면에 둡니다.
탭은 최소 너비만 해제해 내부 코드 스크롤을 유지합니다. 두 언어·두 모바일 폭의 실제 브라우저 검사와 필수 게이트를 확인합니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1603",
  "uuid": "b2252f75-04f8-4496-ac36-80baa8c249ff",
  "title": "모바일 사용 가이드의 상단 버튼과 설치 탭이 화면 밖으로 넘칩니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1603/모바일-사용-가이드의-상단-버튼과-설치-탭이-화면-밖으로-넘칩니다",
  "gitBranchName": "feature/app-1603-모바일-사용-가이드의-상단-버튼과-설치",
  "createdAt": "2026-11-12T08:13:30.886Z",
  "updatedAt": "2026-11-12T08:47:27.173Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T08:19:34.979Z",
  "startedAt": "2026-11-12T08:13:30.977Z",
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
      "startedAt": "2026-11-12T08:13:30.886Z",
      "endedAt": "2026-11-12T08:19:34.991Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T08:19:34.991Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1601",
        "title": "데스크톱 공개 가이드가 예전 팝업과 자동 업데이트 기본값을 안내합니다"
      },
      {
        "id": "APP-1602",
        "title": "오디오 미터 50ms 경계 검사가 실제 시계 소수값에 따라 실패합니다"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1603",
  "uuid": "b2252f75-04f8-4496-ac36-80baa8c249ff",
  "title": "모바일 사용 가이드의 상단 버튼과 설치 탭이 화면 밖으로 넘칩니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T08:13:30.886Z",
  "updatedAt": "2026-11-12T08:47:27.173Z",
  "url": "https://linear.app/minswon/issue/APP-1603/모바일-사용-가이드의-상단-버튼과-설치-탭이-화면-밖으로-넘칩니다"
}
```
