# 8개 Lane 변경안과 실행 이슈

갱신: 2026-09-14. 실행 단위는 아래 8개 lane 이슈이며 lane마다 구현 브랜치 하나를 사용한다. 상태·담당·관계는 [PRO-48 프로젝트](https://linear.app/minswon/project/pro-48-명제관계-온톨로지와-ai-workflow-품질-고도화-c91ebaa34884)의 Linear 이슈가 정본이다.

먼저 [요구사항과 공통 실험 설계](../research/requirements-review.md)를 읽는다. 지정 자료의 평가 방식은 [Evaluation DOCX 검토](../research/evaluation-document-review.md)에 있다. 상세 문서는 구조 변경 후보와 비교 방법이며 실험 성공이나 채택 결론이 아니다.

## Lane과 상세 참고

| Lane·이슈 | 한 브랜치에서 다룰 변경 | 상세 참고 |
|---|---|---|
| LIVE · [APP-600](https://linear.app/minswon/issue/APP-600) | 명제 정의 registry/compiler, 연결 대상 retrieval, classifier·생성·연결 chaining, 온라인 rubric | [정의·프롬프트](live-prompt-registry.md), [생성·연결](live-generation-linking.md), [검색](korean-retrieval.md) |
| RELATIONS · [APP-601](https://linear.app/minswon/issue/APP-601) | 관계 온톨로지·상태 효과, 담당·기한 assignment와 정정 | [온톨로지](ontology-clustering.md), [assignment와 프로젝트 관계](meeting-evaluation-project-change.md) |
| EVALUATION · [APP-602](https://linear.app/minswon/issue/APP-602) | 결정 명확성·할 일 구체성·남은 질문의 근거 기반 관찰·제안 | [회의 평가](meeting-evaluation-project-change.md) |
| SUMMARY · [APP-603](https://linear.app/minswon/issue/APP-603) | 발화 기반 주제 군집·Leiden 비교, 요약 손실 관측·원문 회수 | [발화 군집](ontology-clustering.md), [정보 보존·회수](summary-evidence-recovery.md) |
| PROJECT · [APP-604](https://linear.app/minswon/issue/APP-604) | 승인 기억 대비 변경·충돌, 개념 요약, 프로젝트 간 연결 | [프로젝트 분석](meeting-evaluation-project-change.md) |
| AGENT · [APP-605](https://linear.app/minswon/issue/APP-605) | orchestrator·scope, 한국어 embedding·lexical·fusion·graph 읽기, web gateway·guardrail, 부족한 공통 평가 모듈 | [orchestrator](agent-orchestration.md), [scope](agent-scope-evidence.md), [검색](korean-retrieval.md), [웹·guardrail](agent-guardrails-web.md), [평가 기반](benchmark-rubric.md) |
| SERVER · [APP-606](https://linear.app/minswon/issue/APP-606) | AI 여섯 lane의 원문·revision·권한·결과·event 소비와 저장·적용 계약 | [scope·근거](agent-scope-evidence.md), [계약](../contract.md) |
| WEB · [APP-607](https://linear.app/minswon/issue/APP-607) | 서버 계약에 따른 결과·검토 상태·진행·부분 결과·내부/외부 출처 표시 | [scope·근거](agent-scope-evidence.md), [웹·진행](agent-guardrails-web.md) |

이 폴더의 상세 기술 문서 10개는 위 lane의 참고 자료다. 문서 안의 소주제·비교군·“이슈 제안”은 별도 실행 이슈나 브랜치를 뜻하지 않는다. 여러 lane이 같은 문서를 참고해도 위 표의 책임을 따른다. 담당·기한 추출은 RELATIONS가 소유하고 EVALUATION은 결과를 소비해 결손을 관찰한다.

## 평가와 구현의 소유권

[APP-578](https://linear.app/minswon/issue/APP-578)의 짧은 질의·긴 발화 회귀와
[APP-580](https://linear.app/minswon/issue/APP-580)의 희귀어·term 가중 요구는 APP-605가 인수한다.
두 검색 과제를 별도 이슈·브랜치로 진행하지 않는다. 구현 완료로 간주하는 것이 아니라
[검색 비교와 회귀 조건](korean-retrieval.md#기존-검색-과제의-인수-경계)을 같은 lane에서 검증한다.
옛 표 폐기는 [APP-522](https://linear.app/minswon/issue/APP-522), 배포 전 설정 검사와 dev 배포 연결은
[APP-525](https://linear.app/minswon/issue/APP-525)에 남긴다. 이 운영 작업을 검색 품질 실험과 중복 구현하지 않는다.

기존 APP-595의 runner·누적 replay·공통 benchmark를 재사용한다. 인수 후 부족한 공통 모듈은 APP-605 안에서 한 담당자가 수정한다. 각 lane은 자신의 criterion·fixture·baseline·회귀 결과를 소유한다. 평가만의 신규 이슈·브랜치는 만들지 않는다.

프롬프트·모델·검색 설정·알고리즘 대안은 해당 lane 브랜치 안의 config/run으로 비교한다. 실험별 이슈나 구현 브랜치를 추가하지 않고 run ID·결과 디렉터리·색인 namespace로 산출물을 구분한다. 공용 DTO·builder·evaluator를 여러 lane이 동시에 수정하지 않는다.

## 병렬 의존 관계

```mermaid
flowchart TD
    BASE[APP-595 공통 실행 기반] --> LIVE[APP-600 LIVE]
    BASE --> REL[APP-601 RELATIONS]
    BASE --> EVAL[APP-602 EVALUATION]
    BASE --> SUM[APP-603 SUMMARY]
    BASE --> PROJ[APP-604 PROJECT]
    BASE --> AGENT[APP-605 AGENT]
    LIVE --> SERVER[APP-606 SERVER]
    REL --> SERVER
    EVAL --> SERVER
    SUM --> SERVER
    PROJ --> SERVER
    AGENT --> SERVER
    SERVER --> WEB[APP-607 WEB]
```

AI 여섯 lane은 작은 고정 fixture와 retrieval/tool replay로 병렬 개발한다. 원문 ID·revision·공통 평가 입력을 먼저 맞추되 모든 라벨·모델 비교가 끝날 때까지 서로 기다리지 않는다. lane 간 최종 결과를 연결하는 통합 replay는 각 lane의 완료 조건에 포함하며 별도 통합 이슈를 만들지 않는다.

화살표는 실제 계약 인수 순서다. SERVER·WEB도 고정 mock으로 준비할 수 있지만 AI가 필요한 형태를 정한 뒤 서버가 수신·저장·적용하고 web이 확정 계약을 소비한다. 경계별 호환 배포와 되돌리기는 해당 lane에서 검증한다.

## 완료 기준

각 lane은 `관측 실패 → 가설 → 구조/입력 변경 → 대조 실험 → 채택/기각 → 회귀/되돌리기`를 한 이슈 안에서 완결한다. 일부 대안이 기각됐다는 이유만으로 lane 전체가 완료되지는 않는다. 필요한 제품 변경과 소비자 계약·통합 검증까지 충족해야 한다.

완료된 APP-452·APP-565·APP-569·APP-577은 기준선과 과거 경험으로 참조한다. 내부 API 인증은 APP-500과 중복 구현하지 않는다. 실험 수치와 운영 검증 없이 개선 완료를 표시하지 않는다.
