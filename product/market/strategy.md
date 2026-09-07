# 경쟁 전략

조사일: 2026-08-11 (Genspark·Micky 관련 문장은 2026-09-07 확인)

HeyMoa는 한국어 전사, 회의 요약, AI 대화, 실시간 알림, 연동 개수 가운데 어느 하나로도 방어할 수 없다. 현재 검증할 가설은 한국어 대면 프로젝트 회의에서 사람이 확정한 결정과 할 일을 여러 회의에 걸쳐 유지하고, 승인한 외부 실행의 결과까지 다음 회의의 현재 맥락으로 되돌리면 추가 확인 노동보다 큰 가치가 생긴다는 것이다.

## 이미 경쟁선이 된 기능

한국어 전사와 요약은 국내 무료·저가 제품이 기준선을 만든다. Clova Note는 편집 가능한 주요 주제와 다음 할 일을 개인 무료 구간에 제공하고, Daglo는 여러 녹음·파일·보드를 묶어 AI와 대화하며 담당자·기한이 있는 결과를 만든다. Callabo는 온·오프라인 회의를 요약해 Linear 이슈로 보낸다. tiro 하나만 피한다고 국내 경쟁을 설명할 수 없다.[^clova] [^daglo] [^callabo]

실시간 분류와 시각화도 빈 영역이 아니다. Fireflies는 전사·할 일·주제 제안을 회의 중 보여 주고, Microsoft는 의제 주제와 타이머를 진행 상태로 표시한다. Caret은 발화 비율·필러워드와 근거 있는 제안을 실시간으로 보여 준다. HeyMoa가 전사 위에 결정을 색칠하거나 카드를 띄우는 것만으로는 우위가 없다.[^fireflies] [^microsoft] [^caret]

회의 인사이트도 추출을 넘어 상태 표현으로 이동했다. Google은 결정을 합의·추가 논의·불일치·보류로 구분하고, Fellow는 결정과 할 일을 사용자가 편집하게 한다. Genspark의 노트는 핵심 결정과 담당자·기한 있는 액션 아이템을 기본 구성으로 갖는다. HeyMoa의 차이는 결정 후보가 있다는 사실이 아니라 누가 확정했고 무엇이 이전 결정을 대체했으며 지금 무엇이 유효한지를 근거와 함께 유지하는 데 있어야 한다.[^google] [^fellow] [^genspark-notes]

프로젝트 기억은 이미 여러 형태로 공급된다. tiro는 사람·주제·결정 관계 그래프, Granola는 폴더 범위 문답, Notion은 기존 프로젝트 데이터베이스, Genspark는 업무 전반의 영속 기억, Wispr는 회의·메시지·이메일 횡단 검색을 제공하고, 국내 신생 제품 Micky는 회의를 온톨로지 지식 그래프로 잇는다고 설명한다. “여러 회의를 기억한다”거나 “출처가 있는 답을 한다”는 말은 차별화가 아니다.[^tiro] [^granola] [^notion] [^genspark] [^wispr] [^micky]

지속적인 회의 정리와 조건부 강조도 이미 경쟁한다. Microsoft는 의제 주제와 타이머를 계속 갱신하면서 의제 부재·시간 초과·결석자 언급을 강조하고, Caret은 발화 불균형·미질문·전문 주제를 감지한다. Fireflies와 Fellow는 반복 회의 전에 이전 결정과 열린 일을 보낸다. Micky는 회사 소개에서 “미이행 약속 추적과 충돌하는 결정 감지”를 명시한다. 실제 대상이 결정 간 충돌인지 일정 충돌인지는 공개 자료로 가릴 수 없지만, “충돌을 감지한다”는 문장 자체는 이미 국내 경쟁사의 카피다. HeyMoa는 알림 유무가 아니라 안건 진행과 결론 후보를 얼마나 유용하게 계속 정리하는지, 이전의 확정 상태와 새 발언의 충돌을 얼마나 낮은 방해 비용으로 강조하는지 검증해야 한다.[^micky]

회의 전·중·후 연속성은 독립 노트테이커와 플랫폼 모두 제공한다. Microsoft는 의제부터 Loop 노트와 Planner 업무를, Fireflies는 사전 브리핑부터 Live Assist와 외부 업무 생성을, Fellow는 반복 회의 노트와 검토된 CRM 갱신을 잇는다. 연속성 자체가 아니라 각 단계가 같은 현재 상태를 읽고 쓰는지가 남은 질문이다.

외부 실행도 기능 공백이 아니다. ZoomMate는 Salesforce·ServiceNow·Workday를 포함한 시스템 검색과 쓰기를 발표했고, Fireflies는 Asana·Jira 업무를 만들며, Callabo는 수정한 액션 아이템을 Linear 이슈로 생성한다. Fellow는 Salesforce 변경안을 수락·수정·거절하게 하고 Microsoft는 자동 추출 업무를 수락한 뒤 Planner에 동기화한다. 승인 화면이나 연동 수가 아니라 실행 결과·부분 실패·재실행이 원 결정과 다음 회의에 돌아오는지가 HeyMoa의 책임이다.[^zoom]

