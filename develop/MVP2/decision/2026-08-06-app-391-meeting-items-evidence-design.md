# 요약·액션 아이템·인사이트에 참고 전사를 붙인다

작성일 **2026-08-06** · 상태 **구현 전** · 범위 `heymoa-ai` · `heymoa-server` · `heymoa-web` · `develop/MVP2/contracts`

이슈: [APP-391](https://linear.app/minswon/issue/APP-391) (부모) — [APP-392](https://linear.app/minswon/issue/APP-392) 계약 · [APP-393](https://linear.app/minswon/issue/APP-393) ai · [APP-394](https://linear.app/minswon/issue/APP-394) server · [APP-395](https://linear.app/minswon/issue/APP-395)·[APP-396](https://linear.app/minswon/issue/APP-396) web

## 왜

제품 한 줄이 "결정·변경·Action Item을 **근거와 함께** 축적"([CLAUDE.md](../../CLAUDE.md) §2)인데, 지금 요약 화면에는 근거가 없다. 사용자는 "AI가 이렇게 말했다"만 보고 그것이 회의에서 실제로 나온 말인지 확인할 방법이 없다. 확인하려면 전사 탭으로 옮겨 가 눈으로 훑어야 한다.

이 설계는 요약의 각 항목에 **그 항목이 나온 전사 줄**을 매단다.

## 지금 무엇이 있나

| 구간 | 현재 |
|---|---|
| server → ai | `segments[{text, startMs, endMs}]` — **세그먼트 id가 안 간다** |
| ai | 섹션 3개(`overview`·`action_items`·`insights`)를 독립 LLM 호출로 병렬 생성, 각각 **자유 마크다운 문자열**. 프롬프트는 Langfuse |
| ai → server | `{status, overview, actionItems, insights}` 문자열 3개 |
| server | `analysis_jobs`의 TEXT 3칼럼 |
| web | `note-summary.tsx`가 마크다운 3덩이를 위→아래로 렌더 |

전사 세그먼트는 `transcript_segments`에 TSID로 이미 존재하고, web 전사 탭도 `segmentId` 단위로 행을 그린다. **근거가 가리킬 대상은 이미 있다.** 없는 것은 그 id를 AI까지 왕복시키는 길과, AI 출력의 구조다.

## 결정

### D1. 세 섹션 모두 item으로 구조화한다

`kind = OVERVIEW | ACTION_ITEM | INSIGHT`. 개요도 핵심 포인트 3~5개 불릿이 된다.

개요만 문단으로 남기는 안을 검토했으나, 그러면 저장·응답·렌더가 두 가지 모양으로 갈리고 개요에는 근거를 못 붙인다. 지금의 "끝까지 읽는 글" 형태 개요는 사라진다 — 그 대가로 세 섹션이 한 종류의 테이블·API·컴포넌트로 끝난다.

### D2. evidence는 `transcript_segment_id`만 저장한다

인용문 스냅샷을 함께 넣는 안을 검토했다가 뺐다. 같은 문장을 두 곳에 두면 어느 쪽이 정본인지 매번 판단해야 한다. 문장은 조회 시 join으로 채운다.

세그먼트가 사라지면 evidence 행도 CASCADE로 사라지고, item은 **근거 0개**로 남는다 — 빈 인용 칸이 아니라 칩이 없는 상태다.

### D3. item당 evidence는 최대 3개

프롬프트가 1~3개를 지시하고, **서버가 앞 3개만 저장한다.** 초과분은 조용히 버린다. 제한의 정본은 DB 제약(`position BETWEEN 0 AND 2`) 한 곳이다 — ai 쪽에서도 자르면 두 곳이 갈릴 수 있다.

무제한으로 두면 모델이 관련 약한 줄까지 채우고 페이로드·UI가 예측 불가능해진다.

### D4. 근거는 항목과 같은 호출에서 나온다

섹션 노드가 `with_structured_output`으로 `{items: [{content, evidence: [int]}]}`를 반환한다. 항목을 만든 추론과 근거가 같은 자리에서 나오므로 **그 항목이 실제로 어디서 나왔는지**가 된다.

검토하고 버린 두 안:
- **2-pass** (텍스트 생성 후 근거 붙이기): LLM 호출이 2배, 분석 지연이 늘고, 두 번째 패스의 근거는 사후 추정이다.
- **임베딩 검색** (`TranscriptIndexingService`로 top-k): 모델이 근거를 지어낼 수 없다는 장점이 있으나, 사후 유사도일 뿐 그 항목이 나온 근거가 아니다.

### D5. 프롬프트에는 정수 인덱스를 넣는다

전사 마크다운의 각 줄에 1부터의 정수를 붙이고(`[12] 그럼 결제 쪽부터 보죠`), 모델은 그 정수를 반환한다. ai가 인덱스 → `segmentId`로 되돌린다.

13자 TSID를 프롬프트에 넣지 않는 이유: 토큰 낭비이고, 모델이 무의미한 13자를 정확히 복사하지 못한다. **범위 밖 인덱스는 ai가 드롭한다.**

## 데이터 모델 (heymoa-server)

`analysis_jobs`의 `overview`·`action_items`·`insights`를 drop하고 두 테이블로 옮긴다.

```sql
CREATE TABLE meeting_items (
  id          VARCHAR(13) PRIMARY KEY,
  analysis_id VARCHAR(13) NOT NULL REFERENCES analysis_jobs(id) ON DELETE CASCADE,
  kind        VARCHAR(20) NOT NULL CHECK (kind IN ('OVERVIEW','ACTION_ITEM','INSIGHT')),
  position    INT         NOT NULL,
  content     TEXT        NOT NULL,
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
  UNIQUE (meeting_item_id, transcript_segment_id)
);

CREATE INDEX idx_meeting_items_analysis ON meeting_items (analysis_id);
CREATE INDEX idx_meeting_item_evidence_item ON meeting_item_evidence (meeting_item_id);
CREATE INDEX idx_meeting_item_evidence_segment ON meeting_item_evidence (transcript_segment_id);
```

- **노트가 아니라 잡에 매단다.** 재분석하면 새 잡 아래 새 item이 생기고 옛 잡의 item은 남는다. `latest`가 가리키는 곳만 바뀐다.
- `UNIQUE (meeting_item_id, transcript_segment_id)`가 같은 줄을 두 번 대는 것을 막는다.
- `transcript_segment_id` 인덱스는 CASCADE 삭제가 순차 스캔이 되지 않게 한다([V18](../../../heymoa-server/src/main/resources/db/migration/V18__note_delete_cascade.sql)이 `agent_chats.note_id`에서 같은 판단을 했다).
- **FK만으로는 부족하다.** FK는 그 세그먼트가 존재하는지만 보고 *이 노트의* 세그먼트인지는 안 본다. 콜백을 저장할 때 서버가 해당 노트의 세그먼트 id 집합과 대조해 그 밖의 것은 버린다. 남의 회의 문장이 근거로 붙는 것을 DB가 막아주지 않는다.
- 노트 삭제는 `notes → analysis_jobs → meeting_items → meeting_item_evidence`로 이미 이어진다.

## 계약

### server → ai

`SegmentPayload`에 `segmentId`(13자 TSID, **required**)를 더한다.

`language`·`participants`·`speaker`는 이 설계의 범위가 아니다 — [APP-173](https://linear.app/minswon/issue/APP-173)이 별도로 다루고, `speaker`는 [APP-233](https://linear.app/minswon/issue/APP-233)(STT 화자 분리)이 선행이다.

### ai → server (callback)

섹션 배열로 보낸다. [APP-198](https://linear.app/minswon/issue/APP-198)(섹션별 부분 발신)이 이 모양 그대로 한 섹션씩 보내면 되도록 한 선택이다.

```json
{
  "status": "SUCCEEDED",
  "analysisId": "01JABCDEFGHIJ",
  "sections": [
    {
      "kind": "OVERVIEW",
      "items": [
        { "content": "결제 실패율이 3%로 올랐다", "evidence": ["01JSEGMENTA", "01JSEGMENTB"] }
      ]
    },
    { "kind": "ACTION_ITEM", "items": [] },
    { "kind": "INSIGHT", "items": [] }
  ]
}
```

`FAILED` 콜백은 그대로 둔다.

### server → web

`GET /v1/notes/{noteId}/analyses/latest`의 `overview`·`actionItems`·`insights` 세 문자열을 `items` 배열로 교체한다.

```json
{
  "analysisId": "01JABCDEFGHIJ",
  "noteId": "01JKLMNOPQRST",
  "status": "SUCCEEDED",
  "items": [
    {
      "itemId": "01JITEM00001",
      "kind": "OVERVIEW",
      "content": "결제 실패율이 3%로 올랐다",
      "evidence": [
        { "segmentId": "01JSEGMENTA", "text": "그럼 결제 쪽부터 보죠", "startedAtMs": 252000 }
      ]
    }
  ],
  "errorCode": null,
  "errorMessage": null
}
```

- `items`는 `kind` → `position` 순으로 정렬한 **평평한 배열**이다. 콜백이 섹션으로 묶여 오는 것과 모양이 다른데, 그쪽은 부분 발신 단위가 섹션이라서고 이쪽은 화면이 한 번에 다 그리기 때문이다. 웹은 순서를 다시 세우지 않는다.
- `evidence[].text`는 join 결과다. 저장된 사본이 아니다(D2).
- `PENDING`·`RUNNING`·`FAILED`일 때 `items`는 빈 배열이다.

## heymoa-ai

| 무엇 | 어떻게 |
|---|---|
| 입력 | `TranscriptSegmentIn`·`TranscriptSegment`에 `segment_id` 추가. 못 쓰는 행 판정(`discard_reason`)은 그대로 |
| 전사 렌더 | `rendering/transcripts.markdown`이 각 줄 앞에 1부터의 인덱스를 붙인다. 인덱스 → `segment_id` 표를 함께 만든다 |
| 섹션 노드 | `with_structured_output`으로 `{items: [{content, evidence: [int]}]}`. 병렬 3노드 구조는 그대로 |
| 되돌리기 | 인덱스를 `segment_id`로 바꾼다. 표에 없는 인덱스는 드롭 |
| 결과 | `AnalysisResult.sections`가 `Mapping[str, str]` → `Mapping[str, tuple[Item, ...]]` |
| 보관 | `analysis_results.sections` JSONB의 **모양**이 바뀐다 |

`_complete`(섹션 누락 검사)는 그대로 유효하다. 섹션 키가 있고 `items`가 빈 배열인 것은 "적을 것이 없었다"이고, 키 자체가 없는 것은 여전히 실패다.

**프롬프트 3개는 Langfuse에서 개정해야 한다 — 코드 밖 작업이다.** eval 골든셋도 새 모양으로 갱신한다.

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

- **근거는 접힘이 기본이다.** `[근거 n]`은 `<button aria-expanded>`이고, 누르면 아래로 인용 블록이 펼쳐진다. 근거가 없는 item에는 칩이 없다.
- 인용 줄을 누르면 **전사 탭으로 전환 + 해당 세그먼트로 스크롤 + 잠깐 하이라이트**. `note-panel`이 탭 상태를 들고 있고 `transcript-view`가 이미 `segmentId`로 행을 그리므로, `focusSegmentId` prop 하나를 내려보내면 된다.
- 로딩 스켈레톤 · `FAILED` · 404(분석 없음) 분기는 그대로 둔다. 스켈레톤의 섹션 이름 셋도 그대로다.
- 디자인 원본(`heymoa/design/design.pen`)의 요약 화면도 함께 고친다. 로컬 파일이라 이 저장소에는 없다.

## 마이그레이션

**운영 전이므로 기존 분석 결과는 버린다.** `V23`에서 3칼럼 drop과 두 테이블 create를 같이 한다. 기존 잡의 요약은 사라지고, 사용자는 화면의 "다시 분석"으로 복구한다.

heymoa-ai는 순서가 있다:

1. [APP-316](https://linear.app/minswon/issue/APP-316) — 옛 칼럼 3개 drop과 이중 쓰기 제거. **선행이다.** `sections` JSONB 모양을 바꾸면 TEXT인 옛 칼럼에 더 이상 쓸 수 없다.
2. 이 설계의 `sections` 모양 변경.

## 함께 볼 이슈

| 이슈 | 관계 |
|---|---|
| [APP-316](https://linear.app/minswon/issue/APP-316) | ai 옛 칼럼 drop. **이 작업의 선행** |
| [APP-197](https://linear.app/minswon/issue/APP-197) · [APP-198](https://linear.app/minswon/issue/APP-198) | 섹션별 부분 callback. 위 callback 모양이 그 확장을 막지 않게 잡았다 |
| [APP-173](https://linear.app/minswon/issue/APP-173) | 같은 `SegmentPayload`를 건드린다. `speaker`는 [APP-233](https://linear.app/minswon/issue/APP-233) 선행 |
| [APP-334](https://linear.app/minswon/issue/APP-334) | 노트를 지워도 ai에 원문이 남는다. `analysis_results.sections`가 커지므로 무게가 늘어난다 |

## 성공 기준

- [ ] 회의를 종료하면 요약 탭의 세 섹션이 item 리스트로 나오고, 근거가 있는 item에 `[근거 n]` 칩이 붙는다
- [ ] 칩을 누르면 인용이 펼쳐지고, 인용을 누르면 전사 탭의 그 줄로 이동한다
- [ ] item 하나의 evidence가 3개를 넘지 않는다
- [ ] 존재하지 않거나 다른 노트에 속한 세그먼트를 가리키는 evidence가 저장되지 않는다
- [ ] 노트를 지우면 `meeting_items`·`meeting_item_evidence`가 함께 사라진다
