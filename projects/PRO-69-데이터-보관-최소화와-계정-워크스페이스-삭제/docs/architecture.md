# 아키텍처 변경 제안

- 관련 정본: `architecture/`(이 PR은 고치지 않는다), [`product/definition/domains/팀-프로젝트-공간/프로젝트-공간-수명주기.md`](../../../product/definition/domains/팀-프로젝트-공간/프로젝트-공간-수명주기.md)
- 영향받는 서비스: `heymoa-server`(api·core·realtime), `heymoa-ai`, `heymoa-web`(데스크톱 포함)

## 현재 책임

```mermaid
flowchart LR
    WEB["heymoa-web"] -->|"DELETE 노트(멤버 누구나)"| SRV["heymoa-server"]
    SRV -->|"같은 트랜잭션 아웃박스"| OB[("outbox")]
    OB -->|"NOTE_AUDIO_PURGE<br/>notes/{id}/ + share-mails/{id}/"| S3[("S3 heymoa-audio")]
    OB -->|"NOTE_DELETED"| AI["heymoa-ai<br/>노트 단위 삭제 + 24h sweep"]
```

계정·워크스페이스 삭제는 없다. 멤버십·권한 판정은 모두 「`workspace_members` 행이 있는가」다. 접근 토큰은 30분 상태 없는 JWT이고 사용자 단위 폐기 수단이 없다. ai는 노트 단위 삭제만 안다.

## 바뀐 책임

```mermaid
flowchart LR
    WEB["heymoa-web"] -->|"탈퇴 / 워크스페이스 삭제<br/>(문구·이름 확인)"| API["server api"]
    API -->|"한 트랜잭션: 차단 표시·무효화 시각·상태 전이·아웃박스"| CORE["server core"]
    CORE --> OB[("outbox")]
    OB -->|"USER_DELETED"| UDEL["개인 데이터 삭제"]
    OB -->|"WORKSPACE_DELETED"| WDEL["노트별 삭제 → 프로젝트·워크스페이스 행 삭제"]
    WDEL -->|"노트마다"| NDEL["기존 노트 삭제 경로"]
    WDEL -->|"워크스페이스 단위 이벤트"| AI["heymoa-ai 워크스페이스·프로젝트 삭제"]
    UDEL -->|"채팅 삭제 이벤트"| AI
    UDEL --> LIST[("RDS 밖 재삭제 목록(후속)")]
    WDEL --> LIST
    CORE -->|"Valkey 사용자 세션 폐기 사건"| RT["SSE·WS 연결 종료"]
    DIAR["화자 분리 잡 종결"] -->|"음성 전용 삭제 이벤트(jobId)"| S3[("S3 notes/{id}/ 녹음만")]
    OB -.->|"실패"| METRIC["outbox.failed.rows 지표"]
```

## 경계와 불변식

