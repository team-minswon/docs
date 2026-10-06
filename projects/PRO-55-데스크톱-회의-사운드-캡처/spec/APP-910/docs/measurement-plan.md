# 전사 조회 비용 측정·검토 절차

갱신: 2026-10-06

이 문서는 [APP-910 spec](../spec.md)의 관측 순서다. API 구현 계획이 아니며 운영 API나 데이터는 변경하지 않는다. 기준 문서는 docs `docs/pro-55/specs @ 24e90b1`, 조사 코드 기준은 웹 `366e80b`·서버 `6bb2958a`다.

## 현재 확인 범위

| 구간 | 확인한 코드·증거 | 아직 알 수 없는 것 |
| --- | --- | --- |
| 전체 서버 조회 | `GetNoteTranscriptService`, `TranscriptQueryDaoImpl.findAllByNoteId`, `DiarizationViewHandler.of`와 아래 운영 SQL 단독 표본 | 운영 요청별 DB·조립·직렬화 비용과 p95 |
| 종료 회의 재조회 | `components/notes/note-archive.tsx`의 마운트 재조회와 화자 처리 상태 한정 폴링, 기존 회귀 테스트 | 실제 긴 회의에서 처리 중 재조회량·응답 바이트 |
| 실시간 목록 렌더 | [APP-909](../../APP-909/spec.md)의 실제 행 계측 회귀 | 운영 첫 JSON 처리·DOM commit·스크롤 체감 지연 |
| 운영 관측 | Grafana의 synthetic refresh 관측은 [QA](../../../docs/qa.md)에 있음. 아래에 RDS SQL·CloudWatch 및 사용자 제공 Network 단일 표본을 기록함 | 인증된 전사 HTTP 직접 계측·요청별 DB trace는 미확보. synthetic refresh는 전사 API 성능 표본이 아님 |

## 순서

1. 사용자 권한으로 읽을 수 있는 짧은 회의와 긴 회의를 선정한다. 발화 수·응답량만 기록하고 제목·본문·화자 이름·계정·노트 ID는 공개 문서에 옮기지 않는다. 같은 브라우저/앱, 네트워크, source, cold/warm 조건을 구분한다. 기존 캐시를 일반화하려고 전체 프로필을 지우거나 다시 로그인하지 않는다.
2. 개발자 도구 Network에서 기존 전사 GET 한 건의 상태, 대기/TTFB, 다운로드 시간, 전송·decoded byte를 기록한다. 별도 집계에는 최초 mount와 화자 처리 중 폴링을 구분한다. 쿠키·Authorization·본문이 포함되는 raw HAR는 보존하지 않는다. 표본 개수와 관측 조건을 명시하고 몇 건의 측정으로 운영 p95를 주장하지 않는다.
3. 같은 경로의 브라우저 Performance 또는 React Profiler로 응답 후 JSON 처리와 목록 commit 구간을 확인한다. API 지연을 연장하는 합성 fixture는 로딩·스크롤 회귀에는 사용할 수 있지만 DB/운영 속도의 증거로 쓰지 않는다. 기록에 전사 텍스트나 화면 내용이 포함되면 안전한 시간 집계만 남긴다.
4. Grafana에서 기존 HTTP route의 latency·요청량·실패 지표와 기존 trace의 조회 span을 읽는다. 연결 도구·datasource·권한이 없거나 span 분리가 안 되면 그 제약을 기록한다. 민감 로그 본문을 수집하거나 요청 URL의 노트 식별자를 지표 label로 추가하지 않는다.
5. DB 구간이 후보로 남으면 권한 있는 비운영 fixture에서 기존 QueryDSL 조회와 인덱스의 실행 계획을 확인한다. 발화 수·화자 지정·오디오 객체·세션 수를 분리한 조건을 쓴다. 운영 DB 직접 삭제·부하 시험·SQL 계측 활성화는 이 문서의 승인 범위가 아니다.
6. 비용이 큰 구간의 최소 수정 후보를 선택한다. 부분 조회가 필요하면 spec의 경계 표를 소비자별로 검토하고 서버/웹 후속 이슈를 만든다. 조회보다 DOM 비용이 크다면 인용·검색·선택·복사 회귀를 먼저 정의한 뒤 렌더 변경을 검토한다.

