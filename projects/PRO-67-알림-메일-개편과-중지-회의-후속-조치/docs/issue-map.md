# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다. **트랙은 Linear 마일스톤으로 쓸 단위이자 독립 출시 단위입니다.** 출시 순서는
A-1 → A-2 → B → C이고 각 트랙은 앞 트랙이 나간 뒤 따로 나갑니다. 순서는 선행 관계가 정합니다.

```mermaid
flowchart LR
    subgraph GA1["A-1 · 중지 회의 리마인더"]
        I08["I08 · 설정 저장소 · 정책 표 (server)"]
        I11["I11 · 메일 공통 레이아웃 (server)"]
        I12["I12 · 메일 전달 신호 (server)"]
        I13["I13 · 수신거부 서버 (server)"]
        I14["I14 · 수신거부 화면 (web)"]
        I15["I15 · 분석 요청자 해소 (server)"]
        I16["I16 · 후속 행 · 시험 모드 · DB 플래그 (server)"]
        I17["I17 · 리마인더 메일 (server)"]
        I21["I21 · 메일 링크 착지 (web)"]
        I24["I24 · 서버 사건 등록 (server)"]
        I25["I25 · web 사건 · 처리방침 (web)"]
        I27["I27 · 중지됨 필터 서버 (server)"]
        I28["I28 · 중지됨 필터 화면 (web)"]
    end
    subgraph GA2["A-2 · 중지 회의 자동 종료"]
        I18["I18 · 자동 종료 실행 (server)"]
        I19["I19 · 노트 응답 자동 종료 정보 (server)"]
        I20["I20 · 노트 상단 안내 (web)"]
        I30["I30 · 자동 종료 안내 메일 (server)"]
    end
    subgraph GB["B · 알림 개편"]
        I05["I05 · 알림 저장소 호환 단계 (server)"]
        I06["I06 · 알림 읽기 모델 전환 (server)"]
        I07["I07 · 알림 디스패처 (server)"]
        I09["I09 · 알림 모달 (web)"]
        I10["I10 · 알림 설정 탭 (web)"]
        I22["I22 · 검토 결과 준비 알림 생성 (server)"]
        I23["I23 · 검토 결과 준비 알림 행 (web)"]
        I31["I31 · 푸터 설정 링크 (server)"]
        I32["I32 · 알림 web 사건 (web)"]
    end
    subgraph GC["C · 이벤트 스트림"]
        I01["I01 · 스트림 뼈대 · 보안 · 분석/노트 원천 (server)"]
        I02["I02 · 이벤트 provider (web)"]
        I03["I03 · 분석 흐름 전환 (web)"]
        I04["I04 · 채팅·노트 목록·알림 개수 전환 (web)"]
        I29["I29 · 목록·알림·멤버십 원천 (server)"]
    end
    subgraph G독립["독립 · 타임라인 안내"]
        I26["I26 · 타임라인 첫 항목 안내 (web)"]
    end
    I01 --> I02
    I02 --> I03
    I02 --> I04
    I29 --> I04
    I09 --> I04
    I05 --> I06
    I05 --> I07
    I08 --> I07
    I24 --> I07
    I06 --> I09
    I21 --> I09
    I32 --> I09
    I08 --> I10
    I32 --> I10
    I08 --> I13
    I24 --> I13
    I13 --> I14
    I15 --> I17
    I16 --> I17
    I08 --> I17
    I11 --> I17
    I13 --> I17
    I24 --> I17
    I15 --> I18
    I16 --> I18
    I17 --> I18
    I24 --> I18
    I18 --> I19
    I19 --> I20
    I25 --> I21
    I07 --> I22
    I16 --> I22
    I09 --> I23
    I22 --> I23
    I27 --> I28
    I01 --> I29
    I06 --> I29
    I07 --> I29
    I17 --> I30
    I18 --> I30
    I10 --> I31
    I11 --> I31
```

