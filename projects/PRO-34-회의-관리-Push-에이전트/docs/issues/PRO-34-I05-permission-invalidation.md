---
draftId: PRO-34-I05
title: Push 권한 재검사와 invalidation
repository: heymoa-server
dependsOn: [PRO-34-I01, PRO-34-I02]
---

# PRO-34-I05 — Push 권한 재검사와 invalidation

갱신: 2026-08-19

## 제품 결과

권한 상실·source 삭제·회의 종료 뒤 새 Viewer·알림·snapshot이 내용과 존재를 노출하지 않는다.

## 왜 필요한가

service delivery feed consumer만으로 삭제를 처리하면 unknown required event나 consumer 장애 동안 보안 차단이 늦을 수 있다. 저장된 notification title도 rebuild에서 되살아날 수 있다.

## 하는 것

- [ ] subscribe와 outbox send 시점에 현재 meeting 권한을 검사한다.
- [ ] SOURCE_DELETED·ACCESS_REVOKED·MEETING_ENDED를 MUST_APPLY invalidation으로 처리한다.
- [ ] lifecycle hook은 SOURCE_DELETED·MEETING_ENDED에서 projection tombstone과 더 높은 `ProjectionInvalidated` shared delivery를 원자적으로 만든다.
- [ ] web은 SOURCE 무효화에서 해당 표시·알림·buffer를 비우고, MEETING 무효화에서 Push 전체를 비운 뒤 구독을 종료한다.
- [ ] lifecycle hook은 ACCESS_REVOKED에서 해당 사용자 구독을 즉시 종료하고 사용자 대상 delivery만 취소한다.
- [ ] item·notification 본문을 제거하고 낮은 revision replay로 복구되지 않게 한다.
- [ ] MEETING_ENDED에서 live Push projection·알림을 정리하고 회의 후 기록은 PRO-33 정본으로 분리한다.
- [ ] user-specific outbound를 recipient connection에만 보낸다.

## 안 하는 것

- 원본 회의·전사·첨부 삭제 정책을 새로 정의하지 않는다.
- 본문을 delivery log에 복제하지 않는다.

## 완료 기준

- [ ] 권한 상실 뒤 구독·snapshot·직접 주소·outbox에서 존재가 새지 않는다.
- [ ] 삭제 뒤 snapshot rebuild와 source replay가 본문을 되살리지 않는다.
- [ ] unknown MUST_APPLY event로 service feed 소비가 멈춰도 lifecycle hook이 이미 열린 client 화면·권한·삭제를 즉시 무효화한다.
- [ ] invalidation을 수신한 client가 tombstone revision 이하의 늦은 delivery로 본문을 되살리지 않는다.
- [ ] NotificationRaised의 source aggregate ID·revision으로 SOURCE tombstone 이하의 지연 알림을 폐기한다.
- [ ] MEETING 무효화 후에는 해당 meeting의 shared·user feed 후속 message를 모두 무시한다.
- [ ] delivery 로그에는 ID·channel·결과만 남는다.

## 관련 문서

- PRD: projects/PRO-34-회의-관리-Push-에이전트/prd.md
- 프로젝트 문서: docs/erd.md, docs/contract.md, docs/asyncapi.yml
