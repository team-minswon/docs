# 제품 용어집 (한국어 · 영어)

> **사용자 검토 대상.** 사용자가 자리에 없을 때 추천안으로 정한 초안이다. 확정 전까지 바뀔 수 있고, 바뀌면 이 파일과 언어 파일을 같이 고친다.

제품 면 언어 파일(`heymoa-web/messages/<ko|en>/*.json`)과 사용 가이드(`content/help/**`)가 같은 단어를 쓰게 하는 정본이다. 코드 쪽에 사본을 두지 않는다.

표기 출처는 이미 공개된 영어 문구다. **랜딩**은 `messages/en/landing.json`, **가이드**는 `content/help/en/**`(heymoa-web APP-1285 브랜치 `30f376ba` 기준). 출처가 없는 표기는 「새로」라고 적었다.

**표기 기준(2026-11-04 재검토):** 다른 서비스가 실제 화면에서 같은 개념을 부르는 관용 표기가 있으면 그것을 따르고(서로 갈리면 다수·주류), 없으면 우리 말을 미국 영어 사용자에게 자연스럽게 옮긴다. `관용 근거` 열에 비교한 서비스를, 고유 개념이면 「고유 — 자연스러운 번역」을 적었다. 이번에 바꾼 행은 메모에 「이전: …」을 남겼고, 출처 열은 바꾸기 전 표기의 출처 그대로다. 바꾼 표기는 랜딩·가이드에 아직 반영되지 않았다.

## 쓰는 법

- 미국 영어 철자를 쓴다(canceled, color, organize)
- 버튼·메뉴·탭 이름은 Sentence case다(「Finish review」, 「Set due date」). 제품 고유 이름(HeyMoa, MCP, Linear)만 대문자로 시작한다
- 화면 이름(탭·버튼)을 문장 안에서 가리킬 때 가이드는 `**[Summary]**`처럼 쓴다. 대시보드 문구는 따옴표 없이 쓴다
- 복수형은 ICU `plural`로 쓴다(`{count, plural, one {# task} other {# tasks}}`). 숫자 뒤 한국어 단위(「개」「건」「명」)를 영어로 옮길 때 단위 명사를 붙인다
- 영어 화면에서 「~해 주세요」는 명령문으로 짧게 쓴다(「다시 시도해 주세요」 → 「Try again.」). please는 사과·부탁이 실제로 필요한 자리에만 쓴다

## 회의와 노트

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 회의 | meeting | | Zoom·Meet·Teams·Otter: meeting | 랜딩 |
| 회의 노트 / 노트 | meeting note(s), 짧게 note | 회의 한 건의 화면. 목록 제목은 「Meeting notes」, 한 건을 가리킬 때 「note」 | Notion AI·Granola: Meeting notes / notes, Meet: notes | 랜딩·가이드 |
| 회의록 | meeting notes | 「회의 노트」와 같은 말로 쓰인 곳이 많다. 영어는 하나(meeting notes)로 모은다. 공유·내보내기 문서를 가리킬 때는 「minutes」를 쓰지 않는다 | Notion AI·Granola·Meet: meeting notes. minutes는 회의 도구 화면에서 거의 안 쓴다 | 랜딩 |
| 회의 시작 | Start meeting | | Zoom: Start meeting | 가이드 |
| 회의 종료 | End meeting | 녹음만 멈추는 것이 아니라 회의가 닫힌다(이후 녹음 불가). 그래서 Stop recording이 아니다 | Zoom·Teams: End meeting (Otter의 Stop은 녹음만 멈춤) | 랜딩·가이드 |
| 일시정지 / 재개 | Pause / Resume | | Zoom·Otter: Pause / Resume (recording) | 랜딩·가이드 |
| 기록 중 / 일시정지됨 / 종료됨 | Recording / Paused / Ended | 상태 칩 | Zoom·Otter: Recording / Paused | 랜딩 |
| 받아 적는 중 | Transcribing | | Otter·Fireflies: Transcribing | 랜딩 |
| 녹음 | recording | 동사는 record | Zoom·Otter: recording | 랜딩 |
| 참석자 | attendee | 노트 정보의 사람 목록 | Google Calendar·Outlook: attendees | 랜딩 |
| 참여자 / 참여 N명 | participant | 회의에 들어온 사람 수 | Zoom·Meet: participants | 랜딩 |
| 임시 참여자 | guest participant | 워크스페이스 멤버가 아닌 참석자. 가이드에 「temporary participant」가 한 번 섞여 있어 guest로 맞춘다. Slack·Notion의 guest(제한된 접근 권한을 가진 계정)와 달리 접근 권한이 없는 사람 기록이라 「guest」 단독이 아니라 「guest participant」로 쓴다 | Zoom·Teams: guest(로그인하지 않은 외부 참가자) | 가이드 |
| 진행자 | host | | Zoom·Meet: host | 랜딩 |
| 기록 제어 권한 | Controls recording | | 고유 — 자연스러운 번역 | 랜딩 |
| 공유 범위 | Shared with | | Google Drive·Notion: Shared with | 랜딩 |

