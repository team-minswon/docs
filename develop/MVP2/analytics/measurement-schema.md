# 계측 스키마와 조회 — 구현

작성: 2026-08-01 · 단계: MVP 2 · **제품 판단의 정본은 [pm/2-product/analytics-spec.md](../../../pm/2-product/analytics-spec.md)**

> **이 문서는 구현이다.** 무엇을 왜 측정하는지, 지표의 정의와 개인정보 원칙은 pm/에 있다. 여기는 그것을 코드로 옮기는 계약만 담는다. 둘이 어긋나면 **pm/이 정본**이다.

## 1. 테이블

```sql
CREATE TABLE analytics_event (
  id           BIGSERIAL PRIMARY KEY,
  event_name   TEXT        NOT NULL,
  occurred_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id      TEXT,                    -- 해시된 사용자 식별자
  workspace_id TEXT,
  project_id   TEXT,
  note_id      TEXT,
  session_id   TEXT,                    -- 브라우저 세션 (클릭 수·소요 시간 계산용)
  properties   JSONB       NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX ON analytics_event (event_name, occurred_at);
CREATE INDEX ON analytics_event (workspace_id, occurred_at);
CREATE INDEX ON analytics_event (note_id);
```

**append-only.** UPDATE·DELETE 없음. **유일한 예외는 사용자 삭제 요청** — 노트 삭제 시 해당 `note_id` 이벤트 삭제 (제품 원칙, pm/ 참조).

## 2. 이벤트 계약

| event_name | 발생 지점 | properties | 소유 |
|---|---|---|---|
| `user.signed_up` | 최초 가입 완료 | `{channel:"C1"\|"C2"\|"C3"\|"C4"\|"direct"}` | server |
| `workspace.created` | 워크스페이스 생성 | `{}` | server |
| `meeting.started` | 녹음 시작 | `{}` | server |
| `meeting.ended` | 회의 종료 | `{durationSec:int}` | server |
| `action_item.proposed` | 분석 완료 콜백 | `{count:int, withAssignee:int, withDueDate:int}` | server |
| `action_item.evidence_failed` | 근거 매칭 실패로 폐기 | `{count:int}` | agent→server |
| `action_item.edited` | 항목 수정 | `{field:string}` | server |
| `action_item.rejected` | 항목 기각 | `{}` | server |
| `action_item.confirmed` | 항목 확정 | `{bulk:boolean}` | server |
| `action_item.done` | 완료 표시 | `{}` | server |
| `project_action_list.viewed` | 프로젝트 목록 조회 | `{itemCount:int}` | web |
| `evidence.clicked` | 근거 링크 클릭 | `{}` | web |
| `summary.tab_viewed` | 요약 탭 조회 | `{tab:"overview"\|"actionItems"\|"insights"}` | web |
| `note.deleted` | 노트 삭제 | `{}` | server |
| `error.occurred` | 오류 | `{code:string, surface:string}` | web·server |

**적재 규칙**

- 이벤트 적재 실패가 **기능 흐름을 막지 않는다.** try-catch로 삼키고 애플리케이션 로그에만 남긴다
- `properties`에 **발화 내용·요약 본문·사용자 입력 텍스트를 넣지 않는다** (제품 원칙)
- `session_id`는 web이 발급해 server 요청 헤더로 전파

## 3. 조회 SQL

지표 정의(분모·기간 규칙)는 [pm/1-vision/success-metrics.md](../../../pm/1-vision/success-metrics.md)를 따른다.

### Q1. 확정률·수정률·기각률

```sql
WITH proposed AS (
  SELECT note_id, (properties->>'count')::int AS n
  FROM analytics_event WHERE event_name = 'action_item.proposed'
),
acted AS (
  SELECT note_id,
         count(*) FILTER (WHERE event_name = 'action_item.confirmed') AS confirmed,
         count(*) FILTER (WHERE event_name = 'action_item.edited')    AS edited,
         count(*) FILTER (WHERE event_name = 'action_item.rejected')  AS rejected
  FROM analytics_event
  WHERE event_name IN ('action_item.confirmed','action_item.edited','action_item.rejected')
  GROUP BY note_id
)
SELECT sum(p.n)                                        AS 제안,
       sum(a.confirmed)                                AS 확정,
       round(100.0 * sum(a.confirmed) / sum(p.n), 1)   AS "확정률%",
       round(100.0 * sum(a.edited)    / sum(p.n), 1)   AS "수정률%",
       round(100.0 * sum(a.rejected)  / sum(p.n), 1)   AS "기각률%"
FROM proposed p LEFT JOIN acted a USING (note_id);
```

### Q2. 2회차 재열람률

**분모는 "회의를 기록한 프로젝트"다.** 전체 사용자로 잡으면 숫자가 뭉개진다.

