# APP-1601 — 데스크톱 공개 가이드가 예전 팝업과 자동 업데이트 기본값을 안내합니다

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1601/데스크톱-공개-가이드가-예전-팝업과-자동-업데이트-기본값을-안내합니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

SEO 운영 점검에서 공개 데스크톱 가이드의 한국어·영어 본문이 배포된 0.1.7 앱과 다른 것을 확인했습니다. 자동 업데이트 기본값을 꺼짐으로 설명하고, 녹음하지 않을 때 회의 목록을 볼 수 있는데도 빈 대기 화면이라고 안내합니다. 검색으로 들어온 사용자가 실제 앱과 같은 절차를 읽도록 고칩니다. 색인 차단은 아니지만 사용자 안내가 틀려 우선순위는 Medium입니다.

## 하는 것

- [X] 메뉴 막대의 최근 회의 선택, 요약·타임라인, 실시간 전사, 핀·드래그 동작을 현재 앱에 맞춥니다.
- [X] 메뉴 막대 설정의 투명도·업데이트 경로, 신규·미설정 자동 업데이트 기본 켜짐과 명시적 꺼짐 유지, 안전한 재시작 조건을 안내합니다.
- [X] 옛 빈 팝업을 보여 주는 시연은 제거하고 두 언어의 수정일·기존 anchor를 유지합니다.
- [X] 이번 Search Console·GA4·PostHog 실측과 공개 URL 점검 결과를 완료 댓글에 남깁니다.

## 안 하는 것

* 검색량·순위 상승을 추정하거나 새 중복 콘텐츠를 발행하지 않습니다.
* <issue id="45fa8874-d8d4-4611-aa6c-f61d4a854b63" label="APP-1598" href="https://linear.app/minswon/issue/APP-1598/로그인-없이-볼-수-있는-가격-안내와-사업자-정보-결제-가이드가-없습니다" />의 가격·결제 가이드나 제품 기능을 변경하지 않습니다.
* 원격 push·운영 배포는 포함하지 않습니다.

## 완료 기준

- [X] 두 언어의 설치·업데이트·작은 회의 창 안내가 코드와 일치합니다.
- [X] 기존 URL·섹션 ID·가이드 검색·구조화 데이터·사이트맵 생성이 유효합니다.
- [X] 저장소 필수 검증 뒤 로컬 dev에 이슈 단위로 통합하고 운영 미반영을 명시합니다.

