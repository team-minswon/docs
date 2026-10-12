# ai 일반 DB 풀을 SQLAlchemy 기본값으로 되돌린다

갱신: 2026-10-07

> ai의 일반 DB 풀을 `pool_size 4 + max_overflow 12`(최대 16)에서 SQLAlchemy 기본값 `pool_size 5 + max_overflow 10`(최대 15)으로 되돌렸다. 시험에서 연결은 최대 8만 쓰였고 풀 대기가 0이라 16으로 키울 근거가 없었다.

- 이슈: APP-849
- PR: heymoa-ai#240 (`9f63a293`, 2026-10-03)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 관련: APP-845(채팅 입장 상한 40→12 · 기능별 연결 몫 상한 제거 · 분석 큐 일꾼, ai#238 `7e88aa35`) · APP-862(DB 접근 계층 재구성, ai#246 `d678b735`)
- 구현 레포 기록: ai 레포 `docs/issues/APP-849-db-pool-default/plan.md`

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

## 왜

APP-845가 일반 풀을 `pool_size 4 + max_overflow 12`(최대 16)로 직접 정했다. 그 시험에서 연결은 최대 8만 쓰였고 풀 대기가 0이라 16으로 키울 근거가 없었다. 사용자 지시로 SQLAlchemy 기본값 5 + 10(최대 15)으로 둔다. 우선순위는 지정하지 않았다.

## 바꾼 것

- `heymoa.yml`과 `infra/policies/pair.yml`의 `database.pool_size`를 5, `max_overflow`를 10으로 했다. 일반 풀 최대 15에 checkpoint 풀 2를 더한 17이 태스크당 예산 20 안이다.
- 같은 PR이 ai 레포 `docs/design/serving.md`의 풀 숫자를 맞추고 계획 문서 `plan.md`를 더했다. 시험 파일은 바뀌지 않았다. 계획이 정한 판정은 정책 시험과 태스크당 예산 안인지 확인이다.
- 범위 밖: checkpoint 풀, 채팅 입장 상한, 분석 일꾼 수.

## 그 뒤

APP-862(2026-10-04)가 async 엔진과 checkpoint 전용 풀을 지우고 모든 DB 접근을 동기 SQLAlchemy 엔진 하나로 모으면서 정책 파일의 `database:` 절(`pool_size`·`max_overflow`·`max_connections_per_task` 포함)을 걷었다. 일반 풀 값은 같은 SQLAlchemy 기본값(5 + 10 = 15)이고 checkpoint도 이 풀을 쓴다. 태스크가 둘이라 AI 몫은 2 × 15 = 30이다(ai 레포 `docs/design/serving.md`).

## 운영 반영

이슈와 댓글에는 배포 기록이 없다. 운영에 언제 나갔는지는 미확인이다.