## 판정과 검증

결과에는 환경, source, 표본 수, cold/warm, 발화 수, HTTP 상태, TTFB·다운로드·byte, JSON/commit과 확인 가능한 DB span을 기록한다. 확보하지 못한 값은 비워 두고 이유를 적는다. 절대 시간 임계나 개선율은 현재 표본 없이 정하지 않는다.

페이지 검토는 같은 시작 시각, 경계 바로 전후, 빈 마지막 페이지, 이미 읽은 행의 교정·화자 재할당, 아직 안 받은 인용, 실시간 추가와 지연 저장, 다세션 공백, 전체 복사·검색을 각각 누락/중복과 수렴으로 판정한다. 새 계약 구현 전에는 해당 필드나 endpoint를 계약 미러에 추가하지 않는다.

문서 단계는 상대 링크·앵커와 `git diff --check`로 검증한다. 실제 구현이 생기면 해당 레포의 전체 관문은 기능 통합 단계에서 수행하고, 단순 문서 정리에 웹·서버 전체 테스트를 반복하지 않는다. APP-910의 계약·측정 절차 정리는 사용자 결정에 따라 완료했으며, 미확보한 런타임 측정을 완료 증거에 포함하거나 초기 조회 개선을 주장하지 않는다.

## 운영 DB 단독 표본

사용자가 지정한 긴 회의를 AWS SSO로 읽기 전용 조사했다. 운영 ECS `heymoa-server:79`의 이미지 `98870112…`와 조사한 전사 조회·화자 조립 함수가 동일함을 확인했다. PostgreSQL 18.4, `db.t4g.small`, gp3 20GB, MultiAZ였다. 본인 생성 연결 터널은 종료했으며 데이터·DDL·배포를 바꾸지 않았다.

전사 8,114행, 세션 3개, 마지막 전사 좌표 약 157분이다. 본문은 합계 139,900bytes, 길이 평균 7.42자·중앙값 2자, 구간 평균 570ms·중앙값 60ms로 행이 잘게 나뉘어 있다. 화자 turn 5,448행과 라벨 전사 7,727행은 통계 조립용이며 원시 목록이 응답에 별도로 실리지 않는다. 오디오 메타데이터는 1,818행, gap·개별 화자 지정은 0행이다. 저장 token JSONB 약 5.32MB는 public 전사 projection에서 읽거나 응답하지 않는다. `TranscriptQueryDaoImpl`은 ID·세션·순번·본문·시각·화자·참여자만 선택하며 `DiarizationViewQueryDaoImpl`도 경량 projection을 쓴다. 엔티티 전체 조회로 tokens나 job raw_result를 가져오는 경로가 아니다.

| note 범위 SQL | 실행 시간 | 실행 계획 |
| --- | ---: | --- |
| 전사 전체·화자 지정 left join·정렬 | 27.460ms | 순차 읽기·hash join·메모리 quicksort |
| 화자 통계용 라벨 전사 | 17.724ms | 순차 읽기 |
| 오디오 메타데이터 | 1.939ms | 인덱스 조회·메모리 정렬 |
| 화자 turns | 1.293ms | job 인덱스 조회 |
| cursor·LIMIT 200 비교 SQL | 0.423ms | 기존 전사 cursor 복합 인덱스 |

