# 녹음 중 회의 종료 버튼 비활성 — 중지한 뒤에만 종료

> Linear APP-695 · Done · heymoa-web, Improvement · 생성 2026-09-26 · 완료 2026-09-26
> 프로젝트: 없음

## 배경

[APP-694](https://linear.app/minswon/issue/APP-694/녹음-중-회의-종료-거절-중지한-뒤에만-종료) 로 server 가 녹음 중(`IN_PROGRESS`) 회의의 `meeting-end` 를 409 `MEETING_RECORDING` 으로 거절한다. 지금 web 은 녹음 중에도 모든 멤버에게 「회의 종료」를 그리고(`meeting-controls.tsx` 의 `canEnd`), 녹음자 본인이 누르면 `meeting-end-dialog.tsx` 가 먼저 로컬 녹음을 멈춘 뒤 종료를 부른다. server 가 바뀌면 다른 멤버는 누른 뒤에야 거절을 보고, 녹음자의 「멈추고 바로 종료」 분기는 쓸 데가 없어진다.

## 하는 것

- [ ] `meeting-controls.tsx`: 녹음 중에는 「회의 종료」를 비활성으로 두고 툴팁을 단다. 녹음자에게는 「중지한 뒤 종료할 수 있습니다」, 다른 멤버에게는 `meetingStartedBy` 이름으로 「○○ 님이 기록 중 — 중지한 뒤 종료할 수 있습니다」. `PAUSED` 면 누구나 누를 수 있다.
- [ ] `meeting-end-dialog.tsx`: 녹음 중이면 멈추고 종료하던 분기(`isStopping`·`stopFailed`)를 지운다. 409 `MEETING_RECORDING` 은 화면이 늦은 경우라 안내하고 노트를 다시 받는다.
- [ ] orval 생성 코드 갱신(새 오류 코드), `lib/mocks/db.ts` 의 `meeting-end` 도 녹음 중이면 409.
- [ ] 테스트: `meeting-controls.test.tsx`·`meeting-end-dialog.test.tsx`·`note-panel.test.tsx`.

## 안 하는 것

* 중지 버튼 권한 — 이미 녹음하는 브라우저에만 그린다.
* 「기록이 끝까지 저장되지 못했습니다」 문구 — 브라우저가 죽어 잘린 경우에 계속 맞다.

## 완료 기준

- [ ] 녹음 중에 녹음자·다른 멤버 모두 종료 버튼이 비활성이고 툴팁이 뜬다.
- [ ] 녹음자가 중지하면 두 화면 모두 종료 버튼이 활성이 되고, 다른 멤버가 종료해도 잘림 문구가 안 뜬다.
- [ ] lab QA 두 계정 충돌(S1 새 규칙)과 기본 흐름이 통과한다.

---

* 선행: [APP-694](https://linear.app/minswon/issue/APP-694/녹음-중-회의-종료-거절-중지한-뒤에만-종료)
* 후속: 없음

우선순위 3 Medium: [APP-694](https://linear.app/minswon/issue/APP-694/녹음-중-회의-종료-거절-중지한-뒤에만-종료) 와 같은 이유.