## 노트 탭

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 타임라인 | Timeline | 탭 이름. 회의 중 화면은 「Live timeline」. 회의 중 실시간으로 결정·할 일·질문을 쌓는 줄 | 고유 — 자연스러운 번역 (Otter의 live summary와 비슷하지만 같은 개념은 없음) | 랜딩·가이드 |
| 스크립트 / 전사 | Transcript | 탭 이름은 Transcript. 「전사」를 동사로 쓴 문장은 transcribe | Otter·Fireflies·Zoom·Teams·Meet: Transcript | 랜딩·가이드 |
| 요약 | Summary | 탭 이름 | Fathom·Fireflies·Zoom·Meet: Summary | 랜딩·가이드 |
| 정보 | Details | 탭 이름 | Google Calendar·Zoom: Details | 랜딩·가이드 |
| 회의 정보 | Meeting details | 정보 탭 안 머리글 | Zoom·Google Calendar: Meeting details | 랜딩 |
| 화자 / 화자 N | speaker / Speaker N | | Otter: Speaker 1, Speaker 2 | 랜딩 |
| 화자 없음 | Unknown speaker | | Otter·Fireflies: Unknown speaker | 랜딩 |
| 화자 분리 | speaker identification | 진행 중 상태는 「Identifying speakers」, 실패는 「Couldn't identify speakers」. diarization은 사용자 화면에 쓰지 않는다. 이전: speaker separation | Otter·Fireflies: Speaker identification | 가이드 |
| 화자 이름 붙이기 | Name speakers | | Otter: tag speakers. 「Name」이 더 쉬워 그대로 둔다 | 랜딩 |
| 미지정 N | Unassigned N | | Asana·Linear: Unassigned | 랜딩·가이드 |
| 회의 맥락 / 용어 | meeting context / custom vocabulary | 「용어」 목록 자체는 custom vocabulary(짧게 vocabulary), 낱낱은 term. 이전: glossary | Fireflies: Custom vocabulary, Otter: Vocabulary, Zoom: Custom dictionary | 가이드 |
| 분석 / 분석 요청 / 재분석 | analysis / Request analysis / Regenerate | 재분석 버튼은 Regenerate. 문장에서는 「regenerate the summary」. 이전: Reanalyze | Fireflies·ChatGPT: Regenerate | 가이드 |

## 검토와 결과물

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 결정 | decision | 섹션 이름은 「Decisions」 | Meet(Gemini)·Granola: Decisions | 랜딩 |
| 할 일 | task | 화면 이름은 「Tasks」. 회의 안에서 나온 것과 프로젝트 할 일 목록이 같은 개체(상태·담당·기한을 가짐)라 회의 쪽도 action item이 아니라 task로 쓴다 | 회의 도구는 갈린다 — Otter·Fireflies·Fathom·tl;dv·Granola·Notion: Action items, Zoom·Meet: Next steps, Teams: Follow-up tasks. 프로젝트 쪽은 Asana·Linear·Teams: tasks. 같은 개체라 task로 모은다 | 랜딩·가이드 |
| 열린 질문 | open question | 섹션 이름은 「Open questions」 | Granola: Open questions | 랜딩 |
| 주제 | topic | | Teams recap: Topics | 랜딩 |
| 제안 / 확인할 제안 | suggestion / suggestions to review | AI가 낸 검토 전 줄 | Google Docs: Suggestions, Granola: 승인 전 제안 항목 | 랜딩 |
| 검토 중 / 확정됨 | In review / Confirmed | | GitHub·Linear: In review | 랜딩 |
| 검토 완료 | Finish review | 버튼. 상태로 쓸 때는 Reviewed | 같은 흐름의 관용 표기 없음(GitHub은 Submit review) — 고유 — 자연스러운 번역 | 랜딩·가이드 |
| 수정 / 제외 / 제외 취소 | Edit / Exclude / Include | 이전: Undo exclude. 「Undo exclude」는 영어로 어색하고, 짝이 되는 동사 하나가 더 짧다 | 고유 — 자연스러운 번역 (Exclude ↔ Include 짝) | 랜딩 |
| 제외됨 | Excluded | | 고유 — 자연스러운 번역 | 랜딩 |
| 담당 정하기 / 담당자 | Set assignee / assignee | 랜딩의 짧은 버튼은 「Assign」, 가이드는 「Set assignee」. 대시보드는 가이드를 따른다 | Asana·Linear: Assignee | 가이드 |
| 기한 정하기 / 기한·마감일 | Set due date / due date | | Asana·Linear: Due date | 랜딩·가이드 |
| 이전 결정 대체 / 대체 / 유지 | Replaces an earlier decision / Replace / Keep | | 고유 — 자연스러운 번역 | 랜딩 |
| 철회됨 | Reversed | 결정을 누군가 뒤집었을 때. 영어로 결정은 retract보다 reverse한다고 말한다(가이드 설명도 「reversed the decision」). 이전: Retracted | 고유 — 자연스러운 번역 | 랜딩 |
| 근거 | source | 「근거 보기」 → View source. 본문 안 번호 표식을 따로 만든다면 그것만 citation | Notion AI·Copilot: citation(번호 표식), 일반 링크 버튼은 View source | 랜딩 |

