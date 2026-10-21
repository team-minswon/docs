# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다. 묶음(A~E)은 주제를 나눈 것이고 실행 순서가 아닙니다. 순서는 선행 관계가 정합니다.

```mermaid
flowchart LR
    subgraph GA["A · 이벤트 스트림"]
        I01["I01 · 스트림 뼈대 · 분석/노트 원천 (server)"]
        I02["I02 · 이벤트 provider (web)"]
        I03["I03 · 분석 흐름 전환 (web)"]
        I04["I04 · 채팅·노트 목록 전환 (web)"]
        I29["I29 · 채팅·노트 목록·멤버십 원천 (server)"]
    end
    subgraph GB["B · 알림"]
        I05["I05 · 알림 저장소 호환 단계 (server)"]
        I06["I06 · 알림 읽기 모델 전환 (server)"]
        I07["I07 · 알림 디스패처 (server)"]
        I08["I08 · 알림 설정 서버 (server)"]
        I09["I09 · 알림 모달 (web)"]
        I10["I10 · 알림 설정 탭 (web)"]
    end
    subgraph GC["C · 메일"]
        I11["I11 · 메일 공통 레이아웃 (server)"]
        I12["I12 · 메일 전달 품질 확인 (server)"]
        I13["I13 · 수신거부 서버 (server)"]
        I14["I14 · 수신거부 화면 (web)"]
    end
    subgraph GD["D · 중지 회의 후속"]
        I15["I15 · 분석 요청자 해소 (server)"]
        I16["I16 · 후속 행 · 감지 · 시험 모드 (server)"]
        I17["I17 · 리마인더 메일 (server)"]
        I18["I18 · 자동 종료 (server)"]
        I19["I19 · 노트 응답 자동 종료 정보 (server)"]
        I20["I20 · 노트 상단 안내 (web)"]
        I21["I21 · 메일 링크 착지 (web)"]
        I22["I22 · 검토 결과 준비 알림 생성 (server)"]
        I23["I23 · 검토 결과 준비 알림 행 (web)"]
    end
    subgraph GE["E · 계측과 부가"]
        I24["I24 · 서버 사건 등록 (server)"]
        I25["I25 · web 사건 등록 · 처리방침 확인 (web)"]
        I26["I26 · 타임라인 첫 항목 안내 (web)"]
        I27["I27 · 중지됨 필터 서버 (server)"]
        I28["I28 · 중지됨 필터 화면 (web)"]
    end
    I01 --> I02
    I02 --> I03
    I02 --> I04
    I29 --> I04
    I05 --> I06
    I01 --> I06
    I05 --> I07
    I01 --> I07
    I24 --> I07
    I07 --> I08
    I06 --> I09
    I02 --> I09
    I25 --> I09
    I08 --> I10
    I25 --> I10
    I08 --> I13
    I24 --> I13
    I13 --> I14
    I16 --> I17
    I07 --> I17
    I11 --> I17
    I13 --> I17
    I24 --> I17
    I15 --> I18
    I16 --> I18
    I17 --> I18
    I24 --> I18
    I18 --> I19
    I19 --> I20
    I19 --> I21
    I25 --> I21
    I07 --> I22
    I16 --> I22
    I09 --> I23
    I22 --> I23
    I25 --> I23
    I25 --> I26
    I27 --> I28
    I01 --> I29
    REL["한 번에 배포(rollout.md)"]
    I04 --> REL
    I09 --> REL
    I10 --> REL
```

- 화살표는 선행 관계입니다. 「한 번에 배포」 노드로 가는 화살표(I04·I09·I10)는 스트림 전환과 알림 화면이 사용자에게 보이는 부분이라는 표시이고, 이슈 선행은 아닙니다.
- I09의 「알림 설정」 이동은 I10이 만드는 탭을 엽니다. 같은 배포에 나가므로 순서를 걸지 않습니다.
- I03·I04는 서버 원천(I01·I29)이 채워진 쿼리만 폴링을 줄입니다. 이슈 완료 기준에 원천 확인이 들어 있습니다.
- I26과 I27~I28은 다른 이슈와 선행 관계가 없고 따로 나가도 됩니다.

## 초안