관련: <issue id="eddb99de-5fc9-4d31-9fcc-204d1e1b5ca8" label="APP-1567" href="https://linear.app/minswon/issue/APP-1567/데스크톱-회의-팝업-고정이동투명도와-업데이트-안내-개선" />, <issue id="8ca6edae-c96f-452a-8289-4fce2ef52f6c" label="APP-1580" href="https://linear.app/minswon/issue/APP-1580/메뉴-막대-회의록의-여백과-중첩-배경-때문에-읽는-공간이-부족합니다" />, <issue id="396c66dd-f6a6-4c09-9a8a-4a0aa983c187" label="APP-1470" href="https://linear.app/minswon/issue/APP-1470/검색-의도별-키워드-배치와-회의록-작성-가이드-보강" />
```

### Linear 댓글 원문

#### 댓글 ab098410-218d-4683-9c97-d2e2c9e0250f

```json
{
  "id": "ab098410-218d-4683-9c97-d2e2c9e0250f",
  "attachments": [],
  "createdAt": "2026-11-12T08:16:27.538Z",
  "updatedAt": "2026-11-12T08:47:22.845Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/4666d01

**된 것**
한국어·영어 데스크톱 가이드에서 자동 업데이트 기본 켜짐(신규·미설정, 명시적 꺼짐 보존), 메뉴 막대 설정 경로, 최근 회의 선택·요약/타임라인·실시간 전사·핀·이동 안내를 현재 앱과 맞췄습니다. 오래된 시연을 본문에서 제거하고 두 언어의 수정일을 갱신했습니다. 기존 slug·anchor는 유지합니다. 운영 모드 HTML·사이트맵·두 언어 화면에서 내용을 확인했고 한국어의 굵은 버튼 표시도 확인했습니다.

**운영 점검 근거**
- Ego Lite minswon 팀 프로필의 Search Console heymoa.app과 GA4 heymoa, 연결된 PostHog HeyMoa(659761)를 확인했습니다.
- 사이트맵은 11/11 읽기 성공·86개 발견입니다. 운영 86 URL 전부 200, 고유 title·H1 한 개·self canonical·색인 허용, ko/en/x-default 상호 대응과 html lang이 정상입니다. 최대 HTML은 653,325바이트였습니다.
- GSC 색인 보고서(11/9 업데이트)는 88 색인·65 제외입니다. 크롤링됨·미색인 50개 전부 옛 공유 이미지 47개와 폰트·사이트맵·manifest이며 공개 본문 50개가 빠진 상황이 아닙니다. 대표 옛 이미지의 현 응답은 이미 301→공통 PNG입니다. 404 예시 6개는 삭제된 limits, 옛 이미지 3개, 옛 폰트 2개입니다. limits는 기존 삭제 정책을 유지하며 현 가이드·사이트맵에 링크가 없습니다. 제품 noindex·인증 보호는 변경하지 않았습니다.
- 한국어 /help/start/desktop, 영어 /en/help/start/desktop 각각 URL 검사에서 Google 등록·색인됨·HTTPS·유효한 탐색경로를 확인했습니다. 배포 전이므로 재색인 요청은 하지 않았습니다.
- GSC 웹 검색 10/14~11/10: 클릭 56, 노출 346, CTR 16.2%, 평균 순위 3.7. 홈 47클릭, 영어 홈 1클릭입니다. 공개 검색어 7개 중 heymoa는 33클릭·139노출이고, 영상통화 관련 비브랜드 영어 검색어 4개는 각 1노출·0클릭으로 신규 콘텐츠 우선순위를 단정하기에는 작습니다. 비공개 검색어를 0으로 계산하지 않습니다.
- GA4 10/15~11/11: Organic Search 164세션, 참여 세션 134, 참여율 81.71%. 동일 기간 PostHog 운영 호스트·내부 계정 제외: Organic Search 95방문자·301페이지뷰. 도구별 정의가 달라 합치거나 전환으로 해석하지 않습니다. GSC와 기간을 맞춘 PostHog 10/14~11/10은 42방문자·243페이지뷰입니다.

**검증**
전체 단위 301파일·3,671개, 타입 검사, 린트 오류 0(기존 경고 2), 운영 빌드, 전체 브라우저 307·인증 11·OAuth 27개 통과입니다. 마지막 한국어 마크업 수정 뒤 브라우저 307개도 재통과했습니다. 후속 모바일 너비 결함은 APP-1603에서 별도 수정합니다. 미터 테스트 시계 오차는 APP-1602에서 별도 통합했습니다.

**안 된 것**
사용자 요청에 따라 2026-11-12 운영 배포까지 완료했습니다. 아래 배포 확인을 참고하세요. CrUX/CWV 실사용 속도, 모든 URL의 개별 Google URL 검사, 검색량·백링크·검색 순위 상승 효과는 미측정입니다. 가격·결제 안내는 진행 중인 APP-1598 범위로 남겼습니다.

**설계와 달라진 것**
한국어 강조 마크업 뒤 조사에 공백이 필요해 해당 문구도 고쳤습니다. 기본 색인 설정을 바꾸거나 새 SEO 페이지를 발행하지 않았습니다.

**운영 배포 확인 (2026-11-12)**
사용자 요청으로 검증한 세 커밋을 origin/main에 한 번 push했습니다. 운영 배포 dpl_2SQK1JjPwChcv1VYHcJSCPqY9h7v가 READY이며 heymoa.app·www.heymoa.app에 커밋 0b6d28752510c7531ed881a247d48cd66424ffb8이 연결됐습니다.
한국어 /help/start/desktop과 영어 /en/help/start/desktop에서 새 안내·기본 업데이트 문구·기존 시연 제거·수정일·가이드 검색 색인을 확인했습니다. 운영 사이트맵의 86 URL은 모두 200이며 언어·canonical·색인 허용이 정상입니다. 두 가이드의 ko/en/x-default 대응과 사이트맵 lastmod 2026-11-12가 정상입니다.
팀 프로필 Ego Lite에서 두 언어의 320·375·1440px 문서 폭과 마크업 표시, Mac/Windows 설치 탭·검색 결과를 확인했습니다. 영어판에 의도하지 않은 한글은 없었습니다. Google 실제 URL 테스트는 한국어 오후 5:44, 영어 오후 5:46에 각각 색인 가능·유효한 탐색경로로 통과했습니다. 기존 두 URL도 Google 등록 상태입니다. 새 내용의 Google 검색결과 재수집·순위 변화까지 확인한 것은 아니며 별도 색인 생성 요청은 하지 않았습니다.
해당 배포의 조회 시점 최근 10분 오류·치명 로그는 없었습니다. 실사용 CWV와 실제 모바일 기기 검증은 남아 있습니다.
```

#### 댓글 1d8c0ed4-955d-43df-a6ba-6e6d03173aed

```json
{
  "id": "1d8c0ed4-955d-43df-a6ba-6e6d03173aed",
  "attachments": [],
  "createdAt": "2026-11-12T08:04:29.908Z",
  "updatedAt": "2026-11-12T08:04:29.580Z",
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
두 언어의 가이드 구조·내용 검사와 타입·린트·운영 빌드는 통과했습니다. 전체 단위 검사에서는 변경하지 않은 lib/transcription/audio-inputs.test.ts:222가 실패했고 단독 재실행에서도 재현됩니다. 실제 performance.now() 소수값에 50을 더한 뒤 뺄 때 49.999…가 되는 경계값 문제입니다. 녹음 코드는 그대로 두고 별도 이슈에서 테스트의 기준 시각만 정수로 고정한 뒤 전체 게이트를 다시 확인합니다.
```

#### 댓글 64e4e9e6-9da6-49f0-9c4e-eb8c9c9b8cff

```json
{
  "id": "64e4e9e6-9da6-49f0-9c4e-eb8c9c9b8cff",
  "attachments": [],
  "createdAt": "2026-11-12T08:02:22.612Z",
  "updatedAt": "2026-11-12T08:02:22.579Z",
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
최신 dev의 APP-1591이 추가한 react-day-picker가 이 워크트리에 설치되지 않아 첫 전체 테스트 10개 스위트와 타입 검사가 모듈을 찾지 못했습니다. 잠금 파일 그대로 pnpm install --frozen-lockfile을 실행해 동기화했고 다시 검사합니다. 소스·잠금 파일 변경은 없습니다.
```

#### 댓글 6dd273dc-1674-4085-ad36-e8d5e4486fe9

```json
{
  "id": "6dd273dc-1674-4085-ad36-e8d5e4486fe9",
  "attachments": [],
  "createdAt": "2026-11-12T07:58:27.832Z",
  "updatedAt": "2026-11-12T07:58:27.817Z",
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
팀 프로필 Search Console·GA4와 HeyMoa PostHog를 확인하고 운영 공개 URL 86개의 응답·메타데이터를 대조했습니다.
기본 색인 설정은 유지하고, 현재 앱과 다른 데스크톱 가이드 두 언어만 수정합니다.
다른 세션에서 완료한 dev를 기준으로 기존 작업용 워크트리에 새 브랜치를 만들었습니다.
검증 후 로컬 dev에 통합하며 원격 push·운영 배포는 하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1601",
  "uuid": "ae35fd53-3f08-4cc3-8e9a-80d2e27d11f0",
  "title": "데스크톱 공개 가이드가 예전 팝업과 자동 업데이트 기본값을 안내합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1601/데스크톱-공개-가이드가-예전-팝업과-자동-업데이트-기본값을-안내합니다",
  "gitBranchName": "feature/app-1601-데스크톱-공개-가이드가-예전-팝업과",
  "createdAt": "2026-11-12T07:58:16.048Z",
  "updatedAt": "2026-11-12T08:47:22.845Z",
  "archivedAt": null,
  "completedAt": "2026-11-12T08:16:26.255Z",
  "startedAt": "2026-11-12T07:58:16.205Z",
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
      "startedAt": "2026-11-12T07:58:16.048Z",
      "endedAt": "2026-11-12T08:16:26.264Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-12T08:16:26.264Z",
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
        "id": "APP-1591",
        "title": "기한 칸의 날짜 고르기를 shadcn 달력으로 바꾼다"
      },
      {
        "id": "APP-1567",
        "title": "데스크톱 회의 팝업 고정·이동·투명도와 업데이트 안내 개선"
      },
      {
        "id": "APP-1598",
        "title": "공개 안내 — 가격 안내 페이지 · 푸터 사업자 정보 · 결제 가이드"
      },
      {
        "id": "APP-1580",
        "title": "메뉴 막대 회의록의 여백과 중첩 배경 때문에 읽는 공간이 부족합니다"
      },
      {
        "id": "APP-1603",
        "title": "모바일 사용 가이드의 상단 버튼과 설치 탭이 화면 밖으로 넘칩니다"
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
  "id": "APP-1601",
  "uuid": "ae35fd53-3f08-4cc3-8e9a-80d2e27d11f0",
  "title": "데스크톱 공개 가이드가 예전 팝업과 자동 업데이트 기본값을 안내합니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-12T07:58:16.048Z",
  "updatedAt": "2026-11-12T08:47:22.845Z",
  "url": "https://linear.app/minswon/issue/APP-1601/데스크톱-공개-가이드가-예전-팝업과-자동-업데이트-기본값을-안내합니다"
}
```
