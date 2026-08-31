# 전사 파생 단위가 하나의 표준 행이 되고, shortlist 선별이 그 색인의 3축으로 돈다

- 이슈: [APP-514](https://linear.app/minswon/issue/APP-514)
- 프로젝트: [PRO-33 회의 중 맥락 연결](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음 — APP-497이 발행한 피드(`GET /internal/v1/notes/{noteId}/context-candidate-operations`)를 소비하는 쪽이다
- 읽은 문서: docs `origin/main @ dfacdc2`

## 무엇이 문제인가

실시간 shortlist(분석에 넣을 후보 고르기)는 `retrieve.py`의 RRF다 — 어휘 3-gram
겹침과 의미(질의 임베딩 대 후보 임베딩) 두 축. 재료는 snapshot이 매 배치 다시
싣는 후보 전문이고, cycle 고정비 3,788 token 중 1,920이 그 재전송이다(APP-497
실측 — web이 AWS 실전사 1,404발화를 돌린 run 89건).

후보를 `segmentId`로 역추적할 색인이 ai에 없어 식별자 축을 만들 수 없었다.
APP-497이 그 재료(후보 operation 증분 피드)를 열었다 — 행별 불투명 cursor,
`since`/`limit`(기본 100, 최대 500), REAFFIRM의 `addedEvidenceRevision`,
`since` 생략 시 처음부터.

버리는 재료도 있다. cycle은 질의 임베딩을 만들고 버리고, apply 응답의
`candidateIds`(그 배치가 만든·갱신한 후보)는 아무 데도 적지 않는다. 명제 추출이
돈 단위(배치)와 그 결과의 연결이 이미 손에 있는데 기록만 없는 상태다.

전사에서 파생한 단위도 표현이 갈라져 있다. live의 window(맥락)·batch(명제
추출)는 sequence 범위인데, 회의 후 검색의 chunk(`transcript_embeddings`)만
500토큰 절단에 `chunk_index + start_ms`로 남아 segment와 조인이 안 된다. live가
전사 전체를 배치로 이미 빈틈없이 분할해 임베딩까지 마쳤는데, 회의가 끝나면
`transcript_indexing`이 같은 전사를 처음부터 다시 자르고 다시 임베딩한다 —
색인을 두는 목적(후처리 제거)과 정반대다.

## 이렇게 만든다

테이블 둘을 두고 — 표준 단위와 후보 — 선별과 검색이 그것만 읽는다.

```mermaid
flowchart LR
    F["서버 피드<br/>(APP-497)"] -->|"백그라운드 drain"| CI["후보 색인<br/>DB (pgvector + trgm)"]
    CY["live cycle<br/>(8초 예산)"] -->|"apply 성공 후<br/>warm 경로 임베딩"| UI["표준 단위 색인<br/>DB (pgvector + trgm)<br/>kind=BATCH"]
    AN["전체 분석 lane"] -->|"커터가 자른 chunk"| UI2["kind=CHUNK"]
    UI2 -.같은 테이블.- UI
    CI --> R["3축 선별<br/>(`retrieve.py`)"]
    UI --> R
    UI --> S["회의 후 채팅 검색<br/>(transcripts tool)"]
    R -->|"shortlist ≤12<br/>신고 계약 유지"| CY
```

**표준 단위 행 하나로 전사 파생 단위를 통일한다.**

    { note_id, kind, segment_ids, from_sequence?, to_sequence?, text, embedding, candidate_ids, metadata }

- 정본 연결은 `segment_ids`다. sequence는 live 확정 전사에만 있는 값이라(전체
  분석 요청의 segment에는 `segment_id`뿐이다) 범위 컬럼은 live가 채우고 분석
  lane은 비운다. 텍스트 정본은 server이고 우리 행의 `text`는 구체화다 — 범위나
  id로 언제든 다시 받아올 수 있다.
- `metadata`는 jsonb다. **이 표준화를 끝으로 속성 추가가 마이그레이션이 되지
  않게** 부가 속성(run_key, 커터 판, 화자 요약 같은 것)은 여기로 들어간다. 단
  검색이 재는 축 — 임베딩·trgm 대상 text·sequence 범위·kind — 은 정식 컬럼이다.
  질의 축이 jsonb로 새면 색인을 못 걸고, 그 순간 이 테이블의 존재 이유가
  사라진다. 후보 색인의 evidence·부가 속성도 같은 규율로 jsonb에 둔다.
- **끊는 기준과 행 모양을 분리한다.** 지금은 gate(시간·토큰)와 500토큰 커터가
  자르지만, 기준이 clustering으로 바뀌어도 행은 그대로다 — 기준 교체가
  마이그레이션이 아니라 커터 교체가 된다.
- **kind=BATCH** — live cycle이 apply 성공 뒤에 쓴다. 첫 발화의 시각
  (`startedAtMs`)과 run_key를 metadata에 싣고, 후보와의 연결(`candidate_ids`)은
  **피드가 주는 `createdSequence`와 삽입 시점의 역방향 조회, 양방향 랑데부**로
  잇는다 — apply 응답의 `candidateIds`는 계약에 없는 필드라 쓰지 않는다. 임베딩은
  배치 원문만 따로 피드 worker의 같은 pass가 채운다 — 질의 임베딩은 window가
  겹쳐 이웃 cycle과 near-duplicate라 재사용하지 않는다. 분석이 CHUNK로 정본을
  세운 노트에는 늦은 배치 기록이 no-op이 된다(advisory per-note 잠금 + 조건부
  삽입).
- **kind=CHUNK** — 전체 분석 lane의 `transcript_indexing`이 같은 테이블에 쓴다.
  커터 스킵 판정은 최종형 둘이다: **BATCH 행들의 segment_ids 합집합이 현재
  전사의 집합과 같고, 모든 BATCH의 임베딩이 채워져 있을 때만** 건너뛴다 — 어느
  방향의 어긋남이든(꼬리 유실·축소 재분석·임베딩 미완·포기 행) 커터가 전량을
  다시 잘라 공백도 중복도 없다. 회의 후 채팅 검색(transcripts tool)은 이
  테이블을 읽고, `transcript_embeddings`는 기존 행을 복사 이관(metadata에
  legacy 표식)한다. **폐기(drop)는 이 배포에서 하지 않는다** — 파괴적
  마이그레이션은 두 배포로 분리하는 배포 규약에 따라 다음 배포의 후속 이슈다.
  배포 교체 창에 옛 앱이 쓴 행과 지운 노트는 새 앱 기동 시 델타 복사·회수가
  양방향으로 따라잡는다.

**후보 색인** — note_id · candidate_id · revision · kind · status · content ·
evidence_sequences(정식 컬럼, 누적 합집합) · 임베딩 · metadata(evidence 상세).
피드를 cycle 밖 **별도 worker**(ACTIVE lane 전용, 소요 계측)가 소비해 upsert한다
— 마지막 행의 `cursor`를 다음 `since`로, 커서는 행 반영 뒤에만 전진, 행 수가
`limit` 미만이면 drain 완료. 재기동하면 저장된 커서부터 이어 받고, 색인이 비어
있으면 `since` 없이 백필한다. 피드 행은 operation·status·대상 불변식을 전부
검증하고, **계약 위반은 lane을 세우며(BLOCKED_CONTRACT) 인증 실패는
BLOCKED_AUTH로 간다** — 피드만 멈추고 낡은 색인으로 분류를 계속하는 판은
기각됐다. 회의가 끝나면 마지막 operation과 임베딩까지 소비한 뒤 동결한다
(`feed_stopped`). 임베딩 실패는 갈래다: 일시(연결·429·5xx)는 다음 tick 재시도,
인증은 lane 전이, **결정적 4xx만 행 단위 포기 표식** — 무한 유료 재시도를 끊되
본문이 바뀌면 표식을 지우고 다시 시도하며, 포기 행은 커버리지 미완으로 커터가
받는다.

**선별은 3축이고, 세 축을 SQL이 잰다.** 표면형(trgm `similarity` — 후보·배치
content 대 현재 배치 텍스트), 의미(질의 임베딩 대 후보·배치 임베딩 cosine.
비슷한 과거 배치의 `candidate_ids`를 후보로 되살리는 경로 포함), 식별자(후보
evidence의 sequence와 현재 구간의 근접 — 범위 질의). 축별 순위를 RRF로 합치는
것만 파이썬이다. 어휘 3-gram 수제 함수는 trgm으로 대체되어 사라진다. 축별
가중치와 상수는 구현 실측 영역이고 spec이 정하지 않는다.

cycle이 기다리는 임베딩은 지금처럼 질의 하나뿐이다. `vectors.py`의
"회의 하나 안에서는 in-process cosine이 더 빠르다"는 참이지만, lane은 이미 매
tick Postgres(progress·attempts)를 치고 있고, 세 축을 한 저장소에서 묻는 단순함과
회의 간 검색으로 가는 길이 ms 차이보다 크다 — 같은 파일이 pgvector를 "회의 간
검색이 필요로 하는 것"으로 이미 지목해 두었다.

**신선도 판정.** 피드는 비동기라 색인이 snapshot보다 늦을 수 있다. snapshot
head의 revision이 색인의 revision보다 크면 그 후보는 그 cycle의 shortlist에서
뺀다 — 낡은 content로 고른 CORRECT 대상은 apply에서 죽기 때문이다. 제외 건수를
지표로 낸다. apply payload의 `shortlist` 신고(ordinal 일치, 12개 상한)는 계약
그대로다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 후보 색인을 in-process로 (초안의 선택) | 재기동마다 후보 임베딩을 다시 사고, 어휘 축을 파이썬 수제 3-gram으로 유지해야 하며, 저장 패턴이 후보=메모리·배치=DB로 갈라진다. 전건 DB로 통일하면 세 축이 SQL 하나로 잰다 — 사용자가 통일을 결정했다 |
| 색인 둘을 in-process로 | 임베딩은 과금이라 재기동마다 다시 사면 긴 회의일수록 비싸다. pgvector와 `transcript_embeddings` 선례가 이미 DB에 있다 |
| 질의 임베딩을 저장해 재사용 | window 겹침으로 이웃 cycle 벡터가 near-duplicate가 되어 의미 축을 오염시킨다. 배치 원문만 따로 임베딩한다 |
| snapshot 후보 전문 소비를 곧장 끊기 | 대조 실측 전에 끊으면 선별 품질 회귀를 잴 기준이 없다. 이 이슈에서는 이중으로 돌려 대조하고, 끊는 것은 후속(snapshot `candidates` 축소, 서버 계약 변경) |
| chunk 이관을 후속 이슈로 분리 | 마이그레이션을 두 번 하게 되고, 그 사이 단위 표현이 두 벌로 산다. 어차피 테이블을 파는 김에 한 번에 간다 — 사용자 결정이다 |
| 분석 lane 전사에 sequence를 요구 | server 계약 변경이다. `segment_ids` 배열이 두 lane 모두에서 정본 연결을 주고, sequence 범위는 live의 식별자 축에만 필요하다 |
| 속성마다 정식 컬럼 추가 | 속성이 늘 때마다 마이그레이션이 된다. 질의 축만 컬럼으로 두고 나머지는 `metadata` jsonb로 받는다 — 사용자 결정이다 |

## 범위 밖

- snapshot `candidates` 축소 — 서버 계약 변경, 이 색인이 실측으로 안정된 뒤 별도 이슈
- 끊는 기준 자체의 개선(clustering 등) — 이 이슈는 행 모양의 표준화까지다. 기준 교체는 커터만 갈면 되는 구조를 남긴다
- 축별 가중치·RRF 상수 튜닝 — 구현 실측 영역
- 피드 자체의 변경 — server 소유(APP-497로 종결)

## 어떻게 실패하나

**피드가 늦으면 후보가 일시적으로 안 보인다.** 신선도 판정이 빼는 동안 그
후보를 겨냥한 정정이 CREATE 중복으로 새로 설 수 있다. 제외 건수 지표로 감지하고,
지표가 상시로 뜨면 drain 주기를 줄인다. 후보 원장은 서버에 있으므로 데이터가
깨지지는 않는다.

**색인 쓰기·임베딩이 실패하면** 그 행 또는 그 축만 빠지고 cycle은 계속 돈다 —
`vectors.py`의 "축 하나가 빠지는 것이 cycle 실패보다 낫다"와 같은 원칙이다.
임베딩이 아직 없는 후보는 의미 축 점수 없이 나머지 두 축으로 선다. DB 자체가
죽으면 lane 전체가 이미 서는 환경이라(progress·attempts가 같은 DB) 새 실패
모드가 아니다.

**긴 회의의 재기동 백필이 몰리면** limit 페이지네이션이 상한이고, drain이 끝나기
전에는 신선도 판정이 안전망이다 — 색인이 덜 찬 동안은 선별이 좁아질 뿐 틀리지
않는다.

**선별 품질이 기존보다 나빠지면** `retrieve.py` 교체 커밋만 revert하면 기존
2축으로 돌아간다. 색인 둘은 부가물이라 남아 있어도 해가 없다. 대조 실측(이슈
완료 기준)이 병합 전 관문이다.

**chunk 이관이 채팅 검색을 깨뜨리면** — 이관은 기존 `transcript_embeddings`
행의 복사라 검색 결과가 달라질 이유가 절단 기준이 아니라 조회 경로뿐이다.
transcripts tool의 기존 테스트가 회귀 관문이고, 깨지면 tool의 조회 대상 전환
커밋만 revert한다. 구 테이블 폐기는 이 배포에 넣지 않고
[APP-522](https://linear.app/minswon/issue/APP-522)에서 처리한다.

## 열린 질문

- [x] 없습니다 — 가중치는 열린 질문이 아니라 실측으로 정하는 값이다

## 다 됐다고 판단하는 기준

- [ ] pair 검사에서 shortlist가 3축 색인으로 선별되고 apply가 통과한다
- [ ] snapshot 후보 전문 없이 피드·색인만으로 기존 선별과 대조한 실측이 있다
- [ ] 재기동 뒤 백필로 색인이 재구축되고 선별이 이어진다
- [ ] 피드가 뒤처진 후보가 shortlist에서 제외되는 경로가 테스트로 덮이고, 제외 건수가 지표로 나온다
- [ ] live로 돈 회의는 chunk 커터 없이 BATCH 행만으로 채팅 검색이 되고, 분석 lane 회의는 CHUNK 행으로 된다 — transcripts tool 기존 테스트가 초록이다
- [ ] `transcript_embeddings`의 기존 행이 표준 단위 테이블로 이관되어 기존 회의 검색이 회귀 없이 돈다

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. docs/contracts/ 가 정본이다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
