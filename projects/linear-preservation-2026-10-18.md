# Linear 이슈 95개 이관과 삭제

갱신: 2026-10-18

## 선정 기준과 범위

2026-10-11 00:00 KST 이전 생성(APP 팀, 비보관) 이슈 중 진행 중인 이슈와 진행 중 프로젝트(PRO-36·PRO-48)의 이슈를 제외했다. 생성 시각을 기준으로 했으며 최근 수정 여부는 배제 조건이 아니다. 조건에 맞는 95개(완료 93개·Backlog 1개·Todo 1개)를 보존했다. 미완료 이슈는 APP-930·APP-522다. 이전 2026-10-16 이관 대상 100개와 겹치지 않는다.

본문 95개와 댓글 395개, 조회된 관계·상태·첨부 링크·이슈 메타데이터를 보존했다. 기존 PRD·spec은 유지하고 부족한 Linear 원문·댓글을 spec에 덧붙였다. 같은 본문·댓글은 중복하지 않았다. 첨부 파일 자체와 링크 대상 외부 문서, 전체 편집 이력은 보존하지 않았다.

## 처리 상태

원문·댓글을 보존한 커밋 `0aa40350`를 docs `main`에 push한 뒤 95개 이슈를 삭제했다. 각 이슈의 삭제 완료 알림을 확인했으며 마지막에 APP 팀 전체 비보관 목록(추가 페이지 없음)을 다시 조회해 대상 95개가 모두 빠졌음을 대조했다. 진행 중 프로젝트 PRO-36·PRO-48은 삭제 대상에서 제외했다. 삭제한 이슈는 Linear Recently deleted에서 30일간 복구 가능하며 영구 삭제는 하지 않는다.

## 대상 이슈

