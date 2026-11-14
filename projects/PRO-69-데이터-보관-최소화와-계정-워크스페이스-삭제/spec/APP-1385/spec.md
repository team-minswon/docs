# APP-1385 — 처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

처리방침은 보유 기간·백업 기간·국외 이전 칸·보호책임자·학습 여부가 비어 있고, 수탁 표에 TypeSafe가 없으며, 「계정 삭제 시 지체 없이 파기」를 약속하지만 기능이 없었다. 설정 > 내 계정의 PostHog 「이용 통계 보내기」 토글은 결정으로 없애고, 자동 수집 거부 방법은 처리방침에 적는다(§30①). 둘은 같이 출시한다.

변경 관리도 비어 있다. 머리에 시행일만 있고 공고일·이전 버전 목록이 없으며, 10절은 「이전 처리방침은 요청하면 확인할 수 있도록 보관」한다고만 적는다. 10절은 「불리하면 30일 전」 고지를 약속하지만 10-12·10-18·10-22 개정은 모두 커밋한 날이 시행일이었다. 처리방침·약관 어디에도 AI 학습 여부가 없다. 근거와 다른 서비스 비교는 docs `docs/legal-reference.md` 「처리방침 변경 관리」에 있다.

이 이슈가 끝나면 처리방침이 실제 보관 기간·사업자·국외 이전을 그대로 적는다.

## 하는 것

- [ ] 데이터별 보관·삭제 숫자 표(PRD 「보관 결정」과 같게): 음성 직후·30일, 노트 삭제 즉시, 백업 7일(백업 사본은 삭제가 늦게 반영된다고 적는다), 서버 로그 30일, 로그인 기록(사용자 ID·일시) 3개월, 동의 기록 버전·일시, 문의 기록은 탈퇴 후에도 1년 보관, PostHog 1년, 「탈퇴 사유는 개인을 알 수 없게 통계로 보관」
- [ ] 사업자 표: 국외 이전 7칸(항목·국가·시기·방법·받는 자와 연락처·목적·보유 기간)과 거부 방법, 재위탁(OpenRouter → 모델 사업자) 표기, TypeSafe 추가, Exa 제외. 값은 `docs/integration.md`와 <issue id="d64931af-cc5d-4ca6-a0eb-7e074454d000" label="APP-1373" href="https://linear.app/minswon/issue/APP-1373/%EC%99%B8%EB%B6%80-%EC%82%AC%EC%97%85%EC%9E%90-%EA%B3%84%EC%A0%95-%EC%84%A4%EC%A0%95-%ED%99%95%EC%9D%B8-openrouter-posthog-ga4" /> 결과
- [ ] 탈퇴·워크스페이스 삭제: 즉시 차단, 차례로 삭제, 백업 최대 7일, 팀 기록 속 이름·발화가 남음(「익명화」 금지), 「나가거나 탈퇴해도 그 워크스페이스의 지난 회의 기록에는 이름이 남는다」 한 줄, 문의 기록 보관
- [ ] 자동 수집 거부 방법(토글 제거 뒤의 수단), 개인정보 보호책임자(성명 또는 직책)·연락 메일 절 신설, 삭제 요청 창구·기한·비회원 경로, 자동화된 결정 해당 없음, 만 14세 미만
- [ ] 「입력한 회의·전사·노트를 AI 학습에 쓰지 않는다」를 처리방침과 약관 **양쪽에** 쓴다
- [ ] 처리방침·약관 끝에 「공고 YYYY-MM-DD / 시행 YYYY-MM-DD」를 두고, 버전별 고정 주소(예: `/privacy/2026-10-22`)로 이전 버전 목록과 적용 기간을 연다. 버전 키는 server 동의 버전(`ConsentProperties`) 날짜 문자열과 같게 맞춘다. 화면에 남은 이전 시행일 판(06-18·07-17·09-04·10-12·10-18·10-22)은 git에서 복원해 목록에 올린다
- [ ] 변경 고지 문구를 지킬 수 있는 절차로 바꾼다: 약관은 시행 7일 전, 불리하면 30일 전 공지. 처리방침의 중대한 변경은 개정 전 또는 개정 즉시 변경 전후 대조표로 공지, 경미한 수탁자 변경은 모아서 공지. 「요청하면 열람」 문구는 지운다(이전 버전 목록으로 대신). 이번 개정본부터 공고일과 시행일 사이를 그 기간만큼 둔다
- [ ] 「이용 통계 보내기」 토글과 그 저장 경로를 없앤다. 기존 거부값을 어떻게 다룰지(존중하거나 무시)를 spec에서 정한다
- [ ] 약관 해지 조항과 도움말을 같은 내용으로 맞춘다. 불리한 변경이면 시행 전 고지 기간을 지킨다