```sql
WITH last_meeting AS (
  SELECT project_id, max(occurred_at) AS ended_at
  FROM analytics_event WHERE event_name = 'meeting.ended'
  GROUP BY project_id
),
revisit AS (
  SELECT DISTINCT v.project_id
  FROM analytics_event v
  JOIN last_meeting m USING (project_id)
  WHERE v.event_name = 'project_action_list.viewed'
    AND (v.occurred_at AT TIME ZONE 'Asia/Seoul')::date
      > (m.ended_at   AT TIME ZONE 'Asia/Seoul')::date
)
SELECT (SELECT count(*) FROM last_meeting)                                  AS "회의한 프로젝트",
       (SELECT count(*) FROM revisit)                                       AS "재열람 프로젝트",
       round(100.0 * (SELECT count(*) FROM revisit)
                   / nullif((SELECT count(*) FROM last_meeting),0), 1)      AS "재열람률%";
```

### Q3. 확인 부담

```sql
WITH span AS (
  SELECT note_id,
         min(occurred_at) FILTER (WHERE event_name='action_item.proposed')  AS t0,
         max(occurred_at) FILTER (WHERE event_name='action_item.confirmed') AS t1,
         count(*) FILTER (WHERE event_name IN
           ('action_item.edited','action_item.rejected','action_item.confirmed')) AS actions,
         bool_or(event_name='action_item.confirmed'
                 AND (properties->>'bulk')::boolean) AS used_bulk
  FROM analytics_event GROUP BY note_id
)
SELECT count(*) FILTER (WHERE t1 IS NOT NULL)                       AS "확정한 회의",
       round(avg(extract(epoch FROM (t1-t0))/60)::numeric, 1)       AS "확정까지 평균(분)",
       round(avg(actions)::numeric, 1)                              AS "평균 조작 수",
       count(*) FILTER (WHERE used_bulk)                            AS "일괄확정 사용"
FROM span WHERE t1 IS NOT NULL;
```

## 4. 구현 체크리스트

- [ ] 마이그레이션 — 테이블 + 인덱스 3개
- [ ] server: 적재 헬퍼 (예외를 던지지 않음)
- [ ] web: `session_id` 발급·헤더 전파
- [ ] **가입 채널 전달 경로** (유입 링크 파라미터 → `user.signed_up.channel`)
- [ ] 이벤트 **15종** 호출 지점 배치
- [ ] Q1~Q4를 `heymoa-server` 저장소에 커밋
- [ ] 노트 삭제 시 이벤트 연쇄 삭제 경로

**추정 3 사람·일** — 테이블·헬퍼 0.5 · 호출 지점 1.5 · SQL·검증 1

⚠️ **채널 전달 경로가 설계돼 있는지 확인하지 못했다.** 유입 링크에 파라미터를 붙이는 경로가 없으면 이벤트를 추가해도 값이 `direct`로만 채워진다.

### Q4. 온보딩 퍼널 (L8) · 채널별 확보 (L7)

**분모가 "가입"이다.** [market-metrics §2.4](../../../pm/5-research/market-metrics-for-certification.md)의 L8·L7이 이 SQL을 쓴다.

```sql
WITH signed AS (
  SELECT user_id, properties->>'channel' AS channel
  FROM analytics_event WHERE event_name = 'user.signed_up'
),
reached AS (
  SELECT DISTINCT user_id FROM analytics_event WHERE event_name = 'meeting.started'
)
SELECT s.channel,
       count(*)                                                   AS "가입",
       count(*) FILTER (WHERE r.user_id IS NOT NULL)              AS "첫 회의 도달",
       round(100.0 * count(*) FILTER (WHERE r.user_id IS NOT NULL)
                   / nullif(count(*),0), 1)                       AS "도달률%"
FROM signed s LEFT JOIN reached r USING (user_id)
GROUP BY s.channel ORDER BY 2 DESC;
```

채널별 CAC는 이 결과의 "첫 회의 도달" 수로 채널 지출을 나눈다 (지출은 저장소 밖 — [user-acquisition-plan](../../../pm/6-sprints/user-acquisition-plan.md) §5 배분표).

## 5. 하지 않는 것

대시보드 · 실시간 집계 · 퍼널/코호트 도구 · A/B 인프라 · **이벤트 15종 초과**.
확장 트리거: 워크스페이스 500개 초과 또는 일 10만 이벤트 초과 시 전용 도구 검토.

> **2026-08-04 — 상한을 13→15로 올렸다** ([S-018](../../../pm/DECISIONS.md)). `user.signed_up`·`workspace.created`가 없으면 **L8의 분모를 만들 수 없어** 심사 질문 "실사용자 500명의 정의는?"에 답할 수단이 사라진다. 계측 구현 전이라 추가 비용은 거의 0이지만, **구현 후에는 소급 데이터를 만들 수 없다** ([open-issues ⑦](../../../pm/2-product/open-issues.md)).
