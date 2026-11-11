# APP-1470 — 검색 의도별 키워드 배치와 회의록 작성 가이드 보강

갱신: 2026-11-11

[PRD](../../linear-prd-2026-11-11.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1470/검색-의도별-키워드-배치와-회의록-작성-가이드-보강)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

기본 메타데이터는 정상이나, 공개 가이드의 제목이 제품 메뉴명이나 포괄적인 질문 위주여서 검색자가 찾는 작업이 드러나지 않는 곳이 있습니다. `AI 회의록` 검색 결과에는 제품 소개가, `회의록 작성법`에는 양식·예시가, `화상회의 녹음`에는 시스템 오디오 설정을 다룬 도움말이 나타납니다. 이는 검색 결과 표본에서 추론한 의도이며 검색량·Google 순위·전체 SERP 중복률은 측정하지 않았습니다.

<issue id="a14361fc-fb5a-4e34-85be-505feb040974" label="APP-1260" href="https://linear.app/minswon/issue/APP-1260/google-검색-광고-키워드예상-비용-조사" />은 Google 검색 광고의 예상 비용 조사이므로 자연검색 콘텐츠 개선을 이 이슈로 분리합니다.

## 키워드 배치

| 검색 의도·키워드 후보 | 담당 공개 페이지 | 처리 |
| -- | -- | -- |
| AI 회의록 · 실시간 회의록 · AI 회의록 서비스 | `/` | 제품 소개의 중심 주제로 유지합니다. |
| AI 회의록 작성법 · 회의록 만드는 법 · 회의록 양식 예시 | `/help/situations/first-meeting` | 작성 기준·복사 가능한 양식과 명시적인 가상 예시를 보강합니다. |
| 화상회의 녹음 · 상대방 목소리 녹음 · 컴퓨터 소리 녹음 | `/help/situations/record-call-audio` | 제목·설명에서 작업과 마이크/컴퓨터 소리 구분을 드러냅니다. |
| 회의록 PDF 저장 · 회의록 공유 · 회의록 이메일 보내기 | `/help/summary/export` | 제목·설명과 관련 페이지 링크를 구체화합니다. |
| 회의 결정사항 검토 · 회의 할 일 확정 | `/help/summary/review` | <issue id="e3475b38-1f33-4793-b095-1690fbe36f93" label="APP-1469" href="https://linear.app/minswon/issue/APP-1469/ai-회의록-가이드의-검색-제목과-확정-단계-정정" />의 안내와 연결합니다. |
| 회의 액션아이템 관리 · 회의 할 일 담당자 | `/help/team/tasks` | 기존 기능 가이드로 연결하고 별도 중복 페이지는 만들지 않습니다. |

## 하는 것

- [X] 기존 URL과 navTitle을 유지하며 한국어·영어의 검색 제목·설명을 보완합니다.
- [X] 첫 회의 가이드에 사용자가 바로 쓸 수 있는 간단한 회의록 양식과 예시, 검토 기준을 더합니다.
- [X] 작성·녹음·내보내기 가이드를 본문에서 서로 연결합니다.
- [X] 이후 개선 여부는 Search Console의 페이지별 비브랜드 검색어·노출·클릭과 PostHog의 자연검색 착지 후 행동으로 확인하도록 운영 지침에 연결합니다.

## 안 하는 것

* 검색량·예상 순위·경쟁 난이도를 만들어 내지 않습니다.
* 같은 키워드로 얇은 페이지나 경쟁사 비교 글을 여러 개 만들지 않습니다.
* 검색 광고 집행이나 새 분석 추적기 추가는 하지 않습니다.

## 완료 기준

- [X] 지정한 세 가이드의 내용과 제목·설명·JSON-LD·검색 색인이 일치합니다.
- [X] 양식과 예시는 로그인 없이 읽고 복사할 수 있으며 예시임이 표시됩니다.
- [X] 한국어·영어의 섹션 ID·링크·짧은 탐색 제목이 유효합니다.
- [X] 로컬 검증 후 이슈 단위로 squash merge하고 운영 미배포 상태를 명시합니다.

---