## 안 하는 것

* DPA: 범위 밖
* 로그인 기록 구현: <issue id="cca5d1c0-45de-41f4-b0ed-038c7c214212" label="APP-1382" href="https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월" />

## 완료 기준

- [ ] 처리방침의 모든 숫자·사업자가 `docs/baseline.md` 뒤에 덧붙인 완료 시점 값과 같다(대조표를 PR에 남긴다)
- [ ] 토글이 화면에 없다
- [ ] 처리방침·약관에 공고일·시행일이 보이고, 이전 버전 목록의 모든 고정 주소가 열린다. 버전 키가 server 동의 버전과 같다
- [ ] 「AI 학습에 쓰지 않음」이 처리방침과 약관 양쪽에 있고, 「요청하면 열람」 문구가 없다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 위험과 열린 질문

법령 조문 번호는 검토 의견을 옮긴 것이라 원문 대조가 필요하다(`docs/legal-reference.md`). 로그인 기록 3개월은 법률 재확인 결과와 상관없이 보관 쪽으로 정했으므로 착수 조건이 아니다.

---

* 선행: <issue id="98712472-be91-4957-9e71-d272f2c1da81" label="APP-1372" href="https://linear.app/minswon/issue/APP-1372/외부-ai-무보관-강제-openrouter-zdr-웹-검색-exa-차단-실험-코드-운영-db-경로-제거" />, <issue id="d64931af-cc5d-4ca6-a0eb-7e074454d000" label="APP-1373" href="https://linear.app/minswon/issue/APP-1373/외부-사업자-계정-설정-확인-openrouter-posthog-ga4" />, <issue id="c267a720-2144-45e8-8fdb-0b4a5c8958cc" label="APP-1374" href="https://linear.app/minswon/issue/APP-1374/회의-음성-삭제-화자-분리-종결-뒤-녹음-전용-삭제-기존-음성-일괄-삭제" />, <issue id="a10e38b6-a9c7-4255-ba33-33ea4155d1cf" label="APP-1375" href="https://linear.app/minswon/issue/APP-1375/heymoa-audio-음성-30일-수명주기와-버킷-정책-강화" />, <issue id="5ec3f116-a073-49c1-9946-273d225cafe5" label="APP-1380" href="https://linear.app/minswon/issue/APP-1380/워크스페이스-삭제-삭제-상태-기계-비동기-삭제-삭제-api-초대-수락-락" />, <issue id="cca5d1c0-45de-41f4-b0ed-038c7c214212" label="APP-1382" href="https://linear.app/minswon/issue/APP-1382/탈퇴-사용자-개인-데이터-정리와-남길-기록-user-deleted-처리-로그인-기록-3개월" />
* 후속: 없음
* PRD: docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`

Source: PRO-69-I14 · docs `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/issues/PRO-69-I14-web-privacy-policy-rewrite.md` @ `923abe24`
```

### Linear 댓글 원문

#### 댓글 e7213742-a233-4e97-b6ac-3ee34c9769e2

```json
{
  "id": "e7213742-a233-4e97-b6ac-3ee34c9769e2",
  "attachments": [],
  "createdAt": "2026-10-23T01:50:39.473Z",
  "updatedAt": "2026-10-23T01:50:39.439Z",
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
2026-10-23 시행 준비를 마쳤고, 배포는 감독이 합니다.

- web b74809ca(로컬 dev): LEGAL_CURRENT 의 공고일·시행일을 처리방침·약관 모두 2026-10-23 으로 정했습니다. 직전 판 2026-10-22 는 이전 버전 목록과 /privacy/2026-10-22·/terms/2026-10-22 에 있고, 적용 기간은 10-22 하루로 닫힙니다. 목 동의 버전도 2026-10-23 입니다.
- server #524(19eecbf9a): consent.privacy-version·terms-version 기본값과 ConsentProperties 기본값을 2026-10-23 으로 올렸습니다. taskdef 에 CONSENT_* env 가 없어 이 값이 운영 값이 됩니다.
- 사용자 결정: 베타라 7일 공고와 별도 공지 없이 바로 시행합니다. 본문의 「변경 고지 7일 전」 조항과는 맞지 않는 상태입니다.
```

