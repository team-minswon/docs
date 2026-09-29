# 실험 자산의 표준 형식 이관

> APP-559가 정한 카드·색인·본문 규격 하나로 ontology 자산 열일곱과 공개 회의록 아홉 시리즈와 AMI 코퍼스를 모으고, 과거 회차는 읽기 전용 아카이브로 옮겨, heymoa-ai만 checkout한 사람이 무엇이 있고 어느 수가 철회됐는지 확인할 수 있게 된다.

- 이슈: [APP-560](https://linear.app/minswon/issue/APP-560) — 부모 없음. 선행 [APP-559](https://linear.app/minswon/issue/APP-559) · 후속 [APP-561](https://linear.app/minswon/issue/APP-561)
- 프로젝트: [PRO-46 제품 AI 코드 기반 실험 체계 통합](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거 계약·ADR: 서비스 간 계약 없음. 선행 spec [APP-559](../APP-559/spec.md)가 정한 데이터셋 규격과 그 정본인 heymoa-ai `datasets/README.md`·`benchmarks/datasets/card.py`
- 읽은 문서: docs `origin/main @ a85a469`(base `docs/pro-46/specs @ 0faa0b4`) · heymoa-ontology `4e2f86a` · heymoa-ai `pro-46 @ ce1b1a40`
- 구현 반영: heymoa-ai `feat/app-560/ontology-asset-migration @ 1112178d` ([PR #158](https://github.com/team-minswon/heymoa-ai/pull/158)). 구현이 이 spec과 달라진 자리는 해당 절에 **구현에서** 로 적었다

## 문제

APP-559가 규격을 세웠지만 그 규격에 든 데이터셋은 손으로 쓴 합성 회의 둘(`synthetic-meetings-2`)뿐이다. 실제로 잴 것은 전부 다른 저장소에 다른 모양으로 있다.

### ontology에 있는 것

`4e2f86a` 기준 실측이다.

| 자리 | 크기 | git 추적 | 무엇 |
|---|---|---|---|
| `datasets/` | 48M | 86 파일 | 데이터셋 17개. `curated/` parquet·jsonl 23개가 **추적된다** |
| `experiments/` | 31M | 113 파일 | 과거 회차 10개(v072~v090)와 replay 산출 |
| `docs/protocol/NUMBERS.md` | — | 예 | 확정 수치 인용표. **철회된 수 17개** 표를 포함한다 |
| `legacy/` | 2.0G | 571 파일 | 옛 작업. PRD가 범위 밖으로 뺐다 |
| `data/` | 141M | 0 | DB 덤프. `.gitignore`가 막는다 |

데이터셋 열일곱의 카드 frontmatter를 읽은 값이다.

| 이름 | 출처 | 단위 | n | license | 재배포 |
|---|---|---|---|---|---|
| `aihub-sessions-8872` | 외부 | session | 8,872 | aihub-nc | 안 됨 |
| `elitr-cs-queries-1170` | 외부 | query | 1,170 | 미확인 | 안 됨 |
| `elitr-en-queries-2482` | 외부 | query | 2,482 | 미확인 | 안 됨 |
| `hf-meetingbank-sessions-100` | 외부 | session | 100 | 미확인 | 안 됨 |
| `qmsum-specific-queries-1576` | 외부 | query | 1,576 | MIT | **됨** |
| `meetings-sessions-161` · `-88` | 우리 | session | 161 · 88 | internal | 안 됨 |
| `meetings-segments-2222` | 우리 | segment | 2,222 | internal | 안 됨 |
| `meetings-retraction-cases-60` | 우리 | utterance | 60 | internal | 안 됨 |
| `server-meeting-replay-sessions-61` · `-26` | 우리 | session | 61 · 26 | internal | 안 됨 |
| `server-speaker-sessions-29` · `-24` | 우리 | session | 29 · 24 | internal | 안 됨 |
| `server-candidates-211` | 우리 | candidate | 211 | internal | 안 됨 |
| `server-items-1032` · `-370` | 외부 | item | 1,032 · 370 | internal | 안 됨 |
| `temporal-contract-cases-240` | 우리 | scenario | 240 | CC0-1.0 | **됨** |

**열일곱 중 열다섯이 `redistributable: false`인데 ontology는 그 `curated/`를 git에 추적한다.** `meetings-*`·`server-*` 아홉은 우리 배포에서 뽑은 실제 사용자 회의 전사다. 두 저장소 다 private이라 노출 등급이 새로 나빠지지는 않지만, heymoa-ai는 이미지가 나가고 CI가 도는 제품 저장소라 사본을 하나 더 만드는 것은 다른 문제다.

**`curated/`에는 본문 텍스트가 없다.** 열일곱이 git에 추적되지만 세션 parquet 여덟은 `text_len`(재생 둘은 `text_sha256`까지)뿐이고 jsonl 열다섯도 `text`가 없다 — 처음부터 구조만 남긴 파생물이다. 텍스트가 있는 곳은 `raw/`인데 갈린다.

| 텍스트 위치 | 데이터셋 |
|---|---|
| ontology git `raw/`에 추적됨 | `elitr-cs-queries-1170` · `elitr-en-queries-2482` · `hf-meetingbank-sessions-100` · `qmsum-specific-queries-1576` · `server-candidates-211` |
| 개인 기기 `raw/`에만, 추적 안 됨 | `meetings-sessions-161` · `server-meeting-replay-sessions-26`·`-61` · `server-speaker-sessions-24`·`-29` · `server-items-1032` · `meetings-retraction-cases-60`(재구성 대본) |
| `raw/`가 없음 | `meetings-sessions-88` · `meetings-segments-2222` · `server-items-370` · `temporal-contract-cases-240` · `aihub-sessions-8872` |

우리 회의 전사의 원본은 운영 RDS `heymoa-postgres`다. ontology `scripts/pull-db-dump.sh`가 AWS SSO와 SSM 포트포워딩으로 받고, 그 주석이 "실제 회의 발화와 계정이 들어 있다"고 적는다. 개인 기기의 `raw/`는 그 덤프에서 뽑은 사본이다.

카드 형식도 다르다. ontology는 `datasets/<이름>/README.md`의 frontmatter이고 heymoa-ai는 `datasets/cards/<이름>.yaml`이며 `DatasetCard`가 `extra="forbid"`다.

| ontology | heymoa-ai |
|---|---|
| `unit` `tier` `license` `redistributable` `source` | 같은 이름 |
| `n` | `size` |
| — | `visibility` `access` `fetch` `format` `collected_by` `description` |
| `evidence` `pii` `language` `register` `transcription` `schema` `speaker_coverage` `built_from` | 받는 자리가 없다 |

### 사용자가 모아 둔 공개 회의록

`datasets-store/`에 상류 git 저장소 아홉이 clone돼 있다. 전부 공개 GitHub 저장소이고 remote URL이 있다.

| 시리즈 | 회의록 md | 크기 | 상류 |
|---|---|---|---|
| `w3ctag-meetings` | 1,099 | 17M | `w3ctag/meetings` |
| `WebAssembly-meetings` | 829 | 8.3M | `WebAssembly/meetings` |
| `ethereum-pm` | 622 | 21M | `ethereum/pm` |
| `nodejs-TSC` | 415 | 5.5M | `nodejs/TSC` |
| `tc39-notes` | 344 | 52M | `tc39/notes` |
| `openjs-foundation-cross-project-council` | 254 | 6.6M | `openjs-foundation/cross-project-council` |
| `tc39-ecma402` | 130 | 3.8M | `tc39/ecma402` |
| `tc39-incubator-agendas` | 65 | 620K | `tc39/incubator-agendas` |
| `tc39-proposals` | 11 | 384K | `tc39/proposals` |

**이것은 STT 전사가 아니라 사람이 쓴 회의록이다.** 단위가 발화가 아니라 회의 하나다.

**형식이 시리즈마다 다르다.** 시리즈당 40개(`tc39-proposals`는 11개 전량) 표본을 열어 셌다. "대화 문서"는 화자 접두가 붙은 줄이 열 개 이상인 문서다.

| 시리즈 | 대화 문서 | 참석자 명단 | 표본의 발화 |
|---|---|---|---|
| `tc39-notes` | 33/40 | 표 17 · 줄 9 (혼재) | 10,342 |
| `tc39-ecma402` | 24/40 | 줄 2 | 2,960 |
| `w3ctag-meetings` | 23/40 | 줄 22 | 2,128 |
| `WebAssembly-meetings` | 19/40 | 표 1 | 899 |
| `tc39-incubator-agendas` | 18/40 | 줄 5 | 1,121 |
| `ethereum-pm` | 12/40 | 없음 | 1,039 |
| `nodejs-TSC` | 1/40 | 없음 | 26 |
| `openjs-foundation-cross-project-council` | 1/40 | 없음 | 84 |
| `tc39-proposals` | 0/11 | 없음 | 0 |

읽어야 할 사실 셋이다.

1. **화자 명단 형식이 셋이다.** `tc39-notes`는 이름·약칭·소속을 담은 markdown 표이고, `w3ctag-meetings`는 `Attendees: Dan, Yves, …` 한 줄이며, 나머지는 대개 없다. 화자 표기도 약칭(`CDA:`)과 이름(`dan:`) 둘이다.
2. **화자를 사람에 못 맺는 문서가 다수다.** `ethereum-pm`은 표본에서 1,039발화인데 참석자 명단이 0건이다. 명단이 있어도 화자 문자열이 그 명단에 없는 경우가 있다.
3. **대화가 사실상 없는 시리즈가 셋이다.** `nodejs-TSC`·`openjs-foundation-cross-project-council`·`tc39-proposals`는 안건과 결의 목록이다. **구현에서 전량을 변환해 보니 발화가 0인 것은 `tc39-proposals` 하나였다.** 나머지 둘은 목록 사이에 `이름: 한 줄` 모양의 짧은 발화가 섞여 문서 대부분이 세션으로 선다. 문서당 발화가 적고 `LABELED`가 많으며, 화자 상태 건수는 카드의 `description`이 든다.

값이 다른 곳은 **길이**다. 같은 시리즈가 2012년부터 2026년까지 이어지고, 한 제안이 여러 회의에 걸쳐 다시 올라온다. ontology의 우리 회의 161 세션에는 그 축이 없다. 회의 간 연결과 프로젝트 단위 기억을 재는 데는 이쪽이 유일한 표본이다.

`tc39-ecma402`와 `openjs-foundation-cross-project-council` 둘만 최상위에 `LICENSE.md`가 있고 나머지 일곱은 없다. 공개돼 있다는 것과 우리가 다시 배포해도 된다는 것은 다르다.

### AMI Meeting Corpus

`datasets-store/ami/manual`에 NXT 형식 XML 5,080개가 있다. `LICENCE.txt`가 **CC BY 4.0**이라고 적는다 — 이 이관 대상 중 재배포가 허락된 몇 안 되는 것 하나이고, 전사 본문을 가진 것 중에서는 유일하다.

| 층 | 파일 | 무엇 |
|---|---|---|
| `words` · `segments` | 687 · 687 | 발화 본문. 단어마다 `starttime`·`endtime`이 붙는다 |
| `dialogueActs` | 695 | 발화 행위 유형 |
| `abstractive` | 142 | `abstract` · `actions` · `decisions` 세 절의 사람 요약 |
| `extractive` · `topics` | 274 · 139 | 근거 발화 선택, 주제 경계 |
| `argumentation` · `namedEntities` · `decision` | 565 · 468 · 47 | 논증 관계, 개체, 결정 |

회의 171건이고 전부 영어다(`EN`·`ES`·`IS`·`TS`·`IN`·`IB` 계열).

**우리가 재려는 것과 이름이 겹치는 정답이 이미 붙어 있다.** `abstractive`의 `abstract`·`actions`·`decisions`는 우리 회의 분석 세 섹션과 그대로 대응하고, 그것이 APP-561의 회의 분석 항목이 요구하는 "놓침의 분모가 되는 참조 항목 목록"이다. ontology가 자체 어휘(`datasets/discourse.py`의 `DialogueAct`·`DiscourseRelation`)로 손 판정하던 것을 여기서는 사람이 이미 붙여 놨다.

읽는 비용은 형식이다. NXT는 stand-off 주석이라 본문과 라벨이 다른 파일에 있고, 라벨이 `words.xml#id(w0)..id(w12)` 같은 범위 참조로 본문을 가리킨다. 범위를 풀지 못하면 라벨이 아무것도 안 가리킨다.

### 과거 회차는 재생할 수 없다

이슈와 PRD가 "보존한 과거 기준선의 고정 응답 재생 결과가 원본과 일치한다"를 완료 기준으로 적었다. **그 조건을 만족시킬 자산이 없다.**

- ontology에 **모델 응답 고정본이 없다.** `runner/replay.py`는 저장된 회의를 원속·고속으로 재생해 TTFT를 재는 것이고, 매번 `build_langgraph`로 ontology 자기 그래프를 세워 실제 모델을 호출한다. 카세트에 해당하는 것이 아니다.
- 회차 manifest(`experiments/v090-*/manifest.yaml`)는 기계 재생용이 아니라 **사람 작업 기록**이다. artifact 페이지 URL과 라벨(`40쌍-판정대기`·`전사대조-AB가림`), 짝비교 진행 단계, pilot 행이 들어 있다. heymoa-ai `ExperimentRecord`와 겹치는 필드가 사실상 없다.
- 재생하려면 ontology 그래프와 유료 호출이 둘 다 필요하고, 앞은 heymoa-ai에 없으며 뒤는 게이트웨이 모드가 풀리는 APP-561까지 막혀 있다.

재생에 성공한다 해도 그것이 말해 주는 것은 ontology 그래프의 재현성이지 제품 코드에 대한 것이 아니다.

### 판정 수집 도구는 옮길 대상이 아니다

ontology `scripts/`의 `rubric_judge.py`·`rubric_review.py`·`pairwise_review.py`·`qrels_from_verdicts.py`는 ontology가 정한 루브릭과 판정 형식에 묶여 있다. 루브릭·등급 체계·judge 검증은 APP-561이 새로 만든다. 지금 옮기면 새 루브릭에 안 맞아 두 번 짠다.

판정 **결과**(qrels 세 벌)는 데이터라 이관 대상이고, 그것을 **만든 도구**는 아니다.

## 설계

### 표준은 APP-559가 정한 것 하나다

옮기는 것이 아니라 **표준 형식으로 다시 담는다.** ontology의 폴더 배치(`<이름>/curated/`·`raw/`·`dropped.jsonl`)를 가져오지 않고 `datasets/cards`·`index`·`samples`·`store` 넷으로 정규화한다. 원본 모양을 두 벌로 유지하면 로더가 두 벌이 되고, 그것이 이 프로젝트가 ontology를 떠나는 이유와 같은 모양이다.

```mermaid
flowchart LR
    A["ontology datasets 17"] --> C["변환 스크립트"]
    B["공개 회의록 9 시리즈"] --> C
    J["AMI 코퍼스<br/>NXT XML"] --> C
    C --> D["cards/*.yaml<br/>커밋"]
    C --> E["index/*.jsonl<br/>커밋"]
    C --> F["samples/*.json<br/>커밋"]
    C --> G["store/<br/>추적 안 함"]
    H["experiments · NUMBERS · MAPPING"] --> I["docs/archive/<br/>읽기 전용"]
    style G fill:#fdd
    style I fill:#eee
```

카드의 안 받는 필드는 버리지 않고 `description`에 문장으로 남긴다. `pii`·`speaker_coverage`·`transcription`·`built_from`은 그 데이터셋이 무엇인지 읽는 사람에게 필요한 사실이고, `DatasetCard`에 필드를 더하는 것은 열일곱 개를 위해 모델을 넓히는 일이라 하지 않는다. 필드로 올릴지는 그 값을 코드가 읽어야 할 때 정한다.

### 본문의 자리는 `redistributable`과 `fetch`가 함께 정한다

`redistributable`이 **허락하는지**를 정하고, 상류에서 그대로 받을 수 있는지가 **올릴 이유가 있는지**를 정한다. 둘은 다른 질문이다.

| 재배포 | 상류에서 그대로 받나 | 어디 | 무엇이 |
|---|---|---|---|
| 안 됨 | — | `store/`, 추적 안 함 | ontology 15 · 공개 회의록 9 |
| 됨 | 받는다 | `store/`, 추적 안 함 | AMI 원본 XML · `qmsum` 원본 |
| 됨 | 상류에 없다 | `store/`, 추적 안 함 | 우리가 가공한 결과 — `qmsum` 질의(ontology `raw/`에 있음), `temporal-contract-cases-240`(본문 위치 미확인) |

가운데 줄이 이번에 추가된 것이다. AMI는 CC BY 4.0이라 올려도 되지만 228M이고 상류에서 받을 수 있다. 재배포 허락을 "올려야 한다"로 읽으면 저장소에 228M이 들어오고, 상류가 갱신될 때 우리 사본이 갈라진다.

**`store/` 에는 예외가 없다.** 무엇도 커밋하지 않는다. 예외를 두면 `.gitignore`에 뚫린 자리가 생기고, 이 이슈에서 못 되돌리는 지점을 지키는 방벽이 그 한 줄이다.

**본문을 받는 길은 셋으로 갈린다.**

| 무엇 | 받는 길 |
|---|---|
| 운영 DB에서 뽑은 아홉 — `built_from`이 `public.*` | **이 이슈에서 정하지 않는다** |
| 외부 공개 데이터 중 ontology `raw/`에 텍스트가 추적된 넷 | ontology `4e2f86a`를 받아 `raw/`에서 `store/`를 만든다 |
| `aihub-sessions-8872` | AI Hub에서 가입한 뒤 직접 받는다 |
| 나머지 셋 | 본문 위치 미확인 |

**출처는 ontology의 `source`가 아니라 `built_from`으로 가른다.** `server-items-1032`·`-370`은 `source: external`인데 `built_from`이 `public.meeting_items`라 운영 DB에서 뽑은 것이다. `server-candidates-211`은 텍스트가 ontology git에 이미 추적돼 있지만 `built_from`이 `public.context_candidates`라 운영 데이터다 — 이미 한 곳에 사본이 있다고 받는 길로 삼으면 아래 결정이 무너진다.

첫 줄이 사용자가 고른 결정이다. 운영 회의 발화를 어디까지 복사해도 되는지는 이관 단계 안에서 정할 일이 아니다. 개인 기기의 `raw/`를 사본으로 돌리면 실사용자 발화가 기기마다 퍼지고, RDS 덤프에서 뽑는 변환을 붙이면 이슈가 운영 데이터 접근 설계로 커진다. 그래서 우리 회의의 **받는 길은 정하지 않는다.** 카드와 색인은 `curated/`가 구조만 담고 있어 본문 없이 되고, 카드의 `fetch`는 본문이 운영 RDS에 있고 이 레포에서 받는 길이 아직 없다고 사실대로 적는다.

**구현에서 사용자가 store 쪽을 넓혔다.** 원본이 있는 기계에서는 변환이 원본에 있는 것을 전부 `store/`에 쓴다 — 모든 데이터셋의 `curated/`·`raw/`·qrels를 모양 그대로 parquet으로, 발화 텍스트가 있으면 세션 모양으로도. 개인 기기에 `raw/`가 있는 우리 회의 여섯은 그 기계의 store에 세션이 선다. 추적하지 않으므로 커밋 경계와 받는 길은 그대로이고, 다른 기계에서는 이 여섯이 `load_sessions`에서 멈춘다.

그래도 APP-561이 시작할 본문은 있다. AMI는 실제 회의 171건에 요약·액션·결정 정답까지 들고 있고, 외부 넷과 공개 회의록 아홉도 본문이 받아진다.

**재배포가 막힌 데이터셋은 샘플을 만들지 않는다.** 샘플은 커밋되므로 거기 발화를 넣는 순간 본문이 저장소에 들어간다. 그래서 본문이 없는 기계에서 그 데이터셋으로 실험을 돌리면 샘플로 물러서지 못하고 `load_sessions`가 멈춘다. 그것이 맞는 동작이다.

커밋하는 것은 `cards/`·`index/`·`samples/` 셋뿐이다. AMI에서 뽑을 참조 항목은 `index/` 에 들어가므로 여기에 포함된다. **구현에서 새 샘플은 만들지 않았다** — 재배포가 되는 넷(AMI·`openjs-cpc`·`qmsum`·`temporal-contract-cases-240`)도 본문은 store에만 쓴다. 샘플로 물러서는 데이터셋은 APP-559의 `synthetic-meetings-2` 하나다.

**`store/` 의 형식은 parquet 하나다.** ontology의 jsonl 열다섯을 전부 parquet으로 돌려 봤고 실패가 0건이었다. 열넷은 왕복이 같고, 하나(`meetings-segments-2222/labels.jsonl`)는 줄마다 필드 수가 달라 없는 키가 `null` 로 채워질 뿐 잃는 값이 없다. 크기는 11.2MB가 0.55MB가 된다. 전량 읽기는 parquet이 1.6배 느리지만(8,047줄에 34ms 대 56ms) 실험 한 번에 한 번 읽는 값이다. 고른 이유는 속도가 아니라 **다음 데이터셋에서 형식을 다시 정하지 않는 것**이다. 사람이 열어 보는 자리는 jsonl인 `index/` 이고, `store/` 는 기계가 읽는다.

`Format.PARQUET` 의 뜻은 "본문이 store에 있다" 이지 "세션 모양이다" 가 아니다. 세션 모양은 `load_sessions` 의 사정이라, 질의·라벨 데이터셋에 `parquet` 을 붙여도 사실이다.

공개 회의록 아홉은 `access: public`이고 `fetch`가 상류 clone URL과 고정 커밋이다. 라이선스가 확인될 때까지 `redistributable: false`로 둔다 — 공개된 것을 받아 왔어도 다시 뿌리면 안 되는 경우가 있고, 모르는 상태의 안전한 쪽은 안 올리는 것이다.

대화가 사실상 없는 시리즈도 카드와 색인을 넣는다. 발화 단위가 안 나와도 회의가 언제 무엇을 다뤘는지는 남고, 회의 간 연결 축에서 그것이 입력이다. 발화가 없는 문서는 색인에만 서고 store 세션에는 없어서, 회의록 카드의 크기와 store 세션 수가 다르다.

`index/`와 `samples/`는 본문이 없는 기계에서도 무엇이 있는지 알게 하는 자리다. `loading.py`가 이미 store가 없으면 샘플로 물러서고 무엇을 읽었는지 `Origin`으로 기록에 남기므로, 새로 만들 구조가 아니라 채울 데이터다.

**전사 좌표와 원본 번호는 다른 필드다.** 구현에서 둘을 한 필드로 두었다가 양쪽에서 한 번씩 깨졌다. `SpokenLine.sequence`는 제품의 전사 좌표라 세션마다 1부터 빈틈이 없어야 한다 — 실시간 스냅숏(`LiveSnapshot`)이 배치 번호의 연속을 요구하고, `TranscriptSession`이 만들 때 검사한다. ontology 원본 세션은 회의 중간부터의 발췌라 번호가 1이 아닌 곳에서 시작하고 빈 발화를 뺀 자리가 빈다. qrels와 라벨은 그 원본 번호로 발화를 가리키므로 `SpokenLine.source_sequence`에 따로 남긴다. 원본 번호를 좌표로 쓰면 실시간 경로가 멈추고, 1부터 다시 매기기만 하면 qrels가 다른 발화를 가리킨다. 회의록과 AMI는 원본에 번호가 없어 `source_sequence`가 비어 있다.

**store 폴더가 있다고 전사가 있는 것이 아니다.** 전사가 없는 데이터셋도 구조(`curated/`)는 store에 선다. 무엇을 읽을지는 `benchmarks/datasets/loading.py`의 `session_origin`이 정하고(store의 세션, 없으면 샘플, 둘 다 없으면 없음) 로더와 띄우기 전 검사가 같이 쓴다. 검사가 카드만 보면 실험이 결과 폴더를 연 뒤에야 멈춘다. 이관한 데이터셋 중 어느 기계에서도 전사가 없는 것은 여덟이다 — 구조만 있는 ontology 일곱과 대화가 없는 `tc39-proposals`.

### 과거 회차는 읽기 전용 아카이브다

`experiments/`·`docs/protocol/NUMBERS.md`·`docs/protocol/REGULATIONS.md`·`legacy/MAPPING.md`를 heymoa-ai `docs/archive/` 아래로 옮긴다. 형식을 바꾸지 않고 그대로 둔다 — 다시 실행할 것이 아니라 인용의 출처로 읽을 것이라 정규화가 값하지 않는다.

**완료 기준을 재생에서 추적으로 바꾼다.** 이슈와 PRD가 적은 "고정 응답 재생 결과가 원본과 일치"는 위 문제 절의 이유로 닫히지 않는다. 대신 heymoa-ai만 checkout한 사람이 과거 회차의 값·조건·한계·철회 여부를 확인할 수 있는 것을 기준으로 삼는다. 그 확인이 가능하려면 `NUMBERS.md`의 철회표가 가리키는 회차 폴더가 같이 와야 하고, 그것이 `experiments/`를 통째로 옮기는 이유다.

수용하는 위험은 **과거 수치를 다시 잴 방법이 없다**는 것이다. `NUMBERS.md`가 값마다 조건과 한계를 들고 있어 인용은 되지만, 새 루브릭으로 잰 값과 직접 비교는 안 된다 — 잰 코드가 다르다. APP-561이 기준선을 잡을 때 이 표는 출발점이 아니라 참고다.

### 도구는 넓히는 것이지 옮기는 것이 아니다

heymoa-ai에는 `benchmarks/datasets/`의 `card.py`·`loading.py`·`restore.py`가 이미 있다. **`load_sessions`는 이미 정규화된 모양을 읽는다** — `store/<이름>/sessions.parquet`과 `utterances.parquet`, 없으면 `samples/<이름>/*.json`이다.

그래서 형식별 파싱은 로더가 아니라 **변환 쪽에 둔다.** 로더에 markdown 가지와 XML 가지를 더하면 실험을 돌릴 때마다 원본 형식을 다시 푸는 코드가 실행 경로에 남는다. 변환이 한 번 돌아 정규화된 parquet을 내면 로더는 지금 그대로다.

변환이 읽어야 하는 원본은 다섯 종류다.

| 무엇을 읽나 | 어디서 오나 |
|---|---|
| parquet 전사 (`utterances.parquet`) | ontology의 우리 회의·AIHub·MeetingBank |
| jsonl 라벨·질의·케이스 (`labels.jsonl`·`queries.jsonl`·`cases.jsonl`) | ontology의 세그먼트·번복·시간 계약 |
| qrels | `elitr-cs` · `elitr-en` · `qmsum` |
| 회의록 markdown | 공개 회의록 아홉 |
| NXT stand-off XML | AMI |

뒤 둘이 새 종류다.

**회의록은 로더 하나로 안 된다.** 화자 명단 형식이 셋이고 화자 표기가 둘이다(위 문제 절). 공통 층이 화자 접두가 붙은 문단을 `SpokenLine`으로 만들고 참석자 명단을 찾는다. **구현에서 명단 찾기를 시리즈별 어댑터가 아니라 하나로 뒀다** — 표·목록·한 줄 세 모양을 차례로 보면 전 시리즈가 읽혔고, 같은 시리즈 안에서도 해에 따라 모양이 바뀌어 시리즈에 묶을 이유가 없었다. 시리즈마다 다른 것은 어느 md가 회의 한 건인지 고르는 규칙뿐이다(`scripts/migration/notes_series.py`의 `SERIES`). 두 사람에게 걸리는 첫 이름은 명단 키에서 버리고, 명단을 여는 말(`Attendees`·`Participants`…)과 값이 링크뿐인 줄은 발화로 세지 않는다. 발화 시각이 없으므로 순서만 갖고, `restore.py`가 이미 구간 없는 데이터셋을 다루는 방식(앞 발화의 끝을 시작으로)을 그대로 쓴다.

**AMI는 범위 참조를 푸는 것이 전부다.** `words`가 단어와 시각을 갖고 `segments`가 화자별로 묶으며, 주석 층은 `words.xml#id(w0)..id(w12)` 범위로 본문을 가리킨다. 범위를 푸는 자리 하나를 만들고 층마다 그것을 쓴다. 발화 하나는 세그먼트 하나이고 끝 시각은 세그먼트의 실제 끝이다.

**구현에서 확인한 한계: 제품이 받는 `Transcript`에서는 시각이 그대로가 아니다.** `restore.to_transcript`가 겹치지 않는 순서를 만들려고 시작을 앞 발화의 끝으로 잡고 끝을 그보다 뒤로 밀어서, 채널이 겹쳐 말한 발화의 끝이 밀린다. AMI에서는 그런 발화가 흔하다. 발화 시각이나 말 겹침을 재는 실험은 이 경로로 못 한다.

`abstractive` 요약 문장은 본문을 범위로 가리키지 않고 글자를 직접 담는다. 범위 참조를 푸는 것은 `segments` 층이고, 요약과 근거 발화의 연결은 `extractive` 층이라 이 이슈가 읽지 않는다.

이 이슈는 `words`·`segments`·`abstractive` 셋까지 읽는다. `abstractive`가 회의 분석 세 섹션의 참조 항목이 되므로 그것이 읽히면 APP-561이 분모를 갖는다. 나머지 층(`dialogueActs`·`argumentation`·`extractive`·`topics`·`namedEntities`·`decision`)은 카드와 색인에 있다는 사실만 남기고, 어느 지표가 그것을 쓸지 정해질 때 읽는다.

### 화자 미해결과 화자 없음은 다뤄야 할 경우다

**결함이 아니다.** 제품은 화자가 아직 안 붙은 발화와 끝내 안 붙는 발화를 실제로 다루고, `SpeakerState`가 그 상태를 든다. 회의록에서 화자를 사람에 못 맺는 문서가 다수인 것은 그 경로를 재는 표본이 생긴다는 뜻이다.

그래서 억지로 맺지 않는다. 화자 문자열을 그대로 두고 명단에 없으면 미해결로 표시한다. 이름이 비슷하다고 붙이면 오귀속을 정답처럼 데이터에 넣게 되고, 그러면 담당 오귀속을 재는 실험이 자기가 만든 오귀속을 재게 된다.

**셋을 가르는 어휘는 이미 제품에 있다.** `SpeakerState`가 `NONE`·`LABELED`·`NAMED` 셋을 들고, 그 docstring이 왜 접으면 안 되는지를 적어 놨다 — 화자를 모르는 전사에 담당자를 뽑으라고 하면 모델이 지어내고, 틀린 담당자가 박히는 것이 비는 것보다 나쁘다.

이관하는 자산을 그 셋에 이렇게 맺는다.

| 자산의 상태 | `SpeakerState` |
|---|---|
| 화자 표기가 참석자 명단의 실명에 맺힘 | `NAMED` |
| 화자 표기는 있는데 명단이 없거나 명단에 없음 | `LABELED` |
| AMI (화자가 채널 `A`~`D`) | `LABELED` |
| 화자 접두가 아예 없는 문서 | `NONE` |

**`LABELED`를 `NONE`으로 접지 않는다.** 접으면 "화자가 라벨로만 있을 때 무엇을 뽑아도 되나"를 재는 표본이 사라진다. ontology 자산은 대부분 한 상태에 몰려 있어(`meetings-sessions-161`의 `speaker_coverage: 0.411`) 세 상태를 고루 가진 표본이 이번에 처음 생긴다.

색인은 문서마다 화자 상태별 건수를 든다. 그 건수가 실험의 분모를 가른다.

검증기 하나를 둔다. 카드가 적은 `size`와 실물의 줄 수, `format`과 실제 확장자, `visibility`와 색인에 든 내용의 범위가 맞는지 본다. 카드가 정본이라고 적어 놓고 실물과 어긋나면 카드가 정본이 아니다.

### 변환은 스크립트다

열일곱 더하기 아홉을 손으로 옮기면 필드를 흘린다. 변환을 스크립트 하나로 두고 원본 경로를 인자로 받는다. 스크립트는 `benchmarks/` 안이 아니라 `scripts/`에 둔다 — 한 번 돌고 끝나는 것이고 실험이 부르지 않는다.

### 조건별 정책 덮어쓰기

**APP-561에서 이 이슈로 옮겨 온 항목이다.** 이슈를 늘리지 않으려는 사용자 결정이다.

실험 정의의 조건은 `overrides`에 점으로 이은 정책 경로와 값을 적는다(`analysis.sections.overview.effort: low`). 지금은 그 값이 실행 기록에만 남고 실행은 모든 조건에 같은 정책을 넘긴다. 그래서 띄우기 전 검사가 덮어쓰기가 있는 비교 실험을 막는다 — 안 막으면 두 조건이 같은 답을 내고 "차이 없음"으로 읽힌다.

**모르는 키가 조용히 버려진다.** 정책 모델이 전부 `frozen=True`이고 `extra="forbid"`가 아니어서, `effortt: low`처럼 오타를 내도 검증이 통과하고 기준선과 같은 정책으로 돈다. 결과는 나오는데 조건이 안 바뀐 것이 이 자리에서 가장 비싼 실패다.

그래서 이렇게 한다.

```mermaid
flowchart LR
    O["조건의 overrides"] --> A["경로가 정책에 있나"]
    A -->|없다| X["띄우기 전에 막는다"]
    A -->|있다| V["원래 모델 클래스로 다시 검증"]
    V -->|틀린 값| X
    V --> P["그 필드만 갈아 끼운 Policies"]
    P --> R["그 조건의 실행과<br/>policy_hashes·prompt_hashes 기록"]
    style X fill:#fdd
```

- 경로의 첫 조각은 `Policies`의 필드다(`analysis`·`live`·`chat`…). 그 뒤는 모델을 dict로 풀어 따라간다. dict면 키가 있어야 하고, 목록이면 `key`(없으면 `name`)가 같은 항목을 찾는다 — `AnalysisPolicy.sections`는 목록이고 항목을 `key`로 가린다.
- 값을 넣은 뒤 원래 모델 클래스로 다시 검증한다. `effort`의 enum, `model`의 slug 검사 같은 제품 검증을 그대로 쓴다.
- 제품 코드(`load_policies`, 정책 모델)는 고치지 않는다. 적용은 `benchmarks/`가 한다.
- 띄우기 전 검사가 조건마다 한 번 적용해 보고, 실패하면 막는다. 덮어쓰기가 있는 비교를 막던 검사는 이것으로 바뀐다.
- 실행 기록의 `conditions`는 덮어쓰기 요청이고, 조건마다 **실제로 주입한** 정책과 프롬프트의 지문은 `policy_hashes`·`prompt_hashes`에 따로 남긴다. 요청만 남기면 무엇이 주입됐는지 기록이 말하지 못한다. `policy_hash`는 프롬프트를 빼므로, 프롬프트만 바꾼 조건은 `prompt_hashes`가 있어야 기준선과 갈린다.

구현과 리뷰에서 더한 규칙 셋이다.

- 띄우기 전 검사는 **실행이 주입할 정책**을 기준으로 덮어쓰기를 적용해 본다. 배포 정책으로 보면 주입한 정책에만 있는 프롬프트의 덮어쓰기가 유효한데도 막힌다.
- **객체를 통째로 덮어쓰지 않는다.** 경로의 끝 키만 확인하므로 객체 값 안의 오타 키(`analysis.limits`에 `retryy`)는 같은 이유로 조용히 사라진다. 안의 값마다 경로를 적는다.
- **조건 이름이 겹치면 정의를 읽을 때 거부한다.** 실행이 조건마다 정책과 기록을 이름으로 가려서, 겹치면 뒤 조건의 정책이 앞 조건을 덮어써 기준선이 후보 정책으로 돈다.

카세트는 요청 본문이 키라, 덮어쓰기가 요청을 바꾸는 조건은 기준선과 다른 키가 된다. 그 조건을 재생하려면 그 조건의 카세트가 따로 있어야 하고, 없으면 `cassette_misses`로 센다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| ontology 폴더 배치를 그대로 복사 | 로더가 두 벌이 된다. `<이름>/curated/`와 `cards`·`index`·`store` 둘을 다 읽어야 하고, 다음에 데이터셋을 더할 때 어느 쪽에 넣을지 정해야 한다 |
| ontology `datasets/` 파이썬 모듈(`card.py`·`storage.py`·`validate.py`·`loaders/`)을 이식 | ontology 자기 스키마와 `heymoa_ontology.pipeline`에 물려 있다. PRD가 일괄 복사를 명시적으로 배제했고, heymoa-ai에 이미 같은 역할의 모듈이 있다 |
| `curated/` 48M을 그대로 커밋 | 열다섯이 `redistributable: false`이고 아홉은 실제 사용자 회의 전사다. APP-559가 정한 규격과 정면으로 어긋난다 |
| 공개 회의록·AMI 본문을 커밋 | 상류에서 받을 수 있다. 커밋하면 52M짜리 시리즈와 228M짜리 코퍼스가 들어오고 상류가 갱신될 때 우리 사본이 갈라진다. AMI는 CC BY 4.0이라 올려도 되지만 **올려도 되는 것과 올릴 이유가 있는 것은 다르다** |
| 회의록을 로더에서 읽음 | 원본 형식을 푸는 코드가 실험 실행 경로에 남는다. 변환이 한 번 정규화한다 |
| 시리즈별 명단 어댑터 (처음 설계) | 구현해 보니 명단 모양 셋을 차례로 보는 하나로 전 시리즈가 읽혔다. 같은 시리즈 안에서도 해에 따라 모양이 바뀌어 시리즈에 묶으면 오히려 놓친다. 모양보다 두 사람에게 걸리는 첫 이름을 버리는 규칙이 오귀속을 막았다 |
| 원본 번호 하나를 전사 좌표로도 씀 | 실시간 스냅숏의 연속 번호 불변식에 걸린다. 반대로 1부터 다시 매기기만 하면 원본 번호로 가리키는 qrels가 다른 발화를 가리킨다. 둘을 다른 필드로 둔다 |
| 화자 이름이 비슷하면 명단에 맺음 | 오귀속을 정답처럼 데이터에 넣는다. 담당 오귀속을 재는 실험이 자기가 만든 오귀속을 재게 된다 |
| 대화가 없는 시리즈를 뺌 | 발화 단위가 안 나와도 회의가 언제 무엇을 다뤘는지는 남고 회의 간 연결 축의 입력이다. 카드를 두는 비용이 빼는 비용보다 싸다 |
| AMI 주석 층을 전부 읽음 | 어느 지표가 무엇을 쓸지 정해지기 전에 파서를 아홉 벌 짜게 된다. 회의 분석 참조 항목이 되는 `abstractive` 부터 읽는다 |
| 공개 회의록을 STT 전사처럼 다룸 | 사람이 쓴 회의록이라 발화 경계·머뭇거림·화자 오귀속이 없다. 전사 품질을 재는 데 쓰면 없는 문제를 안 잡는 것으로 읽힌다. 회의 간 연결과 프로젝트 기억 쪽에 쓴다 |
| 과거 회차를 재생 가능하게 만듦 | 재생할 응답 고정본이 없다. 만들려면 ontology 그래프를 되살리고 유료로 호출해야 하며, 성공해도 제품 코드에 대해 말해 주는 것이 없다 |
| 판정 수집 도구를 같이 이식 | 판정할 루브릭이 APP-561에서 새로 생긴다. 지금 옮기면 두 번 짠다 |
| `load_policies`에 덮어쓰기 인자를 더함 | 제품 기동 경로가 실험의 모양을 알게 된다. import 계약 `제품은 실험을 모른다`와 어긋난다 |
| yml을 복사해 고친 뒤 `load_policies(path)`로 읽음 | manifest가 가리키는 파일 여럿을 같이 옮겨야 하고, 오타 키가 여전히 조용히 버려진다 |
| 정책 모델에 `extra="forbid"`를 켬 | 모르는 키를 막는 가장 곧은 길이지만 제품 기동 경로의 동작이 바뀐다. 운영 yml에 남은 옛 키가 있으면 기동이 깨진다. 이 이슈가 질 위험이 아니다 |
| 카드 모델에 ontology 필드 여덟을 더함 | 코드가 안 읽는 값이다. 읽을 일이 생길 때 올린다. 그 전까지 `description`이 사실을 보존한다 |

## 범위 밖

- 실험의 `variable`과 덮어쓰기 대상의 일치 검사(`variable: prompt`인데 `effort`를 바꾸는 경우). 실제로 생기면 그때 넣는다.
- 루브릭·등급 체계·judge 검증·판정 수집 도구 — [APP-561](https://linear.app/minswon/issue/APP-561). 이 이슈는 판정 **결과**(qrels)를 데이터로 옮기는 데까지다.
- 단가·예산과 게이트웨이로 나가는 실행 — APP-561. 이 이슈는 모델을 부르지 않는다.
- ontology `legacy/` 2.0G와 `data/` DB 덤프. PRD가 뺐고 `.gitignore`가 막고 있다.
- ontology 저장소 정리·개발 종료·이력 재작성. APP-562에서 취소됐다.
- 상류 공개 회의록의 라이선스 확정. 확인될 때까지 `redistributable: false`로 두고 본문을 안 올리므로 이관을 막지 않는다.
- 새 사람 판정 수집. 기존 판정 이력 보존의 대체물로 삼지 않는다는 것이 PRD의 조건이다.
- 우리 회의 전사의 본문을 받는 길. 원본이 운영 RDS이고, 운영 발화를 어디까지 복사해도 되는지가 먼저 정해져야 한다. 이 이슈는 그 데이터셋들의 카드와 색인까지다.
- AMI 주석 층 여섯(`dialogueActs`·`argumentation`·`extractive`·`topics`·`namedEntities`·`decision`). 이 이슈는 `words`·`segments`·`abstractive` 셋까지 읽는다. 어느 지표가 나머지를 쓸지 정해질 때 그 지표와 함께 읽는다.
- AMI 주석 어휘를 우리 어휘에 맺는 것. `dialogueActs`가 ontology `DialogueAct`와 이름이 겹치지만 정의가 같은지는 확인한 적이 없다. 맺는 것은 그 층을 읽는 이슈다.

## 실패와 되돌리기

감지되는 것.

- 카드의 `size`가 실물과 다르면 이관 뒤 검증기가 잡는다. 실험 실행기는 띄우기 전에 카드가 있는지와 읽을 전사가 있는지(`session_origin`)를 본다.
- 본문이 없는 기계에서 실험을 돌리면 `loading.py`가 샘플로 물러서고 `Origin`을 기록에 남긴다. 같은 이름으로 다른 표본을 잰 실험이 기록에서 구분된다. 샘플도 없으면 "읽을 전사가 없습니다"로 띄우기 전에 막힌다.
- 이관 명령 셋(`ontology`·`notes`·`ami`)은 원본에서 옮길 것을 하나도 못 찾으면 멈춘다. 빈 카드를 만들고 성공으로 끝나지 않는다. 한 세션 안에서 원본 발화 번호가 겹쳐도 멈춘다.
- 읽은 세션이 0이면 `EmptyDatasetError`로 끝난다. 기대가 0인 실험은 언제나 기대만큼 나오므로 빈 결과를 성공으로 세지 않는다.
- `redistributable: false`인 본문을 커밋하려 하면 `.gitignore`가 `datasets/store/`를 빼고 있어 `git add`가 통과하지 않는다.

- 조건의 덮어쓰기 경로가 정책에 없거나 값이 제품 검증을 못 넘으면 띄우기 전에 막힌다.

감지되지 않는 것.

- 덮어쓰기 경로는 있지만 그 자리를 이 workflow가 안 쓰는 경우. 분석 실험에서 `live.*`를 바꾸면 조건은 바뀌었는데 결과는 같다. 조건마다 `policy_hash`가 달라 기록에는 남지만, 차이 없음이 덮어쓰기가 안 먹혀서인지는 사람이 본다.

- 변환 스크립트가 카드 필드를 조용히 흘려도 검증기가 못 잡는다. 검증기는 카드와 실물의 일치를 보지, 원본 카드와 새 카드의 일치를 보지 않는다. 변환 뒤 원본 frontmatter와 새 카드를 사람이 한 번 대조한다.
- 명단 찾기가 **엉뚱한 줄을 명단으로 읽거나, 명단 줄을 발화로 읽는 경우.** 명단이 0건이면 색인의 화자 상태로 드러나지만, 틀리게 읽으면 건수가 그럴듯하게 나온다. 구현 중 `Participants:` 줄과 링크뿐인 줄(`GitHub Issue: https://…`)을 발화로 세던 것을 고쳤다. 남은 것으로 `openjs-cpc`의 `약칭: 이름` 모양 명단(`JS: Joe Sepi`)이 발화로 들어간다. 시리즈마다 색인 한 건을 사람이 열어 본다.
- AMI 범위 참조가 **일부만** 안 풀리는 경우. 전부 안 풀리면 참조 항목이 0건이라 바로 보이지만, 일부는 조용히 빠진다. 그래서 변환이 안 풀린 참조를 세고, 하나라도 있으면 멈춘다.
- 회의록의 화자 표기가 발화가 아닌 것을 가리키는 경우(`Topic:`·`Note:`처럼 사람이 아닌 접두). `scripts/migration/notes.py`의 `_NOT_SPEAKERS`와 명단 여는 말이 거르지만 목록 밖의 접두는 전량에서 남는다.
- 과거 회차 수치의 의미가 지금 코드에서 달라졌는지는 아카이브만으로 안 드러난다. `NUMBERS.md`의 조건 열이 그것을 사람에게 미룬다.

되돌리기. 파일을 더하고 문서를 옮길 뿐 DB와 계약을 바꾸지 않는다. 못 되돌리는 지점은 **`redistributable: false`인 본문을 실수로 커밋해 push한 경우**뿐이고, 그것은 이력에서 지워도 지운 적이 있다는 사실이 남는다. `.gitignore`가 먼저 막지만 그것이 유일한 방벽이므로 첫 커밋 전에 무엇이 스테이징됐는지 사람이 본다.

수용한 위험. 사용자가 확인한 결정이다.

1. 과거 회차는 읽기 전용 아카이브로만 쓰고 재생 경로를 만들지 않는다. 루브릭과 판정은 APP-561이 새로 짠다.
2. ontology 형식을 보존하지 않고 APP-559 표준 하나로 정규화한다.
3. 우리 회의 전사를 포함해 재배포가 막힌 본문은 커밋하지 않는다.
4. 공개 회의록 아홉을 이관 범위에 넣는다.
5. **AMI 코퍼스를 이관 범위에 넣는다.** 이 이슈는 `words`·`segments`·`abstractive` 까지다.
6. **대화가 사실상 없는 시리즈도 카드와 색인을 넣는다.** 발화 단위는 안 나오지만 회의 간 연결 축의 입력이다. 발화가 0인 것은 `tc39-proposals` 하나였다.
7. **화자 미해결과 화자 없음을 결함이 아니라 다뤄야 할 경우로 둔다.** 억지로 맺지 않고 상태를 색인에 남긴다.
8. **운영 DB에서 뽑은 아홉은 본문을 받는 길을 정하지 않는다.** 원본이 운영 RDS라, 복사 범위를 이관 도중에 정하지 않는다. ontology git에 텍스트가 이미 추적된 `server-candidates-211`도 같다. 원본이 있는 기계에서는 store에 쓰되 추적하지 않는다(구현 중 사용자 결정).
9. **`store/`는 parquet 하나다.** 다음 데이터셋에서 형식을 다시 정하지 않으려는 것이다.
10. **조건별 정책 덮어쓰기를 APP-561에서 이 이슈로 옮긴다.** 이슈를 늘리지 않는다.

## 열린 질문

- [ ] 우리 회의 전사의 본문을 팀 안에서 어떻게 받나. 원본은 운영 RDS `heymoa-postgres`이고 ontology에는 구조만 있다. 운영 발화를 어디까지 복사해도 되는지가 먼저 정해져야 해서 **이 이슈에서 안 닫는다.** 닫히면 카드의 `fetch`만 고치면 된다.
- [ ] `meetings-retraction-cases-60`·`meetings-segments-2222`·`temporal-contract-cases-240`의 본문 위치. 첫째는 개인 기기 `raw/`에만 있고(재구성 대본), 나머지 둘은 `raw/`가 없다. 카드의 `fetch`가 미확인이라고 적는다.
- [ ] 공개 회의록 아홉의 라이선스. 일곱이 최상위에 라이선스 파일이 없다. 확인 전까지 `redistributable: false`이므로 본문을 안 올리고, 확인되면 카드만 고친다.
- [ ] AMI 주석 층 여섯(`dialogueActs`·`argumentation`·`extractive`·`topics`·`namedEntities`·`decision`)을 어느 지표가 쓰나. 정해질 때 읽는다. 이 이슈는 카드와 색인에 있다는 사실만 남긴다.
- [ ] AMI가 전부 영어다. 한국어 자리의 지표를 영어 표본으로 재도 되는 구간이 어디까지인가. APP-561이 지표를 정할 때 답한다.
- [x] `server-items-1032`·`-370`이 카드에 `source: external`인데 `license: internal`이다. **`built_from`이 `public.meeting_items`라 운영 DB에서 뽑은 것이고 `source`가 틀렸다.** 변환은 `built_from`으로 출처를 정하고 원래 `source` 값은 `description`에 남긴다.

## 성공 기준

판정은 PR #158의 검증 절과 heymoa-ai 테스트가 근거다. 기계로 다시 돌리는 명령은 그쪽에 있다.

- [x] 조건의 덮어쓰기 경로가 정책에 없으면(`analysis.sections.overview.effortt`) 띄우기 전에 막히고, 경로를 댄다.
- [x] 덮어쓴 값이 제품 검증을 못 넘으면(`effort: huge`) 띄우기 전에 막힌다.
- [x] 유효한 덮어쓰기가 있는 비교 실험이 띄우기 전 검사를 통과한다.
- [x] 덮어쓰기가 있는 조건과 기준선의 실행 기록 `policy_hashes`가 다르고, 덮어쓰기가 없는 조건은 배포 정책의 해시와 같다. 프롬프트만 바꾼 조건은 `prompt_hashes`가 다르다.

- [x] ontology 열일곱과 공개 회의록 아홉과 AMI가 `datasets/cards/<이름>.yaml`로 있고, `DatasetCard`가 스물일곱을 전부 읽는다.
- [x] `redistributable: false`인 데이터셋의 본문이 저장소 이력에 없다. `git log --all --stat`으로 `datasets/store/` 아래 파일이 커밋된 적이 없음을 확인한다.
- [x] 카드마다 `size`와 실물이 맞는지 검증기가 판정하고, 안 맞는 것이 0건이다.
- [x] ontology를 checkout하지 않은 기계에서 데이터셋 이름 스물일곱을 열거하고 각각의 출처·접근 방법·재배포 가능 여부를 확인할 수 있다.
- [x] 본문이 있는 기계에서 변환이 parquet·jsonl·qrels·회의록 markdown·AMI XML 다섯 종류를 읽어 `store/`를 만들고, `load_sessions`가 회의록 한 시리즈와 AMI 회의 하나가 `TranscriptSession`으로 복원된다. 전사가 있는 데이터셋은 모두 제품 `Transcript` 복원과 실시간 스냅숏 경로를 지나고, ontology 세션의 qrels는 `source_sequence`로 store의 발화를 찾는다.
- [x] AMI 발화의 끝 시각이 세그먼트의 실제 끝이고 꾸며낸 구간이 아니다. 제품 `Transcript`로 복원하면 겹친 발화의 끝이 밀린다(설계 절).
- [x] AMI `abstractive`의 `abstract`·`actions`·`decisions` 세 절이 색인에 참조 항목으로 있고, `segments`의 범위 참조가 안 풀린 항목이 0건이다. 요약 문장은 범위 참조가 아니다.
- [x] 회의록 색인이 문서마다 화자 상태 셋(명단에 있음·명단에 없음·화자 표기 없음)의 건수를 든다. 명단에 없는 화자를 이름으로 추측해 맺은 곳이 없다.
- [x] 본문이 없는 기계에서 같은 실험이 샘플로 물러서고, 실험 기록의 `dataset_origin`이 무엇을 읽었는지 가른다. 샘플이 있는 것은 `synthetic-meetings-2`이고, 샘플이 없는 데이터셋은 띄우기 전에 막힌다.
- [x] `NUMBERS.md`의 철회표에 있는 수마다 그것이 나온 회차 폴더가 `docs/archive/` 아래에 있고, 값·조건·한계·철회 여부를 heymoa-ai만 checkout해서 확인할 수 있다.
- [x] 변환 뒤 카드와 원본 frontmatter를 대조한 표가 있고, 받는 자리가 없어 `description`으로 옮긴 필드가 무엇인지 그 표에 있다. 표는 heymoa-ai `scripts/migration/ontology.py`의 모듈 설명이다. 공개 회의록과 AMI는 카드의 `fetch`(상류 URL·고정 커밋)와 `license`·`source`가 근거다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 반영: heymoa-ai `pro-46/제품-AI-코드-기반-실험-체계-통합` 에 [PR #158](https://github.com/team-minswon/heymoa-ai/pull/158) squash `cdd84ce0`(2026-09-11). spec 은 docs `docs/pro-46/specs` @ `732e88b`.
- 카드 28장(ontology 17·공개 회의록 9·AMI 1·합성 1)과 색인을 커밋했고 검증기가 카드와 실물의 어긋남 0건을 판정했다. `git log --all -- datasets/store` 는 0 파일이다.
- 이관 명령 `scripts.migrate_datasets` 의 `ontology`·`notes`·`ami` 가 store 를 만든다. 전사가 있는 20개 전부를 `load_sessions` → 제품 `Transcript` 복원과 실시간 스냅숏 경로로 돌려 확인했다. ontology qrels 171,722건은 빈 발화를 가리키는 41건을 빼고 전부 맞는 발화로 풀린다. 전사가 없는 8개(구조만 있는 ontology 7, 대화가 없는 `tc39-proposals`)는 띄우기 전에 「읽을 전사가 없습니다」로 막힌다.
- 과거 회차는 `docs/archive/ontology/` 에 있고 `NUMBERS.md` 철회표의 회차 17개 링크가 전부 풀린다. 이관 절차는 heymoa-ai `docs/design/experiments.md` 에 있고 `CLAUDE.md` 가 가리킨다.
- 검증: pytest 2,638 passed(기존 `test_contract.py` 2 실패는 dev 에서도 실패). Codex 교차 리뷰 6회차에 P1·P2 없음, 받은 P2 9건 전부 반영.
- 계획 단계에서 확인한 것: `pyproject.toml` 의 `root_packages = ["heymoa", "benchmarks"]` 라 `scripts/` 는 import-linter 계약 밖이다. 변환 스크립트는 `benchmarks` 공개면만 부르고 `heymoa` 를 직접 안 부르는 것을 검사가 아니라 규율로 지킨다. `datasets/store/` 이력이 비는지는 CI 가 안 보고 사람이 본다.
- 남은 것: 우리 회의 전사 6개(`meetings-sessions-161`·`meetings-retraction-cases-60`·`server-meeting-replay-*`·`server-speaker-*`)를 팀이 받는 길은 원본이 운영 RDS 라 미정이고 지금은 원본 `raw/` 가 있는 기계에서만 store 가 선다. 공개 회의록 일곱 시리즈의 라이선스는 미확인이라 재배포 불가로 둔다. `openjs-cpc` 명단 약 130줄이 발화로 들어간다. AMI 주석 층 여섯은 미사용이다. 루브릭·판정·단가·예산은 [APP-561](../APP-561/spec.md).
