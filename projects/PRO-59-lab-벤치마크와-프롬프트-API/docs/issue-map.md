# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

I01~I05의 대상 레포는 `heymoa-ai`이고, I06은 새 GitHub 저장소 `heymoa-lab`이다. I06은 다른 초안과 선행 관계가 없다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다.

```mermaid
flowchart LR
    I01["PRO-59-I01 · ai DB 프롬프트 버전과<br/>배포 등록 경로"] --> I02["PRO-59-I02 · Langfuse 제거와<br/>Grafana 버전 관측"]
    I01 --> I03["PRO-59-I03 · 실시간 lane부터 프로젝트 분석까지<br/>순차 배치 실행"]
    I03 --> I04["PRO-59-I04 · 배치 실행 채점과<br/>단계별 보고서"]
    I03 --> I05["PRO-59-I05 · 운영 회의 정제 데이터셋과<br/>기록 경계 재생"]
    I04 --> I05
    I06["PRO-59-I06 · heymoa-lab<br/>GitHub 저장소 등록"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-59-I01`](issues/PRO-59-I01-prompt-versions-api.md) | ai가 자기 DB에서 프롬프트 버전을 읽고, lab은 후보를 등록하고, 운영 활성 버전은 배포만 바꾼다 | heymoa-ai | 없음 | [APP-1082](https://linear.app/minswon/issue/APP-1082) |
| [`PRO-59-I02`](issues/PRO-59-I02-remove-langfuse-grafana-labels.md) | Langfuse 의존이 0이 되고 Grafana에서 버전별 호출·토큰을 본다 | heymoa-ai | PRO-59-I01 | [APP-1083](https://linear.app/minswon/issue/APP-1083) |
| [`PRO-59-I03`](issues/PRO-59-I03-sequential-batch-run.md) | 회의 한 벌을 운영 서비스 그대로 실시간 lane부터 프로젝트 분석까지 기다림 없이 돌린다 | heymoa-ai | PRO-59-I01 | [APP-1084](https://linear.app/minswon/issue/APP-1084) |
| [`PRO-59-I04`](issues/PRO-59-I04-batch-report.md) | lab 명령 하나로 실행·채점·보고서까지 나오고 단계별 산출과 루브릭을 읽는다 | heymoa-ai | PRO-59-I03 | [APP-1085](https://linear.app/minswon/issue/APP-1085) |
| [`PRO-59-I05`](issues/PRO-59-I05-ops-meeting-dataset.md) | 동의된 내부 운영 회의를 정제해 기록 경계와 규칙 경계로 재생한다 | heymoa-ai | PRO-59-I03, PRO-59-I04 | [APP-1086](https://linear.app/minswon/issue/APP-1086) |
| [`PRO-59-I06`](issues/PRO-59-I06-lab-github-repo.md) | lab의 환경 구성과 실행 지휘가 private GitHub 저장소에 기록되고 비밀값은 빠진다 | heymoa-lab | 없음 | [APP-1087](https://linear.app/minswon/issue/APP-1087) |

I02와 I03은 서로 기다리지 않는다. 둘 다 I01 뒤에 나란히 할 수 있다.

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-59-I02 | I01이 운영 배포 한 번 이상 안정([`rollout.md`](rollout.md) 1단계 확대 조건) |
| PRO-59-I03 | 배치에서 프로젝트 분석의 프로젝트 문맥을 무엇으로 채울지(spec) |
| PRO-59-I05 | 내부 회의를 가르는 기준과 운영 회의 데이터셋 보존 기간 |
| PRO-59-I06 | lab 인스턴스 안의 파일 목록(사람이 SSM으로 떠야 한다) |
