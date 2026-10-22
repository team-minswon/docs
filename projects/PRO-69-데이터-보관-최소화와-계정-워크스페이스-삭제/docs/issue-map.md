# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다. **단계는 Linear 마일스톤으로 쓸 단위**입니다. 출시 순서는 1 → 2 → 3 → 4이고
운영 보안은 독립입니다. 사용자 답변(I09)은 2단계가 운영에 나간 뒤 보냅니다.

`운영 설정` 초안은 코드 레포가 없는 AWS·외부 계정 작업입니다. Linear 레포 라벨 없이 발행하고
담당(`owner`)을 본문에 적습니다. 결과 기록은 heymoa-server `deploy/app/README.md`
또는 이 프로젝트 문서에 남깁니다.

```mermaid
flowchart LR
    subgraph G1["1 · 바로 막기"]
        I01["I01 · ZDR 강제·Exa 차단 (ai)"]
        I02["I02 · 외부 계정 설정 확인 (운영·사람)"]
    end
    subgraph G2["2 · 음성 남기지 않기"]
        I03["I03 · 녹음 전용 삭제 (server)"]
        I04["I04 · 수명주기·버전 관리 (운영)"]
        I05["I05 · 기존 음성 일괄 삭제 (server)"]
        I06["I06 · 채팅 삭제 소비 (ai)"]
        I07["I07 · 노트 삭제 잔여 정리 (server)"]
        I08["I08 · 실험 코드 운영 DB 경로 제거 (ai)"]
        I09["I09 · 문의 답변 발송 (docs·사람)"]
    end
    subgraph G3["3 · 삭제 기능"]
        I10["I10 · 활성 멤버 필터 (server)"]
        I11["I11 · 토큰·세션 무효화 (server)"]
        I12["I12 · 실시간 연결 종료 (server)"]
        I13["I13 · Google 재로그인 (server)"]
        I14["I14 · 노트 삭제 관리자 전용 (server)"]
        I15["I15 · 워크스페이스 삭제 소비 (ai)"]
        I16["I16 · 워크스페이스 삭제 상태 기계 (server)"]
        I17["I17 · 초대 수락 락 (server)"]
        I18["I18 · 워크스페이스 삭제 API (server)"]
        I19["I19 · 연동 토큰 회수 (server)"]
        I20["I20 · RDS 밖 재삭제 목록 (server)"]
        I21["I21 · 계정 탈퇴 API (server)"]
        I22["I22 · USER_DELETED 처리 (server)"]
        I23["I23 · 탈퇴 화면 (web)"]
        I24["I24 · 워크스페이스 삭제 화면 (web)"]
        I25["I25 · 관리자 전용 표시·탈퇴함 (web)"]
        I26["I26 · 이용 통계 토글 제거 (web)"]
        I27["I27 · 삭제 뒤 착지·데스크톱 (web)"]
    end
    subgraph G4["4 · 처리방침"]
        I28["I28 · 처리방침·약관·도움말 (web)"]
        I29["I29 · 로그인 기록 3개월 (server)"]
        I30["I30 · 정본 반영 (docs)"]
    end
    subgraph GS["운영 보안"]
        I31["I31 · 음성 버킷 정책·암호화 (운영)"]
        I32["I32 · 음성 버킷 설정 분리 (server)"]
        I33["I33 · CloudTrail·GuardDuty (운영)"]
        I34["I34 · RDS 비밀 회전·삭제 보호 (운영)"]
        I35["I35 · /internal ALB 차단 (운영)"]
    end
    I03 --> I05
    I04 --> I05
    I06 --> I07
    I01 --> I09
    I02 --> I09
    I03 --> I09
    I04 --> I09
    I05 --> I09
    I11 --> I12
    I25 --> I14
    I10 --> I16
    I14 --> I16
    I15 --> I16
    I20 --> I16
    I16 --> I17
    I11 --> I18
    I12 --> I18
    I13 --> I18
    I16 --> I18
    I17 --> I18
    I10 --> I21
    I11 --> I21
    I12 --> I21
    I13 --> I21
    I16 --> I21
    I17 --> I21
    I06 --> I22
    I19 --> I22
    I20 --> I22
    I21 --> I22
    I21 --> I23
    I18 --> I24
    I10 --> I25
    I11 --> I27
    I16 --> I27
    I01 --> I28
    I02 --> I28
    I03 --> I28
    I04 --> I28
    I18 --> I28
    I22 --> I28
    I26 --> I28
    I14 --> I30
    I18 --> I30
    I22 --> I30
    I31 --> I32
```

## 초안

