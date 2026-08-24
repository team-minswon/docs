# APP-466 구현과 검증 상태

갱신: 2026-08-24

- 이슈: [APP-466](https://linear.app/minswon/issue/APP-466)
- 구현 PR: [heymoa-ai#120](https://github.com/team-minswon/heymoa-ai/pull/120)
- 설계: [APP-466 spec](../spec.md)
- 구현 계획: [heymoa-ai plan](https://github.com/team-minswon/heymoa-ai/blob/feat/app-466/live-dispatch/docs/issues/APP-466-live-dispatch/plan.md)
- 코드 단위 상세: [implementation-and-verification.md](https://github.com/team-minswon/heymoa-ai/blob/feat/app-466/live-dispatch/docs/issues/APP-466-live-dispatch/implementation-and-verification.md)

이 문서는 APP-466을 리뷰하거나 다음 이슈가 인계받을 때 필요한 서비스 간 사실을 모은다.
테이블 제약, 함수, 테스트 경로 같은 heymoa-ai 내부 구현은 위 코드 단위 상세 문서가 정본이다.

## 현재 판단

heymoa-ai가 확정 전사를 당겨 batch를 만들고, 분류 결과가 server에 적용될 때까지 진행·재시도·
복구를 보존하는 상태 기계는 구현됐다. 로컬 정적 검사와 비과금 테스트도 통과했다.

아직 운영 활성화나 모델 품질 통과를 뜻하지는 않는다. APP-451/453 생성 계약 pin과 배포
revision 대조, 새 18-case 공개 평가의 실제 모델 실행, 88-session 비공개 품질 gate가 남아 있다.
따라서 `LIVE_CONTEXT_ENABLED=false`를 유지한다.

## 이슈 사이 소유권

| 이슈 | 소유하는 것 | APP-466과의 접점 |
|---|---|---|
| APP-451 | final 전사 discovery·증분 조회·종료 경계 | batch 입력 |
| APP-452 | 후보 생성과 기존 후보 수정 판정 | APP-466이 호출하는 classifier |
| APP-453 | snapshot·apply·recovery와 candidate/revision 정본 | 출력 저장과 중복 복구 |
| APP-458 | 회의 종료 뒤 전체 전사 재분류와 차이 | 실시간 포기 구간의 후처리 회수 |
| APP-466 | batch 경계, 진행 ledger, 단일 실행, 재시도·복구, worker | 이 문서의 대상 |

APP-466은 전사·candidate·revision 정본을 복제하지 않는다. heymoa-ai DB에는 어디까지
처리했는지와 server 적용 시도를 복구하는 정보만 남긴다.

## 실제 흐름

```mermaid
flowchart TD
    W["1초 worker tick"] --> D["APP-451 discovery"]
    D --> U["discovery ∪ AI local pending"]
    U --> L{"note 단일 실행 잠금"}
    L -->|미획득| N["다음 note"]
    L -->|획득| R{"미해결 attempt?"}
    R -->|PREPARED / UNKNOWN| G["APP-453 recovery GET 우선"]
    R -->|RETRYABLE_FAILURE| S["같은 runKey·범위 재실행"]
    R -->|없음| P["APP-451 segment page"]
    P --> B{"150 token · 15초 · 종료 경계"}
    B -->|미달| N
    B -->|마감| X["APP-453 immutable snapshot"]
    X --> C["APP-452 classifier"]
    C --> Q["canonical payload와 hash 영속"]
    Q --> A["APP-453 apply PUT"]
    G --> A
    A --> T{"terminal 결과"}
    T -->|성공| O["PROCESSED + watermark 전진"]
    T -->|출력 거부·재시도 소진| Z["ABANDONED + watermark 전진"]
    T -->|stale| Y["STALE, watermark 유지"]
    T -->|적용 여부 불명| H["UNKNOWN, 다음 tick에서 GET 우선"]
```

worker가 꺼져 있으면 discovery·DB·server·모델 호출이 생기지 않는다. 켜져 있을 때 note 하나의
실패는 그 note에서 격리하고 다음 note를 계속 처리한다. 프로세스 취소는 삼키지 않는다.

## batch와 tokenizer

- 시작값은 `150 token`, `15초`, `1초 polling`이다. 실측 목표나 SLO가 아니다.
- batch 정책과 APP-452 classifier가 `o200k_base` tokenizer 한 instance를 공유한다. batch를
  센 tokenizer와 결과에 기록한 `tokenizerVersion`이 갈라지지 않는다.
- token 임계는 상한이 아니라 최초 도달 prefix다. 단일 발화가 임계를 넘으면 evidence anchor를
  잃지 않도록 발화 하나를 그대로 보낸다.
- 시간 임계에 닿거나 회의 종료 경계를 관측하면 token 임계 미만도 마감한다.
- sequence가 연속하지 않거나 저장한 종료 경계와 새 응답이 어긋나면 모델을 호출하지 않고
  contract block으로 전환한다.

이 값으로 화면이 15초마다 움직인다고 해석하면 안 된다. 15초는 batch 판정 주기이고 durable
사건이 생기는 주기는 회의 내용과 모델 출력에 따라 더 길 수 있다.

## durable 진행 의미

AI는 note별 `watermark_sequence`, 불변 `boundary_sequence`, lane 상태와 run별 attempt를
저장한다.

```mermaid
stateDiagram-v2
    [*] --> RETRYABLE_FAILURE: payload 전 일시 실패
    RETRYABLE_FAILURE --> RETRYABLE_FAILURE: 같은 runKey·범위 재시도
    RETRYABLE_FAILURE --> PREPARED: payload 영속
    RETRYABLE_FAILURE --> ABANDONED: 총 3회 실패
    [*] --> PREPARED: 첫 실행 payload 영속
    PREPARED --> UNKNOWN_APPLY_RESULT: PUT 결과 불명
    PREPARED --> PROCESSED: 적용 성공
    PREPARED --> ABANDONED: 출력 거부
    PREPARED --> STALE: snapshot stale
    UNKNOWN_APPLY_RESULT --> PROCESSED: recovery 확인
    UNKNOWN_APPLY_RESULT --> ABANDONED: recovery terminal
    UNKNOWN_APPLY_RESULT --> STALE: recovery stale
```

payload가 영속된 뒤에는 classifier를 다시 호출하지 않는다. server recovery GET으로 상태를
확인하고 run이 없을 때만 같은 runKey와 bytes를 다시 PUT한다. 성공과 포기는 attempt terminal
전이와 watermark 전진을 함께 저장한다. stale과 적용 여부 불명은 watermark를 전진시키지 않는다.

포기한 구간도 다음 구간을 살리기 위해 watermark를 전진시킨다. 따라서 watermark만 내보내
“여기까지 분류했다”고 표시하면 거짓말이 된다. 진행 UI를 만들려면 failed range와 함께 다뤄야
하며, 이 읽기 계약은 APP-466 범위에 없다.

## server 계약과 남은 pin

AI adapter는 discovery, segment page, immutable snapshot, apply/recovery 네 표면에서 HTTP
status와 error code, note/run identity, sequence·boundary, payload hash를 함께 검증한다.
인증 실패는 retry budget을 쓰지 않고 lane을 막는다. write 여부가 불명인 실패는 UNKNOWN으로
남겨 중복 classifier 호출을 막는다.

apply body는 APP-452의 검증된 결과 DTO에서 operation을 도출한다. raw 모델 출력의 operation
자기 보고를 그대로 전달하지 않는다. NFC와 canonical JSON을 적용한 동일 bytes를 DB와 PUT에
사용하고 SHA-256으로 recovery identity를 확인한다.

그러나 MockTransport 회귀는 AI가 기대하는 계약만 증명한다. APP-451/453가 발행할 생성
OpenAPI artifact commit과 실제 배포 revision을 pin해 대조하는 단계는 아직 없다. 이 단계 없이
활성화하면 두 저장소의 테스트가 각각 통과해도 wire가 어긋날 수 있다.

## 모델 품질 평가 계약

heymoa-ai에는 공개 합성 18-case 진단 dataset이 있다. 다음을 포함한다.

| 영역 | 다루는 경우 |
|---|---|
| 새 durable 단위 | DECISION, ISSUE, QUESTION, INSIGHT, STATUS_REPORT, AGENDA, ACTION_ITEM |
| 기존 후보 변경 | AMEND, CORRECT, RETRACT, REAFFIRM |
| 질문 해소 | 답변의 STATUS_REPORT/AGENDA RESOLVE, 후속 질문은 미해소 |
| 과잉 분류 방지 | 미채택 제안, 미발생 위험, 미검증 가설, backchannel, 단순 안건 전환 |
| 복합 발화 | 네 facet 분리와 불완전한 질문 미해소 |

합격은 deterministic semantic-unit matcher와 무출력 반례가 결정한다. judge는 faithfulness,
completeness, no-overreach, evidence alignment의 보조 진단이며 matcher 실패를 덮지 않는다.
judge는 정답·환각·누락 calibration을 구분해야 한다. case 하나나 judge가 실패해도 나머지 case와
matcher 결과를 보존한다.

이전 6-case 유료 smoke에서는 durable 출력이 필요한 5건이 빈 결과였고 무출력 1건만 맞아
matcher 기준 1/6이었다. 빈 출력에도 judge completeness가 높게 나온 사례 때문에 누락
calibration을 추가했다. 이 과거 결과를 현재 18-case 결과로 재사용하지 않는다.

새 18-case 실제 모델 평가는 API key가 없는 환경이라 실행하지 못했다. 합성 oracle을 실제
classifier resolver와 matcher에 통과시킨 offline 계약 검사는 18/18이다. 이것은 dataset과
matcher 배선을 증명할 뿐 모델 품질을 증명하지 않는다. 공개 평가를 통과해도 승인된 88-session
비공개 TRAIN/DEV/TEST production gate를 대신하지 않는다.

유료 평가는 `LIVE_CONTEXT_PUBLIC_EVAL` JSON 한 줄에 dataset version, classifier 계약 version,
case별 실제 의미 단위·saturation·matcher 실패를 남긴다. 대상 classifier 18회 각각의 지연·token·
provider request ID와 judge 1회의 지연·token을 같은 결과 안에서 분리해 기록한다. 이 JSON을
보존하면 모델이나 prompt 변경 전후를 case 단위로 다시 대조할 수 있다.

## 확인한 것과 확인하지 못한 것

| 검사 | 결과 |
|---|---|
| Ruff lint | 통과 |
| Ruff format check | 490 files already formatted |
| mypy | 482 source files, 오류 없음 |
| import-linter | 7 contracts kept, 0 broken |
| 전체 pytest | 1957 passed, 10 skipped, 183 deselected |
| 공개 dataset offline oracle | 18/18 matcher 통과 |
| 공개 18-case 유료 모델 평가 | 미실행 — API key 없음 |
| 88-session private production gate | 미실행 |
| APP-451/453 생성 계약·배포 revision parity | 미실행 |

전체 pytest의 `183 deselected`에는 과금되는 eval이 포함된다. 이를 실제 모델 품질 통과로 읽지
않는다.

## 활성화 관문

1. APP-451/453 생성 계약 artifact를 같은 commit에서 재생성해 AI fixture/hash와 대조한다.
2. 배포된 server contract revision과 AI가 pin한 값을 기동 전에 대조한다.
3. 18-case 유료 smoke를 pinned 모델·prompt로 실행하고 case별 matcher와 비용·지연을 남긴다.
4. production 품질 판단은 승인된 88-session private gate에서 한다.
5. APP-452가 대상 상위 branch에 반영된 뒤 APP-466을 최신 상위 branch와 맞춘다.

이 관문이 남아 있는 동안 구현 PR을 draft로 두고 `LIVE_CONTEXT_ENABLED=false`를 유지한다.