## 프로젝트와 안건

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 프로젝트 | project | | Asana·Linear: project | 랜딩 |
| 안건 | agenda item | 목록 전체는 agenda. topic은 「주제」에 쓰므로 안건에 쓰지 않는다 | Teams·Outlook·Fellow: agenda / agenda item | 가이드 |
| 연결 지도 | Connection map | | 고유 — 자연스러운 번역 | 가이드 |
| 〈회의〉에서 이어짐 | Continued from 〈meeting〉 | | 고유 — 자연스러운 번역 | 가이드 |
| 줄기 / 갈래 | topic / branch | 연결 지도의 안건 흐름. 가이드 「All topics」 | 고유 — 자연스러운 번역 | 가이드 |
| 〈회의〉에서 이어받은 안건 | Continued from 〈meeting〉 | | 고유 — 자연스러운 번역 | 가이드 |

## 워크스페이스와 계정

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 워크스페이스 | workspace | | Slack·Notion·Linear: workspace | 랜딩·가이드 |
| 멤버 / 관리자 | Members / Admin | 탭 이름은 Members, 역할은 Member·Admin. 소유자 역할이 따로 없으므로 Owner를 쓰지 않는다 | Linear·Google Workspace: Admin, Slack·Notion: Owner와 Admin이 따로 있음 | 랜딩·가이드 |
| 초대 / 대기 중인 초대 | invitation / Pending invitations | 동사는 invite, 명사는 invitation(「Invite members」, 「Resend invitation」). 이전: invite / Pending invites | Slack·GitHub: Pending invitations | 랜딩 |
| 내보내기(멤버) | Remove | 멤버를 워크스페이스에서 내보낼 때. 문서 내보내기(Export)와 다르다. 확인 창 제목은 「Remove from workspace?」 | Notion: Remove from workspace, Linear·GitHub: Remove | 랜딩 |
| 내보내기(문서) | Export | | Notion·Fireflies: Export | 가이드 |
| 워크스페이스 설정 / 계정 설정 | Workspace settings / Account settings | | Slack·Linear: Workspace settings, Account settings | 가이드 |
| 알림 | Notifications | | Slack·Notion·Linear: Notifications | 가이드 |