* 관련: <issue id="fdb367ba-f150-4760-9909-1f8d609ae9da" label="APP-1467" href="https://linear.app/minswon/issue/APP-1467/claude-seo-프로젝트-범위-설치와-seo-점검-절차" />, <issue id="e3475b38-1f33-4793-b095-1690fbe36f93" label="APP-1469" href="https://linear.app/minswon/issue/APP-1469/ai-회의록-가이드의-검색-제목과-확정-단계-정정" />, <issue id="a14361fc-fb5a-4e34-85be-505feb040974" label="APP-1260" href="https://linear.app/minswon/issue/APP-1260/google-검색-광고-키워드예상-비용-조사" />
* 검색 의도 참고: [https://meeting.ai/ko/blog/how-to-write-meeting-minutes](<https://meeting.ai/ko/blog/how-to-write-meeting-minutes>) · [https://note.rememberapp.co.kr/help/desktop](<https://note.rememberapp.co.kr/help/desktop>) · [https://www.knoi.ai/](<https://www.knoi.ai/>)
```

### Linear 댓글 원문

#### 댓글 27b15c20-44e0-4424-bc9a-a880861d1aba

```json
{
  "id": "27b15c20-44e0-4424-bc9a-a880861d1aba",
  "attachments": [],
  "createdAt": "2026-10-30T04:50:19.285Z",
  "updatedAt": "2026-10-30T04:53:17.806Z",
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
머지: [1f7a0996](https://github.com/team-minswon/heymoa-web/commit/1f7a0996eda9aec421a59397767d56006b89cfc0)

사용자 요청에 따라 검증한 로컬 dev 묶음을 origin/main에 push했습니다. 원격 main의 끝 커밋은 1f7a0996입니다.

**된 것**
- 키워드 후보를 홈·작성법·화상회의 녹음·PDF 공유·검토·할 일 관리의 담당 페이지로 나눴습니다. 검색량·Google 순위·경쟁 난이도는 조회하지 않았으며, 검색 의도는 검색 결과 표본에 근거한 추론입니다.
- 첫 회의 가이드에 복사 가능한 회의록 양식, 명시적인 가상 예시, AI가 제안을 결정으로 잘못 적지 않았는지 확인하는 기준을 추가했습니다.
- 화상회의 가이드는 상대방 목소리·컴퓨터 소리 녹음, 내보내기 가이드는 회의록 PDF 저장·공유가 제목과 설명에 드러나도록 고쳤습니다. 한국어·영어 3쌍, 기존 URL·짧은 탐색 제목·기존 anchor를 유지했습니다.
- 작성·녹음·내보내기 가이드 본문에서 서로 연결했고, 운영 빌드 HTML에서 6개 페이지의 본문·canonical·공유 주소·구조화 데이터 수정일·본문 링크를 확인했습니다. 로그인 없이 보이는 양식과 복사 버튼도 브라우저에서 확인했습니다.
- 사용자가 제시한 방식의 판단 절차를 `.claude/skills/seo/HEYMOA.md`에 남겼습니다. 비브랜드 검색어와 노출 페이지 확인 → 순위·클릭률·질문 적합성 진단 → 기존 페이지 보강 우선 → 근거가 있을 때 신규 콘텐츠 → 관련 본문 링크 → 배포 후 검색 지표·가입·첫 녹음 관찰입니다. 데이터가 부족한 날은 발행을 건너뜁니다.

**검증**
가이드·콘텐츠 검사 43개, 전체 단위 3,377개, 타입 검사, 운영 모드 빌드 통과. 린트는 오류 0건·기존 경고 2건입니다. 새 목 서버의 전체 E2E는 289개 통과·기존 1개 건너뜀입니다. 로컬 squash merge 후 테스트한 브랜치와 파일 트리가 같은 것도 확인했습니다.

**안 된 것**
자동 배포 완료 여부·배포 후 색인과 검색 성과 측정, 매일 실행하는 자동화 일정, 자동 게시, 키워드 검색량·예상 순위 조사는 하지 않았습니다. 현재 GSC는 전체 노출 규모와 공개 검색어가 작아 영상처럼 매일 기회 검색어를 골라낼 수 있다고 가정하지 않습니다.

**설계와 달라진 것**
사용자가 제시한 검색어 기반 개선 루프를 운영 지침에 추가했습니다. 자동 일정·게시를 생성하는 것으로 확대하지 않았습니다.

운영 기준 참고: https://support.google.com/webmasters/answer/7576553?hl=en · https://developers.google.com/search/docs/fundamentals/creating-helpful-content
```

#### 댓글 dc519d37-4db2-4ad0-b41e-5f5e14a9b8b0

```json
{
  "id": "dc519d37-4db2-4ad0-b41e-5f5e14a9b8b0",
  "attachments": [],
  "createdAt": "2026-10-30T04:41:22.245Z",
  "updatedAt": "2026-10-30T04:41:22.216Z",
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
검색 결과 표본과 기존 가이드를 대조해 주제를 나눴습니다. 제품 탐색은 홈, 작성법·양식은 첫 회의 가이드, 컴퓨터 소리 녹음은 화상회의 가이드, PDF·공유는 내보내기 가이드가 맡습니다.
세 가이드의 한국어·영어를 함께 보강하고 본문 링크로 연결합니다.
GSC의 비브랜드 검색어·페이지별 기회를 찾아 기존 페이지를 먼저 고치고, 충분한 근거가 있을 때만 새 콘텐츠를 만드는 운영 절차를 덧붙입니다. 자동 일정·push·게시·광고 집행은 포함하지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1470",
  "uuid": "396c66dd-f6a6-4c09-9a8a-4a0aa983c187",
  "title": "검색 의도별 키워드 배치와 회의록 작성 가이드 보강",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1470/검색-의도별-키워드-배치와-회의록-작성-가이드-보강",
  "gitBranchName": "feature/app-1470-검색-의도별-키워드-배치와-회의록-작성",
  "createdAt": "2026-10-30T04:39:51.652Z",
  "updatedAt": "2026-10-30T04:53:17.806Z",
  "archivedAt": null,
  "completedAt": "2026-10-30T04:50:17.737Z",
  "startedAt": "2026-10-30T04:41:20.962Z",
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
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-30T04:39:51.652Z",
      "endedAt": "2026-10-30T04:41:20.983Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-30T04:41:20.983Z",
      "endedAt": "2026-10-30T04:50:17.771Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-30T04:50:17.771Z",
      "endedAt": null
    }
  ],
  "createdBy": "minswon",
  "createdById": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-65] 유입 분석과 광고 전환",
  "projectId": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1467",
        "title": "claude-seo 프로젝트 범위 설치와 SEO 점검 절차"
      },
      {
        "id": "APP-1469",
        "title": "AI 회의록 가이드의 검색 제목과 확정 단계 정정"
      },
      {
        "id": "APP-1260",
        "title": "Google 검색 광고 키워드·예상 비용 조사"
      }
    ],
    "duplicateOf": null
  }
}
```