- 화살표는 선행 관계입니다. **이벤트 스트림(C)은 알림(B)의 선행이 아닙니다.** 알림 개수는 B에서 60초 폴링으로 시작하고, C의 I04가 `notifications.changed` 힌트로 가속합니다(그래서 C가 B를 선행으로 가집니다). I01·I29의 알림 힌트도 B가 만든 원천(I06·I07)에 붙입니다.
- B가 A-1의 I08(설정 저장소, 서버만)·I21·I24를 선행으로 갖는 것은 앞 트랙이 먼저 나간 뒤 쓰는 관계입니다. I08의 설정 화면은 B의 I10입니다.
- A-2(자동 종료)는 A-1의 리마인더(I17)가 전체 단계로 가동 중이고 후보 건수·반응을 확인한 뒤에 켭니다. 코드의 선행(I15·I16·I17)과 별개로 활성화 게이트가 `rollout.md`에 있습니다.
- I22(검토 결과 준비 알림)는 A-1의 후속 행(I16)을 읽어 자동 종료분을 구분합니다.
- I26(타임라인 첫 항목 안내)은 어느 트랙과도 선행 관계가 없습니다. I27~I28(중지됨 필터)은 A-1에 두지만 선택 항목이고 없어도 리마인더를 켤 수 있습니다.
- I03·I04는 서버 원천(I01·I29)이 채워진 쿼리만 폴링을 줄입니다. 이슈 완료 기준에 원천 확인이 들어 있습니다.

## 초안