- [APP-1052 — Actions 저장공간 한도에 걸려 dev·main push 의 이미지 빌드가 jar 업로드에서 실패한다](_미분류/APP-1052/spec.md) · Done · 댓글 1개
- [APP-1049 — 인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-1049/spec.md) · Done · 댓글 6개
- [APP-1040 — 외부 에이전트 동의·초대 화면의 옛 머리글과 설정 메뉴 이름 정리 (web)](PRO-54-외부-에이전트-연결/spec/APP-1040/spec.md) · Done · 댓글 3개
- [APP-1031 — 외부 에이전트 연결 안내 카드의 앱별 단계 개편 (web)](PRO-54-외부-에이전트-연결/spec/APP-1031/spec.md) · Done · 댓글 3개
- [APP-1030 — docs 계약 사본(web·WebSocket·설명 문서)이 서버 계약과 어긋나 있다](_미분류/APP-1030/spec.md) · Done · 댓글 2개
- [APP-1014 — 데스크톱 앱에서 메인 창이 잠깐만 멈춰도 녹음이 끊깁니다](_미분류/APP-1014/spec.md) · Done · 댓글 3개
- [APP-1004 — 회의 뒤 분석의 담당·기한이 검토 항목과 할 일에 붙지 않습니다](_미분류/APP-1004/spec.md) · Done · 댓글 2개
- [APP-1003 — api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-1003/spec.md) · Done · 댓글 1개
- [APP-1002 — api 이전 1 — note · proposal · analysis · workspace 컨트롤러](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-1002/spec.md) · Done · 댓글 1개
- [APP-1001 — 전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-1001/spec.md) · Done · 댓글 1개
- [APP-996 — 루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-996/spec.md) · Done · 댓글 1개
- [APP-995 — 노트 토픽의 realtime 이전](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-995/spec.md) · Done · 댓글 1개
- [APP-993 — realtime 소속 판정과 커널 목록](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-993/spec.md) · Done · 댓글 1개
- [APP-990 — 외부 어댑터의 infra 모듈 이전](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-990/spec.md) · Done · 댓글 1개
- [APP-989 — 영속 구현의 persistence 모듈 이전](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-989/spec.md) · Done · 댓글 1개
- [APP-979 — 팀 구현 규칙 반영 — 모듈 구조 · 의존 방향 · 새 코드 위치](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-979/spec.md) · Done · 댓글 1개
- [APP-973 — core 이동 0 — realtime 이 쓰는 커널](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-973/spec.md) · Done · 댓글 1개
- [APP-964 — 경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-964/spec.md) · Done · 댓글 1개
- [APP-963 — core 이동 3 — analysis · project · agent 도메인](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-963/spec.md) · Done · 댓글 1개
- [APP-962 — 배포 후 점검 — 헬스체크 · 로그 키 · 대시보드 · 알림](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-962/spec.md) · Done · 댓글 2개
- [APP-958 — core 이동 2 — note · proposal · diarization · transcription](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-958/spec.md) · Done · 댓글 1개
- [APP-956 — 아키텍처 규칙 최종 대조 — 시나리오 · 롤백 리허설 · rebase](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-956/spec.md) · Done · 댓글 1개
- [APP-951 — core 이동 1 — workspace · user · outbox · notification · auth · integration](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-951/spec.md) · Done · 댓글 1개
- [APP-950 — core 의 JPA 임시 허용 제거](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-950/spec.md) · Done · 댓글 1개
- [APP-949 — 영속 분리 기반 — 감사 기반 · 식별자 · 투영 규약](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-949/spec.md) · Done · 댓글 1개
- [APP-945 — 모듈 경계 규칙 테스트](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-945/spec.md) · Done · 댓글 1개
- [APP-944 — 시작 시점 기준선 — 테스트 결과 · 계약 해시 · 리스너·빈 인벤토리](PRO-57-하나의-boot-안에서-ws와-api-경계-분리/spec/APP-944/spec.md) · Done · 댓글 1개
- [APP-941 — 워크스페이스 외부 에이전트 관리 화면과 막힘 표시 (web)](PRO-54-외부-에이전트-연결/spec/APP-941/spec.md) · Done · 댓글 5개
- [APP-940 — 관리자용 외부 에이전트 연결 목록과 관리자 회수 (server)](PRO-54-외부-에이전트-연결/spec/APP-940/spec.md) · Done · 댓글 4개
- [APP-939 — 워크스페이스 외부 에이전트 허용 켜기·끄기 (server)](PRO-54-외부-에이전트-연결/spec/APP-939/spec.md) · Done · 댓글 6개
- [APP-933 — 운영 OAuth 연결 안내 켜기와 안내 한 갈래로 정리 (web)](PRO-54-외부-에이전트-연결/spec/APP-933/spec.md) · Done · 댓글 4개
- [APP-932 — 운영 외부 에이전트 OAuth 켜기와 에이전트별 연결 확인 (server)](PRO-54-외부-에이전트-연결/spec/APP-932/spec.md) · Done · 댓글 4개
- [APP-930 — 승인한 에이전트 변경의 화면 반영](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-930/spec.md) · Backlog · 댓글 0개
- [APP-929 — 채팅 agent의 heymoa 쓰기 provider](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-929/spec.md) · Done · 댓글 2개
- [APP-928 — 채팅 agent의 상태별 컨텍스트와 지시문 층](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-928/spec.md) · Done · 댓글 3개
- [APP-927 — 에이전트 쓰기용 내부 경로와 턴 노트 상태](PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-927/spec.md) · Done · 댓글 3개
- [APP-910 — 긴 회의 전사 조회·렌더링·검색 개선](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-910/spec.md) · Done · 댓글 16개
- [APP-901 — 첫 방문과 만료 세션을 구분하는 인증 상태 API 제공](_미분류/APP-901/spec.md) · Done · 댓글 7개
- [APP-896 — Mac 관찰·회귀·보안 리뷰와 베타 배포 검증 정리](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-896/spec.md) · Done · 댓글 7개
- [APP-895 — 앱 아이콘과 Mac·Windows 설치 파일을 만들고 GitHub로 배포하기](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-895/spec.md) · Done · 댓글 32개
- [APP-894 — 메뉴 막대에 녹음 상태 표시하고 종료 시 녹음 보호하기](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-894/spec.md) · Done · 댓글 10개
- [APP-893 — 데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-893/spec.md) · Done · 댓글 17개
- [APP-892 — 마이크와 컴퓨터 소리를 함께 녹음해 전사하기](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-892/spec.md) · Done · 댓글 7개
- [APP-891 — 브라우저 로그인 결과를 데스크톱 앱 세션으로 연결하기 (서버)](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-891/spec.md) · Done · 댓글 12개
- [APP-890 — 기존 웹을 그대로 사용하는 Mac·Windows 데스크톱 앱 기반 만들기](PRO-55-데스크톱-회의-사운드-캡처/spec/APP-890/spec.md) · Done · 댓글 5개
- [APP-889 — 외부 에이전트 연결 화면의 OAuth 연결 목록과 안내 전환 (web)](PRO-54-외부-에이전트-연결/spec/APP-889/spec.md) · Done · 댓글 4개
- [APP-888 — 외부 에이전트 연결 동의 화면 (web)](PRO-54-외부-에이전트-연결/spec/APP-888/spec.md) · Done · 댓글 3개
- [APP-887 — OAuth refresh 토큰 교체와 재사용 감지 (server)](PRO-54-외부-에이전트-연결/spec/APP-887/spec.md) · Done · 댓글 4개
- [APP-886 — 동의로 만든 위임과 OAuth access 토큰 발급 (server)](PRO-54-외부-에이전트-연결/spec/APP-886/spec.md) · Done · 댓글 4개
- [APP-885 — OAuth 인가 서버 골격과 클라이언트 자체 등록 (server)](PRO-54-외부-에이전트-연결/spec/APP-885/spec.md) · Done · 댓글 4개
- [APP-883 — AI 생존 신호로 멈춘 채팅을 감지하고 정산](_미분류/APP-883/spec.md) · Done · 댓글 6개
- [APP-881 — FAILED 아웃박스 행과 DEGRADED 회의 수 게이지](_미분류/APP-881/spec.md) · Done · 댓글 6개
- [APP-875 — 아웃박스 SQS 전송 호출의 시한과 정체 관측 · 시험 워크스페이스 목록](_미분류/APP-875/spec.md) · Done · 댓글 4개
- [APP-873 — 분석 실행 임대 갱신 — 일꾼 사망 뒤 인수를 가시성 재노출 시각으로 당김](_미분류/APP-873/spec.md) · Done · 댓글 4개
- [APP-862 — DB 접근 계층 재구성 — 동기 엔진 하나 · ORM 전환 · 자체 checkpoint 저장기 · 연결 관측](_미분류/APP-862/spec.md) · Done · 댓글 4개
- [APP-860 — 토큰 갱신 호출에 요청 시한 — refreshAuthOnce · proxy 갱신](_미분류/APP-860/spec.md) · Done · 댓글 0개
- [APP-858 — 배포로 멈춘 채팅 답에 「다시 보내 주세요」 문구 — SERVICE_RESTARTING 실패 코드 계약 · 생성 타입 · 화면 문구](_미분류/APP-858/spec.md) · Done · 댓글 0개
- [APP-857 — AI 가 알린 「서비스 재시작」 실패를 server 가 구분해 정산 — SERVICE_RESTARTING 코드 · error 코드 파싱 · 읽기 폴백](_미분류/APP-857/spec.md) · Done · 댓글 0개
- [APP-845 — [ai] 분석 동시 처리를 SQS 소비자 일꾼 수로 정하고 기능별 연결 몫 상한을 걷는다, 채팅 입장 상한 40→12](_미분류/APP-845/spec.md) · Done · 댓글 2개
- [APP-843 — 외부 에이전트의 회의 목록·회의 전사 읽기 도구 (server)](PRO-54-외부-에이전트-연결/spec/APP-843/spec.md) · Done · 댓글 3개
- [APP-833 — 연속 완료로 요약 접수 재시도가 소진되면 요약이 다시 요청되지 않아 낡은 채 남습니다](_미분류/APP-833/spec.md) · Done · 댓글 3개
- [APP-831 — 할 일 완료를 빠르게 연달아 누르면 프로젝트 요약 접수의 락 경합이 ERROR 알람이 됩니다](_미분류/APP-831/spec.md) · Done · 댓글 4개
- [APP-826 — 외부 에이전트 연결 화면에서 에이전트가 언제 무엇을 했는지 볼 수 없다 (web)](PRO-54-외부-에이전트-연결/spec/APP-826/spec.md) · Done · 댓글 2개
- [APP-825 — 외부 에이전트 연결의 사용 내역(도구 이름·건수·성공 여부)을 읽는 API 가 없다 (server)](PRO-54-외부-에이전트-연결/spec/APP-825/spec.md) · Done · 댓글 2개
- [APP-807 — 프로젝트 개념 요약은 AI 콜백이 오지 않으면 「생성 중」에서 끝나지 않습니다](PRO-53-프로젝트-분석-SQS-전환/spec/APP-807/spec.md) · Done · 댓글 1개
- [APP-806 — 화면 열기 요청에 상태를 바꾸지 않고 HeyMoa 화면 주소만 돌려준다 (server)](PRO-54-외부-에이전트-연결/spec/APP-806/spec.md) · Done · 댓글 2개
- [APP-805 — 위임한 워크스페이스의 프로젝트 기억을 출처·신뢰 등급과 함께 읽는 도구를 연다 (server)](PRO-54-외부-에이전트-연결/spec/APP-805/spec.md) · Done · 댓글 2개
- [APP-804 — 설정에서 외부 에이전트 연결을 만들고, 사용 내역을 보고, 회수한다 (web)](PRO-54-외부-에이전트-연결/spec/APP-804/spec.md) · Done · 댓글 2개
- [APP-803 — MCP 엔드포인트를 열고 개인 토큰으로 위임을 찾아 요청마다 권한을 다시 판정한다 (server)](PRO-54-외부-에이전트-연결/spec/APP-803/spec.md) · Done · 댓글 3개
- [APP-801 — 워크스페이스 위임과 개인 토큰을 만들고 회수한다 (server)](PRO-54-외부-에이전트-연결/spec/APP-801/spec.md) · Done · 댓글 3개
- [APP-799 — server 테스트에 겹치는 IT 케이스와 큰 지원 코드가 남아 있다 (2차)](_미분류/APP-799/spec.md) · Done · 댓글 1개
- [APP-798 — 서비스 다섯 곳의 순수 판단이 DB 호출과 한 클래스에 섞여 있어 단위로 검증하지 못한다](_미분류/APP-798/spec.md) · Done · 댓글 1개
- [APP-794 — 삭제한 heymoa-media 큐의 Destination.MEDIA 상수와 설정 정리](_미분류/APP-794/spec.md) · Done · 댓글 2개
- [APP-793 — server 테스트 스위트에 중복 케이스·고정 대기·분열 컨텍스트가 남아 있다](_미분류/APP-793/spec.md) · Done · 댓글 1개
- [APP-787 — server 프로젝트 분석 요청을 아웃박스·큐로 발행](PRO-53-프로젝트-분석-SQS-전환/spec/APP-787/spec.md) · Done · 댓글 0개
- [APP-770 — 채팅 자리 없음 재시도와 가상 스레드 실행기](PRO-52-에이전트-채팅-몰림-대응/spec/APP-770/spec.md) · Done · 댓글 0개
- [APP-756 — 큐 전환 뒤 회의 분석이 몰리거나 배포가 겹치면 프로젝트 분석이 버려지고 요청이 DLQ로 사라집니다](PRO-51-실시간-전사-끊김-복구/spec/APP-756/spec.md) · Done · 댓글 2개
- [APP-752 — 회의 분석 요청을 큐로 보내기 — 직접 호출 제거 · 대기 상한 12분](PRO-51-실시간-전사-끊김-복구/spec/APP-752/spec.md) · Done · 댓글 1개
- [APP-751 — 회의 분석 요청의 큐 소비 전환 — 자리가 날 때 처리](PRO-51-실시간-전사-끊김-복구/spec/APP-751/spec.md) · Done · 댓글 2개
- [APP-750 — 배포할 때 채팅 답이 「끊겼습니다」로 잘못 멈추고, 노트 화면은 알림 없이 멈춥니다](PRO-51-실시간-전사-끊김-복구/spec/APP-750/spec.md) · Done · 댓글 2개
- [APP-595 — pro-34 AI 구현의 dev 반영 — PRO-46 충돌 해결 · AI 계약 대조 정리 · 흐름 기반 벤치마크·루브릭 · 전체 전사 대비 요약 손실 측정](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-595/spec.md) · Done · 댓글 5개
- [APP-592 — 검토 화면 서버 계약 보강 — 회의 요약 조회 · 분석 제안 내용과 선택 · 이슈·질문 담당·기한](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-592/spec.md) · Done · 댓글 7개
- [APP-577 — 회의 명제 클러스터와 명제 기반 요약 영역](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-577/spec.md) · Done · 댓글 3개
- [APP-570 — PRO-34 스키마·마이그레이션 통일 — JSONB 참조 해체, 옛 관례 적용, V46~V57 을 하나로](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-570/spec.md) · Done · 댓글 6개
- [APP-569 — 회의 뒤 분석의 AI 판정 — 담당·기한 매핑 · 충돌 리트리버 · 회의 간 관계 연결 · 커뮤니티](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-569/spec.md) · Done · 댓글 9개
- [APP-568 — 승인 지식 관계 확장 조회 API — frontier 묶음의 홉 제한 관계·끝점 · 승인 판 CAS](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-568/spec.md) · Done · 댓글 9개
- [APP-565 — 승인 지식 후속 — 다단계 읽기 Graph Retriever와 프로젝트 간 연결·정제 제안](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-565/spec.md) · Done · 댓글 9개
- [APP-563 — 회의 뒤 분석 흐름의 서버 계기와 이력 — 화자 분리 완료 요청 · 담당·기한 구조화 · 검토에서 고르는 확정 · 구형 분석 생성 제거](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-563/spec.md) · Done · 댓글 20개
- [APP-525 — 필수 설정이 빠져도 배포가 마이그레이션까지 진행됩니다](_미분류/APP-525/spec.md) · Done · 댓글 3개
- [APP-522 — 옛 전사 임베딩 표 삭제 — transcript_embeddings와 부속 인덱스](_미분류/APP-522/spec.md) · Todo · 댓글 1개
- [APP-464 — 회의 뒤 검토 화면 — 요약 · 그래프 · 섹션별 항목 관리 · 수정 기록 · 전체 할 일](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-464/spec.md) · Done · 댓글 16개
- [APP-463 — 명제 기반 회의 맥락 보강 — 회의 안 연결 제안·회의 평가](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-463/spec.md) · Done · 댓글 7개
- [APP-462 — analysis 회의 단위 확정과 지식 그래프·agent 조회 반영](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-462/spec.md) · Done · 댓글 14개
- [APP-461 — 프로젝트 명제 연결·개념 요약과 agent 맥락 조회](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-461/spec.md) · Done · 댓글 6개
- [APP-460 — 명제 기반 analysis·회의 평가 저장과 연결 검토](PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-460/spec.md) · Done · 댓글 11개
