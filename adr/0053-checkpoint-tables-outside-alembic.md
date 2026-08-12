- 날짜: 2026-07-22 (근거: 최초 커밋 날짜)
- 상태: 유효
- 영역: ai
- 관련 이슈: APP-76

## 요약

LangGraph checkpoint 테이블을 Alembic으로 감싸지 않는다. `include_object`가 `checkpoint*`를 배제하고, 그 테이블들은 배포 파이프라인의 별도 스텝에서 `checkpointer.setup()`으로 만든다. LangGraph가 `checkpoint_migrations`로 자기 스키마를 이미 관리하는데 우리 Alembic도 같은 database를 보므로, 두 시스템이 같은 테이블을 건드리면 충돌한다.

## 맥락

`checkpoints`·`checkpoint_blobs`·`checkpoint_writes`는 LangGraph가 자기 마이그레이션(`checkpoint_migrations`)으로 관리한다. 우리 Alembic도 같은 database를 보므로 `--autogenerate`에게 이 테이블들은 모델에 없는데 DB에 있는 것, 즉 `DROP TABLE` 후보로 보인다. 스키마 정의를 우리가 가져올 수는 없다. LangGraph 버전이 그 모양을 정한다.

## 결정

- checkpoint 테이블을 Alembic 관리 대상에서 뺀다. 두 시스템이 같은 테이블을 건드리면
  충돌한다.
- `migrations/env.py`의 `include_object`가 `checkpoint*`를 배제해 `--autogenerate`가
  `DROP TABLE`을 제안하지 않게 한다.
- 이 테이블들은 배포 파이프라인의 별도 스텝에서 `checkpointer.setup()`으로 만든다.

## 대안

- Alembic으로 함께 관리한다 — LangGraph 버전이 스키마를 바꾸면 우리 마이그레이션과 충돌한다.

## 감수한 것

- 배포에 스텝이 하나 늘었고, 그 스텝이 빠지면 checkpoint 테이블이 없는 채로 앱이 뜬다. 마이그레이션 한 곳만 보면 스키마 전체를 알 수 없다.
- checkpoint 스키마의 변경 시점을 우리가 통제하지 못한다. LangGraph를 올리면 `setup()`이 무엇을 바꾸는지는 그쪽 릴리스 노트를 읽어야 안다.
- 배제 규칙이 `checkpoint*` 접두 매칭이라 우리가 그 접두로 시작하는 테이블을 만들면 조용히 Alembic 밖으로 빠진다.

## 이후

스키마 소유자가 도구별로 갈렸고, autogenerate가 남의 테이블을 지우자고 하는 사고를 구조로 막았다. 분석 그래프에는 checkpointer가 없어서(한 번 돌고 끝나는 실행) 이 테이블들은 멀티턴 agent 채팅에만 붙는다.
