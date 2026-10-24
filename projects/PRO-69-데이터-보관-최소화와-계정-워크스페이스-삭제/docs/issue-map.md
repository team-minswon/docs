# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다. **단계는 Linear 마일스톤으로 쓸 단위**입니다. 출시 순서는 1 → 2 → 3 → 4이고
「후속」은 다른 단계와 독립입니다. 사용자 답변(I05)은 2단계가 운영에 나간 뒤 보냅니다. I02는 2026-10-22 사용자 확인으로 발행과 함께 완료했습니다(결과는 `integration.md` 「확인 결과」).

핵심 위주로 묶었습니다. 같은 단계·같은 레포의 작은 일은 한 이슈로 합쳤고, 운영 보안은
후속 이슈 하나(I15)로, 부가 정리는 PRD 「후속」 목록으로만 남겼습니다.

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
        I03["I03 · 음성 직후 삭제·기존 음성 일괄 삭제 (server)"]
        I04["I04 · 30일 수명주기·버킷 정책 (운영)"]
        I05["I05 · 문의 답변 발송 (docs·사람)"]
    end
    subgraph G3["3 · 삭제 기능"]
        I06["I06 · 노트 삭제 관리자 전용·탈퇴자 메일 제외 (server)"]
        I07["I07 · 즉시 접근 차단 (server)"]
        I08["I08 · ai 삭제 계약 (ai)"]
        I09["I09 · 워크스페이스 삭제 (server)"]
        I10["I10 · 계정 탈퇴 API (server)"]
        I11["I11 · 탈퇴 개인 데이터 정리·로그인 기록 (server)"]
        I12["I12 · 탈퇴·워크스페이스 삭제 화면 (web)"]
        I13["I13 · 노트 삭제 관리자 전용 표시 (web)"]
    end
    subgraph G4["4 · 처리방침"]
        I14["I14 · 처리방침·약관·도움말·이용 통계 제거 (web)"]
    end
    subgraph GF["후속"]
        I15["I15 · 운영 보안 (운영)"]
    end
    I01 --> I05
    I02 --> I05
    I03 --> I05
    I04 --> I05
    I06 --> I09
    I07 --> I09
    I08 --> I09
    I06 --> I10
    I07 --> I10
    I09 --> I10
    I08 --> I11
    I10 --> I11
    I09 --> I12
    I10 --> I12
    I01 --> I14
    I02 --> I14
    I03 --> I14
    I04 --> I14
    I09 --> I14
    I11 --> I14
