# 기능별 전체 왕복 계약 문서화 설계

> 갱신일: 2026-08-01
> 상태: 작성 승인됨 · 기능 문서 구현 전

## 1. 목적

Web의 public API 진입부터 Server의 인증·권한·영속화, Agent 내부 API, 컨텍스트 pull, SSE·callback, Web 표시까지의 전체 왕복을 **사용자 기능 하나씩** 추적할 수 있게 한다.

기존 문서는 경계별 정본을 유지한다. 새 문서는 OpenAPI·AsyncAPI 필드 정의를 복제하는 새 정본이 아니라, 여러 경계에 흩어진 계약을 기능 단위로 연결해 설명하는 읽기 계층이다.

## 2. 범위와 폴더

`develop/MVP1/features/` 아래를 실제 사용자 기능 여섯 개로 나눈다.

```text
develop/MVP1/features/
├── INDEX.md
├── README.md
├── personal-chat/
│   ├── README.md
│   ├── examples.md
│   └── errors.md
├── shared-chat/
│   ├── README.md
│   ├── examples.md
│   └── errors.md
├── context-retrieval/
│   ├── README.md
│   ├── examples.md
│   └── errors.md
├── read-tools/
│   ├── README.md
│   ├── examples.md
│   └── errors.md
├── write-tool-approval/
│   ├── README.md
│   ├── examples.md
│   └── errors.md
└── meeting-analysis/
    ├── README.md
    ├── examples.md
    └── errors.md
```

별도 `api-flow.md`는 만들지 않는다. 호출 순서와 계약 설명은 기능의 진입점인 `README.md`에 둬 한 기능의 정상 흐름을 한 파일에서 이해하게 한다.

## 3. 기능 문서의 고정 골격

각 기능의 `README.md`는 다음 순서로 쓴다.

1. 기능 목적, 참여 서비스, 시작 조건, 완료 조건
2. 전체 왕복 Mermaid sequence diagram
3. 요청부터 완료까지 번호가 있는 단계별 추적
4. 단계별 API 계약 표
5. 인증·권한·식별자·timeout·멱등성 규칙
6. Server DB, Agent checkpoint, 외부 시스템의 상태 변경과 소유권
7. Mermaid state diagram
8. 정상·실패 분기 Mermaid flowchart
9. `계약상 흐름 / 현재 구현 / 차이·후속 조치` 비교표
10. 관련 OpenAPI·AsyncAPI·공통 규칙 정본 링크

`examples.md`에는 정상 요청·응답, SSE 전문, callback, 멱등 재요청, 경계값 예제를 둔다. `errors.md`에는 잘못된 요청과 응답, 오류 발생 지점, 부분 저장 여부, 재시도 주체, 복구 방법을 둔다.

## 4. 시각화 원칙

그림은 장식이 아니라 서로 다른 질문에 답한다.

| 그림 | 답하는 질문 |
|---|---|
| 전체 sequence diagram | Web·Server·Agent·DB·외부 시스템이 어떤 순서로 통신하는가 |
| 단계별 호출 흐름 | public API와 internal API가 어디서 연결되는가 |
| state diagram | 요청·잡·승인·스트림 상태가 무엇을 계기로 바뀌는가 |
| 저장·소유권 diagram | 어느 서비스가 무엇을 원본 또는 파생 상태로 저장하는가 |
| 오류 flowchart | 오류가 HTTP 응답, SSE error, callback 실패 중 어디로 나타나는가 |
| 상세 sequence diagram | 승인 재개, 분석 callback처럼 정상 흐름 안의 독립 비동기 구간이 어떻게 도는가 |

같은 관계를 설명만 바꿔 중복해서 그리지 않는다. 단순 요청·응답은 표로 충분하면 표를 사용한다.

## 5. 계약과 구현의 병렬 표기

각 단계는 필요할 때 다음 세 열로 비교한다.

| 계약상 흐름 | 현재 구현 | 차이·후속 조치 |
|---|---|---|
| 계약 파일과 공통 규칙이 요구하는 동작 | 기준 commit의 코드 또는 생성 계약에서 확인된 동작 | 불일치, 미구현, 운영 확인 필요 사항과 추적 이슈 |

근거 수준은 다음 표기로 구분한다.

- `구현 확인`: 기준 commit 코드 또는 생성물로 확인
- `계약 정의`: OpenAPI·AsyncAPI·공통 규칙에 정의
- `계획`: 계획 문서에만 존재
- `불일치`: 계약과 현재 구현이 다름
- `확인 불가`: 배포값·외부 상태 등 저장소에서 확인할 수 없음

`chatKind` 미전송처럼 알려진 결함은 목표 흐름만 서술하지 않고 같은 위치에 현재 동작과 영향을 함께 적는다.

## 6. 정본 경계

- 필드·enum·schema: `develop/MVP1/contracts/*.yml`
- 인증·오류·식별자·멱등성·시간: `develop/MVP1/interfaces/common-conventions.md`
- 경계별 사용법: `develop/MVP1/interfaces/server-web.md`, `server-ai.md`
- 제품 동작과 권한: `pm/`
- 실제 구현: 각 구현 repository의 기준 commit

새 기능 문서는 필요한 필드의 의미와 흐름상 역할을 설명하되 schema 전체를 복사하지 않는다. 원본 operation과 component에는 상대 링크를 건다. 공통 규칙도 기능에 미치는 결과만 설명하고 정본으로 연결한다.

## 7. 오류 문서화 기준

각 실패 사례는 다음을 빠짐없이 기록한다.

1. 실패를 만드는 요청 또는 선행 상태
2. 최초 감지 서비스와 검증 단계
3. HTTP status 또는 SSE event·callback 결과
4. Web에 보이는 결과
5. Server DB와 Agent checkpoint에 남는 상태
6. 외부 시스템 변경 여부
7. 재시도 주체, 동일 식별자 재사용 여부, 자동 복구 조건
8. 현재 구현과 계약이 다를 때 실제 영향

검증되지 않은 status나 payload를 예제로 만들어내지 않는다. 계약에 없거나 코드로 확인할 수 없는 값은 `확인 불가`로 남긴다.

## 8. 완료 검증

- 여섯 기능 모두 `README.md`, `examples.md`, `errors.md`를 가진다.
- 모든 문서에 갱신일과 근거 기준 commit을 적는다.
- 모든 public API가 이어지는 internal API·SSE·callback까지 추적된다.
- 모든 diagram의 참여자와 화살표가 본문의 단계 및 계약과 일치한다.
- 모든 예제의 path, method, 필드, enum, status를 계약 파일과 대조한다.
- 알려진 불일치와 확인 불가 항목을 숨기지 않는다.
- 저장소의 상대 링크 검사에서 깨진 링크가 없다.
- 새 폴더와 파일이 `INDEX.md`에 모두 등재된다.

## 9. 제외 범위

- OpenAPI·AsyncAPI schema 변경
- 구현 repository 코드 변경
- 확인되지 않은 운영 배포값 추정
- 기존 경계 문서의 내용을 새 정본으로 이전
- 기능 문서와 무관한 아키텍처 재설계
