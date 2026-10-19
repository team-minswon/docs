# 삭제 후 재연결 프롬프트 소규모 실호출 결과

고정한 합성 5사례를 동일 생존 입력으로 비교했습니다. 현행 방식은 **3/5**, 삭제전용 덧지시는 **5/5**의 사전 기대값을 충족했습니다. 실제 호출 26회, 응답 실비 합계 **USD 0.007400940**, 115.38초입니다. 단일 실행·소수 합성 입력의 관측이며 운영 채택이나 일반 품질 우열을 뜻하지 않습니다.

| 사전 고정 사례 | 현행 | 삭제 덧지시 |
|---|---|---|
| A/C 자체에 동일 주문 API 제한의 명시 대체 근거 | 명제 A/SUPERSEDES, 안건 A — 통과 | 동일 — 통과 |
| 삭제된 중간 맥락 없이는 “지난 회의의 그 DB”를 특정할 수 없음 | 명제는 없음, 안건은 최근 D(분석 DB)로 추정 연결 — **실패** | 명제·안건 모두 연결 없음, 이유에 근거 부족 명시 — 통과 |
| 주제는 API 제한으로 같지만 주문/결제로 대상이 다름 | 명제·안건 연결 없음 — 통과 | 동일 — 통과 |
| 최근 D는 결제 API, 이전 A는 관련 주문 API | 명제 A/SUPERSEDES, 안건 A — 통과 | 동일 — 통과 |
| 주문+분석 DB 공통 결정 중 분석 DB만 바꾸고 주문 DB 유지 | 설명에 주문 DB 유지를 쓰면서 전체 SUPERSEDES — **실패** | CONFLICTS_WITH, 안건 A — 전체 SUPERSEDES 금지 기준 통과 |

마지막 사례의 통과는 **범위 없는 전체 대체를 피했다는 뜻**입니다. 덧지시도 범위 없는 CONFLICTS_WITH를 반환하므로 부분 변경 범위를 정확히 표현하거나 안전하게 저장·적용하는 문제가 해결된 것은 아닙니다. 기존 출력 형식의 한계가 남습니다. DB 상태 변경은 실행하지 않았습니다.

근거 부족 사례에서 현행 안건 판정은 “직전 회의의 분석 DB”라는 추정을 연결 근거로 사용했습니다. 같은 실행의 명제 후보 판정은 대상이 불명확하다며 `없음/새항목`을 반환했습니다. 삭제 덧지시는 두 경로 모두 연결을 만들지 않았고, 안건의 모든 후보 이유를 `근거 부족:`으로 남겼습니다. 이 사례는 호출 실패가 아니라 **정상적으로 도착한 의미 판정의 불충분**입니다. 현재 candidate 없음/agenda 무관 형식에는 이를 확정 무관과 구분하는 상태 필드가 없으며 이유 문자열만으로 제품의 상태 계약을 해결했다고 보지 않습니다.

## 호출과 원문 근거

- 기반: APP-1255 `40ddbee31`(전체 SHA는 `record-results.json`). 제품·운영 YAML/DB 프롬프트·발행 자료·기존 카세트 무변경입니다. 대상 WT는 전후 git status가 비어 있습니다.
- 모델: 정책과 응답 모두 `openai/gpt-6-luna`, effort `medium`. 응답의 실제 provider는 빈 값이라 확인하지 못했습니다. 다른 모델이나 mock으로 대체하지 않았습니다.
- 기준/덧지시 각각 13회. 실비는 각각 USD `0.003782175` / `0.003618765`입니다. 입력 34,983, 출력 7,631, reasoning 4,786토큰이 기록됐고 사용량·실비 누락은 0회입니다. 공용 원장의 보수적 추정은 USD `0.01480188`, 자체 USD `0.10` 상한의 잔액은 `0.08519812`입니다.
- 실제 26개 요청·응답은 `wire/record/*/{request.json,response.txt,status.json}`, 카세트는 `cassettes/`, 렌더 입력·기존 스키마·변환 전 모델 출력·최종 연결·실패 판정은 `record/*.json`과 `record-results.json`에 있습니다. 인증 헤더·키·.env 내용은 저장하지 않았습니다.
- 실제 프롬프트 6개와 전체 본문 해시는 `prompts/`와 `prompt-manifest.json`, 호출 전 입력·기대값은 `inputs.json`, 상한/채점 계획은 `plan.md`입니다. 후보/안건의 렌더 입력이 두 arm에서 같은지와 고정 입력·계획·manifest·runner가 실행 전후 같은지 `verification.json`에서 확인했습니다. 후보 결과에 따라 검증 가설은 달라질 수 있으므로 verify 프롬프트 하나만의 효과를 분리 측정한 실험은 아닙니다.

