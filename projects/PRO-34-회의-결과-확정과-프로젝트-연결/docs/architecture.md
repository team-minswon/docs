# 아키텍처 변경 제안

- 관련 정본: [`architecture/system-architecture/`](../../../architecture/system-architecture/README.md) · [`architecture/application-architecture/`](../../../architecture/application-architecture/README.md) · [`contracts/server-ai.md`](../../../contracts/server-ai.md)
- 영향받는 서비스: `heymoa-server`, `heymoa-ai`, `heymoa-web`

## 현재 책임

```mermaid
flowchart LR
    WEB["heymoa-web"] -->|"회의 종료"| SERVER["heymoa-server"]
    SERVER -->|"화자 분리 잡"| PYANNOTE["pyannote"]
    SERVER -->|"구형 분석 요청"| AIOLD["heymoa-ai<br/>/internal/v1/analyses"]
    AIOLD -->|"개요 · 결정 · 할 일"| SERVER
    WEB -->|"GET analyses/latest"| SERVER
    SERVER -.->|"요청 경로 없음"| AINEW["heymoa-ai<br/>meeting-analyses · project-analyses"]
```

운영에서 도는 것은 구형 분석과 화자 분리다. 회의 분석과 비교는 heymoa-ai 구현, heymoa-server 의 요청 보관·전송 코드와
콜백 수신이 모두 있지만, 2026-09-11 에 heymoa-server `pro-34` 브랜치를 확인하니 요청을 만드는 코드를 부르는 곳이 테스트뿐이었다.
화자 분리 결과가 도착해도 다음 단계를 부르는 신호가 없다.

## 바뀐 책임

```mermaid
flowchart LR
    PYANNOTE["pyannote"] -->|"화자 분리 결과"| SERVER["heymoa-server<br/>흐름 계기 · 상태 · 원본 보관"]
    SERVER -->|"회의 분석 요청"| AI["heymoa-ai<br/>분석 · 담당/기한 · 충돌"]
    AI -->|"충돌 후보 검색"| AIDB["heymoa-ai DB<br/>승인 지식 색인 · 커뮤니티"]
    AI -->|"결과 콜백"| SERVER
    WEB["heymoa-web<br/>검토 · 확정"] -->|"수정 · 저장"| SERVER
    SERVER -->|"재점검 · 회의 간 연결 요청"| AI
    SERVER -->|"반영 신호"| AI
    SERVER -->|"흐름 상태 · 단계 실패"| WEB
```

heymoa-server 가 흐름을 움직인다. 앞 단계가 끝나면 다음 요청을 보내고, 실패와 시간 초과를 흐름 상태로 보관해 화면에 보인다.
heymoa-ai 는 의미 판단과 파생 데이터를 맡고 흐름 상태를 갖지 않는다. 구형 분석은 새로 만들어지지 않고, 지난 노트의 구형 결과만 읽기 전용으로 남는다 — [`migration.md`](migration.md).

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| 흐름 계기·상태·재요청 | heymoa-server | 앞 단계 결과가 도착하기 전에 다음 단계를 부르지 않는다. 실패는 [`state.md`](state.md)의 상태로 남긴다 |
| 원본·사람 수정·승인 지식 | heymoa-server (`heymoa` DB) | 원본을 덮지 않는다. 사람 수정과 관계 변경은 revision 을 더한다 |
| 담당·기한·충돌·재점검·회의 간 관계의 의미 판단 | heymoa-ai | 서버는 관계 이름의 의미를 해석하는 분기를 두지 않는다 |
| 승인 지식 색인·커뮤니티 | heymoa-ai DB | 서버 원본에서 언제든 다시 만들 수 있어야 하고 정본으로 쓰지 않는다. `heymoa` DB 에 쓰지 않는다 |
| 담당자 표시 | heymoa-server 조회 + heymoa-web | 화자 참조를 현재 화자 이름으로 풀어 보여 준다. 화자를 고쳐도 heymoa-ai 를 다시 부르지 않는다 |
| 검토·확정 화면 | heymoa-web | 화면이 부르는 경로는 계약에 있어야 한다. 관계를 판정하는 호출을 두지 않는다 |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 흐름 계기를 heymoa-ai 에 둔다 | 분석 잡의 상태·재시도·워치독을 heymoa-server 가 갖는다는 기존 경계와 어긋난다 |
| 사용자가 단계마다 요청한다 | 빠뜨린 단계를 알아채기 어렵고 재시도를 사람이 한다 |
| 충돌 후보를 서버 조회로 거른다 | 지금 승인 지식 조회는 ID 순 페이지뿐이고, 표현이 달라도 뜻이 같은 항목을 찾지 못한다 |
| 프로젝트 전체를 입력에 넣는다 (지금 비교 방식) | 프로젝트가 커지면 입력 한도에 걸린다 |
| 커뮤니티를 heymoa-server 에 보관한다 | 파생 데이터가 비즈니스 DB 에 들어가고 테이블·API 가 는다. 원본이 서버에 있어 heymoa-ai 쪽 투영을 다시 만들 수 있다 |
| Leiden 을 `leidenalg`·`igraph` 로 계산한다 | 둘 다 GPL 이다. `graspologic` 본체는 `numpy<2` 로 묶여 heymoa-ai 의 numpy 와 충돌한다. MIT 인 `graspologic-native` 를 쓴다 |

## 영향과 정본 반영

- heymoa-server: 화자 분리 결과 수신 뒤 처리, 회의 분석·비교 요청의 보관·전송(지금 테스트만 부름), 확정 흐름, 흐름 상태 조회, 챗봇 노트 맥락(`GetInternalNoteContextService`), 구형 분석 요청·재시도(`AnalysisJob` 생성·`RetryStaleAnalysisJobsService`) 제거와 구형 결과 조회 유지
- heymoa-ai: 구형 `/internal/v1/analyses` 와 `sections.yml` 제거, 회의 분석 결과 확장, 새 재점검·회의 간 연결 lane, heymoa-ai DB 의 색인·커뮤니티 테이블, 새 네이티브 라이브러리
- heymoa-web: 요약 탭(`components/notes/note-summary.tsx`, 지난 노트는 구형 결과를 읽기 전용으로)과 검토 화면(`components/notes/meeting-review/`)
- 통합 테스트: 지금은 세 서비스를 함께 띄워 회의 분석·비교를 왕복하는 검사가 없고 화자 분리를 흉내 내는 장치도 없다. 새로 만들 통합 테스트 공간에서 검증한다 — [`qa.md`](qa.md)
- [ ] `architecture/system-architecture/` 새 판에 흐름 계기와 heymoa-ai DB 파생 데이터를 반영한다
- [ ] `contracts/server-ai.md` 에 흐름 순서와 반영 신호를 반영한다
- [ ] heymoa-ai 레포의 `docs/design/` 구조 문서를 같은 내용으로 고친다