#### 댓글 ee4e1394-ac7f-411d-a6a1-79ff28e8d044

```json
{
  "id": "ee4e1394-ac7f-411d-a6a1-79ff28e8d044",
  "attachments": [],
  "createdAt": "2026-10-23T00:08:18.384Z",
  "updatedAt": "2026-10-23T00:08:18.370Z",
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
후속 머지: 로컬 dev `b9576fc3` (push 안 함)

- 설정 > 내 계정의 「이용 통계 보내기」 스위치를 없앴습니다. 이미 브라우저에 남은 거부 값(`heymoa:analytics-opt-out`)은 계속 지킵니다
- 도움말(ko·en)의 스위치 안내를 처리방침 5조(브라우저 설정·차단 확장)로 바꿨습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1385",
  "uuid": "9e40c091-80f0-43e1-9d82-5cf363d0de46",
  "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거",
  "projectMilestone": {
    "id": "7859b991-c057-4ebb-8ae9-817962d792b5",
    "name": "4 · 처리방침"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거",
  "gitBranchName": "feature/app-1385-처리방침-약관-도움말-다시-쓰기와",
  "createdAt": "2026-10-22T12:04:29.971Z",
  "updatedAt": "2026-10-23T02:23:17.633Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T15:16:31.188Z",
  "startedAt": "2026-10-22T14:56:27.740Z",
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
  "attachments": [
    {
      "id": "f01c2f3c-e99b-4755-92e2-b5514177c396",
      "title": "[APP-1385] 처리방침·약관 최종 검수 결과를 대조표에 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/285"
    },
    {
      "id": "8a845860-6250-4db0-8525-5546cc4ae7b4",
      "title": "[APP-1385·1378] 동의 버전 2026-10-23, 탈퇴·워크스페이스 삭제의 재로그인 요구 제거",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/524"
    },
    {
      "id": "0e6b7df8-04b2-409b-a653-9a70b04003d4",
      "title": "[APP-1385] pyannote 처리 기록 18개월 보관 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/282"
    },
    {
      "id": "84adbdf2-18ef-44d4-bd0d-ca86b97407bf",
      "title": "[APP-1385] 대조표: 보호책임자 직책 서비스 운영자",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/279"
    },
    {
      "id": "8b5da989-8975-4e59-9171-eb18a1c420f7",
      "title": "[APP-1385] 대조표에 채운 값 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/278"
    },
    {
      "id": "c02d869c-510a-4f77-b288-7e3520184ef9",
      "title": "[APP-1385] 처리방침·약관 변경 전후 대조표",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/277"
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
      "startedAt": "2026-10-22T12:04:29.971Z",
      "endedAt": "2026-10-22T14:56:27.760Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T14:56:27.760Z",
      "endedAt": "2026-10-22T15:16:31.226Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T15:16:31.226Z",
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
    "blockedBy": [
      {
        "id": "APP-1372",
        "title": "외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거"
      },
      {
        "id": "APP-1374",
        "title": "회의 음성 삭제 — 화자 분리 종결 뒤 녹음 전용 삭제 · 기존 음성 일괄 삭제"
      },
      {
        "id": "APP-1380",
        "title": "워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락"
      },
      {
        "id": "APP-1373",
        "title": "외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4"
      },
      {
        "id": "APP-1375",
        "title": "heymoa-audio 음성 30일 수명주기와 버킷 정책 강화"
      },
      {
        "id": "APP-1382",
        "title": "탈퇴 사용자 개인 데이터 정리와 남길 기록 — USER_DELETED 처리 · 로그인 기록 3개월"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1378",
        "title": "탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인"
      },
      {
        "id": "APP-1384",
        "title": "노트 삭제 관리자 전용 표시"
      },
      {
        "id": "APP-1383",
        "title": "계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지"
      },
      {
        "id": "APP-1376",
        "title": "차다인 님 문의 답변 발송"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1385",
  "uuid": "9e40c091-80f0-43e1-9d82-5cf363d0de46",
  "title": "처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-69] 데이터 보관 최소화와 계정·워크스페이스 삭제",
  "projectId": "d41297f4-3033-4d2e-a03f-a2232aa2fa54",
  "parentId": null,
  "createdAt": "2026-10-22T12:04:29.971Z",
  "updatedAt": "2026-10-23T02:23:17.633Z",
  "url": "https://linear.app/minswon/issue/APP-1385/처리방침-약관-도움말-다시-쓰기와-이용-통계-보내기-제거"
}
```