## 에이전트와 연결

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 내 에이전트 | My agent | 개인 채팅 | 고유 — 자연스러운 번역 | 랜딩·가이드 |
| 대화 | chat | 채팅 한 건. 「새 대화」 → New chat, 「대화 삭제」 → Delete chat. 이전: conversation | ChatGPT·Claude·Gemini·Copilot: New chat / Delete chat | 가이드 |
| 승인 카드 | approval card | 문서용 이름. 화면에는 「카드」를 쓰지 않고 버튼만 보인다 | 고유 — 자연스러운 번역 | 가이드 |
| 승인 / 거절 / 승인함 / 거절함 | Approve / Decline / Approved / Declined | | GitHub: Approve, Google Calendar: Decline | 랜딩 |
| 내 요청 | My requests | | Zendesk 고객 포털: My requests | 가이드 |
| 외부 에이전트 연결 | External agents | 설정 탭 이름 | 고유 — 자연스러운 번역 | 랜딩 |
| 내 MCP 연결 / 새 연결 | My MCP connections / New connection | | Notion: Connections, Claude: Connectors. MCP 연결 자체는 고유 | 랜딩·가이드 |
| 연결됨 / 회수 | Connected / Revoke | | GitHub·Slack·Google 계정: Revoke (access) | 랜딩·가이드 |
| 사용 내역 | Activity | 연결 한 건이 언제 어떤 도구를 썼는지. 랜딩의 짧은 카드 문구도 Activity로 맞춘다. 이전: Usage history | GitHub·Google 계정: Recent activity, Slack: Access logs | 가이드 |
| 외부 연동 / 도구 연결 | Integrations | 설정 탭 이름 | Slack·Linear·Fireflies: Integrations | 랜딩·가이드 |
| 다시 동기화 | Resync | | Google Calendar·Linear: Resync | 가이드 |

## 공용 동작

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 취소 / 닫기 / 저장 / 변경사항 저장 | Cancel / Close / Save / Save changes | 대시보드는 「변경사항 저장」, 랜딩 미리보기는 「변경 저장」(사용자 확인 필요) | GitHub·Slack: Save changes | 랜딩·가이드 |
| 삭제 | Delete | | 공통 | |
| 다시 시도 | Try again | | Google·Slack: Try again | 랜딩·가이드 |
| 복사 | Copy | | 공통 | 랜딩 |
| 열기 / 열어 보기 | Open | | 공통 | 랜딩·가이드 |
| 지금 | now | | Slack·Gmail: now | 랜딩 |

## 셸과 내비게이션

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 모든 노트 | All notes | 사이드바 | Notion AI·Granola: notes 목록 | 가이드 |
| 새 노트 | New note | | Granola·Apple Notes: New note | 새로 |
| 사용 가이드 | User guide | 사이드바. 랜딩 메뉴는 짧게 「Guide」 | 서비스마다 Help / Help center로 갈린다. 가이드라는 이름이 이미 공개돼 있어 그대로 둔다 | 가이드 |
| 문의·피드백 | Help & feedback | | Google 앱: Help & feedback | 가이드 |
| 시작 안내 다시 보기 | Show the intro again | 「Get started」 카드와 안내를 다시 연다 | 고유 — 자연스러운 번역 | 새로 |
| 내 계정 설정 | Account settings | | Slack·Linear: Account settings | 가이드 |
| 이름 변경 | Rename | | Google Drive·Notion: Rename | 새로 |
| 현재 녹음 | Now recording | 다른 노트를 녹음 중일 때의 알약 | 고유 — 자연스러운 번역 | 새로 |
| 웹 / 데스크톱 앱 | web app / desktop app | 「the web」「the browser」와 섞어 쓰지 않는다 | Slack·Notion: desktop app | 랜딩 |

## 설정

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 일반 | General | 워크스페이스 설정 탭 | Slack·Notion·Linear: General | 가이드 |
| 임시 참여자(탭) | Guest participants | | Zoom·Teams: guest (위 「임시 참여자」 행 참고) | 가이드 |
| 용어 사전 | Custom vocabulary | 설정 탭 이름. 받아 적기 정확도를 높이는 단어 목록. 이전: Glossary | Fireflies: Custom vocabulary, Otter: Vocabulary, Zoom: Custom dictionary | 가이드 |
| MCP 연결(워크스페이스 탭) / MCP 연결 허용 | MCP connections / Allow MCP connections | 스위치는 복수. 이전: Allow MCP connection | 고유 — 자연스러운 번역 | 가이드 |
| 열린 연결 / 끊기 | Active connections / Disconnect | 「Open connections」는 「연결을 연다」로 읽혀 Active로 바꾼다. 이전: Open connections | GitHub: Active tokens, Slack·Notion: Disconnect | 가이드 |
| 계정과 연동 | Link to account | 임시 참여자를 멤버 계정과 잇기 | Google·Slack: Link account | 가이드 |
| 개인 토큰 | Personal access token | 버튼은 「Create personal access token」. 문장에서 두 번째부터는 token. 이전: Personal token | GitHub·GitLab·Figma: Personal access token | 가이드 |
| 내 계정 | My account | 계정 설정 안 탭 | Notion: My account | 가이드 |
| 인앱 알림 모두 끄기 / 메일 모두 끄기 | Turn off all in-app notifications / Turn off all email | | Slack: 알림 설정 문구와 같은 꼴 | 가이드 |
| 예시 넣어 보기 | Try an example | | 고유 — 자연스러운 번역 | 가이드 |
| 관리자 권한 넘기기 | Transfer admin role | | Notion·GitHub: Transfer ownership (우리는 owner가 없어 admin role) | 새로 |
| 확인(버튼) | OK | | 공통 | 새로 |

