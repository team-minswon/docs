# 제품 용어집 (한국어 · 영어)

> **사용자 검토 대상.** 사용자가 자리에 없을 때 추천안으로 정한 초안이다. 확정 전까지 바뀔 수 있고, 바뀌면 이 파일과 언어 파일을 같이 고친다.

제품 면 언어 파일(`heymoa-web/messages/<ko|en>/*.json`)과 사용 가이드(`content/help/**`)가 같은 단어를 쓰게 하는 정본이다. 코드 쪽에 사본을 두지 않는다.

표기 출처는 이미 공개된 영어 문구다. **랜딩**은 `messages/en/landing.json`, **가이드**는 `content/help/en/**`(heymoa-web APP-1285 브랜치 `30f376ba` 기준). 출처가 없는 표기는 「새로」라고 적었다.

## 쓰는 법

- 버튼·메뉴·탭 이름은 Sentence case다(「Finish review」, 「Set due date」). 제품 고유 이름(HeyMoa, MCP, Linear)만 대문자로 시작한다
- 화면 이름(탭·버튼)을 문장 안에서 가리킬 때 가이드는 `**[Summary]**`처럼 쓴다. 대시보드 문구는 따옴표 없이 쓴다
- 복수형은 ICU `plural`로 쓴다(`{count, plural, one {# task} other {# tasks}}`). 숫자 뒤 한국어 단위(「개」「건」「명」)를 영어로 옮길 때 단위 명사를 붙인다
- 영어 화면에서 「~해 주세요」는 명령문으로 짧게 쓴다(「다시 시도해 주세요」 → 「Try again.」). please는 사과·부탁이 실제로 필요한 자리에만 쓴다

## 회의와 노트

| 한국어 | 영어 | 메모 | 출처 |
|---|---|---|---|
| 회의 | meeting | | 랜딩 |
| 회의 노트 / 노트 | meeting note(s), 짧게 note | 회의 한 건의 화면. 목록 제목은 「Meeting notes」, 한 건을 가리킬 때 「note」 | 랜딩·가이드 |
| 회의록 | meeting notes | 「회의 노트」와 같은 말로 쓰인 곳이 많다. 영어는 하나(meeting notes)로 모은다. 공유·내보내기 문서를 가리킬 때는 「minutes」를 쓰지 않는다 | 랜딩 |
| 회의 시작 | Start meeting | | 가이드 |
| 회의 종료 | End meeting | | 랜딩·가이드 |
| 일시정지 / 재개 | Pause / Resume | | 랜딩·가이드 |
| 기록 중 / 일시정지됨 / 종료됨 | Recording / Paused / Ended | 상태 칩 | 랜딩 |
| 받아 적는 중 | Transcribing | | 랜딩 |
| 녹음 | recording | 동사는 record | 랜딩 |
| 참석자 | attendee | 노트 정보의 사람 목록 | 랜딩 |
| 참여자 / 참여 N명 | participant | 회의에 들어온 사람 수 | 랜딩 |
| 임시 참여자 | guest participant | 워크스페이스 멤버가 아닌 참석자. 가이드에 「temporary participant」가 한 번 섞여 있어 guest로 맞춘다 | 가이드 |
| 진행자 | host | | 랜딩 |
| 기록 제어 권한 | Controls recording | | 랜딩 |
| 공유 범위 | Shared with | | 랜딩 |

## 노트 탭

| 한국어 | 영어 | 메모 | 출처 |
|---|---|---|---|
| 타임라인 | Timeline | 탭 이름. 회의 중 화면은 「Live timeline」 | 랜딩·가이드 |
| 스크립트 / 전사 | Transcript | 탭 이름은 Transcript. 「전사」를 동사로 쓴 문장은 transcribe | 랜딩·가이드 |
| 요약 | Summary | 탭 이름 | 랜딩·가이드 |
| 정보 | Details | 탭 이름 | 랜딩·가이드 |
| 회의 정보 | Meeting details | 정보 탭 안 머리글 | 랜딩 |
| 화자 / 화자 N | speaker / Speaker N | | 랜딩 |
| 화자 없음 | Unknown speaker | | 랜딩 |
| 화자 분리 | speaker separation | | 가이드 |
| 화자 이름 붙이기 | Name speakers | | 랜딩 |
| 미지정 N | Unassigned N | | 랜딩·가이드 |
| 회의 맥락 / 용어 | meeting context / glossary | 「용어」 목록 자체는 glossary, 낱낱은 term | 가이드 |
| 분석 / 분석 요청 / 재분석 | analysis / Request analysis / Reanalyze | | 가이드 |

## 검토와 결과물

