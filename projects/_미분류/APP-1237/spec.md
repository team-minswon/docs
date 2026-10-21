# APP-1237 — 사용 가이드 화면에 전환·진입 애니메이션이 없어 딱딱하게 느껴집니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1237/사용-가이드-화면에-전환진입-애니메이션이-없어-딱딱하게-느껴집니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

사용 가이드(`/help`)가 허브 카드, 사이드바, 검색 결과, 팔레트, 이미지·영상 확대, 단계 목록, 페이지 이동에서 전환이 거의 없어 뚝뚝 바뀌어 보입니다.

## 하는 것

* 허브 카드·기능 그룹·레시피 목록의 진입(부드러운 등장)과 hover, 사이드바 그룹 펼침·접힘, 현재 페이지 표시 이동
* ⌘K 팔레트와 검색 결과 열림·닫힘, 결과 강조 이동, 이미지·영상 확대 창의 열림·닫힘
* 단계 목록과 이미지·영상은 화면에 들어올 때 한 번만 가볍게 나타남(레이아웃 점프 없이 자리를 먼저 잡음)
* 페이지 이동 시 본문 전환(과하지 않게), 목차(이 페이지) 활성 항목 이동
* `prefers-reduced-motion` 이면 전환 없이 즉시 표시. 모바일은 범위 밖(데스크톱 1440·1024)

## 안 하는 것

* 장식용 대형 모션, 스크롤 연동 시차, 새 라이브러리 추가(이미 쓰는 `motion/react`·CSS 전환 범위 안에서)
* 본문 문구·구조 변경

## 완료 기준

* 레이아웃 시프트 없음, 영상 자동 재생 동작 유지, Lighthouse 접근성·SEO 100 유지
* vitest·lint·typecheck·build·관련 e2e 통과, 1440·1024 캡처와 중간 프레임 확인
```

### Linear 댓글 원문

#### 댓글 a418d3dd-58ec-404d-85cd-c64aaeee9287

```json
{
  "id": "a418d3dd-58ec-404d-85cd-c64aaeee9287",
  "attachments": [],
  "createdAt": "2026-10-18T14:26:55.286Z",
  "updatedAt": "2026-10-18T14:26:55.266Z",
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
## 완료 (⑤)
머지: dev·main b4fde8c2 (로컬 squash). 이후 같은 이슈의 보완은 APP-1239 커밋(그룹 페이지 모션 배선)에 함께 들어갔습니다.

**된 것**
- 시간·이징을 `app/globals.css` 한 곳(150ms 색·hover / 200ms 등장·이동 / ease-out)에 모았습니다. 새 라이브러리 없음, `@starting-style` 미사용.
- 허브·그룹·상황 카드 hover(2px 위로 + 그림자), 본문 단계·이미지·영상 등장(화면 아래에 있던 것만 한 번, 서버 HTML 은 숨기지 않음), 목차 활성 막대 미끄러짐, 사이드바 접힘(`details-motion`), 대화상자(⌘K·확대) 200ms, 페이지 이동 시 본문 200ms.
- 같은 페이지 이동(목차·본문 앵커·같은 페이지 검색 결과)은 부드러운 스크롤 + 도착한 제목 1.2초 강조 + `replaceState`(RSC 요청 0) + 제목 포커스. 직링크·`?q=` 첫 진입은 모션 없이 점프.
- 움직임 줄이기는 전부 즉시. 검증: CLS 0(허브·기능 페이지·페이지 이동), 스크롤 중간 프레임(35→401→1410px) 확인, e2e 2건 추가.

**안 된 것**
- 허브에는 같은 페이지 섹션으로 가는 링크가 없어 허브 쪽 스크롤 이동은 해당 없음.
- 검색 일치로 스크롤할 때는 제목 강조를 하지 않습니다(일치 하이라이트가 그 역할).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1237",
  "uuid": "1b011461-ddec-4463-82cd-7a42b88b97b9",
  "title": "사용 가이드 화면에 전환·진입 애니메이션이 없어 딱딱하게 느껴집니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1237/사용-가이드-화면에-전환진입-애니메이션이-없어-딱딱하게-느껴집니다",
  "gitBranchName": "feature/app-1237-사용-가이드-화면에-전환진입-애니메이션이-없어",
  "createdAt": "2026-10-18T13:53:04.003Z",
  "updatedAt": "2026-10-18T14:27:09.324Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T14:27:09.303Z",
  "startedAt": "2026-10-18T13:53:04.082Z",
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
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T13:53:04.003Z",
      "endedAt": "2026-10-18T14:27:09.319Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T14:27:09.319Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1239",
        "title": "사용 가이드 페이지의 검색이 머리말 구석에 작게 있어 눈에 띄지 않습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