## 워크스페이스 화면

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 문의 분류 | Problem or error / Question / Feature request / Other | | Zendesk·Intercom 문의 양식: Question / Feature request | 가이드 |
| 내 문의 | My requests | | Zendesk 고객 포털: My requests | 가이드 |
| 시작하기 카드 | Get started | | Asana·Notion: Get started | 가이드 |
| 회의 상태 | Not started / Recording / Paused / Ended | `common.meetingStatus` | Zoom·Otter: Recording / Paused | 랜딩 |
| 자세히 | Learn more | `common.actions.learnMore` | 공통 | 새로 |

## 노트 머리와 정보

| 한국어 | 영어 | 메모 | 관용 근거 | 출처 |
|---|---|---|---|---|
| 외부(계정 없는 참여자 표시) | Guest | 참여자 선택의 「외부인」도 「임시 참여자」로 맞춤 | Zoom·Teams: Guest | 새로 |
| 회의 맥락 / 주제 / 배경 | Meeting context / Topic / Background | | 고유 — 자연스러운 번역 | 가이드 |
| 기록 길이 / 최종 수정 / 생성 | Duration / Last edited / Created | 랜딩 미리보기의 Recording length도 Duration으로 맞춘다. 이전: Recorded time | Zoom 녹화·Otter: Duration, Notion: Last edited / Created | 새로 |
| 검토 후 확정(종료 전 안내 단계) | Review and confirm | 버튼 Finish review와 따로 | 고유 — 자연스러운 번역 | 새로 |
| 초기화(화자 지정) / 모든 발화에 적용 | Reset / Apply to all lines | | 고유 — 자연스러운 번역 | 새로 |
| 제목 없는 노트 | Untitled note | | Notion·Google Docs: Untitled | 새로 |

## 타임라인·스크립트·화자·요약 (회의 노트 둘째 묶음에서 정함)

| 한국어 | 영어 | 메모 |
|---|---|---|
| 안건 / 이슈 / 질문 / 보고 / 인사이트(유형) | Agenda item / Issue / Question / Update / Insight | `notes.kinds` |
| 내용 보강 / 내용 정정 | Expanded / Corrected | |
| 답을 기다리는 중 / 답함 | Awaiting an answer / Answered | |
| 철회됨(항목) | Withdrawn | 결정 번복은 Reversed |
| 논의 중 / 이어서 / 앞선 논의 | Discussing / Continued / Earlier discussion | |
| 다시 맞추기(타임라인) | Resync | |
| 이름 없는 참여자 / 이름 없이 두기 | Unnamed participant / Leave unnamed | |
| 개별 지정 해제 / 지정하러 가기 | Remove line assignment / Start assigning | |
| 받아쓰지 못함 / 소리 없음 | Couldn't transcribe / No audio | |
| 요약 다시 만들기 / 요약 만들기 / 근거 N개 | Regenerate summary / Create summary / N sources | |

## 검토·회의록·공유 (회의 노트 셋째 묶음에서 정함)

| 한국어 | 영어 | 메모 |
|---|---|---|
| 수정 이력 | Edit history | |
| 근거 발언 | Source quotes | |
| 기존 할 일 변경 / 반영 / 넘기기 / 반영 예정 / 반영됨 | Change existing task / Apply / Skip / To apply / Applied | |
| 할 일 상태: 진행 중 / 완료 / 취소 | In progress / Done / Canceled | `common.taskStatus` |
| 녹취록(PDF·메일 첨부 문서) | Transcript | 탭 이름 「스크립트」와 같은 영어 |
| 담당 / 기한 / 안건(PDF 표 머리), 기한 없음 | Assignee / Due / Agenda, Not set | |
| 충돌과 이어짐 / 이어짐(SUCCEEDS) | conflicts and connections / Continues | |
| 언제 정해졌나 | When it was decided | |
| 이전 분석의 선택 | Choice from earlier analysis | |

## 채팅 (내 에이전트)

