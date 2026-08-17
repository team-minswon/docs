# APP-414 — `GET /v1/notes/{noteId}/transcript` 전체 스키마

> [APP-414 spec](spec.md) · [PRO-31 PRD §9](../../prd.md#get-v1notesnoteidtranscript--화면이-읽는-유일한-조회)

계약 원본은 **server의 DocsTest가 생성**한다. 아래는 그 목표 모양이고,
[`contracts/specs/openapi3-server.yml`](../../../../contracts/specs/openapi3-server.yml)의
`TranscriptResponse`를 **통째로 대체**한다. `heymoa-web/openapi3.yml`은 미러라 손으로 안 고친다.

## 왜 응답이 하나인가

화면이 필요한 것은 **한 회의의 시간축 전체**다. 발화·공백·화자·봉인을 따로 조회하면
네 응답의 시각이 서로 어긋난 순간이 그려진다. 그리고 heymoa-web의 architecture rule이
**같은 query를 여러 자식이 각각 구독하는 것을 금지**한다.

## 지금과 무엇이 다른가

| 필드 | 지금 | 개정 |
|---|---|---|
| `segments[].transcriptionSessionId` | 있다 | **제거.** 이 필드가 있는 동안 web이 세션 경계로 타임라인을 이어 붙였다 |
| `segments[].startedAtMs` · `endedAtMs` | 세션 시작 기준 | **회의 시작 기준** |
| `segments[].sequence` | 세션 내 순서 | **노트 내 순서** |
| `segments[].speakerLabel` | — | 신설. `null` 허용 |
| `recording` · `diarization` · `gaps[]` | — | 신설 |

## 스키마

```yaml
TranscriptResponse:
  type: object
  required: [success, data]
  properties:
    success: { type: boolean }
    data:
      type: object
      required: [recording, diarization, segments, gaps]
      properties:

        recording:
          type: object
          required: [startedAt, seal, durationMs, audioRetained]
          properties:
            startedAt:     { type: string, format: date-time }   # 회의 축의 원점
            seal:          { type: string, enum: [OPEN, COMPLETE, TRUNCATED] }
            durationMs:    { type: integer, format: int64 }      # OPEN 이면 "지금까지"
            audioRetained: { type: boolean }                     # false 면 PRO-32 가 조립 못 한다

        diarization:
          type: object
          required: [status, speakers]
          properties:
            status:
              type: string
              enum: [NOT_REQUESTED, ASSEMBLING, SUBMITTED, MAPPED, FAILED]
            speakers:                        # MAPPED 이전에는 빈 배열
              type: array
              items:
                type: object
                required: [label, speakingMs, segmentCount, representativeSegmentId, confirmed]
                properties:
                  label:                   { type: string, example: "A" }
                  speakingMs:              { type: integer, format: int64 }
                  segmentCount:            { type: integer }
                  representativeSegmentId: { type: string, minLength: 13, maxLength: 13 }
                  assignedParticipantId:   { type: string, nullable: true }
                  assignedName:            { type: string, nullable: true }
                  confirmed:               { type: boolean }

        segments:                            # 회의 축 오름차순. 한 행이 발화 하나다
          type: array
          items:
            type: object
            required: [segmentId, sequence, text, startedAtMs, endedAtMs]
            properties:
              segmentId:    { type: string, minLength: 13, maxLength: 13 }
              sequence:     { type: integer, format: int64, minimum: 1 }
              text:         { type: string, minLength: 1 }
              startedAtMs:  { type: integer, format: int64, minimum: 0 }  # 첫 토큰
              endedAtMs:    { type: integer, format: int64, minimum: 0 }  # 마지막 토큰
              speakerLabel: { type: string, nullable: true }

        gaps:
          type: array
          items:
            type: object
            required: [gapId, kind, startedAtMs, endedAtMs, startedAt, endedAt]
            properties:
              gapId:       { type: string }
              kind:        { type: string, enum: [PAUSE, CAPTURE, UPLOAD] }
              startedAtMs: { type: integer, format: int64 }
              endedAtMs:   { type: integer, format: int64 }   # 진행 중이면 지금까지 확인된 끝
              startedAt:   { type: string, format: date-time }
              endedAt:     { type: string, format: date-time, nullable: true }
              reason:      { type: string, nullable: true }
```

## 필드마다 조심할 것

### `recording.seal`

`OPEN`은 **오류가 아니다.** 진행 중이거나 아직 판정 안 한 회의다. 새 오류 코드를 만들지 않는다 —
`400` · `401` · `404 NOTE_NOT_FOUND` · `404 WORKSPACE_NOT_FOUND` 그대로다.

### `diarization.status`가 다섯인 이유

`AWAITING_CONFIRMATION`과 `CONFIRMED`가 **빠졌다.** 요약이 화자 확정을 안 기다리므로
그 두 상태에 매달리는 것이 없다. 「몇 명 남았나」는 `speakers[].confirmed`를 세면 나온다.

### `speakers[].confirmed`와 `assignedParticipantId`의 조합

| `assignedParticipantId` | `confirmed` | 뜻 |
|---|---|---|
| `null` | `false` | **아직 안 봤다** |
| `null` | `true` | 봤는데 **참석자 중에 없는 사람**이다 |
| 있음 | `true` | 사람이 붙였다 |
| 있음 | `false` | — **나오지 않는다.** 붙이는 행위가 곧 확정이다 |

**아무것도 이 값에 막히지 않는다.** 요약도 조회도 `confirmed`를 게이트로 쓰지 않는다.

### `segments[].tokens`를 안 내보낸다

저장은 한다(`transcript_segments.tokens` JSONB). 단어별 하이라이트를 만드는 화면이 생기면
그때 연다 — 지금 실으면 **응답 크기가 몇 배가 되는데 읽는 쪽이 없다.**

### `gaps[]`는 겹칠 수 있다

캡처가 끊긴 동안 업로드도 끊긴다. **셋 다 표가 아니라 유도값**이고 응답에서는 구분되지 않는다.
`gapId`는 저장된 행이 없으므로 **유도한 구간에서 결정적으로** 만든다 — 같은 회의를 두 번
조회하면 같은 값이어야 화면의 key가 안 흔들린다. 그래서 `gapId`에 **13자 제약을 안 건다** —
TSID가 아니라 해시다.

### 없는 필드 둘

| | 왜 없나 |
|---|---|
| `segments[].uncertaintyMs` | `captureSamples`로 좌표가 정확해져서 **언제나 0**이다 |
| `gaps[].audioRetained` | **셋 다 거짓**이라 값이 아니라 상수다. 소리가 남는 공백(`STT`)을 안 남기기로 했다 |

`recording.audioRetained`는 **살아 있다** — 그건 회의 전체에 대한 값이고, 옛 노트에서 `false`다.

## 응답 예시

### 정상 — 중지 한 번, 화자 둘

```json
{
  "success": true,
  "data": {
    "recording": {
      "startedAt": "2026-08-18T10:00:00Z",
      "seal": "COMPLETE",
      "durationMs": 1_820_000,
      "audioRetained": true
    },
    "diarization": {
      "status": "MAPPED",
      "speakers": [
        {
          "label": "A", "speakingMs": 940_000, "segmentCount": 128,
          "representativeSegmentId": "0HZX2K7M9Q4AD",
          "assignedParticipantId": "0HZX2K7M9Q4B1", "assignedName": "김민수",
          "confirmed": true
        },
        {
          "label": "B", "speakingMs": 610_000, "segmentCount": 87,
          "representativeSegmentId": "0HZX2K7M9Q4AE",
          "assignedParticipantId": null, "assignedName": null,
          "confirmed": false
        }
      ]
    },
    "segments": [
      {
        "segmentId": "0HZX2K7M9Q4AD", "sequence": 1,
        "text": "그럼 오늘 안건부터 보겠습니다.",
        "startedAtMs": 1_200, "endedAtMs": 4_100,
        "speakerLabel": "A"
      }
    ],
    "gaps": [
      {
        "gapId": "p-0HZX2K7M9Q4AB-612000",
        "kind": "PAUSE",
        "startedAtMs": 612_000, "endedAtMs": 612_000,
        "startedAt": "2026-08-18T10:10:12Z",
        "endedAt": "2026-08-18T10:19:41Z",
        "reason": null
      }
    ]
  }
}
```

**`PAUSE`의 `startedAtMs`와 `endedAtMs`가 같다.** 중지는 회의 축에서 **점**이다 — 축에서
빠지므로 길이를 안 차지한다. 화면이 「9분 29초 중지했습니다」를 그리는 근거는 `startedAt`과
`endedAt`의 **벽시계 차이**다. ([PRD §13 「중지 행만 구간이 아니라 점이다」](../../prd.md#중지-행만-구간이-아니라-점이다))

### 옛 노트 — 마이그레이션만 거친 회의

```json
{
  "success": true,
  "data": {
    "recording": {
      "startedAt": "2026-07-14T04:30:11Z",
      "seal": "COMPLETE",
      "durationMs": 5_412_000,
      "audioRetained": false
    },
    "diarization": { "status": "NOT_REQUESTED", "speakers": [] },
    "segments": [ "…11,240행 중 이 노트의 몫" ],
    "gaps": []
  }
}
```

`seal: COMPLETE` + `audioRetained: false`가 「**전사는 있고 소리는 없다**」를 뜻한다.
`gaps: []`인 이유는 옛 데이터에 `end_reason`이 있어도 「사람이 눌러 멈춤」과 「끊겨서 죽음」이
안 갈리기 때문이다 — [spec.md 「옮기는 것」](spec.md#무엇을-하나) 참조.

## 계약 파일을 언제 고치나

**지금 안 고친다.** PRO-31·PRO-32 전체가 끝난 뒤 [`contracts/specs/`](../../../../contracts/specs/)를
한 번에 손댄다. 이 문서와 [spec.md](spec.md)의 STOMP 절이 그때의 입력이다.
