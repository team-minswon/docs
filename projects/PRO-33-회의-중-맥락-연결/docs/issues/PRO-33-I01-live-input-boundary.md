---
draftId: PRO-33-I01
title: 실시간 분석 입력과 실행 경계
repository: heymoa-server
dependsOn: []
---

# PRO-33-I01 — 실시간 분석 입력과 실행 경계

갱신: 2026-08-19

## 결과

확정 전사 조각을 의미 단위로 묶고 모든 source segment를 보존한 채, 고정된 시작 맥락과 현재 화면을 AI에 한 번 전달한다.

## 범위

- [ ] 회의 시작 맥락을 한 번 고정하고 선택 입력이 없어도 시작한다.
- [ ] final segment만 받아 input ID·session sequence로 멱등하게 병합한다.
- [ ] `CONTEXT_INPUT_BATCH`, `CONTEXT_INPUT_SEGMENT`를 ERD 전체 컬럼·UK·hash 제약으로 저장한다.
- [ ] 다섯 층 가운데 server 소유인 세션 머리·현재 화면·직전 발화·이번 묶음을 조립한다.
- [ ] 현재 권한과 삭제 상태를 검사한 뒤 self-contained 요청을 보낸다.
- [ ] AI timeout과 실패가 전사 저장·회의 진행·종료를 막지 않게 한다.

## 제외

- 실시간 검색 결과 주입
- 첨부 원본 저장·본문 추출
- LangGraph state 장기 저장

## 완료 기준

- [ ] 조각 병합 뒤 참여한 segment ID가 모두 남는다.
- [ ] 같은 input을 재처리해도 AI 호출 적용 단위가 중복되지 않는다.
- [ ] 권한 밖 참조는 제목·개수·오류에도 나타나지 않는다.
- [ ] AI 없이도 회의를 정상 종료한다.
