# Linear 이슈 100개 원문 보존

갱신: 2026-10-16

APP 팀의 비보관 이슈 중 Low·Medium·우선순위 미지정 후보 179개를 조회했다. 기존 docs Markdown에 이슈 번호가 이미 나오는 후보는 중복 보존을 피하려고 보수적으로 제외했다. 이는 제외된 이슈가 모두 완전히 보존됐다는 판정은 아니다. 진행 중 이슈도 제외했다. Low부터, 다음 Medium, 마지막 미지정 순으로 골랐고 같은 우선순위 안에서는 마지막 수정이 오래된 순서다. 미지정은 낮은 우선순위라는 뜻이 아니며 부족분으로만 포함했다.

100개 구성은 Low 24개·Medium 59개·미지정 17개다. 본문 100개, 댓글 141개, 조회된 이슈 메타데이터·관계·첨부 링크를 보존했다. 원문 보존 커밋 `79fd0aa`와 원격 변경 병합 커밋 `baecd739`를 docs `main`에 push한 뒤, 사용자 요청으로 아래 100개 이슈를 Linear에서 삭제했다. 각 ID의 삭제 완료 알림 또는 이미 삭제된 이슈의 복구 메뉴를 확인했고, 100개 고유 ID를 보존 목록과 대조했다. Linear의 `Recently deleted`에서 30일 동안 복구할 수 있다. 첨부 파일·외부 링크 대상 문서의 실제 바이트와 Linear 편집 이력 전체는 보존 대상에 포함되지 않는다.

프로젝트가 있으면 해당 프로젝트의 spec에 넣었다. 기존 PRD는 유지했고, 없는 프로젝트 PRD는 프로젝트 설명 원문으로 만들었다. 프로젝트 미지정 이슈는 `_미분류/APP-nnn/`의 PRD에서 spec 원문을 참조한다. 원문 속 상대 경로는 원문 그대로이며 현재 저장소에서 유효한 링크로 보장하지 않는다.

## 보존한 이슈