| 초안 | 제품 결과 | 대상 레포 | 묶음 | 선행 초안 | 성격 · 우선순위(제안) | Linear |
|---|---|---|---|---|---|---|
| [`PRO-67-I01`](issues/PRO-67-I01-server-user-event-stream.md) | 서버가 사용자 단위로 「무엇이 바뀌었는지」를 알리는 스트림을 열고, 분석 흐름과 회의 상태의 원천이 채워진다 | heymoa-server | A | 없음 | Feature · High | 미발행 |
| [`PRO-67-I02`](issues/PRO-67-I02-web-events-provider.md) | 로그인한 제품 화면에 연결이 하나 열리고 힌트가 오면 해당 쿼리만 다시 읽힌다. 끊기면 원래 간격으로 폴링한다 | heymoa-web | A | I01 | Feature · High | 미발행 |
| [`PRO-67-I03`](issues/PRO-67-I03-web-analysis-flow-hints.md) | 분석 흐름과 최신 분석이 힌트로 갱신된다 | heymoa-web | A | I02 | Improvement · Medium | 미발행 |
| [`PRO-67-I04`](issues/PRO-67-I04-web-chat-note-list-hints.md) | 채팅 목록과 노트 목록이 힌트로 갱신된다(데스크톱 보고는 유지) | heymoa-web | A | I02, I29 | Improvement · Medium | 미발행 |
| [`PRO-67-I05`](issues/PRO-67-I05-server-notification-store-compat.md) | 알림 테이블이 새 종류를 담고 읽을 수 있다(사용자에게 보이는 변화 없음) | heymoa-server | B | 없음 | Improvement · High | 미발행 |
| [`PRO-67-I06`](issues/PRO-67-I06-server-notification-read-model.md) | 알림이 원본과 무관하게 목록에 남고 필터·모두 읽음·개수 조회를 쓸 수 있다 | heymoa-server | B | I05, I01 | Improvement · High | 미발행 |
| [`PRO-67-I07`](issues/PRO-67-I07-server-notification-dispatcher.md) | 알림 요청 하나가 설정에 따라 웹 알림 행과 메일 접수를 만든다. 초대가 이 길을 쓴다 | heymoa-server | B | I05, I01, I24 | Feature · High | 미발행 |
| [`PRO-67-I08`](issues/PRO-67-I08-server-notification-settings.md) | 사용자가 알림 종류·채널별 선택을 서버에 저장하고 발송 직전에 읽힌다 | heymoa-server | B | I07 | Feature · Medium | 미발행 |
| [`PRO-67-I09`](issues/PRO-67-I09-web-notification-modal.md) | 사이드바 「알림」과 모달 목록이 초대를 처리하고 개수가 힌트로 갱신된다 | heymoa-web | B | I06, I02, I25 | Improvement · Medium | 미발행 |
| [`PRO-67-I10`](issues/PRO-67-I10-web-notification-settings-tab.md) | 설정 > 계정 > 알림에서 종류·채널별로 고르고 전체를 끄고 되돌린다 | heymoa-web | B | I08, I25 | Feature · Medium | 미발행 |
| [`PRO-67-I11`](issues/PRO-67-I11-server-mail-layout.md) | 초대 메일과 앞으로의 선택 메일이 공통 레이아웃·푸터·제목 접두어·UTM을 쓴다 | heymoa-server | C | 없음 | Improvement · Medium | 미발행 |
| [`PRO-67-I12`](issues/PRO-67-I12-server-mail-delivery-signals.md) | SPF·DMARC와 반송·컴플레인 신호가 확인되고 단계 판정 기준이 정해진다 | heymoa-server | C | 없음 | Improvement · High | 미발행 |
| [`PRO-67-I13`](issues/PRO-67-I13-server-mail-unsubscribe.md) | 서명 링크로 한 종류의 메일을 로그인 없이 끄고 메일 앱 원클릭 헤더가 붙는다 | heymoa-server | C | I08, I24 | Improvement · Medium | 미발행 |
| [`PRO-67-I14`](issues/PRO-67-I14-web-unsubscribe-page.md) | 확인 화면과 완료 화면이 있고 실패·이미 해제를 구분한다 | heymoa-web | C | I13 | Improvement · Medium | 미발행 |
| [`PRO-67-I15`](issues/PRO-67-I15-server-analysis-requester.md) | 시작자가 떠난 회의도 종료하면 분석이 접수된다 | heymoa-server | D | 없음 | Bug · High | 미발행 |
| [`PRO-67-I16`](issues/PRO-67-I16-server-pause-followups.md) | 중지 한 번마다 후속 일정이 행으로 남고 시험 모드로 규모를 볼 수 있다 | heymoa-server | D | 없음 | Feature · High | 미발행 |
| [`PRO-67-I17`](issues/PRO-67-I17-server-pause-reminder-mail.md) | 중지한 회의마다 정해진 시각에 한 통의 메일이 마지막 세션 시작자에게 간다 | heymoa-server | D | I16, I07, I11, I13, I24 | Feature · Medium | 미발행 |
| [`PRO-67-I18`](issues/PRO-67-I18-server-meeting-auto-end.md) | 기한이 지난 중지 회의를 시스템이 종료하고 분석이 접수된다 | heymoa-server | D | I15, I16, I17, I24 | Feature · High | 미발행 |
| [`PRO-67-I19`](issues/PRO-67-I19-server-note-auto-end-info.md) | 노트 응답이 자동 종료 예정 일시와 종료 주체·사유를 알려 준다 | heymoa-server | D | I18 | Improvement · High | 미발행 |
| [`PRO-67-I20`](issues/PRO-67-I20-web-note-pause-banner.md) | 중지 중 노트에 자동 종료 예정이, 자동 종료된 노트에 사유·시각·분석 상태가 보인다 | heymoa-web | D | I19 | Improvement · High | 미발행 |
| [`PRO-67-I21`](issues/PRO-67-I21-web-mail-landing.md) | 메일 링크로 연 노트가 현재 상태를 맞게 보이고 메일·알림으로 연 것이 계측된다 | heymoa-web | D | I19, I25 | Improvement · High | 미발행 |
| [`PRO-67-I22`](issues/PRO-67-I22-server-analysis-ready-notification.md) | 분석이 검토 가능해지면 요청자에게 웹 알림이 노트당 한 번 생긴다 | heymoa-server | D | I07, I16 | Feature · High | 미발행 |
| [`PRO-67-I23`](issues/PRO-67-I23-web-analysis-ready-row.md) | 알림 목록이 검토 결과 준비를 그리고 결과를 보면 읽음 처리된다 | heymoa-web | D | I09, I22, I25 | Improvement · Medium | 미발행 |
| [`PRO-67-I24`](issues/PRO-67-I24-server-product-events.md) | 서버 제품 사건 이름·속성이 등록되고 docs 사건 목록이 갱신된다 | heymoa-server | E | 없음 | Improvement · Medium | 미발행 |
| [`PRO-67-I25`](issues/PRO-67-I25-web-product-events.md) | web 제품 사건이 등록되고 처리방침이 새 사건·메일 목적을 설명하는지 확인된다 | heymoa-web | E | 없음 | Improvement · Medium | 미발행 |
| [`PRO-67-I26`](issues/PRO-67-I26-web-timeline-hint.md) | 첫 항목이 생기면 탭 아래 한 줄 말풍선이 한 번 뜬다 | heymoa-web | E | I25 | Improvement · Medium | 미발행 |
| [`PRO-67-I27`](issues/PRO-67-I27-server-paused-filter.md) | 노트 목록을 중지된 회의만 서버에서 거를 수 있다 | heymoa-server | E | 없음 | Improvement · Low | 미발행 |
| [`PRO-67-I28`](issues/PRO-67-I28-web-paused-filter.md) | 목록 「중지됨」 필터와 기간 안내 | heymoa-web | E | I27 | Improvement · Low | 미발행 |
| [`PRO-67-I29`](issues/PRO-67-I29-server-hint-sources-lists.md) | 채팅·노트 목록·멤버십이 바뀌면 서버가 힌트를 내고 열린 연결의 구독 워크스페이스가 다시 계산된다 | heymoa-server | A | I01 | Feature · High | 미발행 |

