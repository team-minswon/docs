# Linear 완료 이슈 100개 원문 보존

갱신: 2026-11-11

## 선정 기준과 범위

APP 팀 비보관 이슈 239개를 조회하고, 진행 중 프로젝트 PRO-48·PRO-75와 미완료 이슈를 제외한 완료 이슈 188개 중 100개를 골랐다. Low → Medium → 우선순위 미지정 순서로 고르고 같은 등급에서는 생성 시각이 오래된 순서다. 구성은 Low 14개·Medium 83개·미지정 3개이며 High·Urgent는 없다. 이전에 합의한 대로 최근 7일 제한은 적용하지 않았다.

본문 100개·댓글 181개와 조회된 메타데이터·관계·첨부 링크를 보존했다. 기존 PRD·spec은 유지하고 빠진 원문·댓글을 보완했다. 원문과 동일한 내용은 중복 저장하지 않았다. 원문이 현재 구현과 일치하는지는 미확인이다. 첨부 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

PRO-65의 기존 PRD는 로컬 미추적 파일이어서 원격 보존 링크는 [프로젝트 PRD 원문](PRO-65-유입-분석과-광고-전환/linear-prd-2026-11-11.md)을 가리킨다.

## 처리 절차

이 이관분을 docs main에 한 번에 커밋·push한 뒤 아래 100개 이슈를 Linear에서 삭제한다. 이 문서는 삭제 전 보존 목록이며 삭제 완료 여부는 채팅 실행 결과로 확인한다. Linear Recently deleted에서 30일간 복구할 수 있는 삭제만 수행하고 영구 삭제는 하지 않는다.

## 보존한 이슈

