# 명제와 요약에서 빠진 필요한 정보를 원문으로 회수한다

소속 lane: APP-603 SUMMARY. 정보 보존·원문 회수·주제 군집을 이 lane에서 구현·검증하며, 원문 조회·전달 계약은 APP-606 SERVER와 연계한다.
이 문서는 기술별 참고 설계이며 별도 이슈나 구현 브랜치가 아니다. 실험은 소속 lane 구현 브랜치에서 config·run ID로 구분한다.

조사일: 2026-09-14. 상태: 참고 설계·미구현·미실험. 주 구현 repo: heymoa-ai. 원문·revision 조회와 검토 전달은 server 후속 연계.

## 관측한 문제

[src/heymoa/infrastructure/rendering/meeting_summary.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/rendering/meeting_summary.py)는 cluster에 속한 명제의 인용 발화만 요약 모델에 전달한다. 명제가 놓친 조건·대안·배경이 어떤 인용에도 없으면 요약기는 그것을 보지 못한다. [src/heymoa/application/services/meeting_summary_screening.py](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/application/services/meeting_summary_screening.py)가 cluster와 인용 ID를 구조적으로 검증해도 이 의미 누락을 발견하지는 못한다.

예를 들어 원문이 “금요일에 배포하되, 보안 검토를 통과해야 한다”인데 명제가 “금요일 배포”만 보존하면 요약도 조건을 잃을 수 있다. 질의가 “금요일 배포가 확정됐나?”일 때 정확한 조건을 원문으로 되찾고, 확정으로 바뀌지 않게 하는 것이 변경 후 동작이다.

추가로 현재 [src/heymoa/infrastructure/policies/prompts.yml](../../../../../../../../Projects/HeyMoa/heymoa-ai/.worktrees/app-595/src/heymoa/infrastructure/policies/prompts.yml)의 Live 지시는 일부 미채택 제안·가설·반대 등을 추출 대상에서 제외한다. 이것은 모델의 실수와 별개인 **보존 정책에 따른 손실**이다. 모든 내용을 프로젝트 기억으로 승격할 필요는 없지만, 회의에서 어떤 대안을 왜 버렸는지 조회할 경로까지 없애서는 안 된다. 정책을 바꿀지, 원문·주제 층에서 회수할지 비교한다.

## 설계 제안

원문을 정본, 명제·주제·요약을 파생 표현으로 둔다. 모든 표현에 source revision·범위·변환 version을 연결한다. 표면적으로 원문 링크가 있다는 것, 링크를 정상 조회할 수 있다는 것, 질문에 필요한 근거를 실제 찾았다는 것을 따로 측정한다.

| 단계 | 변경 |
|---|---|
| 발화·주제 | 명제 생성과 독립된 발화 단위·주제 membership으로 누락 영역을 탐색 |
| 명제 | 조건·부정·주체·시간을 근거 span과 함께 보존; 확정 여부를 문장 스타일로 추측하지 않음 |
| 요약 입력 | 명제의 인용만이 아니라 주제 원문·인접 근거·미해결/정정 구간을 예산 안에서 읽는 후보 비교 |
| 요약 출력 | paragraph 주장과 source refs, partial 범위, 미해결 항목을 연결 |
| 질문별 조회 | 요약이 답을 충분히 주지 못하면 허용된 전사·원장·승인 기억을 재조회 |
| 회의 후 review | 사건 당시 원문과 현재 승인 상태를 분리해 검토안·변경 diff를 표시 |

원문 전체를 매번 다시 요약하는 것과 recursive summary를 계속 압축하는 것만을 선택지로 두지 않는다. 같은 예산에서 명제+주제+원문 근거를 조합하고, 질문에 맞춰 필요한 부분을 읽는 경로를 둔다. 참조 삭제·접근권 변경 시 파생 표현의 조회 가능성도 재평가한다.

## 보존 대상과 온톨로지

결정·할 일·관찰처럼 프로젝트에 남길 기억과 회의 중 제안·반론·가설·질문 같은 사건은 다른 층이다. 사건이 기억으로 남는 기준은 승인과 제품 의미가 정한다. 현재 kind에 들어가지 않는 내용을 무조건 삭제하거나 가장 가까운 kind로 강제하지 않는다.

각 단위는 원문 근거, 시점, 화자 또는 주체, 양태, 상태와 변환 이력을 가진다. 새 kind·필드가 public 출력에 추가되면 [프롬프트 registry](live-prompt-registry.md)와 [온톨로지·군집](ontology-clustering.md)의 계약 변경과 함께 배포한다. summary 내부 표현의 개선과 server 공개 계약 변경은 구분한다.

## 실험 설계

