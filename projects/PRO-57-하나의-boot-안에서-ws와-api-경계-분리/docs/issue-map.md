# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다. 단계는 1단계(단일 모듈 안 의존 해체와 준비), 2단계(모듈 컷과 이전), 3단계(테스트
이전과 영속 분리)이며 각 단계의 의미는 [`architecture.md`](architecture.md) 에 있다.

```mermaid
flowchart LR
    subgraph S1["1단계 · 단일 모듈 안 의존 해체와 준비"]
        I01["I01 · 시작 시점 기준선<br/>테스트 결과 · 계약 산출물 · 이벤트 처…"]
        I02["I02 · 경로에 독립적인 테스트<br/>소스·설정·계약 파일을 읽는 테스트"]
        I03["I03 · 빌드 공통 설정 추출<br/>build-logic 규약 플러그인 · 버…"]
        I04["I04 · 경계 규칙 테스트<br/>도메인 후방 import · 순환 · 임시…"]
        I05["I05 · 이벤트 처리 시점 기준선 테스트<br/>동기 · 커밋 뒤 · 비동기 · 직접 af…"]
        I06["I06 · 영속 동작 고정 테스트<br/>전사 세션 · 전사 발화 · 노트"]
        I07["I07 · 영속 동작 고정 테스트<br/>아웃박스 · 임대 · 채팅 턴"]
        I08["I08 · 공용 타입의 소속 정리<br/>예외 · 열거형 · 값 객체 · 설정 타입"]
        I09["I09 · 이벤트 타입의 공용 위치 이동"]
        I10["I10 · common 해체 1<br/>순수 타입 이동"]
        I11["I11 · 노트 접근 확인의 프로젝트 의존 끊기<br/>프로젝트 조회 포트"]
        I12["I12 · 노트·전사의 후방 의존 해소<br/>삭제 기여자 · 오디오 저장소 · 트래픽 …"]
        I13["I13 · 회의 생애주기 경계<br/>노트 · 녹음 세션 · 회의 종료 유스케이스"]
        I14["I14 · 분석의 프로젝트 후방 의존 해소<br/>읽기 포트 · 만료 정리 · 검토본 확정 …"]
        I15["I15 · 초대 알림 이벤트화<br/>인증 · 연동 접점 정리"]
        I16["I16 · 드레인 신호 타입의 공용 위치<br/>api SSE · realtime 노트 구…"]
        I17["I17 · 노트 토픽 메시지의 api 응답 DTO 의…<br/>신구 버전 메시지 호환 유지"]
        I18["I18 · application 의 설정 타입 직접 …<br/>Properties · 실행기 이름 상수"]
        I19["I19 · presentation 의 infra 직접…<br/>모듈 경계를 넘는 것만 끊기"]
        I20["I20 · common 해체 2<br/>api 공용 · 설정의 소속 정리"]
        I48["I48 · 영속 동작 고정 테스트<br/>회의 검토본"]
        I49["I49 · 후방 의존 해소<br/>전사 조회의 화자 분리 합성 · 임시 참여…"]
        I50["I50 · application 의 지표·수명주기 로…"]
        I51["I51 · application 의 외부 클라이언트 …<br/>ai · 화자 분리 · 도구 연동 · 채팅…"]
    end
    subgraph S2["2단계 · 모듈 컷과 이전"]
        I21["I21 · 모듈 뼈대<br/>루트 프로젝트를 조립 모듈로 고정 · Do…"]
        I22["I22 · 빈 모듈 선언<br/>의존 방향 설정 · Querydsl·KSP…"]
        I23["I23 · 모듈 경계 규칙 테스트<br/>같은 모듈 안 허용되지 않는 import"]
        I24["I24 · 공용 계층 이동 1<br/>workspace · user · outb…"]
        I25["I25 · 공용 계층 이동 2<br/>note · proposal · diari…"]
        I26["I26 · 공용 계층 이동 3<br/>analysis · project · ag…"]
        I27["I27 · 영속 구현의 영속 모듈 이전"]
        I28["I28 · 외부 어댑터의 모듈 이전"]
        I29["I29 · realtime 소속 판정과 공용 커널 목록"]
        I30["I30 · 노트 토픽의 realtime 모듈 이전"]
        I31["I31 · 전사 STOMP·스케줄러·Soniox 클라…"]
        I32["I32 · api 모듈 이전 1<br/>note · proposal · analy…"]
        I33["I33 · api 모듈 이전 2<br/>SSE · 나머지 컨트롤러 · 조립 모듈 …"]
        I52["I52 · api 모듈 이전<br/>응답 봉투 · 전역 예외 핸들러 · 보안 …"]
        I53["I53 · api 모듈 이전<br/>MCP · OAuth 인가 서버 · 에이전…"]
        I54["I54 · 마이그레이션 리소스의 영속 모듈 이전<br/>Flyway 위치 · 중복 점검 경로"]
        I55["I55 · api 모듈 이전<br/>큐 소비자 · 스케줄러(realtime 소…"]
        I60["I60 · 공용 계층 이동 0<br/>realtime 이 쓰는 커널(노트 · 전…"]
    end
    subgraph S3["3단계 · 테스트 이전과 영속 분리"]
        I34["I34 · 테스트 지원 코드 분리<br/>문서 응답 빌더 · 엔티티 저장 준비 · …"]
        I35["I35 · 테스트 이동 1<br/>공용 모듈 순수 단위 테스트"]
        I36["I36 · 테스트 이동 2<br/>api 모듈 · 계약 생성 집계"]
        I37["I37 · 테스트 이동 3<br/>realtime 모듈"]
        I38["I38 · 영속 분리 1<br/>녹음 세션 (펜싱 · 핸드오버 · 조회 투…"]
        I39["I39 · 영속 분리 2<br/>회의 · 노트 · 참여자 · 안건"]
        I40["I40 · 영속 분리 3<br/>분석 요청 · 검토본"]
        I41["I41 · 영속 분리 4<br/>제안 · 관계 이벤트"]
        I42["I42 · 영속 분리 5<br/>프로젝트 지식 · 할 일 · 개념 요약"]
        I43["I43 · 영속 분리 6<br/>워크스페이스 · 사용자 (멤버 · 초대 ·…"]
        I44["I44 · 영속 분리 7<br/>agentchat · agentdelega…"]
        I45["I45 · 영속 분리 8<br/>diarization · outbox"]
        I46["I46 · 공용 계층의 JPA 임시 허용 제거와 경계…"]
        I47["I47 · 아키텍처 규칙 최종 대조<br/>검증 시나리오 전체 실행 · 롤백 리허설 …"]
        I56["I56 · 영속 분리 기반<br/>감사 기반 클래스 · 식별자 부여 · 조회…"]
        I57["I57 · 영속 분리 9<br/>전사 발화 · 공백 · 오디오 객체"]
        I58["I58 · 영속 분리 10<br/>인증 · 도구 연동 (세션 토큰 · 데스크…"]
        I59["I59 · 병합 뒤 배포 점검<br/>헬스체크 · 로그 키 · 지표 이름 · 대…"]
        I61["I61 · 팀 구현 규칙 반영<br/>모듈 구조 · 의존 방향 · 새 코드의 위…"]
    end
    I01 --> I02
    I01 --> I03
    I02 --> I04
    I01 --> I05
    I02 --> I05
    I01 --> I06
    I01 --> I07
    I04 --> I08
    I05 --> I09
    I08 --> I09
    I08 --> I10
    I08 --> I11
    I11 --> I12
    I05 --> I13
    I06 --> I13
    I11 --> I13
    I05 --> I14
    I11 --> I14
    I48 --> I14
    I09 --> I15
    I09 --> I16
    I10 --> I16
    I09 --> I17
    I05 --> I17
    I08 --> I18
    I18 --> I19
    I50 --> I19
    I51 --> I19
    I10 --> I20
    I29 --> I20
    I03 --> I21
    I21 --> I22
    I22 --> I23
    I04 --> I23
    I22 --> I24
    I18 --> I24
    I15 --> I24
    I20 --> I24
    I49 --> I24
    I50 --> I24
    I51 --> I24
    I60 --> I24
    I24 --> I25
    I12 --> I25
    I13 --> I25
    I09 --> I25
    I16 --> I25
    I29 --> I25
    I25 --> I26
    I14 --> I26
    I26 --> I27
    I19 --> I27
    I26 --> I28
    I19 --> I28
    I18 --> I28
    I51 --> I28
    I29 --> I28
    I04 --> I29
    I60 --> I30
    I29 --> I30
    I09 --> I30
    I16 --> I30
    I17 --> I30
    I30 --> I31
    I52 --> I32
    I32 --> I33
    I53 --> I33
    I55 --> I33
    I27 --> I33
    I27 --> I34
    I31 --> I34
    I33 --> I34
    I34 --> I35
    I34 --> I36
    I33 --> I36
    I34 --> I37
    I31 --> I37
    I06 --> I38
    I13 --> I38
    I27 --> I38
    I35 --> I38
    I56 --> I38
    I38 --> I39
    I39 --> I40
    I14 --> I40
    I48 --> I40
    I39 --> I41
    I40 --> I42
    I41 --> I42
    I39 --> I43
    I39 --> I44
    I07 --> I44
    I39 --> I45
    I07 --> I45
    I38 --> I46
    I39 --> I46
    I40 --> I46
    I41 --> I46
    I42 --> I46
    I43 --> I46
    I44 --> I46
    I45 --> I46
    I36 --> I46
    I37 --> I46
    I23 --> I46
    I56 --> I46
    I57 --> I46
    I58 --> I46
    I46 --> I47
    I54 --> I47
    I61 --> I47
    I01 --> I48
    I08 --> I49
    I08 --> I50
    I08 --> I51
    I26 --> I52
    I23 --> I52
    I28 --> I52
    I52 --> I53
    I22 --> I54
    I52 --> I55
    I31 --> I55
    I27 --> I56
    I35 --> I56
    I38 --> I57
    I06 --> I57
    I56 --> I58
    I47 --> I59
    I06 --> I60
    I08 --> I60
    I10 --> I60
    I11 --> I60
    I12 --> I60
    I16 --> I60
    I18 --> I60
    I20 --> I60
    I23 --> I60
    I29 --> I60
    I50 --> I60
    I33 --> I61
    I37 --> I61
    I46 --> I61
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-57-I01`](issues/PRO-57-I01-baseline-test-contract-listener-timing.md) | 시작 시점 기준선 — 테스트 결과 · 계약 산출물 · 이벤트 처리 시점 | heymoa-server | 없음 | [APP-944](https://linear.app/minswon/issue/APP-944) |
| [`PRO-57-I02`](issues/PRO-57-I02-path-independent-tests.md) | 경로에 독립적인 테스트 — 소스·설정·계약 파일을 읽는 테스트 | heymoa-server | `PRO-57-I01` | [APP-946](https://linear.app/minswon/issue/APP-946) |
| [`PRO-57-I03`](issues/PRO-57-I03-build-logic-and-version-catalog.md) | 빌드 공통 설정 추출 — build-logic 규약 플러그인 · 버전 카탈로그 | heymoa-server | `PRO-57-I01` | [APP-953](https://linear.app/minswon/issue/APP-953) |
| [`PRO-57-I04`](issues/PRO-57-I04-boundary-rule-tests.md) | 경계 규칙 테스트 — 도메인 후방 import · 순환 · 임시 규칙 | heymoa-server | `PRO-57-I02` | [APP-964](https://linear.app/minswon/issue/APP-964) |
| [`PRO-57-I05`](issues/PRO-57-I05-listener-timing-baseline-tests.md) | 이벤트 처리 시점 기준선 테스트 — 동기 · 커밋 뒤 · 비동기 · 직접 afterCommit | heymoa-server | `PRO-57-I01`, `PRO-57-I02` | [APP-969](https://linear.app/minswon/issue/APP-969) |
| [`PRO-57-I06`](issues/PRO-57-I06-persistence-behavior-tests-session-note.md) | 영속 동작 고정 테스트 — 전사 세션 · 전사 발화 · 노트 | heymoa-server | `PRO-57-I01` | [APP-971](https://linear.app/minswon/issue/APP-971) |
| [`PRO-57-I07`](issues/PRO-57-I07-persistence-behavior-tests-others.md) | 영속 동작 고정 테스트 — 아웃박스 · 임대 · 채팅 턴 | heymoa-server | `PRO-57-I01` | [APP-975](https://linear.app/minswon/issue/APP-975) |
| [`PRO-57-I08`](issues/PRO-57-I08-shared-type-ownership.md) | 공용 타입의 소속 정리 — 예외 · 열거형 · 값 객체 · 설정 타입 | heymoa-server | `PRO-57-I04` | [APP-981](https://linear.app/minswon/issue/APP-981) |
| [`PRO-57-I09`](issues/PRO-57-I09-event-types-to-shared.md) | 이벤트 타입의 공용 위치 이동 | heymoa-server | `PRO-57-I05`, `PRO-57-I08` | [APP-984](https://linear.app/minswon/issue/APP-984) |
| [`PRO-57-I10`](issues/PRO-57-I10-common-dissolution-types.md) | common 해체 1 — 순수 타입 이동 | heymoa-server | `PRO-57-I08` | [APP-988](https://linear.app/minswon/issue/APP-988) |
| [`PRO-57-I11`](issues/PRO-57-I11-access-check-ports.md) | 노트 접근 확인의 프로젝트 의존 끊기 — 프로젝트 조회 포트 | heymoa-server | `PRO-57-I08` | [APP-994](https://linear.app/minswon/issue/APP-994) |
| [`PRO-57-I12`](issues/PRO-57-I12-backward-edges.md) | 노트·전사의 후방 의존 해소 — 삭제 기여자 · 오디오 저장소 · 트래픽 분류 | heymoa-server | `PRO-57-I11` | [APP-943](https://linear.app/minswon/issue/APP-943) |
| [`PRO-57-I13`](issues/PRO-57-I13-meeting-lifecycle-boundary.md) | 회의 생애주기 경계 — 노트 · 녹음 세션 · 회의 종료 유스케이스 | heymoa-server | `PRO-57-I05`, `PRO-57-I06`, `PRO-57-I11` | [APP-947](https://linear.app/minswon/issue/APP-947) |
| [`PRO-57-I14`](issues/PRO-57-I14-review-approval-boundary.md) | 분석의 프로젝트 후방 의존 해소 — 읽기 포트 · 만료 정리 · 검토본 확정 경계 | heymoa-server | `PRO-57-I05`, `PRO-57-I11`, `PRO-57-I48` | [APP-952](https://linear.app/minswon/issue/APP-952) |
| [`PRO-57-I15`](issues/PRO-57-I15-notification-and-auth-integration-seams.md) | 초대 알림 이벤트화 — 인증 · 연동 접점 정리 | heymoa-server | `PRO-57-I09` | [APP-957](https://linear.app/minswon/issue/APP-957) |
| [`PRO-57-I16`](issues/PRO-57-I16-drain-signal-shared.md) | 드레인 신호 타입의 공용 위치 — api SSE · realtime 노트 구독이 공유하는 신호 | heymoa-server | `PRO-57-I09`, `PRO-57-I10` | [APP-966](https://linear.app/minswon/issue/APP-966) |
| [`PRO-57-I17`](issues/PRO-57-I17-note-topic-without-api-dto.md) | 노트 토픽 메시지의 api 응답 DTO 의존 제거 — 신구 버전 메시지 호환 유지 | heymoa-server | `PRO-57-I09`, `PRO-57-I05` | [APP-970](https://linear.app/minswon/issue/APP-970) |
| [`PRO-57-I18`](issues/PRO-57-I18-application-properties-and-executor-name-cut.md) | application 의 설정 타입 직접 의존 끊기 — Properties · 실행기 이름 상수 | heymoa-server | `PRO-57-I08` | [APP-974](https://linear.app/minswon/issue/APP-974) |
| [`PRO-57-I19`](issues/PRO-57-I19-presentation-to-infra-cut.md) | presentation 의 infra 직접 의존 정리 — 모듈 경계를 넘는 것만 끊기 | heymoa-server | `PRO-57-I18`, `PRO-57-I50`, `PRO-57-I51` | [APP-980](https://linear.app/minswon/issue/APP-980) |
| [`PRO-57-I20`](issues/PRO-57-I20-common-dissolution-api-config.md) | common 해체 2 — api 공용 · 설정의 소속 정리 | heymoa-server | `PRO-57-I10`, `PRO-57-I29` | [APP-986](https://linear.app/minswon/issue/APP-986) |
| [`PRO-57-I21`](issues/PRO-57-I21-root-project-as-assembly-module.md) | 모듈 뼈대 — 루트 프로젝트를 조립 모듈로 고정 · Docker 빌드의 소스 복사 일반화 · 롤백 리허설 | heymoa-server | `PRO-57-I03` | [APP-996](https://linear.app/minswon/issue/APP-996) |
| [`PRO-57-I22`](issues/PRO-57-I22-empty-modules-and-slice.md) | 빈 모듈 선언 — 의존 방향 설정 · Querydsl·KSP 수직 절편 | heymoa-server | `PRO-57-I21` | [APP-1000](https://linear.app/minswon/issue/APP-1000) |
| [`PRO-57-I23`](issues/PRO-57-I23-module-boundary-rule-tests.md) | 모듈 경계 규칙 테스트 — 같은 모듈 안 허용되지 않는 import | heymoa-server | `PRO-57-I22`, `PRO-57-I04` | [APP-945](https://linear.app/minswon/issue/APP-945) |
| [`PRO-57-I24`](issues/PRO-57-I24-core-cut-lower.md) | 공용 계층 이동 1 — workspace · user · outbox · notification · auth · integration | heymoa-server | `PRO-57-I22`, `PRO-57-I18`, `PRO-57-I15`, `PRO-57-I20`, `PRO-57-I49`, `PRO-57-I50`, `PRO-57-I51`, `PRO-57-I60` | [APP-951](https://linear.app/minswon/issue/APP-951) |
| [`PRO-57-I25`](issues/PRO-57-I25-core-cut-middle.md) | 공용 계층 이동 2 — note · proposal · diarization · transcription(realtime 소속 제외) | heymoa-server | `PRO-57-I24`, `PRO-57-I12`, `PRO-57-I13`, `PRO-57-I09`, `PRO-57-I16`, `PRO-57-I29` | [APP-958](https://linear.app/minswon/issue/APP-958) |
| [`PRO-57-I26`](issues/PRO-57-I26-core-cut-upper.md) | 공용 계층 이동 3 — analysis · project · agentchat · agentcontext · agentdelegation | heymoa-server | `PRO-57-I25`, `PRO-57-I14` | [APP-963](https://linear.app/minswon/issue/APP-963) |
| [`PRO-57-I27`](issues/PRO-57-I27-persistence-cut.md) | 영속 구현의 영속 모듈 이전 | heymoa-server | `PRO-57-I26`, `PRO-57-I19` | [APP-989](https://linear.app/minswon/issue/APP-989) |
| [`PRO-57-I28`](issues/PRO-57-I28-external-adapters-module.md) | 외부 어댑터의 모듈 이전 | heymoa-server | `PRO-57-I26`, `PRO-57-I19`, `PRO-57-I18`, `PRO-57-I51`, `PRO-57-I29` | [APP-990](https://linear.app/minswon/issue/APP-990) |
| [`PRO-57-I29`](issues/PRO-57-I29-realtime-ownership-split.md) | realtime 소속 판정과 공용 커널 목록 | heymoa-server | `PRO-57-I04` | [APP-993](https://linear.app/minswon/issue/APP-993) |
| [`PRO-57-I30`](issues/PRO-57-I30-note-topic-to-realtime.md) | 노트 토픽의 realtime 모듈 이전 | heymoa-server | `PRO-57-I60`, `PRO-57-I29`, `PRO-57-I09`, `PRO-57-I16`, `PRO-57-I17` | [APP-995](https://linear.app/minswon/issue/APP-995) |
| [`PRO-57-I31`](issues/PRO-57-I31-transcription-runtime-to-realtime.md) | 전사 STOMP·스케줄러·Soniox 클라이언트의 realtime 모듈 이전 | heymoa-server | `PRO-57-I30` | [APP-1001](https://linear.app/minswon/issue/APP-1001) |
| [`PRO-57-I32`](issues/PRO-57-I32-api-move-1.md) | api 모듈 이전 1 — note · proposal · analysis · workspace 컨트롤러와 DTO | heymoa-server | `PRO-57-I52` | [APP-1002](https://linear.app/minswon/issue/APP-1002) |
| [`PRO-57-I33`](issues/PRO-57-I33-api-move-2.md) | api 모듈 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리 | heymoa-server | `PRO-57-I32`, `PRO-57-I53`, `PRO-57-I55`, `PRO-57-I27` | [APP-1003](https://linear.app/minswon/issue/APP-1003) |
| [`PRO-57-I34`](issues/PRO-57-I34-test-support-fixtures.md) | 테스트 지원 코드 분리 — 문서 응답 빌더 · 엔티티 저장 준비 · 컨테이너 초기화 · STOMP · 목 서버 | heymoa-server | `PRO-57-I27`, `PRO-57-I31`, `PRO-57-I33` | [APP-955](https://linear.app/minswon/issue/APP-955) |
| [`PRO-57-I35`](issues/PRO-57-I35-tests-core-pure-unit.md) | 테스트 이동 1 — 공용 모듈 순수 단위 테스트 | heymoa-server | `PRO-57-I34` | [APP-960](https://linear.app/minswon/issue/APP-960) |
| [`PRO-57-I36`](issues/PRO-57-I36-tests-api-and-contract.md) | 테스트 이동 2 — api 모듈 · 계약 생성 집계 | heymoa-server | `PRO-57-I34`, `PRO-57-I33` | [APP-965](https://linear.app/minswon/issue/APP-965) |
| [`PRO-57-I37`](issues/PRO-57-I37-tests-realtime.md) | 테스트 이동 3 — realtime 모듈 | heymoa-server | `PRO-57-I34`, `PRO-57-I31` | [APP-968](https://linear.app/minswon/issue/APP-968) |
| [`PRO-57-I38`](issues/PRO-57-I38-persistence-split-transcription-session.md) | 영속 분리 1 — 녹음 세션 (펜싱 · 핸드오버 · 조회 투영) | heymoa-server | `PRO-57-I06`, `PRO-57-I13`, `PRO-57-I27`, `PRO-57-I35`, `PRO-57-I56` | [APP-976](https://linear.app/minswon/issue/APP-976) |
| [`PRO-57-I39`](issues/PRO-57-I39-persistence-split-meeting-note.md) | 영속 분리 2 — 회의 · 노트 · 참여자 · 안건 | heymoa-server | `PRO-57-I38` | [APP-978](https://linear.app/minswon/issue/APP-978) |
| [`PRO-57-I40`](issues/PRO-57-I40-persistence-split-analysis.md) | 영속 분리 3 — 분석 요청 · 검토본 | heymoa-server | `PRO-57-I39`, `PRO-57-I14`, `PRO-57-I48` | [APP-983](https://linear.app/minswon/issue/APP-983) |
| [`PRO-57-I41`](issues/PRO-57-I41-persistence-split-proposal.md) | 영속 분리 4 — 제안 · 관계 이벤트 | heymoa-server | `PRO-57-I39` | [APP-985](https://linear.app/minswon/issue/APP-985) |
| [`PRO-57-I42`](issues/PRO-57-I42-persistence-split-project.md) | 영속 분리 5 — 프로젝트 지식 · 할 일 · 개념 요약 | heymoa-server | `PRO-57-I40`, `PRO-57-I41` | [APP-991](https://linear.app/minswon/issue/APP-991) |
| [`PRO-57-I43`](issues/PRO-57-I43-persistence-split-workspace-user.md) | 영속 분리 6 — 워크스페이스 · 사용자 (멤버 · 초대 · 게스트) | heymoa-server | `PRO-57-I39` | [APP-997](https://linear.app/minswon/issue/APP-997) |
| [`PRO-57-I44`](issues/PRO-57-I44-persistence-split-agent.md) | 영속 분리 7 — agentchat · agentdelegation · agentcontext | heymoa-server | `PRO-57-I39`, `PRO-57-I07` | [APP-999](https://linear.app/minswon/issue/APP-999) |
| [`PRO-57-I45`](issues/PRO-57-I45-persistence-split-diarization-outbox.md) | 영속 분리 8 — diarization · outbox | heymoa-server | `PRO-57-I39`, `PRO-57-I07` | [APP-948](https://linear.app/minswon/issue/APP-948) |
| [`PRO-57-I46`](issues/PRO-57-I46-remove-temporary-jpa-in-core.md) | 공용 계층의 JPA 임시 허용 제거와 경계 허용 목록 비우기 | heymoa-server | `PRO-57-I38`, `PRO-57-I39`, `PRO-57-I40`, `PRO-57-I41`, `PRO-57-I42`, `PRO-57-I43`, `PRO-57-I44`, `PRO-57-I45`, `PRO-57-I36`, `PRO-57-I37`, `PRO-57-I23`, `PRO-57-I56`, `PRO-57-I57`, `PRO-57-I58` | [APP-950](https://linear.app/minswon/issue/APP-950) |
| [`PRO-57-I47`](issues/PRO-57-I47-final-rules-and-operations-check.md) | 아키텍처 규칙 최종 대조 — 검증 시나리오 전체 실행 · 롤백 리허설 · 브랜치 리베이스 | heymoa-server | `PRO-57-I46`, `PRO-57-I54`, `PRO-57-I61` | [APP-956](https://linear.app/minswon/issue/APP-956) |
| [`PRO-57-I48`](issues/PRO-57-I48-persistence-behavior-tests-meeting-review.md) | 영속 동작 고정 테스트 — 회의 검토본 | heymoa-server | `PRO-57-I01` | [APP-961](https://linear.app/minswon/issue/APP-961) |
| [`PRO-57-I49`](issues/PRO-57-I49-guest-link-and-transcript-view-edges.md) | 후방 의존 해소 — 전사 조회의 화자 분리 합성 · 임시 참여자 연동 | heymoa-server | `PRO-57-I08` | [APP-967](https://linear.app/minswon/issue/APP-967) |
| [`PRO-57-I50`](issues/PRO-57-I50-application-metrics-and-lifecycle-log-cut.md) | application 의 지표·수명주기 로그 보조 직접 의존 끊기 | heymoa-server | `PRO-57-I08` | [APP-972](https://linear.app/minswon/issue/APP-972) |
| [`PRO-57-I51`](issues/PRO-57-I51-application-external-client-ports.md) | application 의 외부 클라이언트 직접 의존 끊기 — ai · 화자 분리 · 도구 연동 · 채팅 스트림 · 인증 흐름 포트 | heymoa-server | `PRO-57-I08` | [APP-977](https://linear.app/minswon/issue/APP-977) |
| [`PRO-57-I52`](issues/PRO-57-I52-api-common-move.md) | api 모듈 이전 — 응답 봉투 · 전역 예외 핸들러 · 보안 체인 · 인증 컨트롤러 | heymoa-server | `PRO-57-I26`, `PRO-57-I23`, `PRO-57-I28` | [APP-982](https://linear.app/minswon/issue/APP-982) |
| [`PRO-57-I53`](issues/PRO-57-I53-api-move-mcp-oauth.md) | api 모듈 이전 — MCP · OAuth 인가 서버 · 에이전트 위임 컨트롤러 | heymoa-server | `PRO-57-I52` | [APP-987](https://linear.app/minswon/issue/APP-987) |
| [`PRO-57-I54`](issues/PRO-57-I54-migration-resources-to-persistence.md) | 마이그레이션 리소스의 영속 모듈 이전 — Flyway 위치 · 중복 점검 경로 | heymoa-server | `PRO-57-I22` | [APP-992](https://linear.app/minswon/issue/APP-992) |
| [`PRO-57-I55`](issues/PRO-57-I55-api-move-consumers-schedulers.md) | api 모듈 이전 — 큐 소비자 · 스케줄러(realtime 소속 제외) | heymoa-server | `PRO-57-I52`, `PRO-57-I31` | [APP-998](https://linear.app/minswon/issue/APP-998) |
| [`PRO-57-I56`](issues/PRO-57-I56-persistence-split-foundation-notification.md) | 영속 분리 기반 — 감사 기반 클래스 · 식별자 부여 · 조회 투영 규약 (알림으로 증명) | heymoa-server | `PRO-57-I27`, `PRO-57-I35` | [APP-949](https://linear.app/minswon/issue/APP-949) |
| [`PRO-57-I57`](issues/PRO-57-I57-persistence-split-transcript-body.md) | 영속 분리 9 — 전사 발화 · 공백 · 오디오 객체 | heymoa-server | `PRO-57-I38`, `PRO-57-I06` | [APP-954](https://linear.app/minswon/issue/APP-954) |
| [`PRO-57-I58`](issues/PRO-57-I58-persistence-split-auth-integration.md) | 영속 분리 10 — 인증 · 도구 연동 (세션 토큰 · 데스크톱 인증 흐름 · 도구 연결) | heymoa-server | `PRO-57-I56` | [APP-959](https://linear.app/minswon/issue/APP-959) |
| [`PRO-57-I59`](issues/PRO-57-I59-post-merge-deploy-check.md) | 병합 뒤 배포 점검 — 헬스체크 · 로그 키 · 지표 이름 · 대시보드 · 알림 | heymoa-server | `PRO-57-I47` | [APP-962](https://linear.app/minswon/issue/APP-962) |
| [`PRO-57-I60`](issues/PRO-57-I60-core-cut-kernel.md) | 공용 계층 이동 0 — realtime 이 쓰는 커널(노트 · 전사 · 워크스페이스 멤버십 · 공통 타입) | heymoa-server | `PRO-57-I06`, `PRO-57-I08`, `PRO-57-I10`, `PRO-57-I11`, `PRO-57-I12`, `PRO-57-I16`, `PRO-57-I18`, `PRO-57-I20`, `PRO-57-I23`, `PRO-57-I29`, `PRO-57-I50` | [APP-973](https://linear.app/minswon/issue/APP-973) |
| [`PRO-57-I61`](issues/PRO-57-I61-team-implementation-rules.md) | 팀 구현 규칙 반영 — 모듈 구조 · 의존 방향 · 새 코드의 위치 · 테스트 배치 | heymoa-server | `PRO-57-I33`, `PRO-57-I37`, `PRO-57-I46` | [APP-979](https://linear.app/minswon/issue/APP-979) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| `PRO-57-I01` | 기준 커밋 X 를 착수 때 `origin/dev` 최신으로 고정한다 |
| `PRO-57-I21` | 병행 브랜치와의 충돌 범위 확인. 이 저장소는 squash 병합이라 `git diff --name-only origin/dev...<브랜치>` 가 병합 뒤에도 남으므로 합본 diff 의 patch-id 로 병합 여부를 먼저 판정하고, 살아 있는 줄기와 겹치는 파일만 착수 직전에 다시 센다(값은 이 문서에 복사하지 않는다). 이어서 이전 이미지 롤백 리허설을 할 lab 또는 로컬 compose 와, `docs/risks.md` 의 D5 해석(소스 위치를 가리키는 줄만 고치고 jar 이름·위치와 단계 구성은 두는 것) 확인 |
| `PRO-57-I24`, `PRO-57-I25`, `PRO-57-I26`, `PRO-57-I30`, `PRO-57-I31`, `PRO-57-I32`, `PRO-57-I33`, `PRO-57-I52`, `PRO-57-I53`, `PRO-57-I54`, `PRO-57-I55`, `PRO-57-I60` | 병행 브랜치와의 충돌 범위 확인. 이 저장소는 squash 병합이라 `git diff --name-only origin/dev...<브랜치>` 가 병합 뒤에도 남으므로 합본 diff 의 patch-id 로 병합 여부를 먼저 판정하고, 살아 있는 줄기와 겹치는 파일만 착수 직전에 다시 센다(값은 이 문서에 복사하지 않는다) |

## 병렬 진행 묶음

같은 파동의 초안은 서로 선행이 아니라 병렬로 진행할 수 있다. 파동 수는 선행 사슬의 최장 길이이고,
여유가 없는 초안(최장 사슬 위)이 밀리면 전체가 밀린다.

| 파동 | 초안 |
|---|---|
| 1 | `PRO-57-I01` |
| 2 | `PRO-57-I02`, `PRO-57-I03`, `PRO-57-I06`, `PRO-57-I07`, `PRO-57-I48` |
| 3 | `PRO-57-I04`, `PRO-57-I05`, `PRO-57-I21` |
| 4 | `PRO-57-I08`, `PRO-57-I22`, `PRO-57-I29` |
| 5 | `PRO-57-I09`, `PRO-57-I10`, `PRO-57-I11`, `PRO-57-I18`, `PRO-57-I23`, `PRO-57-I49`, `PRO-57-I50`, `PRO-57-I51`, `PRO-57-I54` |
| 6 | `PRO-57-I12`, `PRO-57-I13`, `PRO-57-I14`, `PRO-57-I15`, `PRO-57-I16`, `PRO-57-I17`, `PRO-57-I19`, `PRO-57-I20` |
| 7 | `PRO-57-I60` |
| 8 | `PRO-57-I24`, `PRO-57-I30` |
| 9 | `PRO-57-I25`, `PRO-57-I31` |
| 10 | `PRO-57-I26` |
| 11 | `PRO-57-I27`, `PRO-57-I28` |
| 12 | `PRO-57-I52` |
| 13 | `PRO-57-I32`, `PRO-57-I53`, `PRO-57-I55` |
| 14 | `PRO-57-I33` |
| 15 | `PRO-57-I34` |
| 16 | `PRO-57-I35`, `PRO-57-I36`, `PRO-57-I37` |
| 17 | `PRO-57-I56` |
| 18 | `PRO-57-I38`, `PRO-57-I58` |
| 19 | `PRO-57-I39`, `PRO-57-I57` |
| 20 | `PRO-57-I40`, `PRO-57-I41`, `PRO-57-I43`, `PRO-57-I44`, `PRO-57-I45` |
| 21 | `PRO-57-I42` |
| 22 | `PRO-57-I46` |
| 23 | `PRO-57-I61` |
| 24 | `PRO-57-I47` |
| 25 | `PRO-57-I59` |

최장 사슬 위의 초안(여유 0): `PRO-57-I01`, `PRO-57-I02`, `PRO-57-I04`, `PRO-57-I08`, `PRO-57-I09`, `PRO-57-I10`, `PRO-57-I11`, `PRO-57-I12`, `PRO-57-I16`, `PRO-57-I20`, `PRO-57-I24`, `PRO-57-I25`, `PRO-57-I26`, `PRO-57-I28`, `PRO-57-I32`, `PRO-57-I33`, `PRO-57-I34`, `PRO-57-I35`, `PRO-57-I38`, `PRO-57-I39`, `PRO-57-I40`, `PRO-57-I41`, `PRO-57-I42`, `PRO-57-I46`, `PRO-57-I47`, `PRO-57-I52`, `PRO-57-I53`, `PRO-57-I55`, `PRO-57-I56`, `PRO-57-I59`, `PRO-57-I60`, `PRO-57-I61`