- [APP-1296 — 영어 사용 가이드의 「시작하기」 그룹과 첫 페이지가 같은 제목(Getting started · HeyMoa Guide)이라 검색 결과에서 구분되지 않습니다](PRO-66-웹-국제화/spec/APP-1296/spec.md) · Low · 댓글 2개
- [APP-1496 — 안건 확정 빈 답 로그에 사유가 없어 원인을 가를 수 없음](_미분류/APP-1496/spec.md) · Low · 댓글 2개
- [APP-1497 — 외부 에이전트 OAuth 토큰 재발급 실패가 로그에 남지 않음](_미분류/APP-1497/spec.md) · Low · 댓글 2개
- [APP-1502 — 화자 수를 참여자 수 상한(maxSpeakers)으로 두는 설정이 맞는지 근거가 없음](_미분류/APP-1502/spec.md) · Low · 댓글 0개
- [APP-1503 — 연결 지도의 「+N일」 간격이 무엇 기준인지 알기 어려움](_미분류/APP-1503/spec.md) · Low · 댓글 1개
- [APP-1509 — 시스템 메일이 받는 사람의 언어와 상관없이 한국어로만 나갑니다](PRO-66-웹-국제화/spec/APP-1509/spec.md) · Low · 댓글 2개
- [APP-1512 — 영어 화면에서 「문의 답변」이 inquiry와 request 두 표기로 갈립니다](PRO-66-웹-국제화/spec/APP-1512/spec.md) · Low · 댓글 2개
- [APP-1513 — 초대 메일의 언어 조회가 실패하면 메일 발송 실패로 집계됩니다](PRO-66-웹-국제화/spec/APP-1513/spec.md) · Low · 댓글 2개
- [APP-1535 — 메일 템플릿과 api 대상 단위 테스트의 api 모듈 이동 · 규칙 문서의 이력 문단 축소](PRO-74-server-안정화와-구조-정리/spec/APP-1535/spec.md) · Low · 댓글 0개
- [APP-1538 — 화자 분리의 적체와 webhook 유실을 알릴 지표가 없습니다](PRO-74-server-안정화와-구조-정리/spec/APP-1538/spec.md) · Low · 댓글 0개
- [APP-1539 — 복제된 골격 정리 — 메일 소비자의 수신자별 발송 루프 · 한 줄짜리 아웃박스 위임기](PRO-74-server-안정화와-구조-정리/spec/APP-1539/spec.md) · Low · 댓글 0개
- [APP-1540 — GlobalExceptionHandler 에서 예외 매핑 표 분리](PRO-74-server-안정화와-구조-정리/spec/APP-1540/spec.md) · Low · 댓글 0개
- [APP-1541 — 멈춘 프로젝트 요약 생성 경로 철거 (server)](PRO-74-server-안정화와-구조-정리/spec/APP-1541/spec.md) · Low · 댓글 0개
- [APP-1544 — 배포 드레인이 어느 경로로 시작됐는지 로그에 없어 폴백으로 떨어져도 알 수 없습니다](PRO-74-server-안정화와-구조-정리/spec/APP-1544/spec.md) · Low · 댓글 0개
- [APP-1201 — web 화면의 주요 행동이 PostHog 이벤트로 남지 않아 서버 이벤트만으로는 사용 흐름을 볼 수 없습니다](PRO-65-유입-분석과-광고-전환/spec/APP-1201/spec.md) · Medium · 댓글 1개
- [APP-1235 — HeyMoa·헤이모아 검색 노출(SEO)을 사이트 전체에서 높임](PRO-65-유입-분석과-광고-전환/spec/APP-1235/spec.md) · Medium · 댓글 1개
- [APP-1249 — 광고 전환을 정확히 셀 수 있도록 서버가 신규 가입과 첫 녹음을 확정해 알려주지 않습니다](PRO-65-유입-분석과-광고-전환/spec/APP-1249/spec.md) · Medium · 댓글 1개
- [APP-1250 — 광고 전환으로 쓸 신규 가입과 첫 녹음을 GA4 가 구분해 받지 못합니다](PRO-65-유입-분석과-광고-전환/spec/APP-1250/spec.md) · Medium · 댓글 2개
- [APP-1256 — Meta 전환용 가입·최초 녹음 신호가 PostHog에 없습니다](PRO-65-유입-분석과-광고-전환/spec/APP-1256/spec.md) · Medium · 댓글 2개
- [APP-1257 — Meta 전환 API와 PostHog 광고비 연결 기록](PRO-65-유입-분석과-광고-전환/spec/APP-1257/spec.md) · Medium · 댓글 0개
- [APP-1259 — Meta 첫 광고 실험 대상·소재·예산안](PRO-65-유입-분석과-광고-전환/spec/APP-1259/spec.md) · Medium · 댓글 1개
- [APP-1260 — Google 검색 광고 키워드·예상 비용 조사](PRO-65-유입-분석과-광고-전환/spec/APP-1260/spec.md) · Medium · 댓글 1개
- [APP-1262 — 랜딩 푸터의 공식 Instagram·Threads 링크 추가](PRO-65-유입-분석과-광고-전환/spec/APP-1262/spec.md) · Medium · 댓글 2개
- [APP-1263 — 랜딩 푸터의 정보 위계와 소셜 아이콘 개선](PRO-65-유입-분석과-광고-전환/spec/APP-1263/spec.md) · Medium · 댓글 2개
- [APP-1279 — 웹 국제화 기반과 마케팅 루트 분리](PRO-66-웹-국제화/spec/APP-1279/spec.md) · Medium · 댓글 1개
- [APP-1280 — 랜딩 영어판과 한국어 문구 정리](PRO-66-웹-국제화/spec/APP-1280/spec.md) · Medium · 댓글 1개
- [APP-1281 — 다운로드·약관·개인정보처리방침 영어판](PRO-66-웹-국제화/spec/APP-1281/spec.md) · Medium · 댓글 2개
- [APP-1282 — 사용 가이드 영어판과 언어별 검색·계측](PRO-66-웹-국제화/spec/APP-1282/spec.md) · Medium · 댓글 2개
- [APP-1283 — 사용자 언어 설정과 데스크톱 인증 완료 화면 현지화](PRO-66-웹-국제화/spec/APP-1283/spec.md) · Medium · 댓글 1개
- [APP-1284 — 요청 언어에 맞춘 API 오류 문구](PRO-66-웹-국제화/spec/APP-1284/spec.md) · Medium · 댓글 1개
- [APP-1285 — 제품 면 언어 결정과 계정 언어 연동](PRO-66-웹-국제화/spec/APP-1285/spec.md) · Medium · 댓글 6개
- [APP-1286 — 대시보드 문구 영어판과 문구 정리](PRO-66-웹-국제화/spec/APP-1286/spec.md) · Medium · 댓글 7개
- [APP-1287 — 데스크톱 앱 언어 선택과 앱 문구 영어판](PRO-66-웹-국제화/spec/APP-1287/spec.md) · Medium · 댓글 2개
- [APP-1291 — 영어판이 PUBLISHED_LOCALES 를 켜기 전까지 noindex 이고 sitemap·hreflang 에서 빠진다](PRO-66-웹-국제화/spec/APP-1291/spec.md) · Medium · 댓글 2개
- [APP-1293 — sitemap.xml 의 홈·다운로드·도움말·약관·개인정보 lastmod 가 내용과 무관하게 배포 시각이고, 가이드 JSON-LD 날짜도 영어판에 맞지 않습니다](PRO-65-유입-분석과-광고-전환/spec/APP-1293/spec.md) · Medium · 댓글 3개
- [APP-1294 — 다운로드·약관·개인정보 페이지를 공유하면 og:url·제목·설명이 홈 값으로 나갑니다](PRO-65-유입-분석과-광고-전환/spec/APP-1294/spec.md) · Medium · 댓글 2개
- [APP-1295 — 로그인 뒤 화면·초대·인가 페이지가 noindex 이면서 홈을 canonical 로 내고, robots.txt 가 막은 두 경로의 noindex 는 읽히지 않습니다](PRO-65-유입-분석과-광고-전환/spec/APP-1295/spec.md) · Medium · 댓글 2개
- [APP-1297 — 영어 벤치마크 — 언어별·축별 프롬프트 파일 · 세 축 벤치마크 · 전체 실행 검증](PRO-66-웹-국제화/spec/APP-1297/spec.md) · Medium · 댓글 7개
- [APP-1298 — 요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석](PRO-66-웹-국제화/spec/APP-1298/spec.md) · Medium · 댓글 5개
- [APP-1299 — AI 요청 언어 전달과 채팅·회의 언어 고정](PRO-66-웹-국제화/spec/APP-1299/spec.md) · Medium · 댓글 5개
- [APP-1300 — 실시간 영어 벤치마크 — 내용 단위 정답 · 번역 셋 · 추출·정밀 판정 지시문](PRO-66-웹-국제화/spec/APP-1297/APP-1300/spec.md) · Medium · 댓글 3개
- [APP-1301 — 최종 요약 영어 벤치마크 — 일치 단위 입력 · 번역 셋 · 요약 지시문](PRO-66-웹-국제화/spec/APP-1297/APP-1301/spec.md) · Medium · 댓글 1개
- [APP-1302 — 채팅 영어 벤치마크 — 영어 케이스 셋 · 번역 셋 · 에이전트 지시문](PRO-66-웹-국제화/spec/APP-1297/APP-1302/spec.md) · Medium · 댓글 0개
- [APP-1366 — 안건 확정 경고 로그의 모델 출력 원문 제거](PRO-66-웹-국제화/spec/APP-1366/spec.md) · Medium · 댓글 1개
- [APP-1367 — 에이전트 검색 내부 경로 — 허용 범위 검색 · 내부 요청 인증](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1367/spec.md) · Medium · 댓글 4개
- [APP-1368 — 외부 에이전트 MCP 도구 확장 — 검색 · 회의 요약과 안건 · 할 일 변경 · 상태 변경 위임](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1368/spec.md) · Medium · 댓글 2개
- [APP-1369 — 에이전트 할 일 변경 화면 — 허용 선택 · 변경 표시 · 되돌리기](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1369/spec.md) · Medium · 댓글 4개
- [APP-1455 — 프로젝트 연결 지도 — 회의 열과 안건 줄기 (web)](PRO-36-프로젝트-맥락-연결/spec/APP-1455/spec.md) · Medium · 댓글 5개
- [APP-1456 — 사용 가이드의 한도와 규칙 페이지 및 참조 링크 제거](_미분류/APP-1456/spec.md) · Medium · 댓글 0개
- [APP-1457 — 회의 없이 임시 참여자를 만드는 워크스페이스 API](_미분류/APP-1457/spec.md) · Medium · 댓글 3개
- [APP-1458 — 설정 임시 참여자 탭의 추가 버튼과 이름 입력 창](_미분류/APP-1458/spec.md) · Medium · 댓글 3개
- [APP-1459 — 회의록 항목 변경분 내부 경로와 회의 승인 사건](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1459/spec.md) · Medium · 댓글 3개
- [APP-1460 — MCP 읽기 도구 확장 — 회의록 항목 · 회의 상세 · 회의 간 연결 · 회의 요약 · 안건 · 할 일 조건](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1460/spec.md) · Medium · 댓글 3개
- [APP-1461 — MCP 할 일 변경 도구와 상태 변경 위임 범위](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1461/spec.md) · Medium · 댓글 4개
- [APP-1462 — 회의록 항목 색인 축 — 승인 사건 따라잡기 · 검색 경로](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1462/spec.md) · Medium · 댓글 2개
- [APP-1463 — MCP 검색 도구 — 전사 · 명제 · 안건 · 지식 · 회의록 항목](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1463/spec.md) · Medium · 댓글 3개
- [APP-1464 — 할 일 변경 이력과 목록에 외부 에이전트 연결이 드러나지 않음](PRO-68-에이전트-검색과-할-일-데스크톱-CLI/spec/APP-1464/spec.md) · Medium · 댓글 2개
- [APP-1467 — claude-seo 프로젝트 범위 설치와 SEO 점검 절차](PRO-65-유입-분석과-광고-전환/spec/APP-1467/spec.md) · Medium · 댓글 3개
- [APP-1468 — 옛 홈 공유 이미지 주소가 404로 남아 있습니다](PRO-65-유입-분석과-광고-전환/spec/APP-1468/spec.md) · Medium · 댓글 2개
- [APP-1469 — AI 회의록 가이드의 검색 제목과 확정 단계 정정](PRO-65-유입-분석과-광고-전환/spec/APP-1469/spec.md) · Medium · 댓글 3개
- [APP-1470 — 검색 의도별 키워드 배치와 회의록 작성 가이드 보강](PRO-65-유입-분석과-광고-전환/spec/APP-1470/spec.md) · Medium · 댓글 2개
- [APP-1484 — 배포할 때마다 회의 중 안건·관계 연결이 최대 5분 멈춤](PRO-71-실시간-분석-막힘-장애-대응/spec/APP-1484/spec.md) · Medium · 댓글 2개
- [APP-1486 — 분석 run 정리 실패와 분석 요청 만료가 WARN·INFO 라 알림에 걸리지 않음](PRO-71-실시간-분석-막힘-장애-대응/spec/APP-1486/spec.md) · Medium · 댓글 3개
- [APP-1491 — PostHog 이벤트 전송의 자체 도메인 프록시 연결](PRO-65-유입-분석과-광고-전환/spec/APP-1491/spec.md) · Medium · 댓글 3개
- [APP-1492 — ai 배포 때 진행 중이던 실시간 시도가 「처리 중」으로 남아 그 회의의 실시간 안건이 최대 3분 멈춤](PRO-71-실시간-분석-막힘-장애-대응/spec/APP-1492/spec.md) · Medium · 댓글 1개
- [APP-1494 — SES 반송 이벤트의 도메인·사유 기록 추가](PRO-67-알림-메일-개편과-중지-회의-후속-조치/spec/APP-1494/spec.md) · Medium · 댓글 4개
- [APP-1499 — 저장된 전사 토큰에 회의 시각과 스트림 구분이 없어 화자 분리 비교가 어긋남](_미분류/APP-1499/spec.md) · Medium · 댓글 1개
- [APP-1500 — 운영 Soniox 실시간 화자 분리가 꺼져 있어 pyannote 화자 결과를 비교·검증할 수 없음](_미분류/APP-1500/spec.md) · Medium · 댓글 1개
- [APP-1504 — 받는 사람 사서함이 가득 찬 일시 반송까지 장애 알림으로 울림](_미분류/APP-1504/spec.md) · Medium · 댓글 2개
- [APP-1510 — 큰 제목에 Inter Display 광학 크기 적용](PRO-66-웹-국제화/spec/APP-1510/spec.md) · Medium · 댓글 2개
- [APP-1511 — 영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다](PRO-66-웹-국제화/spec/APP-1511/spec.md) · Medium · 댓글 1개
- [APP-1514 — 영어 약관·처리방침의 용어와 법률 영어 다듬기](PRO-66-웹-국제화/spec/APP-1514/spec.md) · Medium · 댓글 1개
- [APP-1518 — 영어 신규 가입의 기본 워크스페이스 이름과 공유 메일 제목이 한국어로 남습니다](PRO-66-웹-국제화/spec/APP-1518/spec.md) · Medium · 댓글 1개
- [APP-1519 — 영어 로그인 언어 전달과 회의록 공유 메일 미리보기 정합성 수정](PRO-66-웹-국제화/spec/APP-1519/spec.md) · Medium · 댓글 1개
- [APP-1520 — 만료된 인증 쿠키가 SSR 요청에 남아 인증 갱신 오류가 발생합니다](_미분류/APP-1520/spec.md) · Medium · 댓글 1개
- [APP-1521 — 1시간 이상인 길이를 시간·분으로 표시](PRO-66-웹-국제화/spec/APP-1521/spec.md) · Medium · 댓글 0개
- [APP-1522 — 문의 접수 알림에 본문이 없어 Slack에서 내용을 확인할 수 없습니다](_미분류/APP-1522/spec.md) · Medium · 댓글 1개
- [APP-1523 — 노트 삭제 성공 이벤트 PostHog 계측](_미분류/APP-1523/spec.md) · Medium · 댓글 0개
- [APP-1524 — 채팅 턴 취소 키를 남긴 뒤 Pub/Sub 으로 턴 ID 알림](PRO-72-채팅-턴-취소-알림-전환/spec/APP-1524/spec.md) · Medium · 댓글 0개
- [APP-1525 — 채팅 턴 취소 — 프로세스당 구독기 하나와 3초 공통 확인으로 턴별 1초 감시 대체](PRO-72-채팅-턴-취소-알림-전환/spec/APP-1525/spec.md) · Medium · 댓글 0개
- [APP-1526 — 가입 시 안내 메일 발송 예약 생성](PRO-73-첫-가입-안내-메일-자동-발송/spec/APP-1526/spec.md) · Medium · 댓글 0개
- [APP-1527 — 첫 가입 안내 메일 두 언어 본문](PRO-73-첫-가입-안내-메일-자동-발송/spec/APP-1527/spec.md) · Medium · 댓글 0개
- [APP-1528 — 예약 시각 도래 시 안내 메일 자동 발송](PRO-73-첫-가입-안내-메일-자동-발송/spec/APP-1528/spec.md) · Medium · 댓글 0개
- [APP-1529 — 기준일 이후 가입자 예약 보충과 자동 발송 켜기](PRO-73-첫-가입-안내-메일-자동-발송/spec/APP-1529/spec.md) · Medium · 댓글 0개
- [APP-1531 — 스케줄 작업이 실패하면 매 판 ERROR 가 쌓이고 어느 작업인지 알 수 없습니다](PRO-74-server-안정화와-구조-정리/spec/APP-1531/spec.md) · Medium · 댓글 0개
- [APP-1533 — 주기 쿼리와 확정 기록 조회의 인덱스 정합 — 턴 워치독 · 만료 스윕 · 확정 FK · 멤버십 · 업체 잡 ID](PRO-74-server-안정화와-구조-정리/spec/APP-1533/spec.md) · Medium · 댓글 0개
- [APP-1534 — Valkey 가 멎으면 모든 인증 요청이 명령 시한만큼 밀립니다](PRO-74-server-안정화와-구조-정리/spec/APP-1534/spec.md) · Medium · 댓글 0개
- [APP-1537 — 실시간 전사 스레드의 로그에 noteId 가 없어 녹음 사고를 노트 단위로 못 따라갑니다](PRO-74-server-안정화와-구조-정리/spec/APP-1537/spec.md) · Medium · 댓글 0개
- [APP-1542 — 아웃박스 대기 나이 지표가 일부러 미룬 행까지 세어 정체를 가려낼 수 없습니다](PRO-74-server-안정화와-구조-정리/spec/APP-1542/spec.md) · Medium · 댓글 0개
- [APP-1546 — 실시간 소켓 연결 티켓 발급과 핸드셰이크 검사](PRO-74-server-안정화와-구조-정리/spec/APP-1546/spec.md) · Medium · 댓글 2개
- [APP-1547 — 실시간 소켓을 연결 티켓으로 여는 클라이언트](PRO-74-server-안정화와-구조-정리/spec/APP-1547/spec.md) · Medium · 댓글 1개
- [APP-1548 — 민감정보를 가린 PostHog 세션 리플레이 도입](_미분류/APP-1548/spec.md) · Medium · 댓글 4개
- [APP-1549 — 웹 테스트 전수 점검과 중복·불안정 검사 정리](_미분류/APP-1549/spec.md) · Medium · 댓글 4개
- [APP-1551 — 데스크톱 앱 업데이트 설정과 녹음 보호 설치](_미분류/APP-1551/spec.md) · Medium · 댓글 6개
- [APP-1552 — 데스크톱 0.1.4 Homebrew 배포 정보 갱신](_미분류/APP-1552/spec.md) · Medium · 댓글 1개
- [APP-1553 — 구버전 데스크톱 앱의 업데이트 안내](_미분류/APP-1553/spec.md) · Medium · 댓글 2개
- [APP-1554 — 데스크톱 업데이트 분석 이벤트와 수신 검증](_미분류/APP-1554/spec.md) · Medium · 댓글 4개
- [APP-1355 — 알림 모달·사이드바 「알림」 디자인 다듬기 — 포커스 링·탭·행 위계·고정 크기](PRO-67-알림-메일-개편과-중지-회의-후속-조치/spec/APP-1355/spec.md) · No priority · 댓글 2개
- [APP-1400 — 공유 이미지(OG)를 메인 페이지 그림 하나로 통일](PRO-65-유입-분석과-광고-전환/spec/APP-1400/spec.md) · No priority · 댓글 1개
- [APP-1402 — 로그인 동의 안내 줄을 없애 체크 전후 높이를 같게 하기](PRO-66-웹-국제화/spec/APP-1402/spec.md) · No priority · 댓글 1개