| 한국어 | 영어 | 메모 | 출처 |
|---|---|---|---|
| 결정 | decision | | 랜딩 |
| 할 일 | task | 화면 이름은 「Tasks」 | 랜딩·가이드 |
| 열린 질문 | open question | | 랜딩 |
| 주제 | topic | | 랜딩 |
| 제안 / 확인할 제안 | suggestion / suggestions to review | AI가 낸 검토 전 줄 | 랜딩 |
| 검토 중 / 확정됨 | In review / Confirmed | | 랜딩 |
| 검토 완료 | Finish review | 버튼. 상태로 쓸 때는 Reviewed | 랜딩·가이드 |
| 수정 / 제외 / 제외 취소 | Edit / Exclude / Undo exclude | | 랜딩 |
| 제외됨 | Excluded | | 랜딩 |
| 담당 정하기 / 담당자 | Set assignee / assignee | 랜딩의 짧은 버튼은 「Assign」, 가이드는 「Set assignee」. 대시보드는 가이드를 따른다 | 가이드 |
| 기한 정하기 / 기한·마감일 | Set due date / due date | | 랜딩·가이드 |
| 이전 결정 대체 / 대체 / 유지 | Replaces an earlier decision / Replace / Keep | | 랜딩 |
| 철회됨 | Retracted | | 랜딩 |
| 근거 | source | 「근거 보기」 → View source | 랜딩 |

## 프로젝트와 안건

| 한국어 | 영어 | 메모 | 출처 |
|---|---|---|---|
| 프로젝트 | project | | 랜딩 |
| 안건 | agenda item | 목록 전체는 agenda | 가이드 |
| 연결 지도 | Connection map | | 가이드 |
| 〈회의〉에서 이어짐 | Continued from 〈meeting〉 | | 가이드 |

## 워크스페이스와 계정

| 한국어 | 영어 | 메모 | 출처 |
|---|---|---|---|
| 워크스페이스 | workspace | | 랜딩·가이드 |
| 멤버 / 관리자 | Members / Admin | 탭 이름은 Members, 역할은 Member·Admin | 랜딩·가이드 |
| 초대 / 대기 중인 초대 | invite / Pending invites | | 랜딩 |
| 내보내기(멤버) | Remove | 멤버를 워크스페이스에서 내보낼 때. 문서 내보내기(Export)와 다르다 | 랜딩 |
| 내보내기(문서) | Export | | 가이드 |
| 워크스페이스 설정 / 계정 설정 | Workspace settings / Account settings | | 가이드 |
| 알림 | Notifications | | 가이드 |

## 에이전트와 연결

| 한국어 | 영어 | 메모 | 출처 |
|---|---|---|---|
| 내 에이전트 | My agent | 개인 채팅 | 랜딩·가이드 |
| 대화 | conversation | 채팅 한 건. 「새 대화」 → New conversation | 가이드 |
| 승인 카드 | approval card | | 가이드 |
| 승인 / 거절 / 승인함 / 거절함 | Approve / Decline / Approved / Declined | | 랜딩 |
| 내 요청 | My requests | | 가이드 |
| 외부 에이전트 연결 | External agents | 설정 탭 이름 | 랜딩 |
| 내 MCP 연결 / 새 연결 | My MCP connections / New connection | | 랜딩·가이드 |
| 연결됨 / 회수 | Connected / Revoke | | 랜딩·가이드 |
| 사용 내역 | Usage | | 랜딩 |
| 외부 연동 / 도구 연결 | Integrations | 설정 탭 이름 | 랜딩·가이드 |
| 다시 동기화 | Resync | | 가이드 |

## 공용 동작

| 한국어 | 영어 | 메모 | 출처 |
|---|---|---|---|
| 취소 / 닫기 / 저장 / 변경 저장 | Cancel / Close / Save / Save changes | | 랜딩·가이드 |
| 삭제 | Delete | | |
| 다시 시도 | Try again | | 랜딩·가이드 |
| 복사 | Copy | | 랜딩 |
| 열기 / 열어 보기 | Open | | 랜딩·가이드 |
| 지금 | now | | 랜딩 |

## 정하지 않은 것

- 「회의록」과 「회의 노트」를 한국어에서도 하나로 모을지. 영어는 meeting notes 하나로 쓰지만 한국어는 화면마다 섞여 있다. 한국어 통일은 이번 윤문의 범위를 넓히므로 사용자 확인 뒤에 한다
- 대화(conversation)와 채팅(chat)의 영어. 가이드는 「Delete conversation」을 쓴다. 패널 이름 「My agent」 안에서 「New chat」과 「New conversation」 중 하나를 고른다. 추천은 가이드와 같은 conversation
