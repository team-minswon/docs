# 데이터 흐름

착수 시점 값은 [`baseline.md`](baseline.md)에 있다. 이 문서는 프로젝트가 끝난 뒤의 목표를 적는다.

## 데이터와 정본

| 데이터 | 생성 | 정본 | 파생·캐시 | 삭제 주체 |
|---|---|---|---|---|
| 녹음 조각·합본 | server 전사·화자 분리 조립 | S3 `heymoa-audio` `notes/{id}/` | pyannote(음성 사본 없음, 결과 24시간, 처리 기록 계약 종료 후 18개월) | 화자 분리 종결 → 녹음 전용 삭제 이벤트. 안전망 S3 30일 만료. 노트 삭제 |
| 공유 메일 PDF | server | S3 `share-mails/{id}/` | 받은 사람 메일함(회수 불가) | 30일 만료, 노트 삭제 |
| 전사·노트·분석 | server·ai | server DB | ai 전사 단위·임베딩·명제 색인 | 노트 삭제(ADMIN), 워크스페이스 삭제, 탈퇴의 「혼자면 삭제」 |
| 프로젝트 단위 지식 | ai | ai DB | — | 워크스페이스 단위 삭제 메시지(신규) |
| 개인 채팅 | server·ai | server DB + ai 체크포인트 | — | 탈퇴(`USER_DELETED`) → 채팅 삭제 메시지(신규) |
| 사용자 개인 데이터 | 로그인·설정 | server DB | PostHog(distinct_id = userId) | `USER_DELETED`. PostHog는 지우지 않는다 |
| 팀 기록 속 나간·탈퇴한 사람 | — | 기록 행은 그대로, 이름은 `users.name`(멤버 행은 지움) | — | 워크스페이스 삭제 때 |
| 재삭제 목록(후속) | 삭제 완료 시 | S3 별도 접두어(RDS 밖) | — | 백업 보존 기간이 지나면 지운다(기간은 spec) |

## 흐름

```mermaid
flowchart LR
    REC["녹음"] --> S3[("S3 notes/{id}/")]
    S3 --> DIAR["화자 분리(pyannote, EU)"]
    DIAR -->|"성공·실패 종결"| PURGE["녹음 전용 삭제 + 지연 2차"]
    S3 -->|"30일"| LC["S3 수명주기 만료"]
    DB[("server DB")] -->|"노트·워크스페이스·사용자 삭제"| OB[("outbox")]
    OB --> AIDEL["ai 삭제(노트·워크스페이스·채팅) + sweep"]
    OB --> LIST[("재삭제 목록, RDS 밖(후속)")]
    DB -->|"7일"| BK[("RDS 자동 백업")]
    BK -->|"PITR 복구"| REDEL["목록으로 다시 삭제"]
```

## 탈퇴 때 사용자 데이터 처리

`users` 행은 남기고(FK 보존) 이름 외 개인 데이터를 지우는 가명화다. 문서·고지에서 「익명화」라고 쓰지 않는다.

| 데이터 | 처리 |
|---|---|
| `users` 이메일 | 고유한 자리표시 주소로 바꾼다(`uk_users_email_lower` 때문) |
| `users` 이름 | 남긴다. 팀 기록의 이름은 이것으로 보인다 |
| `users` 사진 | 지운다 |
| `accounts`·`sessions`·`desktop_auth_flows` | 지운다 |
| 개인 채팅·채팅 승인 | 지우고 ai에 채팅 삭제를 보낸다 |
| 알림·알림 설정·선호 | 그 사용자의 것을 지운다(노트 삭제 때는 알림을 지우지 않는다, PRO-67) |
| 외부 도구 연동 | 행을 지운다(제공자 토큰 회수는 후속) |
| 에이전트 위임 | 회수한다(MCP OAuth refresh도 막힌다) |
| 동의 기록 | 버전·일시만 남긴다 |
| 피드백·문의 | 남긴다(문의 처리 기록, 탈퇴 뒤 1년 제안, 처리방침 고지) |
| 로그인 기록(사용자 ID·일시) | 3개월까지 남긴다 |
| 혼자 쓰던 워크스페이스 | 워크스페이스 삭제 상태 기계로 넘긴다 |
| 팀 워크스페이스 멤버 행 | 지운다(워크스페이스 표시 이름도 함께 사라진다) |

FK 없이 사용자 id를 든 열은 지울지 남길지 spec에서 표로 확정한다. 백엔드 검토가 찾은 목록: `paused_meeting_followups.recipient_user_id`, `desktop_auth_flows.user_id`, `note_result_mails.user_id·requested_by`, `note_share_mails.requested_by`, 회의·프로젝트 분석 요청의 `requested_by`, `project_tasks`·`revisions`·`review_items.assignee_id`, `meeting_reviews.authored_by_user_id`, `note_agendas.created_by`, context `actor_id`, ai `chat_turn_fences`.

## 유실·중복·정정

- 삭제 이벤트는 같은 트랜잭션 아웃박스로 낸다. 실패는 `outbox.failed.rows`로 보이고 재시도한다.
- 소비는 모두 멱등이다. ai는 sweep으로 늦게 되살아난 행을 다시 지운다.
- 음성은 화자 분리 결과 뒤 늦게 봉인된 조각이 생길 수 있다(종료 뒤 봉인). **봉인 시 즉시 삭제한다**(APP-1374 결정): 봉인 시점에 잡이 이미 결과를 받았으면 봉인 트랜잭션에서 녹음 삭제 이벤트(`cause=late_audio`)를 쓴다. 결과 전이면 뒤에 올 종결의 삭제가 함께 지운다. 30일 만료는 행을 끝내 못 남긴 조각을 줍는 그물이다.
- 진행 중 회의가 30일을 넘으면 앞부분 조각이 만료돼 그 회의의 화자 분리 전체가 실패한다(조립이 DB 행 기준으로 조각을 찾고 없으면 잡이 실패). 회의 최대 기간을 두지 않기로 했으므로 수용한다.

## 보존과 삭제

| 데이터 | 기간 | 근거 |
|---|---|---|
| 음성 | 화자 분리 직후, 늦어도 30일 | 사용자 결정 |
| DB 백업 | 7일 | 실측 |
| 서버 로그 | CloudWatch 30일, Grafana 14일 | 실측, 이전 기록 |
| 로그인 기록(사용자 ID·일시, DB) | 3개월 | 사용자 결정. 법령 적용 여부 재확인은 참고 |
| 피드백·문의 기록 | 탈퇴 뒤에도 1년(제안) | 사용자 결정 |
| PostHog | 1년 | 요금제 기본값 |

## 삭제 검증 표

lab에서 탈퇴·워크스페이스 삭제·노트 삭제를 끝낸 뒤 다음이 0이어야 한다.

| 확인할 곳 | 방법 |
|---|---|
| server DB 삭제 대상 워크스페이스·노트 행 | id로 조회 |
| 탈퇴자 개인 행(accounts·sessions·알림·채팅·연동·위임) | user id로 조회 |
| ai DB 노트·프로젝트·채팅 단위 행 | id로 조회 |
| S3 `notes/{id}/`·`share-mails/{id}/` | `list-objects-v2` |
| 탈퇴자 토큰으로 REST·SSE·WS | 401 또는 연결 종료 |
| 남기는 기록(동의 버전·일시, 문의, 로그인 기록) | 남아 있다(이것만 1 이상) |