준비 조회 후 warm cache에서 각 SQL의 `EXPLAIN ANALYZE`를 한 번 측정했다. 전사 전체는 전체 52,721행 중 15.4%를 읽으며 정렬 메모리 993KB, 디스크 임시 정렬·shared read는 0이었다. `note_id, started_at_ms, sequence` 복합 인덱스와 화자 지정의 `segment_id` UNIQUE가 이미 있다. 순차 읽기를 선택한 사실만으로 인덱스 추가를 정당화하지 않는다. 주요 테이블의 dead tuple 추정·크기에서도 큰 누적 증거는 없었다(전사 dead 추정 0, 전체 크기 약 65.91MiB).

운영 public `/transcript/segments`의 `after`는 현재 `findAfter(limit=null)`로 뒤쪽 전부를 읽는다. LIMIT 200은 비교 SQL이며 운영 페이지 크기가 아니다. segments JSON의 SQL 모사 크기는 약 1.49MB지만 실제 HTTP wire 크기·JDBC 전송·JVM 조립/직렬화·브라우저 파싱/렌더는 미측정이다. 행별 DB N+1은 조사한 조회 경로에서 확인되지 않았다.

CloudWatch 2026-10-06 09:47:29–10:17:29 KST의 300초 Average 6개 표본에서 CPU 평균 5.82%·최대 6.07%, CPU credit 576, FreeableMemory 최소 약 494MiB, ReadLatency 표본 최대 2ms, ReadIOPS 최대 0.27, DiskQueueDepth 최대 0.0106이었다. 이 시간창의 credit 부족·디스크 포화나 DB가 초 단위 지연을 지배한다는 증거는 없다. cold cache·피크 시점·운영 p95를 설명하는 표본은 아니다.

사용자가 제공한 동일 노트의 브라우저 Network Timing 한 표본에서 전사 요청 총 265.28ms, 응답 대기 145.61ms, 다운로드 118.84ms였다. 대기에는 네트워크 왕복·서버 처리 등이 섞이며 DB 시간으로 읽지 않는다. 화면의 3.57초는 기록 시작 후 요청이 시작된 좌표이고 이 요청의 소요 시간이 아니다. source·cache 조건·HTTP 상태·전송 bytes·응답 후 파싱/commit은 캡처만으로 확인되지 않는다.

## 서버·응답·Electron의 추가 확인

2026-10-06 09:54:47–10:24:47 KST의 운영 ALB 액세스 로그에서 지정 노트의 전체 전사 GET 6건을 확인했다. 모두 HTTP 200, target 처리 95·102·112·115·127·129ms, 송신 1,324,862–1,324,871bytes였다. 이는 응답 헤더가 준비되기까지와 헤더·본문 송신량이며 본문 다운로드 완료 시간은 아니다([AWS 필드 정의](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-access-logs.html)). request 처리 0–4ms, response 처리 0ms를 전체 다운로드 지연으로 해석하지 않는다. ALB 로그는 best-effort이므로 6건을 전체 요청 수로 단정하지 않는다. 원본 로그·IP·본문·토큰은 보존하지 않았다.

ECS는 태스크 2개, 각 1vCPU/4GB였다. 09:54:34–10:24:34 KST의 300초 Average 6개 표본에서 CPU 1.43–2.60%, 메모리 26.32–26.39%였다. 공개 GET의 권한 검사는 note PK·project PK·workspace/user 멤버십 조회이며 매 요청에 OAuth를 호출하지 않는다. 오디오 retain·gap, 화자 groupBy·대표 발화 선택, 응답 DTO map과 JSON 직렬화는 서버에서 수행한다. JDBC·각 조립 단계·직렬화의 개별 비용은 미확인이다. DB 27ms, ALB 약 100ms, 사용자 캡처 대기 146ms는 같은 요청의 계층별 trace가 아니므로 빼기로 나머지 구간을 계산하지 않는다.

