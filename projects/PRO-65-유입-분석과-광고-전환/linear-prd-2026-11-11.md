# [PRO-65] 유입 분석과 광고 전환 — PRD 원문 보존

갱신: 2026-11-11

Linear 프로젝트 설명의 보존본이다. 로컬에만 있던 기존 prd.md는 변경하지 않았다. 원문의 현재 유효성은 미확인이다.

## 프로젝트 요약 원문

```markdown
GA4·PostHog·Search Console·Meta의 유입·가입·첫 녹음·광고비 측정과 광고 실험 준비
```

## 프로젝트 설명 원문

```markdown
> **변경 결과**: 흩어진 유입·검색·제품 분석과 광고 전환 작업을 모아, 유입부터 첫 녹음까지의 성과와 광고비를 같은 기준으로 확인합니다.

## 배경

기존 분석·검색 작업은 완료된 PRO-58에 섞여 있고 최근 GA4·Meta 전환 작업은 프로젝트 없이 흩어져 있습니다. 코드 완료와 운영 배포·실제 수신 검증을 구분해야 광고 전환 0건을 실제 사용자 0명으로 오해하지 않습니다.

## 범위

GA4·PostHog 이벤트와 퍼널, 내부·시험 유입 제외, UTM, Search Console·SEO, Vercel 방문·성능 분석, Meta 전환 API·광고비 연동, 광고 실험 준비와 Google 검색 광고 비용 조사입니다. 온보딩·도움말은 PRO-58에 남깁니다. 개인정보 일반 정책은 기존 정책 이슈를 참조합니다.

## 완료 기준

* 서버가 확정한 신규 가입·첫 세션 신호가 운영 GA4·PostHog에 들어오고 재로그인·반복 녹음은 전환으로 다시 잡히지 않습니다.
* Meta 광고 클릭 유입의 전환을 승인된 정보 범위로 전송하고 광고비와 전환당 비용을 확인합니다.
* 검색·커뮤니티·광고 유입을 구분하고 실제 수신과 설정·합성 테스트를 구분합니다.
* 광고 대상·소재·예산은 사용자 결정 후 집행합니다. 이 프로젝트 생성은 광고비 지출 승인이 아닙니다.

## 순서

<issue id="8216bb43-310a-42e8-ac59-c377cc743cb3" label="APP-1249" href="https://linear.app/minswon/issue/APP-1249/광고-전환을-정확히-셀-수-있도록-서버가-신규-가입과-첫-녹음을-확정해-알려주지-않습니다" /> → <issue id="cfec0ab4-10de-4fb9-831a-5562b1cac513" label="APP-1250" href="https://linear.app/minswon/issue/APP-1250/광고-전환으로-쓸-신규-가입과-첫-녹음을-ga4-가-구분해-받지-못합니다" /> → <issue id="bea536df-7679-4861-9846-1d0fd1545edd" label="APP-1256" href="https://linear.app/minswon/issue/APP-1256/meta-전환용-가입최초-녹음-신호가-posthog에-없습니다" /> → 운영 전환 검증 → 광고 준비·승인 후 실험. Google 검색 광고 비용 조사는 별도로 진행합니다.

## 문서

정리 위치: docs `projects/PRO-65-유입-분석과-광고-전환/`. 기존 APP 번호와 완료·취소·보관 상태를 유지하는 재분류 프로젝트입니다. 새 PRO-N-Ixx 초안 발행은 없습니다.

## 2026-11-09 운영 검증 마감

사용자 요청에 따라 완료 기준을 실제 운영 확인 범위로 정리했습니다. <issue id="53b133ea-4111-430d-8221-811664526344" label="APP-1258" href="https://linear.app/minswon/issue/APP-1258/운영-가입첫-녹음-전환과-중복-제외-검증" />·1259·1260을 포함한 전체 26개 이슈가 Done임을 재조회했습니다. Ego 팀 프로필에서 GA4·Meta 이벤트와 광고 집행을 확인했고, PostHog·GA4·Search Console·광고 소스 동기화를 확인했습니다. Google Ads의 미작동 수동 가입 전환을 보조로 내리고 연결된 GA4 sign_up을 기본·1회 집계로 가져왔습니다. EN·KR 캠페인의 계정 기본 가입 목표 사용도 확인했습니다. Claude Opus 5.5 검토를 반영했습니다.

미확인 사항: 새 Google Ads 액션의 첫 실제 광고 귀속 전환, 서버 가입과 웹 가입 차이 2명, 수집 거부 등의 전수 재현. 이를 수신 성공이나 완전 무손실 측정으로 표현하지 않습니다. 사전 Keyword Planner 예측과 집행 완료 후의 사전 계획서 재작성은 이번 마감 조건에서 제외했습니다. 기존 광고 예산·일정·입찰은 변경하지 않았습니다.

증빙은 heymoa/보고서/마케팅/데이터/2026-11-09/, 완료 범위는 docs/projects/PRO-65-유입-분석과-광고-전환/docs/advertising-operations.md에 저장했습니다. 로컬 문서 변경은 아직 커밋·푸시하지 않았습니다.
```

## 프로젝트 메타데이터

```json
{
  "id": "P-APP-73",
  "uuid": "0b725aa0-2f1a-43c4-ab0a-0745789a9b9e",
  "icon": null,
  "color": "#5e6ad2",
  "name": "[PRO-65] 유입 분석과 광고 전환",
  "url": "https://linear.app/minswon/project/pro-65-유입-분석과-광고-전환-0861cdd8e39e",
  "resourceCount": 0,
  "createdAt": "2026-10-19T07:49:02.374Z",
  "updatedAt": "2026-11-09T08:18:55.981Z",
  "startedAt": "2026-10-19T07:49:02.475Z",
  "completedAt": "2026-11-09T08:18:55.918Z",
  "canceledAt": null,
  "startDate": "2026-10-19",
  "startDateResolution": null,
  "targetDate": null,
  "targetDateResolution": null,
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "labels": [],
  "initiatives": [],
  "lead": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "leadTeam": {
    "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
    "name": "App",
    "key": "APP"
  },
  "status": {
    "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
    "name": "Completed",
    "type": "completed"
  },
  "teams": [
    {
      "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
      "name": "App",
      "key": "APP"
    }
  ]
}
```