```

## 초안

| 초안 | 단계 | 제품 결과 | 대상 레포 · 담당 | 선행 초안 | Linear |
|---|---|---|---|---|---|
| [`PRO-69-I01`](issues/PRO-69-I01-ai-zdr-exa.md) | 1 · 바로 막기 | 외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거 | heymoa-ai | 없음 | [APP-1372](https://linear.app/minswon/issue/APP-1372) |
| [`PRO-69-I02`](issues/PRO-69-I02-vendor-account-settings.md) | 1 · 바로 막기 | 외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4 | 운영 설정 · 사람(계정 로그인 필요) | 없음 | [APP-1373](https://linear.app/minswon/issue/APP-1373) |
| [`PRO-69-I03`](issues/PRO-69-I03-server-audio-purge.md) | 2 · 음성 남기지 않기 | 회의 음성 삭제 — 화자 분리 종결 뒤 녹음 전용 삭제 · 기존 음성 일괄 삭제 | heymoa-server | 없음 | [APP-1374](https://linear.app/minswon/issue/APP-1374) |
| [`PRO-69-I04`](issues/PRO-69-I04-ops-audio-lifecycle-policy.md) | 2 · 음성 남기지 않기 | heymoa-audio 음성 30일 수명주기와 버킷 정책 강화 | 운영 설정 · 에이전트(사람 승인 뒤 AWS CLI 적용) | 없음 | [APP-1375](https://linear.app/minswon/issue/APP-1375) |
| [`PRO-69-I05`](issues/PRO-69-I05-docs-customer-reply.md) | 2 · 음성 남기지 않기 | 차다인 님 문의 답변 발송 | docs · 사람(발송) | I01, I02, I03, I04 | [APP-1376](https://linear.app/minswon/issue/APP-1376) |
| [`PRO-69-I06`](issues/PRO-69-I06-server-admin-note-delete.md) | 3 · 삭제 기능 | 노트 삭제 관리자 전용과 탈퇴자 메일 수신 제외 | heymoa-server | 없음 | [APP-1377](https://linear.app/minswon/issue/APP-1377) |
| [`PRO-69-I07`](issues/PRO-69-I07-server-access-revocation.md) | 3 · 삭제 기능 | 탈퇴·삭제 즉시 접근 차단 — 토큰·세션 무효화 한 곳 · 실시간 연결 종료 · Google 재로그인 확인 | heymoa-server | 없음 | [APP-1378](https://linear.app/minswon/issue/APP-1378) |
| [`PRO-69-I08`](issues/PRO-69-I08-ai-deletion-consumers.md) | 3 · 삭제 기능 | ai 데이터 삭제 계약 — 워크스페이스 · 프로젝트 · 채팅 단위 삭제 소비 | heymoa-ai | 없음 | [APP-1379](https://linear.app/minswon/issue/APP-1379) |
| [`PRO-69-I09`](issues/PRO-69-I09-server-workspace-deletion.md) | 3 · 삭제 기능 | 워크스페이스 삭제 — 삭제 상태 기계 · 비동기 삭제 · 삭제 API · 초대 수락 락 | heymoa-server | I06, I07, I08 | [APP-1380](https://linear.app/minswon/issue/APP-1380) |
| [`PRO-69-I10`](issues/PRO-69-I10-server-account-withdrawal-api.md) | 3 · 삭제 기능 | 계정 탈퇴 API — 워크스페이스별 나가기 · 관리자 넘기기 · 삭제 | heymoa-server | I06, I07, I09 | [APP-1381](https://linear.app/minswon/issue/APP-1381) |
| [`PRO-69-I11`](issues/PRO-69-I11-server-user-deleted-cleanup.md) | 3 · 삭제 기능 | 탈퇴 사용자 개인 데이터 정리와 남길 기록 — USER_DELETED 처리 · 로그인 기록 3개월 | heymoa-server | I08, I10 | [APP-1382](https://linear.app/minswon/issue/APP-1382) |
| [`PRO-69-I12`](issues/PRO-69-I12-web-deletion-screens.md) | 3 · 삭제 기능 | 계정 탈퇴 · 워크스페이스 삭제 화면과 삭제 뒤 착지 | heymoa-web | I09, I10 | [APP-1383](https://linear.app/minswon/issue/APP-1383) |
| [`PRO-69-I13`](issues/PRO-69-I13-web-admin-note-delete.md) | 3 · 삭제 기능 | 노트 삭제 관리자 전용 표시 | heymoa-web | 없음 | [APP-1384](https://linear.app/minswon/issue/APP-1384) |
| [`PRO-69-I14`](issues/PRO-69-I14-web-privacy-policy-rewrite.md) | 4 · 처리방침 | 처리방침 · 약관 · 도움말 다시 쓰기와 「이용 통계 보내기」 제거 | heymoa-web | I01, I02, I03, I04, I09, I11 | [APP-1385](https://linear.app/minswon/issue/APP-1385) |
| [`PRO-69-I15`](issues/PRO-69-I15-ops-security-followups.md) | 후속 | 후속 운영 보안 — CloudTrail · GuardDuty · RDS 비밀 회전·삭제 보호 · /internal ALB 차단 | 운영 설정 · 에이전트(사람 승인 뒤 AWS CLI 적용) | 없음 | [APP-1386](https://linear.app/minswon/issue/APP-1386) |

## 2026-10-23 상태 스냅샷

상태의 정본은 Linear다. 아래는 2026-10-23 Linear 조회 결과를 옮긴 것이고 다시 고치지 않는다.

| 상태 | 이슈 |
|---|---|
| 완료 | APP-1372 · 1373 · 1374 · 1375 · 1377 · 1378 · 1379 · 1380 · 1381 · 1382 · 1383 · 1384 · 1385 |
| 진행 중 | APP-1386(운영 보안 — CloudTrail·GuardDuty는 2026-10-23 켰다, [클라우드 아키텍처](../../../architecture/cloud-architecture/README.md#감사-기록과-위협-탐지--cloudtrailguardduty). RDS 비밀 회전·삭제 보호, `/internal` ALB 차단은 남았다) |
| 대기 | APP-1376(차다인 님 답변 발송, 사람) |

발행 뒤 이 프로젝트에 더한 이슈:

| 이슈 | 내용 | 상태 |
|---|---|---|
| APP-1388 | 노트·멤버·프로젝트 삭제 경합 정합성 통합 테스트 | 완료 |
| APP-1389 · 1390 · 1393 · 1394 · 1395 · 1396 · 1397 | 삭제와 겹치는 쓰기(노트 생성·분석 접수·화자 분리 제출·중지 회의 후속·전사 공백 기록·분석 만료)를 한 잠금 규칙으로 직렬화 | 완료 |
| APP-1405 | 회원 탈퇴 완료를 운영 Slack 알림으로 | 진행 중(server 로그 문구는 server #525에서 바뀌었다) |

달라진 결정: I07·I09·I10·I12의 Google 재로그인 증명은 2026-10-23 사용자 결정으로 운영 전에 뺐다. I01의 웹 검색은 내장 엔진(`native`)으로 고정했다.

## 2026-10-24 감사 후속

감사 3건과 리뷰 뒤 [적정 기준](../../../product/ledger/decisions.md#감사-후속-기준)에 드는 것만 고쳤다.

| 이슈 | 내용 | 병합 | 배포 |
|---|---|---|---|
| APP-1420 | 탈퇴 정리 실패 격리·중복 탈퇴 멱등·탈퇴 사유 날짜화·탈퇴자 초대 주소 자리표시·문의 로그 PII 제거·위임 해제 시 자격 삭제·녹음 중 나가기 409·프로젝트 삭제 시 대화 삭제 | server #533 `8540cf7f9` | server td:143 |
| APP-1422 | 테스트 정리, 관리자 승계 메일은 현재 ADMIN에게만, 도구 토큰 갱신 provider 4xx → 409 `OAUTH_REAUTH_REQUIRED` | server #534 `26ad6ed60` | server td:143 |
| APP-1421 | 프로젝트 삭제 메뉴 ADMIN만·오류 코드별 안내, 확인창에 대화 삭제·외부 도구로 보낸 내용이 남음, 접근 불가 중립 문구, 탈퇴 뒤 브라우저 정리 | web main `98c62e03` | web main `98c62e03` |
| APP-1425 | ai 옛 표 `analysis_results`·`project_analysis_runs` 삭제(마이그레이션 0032). 지우기 전 운영 행 102·131(2026-10-24 일회성 태스크 읽기 전용 count) | ai #286 `bc507e1bc` | ai td:71, 2026-10-24 0032 적용 확인 |

## 배포 순서 메모

- I06의 노트 삭제 403은 I13(web 숨김)이 배포된 뒤 켠다. 관계로 걸지 않는다(I13이 먼저 나가야 하는 배포 순서라서).
- I08(ai 소비)은 I09·I11의 server 발행보다 먼저 운영에 나간다.
- I03의 기존 음성 일괄 삭제는 직후 삭제가 운영에 나간 뒤 한 번 돌린다.

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I01 | Azure·TypeSafe ZDR 경로 용량 확인 |
| I15 | RDS 회전 전 server·ai가 비밀 회전 뒤 재접속하는지 확인 |
