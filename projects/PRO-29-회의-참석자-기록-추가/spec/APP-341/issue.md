# 회의 목록에서 누가 참석했는지 알 수 없다

> Linear APP-341 · Done · heymoa-web, Feature · 생성 2026-08-02 · 완료 2026-08-02
> 프로젝트: [PRO-29] 회의 참석자 기록 추가

[APP-340](https://linear.app/minswon/issue/APP-340/회의에-누가-참석했는지-기록할-수-없다)이 서버에 참여자를 만듭니다. 이 이슈는 그걸 화면에 붙입니다.

## 이미 있어서 안 만드는 것

`components/ui/avatar.tsx`에 `AvatarGroup`(겹침 `-space-x-2` + `ring-background`)과 `AvatarGroupCount`(`+N` 칩)가 이미 있습니다. 아직 아무도 안 씁니다. 겹침 아바타 컴포넌트를 새로 만들지 않습니다.

멤버 목록도 `GET /v1/workspaces/{workspaceId}/members`가 이미 `userId·name·email·image·role`을 내려줍니다. 드롭다운 소스는 이걸 씁니다.

## 참여자 선택

노트 상세에서 **워크스페이스 멤버를 드롭다운으로 펼쳐 체크박스로 고릅니다.** 닫힐 때(또는 확정 시) `PUT /v1/notes/{noteId}/participants`로 **선택된 전체 목록**을 보냅니다. 서버가 전체 교체라 diff를 계산할 필요가 없습니다.

## 목록 행 재배치

지금 `note-list-row.tsx`는 52px 한 줄이고 `MeetingMeta`가 `max-w-[55%]` 안에서 상태·시작자 아바타·기록시간·상대시각을 나눠 씁니다. 여기에 아바타를 더 밀어 넣으면 제목이 먼저 잘립니다.

**행을 재배치합니다.** 참여자는 겹친 아바타 그룹으로, **진행자(회의 시작자)는 따로** 보여줍니다 — 지금처럼 시작자 아바타 한 칸에 섞지 않습니다.

* 목록: 참여자 최대 **3명** + `+N`. 좁은 화면에서는 숨깁니다
* 상세: 최대 **5명** + `+N`, 넘치면 드롭다운에서 전원 확인

목록에서 3명인 이유는 52px 한 줄에 5개(≈88px)를 넣으면 제목 폭을 그만큼 먹기 때문입니다. 재배치 결과가 5명을 감당하면 5로 올려도 됩니다.

## hover

아바타에 hover하면 **이름 + 이메일**이 뜹니다. 기존 시작자 아바타가 쓰는 `Tooltip`을 그대로 씁니다.

`image`가 있으면 `AvatarImage`, 없으면 `AvatarFallback`에 이름 첫 글자 — 지금 시작자 아바타가 fallback만 쓰는 것과 달리 둘 다 처리합니다.

## 할 일

- [ ] `openapi3.yml` 미러 + `pnpm orval`
- [ ] MSW — `db.ts`에 참여자 상태, `PUT .../participants` 핸들러
- [ ] `note-participants.tsx` — 겹침 아바타 + hover 툴팁 (목록·상세 공용)
- [ ] 멤버 드롭다운 체크박스 + 저장
- [ ] `note-list-row.tsx` 재배치 — 참여자 그룹 + 진행자 분리
- [ ] 노트 상세 헤더에 참여자 표시
- [ ] 테스트 + e2e

## 안 하는 것

* 외부(비멤버) 참석자 — 서버가 안 받습니다
* 참여자 기준 필터·검색
