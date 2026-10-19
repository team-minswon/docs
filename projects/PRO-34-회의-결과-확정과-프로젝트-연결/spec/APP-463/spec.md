# 명제 기반 회의 맥락 보강과 평가

> 회의 전체 명제를 유지하면서 회의 안 관계와 근거 있는 평가를 생성하고, 각각의 실패를 구분해 server에 전달한다.

- 이슈: [APP-463](https://linear.app/minswon/issue/APP-463)
- 프로젝트: [PRO-34 회의 결과 확정과 프로젝트 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server · heymoa-web
- 계약 변경: `contracts/specs/openapi3-ai.yml`의 명제 기반 분석 입력·결과 경계 추가. 기존 분석 요청의 의미는 유지한다.
- 근거 계약·ADR: [계약 소유권과 확정 순서](../../../../contracts/README.md), [AI 내부 REST](../../../../contracts/specs/openapi3-ai.yml). 이번 설계에서 변경하는 ADR은 없다.
- 읽은 문서: docs `origin/main @ dc142eb`
- 역할 경계 근거: [PRO-45 실시간 맥락 역할 경계 정리](https://linear.app/minswon/project/pro-45-실시간-맥락-역할-경계-정리-f0009e43a576)의 프로젝트 정의와 사용자 지시. PRO-45 PRD는 읽은 `origin/main`에 없어 확인 근거로 삼지 않는다.

## 문제

현재 코드의 `CreateAnalysisRequest`는 명제 원장을 선택적인 보조 입력으로 받는다. `AnalysisResult`는 별도로 생성한 분석 항목과 출처 참조를 담는다. 이 구조만으로는 원본 명제를 그대로 검토하면서 관계와 회의 평가를 독립적으로 저장할 수 없다. 이는 코드 정적 확인이며 실제 회의 품질 측정 결과는 아니다.

APP-463은 명제 자체를 analysis 본문으로 사용하는 범위와 회의 평가를 추가했다. 읽은 PRD에는 이 확장 범위가 아직 반영되지 않았다. 이 spec은 사용자가 확인한 해당 이슈의 설계를 기록하며 PRD나 공유 계약이 이미 갱신되었다고 전제하지 않는다.

## 설계

App Server는 전사·명제·관계의 정본과 이력, 순서 있는 읽기, 권한·저장 무결성을 관리한다. AI Server는 원본에서 분석 입력을 구성하고 맥락 설명·관계 제안·회의 평가를 생성·검증한다. 화면 구성과 검토 저장은 [APP-460](https://linear.app/minswon/issue/APP-460), 승인과 확정 기억은 [APP-462](https://linear.app/minswon/issue/APP-462), 이전 회의 비교와 agent 조회는 [APP-461](https://linear.app/minswon/issue/APP-461)이 맡는다.

| 책임 | AI Server | App Server |
|---|---|---|
| 원본과 이력 | 허용된 원본을 읽어 분석한다 | 전사·명제·관계·화자 상태와 버전·종료 경계를 제공한다 |
| 입력 구성 | 분석 준비 판단, 문맥 선별·순서 구성·모델용 번호 매핑과 출력 복원을 맡는다 | 조회의 순서·누락 여부·읽은 버전을 보장한다. 모델용 입력을 만들지 않는다 |
| 의미 판단 | 관계 방향·의미·근거 역할과 평가 타당성을 검증한다 | AI 의미 규칙을 복제하지 않는다. 참조 존재·소속·revision 등 저장 무결성을 검증한다 |
| 진행과 복구 | AI 소비 오프셋·분석 실행과 재전달을 추적한다 | 저장된 반영 사실·버전을 제공한다. 기존 apply 중복은 첫 결과를 반환하며 사람의 오래된 쓰기는 CAS로 거절한다 |
| 사람의 승인 | 검토 전 제안만 반환한다 | 권한·검토 완료·비교 버전을 확인하고 승인된 변경을 원자적으로 저장한다 |

**최소 구현.** 기존 모델 호출·작업 접수·결과 보관·전달 기능은 필요한 부분만 재사용한다. 두 결과 영역 때문에 범용 workflow 엔진, 별도 outbox, 플러그인식 처리기, 서버의 의미 검증기를 도입하지 않는다. 분류기·임베딩 저장소·인출 체계를 이번 이슈에서 다시 만들지 않는다. APP-461과 공유할 것 같다는 이유만으로 추상화하지 않고 실제 공통 사용이 확인된 부분만 공유한다. 실패 구분·참조 무결성·멱등성은 완료 기준이므로 생략하지 않는다.

```mermaid
flowchart TB
    S["App Server: 원본·이력·버전·저장 사실 제공"] --> V["AI: 준비 판단·입력 구성·의미 검증"]
    V --> R["원본 명제를 참조하는 맥락·관계 생성"]
    V --> E["회의 평가 생성"]
    R --> O["영역별 결과·처리 상태·입력 버전"]
    E --> O
    O --> D["server: 결과와 사람의 검토본 저장"]
    D --> C["server: 검토·권한·버전 확인 후 전체 확정"]
```

**입력 준비와 검증.** App Server는 종료 경계, 명제 반영 결과·버전, 화자 처리 상태 등 저장 사실과 회의 전체 원본을 일관된 읽기로 제공한다. AI는 그 사실과 자기 소비 진행을 대조해 마지막 전사까지 반영됐는지, 분석을 시작할 수 있는지 판단하고 실행 입력을 고정한다. App Server가 명제의 의미를 해석하거나 모델용 문맥·번호맵·파생 해시를 계산하지 않는다. 원본을 요청에 싣는지 조회로 전달하는지는 운반 방식이며 이 소유권을 바꾸지 않는다. 마지막 배치나 열린 명제만을 전체 회의로 취급하지 않으며 기존 별도 요약 성공을 준비 조건으로 요구하지 않는다.

AI는 요청에 실린 입력의 형식·참조 일관성을 접수 전에 검증하고, 조회로 읽는 데이터는 읽은 뒤 모델 호출 전에 검증한다. 중복되거나 서로 모순되는 명제 revision, 범위 밖 참조, 누락된 필수 입력을 조용히 버리고 분석하지 않는다. 화자 실명을 모르는 정상 입력과 참조가 깨진 입력은 구분한다. App Server는 요청 범위의 데이터와 완전성 정보를 제공하고 AI는 누락·변경 여부를 확인한다. AI가 제공되지 않은 명제의 존재를 추측하지 않는다.

반영 이력의 배열 순서는 실제 저장 종결 순서를 뜻한다. 서버의 과거 조회는 실패를 제외하고 구간·ID로 정렬했으므로 재사용하지 않는다. APP-460은 실제 종결 때 저장한 순서와 실패 구간을 같은 읽기로 제공한다. 순서 출처가 없는 과거 행은 버리거나 시각·ID로 순서를 합성하지 않고 `read.applyOrderKnown=false`로 표현한다. AI는 이를 SOURCE_BINDING_UNAVAILABLE로 보관하고 모델을 호출하지 않는다. 기존 순서 보장 계약으로 보낸 요청은 필드 생략 시 true로 유지하며 새 기본값이 기존 입력 버전을 바꾸지 않는다. 후속 성공만으로 순서 미확인을 성공으로 바꾸지 않는다.

**원본과 맥락.** AI는 원본 내용과 ID를 바꾸지 않는다. 설명은 원본을 참조하는 부가 결과로 반환하며 원본 담당자·기한을 자동 갱신하지 않는다. 지시어·담당자·기한을 실제 근거로 해소하지 못하면 미확인으로 남긴다. 관계가 없는 명제, 질문·보고·인사이트도 원본 analysis 입력에서 사라지지 않는다. 철회·대체된 내용은 이력으로 구분한다.

**사람의 수정 뒤 재검토.** APP-460의 사람 편집은 원장 HUMAN revision과 별개인 검토 항목이다. AI는 전체 원본과 같은 읽기의 검토본을 함께 받으며, 원본의 반영 사실로 준비를 판단하고 검토본의 현재 내용을 관계·평가 대상으로 사용한다. 원본 명제와 검토 항목의 참조 종류를 구분하고 검토본·항목 revision을 입력 버전에 묶는다. 검토본이 없는 기존 요청은 원본 대상으로 유지한다.

검토 항목의 원본 명제 참조는 선택적인 출처다. 사람의 추가 항목에 가짜 원본 ID를 부여하지 않고 실제 전사 근거를 검증한다. 제외된 항목은 현재 관계 끝점으로 사용하지 않으며, 편집 전 원본을 현재 대상으로 다시 끼워 넣지 않는다. 검토본이 있으면 결과의 끝점과 설명은 검토 항목을 참조하고 원본 출처와 혼동하지 않는다. 검토본 변경은 새 입력·새 요청이며 이전 관계 성공을 재사용하지 않는다. 이전 원본 대상 실행의 보관 결과는 당시 참조 형식 그대로 재전달한다.

**관계 확장의 소유권.** 관계 어휘·허용 끝점·방향·의미 규칙은 AI가 소유한다. App Server에 전달하는 관계 kind는 열린 문자열이며 표시 이름과 정의 버전을 함께 보존한다. 의미 식별자는 kind와 정의 버전이고 표시 이름은 식별자나 실행 명령이 아니다. AI가 새 관계를 추가할 때 server enum·종류별 분기 변경을 요구하지 않는다. 최초 공통 전달·저장 계약 도입은 APP-460의 후속 통합 범위다. 서버는 공통 형식·권한·소속·참조·revision CAS를 검증하고 미등록 kind도 보존한다. 화면은 표시 이름·방향·근거로 미등록 관계도 검토할 수 있어야 한다. 관계 승인만으로 원본의 완료·취소·대체를 실행하지 않으며 APP-462의 명시적 상태 변경 계약과 구분한다. AI 내부 모델 출력은 등록된 어휘로 제한한다. 정의를 변경해도 과거 결과의 정의 버전·표시 이름을 현재 정의로 덮지 않는다.

**회의 안 관계.** 결정에서 나온 할 일, 이슈가 배경인 결정, 이슈를 해결한 결정, 이슈에 대응하는 할 일에 더해 안건 소속·현황 보고의 진행 대상·인사이트의 판단 근거를 제안한다. 각 제안은 양쪽 명제와 revision, 방향·의미, 이유와 실제 근거로 추적할 수 있어야 한다. 같은 안건 또는 가까운 발화라는 사실만으로 인과관계를 단정하지 않는다. 근거가 부족한 판단은 불확실로 남기며 관계가 없는 정상 결과와 구분한다.

| 종류 | 연결과 처리 경계 |
|---|---|
| 안건 | 안건 이외의 명제에서 입력에 존재하는 안건으로 소속을 제안한다. 여러 안건과 실제로 관련되면 복수 소속을 허용한다. 새 안건이나 안건 간 계층은 만들지 않으며 소속을 확인하지 못하면 묶지 않는다. |
| 결정 | 이슈의 배경·해결 관계와 결정에 따른 실행을 연결한다. 연결 제안으로 결정 내용이나 이슈 상태를 바꾸지 않는다. |
| 실행 항목 | 어떤 결정의 실행인지, 어떤 이슈에 대응하는지 연결한다. 담당자·기한·완료 상태를 자동 갱신하지 않는다. |
| 이슈 | 결정·대응 작업과 연결한다. 해결 관계 제안과 원본의 실제 상태는 구분한다. |
| 질문 | 기존 답 명제에서 원래 질문으로 향하는 해결 출처를 보존한다. 새 답이나 질문 해결 관계를 추론해 저장하지 않는다. 해결된 질문도 안건 소속과 평가 근거로 사용할 수 있다. |
| 현황 보고 | 보고에서 대상 결정·실행 항목·이슈로 진행 설명을 연결한다. 적용 사실과 효과 미확인을 구분하며 보고만으로 대상을 완료·해결 처리하지 않는다. |
| 인사이트 | 인사이트에서 결정으로 판단 근거를 연결한다. 해당 관찰·제약·기준이 그 판단에 사용됐다는 근거가 필요하며 주제 유사성만으로 연결하거나 인사이트를 결정으로 바꾸지 않는다. |

서버의 현재 명제 저장·응답에는 표준 안건 소속이 없다. 불투명 metadata를 소속으로 복원하지 않으며 안건 소속은 새 분석의 미승인 관계 제안으로 표현한다. 기존 질문 해결 출처는 revision 조회의 결과→질문 참조이며 head 응답에 있다고 가정하지 않는다. 서버 RESOLVE의 결과 kind 허용 범위와 AI의 의미 제한은 구분한다. 현황 보고·인사이트가 기존 RESOLVE 결과로 생성됐으면 그 질문 출처를 보존하지만 두 kind를 RESOLVED로 닫지 않는다. 같은 끝점·같은 의미의 중복은 합치고, 소속과 판단 근거처럼 의미가 다른 관계는 함께 유지한다.

**회의 평가.** 점수 없이 결정의 명확성·할 일의 구체성·남은 논점에 대한 관찰과 개선 제안을 제공한다. 각 평가에 참조 명제·전사, 평가 가능한 범위와 생성 기준을 남긴다. 개인의 능력·성향·순위와 발화량 기반 평가는 하지 않는다. 담당자 칸이 비어 있다는 관찰만으로 회의에서 담당자를 정하지 않았다고 단정하지 않는다. 평가할 근거가 없으면 그 한계를 표시하고 좋은 평가나 실행 실패로 바꾸지 않는다.

**실행과 전달.** 관계와 평가는 독립된 처리 결과를 갖는다. 맥락 보강 실패도 관계 쪽 처리 결과에 드러내고 기존 명제로 대체해 성공처럼 보이지 않게 한다. 평가만 실패해도 관계 성공 결과를 보존하며, 관계만 실패해도 평가 성공 결과를 보존한다. server는 실패·정상 빈 결과·판단 불확실·평가 불가를 구분할 수 있어야 한다.

App Server가 제공한 원본 revision과 AI 실행 식별자는 입력 구성부터 결과 전달까지 이어진다. AI는 실제 모델 입력을 추적하고 같은 실행의 재전달에는 보관한 같은 결과를 사용한다. 새 입력이나 명시적 재생성은 AI가 새 실행으로 식별한다. 동일 AI 실행 식별자의 다른 입력은 AI에서 충돌로 감지하며 이를 App Server의 입력 해시 검사로 옮기지 않는다. PRO-45 기존 apply의 같은 runKey 재요청은 첫 결과를 반환하는 계약을 유지한다. 사람의 검토 revision·승인 버전 CAS는 App Server가 담당하며 모델 입력 해시와 구별한다. 정확한 wire 필드·오류·경로는 AI 구현에서 정한 뒤 소유 계약에 반영하며 server spec의 입력으로 넘긴다.

**호환성과 배포.** AI가 새 분석 입력·결과를 먼저 지원하고, APP-460에서 server의 원본 제공·저장·호출을 연결한 뒤 web을 연결한다. 전환 기간에는 기존 요청과 callback을 지원하되 새 결과를 구형 요약 항목으로 위장하지 않는다. server가 수용하기 전에는 새 결과를 기존 callback 소비자에게 보내지 않는다. AI 내부 경계는 구현으로 구체화한 뒤 공유 계약에 반영하고, public REST를 web이 소비하기 전에 확정한다.

**server 소비자 제약.** 입력 버전에는 명제뿐 아니라 전사·근거·화자 매핑·회의 종료 경계를 함께 묶는다. 종료 신호나 cursor 도달만으로 마지막 명제 반영 성공을 추정하지 않는다. 현재 AI의 `WATERMARK_STATUSES`에는 포기한 배치인 ABANDONED도 포함되므로 실제 반영 결과와 미해결 시도를 함께 대조한다. 준비 실패·미완료·준비된 정상 빈 회의를 구분하며 정상 빈 회의는 관계 없음과 평가 불가로 처리한다.

AI는 철회·대체된 명제를 이력으로 유지하고 현재 관계 생성의 끝점에서 제외한다. CLOSED 전체를 제외하지 않고 closeReason을 구분한다. 현 계약의 RESOLVED는 QUESTION에만 허용되며 해결된 질문도 원본과 평가 근거로 유지한다. 이슈가 해결되었다는 판단은 이슈와 결정 사이의 관계 제안으로 표현한다. 이 판단을 ISSUE의 CLOSED/RESOLVED 상태로 변환하거나 현 종료 규칙을 확대하지 않는다. 기존 실시간 Proposal 타입에 필요한 종료 사유가 없으면 이 분석의 입력 경계에서 보존하며 closed 값만으로 의미를 복원하지 않는다.

새 결과는 관계·평가 각각의 처리 상태, 결과 버전, 오류와 완료 여부를 표현한다. 누락된 영역을 성공 빈 결과로 해석하지 않는다. 기존 callback에 영역별 결과를 나눠 전송하는 방법은 사용하지 않는다. server pane의 기존 코드 검토에서는 첫 terminal 결과 뒤 후속 callback을 무시하는 소비자 제약이 보고되었다. 이는 정적 검토 근거이며 새 소비자의 동작은 APP-460에서 별도 검증한다.

동일 결과 재전달과 실패 영역 재생성은 구분한다. 후자는 새 실행·결과 버전으로 추적하고 재생성을 요청한 영역을 명시한다. 요청하지 않은 영역의 부재와 요청했지만 누락된 결과를 구분하며, 전달하지 않은 성공 영역을 삭제하지 않는다. 새 입력 오류를 구형 전사 요약으로 자동 우회하지 않는다.

APP-463 생성 성공은 승인 또는 확정 가능 신호가 아니다. APP-461의 필수 프로젝트 비교 완료, 사용자 수정·제외 뒤 관계 재검토, 비교 대상 프로젝트 승인 버전 검증은 server가 판정한다. 승인 당시 평가 상태·버전도 보존하되 평가를 사실 명제로 승격하지 않는다. 이 문단의 server 저장·확정 구현은 APP-460·462의 후속 완료 조건이며 APP-463 구현 완료로 대체하지 않는다.

**화자 처리 대상의 저장 출처.** server dev `5a707584`에는 전사·화자 매핑의 명시적 revision과 과거 처리 대상 기록이 없다. APP-460 spec `origin/docs/app-460/analysis-review @ 1082c9c`는 불변 전사를 실제로 읽은 ID와 raw speakerLabel 결과를 기존 DiarizationJob의 mappingResult에 성공과 같은 트랜잭션으로 보관한다. 같은 DB 스냅샷의 현재 raw 매핑이 그 기록과 일치할 때만 대상 ID 목록을 제공한다. 사람의 정정은 별도 원본 사실이며 기계 성공의 증거로 바꾸지 않는다.

AI는 제공된 대상 ID 목록과 입력 전체 전사 ID의 집합 일치·중복 부재를 검사한다. 목록의 null은 출처 부재, 빈 목록은 실제 빈 처리 대상이다. 후속 전사가 추가되면 예전 대상 목록으로 준비 성공하지 않는다. 숫자 revision 필드는 호환상 유지하고, 실제 대상 목록이 없으면 기존 revision 연결을 검사한다. 두 증거가 함께 제공되어 서로 모순되면 새 원본을 요구한다. 필드가 없거나 null인 기존 요청의 입력 버전과 보관 snapshot은 변경하지 않아 같은 요청의 재전달을 유지한다.

완료 상태, 현재 maxSequence, createdAt/updatedAt 또는 같은 DB 읽기 자체를 과거 처리 대상의 증거로 바꾸지 않는다. 과거 성공의 null을 현재 대상으로 채우지 않는다. 어느 방식으로도 출처를 확인할 수 없는 비어 있지 않은 회의는 SOURCE_BINDING_UNAVAILABLE다. 실제 server 저장·제공 통합 전에는 사용자에게 경로를 열지 않는다. 전사 본문·좌표의 불변 전제가 바뀌면 대상 ID만으로 증명할 수 없으므로 revision 계약도 함께 바꾼다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 전사를 다시 요약해 새 결정·할 일 생성 | 원본 명제와 검토 대상이 갈라지고 원본 수정 없이 내용이 바뀐다. |
| 회의 종합 점수와 개인 점수 제공 | 검증된 척도가 없고 근거 부족을 숫자로 감춘다. 이번에는 설명 가능한 피드백을 선택한다. |
| 기존 분석 요청을 즉시 교체 | 아직 전환하지 않은 server의 종료 분석을 깨뜨린다. 전환 기간의 두 형식 유지 비용을 수용한다. |
| 관계·평가 중 하나가 실패하면 전체 실패 | 성공 결과를 잃고 평가 장애가 명제 검토를 막는다. 영역별 처리 상태를 유지하는 복잡성을 수용한다. |
| APP-461·server 구현 완료까지 대기 | 첫 회의의 관계·평가는 이전 기억 없이 검증할 수 있다. 준비된 전체 스냅샷 fixture로 먼저 구현한다. |

## 범위 밖

명제 분류 재구현, 새로운 안건·결정·할 일 생성, 이전 회의 비교, 확정 그래프 조회, 검토 화면, server 저장·승인 구현은 포함하지 않는다. 질문 해결의 새 관계 어휘나 안건 간 계층은 만들지 않는다. AI 평가를 프로젝트 사실로 승격하지 않으며 외부 도구를 실행하지 않는다. 기존 내부 인증 전체 개선은 APP-500의 범위다.

## 실패와 되돌리기

요청 자체의 입력 검증 실패는 접수 단계에서 감지한다. 조회형 입력의 준비·참조 검증은 원본을 읽은 뒤 모델 호출 전에 수행하며, 이미 접수한 실행의 실패는 결과 경로로 전달한다. 모델 호출·구조화 출력·근거 참조 검증 실패는 해당 영역의 실패로 전달한다. 입력에 없는 근거를 삭제한 뒤 정상 빈 결과로 반환하지 않는다. 서비스 흐름에서 실행·전달 실패를 관측하고 생성 내부의 판단과 호출은 Langfuse로 추적한다. 큐를 넘는 식별자는 작업에 명시하며 ContextVar 전파를 가정하지 않는다.

**APP-579 구현 결과(heymoa-ai `fix/app-579/meeting-relations`).** 병합 뒤 처음 실제 게이트웨이 모델로 관계 생성을 돌렸더니(분석 eval 전사 6건, 실시간 lane 으로 명제를 만들어 입력) 6건 전부 실패였다. 원인은 출력 스키마의 enum 설명이 `$ref` 옆 키워드로 나가 strict JSON schema 가 거절한 것과, 관계 하나의 종류·방향 오류로 영역 전체를 버리던 검증이었다. 프롬프트 규칙을 더하지 않고 구조를 바꿨다.

- **출력이 틀린 관계를 만들 수 없다.** 명제 라벨은 종류마다 따로 매기고(`D1`·`T1`·`I1`·`Q1`·`S1`·`N1`·`A1`) 입력은 종류별 목록으로 실어 라벨이 1부터 오른다(모델이 셀 것이 없다). 관계 출력은 종류별 목록이고 칸 이름이 곧 끝점의 종류와 방향이다(`executes.decision`·`action_item`). 종류가 하나인 칸은 그 종류 표의 번호만 받으므로 뒤집힌 방향·다른 종류의 끝점·잘못 옮겨 적은 revision 이 출력에 존재하지 않는다. 출력 클래스의 종류·방향이 domain 정의와 같은지 테스트가 본다(heymoa-ai `infrastructure/agent/analysis/meeting_output.py`).
- **어댑터는 라벨을 옮기고 해석·선별은 application 이 한다.** 어댑터는 `RelationDraft`(라벨 그대로)를 내고 `screen_relations` 가 관계 하나 단위로 해석한다. 표 밖 라벨·없는 근거 번호·근거 없는 제안·철회 끝점·(여러 종류를 받는 칸의) 정의 밖 종류는 그 관계만 사유와 함께 버리고, 같은 관계를 두 번 내면 하나로 합치되 판단이 갈리면 UNCERTAIN 이다. 영역이 실패하는 것은 출력이 스키마로 안 읽힐 때뿐이다. 이 절의 "근거 참조 검증 실패는 영역 실패" 는 그렇게 읽는다.
- **매핑 뒤는 그래프로 코드가 정한다**(`application/services/meeting_relation_graph.py`). 종류 흐름상 cycle 은 이슈↔결정 왕복뿐이라 그 밖은 어휘 정의 오류로 올리고, 왕복과 소속 없는 안건은 표시한다. 우선순위는 점수가 아니라 정렬 키(근거 겹침 → 판단 → 발화 순)이고, 출발 명제 하나의 같은 종류 관계 수는 정책 `meeting-analysis.yml` 의 `graph` 상한을 넘으면 순위 낮은 것부터 사유와 함께 내린다. 상한은 한계선이며 실측 6건에서는 걸리지 않았다.
- 안건 소속이 붙을 뿌리가 없었다. 실시간 lane 의 AGENDA 가 "다음 회의 주제" 만이어서 `live/context` 지시를 이 회의에서 밝힌 주제까지로 넓혔고 공개 smoke 에 그 케이스를 더했다. private eval 의 prompt pin 은 다시 승인해야 한다.
- 실제 모델을 지나는 smoke 가 생겼다(`tests/evaluation/meeting_analysis/`, 실시간 출력을 굳힌 회의 셋, 회의당 호출 하나). 고친 뒤 여섯 회의 실측은 6/6 성공, 관계 65~101개(회차마다 다름), 버린 관계는 회차당 1~6개로 전부 관계 하나 단위다. 수치는 APP-577 spec 「문제」에 있다.

callback 실패는 분석 성공과 별개로 기록하고 동일 결과를 재전달한다. 결과 보관까지 실패해 동일 결과를 복구할 수 없다면 그 실패를 드러내며, 새 생성 결과를 같은 실행의 재전달이라고 보고하지 않는다. 프로세스 중단 뒤의 복구도 같은 원칙으로 검증한다.

server는 늦은 결과의 입력 버전과 현재 검토 버전을 비교하고 사람이 고친 값이나 승인본을 덮지 않는다. 평가 실패는 확정을 막지 않지만 필수 관계 처리 실패 또는 오래된 관계는 검토 완료로 인정하지 않는다. 이 정책의 저장과 승인 검증은 APP-460·462가 구현한다.

새 분석 호출을 중단하면 기존 요청 처리를 유지할 수 있다. 저장된 새 결과는 형식과 입력 버전을 유지하며 자동으로 구형 결과로 변환하지 않는다. 이 이슈의 AI는 정본이나 승인본에 직접 쓰지 않으므로 확정 상태를 되돌리는 작업은 없다. 향후 사람이 승인한 결과는 단순 AI 롤백으로 취소되지 않으며 APP-462의 경계를 따른다.

## 열린 질문

- [ ] 실제 회의에서 평가 표현·근거 적절성을 확인할 표본과 품질 기준은 구현 중 표본을 열어 정한다. 관계 쪽은 APP-579 의 smoke 셋이 표본이고(하한선: 스키마 수용·선별 뒤 관계 존재·안건 소속·버린 비율 절반 이하), 평가 쪽 표본과 임계값은 아직 없다.
- [ ] 긴 회의의 입력 한계와 처리 비용은 전체 스냅샷을 기준으로 측정한다. 일부 입력만 처리하고 회의 전체 평가라고 표시하지 않으며, 수용하지 못한 입력은 명시적으로 실패시킨다.
- [ ] PRD의 확장 범위와 공유 계약은 후속 문서 동기화에서 반영한다. 이 spec 작성만으로 갱신되었다고 간주하지 않는다.

## 성공 기준

- [ ] 지연 이슈·캐시 도입 결정·적용 작업 fixture에서 각 관계의 의미와 근거가 추적되고 관련 없는 작업은 연결되지 않는다.
- [ ] 하나의 결정에서 나온 작업 둘이 각각 연결되며 관계가 없는 명제도 원본으로 남는다.
- [ ] 반환한 모든 참조가 입력 명제 revision과 실제 전사로 해석되고 화자 라벨만으로 담당자 이름을 만들지 않는다.
- [ ] 첫 회의 입력에서도 관계·평가를 수행하며, 근거 부족·정상 빈 결과·평가 불가·실행 실패를 구분한다.
- [ ] 평가만 실패한 경우 관계 결과가, 관계만 실패한 경우 평가 결과가 보존된다.
- [ ] 같은 실행 재전달은 같은 결과로 식별되고 입력이 바뀐 재요청은 기존 결과를 덮지 않는다. 전달 실패와 보관 실패를 각각 주입해 복구 경계를 확인한다.
- [ ] 기존 분석 요청의 접수·callback 계약과 새 요청·결과 계약을 각각 검증한다. server 연결 전에는 fixture 검증과 실제 통합 검증을 구분해 보고한다.
- [ ] ACK 유실 뒤 중복 전달, 역순 결과 도착, 같은 식별자의 다른 내용, 평가 재생성 후 관계 성공 보존을 계약 fixture에 포함한다. AI의 전달 결과를 검증하고 server의 저장 수렴·오래된 결과 거절은 APP-460에서 통합 검증한다.
- [ ] CLOSED/RESOLVED 질문은 원본과 평가 근거로 남고 철회·대체된 명제는 현재 관계 생성에서 제외된다. 이슈 해결은 관계 제안으로 표현하며 ISSUE에 계약 밖 RESOLVED 상태를 만들지 않는다. 요청하지 않은 영역과 요청했지만 누락된 결과를 fixture로 구분한다.
- [ ] cursor가 종료 경계에 도달했어도 포기·미해결 시도가 있으면 정상 준비 완료로 처리하지 않는다. 부분 반영(`PARTIAL_RECORDED`)은 읽힌 구간으로 본다([APP-631](../APP-631/spec.md)). 실제 반영 성공과 정상 빈 결과를 실패 이력과 구분한다.
- [ ] 모델용 문맥·번호 매핑·의미 검증과 준비 판단은 AI에서 수행하며 App Server에 같은 계산을 추가하지 않는다. App Server의 원본 revision·승인 CAS와 기존 apply 멱등 계약을 유지한다.

## 전송 경계 구체화

갱신: 2026-09-08. APP-463 4a 구현 대상이며 App Server 수용·통합 완료를 뜻하지 않는다.

- 새 요청은 `POST /internal/v1/meeting-analyses`다. `requestId`, `previousRunId`(없으면 null), `requestedRegions`(RELATIONS/EVALUATION 중 중복 없는 비어 있지 않은 배열), `callbackUrl`, `inputs`를 받는다. `inputs`는 noteId·projectId·read·proposals·utterances·speakers 전체 원본이다. runId·inputVersion·보존 결과 참조는 AI가 구성하며 요청에서 받지 않는다.
- 원본 명제 참조는 proposalId·revision이며 상태·closeReason·citations·질문 출처 resolves를 포함한다. read는 transcriptRevision·speakerRevision·speakerSourceRevision·boundarySequence·meetingEnded·complete·consistent·speakersProcessed·applies와 선택적인 speakerSourceSegmentIds다. 버전을 모르면 null로 보내며 상태나 timestamp에서 만들어 채우지 않는다. speakerSourceSegmentIds는 실제 처리 대상의 원본 ID 목록이며 생략과 null은 출처 부재, 빈 배열은 실제 빈 대상을 뜻한다. applies는 같은 읽기의 저장 순서인 runId·fromSequence·toSequence·status다.
- AI 접수 응답은 requestId·runId·noteId·projectId·inputVersion·previousRunId·status·requestedRegions·regions·retainedResults를 돌려준다. 최초/진행 중은 202, 종결은 200이며 종결은 승인 신호가 아니다. regions는 요청 영역마다 region·status(PENDING/SUCCEEDED/FAILED)와 성공 resultVersion 또는 실패 error(code/message)를 담는다. 접수 응답에 생성 본문은 넣지 않는다.
- callback은 `/internal/v1/callbacks/meeting-analyses/{requestId}`로 X-Internal-Token을 실어 POST한다. URL 출처·경로는 접수 전에 검증하며 userinfo·query·fragment는 허용하지 않는다. 204가 수신 확인이며 다른 응답·연결 실패는 전달 실패다. AI가 자체 HTTP 재시도를 만들지 않는다.
- callback은 접수 응답과 같은 실행 참조와 status=TERMINAL, 요청한 모든 영역의 종결 결과를 담는다. 성공은 region·status=SUCCEEDED·resultVersion·result, 실패는 region·status=FAILED·error(code/message)다. RELATIONS result는 contexts와 relations, EVALUATION result는 observations·scope·criteria·unavailableReason이다. 누락 배열을 성공 빈 배열로 채우지 않는다.
- 관계는 source·target(proposalId/revision), kind(열린 대문자 문자열), definitionVersion·label·judgment·reason·citations다. 맥락은 proposal·explanation·citations·judgment, 평가 관찰은 axis·observation·suggestion·proposals·citations다. 이력 재전달은 보관 당시 kind·label·정의 버전을 쓰며 현재 AI enum으로 다시 판정하지 않는다.
- retainedResults는 미요청 성공의 region·runId·resultVersion 참조다. 같은 입력의 종결 실행에서만 이어받고 연속 재생성에도 최초 성공 참조를 유지한다. 요청 영역과 겹치거나 중복된 참조는 계약 오류다. 입력이 바뀌면 전 영역을 새로 요청하며 과거 성공을 재사용하지 않는다.
- 요청 문법·원본 참조·callback 오류는 400 INVALID_REQUEST, 같은 요청의 다른 내용/잘못된 이전 실행은 409 MEETING_ANALYSIS_CONFLICT, 보관 조회·쓰기·복원 오류는 503 MEETING_ANALYSIS_UNAVAILABLE로 구분한다. 오류 본문은 기존 AI의 code/message 형태다.
- 준비 실패 코드 NOT_READY·NEW_SOURCE_REQUIRED·SOURCE_BINDING_UNAVAILABLE에는 새 원본이 필요하다. PROGRESS_READ_FAILED·EXECUTION_INTERRUPTED·GENERATION_TIMEOUT·GENERATION_FAILED·INVALID_OUTPUT의 재생성은 App Server 정책 한도 안에서 새 requestId로 수행한다. INPUT_TOO_LARGE는 입력을 자르지 않고 실패를 보존해 처리 한도 검토가 필요함을 드러낸다. 동일 POST 재전송은 항상 같은 실행을 조회·재전달한다.

기계 판독 계약의 새 경로와 schema는 4b 연결 검증 후 AI 소유 `contracts/specs/openapi3-ai.yml`에 동기화한다. 기존 경로는 유지하며 server 생성 계약은 AI가 수정하지 않는다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

### 근거 발화 번호 중복 제거 — [APP-729](https://linear.app/minswon/issue/APP-729)

- 증상: 2026-09-27 21:56 운영 회의 분석 run `0RR9292W44DXZ` 에서 모델이 할 일 하나의 `citations` 에 같은 발화 번호를 두 번 냈다. server 가 콜백 전체를 400(`AiResultInvalidException`, `RELATIONS.assignments[150].citationsDistinct`)으로 거절해 성공한 관계·평가 영역까지 저장되지 않았다.
- 원인: `resolve_citations` 가 번호를 발화 id 로 바꾸기만 하고 중복을 그대로 넘겼다. server 의 근거 중복 거절은 맞는 계약이라 완화하지 않는다.
- 고친 방식: `resolve_citations` 가 처음 나온 순서를 지키며 같은 번호를 한 번만 남긴다. server 가 `citationsDistinct` 를 거는 여섯 자리(맥락·관계·할 일 담당·프로젝트 관계·할 일 변경·평가 관찰)가 ai 쪽에서 모두 이 함수를 지나는 것을 확인했다. 요약에는 `citations` 가 없다.
- heymoa-ai [PR #182](https://github.com/team-minswon/heymoa-ai/pull/182), dev `8343e414`. 2026-09-27 22:55 KST 운영 배포(`c6400f18`, deploy run 36324085396)에 다른 이슈와 함께 실렸다. 운영에서 동작을 따로 검증하지는 않았다.
- 남은 한계: 고치기 전에 보관된 결과(`meeting_result_archive`)를 다시 보내는 경로는 저장된 값을 그대로 싣는다. 이미 중복이 든 보관본을 재전송하면 여전히 거절된다.
- 이슈에서 뺀 것: 콜백 거절이 화면을 30분간 「분석 중」에 두는 문제는 server 쪽 별건이다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-463/명제-기반-회의-맥락-보강-회의-안-연결-제안회의-평가)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

분류가 끝난 명제 자체를 analysis 본문으로 사용합니다. 전사를 다시 요약해 결정·할 일을 별도로 만드는 대신, 기존 명제가 어떤 논의에서 나왔고 서로 왜 이어지는지를 보강합니다. 회의에 대한 평가도 같은 입력을 참조하는 별도 분석 결과로 생성합니다. 변경 대상은 heymoa-ai입니다.

## 하는 것

- [ ] server가 같은 읽기에서 제공한 회의 전체 명제·전사·화자 처리 대상·실제 반영 순서의 저장 사실을 받고 AI가 준비 여부를 판단합니다. 출처가 없는 버전을 합성하지 않습니다. 마지막 배치나 열린 명제만으로 전체 회의를 평가하지 않습니다.
- [ ] 원본 명제의 내용과 ID를 유지합니다. 설명이 필요하면 해당 명제에 맥락 설명을 붙이되, 별도의 결정·할 일을 다시 생성하거나 원본을 몰래 고치지 않습니다. 지시어·담당자·기한을 근거로 해소하지 못하면 미확인으로 남깁니다.
- [ ] 결정 → 할 일(실행), 이슈 → 결정(결정의 배경), 결정 → 이슈(해결), 이슈 → 할 일(대응)의 관계를 제안합니다. 안건 소속, 진행 보고, 인사이트의 결정 근거 연결도 제안합니다. 원장에 안건 소속이 저장돼 있다고 가정하지 않으며 기존 질문 해결 출처와 철회 사유를 보존합니다. 관계의 열린 kind·표시·정의 버전을 보관해 서버 의미 분기에 의존하지 않습니다.
- [ ] 관계마다 양쪽 명제 ID·revision, 방향·의미, 판단 이유와 실제 근거 전사를 반환합니다. 두 항목이 같은 안건에 있거나 가까이 발화됐다는 이유만으로 인과·해결을 단정하지 않습니다. 근거 부족과 관계가 없는 정상 결과를 구분합니다.
- [ ] 회의 평가를 명제와 구분된 결과로 반환합니다. 초안은 점수 없는 ‘결정의 명확성·할 일의 구체성·남은 논점’ 피드백입니다. 각 평가에는 관찰 내용·개선 제안·참조 명제/전사·평가 가능한 범위·생성 기준 버전을 붙입니다. 사람의 능력·성향을 평가하지 않습니다.
- [ ] 명제의 담당·기한이 비어 있다는 관찰과 ‘실제로 담당자를 정하지 않았다’는 판단을 구분합니다. 후자는 관련 전사까지 확인해야 합니다. 미해결 질문·이슈도 평가의 근거로 참조하되 새로운 관계 어휘를 만들지는 않습니다.
- [ ] 원본과 별도 검토본을 함께 받으면 포함된 최신 검토 항목으로 분석합니다. 사람 추가 항목의 원본 없음과 REVIEW 참조를 보존하고, 편집·제외로 입력이 바뀌면 이전 성공 결과를 그대로 재사용하지 않습니다.
- [ ] 관계와 평가의 처리 상태를 분리합니다. 한쪽 실패가 다른 쪽의 성공 결과를 지우지 않으며, 실패를 빈 결과나 좋은 평가로 반환하지 않습니다. 동일 실행 재전달은 중복 저장되지 않도록 입력 버전과 실행 식별자를 반환합니다.

## 안 하는 것

* 이전 회의와의 연결은 [APP-461](<https://linear.app/minswon/issue/APP-461>), 저장 사실 제공·요청 보관·사용자 수정은 [APP-460](<https://linear.app/minswon/issue/APP-460>), 확정은 [APP-462](<https://linear.app/minswon/issue/APP-462>)가 맡습니다.
* 명제 정본·확정 그래프에 직접 쓰지 않습니다. 관계는 승인 전 제안이고, 회의 평가는 AI의 해석이지 프로젝트의 사실 명제가 아닙니다.
* 기존 명제 분류를 다시 구현하거나 새 질문 관계 어휘, 개인별 점수·순위, 발화량 기반 능력 판단을 도입하지 않습니다.

## 완료 기준

- [ ] ‘지연 문제 → 캐시 도입 결정 → 적용 작업’ 입력에서 각 연결의 의미와 근거가 나오고, 관련 없는 작업은 연결되지 않습니다.
- [ ] 같은 결정에서 나온 할 일 둘은 각각 연결되며, 관계가 없는 명제도 analysis 입력에서 사라지지 않습니다.
- [ ] 모든 결과가 입력 명제 ID·revision과 실제 전사로 추적되고, 화자 라벨만으로 담당자 이름이 만들어지지 않습니다.
- [ ] 이전 확정 기록이 없는 첫 회의에서도 회의 안 연결과 평가가 동작합니다.
- [ ] 미확인 정보가 많은 회의는 평가 한계를 표시합니다. 평가 실패와 평가할 대상이 없는 경우가 구분됩니다.
- [ ] 평가만 실패시켜도 관계 결과는 보존되고, 관계 생성 실패가 평가 성공으로 감춰지지 않습니다.

## 검증 경계

점수 없는 세 평가 축과 최소 관계 어휘는 spec을 따릅니다. 합성 fixture로 기능을 증명하고 실제 회의의 의미 정확도·운영 비용은 별도로 검증합니다.

---

* 선행: 없음 — 준비된 명제 스냅샷 계약과 fixture로 독립 구현합니다.
* 후속: [APP-460](<https://linear.app/minswon/issue/APP-460>)
* PRD: [PRO-34](<https://github.com/team-minswon/docs/blob/main/projects/PRO-34-%ED%9A%8C%EC%9D%98-%EA%B2%B0%EA%B3%BC-%ED%99%95%EC%A0%95%EA%B3%BC-%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EC%97%B0%EA%B2%B0/prd.md>) — 추가 범위는 <pull-request id="7769243d-cf8a-476f-bbc5-88bf79ecf4a4" href="https://linear.app/minswon/review/pro-34-명제-연결-검토와-프로젝트-개념-요약-범위-보완-29fae55744d6">team-minswon/docs#67</pull-request>에서 검토합니다.
* 코드 기준: `heymoa-ai/src/heymoa/infrastructure/agent/analysis/`, `domain/entities/analysis.py`

설계: docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-463/spec.md` · <pull-request id="34635b90-36e7-4bde-9b6f-81431da56621" href="https://linear.app/minswon/review/app-463-회의-명제-분석과-보관-재전달-계약-추가-c8fcdc2c5499">team-minswon/docs#68</pull-request>

Source: PRO-34-I02 · docs `projects/PRO-34-회의-결과-확정과-프로젝트-연결/docs/issues/PRO-34-I02-in-meeting-links.md`
```

### Linear 댓글 원문

#### 댓글 a7a8c804-69da-4c16-9731-e0b0e144109f

```json
{
  "id": "a7a8c804-69da-4c16-9731-e0b0e144109f",
  "attachments": [],
  "createdAt": "2026-09-08T12:32:31.028Z",
  "updatedAt": "2026-09-08T12:32:30.985Z",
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
⑤ 구현 병합

PR: https://github.com/team-minswon/heymoa-ai/pull/151 → `pro-34/meeting-results-project-links @65dad9a`
설계·AI 계약: https://github.com/team-minswon/docs/pull/68 → docs `main @b43a3f5`

**된 것**
- 전체 원본·별도 검토본의 관계·평가 생성, 준비 판단, 영역별 실패 보관과 동일 POST 재전달을 구현했습니다.
- 전체 검사 pytest 2751개·기존 pair 17개가 통과했고, 후속 관측 수정은 관련 12개 및 Ruff·format·mypy를 확인했습니다. 전체 교차 리뷰와 최종 기록 확인에서 P1·P2 0건으로 합의했습니다.
- 서버가 생성한 합성 요청 3개를 AI 실제 route·PG에서 처리하고 보관 callback을 재전달했습니다. 서버 담당자가 실제 internal HTTP·PG에서 동일 callback의 중복 204와 바이트·버전 보존을 검증해 `0b05bec8`에 교환 fixture를 보관했습니다.

**안 된 것**
- PRO-34 전체 dev 반영, 검토본·부분 재생성·승인·web의 제품 통합은 APP-460/461/462/464와 계속 진행합니다. 실제 모델 품질·운영 비용을 검증한 결과는 아닙니다.

**설계와 달라진 것**
- 추가 관계, 별도 REVIEW 입력, 실제 화자 대상 ID와 applyOrderKnown 출처 구분을 spec·계약에 반영했습니다. AI 준비·의미 판단과 서버 저장·권한·CAS 경계를 유지합니다.
```

#### 댓글 b737f418-6a2b-4819-adaf-accf23834356

```json
{
  "id": "b737f418-6a2b-4819-adaf-accf23834356",
  "attachments": [],
  "createdAt": "2026-09-08T11:46:04.687Z",
  "updatedAt": "2026-09-08T11:46:04.641Z",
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
③ 설계 변경

APP-460 소비자 연결에서 사람 편집은 원장 HUMAN revision과 별도인 검토 항목으로 확정했습니다. 선택적 reviewSnapshot을 받아 현재 검토 내용으로 분석하고, 결과는 REVIEW 항목 ID·revision을 참조합니다. 기존 원본 요청·입력 digest·보관 callback은 유지합니다.

실제 반영 종결 순서가 없는 과거 이력은 applyOrderKnown=false로 표현해 SOURCE_BINDING_UNAVAILABLE로 보관하며 모델을 호출하지 않습니다. 서버가 실제 completionOrder를 기록·제공하고 AI가 후속 복구를 판단합니다.

Spec·AI 계약: `docs/app-463/meeting-context-enrichment @ b6215cb`
구현 PR: https://github.com/team-minswon/heymoa-ai/pull/151 (대상 `pro-34/meeting-results-project-links`)

전체 pytest 2,751개·기존 server pair 17개·계약 대조 8개와 정적 검사를 통과했습니다. 독립 tester의 PG/HTTP 실패 검증도 완료했고 전체 diff 리뷰를 진행 중입니다. 신규 server 저장·승인·web 통합 및 dev 반영 전에는 전체 기능 완료로 처리하지 않습니다.
```

#### 댓글 e91bb45e-3429-4464-8bc1-661ac46f7987

```json
{
  "id": "e91bb45e-3429-4464-8bc1-661ac46f7987",
  "attachments": [],
  "createdAt": "2026-09-08T11:05:51.645Z",
  "updatedAt": "2026-09-08T11:05:51.602Z",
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
③ 설계 변경

APP-460 소비자와 확인한 실제 화자 처리 대상 기록을 입력에 연결했습니다. 서버는 불변 전사를 읽은 ID와 raw 라벨 결과를 기존 Job 성공과 같은 트랜잭션에 보관하고, 현재 raw 매핑과 일치할 때만 `speakerSourceSegmentIds`를 제공합니다. AI가 전체 ID를 대조하며 기존 nullable revision과 출처 없는 과거 기록을 유지합니다. 새 필드가 없으면 기존 요청의 입력 digest와 보관 snapshot도 유지합니다.

Spec·공용 AI 계약: [0c1da04](https://github.com/team-minswon/docs/commit/0c1da04) · `docs/app-463/meeting-context-enrichment`
AI: [73615ac](https://github.com/team-minswon/heymoa-ai/commit/73615ac) · `feat/app-463/meeting-context-enrichment`

관련 검증 74개와 후보 공용 계약 8개 검사를 통과했습니다. 독립 tester의 추가 경계 확인과 최종 검사·전체 PR 리뷰는 진행 중입니다. 실제 server 저장·승인·web 통합 및 의미 품질 검증 완료를 뜻하지 않습니다.
```

#### 댓글 8be9ef28-1226-42de-a623-89b8aa5d3984

```json
{
  "id": "8be9ef28-1226-42de-a623-89b8aa5d3984",
  "attachments": [],
  "createdAt": "2026-09-07T06:42:01.176Z",
  "updatedAt": "2026-09-07T06:42:01.157Z",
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
① 착수

사용자 승인과 server 소비자 계획 검토를 반영해 구현을 시작했습니다.
[구현 계획](https://github.com/team-minswon/heymoa-ai/blob/f6f1c8f/docs/issues/APP-463-meeting-context-enrichment/plan.md)을 push했습니다.
작업 브랜치는 `feat/app-463/meeting-context-enrichment`, 병합 대상은 `pro-34/meeting-results-project-links`입니다.
먼저 입력·결과 타입과 참조 검증을 구현하고 단계별 사용자 diff 확인을 진행합니다.
```

#### 댓글 7c101219-d4f4-4d04-a7c0-eb601b49b7c6

```json
{
  "id": "7c101219-d4f4-4d04-a7c0-eb601b49b7c6",
  "attachments": [],
  "createdAt": "2026-09-07T06:25:52.716Z",
  "updatedAt": "2026-09-07T06:25:52.701Z",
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
③ 설계 정정

구현 계획을 현재 코드와 대조하면서 종료 상태 예시와 준비 판정을 바로잡았습니다. RESOLVED는 현재 QUESTION에만 허용되므로, CLOSED 보존 예시는 해결된 질문으로 바꿨습니다. ISSUE 해결은 원본 상태를 유지하는 별도 미승인 관계 제안입니다. 새 QUESTION 관계나 server 종료 규칙은 추가하지 않습니다.

AI cursor는 ABANDONED에도 전진하고 PROCESSED에는 PARTIAL_RECORDED도 포함됩니다. 준비 판단은 실제 반영 결과·미해결 시도·후속 복구 근거를 대조하도록 명시했습니다. server pane에서 현재 서버 코드와 대조해 확인했습니다.

Spec: [종료 상태·준비 판정 정정본](https://github.com/team-minswon/docs/blob/a35b655/projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-463/spec.md)
브랜치: `docs/app-463/meeting-context-enrichment` · SHA: `a35b655`

구현 계획은 사용자 파일별 구현 방식 검토를 위한 로컬 초안이며 아직 APP 브랜치에 확정·push하지 않았습니다. 구현 코드는 변경하지 않았습니다.
```

#### 댓글 74720442-af88-468e-8e1a-e5635623d339

```json
{
  "id": "74720442-af88-468e-8e1a-e5635623d339",
  "attachments": [],
  "createdAt": "2026-09-07T06:13:25.726Z",
  "updatedAt": "2026-09-07T06:15:17.124Z",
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
③ 설계 변경

사용자 요청에 따라 PRO-45의 역할 경계와 최소 구현 원칙을 명시했습니다. App Server는 순서 있는 원본·종료 경계·apply 결과·화자 상태·revision을 제공하고, AI가 자기 cursor와 대조해 분석 준비·인출·입력 구성·매핑·의미 검증을 맡습니다. 기존 spec의 server 준비 판정 문구를 바로잡았습니다.

모델 입력 추적과 동일 AI 실행의 다른 입력 감지는 AI 책임입니다. 이를 서버 해시 검사로 확대하지 않으며 기존 apply의 같은 runKey 첫 결과 반환과 사람 검토·승인 CAS를 구분합니다. 범용 workflow·별도 outbox·server 의미 검증기는 추가하지 않습니다.

server pane과 경계를 대조했습니다. CLOSED 전체 제외 대신 closeReason을 구분하고, 재생성 미요청 영역과 요청했지만 누락된 결과를 구분합니다. 중복 apply는 오류가 아닌 첫 결과 반환이며 조회형 입력은 원본 조회 후 모델 호출 전에 검증하도록 문구도 명확히 했습니다.

Spec: [PRO-45 역할 경계 반영본](https://github.com/team-minswon/docs/blob/5f7a148/projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-463/spec.md)
브랜치: `docs/app-463/meeting-context-enrichment` · SHA: `5f7a148`
PRO-45 PRD는 docs `origin/main @ dc142eb`에 없어 Linear 프로젝트 정의·사용자 지시를 근거로 했습니다. 문서 검사를 통과했으며 구현·wire 통합 검증은 아직 수행하지 않았습니다.
```

#### 댓글 d85b0561-783e-4b98-9f0d-0b6a76277ed4

```json
{
  "id": "d85b0561-783e-4b98-9f0d-0b6a76277ed4",
  "attachments": [],
  "createdAt": "2026-09-07T06:07:19.820Z",
  "updatedAt": "2026-09-07T06:07:19.799Z",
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
② 설계 확정

원본 명제를 유지하며 회의 안 관계와 점수 없는 평가(결정의 명확성·할 일의 구체성·남은 논점)를 생성하도록 설계를 정했습니다. 관계·평가 실패를 분리하고, 기존 분석을 지원하면서 AI → server → web 순서로 전환합니다.

server pane과 입력 전체의 불변 버전, 준비 완료 판정, 기존 callback과 새 결과의 분리, 재전달과 재생성의 구분, 참조 무결성, 최종 확정 경계를 대조해 반영했습니다. server의 검토 저장·승인 구현과 프로젝트 비교는 후속 이슈 범위입니다.

Spec: [명제 기반 회의 맥락 보강과 평가](https://github.com/team-minswon/docs/blob/456edb7/projects/PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-463/spec.md)
브랜치: `docs/app-463/meeting-context-enrichment` · SHA: `456edb7`
읽은 docs: `origin/main @ dc142eb`

문서 절 구성·상대 링크·코드 블록 검사를 통과하고 push를 확인했습니다. 실제 회의 품질 측정, PRD 확장 범위 동기화, 구현·통합 검증은 아직 남아 있습니다. 다음 단계는 이 ref를 읽어 구현 계획을 작성하는 것입니다. spec 단계이므로 Todo를 유지하며 PR은 열지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-463",
  "uuid": "9c1a5404-13fa-4b0e-a28e-c60ae69d5ab1",
  "title": "명제 기반 회의 맥락 보강 — 회의 안 연결 제안·회의 평가",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-463/명제-기반-회의-맥락-보강-회의-안-연결-제안회의-평가",
  "gitBranchName": "feature/app-463-명제-기반-회의-맥락-보강-회의-안-연결-제안회의",
  "createdAt": "2026-08-20T03:00:31.487Z",
  "updatedAt": "2026-09-15T05:39:59.414Z",
  "archivedAt": null,
  "completedAt": "2026-09-08T12:32:32.515Z",
  "startedAt": "2026-09-07T06:38:20.038Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Feature"
  ],
  "attachments": [
    {
      "id": "31dc38c1-d7cb-4353-a916-5c91608a43cd",
      "title": "[APP-463] 회의 명제 분석과 보관 재전달 계약 추가",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/68"
    },
    {
      "id": "cad500c1-77e2-403e-8030-520b74d904e4",
      "title": "[APP-463] 명제 기반 회의 맥락 보강과 검토본 관계·평가 생성",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-ai/pull/151"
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
      "startedAt": "2026-08-20T03:00:31.487Z",
      "endedAt": "2026-09-06T00:48:50.716Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-09-06T00:48:50.716Z",
      "endedAt": "2026-09-07T06:38:20.050Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-07T06:38:20.050Z",
      "endedAt": "2026-09-08T11:45:38.897Z"
    },
    {
      "state": {
        "id": "4dc4e15f-2adc-49a2-afb2-d92a379515bb",
        "name": "In Review",
        "type": "started"
      },
      "startedAt": "2026-09-08T11:45:38.897Z",
      "endedAt": "2026-09-08T11:59:21.988Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-08T11:59:21.988Z",
      "endedAt": "2026-09-08T12:06:14.213Z"
    },
    {
      "state": {
        "id": "4dc4e15f-2adc-49a2-afb2-d92a379515bb",
        "name": "In Review",
        "type": "started"
      },
      "startedAt": "2026-09-08T12:06:14.213Z",
      "endedAt": "2026-09-08T12:11:12.441Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-09-08T12:11:12.441Z",
      "endedAt": "2026-09-08T12:32:32.542Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-09-08T12:32:32.542Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-34] 회의 결과 확정과 프로젝트 연결",
  "projectId": "0b1f2bfb-dc90-44c3-bdd9-158251cae8c2",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "08dcd848-26c0-4f17-8c0d-863746397bfc",
  "relations": {
    "blocks": [
      {
        "id": "APP-460",
        "title": "명제 기반 analysis·회의 평가 저장과 연결 검토"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-461",
        "title": "프로젝트 명제 연결·개념 요약과 agent 맥락 조회"
      },
      {
        "id": "APP-605",
        "title": "에이전트 채팅 lane 고도화 — 탐색 구조 · 한국어 검색 · 웹과 Guardrail"
      },
      {
        "id": "APP-601",
        "title": "회의 관계 단일 어휘와 회의 뒤 다듬기"
      },
      {
        "id": "APP-604",
        "title": "회의 뒤 최종 요약 재구성 — 제목감 헤드라인 · 회의록 정리 · 안건 요약 간소화 · 회의 안 안건 연결 · 화자 분리 뒤 충돌 판정 · 병렬 구조"
      },
      {
        "id": "APP-577",
        "title": "회의 명제 클러스터와 명제 기반 요약 영역"
      },
      {
        "id": "APP-462",
        "title": "analysis 회의 단위 확정과 지식 그래프·agent 조회 반영"
      }
    ],
    "duplicateOf": null
  }
}
```
