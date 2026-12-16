# 계정·워크스페이스·회의 데이터 삭제 흐름

갱신: 2026-10-24

계정 탈퇴, 워크스페이스 삭제, 노트 삭제, 회의 음성 삭제가 어떤 순서로 일어나는지 적는다. 제품 판단은 결정 원장의 [계정과 워크스페이스 삭제는 유예 없이 즉시 실행한다](../../product/ledger/decisions.md#삭제-즉시-실행)·[회의 데이터는 쓰는 동안만 보관하고 기간을 숫자로 밝힌다](../../product/ledger/decisions.md#데이터-보관-최소화)에 있고, API·메시지 모양은 [`contracts/specs/openapi3-server.yml`](../../contracts/specs/openapi3-server.yml)과 [`contracts/server-ai.md`](../../contracts/server-ai.md)가 정본이다. 기획 배경과 데이터별 표는 [PRO-69 프로젝트 문서](../../projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/README.md)에 있다.

근거: server `dev` 54cbb24e7(#523)·19eecbf9a(#524)·3e9cd5c66(#522)·a9ae45828(#520) 커밋 설명과 계약 미러. 운영에서 끝까지 돌린 실행 보고서는 이 문서가 다시 확인하지 않았다 — 미확인.

## 공통 원칙

- **차단은 즉시, 삭제는 뒤에서.** 요청 트랜잭션은 접근을 막고 아웃박스 행을 남기는 데서 끝난다. 실제 행 삭제는 아웃박스 소비가 한 걸음씩 한다. 실패는 재시도되고 `outbox.failed.rows` 지표에 보인다.
- **유예·취소 없음.** `DELETING`에서 `ACTIVE`로 돌아가는 전이가 없다.
- **확인은 입력 문자열.** 탈퇴는 `DELETE_ACCOUNT`(이전 클라이언트의 「회원 탈퇴」도 받는다), 워크스페이스 삭제·나가기는 지금 워크스페이스 이름을 서버가 다시 맞댄다. Google 재로그인 증명은 운영 전에 뺐다(2026-10-23).
- **녹음 중이면 거절.** 요청 트랜잭션 안에서 열린 전사 세션을 잠그고 확인한다. 나가기도 본인이 그 워크스페이스에서 연 녹음이 있으면 409 `RECORDING_IN_PROGRESS`다(server #533).

## 계정 탈퇴

```mermaid
sequenceDiagram
    autonumber
    participant B as 브라우저
    participant API as server api
    participant DB as RDS
    participant OB as 아웃박스
    participant V as Valkey
    participant AI as heymoa-ai
    B->>API: GET /v1/users/me/deletion-plan
    API-->>B: 워크스페이스별 DELETE / LEAVE / TRANSFER_OR_DELETE
    B->>API: DELETE /v1/users/me (confirmation, workspaces, reason?)
    Note over API,DB: 한 트랜잭션
    API->>DB: 워크스페이스를 id 순으로 잠그고 처리 목록을 다시 계산해 맞댄다
    API->>DB: 나가기 · 관리자 넘기기 · 삭제(워크스페이스 상태 기계)
    API->>DB: 열린 녹음 확인, 대기 초대 만료, 세션·로그인 수단 삭제, 이메일 자리표시, 사진 삭제
    API->>OB: USER_DELETED
    API-->>B: 204 → 로그아웃된 완료 화면
    API->>V: 탈퇴 알림(커밋 뒤) → SSE·WebSocket 닫기
    OB->>DB: 알림·설정·개인 채팅·연동 정리
    OB->>AI: 지운 채팅마다 CHAT_DELETED
```

- 처리 목록이 그사이 바뀌었으면 409로 거절하고 화면이 다시 고르게 한다. 다른 경로가 먼저 삭제를 시작한 워크스페이스는 성공으로 본다.
- 남는 것: 사용자 행(이름), 팀 기록 속 사용자 id, 동의·문의 기록(탈퇴 뒤 1년), 로그인 기록(3개월). 화면 이용 통계(PostHog)는 지우지 않는다.
- 같은 탈퇴가 두 번 오면 늦은 쪽은 아무것도 바꾸지 않고 성공한다. 탈퇴 정리는 새 트랜잭션에서 돌아 실패가 다음 사용자를 막지 않는다(server #533).
- 탈퇴 사유는 사용자와 떼어 통계 표에 날짜(KST)만 남기고 자유 입력은 1년 뒤 비운다. 자유 입력은 로그·PostHog에 보내지 않는다. 탈퇴 완료 로그는 운영 Slack 알림이 읽는 문구로 남긴다(알림 연결은 진행 중).

## 워크스페이스 삭제

```mermaid
stateDiagram-v2
    [*] --> ACTIVE
    ACTIVE --> DELETING: ADMIN 삭제 요청 또는 탈퇴의 삭제 선택<br/>(워크스페이스 락, 녹음 중 아님)
    ACTIVE --> ACTIVE: 녹음 중 → 거절
    DELETING --> DELETING: 노트 하나씩 삭제(한 걸음 = 한 트랜잭션)
    DELETING --> [*]: 프로젝트·채팅·워크스페이스 행 삭제<br/>ai 에 PROJECT_DELETED·CHAT_DELETED
```

- 진입 트랜잭션에서 멤버 행을 모두 지워 모든 멤버의 다음 요청이 404가 된다. 위임·연동 회수, 대기 초대 만료, 중지 회의 후속 삭제, 멤버마다 안내 메일이 같이 일어난다.
- 초대 수락 두 경로는 워크스페이스 락을 먼저 잡고 `DELETING`이면 거절한다.
- 노트마다 기존 노트 삭제 경로(시스템 진입점)를 지나므로 ai에는 노트마다 `NOTE_DELETED`가 간다. ai에는 워크스페이스 단위 데이터가 없어 `WORKSPACE_DELETED`는 ai로 보내지 않는다.
- 멈춘 삭제는 스케줄러가 이어 가고, `DELETING` 체류는 지표로 본다.

## 노트 삭제와 겹치는 쓰기

노트 삭제는 사람 경로에서 ADMIN만 한다. 노트·프로젝트는 물리 삭제이고 딸린 행은 FK CASCADE로 사라진다. 삭제와 겹칠 수 있는 쓰기(노트 생성, 분석 접수·거절 기록, 화자 분리 제출, 중지 회의 후속, 전사 공백 기록, 분석 요청 만료)는 한 잠금 규칙을 따른다(server `harness/rules/architecture.md`, APP-1389·1390·1393~1397).

1. 부모 행을 잠근 뒤 존재를 확인하고 쓴다. 없으면 404나 INFO로 건너뛴다.
2. 여럿을 잠그면 프로젝트 → 노트 → 자식 행 순서다.
3. 잠금 밖에서 외부로 내보내는 일은 「의도 기록 → 부작용 → 결과 기록」으로 나눈다. 화자 분리 제출은 직전에 잡 lease를 다시 확인하고, 그사이 노트가 지워졌으면 합본을 지우고 제출하지 않는다.

## 회의 음성 삭제

회의 처리 흐름의 화자 분리 단계 뒤에 붙는다([회의 처리 흐름](../meeting-lifecycle/README.md)).

```mermaid
flowchart LR
    END["회의 종료"] --> ASM["합본 조립"] --> DIAR["화자 분리 잡"]
    DIAR -->|"결과 수신(성공·실패)"| PURGE["NOTE_RECORDING_PURGE<br/>즉시 + lease 만료 뒤 지연 1회"]
    PURGE --> S3[("notes/{id}/sessions/ · merged/ 삭제")]
    LATE["결과 뒤 늦게 봉인된 조각"] -->|"봉인 때 바로"| S3
    LC["S3 수명주기 notes/ 30일"] -.->|"그물"| S3
```

- 지우는 것은 녹음 조각과 합본뿐이다. 공유 메일 PDF(`share-mails/`)와 노트 삭제 경로의 `NOTE_AUDIO_PURGE`는 건드리지 않는다.
- 30일 넘게 이어진 회의는 앞부분 조각이 만료돼 화자 분리 전체가 실패할 수 있다. 회의 최대 기간을 두지 않기로 했으므로 받아들인다.
- 직후 삭제 전에 쌓인 음성은 일괄 삭제 스크립트(plan → apply → verify)로 한 번 지운다. 절차는 server `deploy/app/README.md`에 있다. 운영 실행 결과는 이 문서가 확인하지 않았다 — 미확인.
