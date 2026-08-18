# APP-423 — heymoa-ai가 `speakerState`를 받아 담당자 지침을 가른다

> [PRO-32 화자 분리](../../prd.md) · 담당 heymoa-ai · 계약 원본 [APP-421](../APP-421/spec.md)
> · **APP-421(server) 보다 먼저 배포한다**

**이 이슈가 없으면 APP-421 이 운영에서 요약을 통째로 죽인다.** 그리고 이 이슈만 먼저 나가도
아무것도 안 깨진다 — 그 비대칭이 이것을 따로 뗀 이유다.

## 왜 APP-421 에서 뗐나

APP-421 의 「하는 것」에 heymoa-ai 몫 두 줄이 적혀 있었다. 계약을 정한 자리와 같은 곳에
있는 것이 자연스러웠는데, **배포 시점이 다르다는 것이 나중에 드러났다.**

```
heymoa-ai   먼저 ─── 안 보내던 필드를 받기 시작한다. 옛 server 와 호환된다
heymoa-server  ↓  ── 보내기 시작한다. ai 가 먼저 나가 있어야 한다
heymoa-web     ↓  ── 화자 UI. 늦는 쪽이 안전하다
```

한 이슈로 묶으면 **「이 이슈를 언제 배포하나」에 답이 둘**이 된다. 이슈는 배포의 단위이기도
하므로 그때는 쪼갠다.

## 지금 무엇이 잘못돼 있나

`sections.yml` 의 `action_items` 지시가 화자 정보 유무와 무관하게 하나다.

```yaml
instruction: |
  위 회의에서 나온 실행 항목을 뽑아라.
  담당자가 분명하면 `민수: 배포 스크립트 수정`처럼 앞에 적는다.
```

「분명하다」의 판정이 모델에게 있다. 그런데 **server 는 `speaker` 를 한 번도 안 보낸다** —
`SegmentPayload` 에 그 필드 자체가 없다. 화자가 누군지 모르는 전사에서 「배포는 제가 할게요」의
「제가」에 모델이 앞 문맥의 이름을 끌어다 붙일 여지가 있다.

> **틀린 담당자가 박히는 것이 담당자가 비는 것보다 나쁘다.** 비어 있으면 사람이 채우지만,
> 틀린 이름은 아무도 의심하지 않는다.

## 계약 — `speakerState`

