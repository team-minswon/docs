---
draftId: PRO-69-I18
title: 워크스페이스 삭제 API — 이름 확인 · 재로그인 · 멤버 메일
repository: heymoa-server
milestone: "3 · 삭제 기능"
dependsOn: [PRO-69-I11, PRO-69-I12, PRO-69-I13, PRO-69-I16, PRO-69-I17]
---

# PRO-69-I18 — 워크스페이스 삭제 API — 이름 확인 · 재로그인 · 멤버 메일

## 배경

관리자가 워크스페이스를 지울 API가 없다. 이 이슈가 끝나면 관리자가 이름과 재로그인 증명으로 삭제를 요청하고 멤버 전원이 즉시 차단되며 메일을 받는다.

## 하는 것

- [ ] `DELETE /v1/workspaces/{id}`(제안): ADMIN만, 본문에 이름·재로그인 증명, JSON 필수
- [ ] 상태 기계(I16)로 `DELETING` 전이, 커밋 뒤 그 워크스페이스의 실시간 연결 종료
- [ ] 멤버 전원에게 삭제 메일(거래성, 수신거부 무관, 본문에 노트 내용 없음)
- [ ] 행위자·시각을 식별자만 담은 로그로 남긴다
- [ ] 계약 미러 갱신

## 안 하는 것

- 화면: I24

## 완료 기준

- [ ] MEMBER·이름 불일치·증명 없음·녹음 중이면 거절되고 아무것도 바뀌지 않는다(테스트)
- [ ] 성공하면 다른 멤버의 다음 요청이 404이고 메일이 발송된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/contract.md`, `docs/userflow.md`, `docs/security.md`
