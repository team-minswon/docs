# Genspark AI Meeting Notes · SecondBrain

조사일: 2026-09-07

Genspark의 회의록은 독립 제품이 아니라 AI Workspace의 입력 채널이다. Apple Watch·휴대폰·웹 녹음, 온라인 회의에 자동 참가하는 Meeting Bot, 카드형 녹음기 SecondBrain Note가 회의를 받아 결정·할 일이 있는 노트로 만들고, 그 노트가 이메일·캘린더·업무 앱과 함께 영속 기억 SecondBrain에 쌓여 에이전트가 후속 업무를 수행한다. 2026년 7월 한국에 공식 진출했으므로 국내에서도 비교 대상이 된다.[^workspace] [^notetaker] [^zdnet]

## 확인된 경쟁 동작

녹음형 회의록은 Apple Watch를 두 번 두드려 시작하고 iOS·Android·웹에서도 녹음하거나 오디오 파일을 올린다. 녹음 시간 제한이 없고, 기기 마이크만 쓰며 시스템 오디오는 잡지 않는다. Google·Outlook 캘린더를 연결하면 Meeting Bot이 Zoom·Google Meet·Microsoft Teams·Webex·GoToMeeting 회의에 자동으로 들어가 기록하고 끝나면 참석자 전원에게 노트를 보낸다. 봇은 Recall.ai 위에서 돌고 전사는 Gemini 2.5 Flash가 맡으며, 19개 언어에서 실시간 화자 분리를 제공한다고 제품 페이지가 밝힌다.[^help] [^notetaker]

노트는 제목·안건·핵심 결정·논의 하이라이트와 전체 전사로 구성되고, 액션 아이템은 발화에 담당자와 기한이 있으면 함께 적는다. 회의 내용에 AI 채팅으로 질문하고 Google Docs·PDF·Notion·공유 링크로 내보낸다. 노트는 직접 고칠 수 있지만 되돌리기와 버전 이력이 없고, 전사문은 복사만 되며 편집할 수 없다.[^help] [^notetaker]

SecondBrain은 Gmail·Outlook·Google Calendar·Slack·Notion·HubSpot·Salesforce와 AI Meeting Notes를 자동으로 모아 사용자 한 사람만 접근하는 지속 기억으로 만들고, Super Agent와 업무별 Suite가 이 맥락으로 문서 작성·조사·반복 업무를 수행한다. SecondBrain Note는 2026년 7월 21일 출시한 카드 두께의 녹음기로 정가 199달러, 35시간 연속 녹음, 마이크 4개와 골전도 센서를 갖췄다. 녹음은 기기에 남지 않고 클라우드로 보내 전사·요약하며, 2분을 넘긴 녹음만 요약을 만든다. 무료 사용자는 월 300분까지 전사하고 Plus·Pro는 무제한이다.[^workspace] [^secondbrain] [^note] [^store]

Genspark는 2026년 7월 24일 서울에서 한국 공식 진출을 발표하고 3년간 1억 달러 투자와 LG U+·미래에셋 협력을 밝혔다. 데이터는 Microsoft Azure에 저장하고 음성은 OpenAI·Anthropic·Google·xAI·ElevenLabs 등 외부 제공사로 전송한다고 개인정보 처리방침이 적는다.[^zdnet] [^privacy]

일본어 매체의 제3자 실측에서는 2인 회의의 숫자 데이터가 모두 정확히 전사됐고 노트에 “핵심 결정과 근거”·기한 있는 액션 아이템이 들어갔으며, SecondBrain에 자연어로 물으면 지난 회의의 기한 있는 할 일을 돌려줬다. 같은 실측에서 부정형 문장이 긍정형으로 잘못 전사된 사례가 있었다. 한국어 회의에 대한 공개 실측은 찾지 못했다.[^macfan]

## 참고할 강점과 패턴

잘하는 점은 대면·온라인·하드웨어 어느 입력이든 같은 노트 구조와 같은 기억으로 흘러가게 한 것이다. 시계 두 번 두드리기와 카드 버튼 하나로 대면 회의 입력의 마찰을 최소로 낮췄고, 기억을 검색 결과로 끝내지 않고 다음 행동의 공통 맥락으로 쓴다. HeyMoa는 회의 전 브리핑과 외부 실행을 별도 기능으로 붙이기보다 같은 프로젝트 상태를 읽고 갱신하는 연속 흐름으로 설계할 필요가 있다.