백엔드·보안 검토(2026-10-22)의 꼬임 가운데 즉시 삭제로 바꾼 뒤에도 남는 것을 불변식으로 고정한다.

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| 멤버 판정 | server core, 지금 그대로 | 나가기·추방·탈퇴 모두 `workspace_members` 행을 물리 삭제한다. 멤버 상태 열은 두지 않으므로 「행이 있는가」 판정이 그대로 맞다. 지난 기록의 이름은 기존 규칙대로 `users.name`으로 떨어진다. 멤버 행을 거치지 않고 사용자 id로 메일·알림 수신자를 고르는 곳만 사용자 탈퇴 표시로 거른다 |
| 초대 수락 | server core | 수락 두 경로(id·토큰)가 워크스페이스 락을 먼저 잡고, 워크스페이스가 삭제 중이면 거절한다. 탈퇴·워크스페이스 삭제 요청 때 관련 대기 초대를 만료 처리한다 |
| 삭제 상태 기계 | server core, 워크스페이스 삭제 하나 | 탈퇴의 「혼자면 삭제」도 같은 상태 기계를 부른다. 같은 워크스페이스를 두 경로가 따로 지우지 않는다. 상태 전이는 워크스페이스 락 안에서 한다 |
| 녹음 중 차단 | server core | 요청 트랜잭션 안에서 해당 사용자(탈퇴) 또는 워크스페이스(삭제)의 열린 전사 세션을 잠그고 확인한다. 화면 판정에 기대지 않는다 |
| 접근 차단 | server api 인증 체인 한 곳 | 사용자 단위 무효화 시각과 JWT `iat`를 비교하는 검사를 `jwtAuthenticationConverter`(또는 바로 뒤 필터) 한 곳에 두고, 이 체인을 지나지 않는 MCP OAuth 쿠키 필터가 같은 검사를 쓴다. 세션 발급 지점(웹 로그인·데스크톱 교환·refresh)은 삭제된 사용자를 거절한다 |
| 실시간 연결 | server api·realtime | 사용자 세션 폐기 사건을 Valkey로 모든 인스턴스에 뿌려 SSE(사용자 채널)와 WS(사용자 색인 추가)를 닫는다 |
| 시스템 삭제 진입점 | server core | 노트 삭제 서비스의 사람 권한 검사와 분리된 시스템용 진입점을 둔다. 사람 경로는 ADMIN만 허용한다 |
| ai 삭제 계약 | server 발행, ai 소비 | 노트 단위에 더해 워크스페이스(프로젝트 포함) 단위와 채팅 단위 삭제 메시지를 둔다. 소비는 멱등이고 sweep 안전망을 둔다 |
| 음성 삭제 | server core | 녹음 접두어만 지우는 별도 이벤트. 화자 분리 잡의 종결 상태 전이(성공·실패, 웹훅·폴링 복구 모두)에 jobId 단위로 묶고, 늦게 끝난 옛 작업자의 재업로드를 막는 지연 2차 정리를 둔다. 공유 메일 PDF는 건드리지 않는다 |
| 재삭제 목록(후속) | server core | 이번 이슈에는 넣지 않는다. 할 때의 설계: 삭제 완료 기록(사용자 id 해시, 워크스페이스·노트·프로젝트 id, 처리 시각)을 RDS 밖(S3 별도 접두어)에 남긴다. PITR 복구는 이 목록으로 server·ai DB를 다시 지운다 |
| 삭제 중 부수 작업 | server core | 삭제 중 워크스페이스에는 자동 종료·리마인더 메일·분석 접수를 하지 않는다(한 줄 확인) |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 유예(7일) 뒤 삭제 | 사용자 결정으로 즉시 삭제. 유예가 만들던 꼬임(탈퇴 예정자 판정, 취소와 작업 경합, 유예 중 승계)이 사라진다 |
| users 행 물리 삭제 | ON DELETE 없는 FK가 20여 개라 팀 기록이 깨진다. 행을 남기고 개인 데이터를 지우는 가명화로 한다 |
| 탈퇴자 멤버 행을 「탈퇴함」 상태로 남기기 | 사용자 결정(「그 시점에 있었던 스냅샷」). 지난 기록은 `users.name`으로 그대로 보이면 충분하고, 상태 열을 두면 모든 판정·조회에 필터가 필요해진다. 행은 지금처럼 지운다 |
| `NOTE_AUDIO_PURGE` 재사용 | 살아 있는 노트의 공유 메일 PDF까지 지운다 |
| 재삭제 목록을 RDS에 | PITR 복구와 함께 사라진다 |

## 영향과 정본 반영

- 영향받는 호출자: 사용자 id로 고르는 메일·알림 수신자, 초대 수락, 노트 삭제, SSE·WS 레지스트리, 데스크톱 인증 흐름, MCP 위임, ai 소비자.
- 테스트: 탈퇴자 메일 제외 테스트, 삭제 경합 통합 테스트, lab 끝까지 시나리오([`data-flow.md`](data-flow.md) 삭제 검증 표).
- [x] `product/definition/domains/팀-프로젝트-공간/팀-참여와-접근-권한.md`: 회의 기록 삭제 = ADMIN, 마지막 ADMIN 승계 규칙, 탈퇴 규칙
- [x] `product/definition/domains/팀-프로젝트-공간/프로젝트-공간-수명주기.md`: 워크스페이스 삭제, 보관 기간
- [x] `product/definition/open-questions.md`: 마지막 ADMIN 승계·오디오 보관 질문 닫음(2026-10-23 결정 확정)
- [x] `product/definition/model.md`: 자산별 수명주기
- [x] 삭제 이벤트 흐름: `flows/data-deletion/`(architecture 대신 flows에 뒀다), 회의 처리 흐름에 음성 삭제 단계
- [x] `contracts/specs/openapi3-server.yml`·`contracts/server-ai.md`: server·ai 이슈의 계약 미러로 반영(2026-10-23 다시 확인)
- [x] `product/ledger/decisions.md`: 데이터 보관 최소화·즉시 삭제·탈퇴 후 이름 보존·삭제 관리자 전용·「일시정지」 용어를 2026-10-23 사용자가 확정했다
