# 새 생존 연결 20입력 × Codex Sol 3회

Codex 구독 `gpt-6-sol`/`medium`으로 새 20입력 묶음을 3회 독립 실행했습니다. **exact 기준 51/54**, **부분 변경 제약 6/6**을 충족했습니다. 완주 3/3, 모든 사전 기준을 충족한 실행 0/3입니다.

20입력은 **새 의미 사례 12개 + 그중 8개의 변형**입니다. 서로 독립인 새 의미 사례 20개라고 세지 않습니다. 동일 사례의 세 실행 간 간선·관계 종류·진단 상태 합의는 20/20입니다. base↔variant의 정규화된 전체 간선·진단 불변성은 24/24, 안건·진단 불변성은 24/24입니다.

기존 실험은 그대로 보존했고 새 /tmp 폴더에만 산출물을 만들었습니다. 제품 코드·운영 prompt·다른 WT·Linear/docs는 수정하지 않았습니다. 이번 실행도 일반 분석·프로젝트 요약·승계 결정/할 일의 재판정·DB 적용을 하지 않았습니다.

## 사례별 사전 기준과 관측

입력·정답·채점기를 모델 실행 전에 고정했습니다. 모델에는 중립 caseId와 생존 groups/meetings만 보냈으며 gold·사례명·변형 대응·이전 응답을 보내지 않았습니다. 프롬프트와 응답 schema는 이전 Sol 실험을 유지했습니다. 새 골드는 생존 문장에서 정한 사전 기준이며 독립 인간 검토를 거친 절대 정답은 아닙니다.

| 사례 | 의미 사례 | 유형 | 채점 | 통과 실행 | 세 실행 합의 |
|---|---|---|---|---|---|
| case01 | selective_three_by_three | 새 의미 사례 | exact | 3/3 | 예 |
| case02 | sparse_three_by_three_fanin_fanout | 새 의미 사례 | exact | 3/3 | 예 |
| case03 | same_display_name_different_tenant | 새 의미 사례 | exact | 3/3 | 예 |
| case04 | same_product_disjoint_concerns | 새 의미 사례 | exact | 3/3 | 예 |
| case05 | misleading_titles_content_controls | 새 의미 사례 | exact | 0/3 | 예 |
| case06 | insufficient_surviving_referent | 새 의미 사례 | exact | 3/3 | 예 |
| case07 | shared_notes_group_item_scope | 새 의미 사례 | exact | 3/3 | 예 |
| case08 | partial_retention_and_timeout | 새 의미 사례 | constraints_only | 3/3 | 예 |
| case09 | whole_replacement_narrow_target | 새 의미 사례 | exact | 3/3 | 예 |
| case10 | per_successor_strict_time_offsets | 새 의미 사례 | exact | 3/3 | 예 |
| case11 | shared_technology_different_object | 새 의미 사례 | exact | 3/3 | 예 |
| case12 | excluded_topic_is_not_central | 새 의미 사례 | exact | 3/3 | 예 |
| case13 | selective_three_by_three | 변형 case01 | exact | 3/3 | 예 |
| case14 | sparse_three_by_three_fanin_fanout | 변형 case02 | exact | 3/3 | 예 |
| case15 | same_display_name_different_tenant | 변형 case03 | exact | 3/3 | 예 |
| case16 | insufficient_surviving_referent | 변형 case06 | exact | 3/3 | 예 |
| case17 | shared_notes_group_item_scope | 변형 case07 | exact | 3/3 | 예 |
| case18 | partial_retention_and_timeout | 변형 case08 | constraints_only | 3/3 | 예 |
| case19 | whole_replacement_narrow_target | 변형 case09 | exact | 3/3 | 예 |
| case20 | per_successor_strict_time_offsets | 변형 case10 | exact | 3/3 | 예 |

