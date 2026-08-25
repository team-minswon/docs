# 아무도 의도하지 않은 초기화

회의 정보에서 참여자를 **한 명 추가했더니** 전사 화면에 손으로 지정해 둔 화자 이름이 전부
사라지고 A·B·C 로 되돌아갔다.

처음엔 "화자 매핑을 다시 확인시키려는 의도인가" 싶었다. 아니었다. **이 동작을 고른 사람은
없다.** 각각 근거가 문서로 남아 있는 옳은 결정 셋이 있었고, 셋이 만나는 자리를 아무도 안 봤다.

> 이슈: [APP-480](https://linear.app/minswon/issue/APP-480)
> PR: [heymoa-server#162](https://github.com/team-minswon/heymoa-server/pull/162)
> 관련: [APP-421](https://linear.app/minswon/issue/APP-421) 화자에 참석자 연결 도입 · [APP-340](https://linear.app/minswon/issue/APP-340) 회의 참여자 기록 도입

---

## 한 장으로

```mermaid
flowchart TD
    U["참여자 1명 추가"] --> S["ReplaceNoteParticipantsService"]
    S --> D["note_participants 전체 DELETE"]
    S --> I["note_participants 전체 INSERT<br/>(전원 새 TSID)"]

    D --> C["FK ON DELETE CASCADE"]
    C --> X["speaker_assignments<br/>그 노트의 행 전부 삭제"]

    X --> V["DiarizationViewHandler<br/>행이 없다"]
    V --> R["confirmed = false<br/>assignedName = null"]
    R --> W["화면: A · B · C"]

    style D fill:#f4c5a8
    style X fill:#e8a0a0
    style W fill:#c8b8e0
```

지운 것은 서비스 코드가 아니다. **DB 가 지웠다.**

---

## 재현

1. 회의를 끝내고 화자 분리가 끝나기를 기다린다
2. 전사 화면에서 화자 A·B·C 에 참석자를 지정한다
3. 정보 탭에서 참여자를 **한 명 더 체크한다**
4. 전사 화면으로 돌아온다 → 지정한 이름이 전부 없다

참여자를 **바꾸지 않고** 같은 목록을 저장만 해도 똑같이 사라진다. 확인 대화상자도 경고도
없고, 되돌릴 방법도 없다.

---

## 세 개의 옳은 결정

### 1. 전체 교체 API

`PUT /v1/notes/{noteId}/participants` 는 부분 추가·삭제가 아니라 최종 목록 전체를 받는다.
web 의 선택 UI 가 체크박스 목록이라 늘 최종 상태를 알고 있어서, add/remove 두 개를 두는 대신
교체 하나로 정했다. `ReplaceNoteParticipantsService` 주석에 근거가 남아 있다.

계약으로서는 맞다. 문제는 **구현이 계약을 글자 그대로 따랐다는 것**이다 — 전체 교체라고 해서
전체를 지우고 다시 넣었다.

### 2. `participant_id` 는 계정이 아니라 참여 기록을 가리킨다

`speaker_assignments.participant_id` 는 `users.id` 가 아니라 `note_participants.id` 다.
`V27__speaker_assignments.sql` 에 이유가 적혀 있다 — 나중에 계정 없는 외부 참석자를 열 때
`note_participants.user_id` 만 nullable 로 내리면 되고 이 열은 안 바뀐다.

이것도 맞다. 이번 결함의 원인은 **열이 무엇을 가리키느냐가 아니라 그 행이 왜 사라지느냐**다.

### 3. `ON DELETE CASCADE`

```sql
CONSTRAINT fk_speaker_assignments_participant
  FOREIGN KEY (participant_id) REFERENCES note_participants (id) ON DELETE CASCADE
```

회의에서 빠진 사람의 화자 연결은 끊겨야 한다. 참여 기록이 없는 사람이 회의록에 이름을 달고
있으면 그게 더 나쁜 상태다. **진짜 제거일 때는 이게 정확히 맞는 동작이다.**

### 셋이 만나는 자리

```mermaid
sequenceDiagram
    participant W as heymoa-web
    participant S as ReplaceNoteParticipantsService
    participant P as note_participants
    participant A as speaker_assignments

    Note over A: A→민수, B→지훈, C→서연

    W->>S: PUT participants [민수, 지훈, 서연, 태현]
    S->>P: DELETE WHERE note_id = ?
    Note over P: 민수·지훈·서연 행도 함께 사라짐
    P-->>A: CASCADE
    Note over A: 세 행 전부 삭제
    S->>P: INSERT 4행
    Note over P: 민수·지훈·서연도 새 TSID
    S-->>W: 참여자 4명 (성공)
    Note over A: 비어 있음
```

CASCADE 는 「이 사람이 회의에서 빠졌다」와 「이 사람은 그대로인데 행이 새로 생겼다」를
**구분할 방법이 없다.** 전체 교체가 후자를 전자처럼 보이게 만들었을 뿐이다.

응답은 성공이다. 참여자 4명이 정상적으로 돌아온다. **실패한 것은 아무 데서도 안 보인다.**

---

## 왜 안 잡혔나

단위 테스트는 있었다. 그리고 **결함을 그대로 명세로 박아두고 있었다.**

```kotlin
it("기존 참여자를 지우고 요청한 목록으로 다시 넣는다") {
    ...
    verify(exactly = 1) { participantRepository.deleteAllByNoteId(NOTE_ID) }
}
```

MockK 로 짠 테스트라 `NoteParticipantRepository` 가 목이고, DB 가 없다. CASCADE 는 Postgres 가
하는 일이라 **목으로는 영원히 안 보인다.** 테스트는 통과했고, 통과한 채로 결함을 지켰다.

여기서 얻을 것은 "테스트를 더 짜자"가 아니다. **선언적 제약(FK·CASCADE·UNIQUE)에 기대는
동작은 그 제약이 실제로 도는 곳에서 확인해야 한다**는 것이다. 애플리케이션 코드만 보면
`ReplaceNoteParticipantsService` 는 화자에 대해 한 글자도 언급하지 않는다. 두 도메인을 잇는
것은 스키마뿐이고, 스키마는 목이 흉내 내지 않는다.

---

## 고친 것

받는 계약은 전체 교체 그대로 두고, **저장만 차집합으로** 바꿨다.

```mermaid
flowchart LR
    R["요청 목록"] --> DIFF{"현재 목록과<br/>비교"}
    C["현재 목록"] --> DIFF

    DIFF -->|"양쪽에 있음"| K["건드리지 않음"]
    DIFF -->|"현재에만 있음"| D["그 행만 DELETE"]
    DIFF -->|"요청에만 있음"| I["그 행만 INSERT"]

    K --> KS["participant_id 유지<br/>→ 매핑 유지"]
    D --> DS["CASCADE 발동<br/>→ 그 사람의 화자만 풀림"]
    I --> IS["새 후보 추가<br/>→ 아직 미지정"]

    style K fill:#bfe0c8
    style KS fill:#bfe0c8
    style DS fill:#f4d6a8
```

바뀐 곳은 `ReplaceNoteParticipantsService` 한 곳과 그 저장소 계약이다. 스키마는 안 바꿨고
API 계약도 heymoa-web 도 안 바꿨다.

### 딸려 나온 정리

`NoteParticipantRepositoryImpl` 에 있던 `flush()` 를 걷어냈다. 그게 있던 이유는 Hibernate 가
INSERT 를 DELETE 보다 먼저 내보내서, 같은 `(note_id, user_id)` 를 다시 넣을 때 아직 살아 있는
행과 `uk_note_participants_note_user` 에서 부딪히기 때문이었다.

차집합이면 **삭제 집합과 삽입 집합이 정의상 겹치지 않는다.** 충돌할 수가 없으니 flush 로
순서를 강제할 이유도 없다. 전체 교체가 만들어낸 문제를 전체 교체를 없애서 지웠다.

---

## 기대 동작

| 참여자를 이렇게 바꾸면 | 화자 매핑은 |
| --- | --- |
| 한 명 추가 | 전부 유지. 추가된 사람은 아직 아무 화자에도 안 붙음 |
| 한 명 제거 | 그 사람에게 붙어 있던 화자만 미지정으로. 나머지 유지 |
| 바꾸지 않고 재저장 | 전부 유지 |
| 전원 제거 | 이름 붙은 매핑은 전부 사라짐 |
| 무엇을 하든 | `participant_id IS NULL`(「참석자 아님」 확정)은 남음 |

마지막 줄이 중요하다. `participant_id` 가 `NULL` 인 행은 FK 가 가리키는 대상이 없어서
**결함이 있던 시절에도 살아남았다.** 그래서 사용자가 실제로 본 화면은 "전부 초기화"가 아니라
「이름은 전부 사라졌는데 참석자 아님 표시만 남아 있는」 더 헷갈리는 상태였다.

---

## 검토하고 버린 것

### `participant_id` 를 `user_id` 로 바꾼다

행이 새로 생겨도 `user_id` 는 그대로니 매핑이 안 깨진다. 하지만 계정 없는 외부 참석자를 여는
설계(`V27` 주석)를 정면으로 깬다. 스키마 이관도 필요하다.

무엇보다 **원인을 잘못 짚는다.** 문제는 열이 무엇을 가리키느냐가 아니라 참여 기록 행이
불필요하게 지워지는 것이다. 행이 안 지워지면 지금 열로도 아무 문제가 없다.

### `ON DELETE CASCADE` 를 `SET NULL` 로 바꾼다

`participant_id IS NULL` 은 이미 의미가 찼다 — **「참석자 중에 없다」로 사람이 확정한 값**이다.
여기에 「시스템이 끊었다」를 같은 값으로 넣으면 둘을 구분할 수 없고, 「아직 아무도 안 봤다」를
세는 근거가 무너진다. 남은 화자를 못 세면 확인 배너가 입을 다물 방법이 없다.

되돌릴 값을 따로 두지 않은 것은 [APP-421](https://linear.app/minswon/issue/APP-421) 의 명시적
판단이고, 그 판단은 지금도 유효하다.

### 참여자 저장 전후로 매핑을 백업했다 복원한다

`user_id` 기준으로 떠 놨다가 새 `participant_id` 로 다시 붙이는 방법. 동작은 한다. 다만
"지웠다가 되살린다"를 애플리케이션이 떠안는 것이고, **애초에 안 지우면 되는 일**이다.

---

## 복구되지 않는 것

**이미 사라진 매핑은 되살릴 수 없다.** 행이 삭제됐고 되돌릴 기록이 없다. 감사 로그도
soft delete 도 없는 표라서, 어떤 화자에 누가 붙어 있었는지 남은 흔적이 없다.

해당 노트들은 사용자가 다시 지정해야 한다. 이 결함은 조용히 동작해서 **몇 건이 영향을
받았는지도 셀 수 없다** — 실패 로그가 남지 않았고, 성공 응답만 남았다.

---

## 남는 질문

- **왜 이 조합을 아무도 안 봤나.** `speaker_assignments` 를 만든 [APP-421](https://linear.app/minswon/issue/APP-421) 시점에 `ReplaceNoteParticipantsService` 는 이미 있었다. 새 표가 기존 표를 FK 로 가리킬 때 **그 기존 표를 누가 어떻게 지우는지** 확인하는 절차가 없다.
- **비슷한 자리가 더 있나.** `ON DELETE CASCADE` 로 다른 표를 가리키면서, 그 대상 표에 전체 삭제 후 재삽입 경로가 있는 조합을 한 번 훑어볼 값어치가 있다.
- **사용자에게 알렸어야 하나.** 참여자를 제거해서 화자 연결이 실제로 끊길 때는 지금도 조용하다. 「지훈 님을 빼면 화자 B 의 이름이 없어집니다」를 보여줄지는 별도 판단이다.