Spring 설정과 ECS 환경에 응답 압축 설정은 확인되지 않았지만 실제 Content-Encoding은 미확인이다. CloudWatch 서버 로그의 해당 note/route 한정 조회에는 HTTP duration 표본이 없었고 현재 Grafana/Tempo MCP도 호출할 수 없어 요청별 breakdown은 확보하지 못했다. 응답 크기를 줄이는 후보는 실제 압축 확인과 bounded cursor 계약이다. 서버 사전 조립 저장·새 인덱스가 필요하다고 판정할 근거는 아직 없다.

운영 Chrome에서 사용자 지정 노트의 스크립트 탭을 별도 조사 탭으로 열어 본문을 수집하지 않고 DOM 개수만 확인했다. 전사 8,114행과 DOM 요소 87,506개가 존재했다. 이 개수는 최초 렌더·레이아웃 조사 근거이며 실제 commit 시간 측정은 아니다. 조사 탭은 닫았고 사용자 탭·녹음은 변경하지 않았다.

Electron 메인 창은 운영 웹을 읽고 별도 전사 조립 API를 호출하지 않는다. 메뉴바는 웹의 기존 realtime provider에서 최근 120개 명제·최대 8개 인용을 IPC snapshot으로 받아 네트워크를 직접 조회하지 않는다. 캡처는 별도 hidden BrowserWindow와 AudioWorklet이며 PCM IPC는 비동기·3,200bytes·ACK backpressure 제한을 사용한다. 웹 renderer의 긴 동기 작업이 PCM 콜백/ACK를 늦출 가능성은 있으나 실제 지연은 미측정이다. 비활성 메뉴바 snapshot 계산과 숨겨진 popup의 반복 IPC는 작은 최적화 후보이지만 이번 지연의 원인으로 입증하거나 코드를 변경하지 않았다.

다음 판정은 동일 요청에서 HTTP 전체 시간, DB/JVM 조립, JSON/DOM 비용을 분리한다. 초기 조회 제한이 필요하면 기존 cursor 인덱스를 이용한 bounded 페이지 계약과 화자 정정·인용·전체 복사 수렴을 함께 구현한다. 원본 전사행을 임의로 합치거나 저장 데이터를 변경하지 않는다. 화면 전환의 렌더 개선과 로컬 재현은 [APP-908 spec](../../APP-908/spec.md)에 기록했다.

## 전사 최초 렌더 재현

웹 `6a4d89d`와 동일한 변경의 로컬 프로덕션 빌드, Chromium headless, 1440×1000 viewport에서 각 3회 측정했다. 합성 짧은 문장만 사용했으며 운영 원문·쿠키·토큰을 가져오지 않았다. 운영에서 관찰한 전사 행별 DOM 구조의 비율(기본 387·간단 화자 6,337·화자 도구 1,390)을 반영했다. 8,114행 재현의 DOM 요소는 89,085개로 운영의 87,506개와 차이가 있으며 이름·주변 UI·문장 길이도 동일하지 않다. 운영 노트 자체의 렌더 시간·사용자 기기의 INP를 측정한 결과는 아니다.

메타데이터가 준비된 뒤 전사 응답 JSON을 해제하여, JSON 파싱 완료부터 모든 전사 article의 DOM 삽입을 감지한 시점과 그 뒤 두 번째 requestAnimationFrame까지를 잰다. 뒤쪽 지표는 레이아웃과 프레임 대기를 포함하며 React render 단독 시간이나 GPU 표시 완료를 뜻하지 않는다. 서버·다운로드·합성 데이터 생성과 최초 JS 다운로드/하이드레이션은 측정 구간 밖이다.

| 전사 행 | JSON 파싱 | 전체 행 DOM 삽입 감지 | 삽입 뒤 다음 프레임까지 |
| --- | ---: | ---: | ---: |
| 200 | 1ms 미만 | 47–48ms | 80–98ms |
| 1,000 | 1ms 이하 | 204–226ms | 335–359ms |
| 8,114 | 약 2ms | 1,517–1,592ms | 2,402–2,509ms |