| 한국어 | 영어 | 메모 |
|---|---|---|
| 생각 과정 | Thinking / Thought for {duration} | 시간 `12s`·`2m 5s` |
| 승인 대기 | Needs approval | |
| 승인 카드 상태 | Running / Done / Declined / Failed / Invalid / Needs checking | |
| 변경 작업 승인 | Approve changes | 카드 제목 fallback |
| 대화 기록 날짜 묶음 | Today / Yesterday / Previous 7 days / Older | |
| 런처 기능 | Search meeting notes / Create tasks / Connect to other tools / Search the web | |
| 맞춤(도표·그래프) | Fit to view | |

## 할 일·알림

| 한국어 | 영어 |
|---|---|
| 내 할 일 / 프로젝트 전체 / 할 일 추가 | My tasks / All projects / Add task |
| 기한 지남 / 이번 주 / 다음 주 이후 / 기한 없음 | Overdue / This week / Next week and later / No due date |
| 이력 / 최근 것부터 / 되돌리기 | History / Newest first / Revert |
| 완료로 표시 / 다시 열기 / 할 일 취소 | Mark as done / Reopen / Cancel task |
| 담당 비우기 / 이름으로 찾기 | Remove assignee / Search by name |
| 할 일 표 「내용」 열 / 기한(칸) | Task / Due date |
| 처리 필요 / 모두 읽음으로 표시 / 읽음으로 표시 | Needs action / Mark all as read / Mark as read |
| 수락 / 거절 / 수락됨 / 거절됨 / 만료됨 | Accept / Decline / Accepted / Declined / Expired |
| 검토하기 → / 답변 보기 → | Review → / View reply → |
| 받는 사람으로 추가 / 직접 입력한 주소 | Add as recipient / Typed address |
| 접기 | Show less |
| 메일 끄기 / 다시 켜기 | Turn off emails / Turn back on |

## 에이전트 연결·녹음

| 한국어 | 영어 | 메모 |
|---|---|---|
| 허락 / 거절(OAuth 동의) | Allow / Decline | |
| HeyMoa 주소(MCP) | HeyMoa URL | 「붙여 넣습니다」→ paste the URL |
| 할 일 변경 허용 | Allow task changes | |
| 권한: 읽기 / 할 일 만들고 고치기 | Read / Create and edit tasks | |
| 외부 앱 메뉴 | 그 앱의 영어 화면 이름 | Settings › Connectors, Add custom connector |
| 녹음 제어 / 다시 녹음 / 진행 중인 녹음 / 녹음 처리 중 | Recording controls / Record again / Recording in progress / Processing recording | |
| 해결 방법 | How to fix | |
| 받아쓰기 | transcription | 「받아쓰기가 멈췄습니다」→ Transcription is paused |

## 날짜 문장·회의록·로그인

| 한국어 | 영어 | 관용 근거 |
|---|---|---|
| 참석자 N명 / 기록 N분 | N attendees / N min recorded | |
| 워크스페이스 멤버에게 공개 | Visible to workspace members | |
| {이름}님이 기록 중 | {name} is recording | |
| 회의 길이 | 52 min / 1 hr 5 min | Zoom |
| 채팅 날짜 구분선 | Today at 3:40 PM / Yesterday at … | Slack |
| 회의록 근거 번호 | Decision N / Task N / Open item N, 기타 → Other | |
| 영어 회의록 파일 이름 | `Meeting notes_<제목>_<날짜>.pdf` | |
| 로그인 / 로그인을 마치지 못했습니다 | Sign in / Couldn't finish signing in | |

## 정하지 않은 것

- 「회의록」과 「회의 노트」를 한국어에서도 하나로 모을지. 영어는 meeting notes 하나로 쓰지만 한국어는 화면마다 섞여 있다. 한국어 통일은 이번 윤문의 범위를 넓히므로 사용자 확인 뒤에 한다
- 할 일을 회의 요약 안에서만 「Action items」로 보일지. 회의 기록 도구 다수(Otter·Fireflies·Fathom·tl;dv·Granola·Notion)는 Action items를 쓴다. 다만 우리 할 일은 확정되면 프로젝트 할 일 목록의 같은 개체가 되므로, 한 개념에 두 이름을 두지 않으려고 task로 정했다. **추천: task 유지**
- 위에서 바꾼 표기(speaker identification, custom vocabulary, Regenerate, Include, Reversed, Pending invitations, chat, Activity, Active connections, Personal access token, Duration)는 공개된 랜딩·가이드 문구와 아직 다르다. 언어 파일과 가이드를 같이 고칠 때 맞춘다