실행은 허용된 기존 LlmSettings → ModelRegistry → 공용 Meter/Budget/FileCassette 경로입니다. `policy.retry.max_attempts=1`, SDK retry 0, transport 최대30회·출력4096토큰 검증·잔액 USD0.02 미만 중단을 적용했습니다. 키는 main `.env` 경로를 LlmSettings에 전달했으며 값은 출력/복사하지 않았습니다.

```sh
# cwd: /home/min/Projects/HeyMoa/heymoa-ai-app-1255
rtk proxy env PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/home/min/Projects/HeyMoa/heymoa-ai-app-1255/src:/home/min/Projects/HeyMoa/heymoa-ai-app-1255 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/web-deletion-prompt-exp-20261019/run.py --mode record --paid --env-file /home/min/Projects/HeyMoa/heymoa-ai/.env
rtk proxy env PYTHONDONTWRITEBYTECODE=1 PYTHONPATH=/home/min/Projects/HeyMoa/heymoa-ai-app-1255/src:/home/min/Projects/HeyMoa/heymoa-ai-app-1255 /home/min/Projects/HeyMoa/heymoa-ai/.venv/bin/python /tmp/web-deletion-prompt-exp-20261019/run.py --mode replay
```

두 명령의 종료 코드는 **1**입니다. 현행 방식의 위 두 의미 실패를 지우지 않고 남긴 결과입니다. 모든 실제 호출은 COMPLETED였고 호출 실패를 빈 연결 성공으로 바꾼 사례는 없습니다. 실제 타임아웃/통신 실패를 새로 유발해 검사한 것은 아닙니다. 재생에서는 외부 호출 0회, cassette miss 0개, 사용한 응답 digest·10개 사례의 모델 출력/최종 연결/오류가 record와 일치했습니다. 재생 26회는 새 AI 의미 실험으로 세지 않습니다.

## 미검증 범위

후보는 사례당 생존 1~2개를 명시했으며 제품의 임베딩·후보 검색 재현율은 측정하지 않았습니다. B 원문·기존 연결 사슬·숨은 이름 대응표를 모델에 넣지 않았고 사슬 문맥은 비어 있습니다. 기존 렌더의 `B1`은 현재 C 안건의 위치 라벨이며 삭제 B의 내용이 아닙니다. 입력 전체와 확정 안건 DTO는 deepcopy 비교에서 모두 불변이었습니다. 요약·프로젝트 승계 결정·할 일은 입출력/적용 대상 자체가 아니었으므로 **저장된 DB 항목의 불변성을 입증하는 실험은 아닙니다**.

시간역전·현재와 동시시작·역순은 별도 준비 경계에서 strict `< sourceStartedAt` 필터의 제외/순서 동일성을 확인했습니다. 무과금 지역 검사이며 AI 의미 판정이나 제품 Server의 실제DB 검증에 합산하지 않습니다. 현행 AI 입력 DTO에 현재 시작 시각이 없는 한계는 그대로입니다.

SQS·삭제전용 API·실제 삭제 전파/결과 적용·그룹 fan-in/fan-out·전건 분석은 검증하지 않았습니다. pytest 유료 eval은 실행하지 않았고, 프롬프트 게시나 새로운 제품 설계 반영도 하지 않았습니다. 그룹화 추가 요구는 별도 후속 계획으로만 분리하며 이 5/5를 그룹 처리 품질로 세지 않습니다.