표의 마지막 열도 JSON 파싱 완료부터 누적한 시간이다. 같은 재현에서 행 수에 따라 렌더·레이아웃 구간이 크게 늘어나는 근거를 얻었으며, 서버 사전 조립·캐싱보다 화면에 만드는 행 수를 줄이는 후보를 먼저 검토할 수 있다. 전체 데이터 수신을 유지하면서 표시 구간을 제한하는 변경과 서버의 bounded 조회는 별도 선택이다. 인용 이동·동적 높이·선택·전체 검색·복사 검증 없이 가상화를 도입하지 않는다. 조사 서버·탭은 종료하고 로컬 빌드의 mock 설정도 해제했다. 제품 코드·운영 배포는 이번 측정에서 바꾸지 않았다.

## 사이드·전체 화면 전환 조사

웹 `497c8d9`에서 `NoteView`의 view/tab 변경은 Next router 왕복 대신 History API를 사용한다. `NoteRouteSurface`는 같은 Sheet 포털·본문을 유지하고 기하만 바꾼다. `NotePanel`의 `NoteArchive` key는 noteId이며 view 값이 바뀌어도 같은 전사 컴포넌트가 유지된다. 전사 query key도 noteId만 포함하고 view/tab은 포함하지 않는다. 따라서 view 전환 자체가 긴 전사 전체 HTTP 요청이나 종료 회의 마운트 재조회를 새로 시작하는 구조는 아니다.

같은 source의 기존 `note-route-surface.test.tsx`, `note-view.test.tsx`, `transcript-rendering.test.tsx` 집중 검증은 24개 모두 통과했다. 실제 React Query 구독을 쓰는 side→full→side 회귀에서 read 호출 한 번, 동일 편집 DOM·스크롤 유지가 확인됐다. APP-909 잠정 갱신의 확정 행 렌더 회귀도 유지된다. 실행 로그는 `/Users/kms/.cache/heymoa-harness/app910-transition-focused.log`다. 테스트의 합성 응답은 운영 TTFB나 긴 회의의 레이아웃·페인트 소요 시간을 측정한 것이 아니다.

`DiarizationViewHandler.of`의 MAPPED 조회는 turn·라벨 발화·화자 지정 projection을 한 번씩 읽고 메모리에서 묶는다. 화자 label 루프마다 DB를 조회하는 N+1은 이 경로에 없다. 여러 컴포넌트의 동일 `useGetNoteTranscript`는 같은 QueryClient/key를 사용한다. 종료 후 최종 마운트 조회와 처리 중 폴링, 진행 회의의 stale/focus 재조회는 서로 다른 수렴 의도이므로 단순 중복 제거 대상으로 보지 않는다.

초기 조사에서는 확정한 성능 결함이 없어 API·TTL·폴링·포털을 변경하지 않았다. 이후 APP-908에서 화면 전환의 전체 전사 재렌더를 재현하고 개선했다. 운영 HTTP 단일 사용자 캡처와 ALB 6건을 확보했지만 요청별 DB/JVM trace는 아직 미확보이며 Grafana 도구도 현재 세션에서 호출할 수 없다. 기존 refresh 관측을 전사 속도 근거로 대체하지 않는다. SQL 단독 표본·실제 HTTP·화면 전환의 로컬 재현을 구분하며, 초기 전체 조회·종료 처리 중 재조회·운영 화면의 레이아웃 비용은 별도로 측정한다.


## 긴 전사 가상화의 로컬 실험

웹 dev `6a4d89d`에서 만든 독립 `experiment/transcript-virtual` worktree에서 종료 회의 목록만 가상화했다. 운영 웹·Electron·DB·조회 계약·배포는 변경하지 않았다. MSW에 합성 8,114행, 세 세션, 일시 중지·사고 공백, 긴/짧은 발화, 화자 라벨과 개별 지정 상태를 구성했다. 운영 원문·사용자 정보·쿠키·토큰 JSONB는 복제하지 않았다. 데이터는 전부 조회·캐시하고 화면에 만드는 DOM만 제한했으므로 서버의 부분 조회 실험이 아니다.