## 한계와 차별화 기회

노트에 “핵심 결정”과 담당자·기한 있는 액션 아이템이 기본으로 들어가므로, 회의 한 건에서 결정을 뽑아 구조화한다는 것만으로는 Genspark와 구분되지 않는다. 반면 공식 자료 어디에도 결정 후보를 사람이 확정·기각하는 절차, 새 결정이 이전 결정을 대체한 이력, 이전 결정과의 충돌 감지, 노트의 버전 이력이 없다. 기억은 개인 소유이며 팀 공동의 결정 상태를 관리하지 않는다. 외부 연동은 문서·CRM·메시지 중심이고 이슈 트래커에 승인한 일을 쓰고 결과를 원 결정으로 되돌리는 흐름은 확인되지 않는다. HeyMoa의 기회는 기억의 양이 아니라 사람이 확인한 현재 상태와 변경 근거를 팀 단위로 유지하는 데 있다.

부정형을 긍정형으로 잘못 전사한 실측 사례는 결정 문장의 뜻이 뒤집힐 수 있음을 보여 준다. [사람이 확정하는 검토](../../ledger/decisions.md#확정-최종-검토)와 [근거 발화 링크](../../ledger/decisions.md#근거-필수-규칙)가 한국어 결정 문장에서 왜 필요한지 설명할 근거가 된다.

## 판단을 뒤집을 신호

Genspark가 결정의 확정·대체 이력과 외부 실행 결과를 같은 기억에서 팀 단위로 관리하고, 한국어 대면 회의에서 화자와 녹음 동의까지 안정적으로 다루면 프로젝트 기억과 실행 환류 가설을 함께 재판정한다. 무료 녹음형 회의록과 월 300분 무료 하드웨어 전사가 학생 팀에 자리 잡으면 전사·요약 자체로는 경쟁할 수 없다는 전제가 더 강해진다.

## 미확인

- 녹음형(시계·휴대폰) 전사 엔진이 Gemini 2.5 Flash인지 다른 STT인지
- 한국어 회의 전사·화자 분리 정확도
- 요금제별 Meeting Bot 사용 한도와 분당 크레딧 단가
- SecondBrain의 “결정”이 검색 가능한 문맥인지 상태를 가진 항목인지
- 외부 쓰기 전 승인 단위와 실패·재실행·결과 회수 방식
- 개인 요금제에서 회의 녹음이 모델 학습에 쓰이는지 여부
- 팀 단위로 공유되는 기억의 범위와 GenTeam과의 관계

## 참고문헌

[^workspace]: Genspark, 「Genspark AI Workspace 6.0」, 공식 블로그, 2026-07-20, 2026-09-07 확인, https://www.genspark.ai/blog/genspark-ai-workspace-6.
[^notetaker]: Genspark, 「AI Note Taker for Meetings」, 공식 제품 페이지, 2026-09-07 확인, https://www.genspark.ai/tools/ai-note-taker.
[^help]: Genspark, 「AI Meeting Notes」, 공식 도움말, 2026-09-07 확인, https://www.genspark.ai/helpcenter/ai-meeting-notes.
[^secondbrain]: Genspark, 「SecondBrain」, 공식 도움말, 2026-09-07 확인, https://www.genspark.ai/helpcenter/secondbrain.
[^note]: Genspark, 「SecondBrain Note」, 공식 도움말, 2026-09-07 확인, https://www.genspark.ai/helpcenter/secondbrain-note.
[^store]: Genspark, 「SecondBrain Note」, 공식 판매·사양 페이지, 2026-09-07 확인, https://shop.genspark.ai/.
[^privacy]: Genspark, 「Privacy Policy」, 공식 페이지, 최종 개정 2026-07-24, 2026-09-07 확인, https://www.genspark.ai/privacy.
[^zdnet]: 한정호, 「젠스파크, 한국 공식 진출…3년간 1억 달러 투자」, ZDNet Korea, 2026-07-24, 2026-09-07 확인, https://zdnet.co.kr/view/?no=20260724171937.
[^macfan]: 佐藤彰紀, 「SecondBrain Note 実測」, Mac Fan, 2026-08-19, 2026-09-07 확인, https://macfan.book.mynavi.jp/article/113067/. 제3자 실측이며 공식 자료가 아니다.
