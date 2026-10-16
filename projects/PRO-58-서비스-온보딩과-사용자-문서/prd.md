# [PRO-58] 서비스 온보딩과 사용자 문서 — PRD 원문 보존

갱신: 2026-10-16

Linear 프로젝트의 설명을 보존한 문서다. 현재 구현·제품 결정의 유효성은 미확인이다. 이번 이관은 아래 100개 선정 이슈에 한정하며 프로젝트 전체 이슈를 이관했다는 뜻은 아니다.

## 프로젝트 요약 원문

```markdown
웹에서 온보딩, 도움말, 데스크톱 사용법을 보여주는 화면과 문서, 그리고 제품·유입·성능 분석과 검색 노출
```

## 프로젝트 설명 원문

```markdown
서비스를 처음 쓰는 사람이 코드를 안 열고도 쓰는 법을 알 수 있게 합니다.

* <issue id="77805086-0e9e-4363-b87b-588f2df368c0" href="https://linear.app/minswon/issue/APP-1023/%EC%B2%98%EC%9D%8C-%EA%B0%80%EC%9E%85%ED%95%9C-%EC%82%AC%EC%9A%A9%EC%9E%90%EA%B0%80-%EC%B2%AB-%ED%9A%8C%EC%9D%98%EB%A5%BC-%EB%85%B9%EC%9D%8C%ED%95%B4-%EC%9A%94%EC%95%BD%EC%9D%84-%EB%B0%9B%EA%B8%B0%EA%B9%8C%EC%A7%80-%EC%95%88%EB%82%B4%EB%B0%9B%EC%A7%80-%EB%AA%BB%ED%95%9C%EB%8B%A4">APP-1023</issue> 온보딩
* <issue id="31d693b3-fa36-4aca-ba77-f40997b3c527" href="https://linear.app/minswon/issue/APP-1024/%EC%82%AC%EC%9A%A9%EC%9E%90%EA%B0%80-%EC%9D%BD%EC%9D%84-%EB%8F%84%EC%9B%80%EB%A7%90-%EB%AC%B8%EC%84%9C%EA%B0%80-%EC%97%86%EC%96%B4-%EC%9D%BC%EB%B0%98-%EA%B8%B0%EB%8A%A5-%EC%82%AC%EC%9A%A9%EB%B2%95%EC%9D%84-%EC%96%B4%EB%94%94%EC%84%9C%EB%8F%84-%EB%B3%BC-%EC%88%98-%EC%97%86%EB%8B%A4">APP-1024</issue> 도움말 문서
* <issue id="a3586759-d8b5-4996-81f5-01aa20394ba0" href="https://linear.app/minswon/issue/APP-1026/%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%EC%95%B1-%EC%84%A4%EC%B9%98%EC%99%80-%EC%BB%B4%ED%93%A8%ED%84%B0-%EC%86%8C%EB%A6%AC-%EB%85%B9%EC%9D%8C-%EC%82%AC%EC%9A%A9%EB%B2%95%EC%9D%84-%EC%82%AC%EC%9A%A9%EC%9E%90%EC%97%90%EA%B2%8C-%EC%84%A4%EB%AA%85%ED%95%98%EB%8A%94-%EA%B0%80%EC%9D%B4%EB%93%9C%EA%B0%80-%EC%97%86%EB%8B%A4">APP-1026</issue> 데스크톱 앱 가이드
* <issue id="e8955ce0-7bdf-4b95-b581-28abbef75f3f" href="https://linear.app/minswon/issue/APP-1034/%EC%A0%9C%ED%92%88-%EB%B6%84%EC%84%9Dposthog%EC%9D%B4-%EC%97%86%EC%96%B4-%EA%B0%80%EC%9E%85%EC%97%90%EC%84%9C-%EC%B2%AB-%EC%9A%94%EC%95%BD%EA%B9%8C%EC%A7%80-%EC%9D%B4%ED%83%88-%EC%A7%80%EC%A0%90%EC%9D%84-%EB%AA%A8%EB%A5%B8%EB%8B%A4">APP-1034</issue> 제품 분석(PostHog)
* <issue id="740d6179-52d3-4fdb-a229-8bdfe3aaa7ed" href="https://linear.app/minswon/issue/APP-1035/vercel-analyticsspeed-insights-%EA%B0%80-%EC%97%86%EC%96%B4-%EC%84%B1%EB%8A%A5%EC%9D%84-%EB%B0%B0%ED%8F%AC%EB%B3%84%EB%A1%9C-%EB%B3%BC-%EC%88%98-%EC%97%86%EB%8B%A4">APP-1035</issue> 성능 분석(Vercel Analytics·Speed Insights)
* <issue id="3c7cb3ae-899f-4d66-acce-df2953a11781" href="https://linear.app/minswon/issue/APP-1036/%EA%B2%80%EC%83%89%EC%97%90%EC%84%9C-heymoa-%EA%B0%80-%EC%95%88-%EB%82%98%EC%98%A8%EB%8B%A4-search-console%EA%B2%80%EC%83%89%EC%9A%A9-%EC%A0%95%EC%A0%81-%ED%8E%98%EC%9D%B4%EC%A7%80-%EC%97%86%EC%9D%8C">APP-1036</issue> 검색 노출(Search Console·정적 페이지)
* <issue id="6163ed6c-2785-45a8-a3ab-7b31dcdb4f83" href="https://linear.app/minswon/issue/APP-1037/%EC%9C%A0%EC%9E%85-%EB%B6%84%EC%84%9D-%EB%8F%84%EA%B5%ACga-%EB%93%B1%EB%A5%BC-%EC%93%B8%EC%A7%80-%EC%A0%95%ED%95%B4%EC%A7%80%EC%A7%80-%EC%95%8A%EC%95%84-%EC%82%AC%EC%9A%A9%EC%9E%90-%EC%9C%A0%EC%9E%85%EC%9D%84-%EB%AA%A8%EB%A5%B8%EB%8B%A4">APP-1037</issue> 유입 분석 도구 결정(GA 등)
* <issue id="7230a212-6f0b-433c-905d-582a2d9c8f6a" href="https://linear.app/minswon/issue/APP-1046/ga-%ED%8E%98%EC%9D%B4%EC%A7%80%EB%B7%B0-%EC%A3%BC%EC%86%8C%EC%97%90%EC%84%9C-%EC%B4%88%EB%8C%80-%ED%86%A0%ED%81%B0oauth-%EA%B0%92-%EC%A0%9C%EA%B1%B0">APP-1046</issue> 분석 도구 페이지뷰 주소의 초대 토큰 제거 (취소)
* <issue id="957f5bc8-9dbc-4a49-9344-5780e060285f" href="https://linear.app/minswon/issue/APP-1068/posthog-%ED%82%A4%EA%B0%80-%EB%B9%84%EC%96%B4-%EC%9E%88%EC%96%B4-%EC%A0%9C%ED%92%88-%EB%B6%84%EC%84%9D-%EC%9D%B4%EB%B2%A4%ED%8A%B8%EA%B0%80-%ED%95%98%EB%82%98%EB%8F%84-%EC%88%98%EC%A7%91%EB%90%98%EC%A7%80-%EC%95%8A%EB%8A%94%EB%8B%A4">APP-1068</issue> PostHog 켜기(키와 처리방침 5·7절)
* <issue id="b1c22346-52aa-4182-957a-512452efa8ff" href="https://linear.app/minswon/issue/APP-1069/%EC%98%A8%EB%B3%B4%EB%94%A9%EB%8F%84%EC%9B%80%EB%A7%90%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%EA%B0%80%EC%9D%B4%EB%93%9C%EB%A5%BC-%EC%82%AC%EB%9E%8C%EC%9D%B4-%EC%A7%81%EC%A0%91-%EB%94%B0%EB%9D%BC%EA%B0%80-%ED%99%95%EC%9D%B8%ED%95%98%EC%A7%80-%EC%95%8A%EC%95%98%EB%8B%A4">APP-1069</issue> 온보딩·도움말·데스크톱 가이드·검색 노출 사람 확인
* <issue id="912f89e5-82a6-4370-8718-c3a2c2b3f7a0" href="https://linear.app/minswon/issue/APP-1070/%EB%B6%84%EC%84%9D-%EC%9D%B4%EB%B2%A4%ED%8A%B8utm%EA%B2%80%EC%83%89%EC%9A%A9-%EA%B3%B5%EA%B0%9C-%ED%8E%98%EC%9D%B4%EC%A7%80%EA%B0%80-%ED%8C%80-%EB%AC%B8%EC%84%9C%EC%97%90-%EC%A0%95%EB%A6%AC%EB%8F%BC-%EC%9E%88%EC%A7%80-%EC%95%8A%EB%8B%A4">APP-1070</issue> 분석 이벤트·UTM·검색용 공개 페이지 문서(docs)
* <issue id="8e542d6c-d53c-4ece-878b-1913182bc099" href="https://linear.app/minswon/issue/APP-1071/%EC%84%9C%EB%B2%84%EB%A7%8C-%EC%95%84%EB%8A%94-%EC%82%AC%EA%B1%B4%EB%B6%84%EC%84%9D-%EC%99%84%EB%A3%8C%ED%99%94%EC%9E%90-%EB%B6%84%EB%A6%AC%EB%85%B9%EC%9D%8C-%EB%81%8A%EA%B9%80%EA%B0%80%EC%9E%85%EC%9D%B4-posthog%EC%97%90-%EC%97%86%EB%8B%A4">APP-1071</issue> 서버 핵심 이벤트를 PostHog로(분석 완료·화자 분리·녹음 끊김·가입)
* <issue id="6b27d248-534e-47e1-8985-008660b56882" href="https://linear.app/minswon/issue/APP-1072/화자-지정결과-수정외부-실행-승인할-일-완료-같은-핵심-행동이-분석-이벤트에-없다">APP-1072</issue> web 이벤트 추가(화자 지정·결과 수정·외부 실행 승인·할 일 완료·다시 분석·연결 끊기)
```

## 프로젝트 메타데이터

```json
{
  "id": "P-APP-66",
  "uuid": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "icon": null,
  "color": "#5e6ad2",
  "name": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "url": "https://linear.app/minswon/project/pro-58-서비스-온보딩과-사용자-문서-ff6447388658",
  "resourceCount": 0,
  "createdAt": "2026-10-09T02:58:17.234Z",
  "updatedAt": "2026-10-12T07:38:30.746Z",
  "startedAt": "2026-10-12T04:26:18.975Z",
  "completedAt": "2026-10-12T07:38:30.745Z",
  "canceledAt": null,
  "startDate": "2026-10-12",
  "startDateResolution": null,
  "targetDate": null,
  "targetDateResolution": null,
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "labels": [],
  "initiatives": [],
  "lead": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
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
  ],
  "milestones": []
}
```