| 초안 | 제품 결과 | 대상 레포 | 트랙(마일스톤) | 선행 초안 | 성격 · 우선순위(제안) | Linear |
|---|---|---|---|---|---|---|
| [`PRO-67-I01`](issues/PRO-67-I01-server-user-event-stream.md) | 서버가 사용자 단위로 「무엇이 바뀌었는지」를 알리는 스트림을 열고, 권한 재확인·수명·조용한 실패 감지가 갖춰지며, 분석 흐름과 회의 상태의 원천이 채워진다 | heymoa-server | C | 없음 | Feature · High | [APP-1331](https://linear.app/minswon/issue/APP-1331) |
| [`PRO-67-I02`](issues/PRO-67-I02-web-events-provider.md) | 로그인한 제품 화면에 연결이 하나 열리고 힌트가 오면 해당 쿼리만 다시 읽힌다. 끊기거나 degraded면 원래 간격으로 폴링한다 | heymoa-web | C | I01 | Feature · High | [APP-1335](https://linear.app/minswon/issue/APP-1335) |
| [`PRO-67-I03`](issues/PRO-67-I03-web-analysis-flow-hints.md) | 분석 흐름과 최신 분석이 힌트로 갱신된다 | heymoa-web | C | I02 | Improvement · Medium | [APP-1339](https://linear.app/minswon/issue/APP-1339) |
| [`PRO-67-I04`](issues/PRO-67-I04-web-chat-note-list-hints.md) | 채팅 목록, 노트 목록, 알림 개수가 힌트로 갱신된다(데스크톱 보고는 유지) | heymoa-web | C | I02, I29, I09 | Improvement · Medium | [APP-1344](https://linear.app/minswon/issue/APP-1344) |
| [`PRO-67-I05`](issues/PRO-67-I05-server-notification-store-compat.md) | 알림 테이블이 새 종류를 담고 읽을 수 있다(사용자에게 보이는 변화 없음). 롤백 하한이 정해진다 | heymoa-server | B | 없음 | Improvement · High | [APP-1332](https://linear.app/minswon/issue/APP-1332) |
| [`PRO-67-I06`](issues/PRO-67-I06-server-notification-read-model.md) | 알림이 원본과 무관하게 목록에 남고 필터·모두 읽음(기준 시각까지)·개수 조회를 쓸 수 있다 | heymoa-server | B | I05 | Improvement · High | [APP-1337](https://linear.app/minswon/issue/APP-1337) |
| [`PRO-67-I07`](issues/PRO-67-I07-server-notification-dispatcher.md) | 알림 요청 하나가 설정에 따라 웹 알림 행과 메일 접수를 만든다. 초대가 이 길을 쓴다 | heymoa-server | B | I05, I08, I24 | Feature · High | [APP-1338](https://linear.app/minswon/issue/APP-1338) |
| [`PRO-67-I08`](issues/PRO-67-I08-server-notification-settings.md) | 사용자가 알림 종류·채널별 선택을 서버에 저장하고 발송 직전에 읽힌다(화면은 B) | heymoa-server | A-1 | 없음 | Feature · Medium | [APP-1303](https://linear.app/minswon/issue/APP-1303) |
| [`PRO-67-I09`](issues/PRO-67-I09-web-notification-modal.md) | 사이드바 「알림」과 모달 목록이 초대를 처리하고 개수가 60초 폴링으로 갱신된다 | heymoa-web | B | I06, I21, I32 | Improvement · Medium | [APP-1340](https://linear.app/minswon/issue/APP-1340) |
| [`PRO-67-I10`](issues/PRO-67-I10-web-notification-settings-tab.md) | 설정 > 계정 > 알림에서 종류·채널별로 고르고 전체를 끄고 되돌린다 | heymoa-web | B | I08, I32 | Feature · Medium | [APP-1341](https://linear.app/minswon/issue/APP-1341) |
| [`PRO-67-I11`](issues/PRO-67-I11-server-mail-layout.md) | 초대 메일과 선택 메일이 공통 레이아웃·수신거부 푸터·제목 접두어·UTM을 쓴다 | heymoa-server | A-1 | 없음 | Improvement · Medium | [APP-1304](https://linear.app/minswon/issue/APP-1304) |
| [`PRO-67-I12`](issues/PRO-67-I12-server-mail-delivery-signals.md) | SPF·DMARC가 확인되고 구성 세트의 전달·반송·컴플레인 이벤트가 운영자에게 도착한다 | heymoa-server | A-1 | 없음 | Improvement · High | [APP-1305](https://linear.app/minswon/issue/APP-1305) |
| [`PRO-67-I13`](issues/PRO-67-I13-server-mail-unsubscribe.md) | 서명 링크로 중지된 회의 메일을 로그인 없이 끄고 메일 앱 원클릭 헤더가 붙는다 | heymoa-server | A-1 | I08, I24 | Improvement · Medium | [APP-1311](https://linear.app/minswon/issue/APP-1311) |
| [`PRO-67-I14`](issues/PRO-67-I14-web-unsubscribe-page.md) | 확인 화면과 완료 화면이 있고 토큰이 분석 도구로 새지 않는다 | heymoa-web | A-1 | I13 | Improvement · Medium | [APP-1314](https://linear.app/minswon/issue/APP-1314) |
| [`PRO-67-I15`](issues/PRO-67-I15-server-analysis-requester.md) | 시작자가 떠난 회의도 종료하면 분석이 접수된다 | heymoa-server | A-1 | 없음 | Bug · High | [APP-1306](https://linear.app/minswon/issue/APP-1306) |
| [`PRO-67-I16`](issues/PRO-67-I16-server-pause-followups.md) | 중지 한 번마다 후속 일정이 행으로 남고 시험 모드와 DB 운영 플래그로 규모를 보며 켠다 | heymoa-server | A-1 | 없음 | Feature · High | [APP-1307](https://linear.app/minswon/issue/APP-1307) |
| [`PRO-67-I17`](issues/PRO-67-I17-server-pause-reminder-mail.md) | 중지한 회의마다 정해진 시각에 한 통의 메일이 마지막 세션 시작자에게 가고 자동 종료 예정이 중립 통지로 담긴다 | heymoa-server | A-1 | I15, I16, I08, I11, I13, I24 | Feature · Medium | [APP-1315](https://linear.app/minswon/issue/APP-1315) |
| [`PRO-67-I18`](issues/PRO-67-I18-server-meeting-auto-end.md) | 기한이 지난 중지 회의를 시스템이 종료하고 분석이 접수된다 | heymoa-server | A-2 | I15, I16, I17, I24 | Feature · High | [APP-1316](https://linear.app/minswon/issue/APP-1316) |
| [`PRO-67-I19`](issues/PRO-67-I19-server-note-auto-end-info.md) | 노트 응답이 예고된 자동 종료 예정 일시와 종료 주체·사유를 알려 준다 | heymoa-server | A-2 | I18 | Improvement · High | [APP-1317](https://linear.app/minswon/issue/APP-1317) |
| [`PRO-67-I20`](issues/PRO-67-I20-web-note-pause-banner.md) | 중지 중 노트에 자동 종료 예정이, 자동 종료된 노트에 사유·시각·분석 상태가 보인다 | heymoa-web | A-2 | I19 | Improvement · High | [APP-1319](https://linear.app/minswon/issue/APP-1319) |
| [`PRO-67-I21`](issues/PRO-67-I21-web-mail-landing.md) | 메일 링크로 연 노트가 현재 상태를 맞게 보이고 메일·알림으로 연 것이 계측된다 | heymoa-web | A-1 | I25 | Improvement · High | [APP-1312](https://linear.app/minswon/issue/APP-1312) |
| [`PRO-67-I22`](issues/PRO-67-I22-server-analysis-ready-notification.md) | 분석이 검토 가능해지면 요청자에게 웹 알림이 노트당 한 번 생긴다(자동 종료분 구분 포함) | heymoa-server | B | I07, I16 | Feature · High | [APP-1342](https://linear.app/minswon/issue/APP-1342) |
| [`PRO-67-I23`](issues/PRO-67-I23-web-analysis-ready-row.md) | 알림 목록이 검토 결과 준비를 그리고 결과를 보면 읽음 처리된다 | heymoa-web | B | I09, I22 | Improvement · Medium | [APP-1345](https://linear.app/minswon/issue/APP-1345) |
| [`PRO-67-I24`](issues/PRO-67-I24-server-product-events.md) | 서버 제품 사건 이름·속성이 등록되고 docs 사건 목록이 갱신된다 | heymoa-server | A-1 | 없음 | Improvement · Medium | [APP-1308](https://linear.app/minswon/issue/APP-1308) |
| [`PRO-67-I25`](issues/PRO-67-I25-web-product-events.md) | 메일 유입이 web 사건으로 세어지고 처리방침 개정 항목이 확정된다 | heymoa-web | A-1 | 없음 | Improvement · Medium | [APP-1309](https://linear.app/minswon/issue/APP-1309) |
| [`PRO-67-I26`](issues/PRO-67-I26-web-timeline-hint.md) | 첫 항목이 생기면 탭 아래 한 줄 말풍선이 한 번 뜬다 | heymoa-web | 독립 | 없음 | Improvement · Medium | [APP-1333](https://linear.app/minswon/issue/APP-1333) |
| [`PRO-67-I27`](issues/PRO-67-I27-server-paused-filter.md) | 노트 목록을 중지된 회의만 서버에서 거를 수 있다(선택) | heymoa-server | A-1 | 없음 | Improvement · Low | [APP-1310](https://linear.app/minswon/issue/APP-1310) |
| [`PRO-67-I28`](issues/PRO-67-I28-web-paused-filter.md) | 목록 행·노트 띠의 중지 기간 안내(선택). 목록 필터 없음(2026-10-22 사용자 결정, APP-1347) | heymoa-web | A-1 | I27 | Improvement · Low | [APP-1313](https://linear.app/minswon/issue/APP-1313) |
| [`PRO-67-I29`](issues/PRO-67-I29-server-hint-sources-lists.md) | 채팅·노트 목록·알림·멤버십이 바뀌면 서버가 힌트를 내고 열린 연결의 구독이 다시 계산된다 | heymoa-server | C | I01, I06, I07 | Feature · High | [APP-1343](https://linear.app/minswon/issue/APP-1343) |
| [`PRO-67-I30`](issues/PRO-67-I30-server-auto-end-notice-mail.md) | 자동 종료한 날 리마인더와 같은 사람에게 안내 메일이 한 통 가고, 메일이 실패해도 종료는 그대로다 | heymoa-server | A-2 | I17, I18 | Feature · Medium | [APP-1318](https://linear.app/minswon/issue/APP-1318) |
| [`PRO-67-I31`](issues/PRO-67-I31-server-mail-footer-settings-link.md) | 선택 메일 푸터에 알림 설정 링크가 더해진다 | heymoa-server | B | I10, I11 | Improvement · Low | [APP-1346](https://linear.app/minswon/issue/APP-1346) |
| [`PRO-67-I32`](issues/PRO-67-I32-web-notification-events.md) | 알림 모달·설정의 web 사건이 등록된다 | heymoa-web | B | 없음 | Improvement · Low | [APP-1334](https://linear.app/minswon/issue/APP-1334) |

성격·우선순위는 발행 때 라벨과 우선순위로 쓸 제안값입니다. 초안 제목은 현상으로 썼습니다(사용자 지시). Linear 이슈 제목 규칙(`writing-an-issue`)은 기능·개선을 명사구로 쓰라고 하므로 발행 때 제목 형식을 사용자가 정합니다. 마일스톤 이름은 `A-1 · 중지 회의 리마인더`, `A-2 · 중지 회의 자동 종료`, `B · 알림 개편`, `C · 이벤트 스트림`, `독립 · 타임라인 안내`입니다.

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I01 | 한 인스턴스가 감당할 연결 수·연결당 메모리의 측정 방법, ALB HTTP/2 사용 여부·`api.heymoa.app` 앞 프록시 유무·컨테이너 열린 파일 한도의 읽기 전용 확인 |
| I06 | 기존 알림의 숨겨진 미읽음 수 측정(`migration.md`의 질의 1) |
| I12 | 없음. 이 이슈의 결과(SPF·DMARC 확인, 전달 이벤트 도착)가 I17을 실제로 켜는 활성화 게이트 |
| I15 | 분석 요청자를 어떻게 풀지(PRD 열린 결정) |
| I17 | 사용자당 하루 메일 수·틱당 접수 수는 시험 모드 뒤에 정한다. 메일 언어(PRD 열린 결정). 처리방침 개정(I25)과 수신거부용 서명 키 시크릿 등록(I13) |
| I18 | 리마인더(A-1) 전체 단계 가동과 반응 확인, 노트 안내(I19·I20)·안내 메일(I30)·사후 구제 절차·처리방침 고지, 제품 원칙 예외의 결정 원장 기록(사람) |
| I22 | 분석 완료 알림의 수신자(PRD 열린 결정), 표시용 값의 출처(이벤트에 싣기 또는 분석 쪽 리스너) |
| I25 | 처리방침 개정 초안의 사용자 확인(개정하면 web 병합이 server 배포보다 먼저, 불리한 변경은 30일 전 고지) |

## 정본 반영 (사람이 별도 PR로)

이 프로젝트의 PR은 정본을 고치지 않습니다. `architecture.md`의 「영향과 정본 반영」과 `contract.md`의 배포 순서 절에 체크리스트가 있습니다: ADR-0010을 대체하는 ADR, `architecture/`, `contracts/server-web.md`와 `asyncapi-web-server.yml`, `product` 회의 기록 정의, 제품 원칙 「사람의 확인이 공동 상태 변경보다 앞선다」의 예외를 `product/ledger/decisions.md`에 기록.