운영 반영 코드 `heymoa-web a969fba744208499ad7f81720fdb19ea6746e277`에서 동일 fixture의 전체 렌더와 가상화를 별도로 production build하고 Chromium 1440×1000에서 각 3회 실행했다. 전체 렌더는 `NEXT_PUBLIC_TRANSCRIPT_VIRTUALIZATION=disabled`로만 구분하며 검색 UI 등 나머지 source는 동일하다. 전사 JSON 파싱을 해제한 뒤 DOM 삽입 감지와 두 requestAnimationFrame까지 측정했으며 초기 JS·HTTP 다운로드·MSW 데이터 생성은 구간 밖이다. React 순수 렌더·GPU 표시 완료·운영 기기의 INP는 아니다. 이전 운영 DOM 표본과 요소 수가 다르다.

| 방식 | JSON 이후 DOM 삽입 감지 | JSON 이후 두 프레임까지 | 최초 전사 DOM 행 | 전체 DOM 요소 |
| --- | ---: | ---: | ---: | ---: |
| 전체 렌더 | 1,597–1,700ms | 2,557–2,678ms | 8,114 | 97,263 |
| 가상화 | 19–22ms | 33–51ms | 18 | 1,326 |

두 프레임까지의 중앙값은 2,616.2ms → 35.6ms로 약 73.5배, 시간은 98.6% 줄었다. DOM 삽입 감지 중앙값은 1,604.1ms → 19.5ms로 약 82.3배 줄었다. 파싱은 각각 9–12ms·6–11ms로, 전체 데이터를 계속 받으므로 파싱 개선을 주장하지 않는다. 두 프레임 표본은 전체 렌더 `[2556.9, 2678.0, 2616.2]`, 가상화 `[50.9, 35.6, 32.9]`ms다. 이 비교를 전체 페이지 로딩·side/full 전환 시간·서버 TTFB의 개선 배수로 확대하지 않는다. 재현은 `MEASURE_ONLY=true EXPERIMENT_LABEL=final-baseline` 또는 `final-virtual`로 실행한다. 원시 결과 파일은 `/tmp/transcript-virtual-experiment/measurements-final-baseline.json`, `measurements-final-virtual.json`이다.

복합 실행 19개에서 화면 밖 인용·포커스, side/full 폭 재측정, 마지막 행, 8,114행 전체 복사, 미지정 화자 이동, 개별 지정/해제, 열린 메뉴와 스크롤, 패널 이동, 전체 지정의 덮어쓰기 취소/확인, 전체 검색·범위 선택과 보기 전환, 지연 재조회 중 캐시 표시, 세 차례 탭/빠른 스크롤 조합, 390/768/1440px 긴 발화를 확인했다. 실행 중 browser runtime error는 0건이었다.

기존 deep-links/smoke 61개 중 59개는 한 번에 통과했다. 화면 밖 두 발화를 동시에 비교하던 2개는 전체 텍스트 모드에서 별도 재검증하여 통과했다. 전체 DOM의 기능 검사에만 60초를 허용했으며 덮어쓰기 복합 테스트 전체 실행은 36.5초였다. 버튼 한 번의 처리 시간을 측정한 값은 아니다. 관련 단위 테스트 5파일 199개, typecheck, production build, diff check도 통과했다. lint는 오류 0개·React Compiler 호환성 경고 1개이며 현재 Next 설정에서 Compiler는 꺼져 있다.