- [APP-937 — 턴 노트 상태 전송 경로 제거와 컨텍스트 읽기 턴 확인 필수화](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-937/spec.md) · Low · Backlog · 댓글 0개
- [APP-936 — 채팅 턴 컨텍스트를 server 읽기로 가져와 checkpoint에 고정](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-936/spec.md) · Low · Backlog · 댓글 0개
- [APP-1006 — 이벤트 리스너가 동기·커밋 후로 섞여 있고 아웃박스가 없다](_미분류/APP-1006/spec.md) · Low · Done · 댓글 2개
- [APP-1007 — REST·WebSocket 계약 정리가 밀려 있다 (경로 재배치, 페이지네이션 통일, 미사용 엔드포인트)](_미분류/APP-1007/spec.md) · Low · Done · 댓글 2개
- [APP-1011 — PRO-57 마무리 정리가 남았다 (qa-kit, 테스트, docs 다이어그램)](_미분류/APP-1011/spec.md) · Low · Done · 댓글 3개
- [APP-1005 — realtime을 별도 프로세스·ECS 서비스로 분리할 수 없다](_미분류/APP-1005/spec.md) · Low · Backlog · 댓글 0개
- [APP-1020 — 에이전트 채팅 목록이 최근 50개에서 잘려 이전 대화에 닿을 수 없다](_미분류/APP-1020/spec.md) · Low · Done · 댓글 2개
- [APP-1032 — 임시 참여자 목록에 페이지네이션이 없어 쌓일수록 응답이 커진다](_미분류/APP-1032/spec.md) · Low · Done · 댓글 1개
- [APP-1039 — 임시 참여자 전체 수가 읽은 수보다 작게 나올 수 있다](_미분류/APP-1039/spec.md) · Low · Done · 댓글 0개
- [APP-1022 — 배포 중 전사 폴백이 발화를 지우거나 겹쳐 기록한다](_미분류/APP-1022/spec.md) · Low · Backlog · 댓글 0개
- [APP-1045 — 기동 때마다 Flyway outOfOrder WARN 이 찍혀 경고 로그가 소음이 된다](_미분류/APP-1045/spec.md) · Low · Done · 댓글 2개
- [APP-1027 — Slack 으로 회의 요약·할 일을 보내거나 받을 수 없다](PRO-60-외부-도구-연동-확장/spec/APP-1027/spec.md) · Low · Backlog · 댓글 0개
- [APP-1028 — Google Calendar 일정에서 회의를 만들거나 결과를 남길 수 없다](PRO-60-외부-도구-연동-확장/spec/APP-1028/spec.md) · Low · Backlog · 댓글 0개
- [APP-1029 — Google Drive 문서를 프로젝트 지식으로 읽거나 결과를 저장할 수 없다](PRO-60-외부-도구-연동-확장/spec/APP-1029/spec.md) · Low · Backlog · 댓글 0개
- [APP-1015 — 목록 API 페이지네이션이 두 방식으로 갈려 있고 목록 16개는 무제한이다](_미분류/APP-1015/spec.md) · Low · Done · 댓글 2개
- [APP-935 — 기존 에이전트 컨텍스트 읽기의 턴 확인과 분석 흐름 상태 제공](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-935/spec.md) · Low · Backlog · 댓글 0개
- [APP-1047 — 예상된 4xx 응답 로그의 메시지 `업무 예외 거절`이 어휘 규칙과 어긋난다](_미분류/APP-1047/spec.md) · Low · Done · 댓글 1개
- [APP-1051 — CI 이미지 잡이 도커 빌드 기록 아티팩트를 쌓아 Actions 저장공간 한도에 닿는다](_미분류/APP-1051/spec.md) · Low · Done · 댓글 0개
- [APP-1053 — 모듈 분리 뒤 CI 빌드 잡의 Check formatting 이 33초에서 64초로 늘었다](_미분류/APP-1053/spec.md) · Low · Done · 댓글 0개
- [APP-1035 — Vercel Analytics·Speed Insights 가 없어 성능을 배포별로 볼 수 없다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1035/spec.md) · Low · Done · 댓글 2개
- [APP-1037 — 유입 분석 도구(GA 등)를 쓸지 정해지지 않아 사용자 유입을 모른다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1037/spec.md) · Low · Done · 댓글 1개
- [APP-1071 — 서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1071/spec.md) · Low · Done · 댓글 3개
- [APP-1100 — 회의 종료 직후 분석 흐름 상태가 자동 요청 전에 NOT_REQUESTED 로 보입니다 (server)](_미분류/APP-1100/spec.md) · Low · Done · 댓글 2개
- [APP-1118 — 시계가 나노초를 주는 환경에서 영속 IT 3건이 실패합니다 (server)](_미분류/APP-1118/spec.md) · Low · Done · 댓글 1개
- [APP-772 — 화자 분리가 옛 모델 precision-2 로 돌고 있어, 새 회의 전부의 화자 구분이 기본 모델에 묶여 있습니다](_미분류/APP-772/spec.md) · Medium · Done · 댓글 0개
- [APP-838 — ECS 오토스케일 도입 — server·ai 최소 2 · 최대 3, CPU 목표 추적과 상한 도달 알람](_미분류/APP-838/spec.md) · Medium · Done · 댓글 3개
- [APP-861 — server 로그 일관성 정리 — 민감정보 제거 · 레벨·스택·소음 · 키 이름·말투 · 규약 개정](_미분류/APP-861/spec.md) · Medium · Done · 댓글 0개
- [APP-1012 — Soniox 끝점 최대 지연 1.5초와 실시간 화자 분리 끄기](_미분류/APP-1012/spec.md) · Medium · Done · 댓글 1개
- [APP-1017 — 쉬지 않고 말하면 한 발화가 수 분까지 길어진다](_미분류/APP-1017/spec.md) · Medium · Done · 댓글 2개
- [APP-1018 — 쉬지 않고 말할 때 Soniox 끝점 지연이 길어 발화 확정이 늦다](_미분류/APP-1018/spec.md) · Medium · Done · 댓글 2개
- [APP-1021 — Langfuse 크레딧 소진으로 span 내보내기가 403 으로 실패해 ERROR 알림이 울린다](_미분류/APP-1021/spec.md) · Medium · Done · 댓글 1개
- [APP-1019 — 노트 목록에 페이지네이션이 없어 노트가 쌓일수록 느려진다](_미분류/APP-1019/spec.md) · Medium · Done · 댓글 1개
- [APP-1013 — 에이전트 채팅의 생각 과정이 단계마다 한 줄씩 길게 쌓이고 라벨이 두 번 찍힙니다](_미분류/APP-1013/spec.md) · Medium · Done · 댓글 3개
- [APP-1033 — 할 일·요약 탭의 쓰기가 응답까지 잠기고 재조회가 화면을 흔든다](_미분류/APP-1033/spec.md) · Medium · Done · 댓글 1개
- [APP-1038 — 「모든 노트」에서 새 노트가 첫 프로젝트로 조용히 만들어진다](_미분류/APP-1038/spec.md) · Medium · Done · 댓글 1개
- [APP-1041 — 신규 가입자와 초대 수를 운영 대시보드에서 볼 수 없다](_미분류/APP-1041/spec.md) · Medium · Done · 댓글 1개
- [APP-1042 — 실시간 전사·타임라인에서 위로 올리려 해도 아래로 다시 고정된다](_미분류/APP-1042/spec.md) · Medium · Done · 댓글 1개
- [APP-1043 — 할 일 목록에 페이지네이션이 없어 웹이 전건을 받아 필터하고, 쌓일수록 느려진다](_미분류/APP-1043/spec.md) · Medium · Done · 댓글 3개
- [APP-1044 — 에이전트 채팅의 생각 과정 줄들이 줄바꿈 없이 한 문장으로 붙어 보인다](_미분류/APP-1044/spec.md) · Medium · Done · 댓글 2개
- [APP-1050 — 채팅 agent의 웹 검색 도구 — OpenRouter 웹 검색 · 엔진 비교와 확정](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-1050/spec.md) · Medium · Done · 댓글 4개
- [APP-1063 — 워치독이 승인 재개 직후의 턴을 승인 대기로 다시 정산하려 합니다](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-1063/spec.md) · Medium · Done · 댓글 3개
- [APP-1064 — 타임라인 줄 시각 요소 공용화 — 유형 글자색 · 제목 무게 · 줄 격자 · 「논의 중」 칩](_미분류/APP-1064/spec.md) · Medium · Done · 댓글 2개
- [APP-938 — 에이전트 내부 경로를 대화 카드 범위로 제한](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-938/spec.md) · Medium · Done · 댓글 3개
- [APP-1066 — 검토 제안 카드의 「유지」가 무엇을 남기는지 읽히지 않습니다](_미분류/APP-1066/spec.md) · Medium · Done · 댓글 2개
- [APP-1062 — 에이전트 일괄 쓰기 요청과 승인 재개 직후 정산이 운영에 WARN을 남깁니다](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-1062/spec.md) · Medium · Done · 댓글 2개
- [APP-1026 — 데스크톱 앱 설치와 컴퓨터 소리 녹음 사용법 가이드가 없다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1026/spec.md) · Medium · Done · 댓글 2개
- [APP-1023 — 첫 가입 사용자가 첫 요약까지 가는 길을 안내받지 못한다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1023/spec.md) · Medium · Done · 댓글 4개
- [APP-1024 — 사용자가 읽을 도움말 문서가 없다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1024/spec.md) · Medium · Done · 댓글 3개
- [APP-1069 — 온보딩·도움말·데스크톱 가이드를 사람이 직접 따라가 확인하지 않았다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1069/spec.md) · Medium · Done · 댓글 1개
- [APP-1036 — 검색에서 HeyMoa 가 안 나온다 (Search Console·검색용 정적 페이지 없음)](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1036/spec.md) · Medium · Done · 댓글 2개
- [APP-1068 — PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1068/spec.md) · Medium · Done · 댓글 2개
- [APP-1034 — 제품 분석(PostHog)이 없어 가입에서 첫 요약까지 이탈 지점을 모른다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1034/spec.md) · Medium · Done · 댓글 3개
- [APP-1070 — 분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1070/spec.md) · Medium · Done · 댓글 2개
- [APP-1072 — 화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1072/spec.md) · Medium · Done · 댓글 2개
- [APP-1076 — 그래프 보기 위쪽 문단이 회의 한 문장이 아니라 옛 요약 문단을 보입니다](PRO-36-프로젝트-맥락-연결/spec/APP-1076/spec.md) · Medium · Done · 댓글 2개
- [APP-1056 — dev 영속 통합 시험 3건이 시각 정밀도 차이로 실패합니다](_미분류/APP-1056/spec.md) · Medium · Backlog · 댓글 0개
- [APP-926 — 회의 간 연결 표시 — 마인드맵 두 층 · 충돌 검토 (web)](PRO-36-프로젝트-맥락-연결/spec/APP-926/spec.md) · Medium · Backlog · 댓글 0개
- [APP-1067 — 회의 뒤 요약 정리 — 「언제 정해졌나」 띠 삭제 · 주제 전부 표시 · 「더 불러오기」 · 그래프 「그 밖의 항목」](PRO-36-프로젝트-맥락-연결/spec/APP-1067/spec.md) · Medium · Done · 댓글 3개
- [APP-1085 — 배치 실행 채점과 단계별 보고서](PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1085/spec.md) · Medium · Backlog · 댓글 0개
- [APP-1086 — 운영 회의 정제 데이터셋과 기록 경계 재생](PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1086/spec.md) · Medium · Backlog · 댓글 0개
- [APP-1087 — heymoa-lab GitHub private 저장소 등록](PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1087/spec.md) · Medium · Done · 댓글 1개
- [APP-1099 — 회의를 종료하자마자 요약 탭에 분석 요청 버튼이 잠깐 눌리게 보입니다](_미분류/APP-1099/spec.md) · Medium · Done · 댓글 1개
- [APP-1101 — 마우스로 쓰는 중에도 「본문으로 건너뛰기」가 화면 왼쪽 위에 떠서 가립니다](_미분류/APP-1101/spec.md) · Medium · Done · 댓글 1개
- [APP-1103 — 회의 종료 직후 요약 탭의 분석 요청 임시 숨김 제거](_미분류/APP-1103/spec.md) · Medium · Done · 댓글 1개
- [APP-1098 — 회의 종료 확인창의 참여자 지정 안내](_미분류/APP-1098/spec.md) · Medium · Done · 댓글 2개
- [APP-1082 — ai DB 프롬프트 버전과 배포 등록 경로](PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1082/spec.md) · Medium · Done · 댓글 3개
- [APP-1104 — 참여자 한 명으로 종료한 회의의 화자 분리가 화자 수 힌트 없이 돕니다 (server)](_미분류/APP-1104/spec.md) · Medium · Done · 댓글 1개
- [APP-1105 — 회의 종료 확인창이 우측 상단 닫기 버튼과 배경 클릭으로 닫히지 않고 참여자 1명 안내가 사실과 어긋납니다](_미분류/APP-1105/spec.md) · Medium · Done · 댓글 1개
- [APP-1083 — Langfuse 제거와 Grafana 프롬프트 버전 관측](PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1083/spec.md) · Medium · Done · 댓글 5개
- [APP-1102 — 회의 종료 확인창의 참여자 표시와 「참여자 지정하러 가기」의 선택창 바로 열기](_미분류/APP-1102/spec.md) · Medium · Done · 댓글 1개
- [APP-1084 — 실시간 lane부터 프로젝트 분석까지 순차 배치 실행](PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1084/spec.md) · Medium · Todo · 댓글 0개
- [APP-1061 — 채팅 웹 검색이 사용자가 준 주소를 열지 못하고 다시 검색함](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-1061/spec.md) · Medium · Todo · 댓글 0개
- [APP-1109 — 복사한 회의록 머리말에 참석자가 인원수만 나오고 이름이 없습니다](_미분류/APP-1109/spec.md) · Medium · Done · 댓글 1개
- [APP-1108 — 노트 내용을 항목별이 아니라 한 번에 복사·내보낼 수 없습니다](_미분류/APP-1108/spec.md) · Medium · Done · 댓글 1개
- [APP-1107 — 실시간 핵심 관계 — 결정의 이유·반박 판정 구조와 정밀 개선 (ai)](PRO-48-명제·관계-온톨로지와-AI-workflow-품질-고도화/spec/APP-1107/spec.md) · Medium · Backlog · 댓글 0개
- [APP-1106 — 참여자 선택창이 외부인을 추가할 수 있다는 것을 알려 주지 않습니다](_미분류/APP-1106/spec.md) · Medium · Done · 댓글 1개
- [APP-1110 — 참여자 추가 팝업에서 멤버·외부인 관리 설정으로 바로 갈 수 없습니다](_미분류/APP-1110/spec.md) · Medium · Done · 댓글 1개
- [APP-1117 — 에이전트 빈 대화 화면이 무엇을 할 수 있는지 알려 주지 못하고 제안이 아래쪽에 치우쳐 있습니다](_미분류/APP-1117/spec.md) · Medium · Done · 댓글 1개
- [APP-924 — 실시간 안건·관계 연결을 회의당 thread 둘로 — 4묶음마다 확정 · 도착마다 판정 삭제 (ai)](PRO-48-명제·관계-온톨로지와-AI-workflow-품질-고도화/spec/APP-924/spec.md) · Medium · Done · 댓글 4개
- [APP-1116 — 끝난 노트의 회의 중 안건 쓰기 허용 — 회의 뒤 안건 callback 전까지 (server)](PRO-48-명제·관계-온톨로지와-AI-workflow-품질-고도화/spec/APP-1116/spec.md) · Medium · Done · 댓글 4개
- [APP-1144 — 외부 사업자(Soniox·pyannote.ai·OpenAI 등)의 음성 처리·국외 이전에 대한 동의와 안내를 확정한다](_미분류/APP-1144/spec.md) · Medium · Backlog · 댓글 0개
- [APP-1145 — 음성 파일 보관·파기 정책을 확정하고 개인정보 처리방침의 「확인 중」 문구를 사실로 바꾼다](_미분류/APP-1145/spec.md) · Medium · Backlog · 댓글 0개
- [APP-1146 — 개인정보 열람·정정·삭제·동의 철회 요청을 처리할 절차와 화면을 점검한다](_미분류/APP-1146/spec.md) · Medium · Backlog · 댓글 0개
- [APP-1078 — 데스크톱 앱에서 브라우저 로그인을 취소한 뒤 다시 로그인하지 못하는 문제](_미분류/APP-1078/spec.md) · No priority · Done · 댓글 2개
- [APP-1054 — 실시간 안건 주기 확정과 회의 뒤 소속 기반 확정 (ai)](PRO-36-프로젝트-맥락-연결/spec/APP-1054/spec.md) · No priority · Done · 댓글 6개
- [APP-1080 — 사용 가이드(도움말) 진입점을 사이드바와 랜딩 상단 바로 꺼낸다](_미분류/APP-1080/spec.md) · No priority · Done · 댓글 1개
- [APP-1081 — 도움말 → 사용 가이드로 이름·경로를 통일하고 문장·머리 판을 다듬는다](_미분류/APP-1081/spec.md) · No priority · Done · 댓글 1개
- [APP-1088 — 랜딩 상단 바 메뉴 정리와 구간 이동 위치 정정](_미분류/APP-1088/spec.md) · No priority · Done · 댓글 2개
- [APP-1089 — 데스크탑 브라우저에서 요약 복사가 「브라우저가 클립보드 접근을 막았습니다」로 실패한다](_미분류/APP-1089/spec.md) · No priority · Done · 댓글 1개
- [APP-1090 — 노트 검토 그래프가 본문 칸(680px)에 갇혀 작게 보인다 — 그래프만 넓게 펼친다](_미분류/APP-1090/spec.md) · No priority · Done · 댓글 1개
- [APP-1094 — 메뉴 막대에서 뷰어로 보는 회의가 얼마나 진행됐는지 경과 시간을 보여 준다](_미분류/APP-1094/spec.md) · No priority · Done · 댓글 1개
- [APP-1095 — Mac 메뉴 막대 팝오버가 다른 데스크탑(Space)에서 안 열리고 창이 있던 Space로 화면이 넘어간다](_미분류/APP-1095/spec.md) · No priority · Done · 댓글 1개
- [APP-1092 — 데스크탑 앱 메뉴 막대에서 내가 녹음하지 않고 뷰어로 보는 진행 중 회의도 볼 수 있게 한다](_미분류/APP-1092/spec.md) · No priority · Done · 댓글 1개
- [APP-1093 — 데스크탑 메뉴 막대 팝오버에 진행 중인 회의 목록을 보여 주고 눌러서 연다](_미분류/APP-1093/spec.md) · No priority · Done · 댓글 1개
- [APP-1091 — 입력 장치가 바뀌어 마이크 트랙이 끊겨도 녹음이 마이크를 다시 잡지 못한다](_미분류/APP-1091/spec.md) · No priority · Done · 댓글 0개
- [APP-1096 — 메뉴 막대 팝오버에서 뷰어로 보던 회의를 끝내고 진행 중 회의 목록으로 돌아간다](_미분류/APP-1096/spec.md) · No priority · Done · 댓글 0개
- [APP-1097 — 메뉴 막대 잔손질: 우클릭 메뉴에 진행 중 회의, 진행 중 회의 개수 표시, 로그인 시 자동 실행](_미분류/APP-1097/spec.md) · No priority · Done · 댓글 0개
- [APP-1115 — 빌드가 Google Fonts를 내려받지 못하면 실패합니다](_미분류/APP-1115/spec.md) · No priority · Done · 댓글 3개
- [APP-1129 — 요약 화면 공유하기 메뉴의 너비를 줄입니다](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-1129/spec.md) · No priority · Done · 댓글 1개
- [APP-1127 — 워크스페이스에 처음 들어온 사용자가 우하단 에이전트 채팅 버튼이 무엇인지 알아보지 못합니다](PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1127/spec.md) · No priority · Done · 댓글 1개
