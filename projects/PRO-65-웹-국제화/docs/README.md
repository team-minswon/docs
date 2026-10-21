# PRO-65 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`architecture.md`](architecture.md) | 라우팅·`proxy.ts`·문구 라이브러리·404·언어 결정 순서·오류 문구·검색 공개 플래그·문구 기준·줄바꿈을 어떻게 나누는가 |
| [`contract.md`](contract.md) | 언어 설정 API, `Accept-Language` 오류 문구, 데스크톱 로그인 시작·bridge의 약속이 어떻게 바뀌는가 |
| [`rollout.md`](rollout.md) | 영어판을 언제 어떤 조건으로 검색에 공개하고 어떻게 되돌리는가 |
| [`issue-map.md`](issue-map.md) | 어떤 이슈를 어떤 순서로 구현하는가 |

만들지 않은 문서: ERD(컬럼 두 개 추가뿐, `contract.md`에 적음), 사용자 흐름(PRD의 흐름으로 충분), 마이그레이션(기존 데이터 이동 없음, 새 컬럼은 NULL 허용), 보안(권한·동의 경계 변화 없음), 관측(새 지표 없음, PostHog 속성 하나는 I04에 적음), QA(검증 시나리오는 이슈별 완료 기준에 둠).

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture.md · 구조와 결정"]
    PRD --> CON["contract.md · API · bridge"]
    ARCH --> CON
    ARCH --> ROLL["rollout.md · 단계 공개"]
    CON --> ISSUES["issue-map.md · 구현 순서"]
    ROLL --> ISSUES
```

## 아직 정하지 않은 것

| 결정 | 추천 | 결정 시점 |
|---|---|---|
| 약관·개인정보처리방침 영어판의 법적 지위 | 영어판 머리에 "한국어본이 우선한다"는 고지를 둡니다. 영어판을 정본으로 두려면 법률 검토가 필요합니다 | I03 착수 전 |
| 서버 이메일·Slack 알림의 영어판 | 서버 문구 목록 조사 뒤 후속 프로젝트로 엽니다. 이번 범위에는 넣지 않습니다 | 영어 마케팅 면 공개 전 |
| 제품 면 요청·질문 문장의 높임 꼴 | 평서문은 합니다체로 맞추고, 요청("~해 주세요")·질문("~할까요?")은 지금 관행대로 허용합니다(`architecture.md` 문구 기준) | I02 착수 전(랜딩부터 적용) |