| 초안 | 단계 | 제품 결과 | 대상 레포 · 담당 | 선행 초안 | Linear |
|---|---|---|---|---|---|
| [`PRO-69-I01`](issues/PRO-69-I01-ai-zdr-exa.md) | 1 · 바로 막기 | OpenRouter 무보관(ZDR) 강제와 웹 검색 Exa 차단 | heymoa-ai | 없음 | 미발행 |
| [`PRO-69-I02`](issues/PRO-69-I02-vendor-account-settings.md) | 1 · 바로 막기 | 외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4 | 운영 설정 · 사람(계정 로그인 필요) | 없음 | 미발행 |
| [`PRO-69-I03`](issues/PRO-69-I03-server-recording-purge.md) | 2 · 음성 남기지 않기 | 화자 분리 종결 뒤 음성 삭제 — 녹음 전용 삭제 이벤트 | heymoa-server | 없음 | 미발행 |
| [`PRO-69-I04`](issues/PRO-69-I04-ops-audio-lifecycle.md) | 2 · 음성 남기지 않기 | heymoa-audio 수명주기 30일 · 미완료 멀티파트 정리 · 버전 관리 꺼짐 확인 | 운영 설정 · 에이전트(사람 승인 뒤 AWS CLI 적용) | 없음 | 미발행 |
| [`PRO-69-I05`](issues/PRO-69-I05-server-audio-backfill-purge.md) | 2 · 음성 남기지 않기 | 기존 회의 음성 일괄 삭제 — 1회 작업과 절차 | heymoa-server | I03, I04 | 미발행 |
| [`PRO-69-I06`](issues/PRO-69-I06-ai-chat-deletion.md) | 2 · 음성 남기지 않기 | 채팅 단위 삭제 소비 — 체크포인트 · 턴 펜스 | heymoa-ai | 없음 | 미발행 |
| [`PRO-69-I07`](issues/PRO-69-I07-server-note-deletion-leftovers.md) | 2 · 음성 남기지 않기 | 노트 삭제 뒤 남는 채팅 · 알림 · 공유 메일 기록 정리 | heymoa-server | I06 | 미발행 |
| [`PRO-69-I08`](issues/PRO-69-I08-ai-benchmark-prod-path.md) | 2 · 음성 남기지 않기 | 실험 코드의 운영 DB 경로 제거 — 운영 사용자 데이터를 벤치마크 버킷에 넣지 않는다 | heymoa-ai | 없음 | 미발행 |
| [`PRO-69-I09`](issues/PRO-69-I09-docs-customer-reply.md) | 2 · 음성 남기지 않기 | 차다인 님 문의 답변 발송 | docs · 사람(발송) | I01, I02, I03, I04, I05 | 미발행 |
| [`PRO-69-I10`](issues/PRO-69-I10-server-active-member-filter.md) | 3 · 삭제 기능 | 활성 멤버 공용 필터와 멤버 상태 열 | heymoa-server | 없음 | 미발행 |
| [`PRO-69-I11`](issues/PRO-69-I11-server-user-token-invalidation.md) | 3 · 삭제 기능 | 사용자 단위 토큰 · 세션 무효화 — 검사 한 곳 | heymoa-server | 없음 | 미발행 |
| [`PRO-69-I12`](issues/PRO-69-I12-server-realtime-disconnect.md) | 3 · 삭제 기능 | 실시간 연결 사용자 단위 종료 — SSE · WebSocket | heymoa-server | I11 | 미발행 |
| [`PRO-69-I13`](issues/PRO-69-I13-server-google-reauth.md) | 3 · 삭제 기능 | 민감 작업 Google 재로그인 확인 | heymoa-server | 없음 | 미발행 |
| [`PRO-69-I14`](issues/PRO-69-I14-server-note-delete-admin-only.md) | 3 · 삭제 기능 | 노트 삭제 관리자 전용과 시스템 삭제 진입점 | heymoa-server | I25 | 미발행 |
| [`PRO-69-I15`](issues/PRO-69-I15-ai-workspace-deletion.md) | 3 · 삭제 기능 | 워크스페이스 · 프로젝트 단위 삭제 소비 | heymoa-ai | 없음 | 미발행 |
| [`PRO-69-I16`](issues/PRO-69-I16-server-workspace-deletion-state.md) | 3 · 삭제 기능 | 워크스페이스 삭제 상태 기계와 비동기 삭제 | heymoa-server | I10, I14, I15, I20 | 미발행 |
| [`PRO-69-I17`](issues/PRO-69-I17-server-invitation-accept-lock.md) | 3 · 삭제 기능 | 초대 수락의 워크스페이스 락과 삭제 중 거절 | heymoa-server | I16 | 미발행 |
| [`PRO-69-I18`](issues/PRO-69-I18-server-workspace-deletion-api.md) | 3 · 삭제 기능 | 워크스페이스 삭제 API — 이름 확인 · 재로그인 · 멤버 메일 | heymoa-server | I11, I12, I13, I16, I17 | 미발행 |
| [`PRO-69-I19`](issues/PRO-69-I19-server-tool-token-revoke.md) | 3 · 삭제 기능 | 외부 도구 연동 해제 때 제공자 토큰 회수 | heymoa-server | 없음 | 미발행 |
| [`PRO-69-I20`](issues/PRO-69-I20-server-deletion-ledger.md) | 3 · 삭제 기능 | 삭제 완료 목록 RDS 밖 기록과 백업 복구 재삭제 절차 | heymoa-server | 없음 | 미발행 |
| [`PRO-69-I21`](issues/PRO-69-I21-server-account-withdrawal-api.md) | 3 · 삭제 기능 | 계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제 | heymoa-server | I10, I11, I12, I13, I16, I17 | 미발행 |
| [`PRO-69-I22`](issues/PRO-69-I22-server-user-deleted-cleanup.md) | 3 · 삭제 기능 | 탈퇴 사용자 개인 데이터 삭제 — USER_DELETED 처리 | heymoa-server | I06, I19, I20, I21 | 미발행 |
| [`PRO-69-I23`](issues/PRO-69-I23-web-account-withdrawal.md) | 3 · 삭제 기능 | 계정 탈퇴 화면 | heymoa-web | I21 | 미발행 |
| [`PRO-69-I24`](issues/PRO-69-I24-web-workspace-deletion.md) | 3 · 삭제 기능 | 워크스페이스 삭제 화면 | heymoa-web | I18 | 미발행 |
| [`PRO-69-I25`](issues/PRO-69-I25-web-admin-note-delete-left-member.md) | 3 · 삭제 기능 | 노트 삭제 관리자 전용 표시와 「탈퇴함」 멤버 표시 | heymoa-web | I10 | 미발행 |
| [`PRO-69-I26`](issues/PRO-69-I26-web-remove-analytics-toggle.md) | 3 · 삭제 기능 | 「이용 통계 보내기」 설정 제거 | heymoa-web | 없음 | 미발행 |
| [`PRO-69-I27`](issues/PRO-69-I27-web-deleted-access-landing.md) | 3 · 삭제 기능 | 삭제 뒤 접근 착지와 데스크톱 처리 | heymoa-web | I11, I16 | 미발행 |
| [`PRO-69-I28`](issues/PRO-69-I28-web-privacy-policy-rewrite.md) | 4 · 처리방침 | 처리방침 · 약관 · 도움말 다시 쓰기 | heymoa-web | I01, I02, I03, I04, I18, I22, I26 | 미발행 |
| [`PRO-69-I29`](issues/PRO-69-I29-server-login-record-retention.md) | 4 · 처리방침 | 로그인 기록 3개월 분리 보관 | heymoa-server | 없음 | 미발행 |
| [`PRO-69-I30`](issues/PRO-69-I30-docs-canon-update.md) | 4 · 처리방침 | 제품 · 아키텍처 정본 반영 | docs | I14, I18, I22 | 미발행 |
| [`PRO-69-I31`](issues/PRO-69-I31-ops-audio-bucket-policy.md) | 운영 보안 | 음성 버킷 분리 · 버킷 정책 · 암호화 | 운영 설정 · 에이전트(사람 승인 뒤 AWS CLI 적용) | 없음 | 미발행 |
| [`PRO-69-I32`](issues/PRO-69-I32-server-audio-bucket-config.md) | 운영 보안 | 음성 버킷 설정 분리 | heymoa-server | I31 | 미발행 |
| [`PRO-69-I33`](issues/PRO-69-I33-ops-cloudtrail-guardduty.md) | 운영 보안 | CloudTrail · S3 데이터 이벤트 · GuardDuty | 운영 설정 · 에이전트(사람 승인 뒤 AWS CLI 적용) | 없음 | 미발행 |
| [`PRO-69-I34`](issues/PRO-69-I34-ops-rds-protection.md) | 운영 보안 | RDS 마스터 비밀 회전과 삭제 보호 | 운영 설정 · 에이전트(사람 승인 뒤 AWS CLI 적용) | 없음 | 미발행 |
| [`PRO-69-I35`](issues/PRO-69-I35-ops-internal-alb-block.md) | 운영 보안 | /internal 경로 ALB 외부 노출 차단 | 운영 설정 · 에이전트(사람 승인 뒤 AWS CLI 적용) | 없음 | 미발행 |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I01 | Azure·TypeSafe ZDR 경로 용량 확인 |
| I07 | 알림 스냅샷을 지울지(PRO-67 「알림은 지우지 않는다」와 맞춤) |
| I22 | 피드백·문의 행 처리(법무 확인) |
| I28 | I29의 적용 여부 결정, I02 확인 결과 |
| I29 | 로그인 기록 3개월 의무 적용 여부(법률 재확인). 비적용이면 닫는다 |
| I31 | 음성 버킷 분리 여부, SSE-S3 vs SSE-KMS |
| I32 | I31에서 분리로 결정. 아니면 닫는다 |
| I34 | server·ai가 비밀 회전 뒤 재접속하는지 확인 |
