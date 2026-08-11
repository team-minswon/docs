# 회의 항목에 참고 전사를 붙인다

작성일 **2026-08-06** · 개정 **2026-08-06 (검토 반영)** · 상태 **구현 전** · 범위 `heymoa-ai` · `heymoa-server` · `heymoa-web` · `develop/MVP2/contracts`

이슈: [APP-391](https://linear.app/minswon/issue/APP-391) (부모) — [APP-392](https://linear.app/minswon/issue/APP-392) 계약 · [APP-393](https://linear.app/minswon/issue/APP-393) ai · [APP-394](https://linear.app/minswon/issue/APP-394) server · [APP-395](https://linear.app/minswon/issue/APP-395)·[APP-396](https://linear.app/minswon/issue/APP-396) web · [APP-397](https://linear.app/minswon/issue/APP-397) 챗봇 컨텍스트

## 왜

제품 한 줄이 "결정·변경·Action Item을 **근거와 함께** 축적"([CLAUDE.md](../../../../CLAUDE.md) §2)인데, 지금 요약 화면에는 근거가 없다. 사용자는 "AI가 이렇게 말했다"만 보고 그것이 회의에서 실제로 나온 말인지 확인할 방법이 없다. 확인하려면 전사 탭으로 옮겨 가 눈으로 훑어야 한다.

이 설계는 요약의 각 항목에 **그 항목이 나온 전사 줄**을 매단다. [원칙 2](../../../pm/1-vision/vision-and-principles.md)("모든 AI 산출물은 원문 근거와 연결된다")의 미이행([open-issues ①](../../../pm/2-product/open-issues.md))을 해소한다.

## 지금 무엇이 있나

| 구간 | 현재 |
|---|---|
| server → ai | `segments[{text, startMs, endMs}]` — **세그먼트 id가 안 간다.** DAO(`TranscriptSegmentProjection`)는 이미 갖고 있고 `AnalysisDispatchHandler`의 매핑 한 줄에서 버린다 |
| ai | 섹션 3개를 독립 LLM 호출로 병렬 생성, 각각 **자유 마크다운 문자열** |
| ai → server | `{status, overview, actionItems, insights}` 문자열 3개 |
| server | `analysis_jobs`의 TEXT 3칼럼. **읽는 곳이 둘이다** — 요약 API와 `GetInternalNoteContextService`(노트 챗봇 컨텍스트) |
| web | 진행 중이면 `TranscriptView`, **종료되면 `NoteArchive`**(중첩 탭). 둘 다 세그먼트를 최대 6개씩 **블록**으로 묶어 그린다 |

프롬프트의 정본은 **`prompts.yml`(공통 system)과 `sections.yml`(섹션별 instruction) 둘 다 레포 안**이다. 배포가 헬스체크 통과 뒤 `register_prompts.py`로 Langfuse production에 올린다 — **Langfuse UI에서 손으로 고친 것은 다음 배포에 덮인다.**

## 결정

### D1. 세 섹션 모두 item으로 구조화하고, insights를 DECISION으로 바꾼다

`kind = OVERVIEW | ACTION_ITEM | DECISION`. 개요도 핵심 포인트 3~5개 불릿이 된다.

**`insights`를 없앤다.** 그 섹션이 실제로 담던 것은 "정해진 것과 그 기준"이었고([sections.yml](../../../../../heymoa-ai/src/heymoa/infrastructure/config/sections.yml)의 지시가 이미 그렇게 적혀 있다), 경계가 모호해 모델이 액션 아이템과 혼입시켰다([APP-372](https://linear.app/minswon/issue/APP-372)). 이름을 실체에 맞추면 그 혼입을 프롬프트가 아니라 어휘로 막는다. 근거를 붙이는 이번 개편이 모양을 바꿀 유일한 기회이고 운영 전이라 마이그레이션 비용이 0이다.

`DECISION`을 넣는 것은 [prd-mvp2.md](../../../pm/2-product/prd-mvp2.md)의 비목표("결정 도메인 — Action Item이 먼저다")와 부딪혀 보이지만, 여기서 만드는 것은 **근거가 붙은 추출**뿐이고 [F8-5](../../../pm/2-product/feature-specs/06-project-memory.md)가 요구하는 번복 체인·버전·제안자/승인자는 만들지 않는다. 그 도메인은 그대로 뒤에 남는다.

**이것은 기존 판정을 뒤집는 것이다.** [03-analysis-summary.md](../../../pm/2-product/feature-specs/03-analysis-summary.md)가 "`overview`·`insights`는 항목 단위 편집의 대상이 아니다. 산문이고, 편집 요구가 관측된 적도 없다"고 적었고, [feature-value-map.md](../../../pm/2-product/feature-value-map.md)는 overview를 "유지", `actionItems`만 "변형 P0"으로 갈라 판정했다. 검토에서 세 번째 안(개요를 문단 통째 item 1개로)이 제시됐으나 **불릿을 택했다** — 개요 문장에도 근거를 달기 위해서다.

> 원장: [S-020](../../../pm/DECISIONS.md) — insights를 없애고 DECISION을 넣는다 (S-004 대체) · [S-021](../../../pm/DECISIONS.md) — 개요 불릿화.

### D2. evidence는 `transcript_segment_id`만 저장하고, 근거 0개 항목을 허용한다

인용문 스냅샷을 함께 넣는 안을 검토했다가 뺐다. 같은 문장을 두 곳에 두면 어느 쪽이 정본인지 매번 판단해야 한다. 문장은 조회 시 join으로 채운다. 이는 "구조화 레코드가 원본이고 markdown은 필요하면 렌더링해서 만든다"([06-project-memory.md](../../../pm/2-product/feature-specs/06-project-memory.md))와 같은 논리다.

**근거 0개 항목은 버리지 않고 칩 없이 남긴다. 이것은 [P-006](../../../pm/DECISIONS.md)의 예외다** — P-006과 F8-1은 "AI가 근거를 못 찾으면 항목을 만들지 않는다"고 정했다. 좋은 항목이 근거 매칭 실패만으로 사라지는 것보다 낫다고 판단했다. 대신 **드롭·미매칭 수를 로그에 남긴다**(아래 §계측). [analytics-spec.md](../../../pm/2-product/analytics-spec.md)가 "근거 실패 폐기 수를 반드시 센다"고 한 요구는 그 로그가 받는다 — DB 행이 아니다.

> 원장: [S-022](../../../pm/DECISIONS.md) — P-006의 예외.

세그먼트 삭제로 evidence가 CASCADE되는 경로는 **오늘 존재하지 않는다** — 세그먼트는 노트 삭제로만 사라지고 그때 item도 함께 사라진다. 세그먼트 개별 삭제가 생기면 그때 다시 본다.

### D3. item당 evidence는 최대 3개

프롬프트가 1~3개를 지시하고, **서버가 앞 3개만 저장한다.** 초과분은 버리고 개수를 남긴다.

DB는 `UNIQUE (meeting_item_id, position)` + `CHECK (position BETWEEN 0 AND 2)` **둘이 함께** 상한을 강제한다. 초판은 `UNIQUE (item, segment)`만 두고 "제한의 정본은 DB 제약"이라고 적었는데 **거짓이었다** — position 0인 행을 서로 다른 세그먼트로 여러 개 넣으면 전부 통과했고, 정렬도 비결정적이었다.

### D4. 근거는 항목과 같은 호출에서 나온다

섹션 노드가 `with_structured_output(..., include_raw=True)`으로 `{items: [{content, evidence: [int]}]}`를 반환한다. 항목을 만든 추론과 근거가 같은 자리에서 나오므로 **그 항목이 실제로 어디서 나왔는지**가 된다.

`include_raw=True`가 필수다. `False`면 응답이 `AIMessage`가 아니어서 `usage_metadata`·`content` 접근이 `None`/`""`이 되고, **`cache_read_tokens`가 0으로 죽어 캐시 계기판이 꺼진다**.

검토하고 버린 두 안:
- **2-pass** (텍스트 생성 후 근거 붙이기): LLM 호출이 2배, 지연이 늘고, 두 번째 패스의 근거는 사후 추정이다.
- **임베딩 검색** (`TranscriptIndexingService`로 top-k): 모델이 근거를 지어낼 수 없다는 장점이 있으나, 사후 유사도일 뿐 그 항목이 나온 근거가 아니다.

### D5. 프롬프트에는 정수 인덱스를 넣는다

전사 마크다운의 각 줄에 1부터의 정수를 붙이고(`[12] 그럼 결제 쪽부터 보죠`), 모델은 그 정수를 반환한다. ai가 인덱스 → `segmentId`로 되돌린다. 13자 TSID를 넣지 않는 이유: 토큰 낭비이고, 모델이 무의미한 13자를 정확히 복사하지 못한다.

**인덱스는 정렬·필터가 끝난 뒤의 시퀀스로 매긴다.** `Transcript.__post_init__`이 `(start_ms, end_ms)`로 재정렬하고 `usable`이 아닌 행이 빠지므로, 그 이후 순서에 붙여야 모델이 본 번호와 실제 세그먼트가 일치한다.

## 데이터 모델 (heymoa-server)

`analysis_jobs`의 `overview`·`action_items`·`insights`를 drop하고 두 테이블로 옮긴다.

```sql
CREATE TABLE meeting_items (
  id          VARCHAR(13) PRIMARY KEY,
  analysis_id VARCHAR(13) NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
  note_id     VARCHAR(13) NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  kind        VARCHAR(20) NOT NULL CHECK (kind IN ('OVERVIEW','ACTION_ITEM','DECISION')),
  position    INT         NOT NULL,
  content     TEXT        NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'PROPOSED'
                CHECK (status IN ('PROPOSED','CONFIRMED','REJECTED','DONE')),
  origin      VARCHAR(10) NOT NULL DEFAULT 'AI' CHECK (origin IN ('AI','USER')),
  created_at  TIMESTAMP(6) WITH TIME ZONE NOT NULL,
  updated_at  TIMESTAMP(6) WITH TIME ZONE NOT NULL,
  UNIQUE (analysis_id, kind, position)
);

CREATE TABLE meeting_item_evidence (
  id                    VARCHAR(13) PRIMARY KEY,
  meeting_item_id       VARCHAR(13) NOT NULL REFERENCES meeting_items(id) ON DELETE CASCADE,
  transcript_segment_id VARCHAR(13) NOT NULL REFERENCES transcript_segments(id) ON DELETE CASCADE,
  position              INT NOT NULL CHECK (position BETWEEN 0 AND 2),
  created_at  TIMESTAMP(6) WITH TIME ZONE NOT NULL,
  updated_at  TIMESTAMP(6) WITH TIME ZONE NOT NULL,
  UNIQUE (meeting_item_id, position),
  UNIQUE (meeting_item_id, transcript_segment_id)
);

CREATE INDEX idx_meeting_items_analysis ON meeting_items (analysis_id);
CREATE INDEX idx_meeting_items_note ON meeting_items (note_id);
CREATE INDEX idx_meeting_item_evidence_item ON meeting_item_evidence (meeting_item_id);
CREATE INDEX idx_meeting_item_evidence_segment ON meeting_item_evidence (transcript_segment_id);
```

- **`analysis_id`에 매단다(노트가 아니라).** 재분석하면 새 잡 아래 새 item이 생기고 옛 잡의 item은 남는다. `latest`가 가리키는 곳만 바뀐다. 이는 F3-4·F8-1의 미결 "재분석이 사용자 수정을 덮는가"에서 **(b) 통째 교체**를 고른 것이다 (원장: [S-023](../../../pm/DECISIONS.md)). 정리 정책은 두지 않는다(재분석 1회당 item ~20행 + evidence ~60행이 잔존한다는 사실만 기록해 둔다).
- **`note_id`를 함께 둔다.** 없으면 F8-3의 프로젝트 횡단 Action Item 조회가 "노트별 최신 잡" lateral join이 되고, 콜백의 세그먼트 소속 검증도 비싸진다. 지금 넣으면 칼럼 하나, 나중이면 백필이다.
- **`status`·`origin`을 선반영한다** ([S-007](../../../pm/DECISIONS.md), 구현 비용 ≈ 0). 칼럼과 기본값만 두고 로직은 만들지 않는다. F8-2(항목 확정·편집)가 바로 뒤 칸이고, PRD의 M2 확정률 지표가 `status` 없이는 측정 불가다.
- `UNIQUE (meeting_item_id, position)`이 evidence 상한과 정렬 결정성을 **둘 다** 준다(D3).
- **FK만으로는 부족하다.** FK는 그 세그먼트가 존재하는지만 보고 *이 노트의* 세그먼트인지는 안 본다. 저장 시점에 `findSegmentIdsByNoteId`(신규, 얇은 조회)로 대조해 그 밖의 것은 버린다.
- `transcript_segment_id` 인덱스는 CASCADE 삭제가 순차 스캔이 되지 않게 한다([V18](../../../../heymoa-server/src/main/resources/db/migration/V18__note_delete_cascade.sql)이 `agent_chats.note_id`에서 같은 판단을 했다).
- **엔티티에 `@OneToMany`를 만들지 않는다.** 이 저장소의 엔티티 20개에 연관 매핑이 0개이고 전부 raw id + QueryDSL projection이다. 3초 폴링이 도는 화면이라 여기서 처음 도입하면 1+N+N이 된다.

## 계약

### server → ai

`SegmentPayload`에 `segmentId`(13자 TSID)를 더한다. `AnalysisDispatchHandler`의 매핑 한 줄이다 — DAO는 이미 갖고 있다.

`language`·`participants`·`speaker`는 범위 밖이다 — [APP-173](https://linear.app/minswon/issue/APP-173)이 다루고 `speaker`는 [APP-233](https://linear.app/minswon/issue/APP-233)이 선행이다.

### ai → server (callback)

```json
{
  "status": "SUCCEEDED",
  "analysisId": "01JABCDEFGHIJ",
  "sections": [
    { "kind": "OVERVIEW", "items": [
        { "content": "결제 실패율이 3%로 올랐다", "evidence": ["01JSEGMENTA", "01JSEGMENTB"] } ]},
    { "kind": "ACTION_ITEM", "items": [] },
    { "kind": "DECISION", "items": [] }
  ]
}
```

[APP-198](https://linear.app/minswon/issue/APP-198)(섹션별 부분 발신)이 이 모양 그대로 한 섹션씩 보내면 되도록 한 선택이다. `FAILED` 본문은 그대로 둔다.

### server → web

`GET /v1/notes/{noteId}/analyses/latest`가 **콜백과 같은 모양**을 낸다.

```json
{
  "analysisId": "01JABCDEFGHIJ",
  "noteId": "01JKLMNOPQRST",
  "status": "SUCCEEDED",
  "sections": [
    { "kind": "OVERVIEW", "items": [
        { "itemId": "01JITEM00001", "content": "결제 실패율이 3%로 올랐다",
          "evidence": [ { "segmentId": "01JSEGMENTA", "text": "그럼 결제 쪽부터 보죠", "startedAtMs": 252000 } ] } ]}
  ],
  "errorCode": null, "errorMessage": null
}
```

초판은 평평한 `items` 배열이었으나 자기모순이었다 — `kind`가 VARCHAR라 문자열 정렬이 `ACTION_ITEM < DECISION < OVERVIEW`로 화면 순서와 다르고, "웹은 순서를 다시 세우지 않는다"면서 "섹션 헤딩 3개를 유지"하려면 웹이 결국 `kind`로 쪼개야 했다. 섹션 배열이 둘 다 없앤다.

- 섹션 순서는 서버가 `OVERVIEW → ACTION_ITEM → DECISION`로 고정해 내려준다.
- `evidence[].text`는 join 결과다. 저장된 사본이 아니다(D2).
- `PENDING`·`RUNNING`·`FAILED`일 때 `sections`는 빈 배열이다.
- **`@QueryProjection` 생성자 프로젝션으로는 중첩 리스트를 못 만든다.** 지금 `fetchFirst()` 하나이던 조회가 "잡 1건 + 항목⋈근거⋈세그먼트 1건"의 2쿼리가 된다.

## heymoa-ai

| 무엇 | 어떻게 |
|---|---|
| 입력 | `TranscriptSegmentIn`·`TranscriptSegment`에 `segment_id` 추가 |
| 전사 렌더 | `rendering/transcripts.markdown`이 정렬·필터 이후 시퀀스로 `[n]`을 붙이고, 인덱스 → `segment_id` 표를 함께 낸다. 표는 `AnalysisContext`에 싣는다 — `AnalysisState`에는 담을 칸이 없고 노드가 `state`와 `runtime.context`만 본다 |
| 섹션 노드 | `with_structured_output(..., include_raw=True)`. 병렬 3노드 구조 그대로. `usage_metadata`·`content`는 `raw`에서 꺼낸다 |
| 재시도 | **파싱 실패(`OutputParserException`)는 지금 `_retryable`에 안 걸린다.** 안 넣으면 스키마가 한 번 어긋날 때 섹션이 죽고 분석 전체가 실패한다(부분 성공을 안 내보내므로). 넣으면 12초 예산을 두 배 태운다 — **넣는다.** 조용한 전량 실패가 더 나쁘다 |
| 되돌리기 | 표에 없는 인덱스는 드롭하고 **개수를 WARN에 남긴다** |
| 결과 | `AnalysisState.sections`·`merge`·`_complete`가 `dict[str, str]` → item 목록으로. mypy strict라 함께 움직인다 |
| 보관 | `analysis_results.sections` JSONB 모양 변경. **`PgAnalysisArchive.get()`이 plain dict를 그대로 `AnalysisResult`에 넣는다** — 역직렬화를 명시하고, 옛 모양 행을 만나면 `None`(=새로 분석)을 돌려준다. 안 하면 워치독 재요청의 복구 경로(`_kept` → `_tell_succeeded`)가 터진다 |
| 프롬프트 | `sections.yml`의 `instruction`에서 "markdown 목록"·"`- `로 시작" 같은 모양 지시를 걷어낸다. 근거 규칙은 `prompts.yml`의 공통 system에 넣는다 |
| eval | 케이스만이 아니라 **규칙 본체**가 바뀐다 — `rules.py`가 `dict[str,str]` 전제이고 `test_quality.py`·`loading.py`·`run_analysis_eval.py`가 그것을 공유한다. 근거 채점(범위 밖 인덱스 비율, 근거 0개 비율)도 여기 들어간다 |
| 계약 검사 | **`tests/unit/presentation/test_contract.py`가 MVP1 계약을 가리킨다.** MVP2로 옮기지 않으면 낡은 계약을 대조하며 초록불이 뜬다. `ALIASES`에 새 스키마도 더한다 |

**프롬프트 캐시 프리픽스를 지켜야 한다.** 지금 세 system prompt가 바이트 단위로 동일해서 `[system][전사]`가 공유 프리픽스가 되고 캐시가 먹는다. 섹션별로 다른 문구를 system에 넣으면 프리픽스가 끊겨 **전사가 3번 풀가격**이 된다 — 오류는 안 나고 비용만 는다. 섹션마다 다른 것은 반드시 `sections.yml`의 `instruction`(맨 뒤)에 둔다.

**지연을 다시 재야 한다.** 출력 토큰이 JSON 스캐폴딩만큼 늘고, 가장 짧은 출력을 내던 `overview`가 가장 많이 늘어난다. 12초 예산(APP-367 실측 5.2초 기준)이 여전히 맞는지 구현 후 `pytest -m eval`로 확인하고, 넘으면 그 섹션만 `timeout_seconds`를 올린다.

**미확인**: `with_structured_output` × `use_responses_api=True` × `streaming=True` 조합의 동작과, 새 JSON 스키마 첫 호출의 provider측 컴파일 지연. 구현 전에 context7로 확인한다.

## heymoa-server

- `AnalysisJob.markSucceeded`가 항목 목록을 받는다. **`isTerminal()` 가드가 엔티티 밖으로 나간다** — 항목 INSERT는 리포지토리 일이라 엔티티가 못 지킨다. `PersistAnalysisResultService`가 `findByIdForUpdate`로 잡은 **같은 트랜잭션 안에서** `isTerminal()`을 확인한 뒤 INSERT한다.
  - 이 가드를 빠뜨리면 조용히 넘어가지 않는다. 중복 SUCCEEDED 콜백은 설계된 경로다(워치독 재디스패치 → ai가 보관분을 그대로 재발신). 두 번째 콜백이 `UNIQUE (analysis_id, kind, position)`에 부딪혀 **500**이 나고, ai는 실패로 보고 삼키므로 잡은 SUCCEEDED인데 항목은 반쪽만 남는다.
- 저장 시 evidence를 앞 3개로 자르고, `findSegmentIdsByNoteId`로 노트 소속을 대조해 밖의 것은 버린다. **버린 개수를 로그에 남긴다.**
- `AnalysisResultView`·`AnalysisResultResponse`를 섹션 배열로. DAO는 2쿼리가 된다.
- 새 `MeetingItemKind` enum이 응답 DTO에 나오면 `ExposedEnumContractTest`에 등록한다. 안 하면 빨개진다.
- 최신 잡이 `FAILED`면 지금은 직전 성공 요약이 화면에서 사라진다(`findLatestResultByNoteId`가 status 무관 최신을 본다). `findLatestSucceededResultByNoteId`도 이미 있다. **이 설계에서 바꾸지 않는다** — 기존 동작이고 별개 판단이다. 여기 적어 두는 것은 다음 사람이 다시 발견하지 않게 하기 위해서다.

## heymoa-web

`note-summary.tsx`의 `SummarySections`를 교체한다. 섹션 헤딩 3개는 유지하고 그 아래가 마크다운 덩어리 대신 item 리스트가 된다.

```
개요
────────────────────────────────
· 결제 실패율이 3%로 올랐다              [근거 2]
· 이번 주 안에 원인을 좁히기로 했다        [근거 1]
      │ "그럼 결제 쪽부터 보죠"      04:12
      │ "실패율이 어제부터 3%예요"    04:31
```

- **근거는 접힘이 기본.** `[근거 n]`은 `<button aria-expanded>`. 근거가 없는 item에는 칩이 없다.
- **전사 점프의 대상이 초판과 다르다.** 요약이 있는 상태 = 회의 종료 = **`NoteArchive` 경로**(중첩 탭)이지 `TranscriptView`가 아니다. 그리고 둘 다 세그먼트가 아니라 **블록**(최대 6개 묶음, `blockId` = 첫 세그먼트 id)을 그린다. `focusSegmentId`로 스크롤하려면 `segmentIds.includes()`로 블록을 찾아 그 블록에 앵커를 단다. 두 컴포넌트가 각자의 스크롤 엔진을 갖는다.
- **타임스탬프가 두 곳에서 다르다.** `evidence[].startedAtMs`는 세션별 오프셋이고 전사 화면이 보여주는 것은 세션을 이어 붙인 `timelineStartedAtMs`다. 세션이 둘 이상인 노트에서 인용 칩의 `04:12`와 전사 줄의 `04:12`가 다른 줄을 가리킨다 → **[APP-398](https://linear.app/minswon/issue/APP-398)로 분리.** 이 설계는 세션이 하나인 회의를 전제한다.
- `lib/mocks`의 분석 핸들러·db를 **먼저** 갱신한다. 그래야 server를 안 기다린다. `nullable-coverage.test.ts`가 nullable leaf마다 null·비-null을 **둘 다** 관측해야 통과하므로, 근거 있는 item과 없는 item을 목 DB에 둘 다 심는다.
- 로딩 스켈레톤 · `FAILED` · 404 분기는 그대로 둔다.
- 디자인 원본(`heymoa/design/design.pen`)의 요약 화면도 함께 고친다. 로컬 파일이라 이 저장소에는 없다.

## 계측

이 설계는 조용히 버리는 곳을 두 군데 새로 만든다. 계측이 없으면 **"모델이 인덱스를 못 맞춘 것"과 "프롬프트가 근거를 아예 안 낸 것"이 구분되지 않는다.**

| 어디 | 무엇 | 어떻게 |
|---|---|---|
| ai | 범위 밖 인덱스 드롭 수 | `analyses.py`가 버린 전사 행을 사유별로 남기는 것과 같은 형태의 WARN |
| ai | item당 근거 개수 | `observability/metrics.py`의 `_scores()`에 한 줄. `output_tokens`·`cache_hit_ratio`가 이미 그 자리에 있다 |
| server | 소속 밖 세그먼트 · 3개 초과분 드롭 수 | `PersistAnalysisResultService`의 `outcome=` 구조화 로그에 `items=`·`droppedEvidence=` 추가 |

**server에 메트릭을 새로 만들지 않는다.** 분석 경로에 `MeterRegistry`가 없고 prod actuator는 `health`만 노출한다 — 메트릭을 만들면 노출 설정 변경이 딸려온다.

## 배포

**운영 사용자가 없으므로 호환 창을 만들지 않는다.** 셋을 순서대로 올리고 그사이 분석이 실패하는 것을 감수한다.

이 판단이 없으면 안전한 순서가 존재하지 않는다는 점은 기록해 둔다:
- **ai 먼저** → 새 ai가 `segmentId`를 required로 받아 400. server의 `AnalysisDispatchHandler`는 **400만 터미널로 보므로** 워치독 재시도조차 없이 즉시 `FAILED`.
- **server 먼저** → 옛 ai가 문자열 3개를 보내고 새 콜백 DTO가 역직렬화 실패 → 콜백 유실 → 워치독 1회 재시도 후 `WATCHDOG_TIMEOUT`.

**주의: heymoa-ai는 `dev` push에 자동 배포되고 heymoa-server는 사람이 손으로 올린다**(server CI는 `workflow_dispatch`만). 계약 PR이 ai에 머지되는 순간 자동으로 나가므로 머지 순서를 사람이 통제해야 한다.

**server에는 롤백 경로가 없다.** `deploy.sh`에 헬스체크도 이전 이미지 캡처도 없고, `ddl-auto: validate`라 V23 적용 후 옛 JAR을 올리면 컨테이너가 아예 안 뜬다. 되돌릴 수 없고 앞으로만 고칠 수 있다. V23은 create와 drop을 한 파일에 넣는다 — 운영 데이터가 없다는 전제 위에서만 성립한다.

**heymoa-ai의 옛 칼럼 문제는 [APP-316](https://linear.app/minswon/issue/APP-316)보다 싼 길이 있다.** 문제의 전부는 `0002`가 세 칼럼을 `NOT NULL` + default 없이 만들어 생략 INSERT가 불가능하다는 것이다. `ALTER COLUMN overview SET DEFAULT ''` 세 줄이면 순수 추가이고 롤백 안전이며, 다음 배포에서 이중 쓰기 제거와 모양 변경을 같이 올려도 되살아난 옛 앱이 계속 돈다. drop은 아무 때나. **3배포 → 2배포.**

**heymoa-web의 배포 방법은 확인하지 못했다** — 워크플로 파일이 없고 문서에도 언급이 없다.

## 함께 볼 이슈

| 이슈 | 관계 |
|---|---|
| [APP-397](https://linear.app/minswon/issue/APP-397) | **노트 챗봇 컨텍스트.** `GetInternalNoteContextService`가 세 칼럼을 읽어 챗봇 프롬프트의 `## 요약`을 만든다. drop하면 챗봇이 요약을 잃는다 — ai 쪽 필드 기본값이 `""`라 예외도 안 난다 |
| [APP-398](https://linear.app/minswon/issue/APP-398) | 다중 전사 세션의 `startedAtMs`가 0부터 다시 시작해 표시가 어긋나고, ai의 전역 정렬과 server의 세션순 정렬이 갈린다 |
| [APP-316](https://linear.app/minswon/issue/APP-316) | ai 옛 칼럼 drop. 위 §배포의 더 싼 길을 검토할 것 |
| [APP-197](https://linear.app/minswon/issue/APP-197) · [APP-198](https://linear.app/minswon/issue/APP-198) | 섹션별 부분 callback. 콜백 모양이 그 확장을 막지 않게 잡았다 |
| [APP-173](https://linear.app/minswon/issue/APP-173) · [APP-233](https://linear.app/minswon/issue/APP-233) | 같은 `SegmentPayload`를 건드린다 |
| [APP-334](https://linear.app/minswon/issue/APP-334) | 노트 삭제 시 ai 잔여물. **이 설계가 더하는 것은 크기가 아니라 참조다** — `analysis_results.sections`가 server의 segment id를 FK 없이 가리키게 되고, 노트가 지워지면 dangling id가 남는다 |
| [APP-292](https://linear.app/minswon/issue/APP-292) | `prompts.yml`과 Langfuse production이 갈려도 아무도 모른다 |

## 성공 기준

- [ ] 회의를 종료하면 요약 탭의 세 섹션이 항목 리스트로 나오고, 근거가 있는 항목에 `[근거 n]` 칩이 붙는다
- [ ] 칩을 누르면 인용이 펼쳐지고, 인용을 누르면 전사(아카이브)의 그 줄로 이동한다
- [ ] 항목 하나의 evidence가 3개를 넘지 않는다 — **DB가 강제한다**
- [ ] 존재하지 않거나 다른 노트에 속한 세그먼트를 가리키는 evidence가 저장되지 않는다
- [ ] 같은 SUCCEEDED 콜백이 두 번 와도 항목이 중복되지 않고 500이 나지 않는다
- [ ] 노트를 지우면 `meeting_items`·`meeting_item_evidence`가 함께 사라진다
- [ ] **eval에 근거 채점이 있다** — 범위 밖 인덱스 비율과 근거 0개 항목 비율에 임계값이 걸린다. 참조 무결성만으로는 "그 줄이 실제로 그 항목의 출처인가"를 검증하지 못한다
- [ ] 새 모양으로 섹션 지연을 다시 재고 12초 예산 안에 드는 것을 확인했다