성격·우선순위는 발행 때 라벨과 우선순위로 쓸 제안값입니다. 초안 제목은 현상으로 썼습니다(사용자 지시). Linear 이슈 제목 규칙(`writing-an-issue`)은 기능·개선을 명사구로 쓰라고 하므로 발행 때 제목 형식을 사용자가 정합니다.

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I01 | 한 인스턴스가 감당할 연결 수·연결당 메모리의 측정 방법, ALB HTTP/2 사용 여부·`api.heymoa.app` 앞 프록시 유무·컨테이너 열린 파일 한도의 읽기 전용 확인 |
| I06 | 기존 알림의 숨겨진 미읽음 수 측정(`migration.md`의 질의 1) |
| I12 | 없음. 이 이슈의 결과(SPF·DMARC 확인)가 I17을 실제로 켜는 1단계의 착수 조건 |
| I15 | 분석 요청자를 어떻게 풀지(PRD 열린 결정) |
| I17 | 사용자당 하루 메일 수·틱당 접수 수는 시험 모드 뒤에 정한다. 메일 언어와 처리방침의 이메일 사용 목적(PRD 열린 결정). 수신거부용 서명 키 시크릿 등록(I13) |
| I18 | 분석 생략 기준은 시험 모드 로그로 정한다 |
| I22 | 분석 완료 알림의 수신자(PRD 열린 결정), 표시용 값의 출처(이벤트에 싣기 또는 분석 쪽 리스너) |
| I25 | 처리방침 개정 필요 여부 확인(개정하면 web 병합이 server 배포보다 먼저) |

## 정본 반영 (사람이 별도 PR로)

이 프로젝트의 PR은 정본을 고치지 않습니다. `architecture.md`의 「영향과 정본 반영」과 `contract.md`의 배포 순서 절에 체크리스트가 있습니다: ADR-0010을 대체하는 ADR, `architecture/`, `contracts/server-web.md`와 `asyncapi-web-server.yml`, `product` 회의 기록 정의.