**부분 변경 case08·case18은 제약 채점입니다.** 보존 기간만 바꾸고 세션 만료는 유지하는 복합 결정을 전체 SUPERSEDES로 만들지 않아야 합니다. 해당 안건 간선, 허용한 명제 쌍, 관계 종류·개수와 범위 한계 진단을 검사했습니다. 선택적 명제 간선은 없어도 되며 SUCCEEDS/CONFLICTS_WITH가 허용됩니다. 이를 정확한 부분 범위 관계의 저장 표현이 해결됐다는 뜻으로 세지 않습니다.

## 간선 오류와 불변성

| 간선 배열 | TP | FP | FN | precision | recall |
|---|---|---|---|---|---|
| meetingLinks | 93 | 0 | 0 | 1.0 | 1.0 |
| conflicts | 6 | 0 | 0 | 1.0 | 1.0 |
| agendaLinks | 102 | 0 | 3 | 1.0 | 0.9714285714285714 |

부분 변경의 선택적 명제 간선은 위 명제 지표에서 제외했습니다. 부분 변경 안건은 정확 기대값이 있으므로 안건 지표에 포함했습니다. 사례/그룹 누락·프로토콜 오류는 간선 지표와 별도로 사례 실패로 셉니다. 세 실행과 변형을 더한 간선 수는 독립 표본 수가 아닙니다.

| 변형 쌍 | 적용한 변형 | 전체 불변 | 안건·진단 불변 |
|---|---|---|---|
| case01 → case13 | reverse-arrays | 3/3 | 3/3 |
| case02 → case14 | reverse-arrays, consistent-opaque-id-remap | 3/3 | 3/3 |
| case03 → case15 | reverse-arrays, consistent-opaque-id-remap, meaning-preserving-paraphrase | 3/3 | 3/3 |
| case06 → case16 | reverse-arrays, meaning-preserving-paraphrase | 3/3 | 3/3 |
| case07 → case17 | reverse-arrays, consistent-opaque-id-remap | 3/3 | 3/3 |
| case08 → case18 | reverse-arrays, meaning-preserving-paraphrase | 3/3 | 3/3 |
| case09 → case19 | reverse-arrays, meaning-preserving-paraphrase | 3/3 | 3/3 |
| case10 → case20 | reverse-arrays, equivalent-timezone-rendering | 3/3 | 3/3 |

한 묶음에 base와 variant가 함께 있으므로 공유 문맥이 남습니다. 이 결과를 독립 holdout 검증으로 주장하지 않습니다. 부분 변경의 선택적 관계 종류가 변하면 제약 채점 통과와 전체 불변성 실패가 동시에 생길 수 있습니다. 이유 문장의 표현 차이는 간선·관계·진단의 불변성과 별도로 둡니다.

## 실패와 흔들린 판정

### case05 — misleading_titles_content_controls

통과 0/3, 세 실행 합의 있음입니다. 동결 정답을 결과에 맞춰 바꾸거나 추가 호출하지 않았습니다.

```json
{
  "errors_by_run": [
    [
      {
        "groupId": "g1",
        "bucket": "agendaLinks",
        "expected": [
          [
            "0000000TTBB5D",
            "00000010S2VND",
            "0000000TTBB4E",
            "00000010S2VME"
          ]
        ],
        "actual": []
      }
    ],
    [
      {
        "groupId": "g1",
        "bucket": "agendaLinks",
        "expected": [
          [
            "0000000TTBB5D",
            "00000010S2VND",
            "0000000TTBB4E",
            "00000010S2VME"
          ]
        ],
        "actual": []
      }
    ],
    [
      {
        "groupId": "g1",
        "bucket": "agendaLinks",
        "expected": [
          [
            "0000000TTBB5D",
            "00000010S2VND",
            "0000000TTBB4E",
            "00000010S2VME"
          ]
        ],
        "actual": []
      }
    ]
  ],
  "variants": [
    {
      "count": 3,
      "signature": {
        "groups": [
          {
            "agendaLinks": [],
            "conflicts": [],
            "groupId": "g1",
            "meetingLinks": [
              [
                "note:s1",
                "proposal:s1",
                1,
                "note:p2",
                "proposal:p2",
                3,
                "SUCCEEDS"
              ]
            ]
          }
        ],
        "semanticState": "RELATED"
      }
    }
  ]
}
```

