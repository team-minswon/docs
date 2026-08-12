# PRO-6 에이전트 하네스 구축

> **무엇을 바꾸는가**: 에이전트 작업 절차가 매번 다르다 → 규칙·게이트로 굳혀 hook이 강제한다

- 닿는 곳: ai · server · web
- 계약 변경: 없음
- 관련 ADR: 없음

## 왜 지금

web과 server는 에이전트 지식을 `AGENTS.md` 한 파일에만 담아왔다. web 145줄, server 114줄이다. 그 안에 항상 걸려야 하는 컨벤션, 특정 작업에서만 필요한 절차, 리뷰 지침 셋이 섞여 있다. 그래서 매 세션 전부 로드되고 절차는 "읽으면 좋은 문서"로 남는다.
말로만 금지된 것(`middleware.ts` 생성, 생성 파일 편집)은 강제되지 않는다.
이 레포는 거의 전적으로 에이전트가 코드를 쓴다. 틀린 사실 한 줄이 매 세션 로드되어 다음 에이전트를 계속 틀리게 만드는데, v001을 나흘 뒤 실측하니 그 위험이 실현돼 있었다.
`work`가 Todo 이슈를 고른 뒤 선점 없이 최대 1시간짜리 워커를 띄운다. 두 run이 겹치면 같은 이슈에 worktree와 세션, PR이 두 벌 생긴다.

## 시나리오

개발자가 이슈 하나를 `work`에 넘기면 워커가 브랜치를 따고 구현해 PR을 올린다.
commit 직전에 리뷰 skill이 심각도별 리포트를 내고 Critical·High를 고쳐야 커밋이 나간다.
v004에서는 직군마다 wezterm pane이 하나씩 떠서 도는 것을 보면서 멈추거나 손으로 이어받을 수 있다.

## 흐름

드라이버(`drive/run.sh`)가 wezterm에 pane을 띄워 직군 세션 하나를 시작한다.
pane은 `.harness/runs/…`의 `report.md`·`status`에 쓰고 드라이버는 화면을 긁지 않고 그 파일만 폴링한다.
끝나면 드라이버가 `cli kill-pane`으로 정리한다.
적대적 리뷰는 `codex review` CLI가 맡는다. 다른 프로세스이고 다른 모델이라 그것만으로 다른 눈이 된다.

## 하는 것

- `AGENTS.md`를 CLAUDE.md, rules, skills, AGENTS.md로 성격에 따라 나누고, 하네스를 버전 디렉터리 + 심링크로 관리 (APP-200, APP-201)
- 경로로 판정 가능한 금지를 hook으로 막는다 — web의 `middleware.ts` 차단, `block-harness-edits.sh` (APP-200, APP-168)
- 브랜치·커밋·PR 규약을 조직 표준으로 수렴하고 검사를 로컬 hook으로 앞당긴다(APP-139, APP-140). 그 hook이 통합 브랜치와 원장 커밋을 막던 문제를 고친다 (APP-178)
- skill 확충 — commit 전 리뷰와 merge 전 아티팩트(APP-135), 이슈 생성 절차(APP-141), `completion-gate`·`decomposing-issues`·`diagnosing-bugs`(APP-168)
- 자기개선 루프의 바깥 루프와 전문가 로스터, `work` 루프의 이슈 선점 (APP-151, APP-167, APP-165)
- 버전 승격 — 실측 감사로 문서의 틀린 사실을 정정한 v002(APP-305), planning 게이트와 subagent 모듈화의 v004(APP-322~APP-325)
- 걷어내기 — 관측 귀속을 먼저 고치고, 워크플로 8개를 셋으로·직군 17개를 셋으로 접는다 (APP-326)

## 안 하는 것

- heymoa-ai의 skill과 rule, agent를 web·server로 이식하는 것, 무인 워커 루프와 orchestrator, 로스터를 web·server에 두는 것, `docs/superpowers/specs|plans/` 경로 통일과 server의 ArchUnit 강제 — 옮기면 마이그레이션만 생긴다 (APP-200)
- 새 버전 폴더(v005)를 자르는 것 — v002·v003을 나란히 돌린 적이 없어 폴더의 값인 비교가 안 생겼다. "구조가 바뀌면 새 버전" 규칙 자체를 같이 걷었다 (APP-326)
- `/clear` 후 재실행으로 러너를 대체하는 것, 단일 에이전트가 `work` 전체를 하는 것 (APP-326)
- 계획형 배치 이슈 생성 — `creating-issues`는 반응형 하나만 다룬다 (APP-141). `commit-msg` hook과 CI `convention` 잡도 손대지 않았다 (APP-178)
- Canceled·Duplicate — 문서 존댓말 재작성(APP-138), 하네스 규칙 위반 코드 정리 중복(APP-309), 직군 세션에 이슈 본문이 안 실리는 차단(APP-345)
- 뒤로 미룬 것 — merge 판정 결과 줄 재서술(APP-169), 같은 머신 동시 실행 파일 락(APP-177), 코드 주석 문체 규약 정정(APP-232), 빈 실행 브랜치 기준 되감기(APP-389), 이슈 삭제의 정식 자리(APP-390)

## 다 됐다고 판단하는 기준

- 심링크 넷이 현재 하네스 버전을 가리키고 세션 로드 로그에 rule·skill·agent 오류가 없다.
- `AGENTS.md`에 리뷰 지침만 남고 컨벤션이 새 자리로 옮겨졌으며 내용 유실이 0이다.
- hook이 실제로 막는다. 금지 경로 쓰기 시도가 차단되고 워커 cwd에서 하네스 경로 payload가 exit 2를 낸다.
- 새로 적은 사실마다 재현 명령이 붙고 결과가 문서와 일치하며, 이슈당 출력 토큰이 목표(≤220,000) 아래로 내려온다.

## 이슈

- APP-41
- APP-135
- APP-139
- APP-140
- APP-141
- APP-151
- APP-158
- APP-163
- APP-165
- APP-167
- APP-168
- APP-178
- APP-200
- APP-201
- APP-305
- APP-307
- APP-323
- APP-324
- APP-325
- APP-326
- APP-349