## 남은 기회

남은 기회는 프로젝트의 현재 상태를 설명하는 한 흐름이다. AI가 원 발화에서 후보를 만들고 사람이 확정하거나 기각한다. 새 결정이 이전 결정을 대체하면 변경 이유와 영향을 남긴다. 승인된 할 일은 외부 도구에서 실행되고, 성공·실패·최신 상태가 원 항목으로 돌아온다. 다음 회의 전 브리핑과 문답, 회의 중 충돌 알림은 이 확인된 상태만 사용한다.

충돌 감지는 이 흐름 안에서만 차별점이 된다. HeyMoa가 주장할 수 있는 충돌 감지는 다음 네 조건을 모두 만족하는 것으로 한정한다. 첫째, 비교 대상은 [사람이 검토를 마친 결정](../ledger/decisions.md#확정-최종-검토)뿐이며 미검토 후보는 근거로 쓰지 않는다. 둘째, 충돌 알림은 어느 결정과 어느 발화가 충돌하는지 두 쪽의 [근거 발화](../ledger/decisions.md#근거-필수-규칙)를 함께 보여 준다. 셋째, 대체·병존·기각은 [사람이 정하고](../ledger/decisions.md#충돌-조건부-해제) 그 판정이 결정의 변경 이력에 남는다. 넷째, 회의 중 노출은 정확도 기준을 넘긴 뒤에만 하고 그 전에는 종료 후 검토에서 보여 준다. 경쟁 서술과 심사 답변에서는 이 네 조건을 갖춘 제품을 확인하지 못했다고 말하며, “충돌을 감지하는 제품이 없다”고 말하지 않는다.

이 흐름이 공개 문서에서 완결된 제품을 이번 조사에서는 확인하지 못했다. 그러나 이것은 수요의 증거가 아니다. 사용자가 상태를 확정하지 않거나, Granola·Notion처럼 구조를 덜 강요하는 제품으로도 충분히 맥락을 되찾는다면 HeyMoa의 구조화는 가치가 아니라 부담이다.

한국어 대면 환경은 차별점이 아니라 검증 조건이다. Clova Note·Daglo·Callabo가 이미 대면 녹음과 한국어 결과를 제공하고 Caret도 한국어 실시간 전사를 주장한다. 여러 사람이 한 공간에서 말할 때 화자·녹음 동의·전문 용어·결정 상태가 끝까지 신뢰할 수 있는지로 범위를 좁혀야 한다.

## 약점과 반대 가설

가장 큰 약점은 확인 비용이다. 사용자가 회의 전체 검토안을 승인하지 않으면 현재 상태가 쌓이지 않는다. 승인 절차를 없애는 대신 고칠 항목과 승인 시간을 줄여야 한다. 자동 노트가 틀려도 빠르게 훑는 것으로 충분한 팀에는 정교한 상태 모델이 과잉이다.

둘째 약점은 번들이다. Microsoft·Google·Zoom·Notion을 이미 쓰는 팀은 회의 전후 흐름을 추가 구매 없이 얻는다. HeyMoa는 기능 수가 아니라 잘못된 결정 재사용과 실행 누락을 줄인 결과로 가격을 방어해야 한다.

셋째 약점은 회의 감독의 인지 비용이다. 공동 Viewer의 안건과 상태를 계속 고쳐야 하거나 강조 알림이 잦고 틀리면 사용자는 Viewer를 접고 Notifier를 끈다. 사건을 만들 수 있다는 사실, 충돌을 감지할 수 있다는 사실과 회의 중 모두에게 보여 줄 가치가 있다는 판단은 분리해야 한다.

## 판단을 뒤집을 신호

- 대상 팀이 반복 사용에서도 결정과 할 일을 확정하지 않으면 사람 확인 기반 기억 가설을 기각한다.
- 확정 항목을 다음 회의 전에 다시 찾거나 문답·브리핑에 쓰지 않으면 회의 간 상태의 우선순위를 낮춘다.
- Clova Note나 Daglo가 여러 노트의 결정 상태와 변경 이력을 한국어로 제공하면 국내 기능 공백 표현을 철회한다.
- tiro나 Notion이 관계형 지식과 데이터베이스 위에 결정의 확정·기각·대체 상태를 유지하면 별도 프로젝트 기억의 필요성을 재판정한다.
- Callabo·Fireflies·Fellow·Microsoft가 외부 업무의 최신 상태와 실패를 원 회의 근거에 연결해 다음 회의로 돌리면 실행 환류 차별화를 철회한다.
- ZoomMate나 Genspark가 승인·부분 실패·결과 회수를 포함한 에이전트 실행을 한국어와 한국 지역에 제공하면 독립 제품의 범위와 가격을 다시 정한다.
- Micky가 결정 간 충돌을 근거 발화와 함께 보여 주고 사람이 대체·병존·기각을 정한 이력을 남기면 위 네 조건 가운데 셋이 국내 제품에 갖춰진 것이므로 충돌 감지를 차별화 문장에서 내린다.
- Genspark가 무료 녹음형 회의록과 월 300분 무료 하드웨어 전사로 학생 팀에 자리 잡으면 전사·요약 가격으로는 경쟁할 수 없다는 전제를 확정하고 확인 노동 절감 효과로만 가격을 설명한다.
- Caret이나 Microsoft의 지속적인 회의 정리와 조건부 강조가 한국어 대면 회의에서도 낮은 방해 비용으로 정착하면 HeyMoa 감독자의 범위와 우선순위를 재판정한다.
- 사용자가 결정 상태보다 전사 정확도와 간편한 공유만 반복해 요구하면 현재 제품 정체성의 전제를 재검토한다.

현재 조사로 “유일하다”거나 “시장이 비어 있다”고 말할 수 없다. 방어 가능한 표현은 “기존 제품이 각 단계를 제공하지만, 사람이 확정한 상태와 외부 결과가 다음 회의까지 이어지는 완결된 흐름은 공식 공개 자료에서 확인하지 못했고 그 수요를 검증한다”까지다.

## 참고문헌

[^clova]: NAVER, 「AI 요약 이용 방법」, 공식 고객센터, 2026-08-11 확인, https://help.naver.com/service/24269/contents/20568?lang=ko&osType=MOBILE.
[^daglo]: Daglo, 「업무를 위한 AI 툴의 모든 것」, 공식 팀 상품 페이지, 2026-08-11 확인, https://daglo.ai/team-plan.
[^callabo]: Callabo, 「Linear integration」, 공식 제품 페이지, 2026-08-11 확인, https://callabo.ai/integrations/linear.
[^fireflies]: Fireflies.ai, 「Live Assist」·「Meeting Prep」, 공식 가이드, 2026-08-11 확인, https://guide.fireflies.ai/articles/6032274417-learn-about-fireflies-live-assist-get-real-time-suggestions-answers-and-notes-live-during-the-meeting, https://guide.fireflies.ai/articles/3878280311-meeting-prep-get-briefed-before-every-meeting.
[^microsoft]: Microsoft, 「Facilitator in Microsoft Teams meetings」, 공식 지원 문서, 2026-08-11 확인, https://support.microsoft.com/en-us/teams/copilot/facilitator-in-microsoft-teams-meetings.
[^caret]: Caret, 「Live Meeting」·「라이브 어시스턴트」, 공식 문서, 2026-08-11 확인, https://docs.caret.so/features/live-meeting, https://docs.caret.so/ko/features/live-assistant.
[^google]: Google Workspace Updates, 「New ways to customize AI-generated meeting notes」, 공식 업데이트, 2026-04-30, 2026-08-11 확인, https://workspaceupdates.googleblog.com/2026/04/new-ways-to-customize-ai-generated-meeting-notes.html.
[^fellow]: Fellow, 「AI Meeting Recaps」·「Salesforce integration」, 공식 도움말, 2026-08-11 확인, https://help.fellow.ai/en/articles/8981574-ai-meeting-recaps, https://help.fellow.ai/en/articles/5659554-salesforce-integration.
[^tiro]: tiro, 「위키」, 공식 가이드, 2026-08-11 확인, https://docs.tiro.ooo/ko/guide/notes/wiki.
[^granola]: Granola, 「Chatting with your meetings」, 공식 도움말, 2026-08-11 확인, https://docs.granola.ai/help-center/getting-more-from-your-notes/chatting-with-your-meetings.
[^notion]: Notion, 「AI Meeting Notes」, 공식 도움말, 2026-08-11 확인, https://www.notion.com/help/ai-meeting-notes.
[^genspark]: Genspark, 「Genspark AI Workspace 6.0」, 공식 블로그, 2026-07-20, 2026-09-07 확인, https://www.genspark.ai/blog/genspark-ai-workspace-6.
[^genspark-notes]: Genspark, 「AI Note Taker for Meetings」·「AI Meeting Notes」, 공식 제품 페이지·도움말, 2026-09-07 확인, https://www.genspark.ai/tools/ai-note-taker, https://www.genspark.ai/helpcenter/ai-meeting-notes.
[^micky]: 조슈아앤컴퍼니, 「Micky — AI 회의록·팀 맥락 에이전트」·「Micky 한국어 소개」, 회사 솔루션 페이지·공식 제품 페이지, 2026-09-07 확인, https://joshua.site/solutions/micky, https://micky.pro/ko.
[^wispr]: Wispr Flow, 「Notetaker」, 공식 제품·FAQ 페이지, 2026-08-11 확인, https://wisprflow.ai/notetaker.
[^zoom]: Zoom, 「Zoom launches ZoomMate」, 공식 뉴스룸, 2026-06-01, 2026-08-11 확인, https://news.zoom.com/zoom-launches-zoommate/.