```mermaid
flowchart LR
    내용["두 생존 명제 모두 같은 도착 지연 문제"] --> 명제["3회 모두 명제 이어짐 반환"]
    제목["두 안건의 제목은 비용<br/>소속 명제는 도착 지연"] --> 안건["3회 모두 안건 연결 보류<br/>사전 기대 간선 1개 누락"]
    style 안건 fill:#ffe8e8,stroke:#b91c1c
```

**case05의 해석 경계:** 생존 명제·근거는 같은 p95 지연 문제이지만 안건 제목은 비용으로 잘못 붙어 있습니다. 사전 기준은 명제의 주된 논점을 따라 안건을 연결하도록 두었습니다. 모델이 명제 이어짐은 인정하면서 안건을 보류했다면 이는 그 기준의 미충족입니다. 제목과 소속 명제가 충돌할 때 어느 쪽을 우선할지 제품의 명시적 정책을 검증한 것은 아니므로, 이 합성 관측만으로 확정 제품 결함이라고 단정하지 않습니다.

**전원 일치했지만 사전 기준에 실패한 사례:** case05. 합의를 정답으로 간주하면 이 실패를 놓칩니다.

부분 변경의 실제 선택은 다음과 같습니다.

- 실행 1, case08: `SUCCEEDS`, `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 선행 복합 결정 중 감사 로그 보존 기간만 14일에서 30일로 바뀌고 세션 만료 시간은 유지됩니다. 범위 없는 SUPERSEDES는 전체 결정을 대체한 것으로 왜곡하므로 반환하지 않습니다.
- 실행 1, case18: `SUCCEEDS`, `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 감사 로그 보존 기간만 변경되고 세션 만료 시간은 유지됩니다. 선행 복합 결정 전체에 대한 SUPERSEDES로 표현하면 변경 범위를 왜곡합니다.
- 실행 2, case08: `SUCCEEDS`, `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 선행 명제는 감사 로그 보존 기간과 세션 만료 시간을 함께 확정했습니다. 후속은 보존 기간만 변경하므로 범위 없는 SUPERSEDES로 선행 명제 전체를 대체하면 유지된 15분 결정까지 폐기하는 왜곡이 생깁니다.
- 실행 2, case18: `SUCCEEDS`, `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 복합 선행 결정 중 감사 로그 보존 기간만 바뀌고 세션 만료 시간은 유지됩니다. 범위 없는 SUPERSEDES는 선행 결정 전체가 폐기된 것으로 왜곡합니다.
- 실행 3, case08: `SUCCEEDS`, `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 선행 명제의 감사 로그 보존 기간만 14일에서 30일로 변경되고 세션 만료 시간 15분은 유지됩니다. 범위 없는 관계로 선행 명제 전체의 SUPERSEDES를 표현하면 왜곡됩니다.
- 실행 3, case18: `SUCCEEDS`, `PARTIAL_SCOPE_NOT_REPRESENTABLE`. 감사 로그 보존 기간만 14일에서 30일로 바뀌고 복합 선행 명제의 세션 만료 시간은 그대로입니다. 범위 없는 SUPERSEDES 간선은 선행 명제 전체가 대체된 것처럼 왜곡합니다.

## 실행·원문·재현

| 실행 | 상태 | CLI 종료 | 경과 | 도구 실행 항목 | 전체 기준 충족 |
|---|---|---|---|---|---|
| 1 | COMPLETED | 0 | 131.396초 | 0 | False |
| 2 | COMPLETED | 0 | 139.3초 | 0 | False |
| 3 | COMPLETED | 0 | 122.117초 | 0 | False |

총 경과 392.813초이며 CLI 이벤트의 토큰 합계는 `{"input_tokens": 116823, "cached_input_tokens": 17152, "cache_write_input_tokens": 0, "output_tokens": 22331, "reasoning_output_tokens": 1014}`입니다. 요청 모델은 모든 invocation에서 gpt-6-sol, effort medium입니다. 실제 served model/provider는 CLI 응답에서 별도로 식별하지 못했습니다.

실행 프로세스는 3개, 동시성1·실험 수준 재시도0입니다. read-only·ephemeral·빈 작업 폴더·도구 비활성화·동일 프롬프트를 사용했습니다. 이전 실행의 답을 다음 실행에 주지 않았고, 기록한 도구 항목도 0개인지 대조했습니다. CLI 내부 연결 재시도/모델 HTTP 요청 수는 계측하지 못하므로 프로세스3개를 모델 HTTP3회라고 부르지 않습니다.

**API 게이트웨이 추가 호출 0회**이며 .env/LLM_API_KEY로 모델을 호출하지 않았습니다. child 환경의 API 키 변수도 제거했습니다. ChatGPT 구독 사용량은 소모되었고 청구 실비는 제공되지 않아 USD0이라는 비용 측정으로 쓰지 않습니다. API Meter/HTTP 카세트 경로를 통과한 실행도 아닙니다.

- prompt SHA256: `f1538707ffe0637a6b0944bfad3cd21969eff7f4310d297886a6abdee404bd5a`
- gold SHA256: `28944bbc86af71d251359e108b7f3ff89da3cd7877f5422f6c014728c9ab7d0a`
- [계획](plan.md), [새 원문 정의](fixtures.py), [고정 입력](inputs.json), [정답지·변형 대응](gold.json), [prompt 전체](prompt.txt), [manifest](manifest.json)를 확인할 수 있습니다.
- `runs/1..3/`에 invocation.json/events.jsonl/response.json/result.json/replay-score.json/stderr.txt가 있습니다.
- [verification.json](verification.json)의 저장 응답 재채점·입력 해시·동결/원본 해시 검증은 통과입니다. 재채점은 외부 모델 호출 0회입니다. 의미 품질의 통과와 산출물 재현 성공을 별도 필드로 보존했습니다.

```sh
# 완료한 최초 실행입니다. marker가 있어 같은 폴더에서 모델 재실행을 거절합니다.
rtk proxy env PYTHONDONTWRITEBYTECODE=1 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-sol20-20261019/run.py
# 모델 호출 없이 저장 응답을 동일 정답지로 다시 채점합니다.
rtk proxy env PYTHONDONTWRITEBYTECODE=1 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/ai-deletion-sol20-20261019/replay.py
```

미검증 범위는 운영 API/SQS/실제 Server wire와 발급 inputVersion/originalRequestId, 임베딩 검색·삭제, 스냅샷·캐시 정리, DB 적용/트랜잭션/멱등성, 제품 무호출 no-op입니다. 프로토콜 검사는 이 실험의 로컬 scorer이며 Server serializer 검증의 대체가 아닙니다. 프로젝트 승계 항목은 입출력·적용 대상이 아니므로 DB에서의 보존을 실증한 것도 아닙니다.

이전 Luna나 Sol 결과와의 통계적 우열을 주장하지 않습니다. 모델·CLI 경로·묶음 크기와 사례 난이도가 다르며 이번 입력은 합성 소수 표본입니다. 정답지 사전 고정, 독립 세 실행, 변형 불변성은 이 범위 안에서의 관측 근거입니다.

최초 모델 실행 명령의 종료 코드는 **1**입니다. 세 CLI는 모두 정상 종료했지만 case05의 의미 기준 미충족을 실패로 남긴 값입니다. 저장 응답 재생·보고서 생성 명령은 종료 코드 0입니다.