| 조건 | 무엇을 고정하고 무엇을 바꾸나 | 얻을 판단 |
|---|---|---|
| S0 현행 | 현재 명제→cluster→인용 원문 요약 | 실제 기준선 |
| S1 원문 요약 | 같은 모델·출력 길이, 원문 입력 조건 | 명제 경유 손실의 진단; 긴 입력 비용 별도 |
| S2 보완 입력 | 같은 요약기, 명제+발화 주제+인접/누락 후보 원문 | 입력 회수의 효과 |
| S3 질문별 회수 | S2 표현+원문 retrieval | 빠진 필요한 사실을 찾아 쓰는 효과 |
| S4 충분성 조건 회수 | S3와 같은 도구, 재조회 판단만 변경 | 판정자의 순이득과 false sufficient |

S1의 전체 원문이 다른 조건보다 훨씬 많은 예산을 쓰면 품질 상한이라고 부르지 않고 진단 조건으로 보고한다. 같은 예산의 원문 선택 조건도 함께 둔다. 입력과 생성기를 동시에 바꾸는 비교만으로 원인을 설명하지 않는다.

정답셋은 원문에서 만든 task별 의미 단위와 근거 span이다. 표현별 직접 보존율, 중요 필드 손실, 요약에 없는 필요한 단위의 회수율, 회수 후 최종 사용, factual precision, 업무 성공을 [공통 지표](../research/requirements-review.md)대로 계산한다. 요약의 문장 유사도만으로 조건 보존과 번복 반영을 판정하지 않는다.

필수 slice는 조건부 결정, 정정·취소, 부정, 동명 담당자, 수치·기한, 제안→확정, 미채택 대안의 이유, 질문→답변, 안건 재등장, STT 오류, 답 없음이다. STT의 실제 오류와 요약기가 만든 오류를 구분한다. 원문 자체로 확정할 수 없는 내용은 정답 단위로 발명하지 않는다.

반복 회의 요약과 프로젝트 요약은 최초 입력에서의 손실과 epoch마다 추가된 손실을 구분한다. 같은 요약을 계속 기준으로 삼아 누적 손실을 숨기지 않는다. 삭제·수정된 원문과 잘못 연결된 citation도 회귀 사례로 넣는다.

## 완료와 기각

완료 보고에는 S0 대비 paired 차이, 원본 회의별 결과, 중요 slice, 추가 토큰·호출·latency, 실패 예시를 넣는다. 원문 재조회가 개선되지 않으면 query·chunk·entrypoint 실패인지 생성기의 근거 사용 실패인지 분해한다. 전체 raw 입력이 이미 잘 작동하는 짧은 회의에서는 추가 구조를 적용하지 않는 선택도 허용한다.

품질 gate 수치는 baseline과 사람 판정으로 정한 뒤 holdout 전에 잠근다. 확정되지 않은 사실을 확정으로 바꾸는 회귀와 승인 정본 오염은 별도 필수 gate다. “모든 정보손실 0”을 목표로 쓰지 않는다. 특정 task·시점·예산에서의 보존과 회수 능력을 증명한다.

## 병렬·의존·되돌리기

원문 gold와 S0/S1 비교는 새 온톨로지 완료 전 시작할 수 있다. S2는 발화 단위·주제 계약, S3는 retriever와 source reader, S4는 교정한 충분성 판정에 의존한다. 초기에는 고정 fixture와 저장된 검색 결과로 병렬 개발하고, 마지막에 실제 live 누적 원장과 review→project→chat 흐름을 연결한다.

모델 입력 구성과 fallback 정책을 version flag로 되돌릴 수 있게 한다. 파생 요약을 교체하더라도 원문·이전 revision·평가 결과는 보존한다. 원문 저장 정책 변경은 이슈에서 임의로 수행하지 않는다.

## 근거

[QMSum](https://aclanthology.org/2021.naacl-main.472/)과 [ExplainMeetSum](https://aclanthology.org/2023.acl-long.731/)은 질문별 회의 요약과 근거 연결의 평가 자산이다. [FActScore](https://aclanthology.org/2023.emnlp-main.741/)는 생성 주장 사실성을, [ACU 기반 인간 평가](https://aclanthology.org/2023.acl-long.228/)는 내용 보존을 설계하는 참고다. 이 연구들이 HeyMoa의 S2~S4 성능을 검증했다는 뜻은 아니다.

[PARA/01. 프로젝트/Agentic/Context Engineering/04-압축과 요약 전략.md](../../../../../../../../Documents/Obsidian/Personal-Note/PARA/01.%20%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8/Agentic/Context%20Engineering/04-%EC%95%95%EC%B6%95%EA%B3%BC%20%EC%9A%94%EC%95%BD%20%EC%A0%84%EB%9E%B5.md)의 evidence recoverability와 반복 압축 평가를 제품의 source reader·revision·질문별 recovery 지표로 구체화한다.