초기 복합 실행에서 가상 높이 보정이 새 점프를 되돌리는 문제, 메뉴 Escape가 노트를 닫는 문제, 화자 패널 닫힘 후 포커스 복귀, 동일 대상 재이동과 보기 전환의 지난 인용 재실행을 확인해 보완했다. 당시 전체 텍스트 모드에서 검색·긴 범위 선택을 확인했지만 사용자 결정으로 현재 제품에서는 이 전환을 제거했다. Chromium `window.find()`는 일반 HTML 대조군에서도 내부 스크롤을 이동하지 않았다. 현재 검색·복사는 전체 데이터에 기반한 앱 도구를 사용하며 브라우저 기본 검색·여러 화면에 걸친 드래그 선택은 지원 범위에 포함하지 않는다. Safari·스크린리더·실제 Electron/Windows 검증은 포함하지 않았다.

재현 명령과 최소 실행 검증은 heymoa-web의 `EXPERIMENT.md`, `scripts/experiment-transcript.mjs`에 있다. 이 결과는 DOM 제한의 효과와 위 조합의 실행 근거이며 모든 사용자 동작의 무결함을 보장하지 않는다. 서버 사전 조립 저장·캐시·인덱스 추가가 필요하다는 결론은 내리지 않았다.


## 웹 적용 검증

검색은 스크립트 상단의 기존 도구 모음에서 아래 한 줄로 펼친다. 받은 전체 전사 데이터에서 검색하며 입력·Enter·같은 결과 재이동·빈 결과·Escape에 전사 API 추가 요청은 0건이었다. 검색 이동 후 입력 포커스를 유지했고 390px·1440px에서 가로 넘침은 없었다. 전체 텍스트 보기·빠르게 보기 버튼과 사용자 전환 상태를 제거하여 긴 전사는 기본 가상화 하나로 통일한다. 서버 검색 endpoint는 추가하지 않았다.

단일 보기로 수정한 합성 MSW production build의 복합 확인 23개를 통과했다. 전체 텍스트 모드의 기본 검색·선택·복귀 두 검증을 제거하고, 두 전환 버튼이 없고 렌더 행 수가 제한되는 검증을 추가했다. 화면 밖 인용·화자 지정·8천 번째 발화 검색·전체 복사·지연 재조회·하단 전체 노출·side/full 폭 변경·모바일 폭·키보드 동작을 유지했다. 화면보다 긴 발화 내부 약 700px 위치는 전체 렌더 전환 대신 side/full 전환 후 보존을 확인했다. 기존 fixture의 비교 측정은 변경하지 않았다. 서로 멀리 떨어진 발화를 비교하는 기존 화자 지정 E2E 두 개도 8,114발화 production fixture에서 앱 검색으로 이동하여 통과했다.

리뷰에서 확인한 경계를 보완했다. 화면과 교차하는 발화와 상대 위치를 보존하고, 상단 도구 모음을 포함한 실제 목록 시작 위치를 가상 좌표에 반영하며, 폭 변경으로 높이 캐시를 초기화할 때도 앵커를 복원한다. 실제 Electron·Safari·스크린리더는 별도 확인 범위다. 검색 단축키 Enter는 입력창에만 적용하여 도구 버튼의 기본 키보드 활성화를 유지한다. 앞의 성능 비교는 전환 버튼 제거 전 `a969fba`의 독립 측정이며 이번 수정본의 측정으로 바꿔 주장하지 않는다.

단위 테스트 157파일 2,090개·typecheck·일반 production build가 통과했다. lint 오류는 0개이며 현재 비활성화된 React Compiler와 TanStack Virtual의 호환성 경고 1개가 있다. 로컬 검사에서 Node 25의 기본 Web Storage와 jsdom이 충돌한 실행은 실패했으며, 프로젝트 Node 24 런타임으로 고정한 재실행은 통과했다. 최종 Chromium E2E 90개도 통과했다. 로컬 리뷰 회차와 dev/main 반영·배포 커밋은 Linear APP-910의 완료 댓글에서 확인한다. 성능 표는 같은 운영 반영 source의 독립 비교 실행이며 복합 기능 실행 중의 부하와 혼합하지 않는다.