계약 원본은 [APP-421](../APP-421/spec.md#speakerstate--server--ai) 이다. 여기서는 **받는 쪽**만
정한다.

```json
{ "analysisId": "…", "noteId": "…", "callbackUrl": "…",
  "language": "ko",
  "participants": ["김민수", "지원"],
  "speakerState": "NAMED",
  "segments": [
    { "segmentId": "01K0000000101", "text": "배포는 제가 할게요",
      "startMs": 0, "endMs": 1200, "speaker": "김민수" }
  ] }
```

| `speakerState` | `speaker` 필드 | 실행 항목이 뽑을 수 있는 것 |
|---|---|---|
| **`NONE`** | 없음 | 할 일. **담당자는 못 뽑는다** |
| **`LABELED`** | `"화자 B"` | + 누가 제안하고 누가 반대했나 |
| **`NAMED`** | `"김민수"` | + 담당자 이름 |

### 선택 필드에 기본값 `NONE`

**이것이 이 이슈의 급소다.**

`Wire` 가 `extra="forbid"` 이고 검증 실패를 `validation_error_handler` 가 **400** 으로 바꾼다.
`{code, message}` 계약을 지키려고 그렇게 해 둔 것인데, 그 400 이 server 쪽에서
[특별한 뜻](#server-가-400-을-어떻게-읽나)을 갖는다.

그래서 **필수 필드로 만들면 안 된다.** 필수로 두면 이 이슈를 먼저 배포하는 순간 옛 server 의
요청이 전부 400 이 되어 **순서가 거꾸로 강제된다** — 그러면 어느 쪽을 먼저 내도 깨진다.

```python
speaker_state: SpeakerState = Field(
    default=SpeakerState.NONE,
    description="화자 정보의 수준. 없으면 NONE — 옛 server 는 이 필드를 안 보낸다",
)
```

`populate_by_name=True` 와 `alias_generator=to_camel` 이 이미 있으므로 계약 표기는
`speakerState` 로 자동으로 붙는다.

### server 가 400 을 어떻게 읽나

`AnalysisDispatchHandler.onDispatchFailure` 가 **400 하나만 확정 실패**로 본다.

```
400        → 즉시 FAILED. 재시도 없음. 워치독도 안 줍는다
그 밖 4xx  → 삼키고 워치독에 맡김 (429·배포 중 404 는 회복된다)
5xx·타임아웃 → 삼키고 워치독에 맡김
```

「payload 가 같으면 결과도 같다」는 판단이라 그 자체는 옳다. 다만 그 때문에
**모르는 필드 하나가 그 회의의 요약을 영영 죽인다.** 사람이 [다시 만들기] 를 눌러야 돌아온다.

## 프롬프트 — 조건부 문단 하나

**두 벌로 만들지 않는다.** 두 벌은 갈라진다. `action_items` 지시에 상태별 한 줄을 덧붙인다.

```
NONE     담당자는 본문에 이름이 명시된 경우에만 적는다. 화자를 추측하지 않는다
LABELED  담당자에 화자 라벨을 그대로 적는다. 실명을 지어내지 않는다
NAMED    담당자에 화자 이름을 적는다
```

**`LABELED` 를 `NONE` 으로 접지 않는다.** 실행 항목에 `화자 B` 가 담기면 나중에 이름을 붙이는
순간 채워지고, 그게 사용자에게 **이름을 붙일 이유**가 된다.

### 붙이는 자리가 캐시를 가른다

`section.py` 의 메시지 순서에 이미 이유가 적혀 있다.

```python
[SystemMessage(prompt.text)],          # Langfuse 프롬프트
[HumanMessage(state[TRANSCRIPT])],     # 전사
[HumanMessage(section.instruction)],   # 섹션마다 다른 것은 맨 뒤
```

> **섹션마다 다른 것은 맨 뒤입니다.** 앞에 두면 셋이 같은 전사를 쓰고도 캐시가 한 번도
> 안 걸립니다.

`speakerState` 문단도 **전사 뒤**여야 한다. 앞에 두면 `overview`·`action_items`·`decisions`
셋이 같은 전사를 쓰고도 접두사가 갈려 프롬프트 캐시가 통째로 죽는다.

전사 자체는 상태에 따라 달라진다(`"김민수: …"` / `"화자 B: …"` / `"…"`). 그것은 문제가 아니다 —
캐시는 **한 분석 안에서 세 섹션이 공유**하는 것이고, 재요청은 어차피 새 전사다.

`decisions` 와 `overview` 는 담당자를 안 뽑으므로 **`action_items` 에만 붙인다.** 셋 다 붙이면
`decisions` 의 「담당자가 붙는 문장은 실행 항목으로 보낸다」와 겹쳐 지시가 서로 민다.

## 미연결 화자를 어떻게 싣나

`NAMED` 인데 셋 중 하나만 이름이 붙은 경우가 흔하다. 외부 참석자가 오면 영영 그렇다.

**상태를 낮추지 않는다.** 이름 붙은 화자는 이름으로, 안 붙은 화자는 **라벨(`"화자 C"`)** 로
싣고 `speakerState` 는 `NAMED` 로 둔다. `NAMED` 를 「전원 확인」으로 좁히면 외부 참석자가 낀
회의는 영영 `LABELED` 에 갇힌다.

> **`null` 을 보내지 않는다.** ai 쪽에서 문자열 `"null"` 이 프롬프트에 박히는 사고가 난다.
> 라벨이 없는 경우(diarization 전)에만 키를 통째로 뺀다.

이 규칙은 **보내는 쪽(server)** 이 지킨다. ai 는 받은 것을 그대로 렌더한다 —
`_line()` 이 이미 `speaker` 가 있으면 `"{speaker}: {text}"`, 없으면 `text` 다. **안 고친다.**

## 하는 것

1. `SpeakerState` enum (`NONE`·`LABELED`·`NAMED`)
2. `CreateAnalysisRequest.speaker_state` — 선택, 기본 `NONE`
3. 도메인까지 전달 (`Transcript` 또는 분석 컨텍스트)
4. `action_items` 지시에 상태별 문단 한 줄 — **전사 뒤**
5. 위 넷의 테스트

## 안 하는 것

- **`_line()` 렌더 변경** — 이미 맞다
- **`decisions`·`overview` 지시 변경** — 담당자를 안 뽑는다
- **프롬프트를 상태별로 나누기** — 조건부 문단 하나
- **Langfuse 프롬프트(`analysis/action_items`) 수정** — 지시는 코드에 있고 상태별로 갈려야
  한다. Langfuse 쪽은 정적이라 갈릴 수 없다
- **eval 골든셋에 화자 케이스 추가** — 상태 셋의 출력 차이를 채점하려면 화자 있는 골든셋이
  필요한데 지금 없다. 〔다음에〕

## 다 됐다고 판단하는 기준

| | 해 본다 | 이렇게 나와야 한다 |
|---|---|---|
| A1 | `speakerState` 없이 요청 (**옛 server**) | 200. `NONE` 으로 읽힌다 |
| A2 | `speakerState: "NAMED"` + `speaker` 있는 세그먼트 | 200. 실행 항목에 이름이 붙는다 |
| A3 | `speakerState: "LABELED"` | 실행 항목에 `화자 B` 가 붙는다. **실명이 안 나온다** |
| A4 | `speakerState: "NONE"` + 이름이 본문에 없는 전사 | 담당자가 **비어 있다** |
| A5 | `speakerState: "WRONG"` | 400 `{code, message}` |
| A6 | 세 섹션이 한 분석에서 도는 동안 | **프롬프트 캐시가 걸린다** (`usage_metadata` 의 cached 토큰) |

A6 이 이 이슈에서 가장 놓치기 쉽다. 기능은 멀쩡한데 비용만 세 배가 되고, 그것은 응답을
봐서는 안 보인다.

## 확인 못 한 것

| 무엇 | 어떻게 닫나 |
|---|---|
| **`NONE` 에서 실제로 담당자를 지어내는가** | 지금은 추론이다. 화자 없는 실제 전사로 A4 를 돌려 봐야 안다 |
| `LABELED` 의 `화자 B` 가 사용자에게 쓸모 있나 | 요약에 라벨이 박힌 것을 보고 사람이 이름을 붙이러 가는지 — 실사용 전에는 모른다 |
| 상태 셋의 요약 품질 차이 | eval 골든셋이 없다 (위) |
