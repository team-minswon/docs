---
draftId: PRO-69-I01
title: 외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거
repository: heymoa-ai
milestone: "1 · 바로 막기"
dependsOn: []
---

# PRO-69-I01 — 외부 AI 무보관 강제 — OpenRouter ZDR · 웹 검색 Exa 차단 · 실험 코드 운영 DB 경로 제거

## 배경

ai는 OpenRouter 요청에 공급자 허용 목록(`provider.only`)만 보내고 `zdr`을 보내지 않는다. 그래서 요청이 ZDR 목록에 없는 OpenAI 1차 경로(남용 감시 로그 최대 30일)로 갈 수 있다. 실시간 판정(TypeSafe Jev, OpenRouter alpha 엔드포인트)은 허용 목록 밖 경로다. 웹 검색은 모델 내장 검색이 없으면 Exa로 가는데 Exa 일반 정책은 질의를 학습·개선에 쓴다. 또 벤치마크 실험 코드(`benchmarks/meeting_links`)가 운영 DB 복원본에서 회의 발화를 읽어 `heymoa-prod-benchmarks`(버전 삭제 거부, 영구 보존)에 올리는 경로가 있다. 지금 그 버킷의 데이터는 런칭 전 팀 회의라 문제없다(사용자 확인). 이 이슈가 끝나면 모든 LLM 요청이 무보관 경로로만 가고, 검색어가 Exa로 가지 않으며, 실험 코드가 운영 사용자 데이터를 읽지 못한다.

## 하는 것

- [ ] 모든 추론·임베딩 요청에 `provider.zdr: true`와 `provider.data_collection: "deny"`를 싣는다(공통 요청 조립 한 곳). OpenRouter 계정 설정에 기대지 않고 요청 파라미터로 보장한다
- [ ] Jev 판정 요청도 같은 조건을 싣거나, 실을 수 없으면 판정을 끄는 쪽을 spec에서 고른다
- [ ] 웹 검색 엔진을 Exa로 가지 않게 고정한다. 고정할 수 없으면 웹 검색을 끈다 — 결과: 내장 엔진 `native`로 고정했다
- [ ] 켜기 전에 Azure·TypeSafe ZDR 경로의 용량과 지연을 확인한다(OpenAI 1차 경로가 빠진다)
- [ ] ZDR 엔드포인트가 없을 때 비 ZDR로 우회하지 않고 기존 실패 처리로 끝나게 한다
- [ ] 실험 코드의 운영 DB 입력 경로를 없애거나 런칭 전 팀 워크스페이스 id로만 고정하고, 「운영 사용자 데이터를 벤치마크 버킷에 넣지 않는다」를 ai 레포 규칙 문서와 실험 README에 한 줄로 둔다

## 안 하는 것

- 계정 전역 Privacy 설정: I02(사람)
- 처리방침 수탁 표 수정: I14
- 벤치마크 버킷 정리: 하지 않는다(사용자 결정)

## 완료 기준

- [ ] 요청 조립 단위 테스트가 모든 경로(채팅·요약·임베딩·판정)에서 `zdr: true`·`data_collection: "deny"`를 확인한다
- [ ] 운영 OpenRouter 요청 로그에서 하루 동안 비 ZDR 엔드포인트와 Exa 검색이 0건이다
- [ ] 배포 뒤 하루 LLM 오류율·지연이 평소 범위다(아니면 사람이 판단)
- [ ] 실험 코드에서 운영 DB 연결 설정·워크스페이스 필터 없는 추출이 사라졌다(코드 검토)
- [ ] ai 레포 검증 명령이 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/integration.md`, `docs/contract.md`, `docs/rollout.md`

## 위험과 열린 질문

ZDR 경로 용량이 모자라면 오류가 늘어난다. 무보관을 끄는 것은 사람이 결정한다.
