# 긴 회의 전사 조회·렌더링·검색 개선

갱신: 2026-10-06

부분 조회 계약 설계·측정 절차를 정리한 뒤, 운영 단독 표본과 로컬 복합 실험을 근거로 웹 가상화·검색 적용을 추가했다. 기존 [프로젝트 마감 범위와 증거](../../docs/qa.md#프로젝트-마감-범위-확정)는 유지하며 이번 웹 적용은 사용자 추가 승인 범위다. 서버 API는 변경하지 않는다.

> 첫 전사 화면의 조회·전송·렌더 비용을 구분하고, 전체 전사의 정확성을 유지할 부분 조회 경계를 검토한다.

- 이슈: [APP-910](https://linear.app/minswon/issue/APP-910)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web
- 계약 변경: 없음. 부분 조회 API는 검토 후 별도 구현 범위로 확정한다.
- 근거 계약·ADR: [계약 owner/source](../../../../contracts/README.md) · [서버 REST 미러](../../../../contracts/specs/openapi3-server.yml) · [전사 이벤트 미러](../../../../contracts/specs/asyncapi-web-server.yml)
- 읽은 문서: docs `docs/pro-55/specs @ 42d736f` · [APP-909](../APP-909/spec.md)

## 문제

일반 웹의 전사 첫 조회는 `GetNoteTranscriptService`가 권한 확인 뒤 세션·오디오 객체·전체 발화·화자·공백을 읽는 경로다. `TranscriptQueryDaoImpl.findAllByNoteId`는 필요한 발화 projection과 개별 화자 지정만 조회하지만 결과 개수 상한은 없다. `DiarizationViewHandler.of`의 MAPPED 결과에도 추가 조회가 있다. DB 작업과 전송량, JSON 처리, 전체 행 DOM 비용은 서로 다른 후보다. 운영 SQL·ALB 단독 표본과 합성 렌더 결과는 확보했으며 요청별 DB/JVM trace와 운영 p95는 아직 확인하지 못했다. 조건·결과·한계는 측정 문서에 둔다.

원시 업체 토큰은 저장 시 `PersistTranscriptSegmentHandler`와 `UtteranceAccumulator` 경로에서 발화로 조립된다. 첫 조회 때 원시 토큰을 다시 조립하는 구조는 아니다. 새 전체 전사 조립 계층의 필요성을 입증한 증거는 없다.

종료 회의의 `NoteArchive`는 마운트 때 최종 발화를 다시 읽고, 화자 처리 중에만 `DIARIZATION_POLL_MS`로 다시 조회한다. 종료 회의에는 노트 소켓이 없어 이 수렴 경로를 제거하면 마지막 전사·화자 결과를 놓칠 수 있다. APP-909의 반복 렌더 개선은 잠정 글자 갱신 비용에 대한 것이고 최초 HTTP 지연 개선을 입증하지 않는다.

## 설계

먼저 [측정·검토 절차](docs/measurement-plan.md)로 서버 응답 대기, 응답 읽기, JSON 처리, DOM commit을 구분한다. 사용자에게 권한이 있는 짧은·긴 회의를 같은 조건에서 비교하며 전사 본문·쿠키·인증 URL을 증거에 저장하지 않는다. 기존 운영 지표의 route 집계는 해당 요청의 DB 비용과 동일시하지 않는다. DB 실행 계획은 권한 있는 비운영 데이터에서 확인하고 운영 쿼리나 부하 시험을 임의로 실행하지 않는다.

부분 조회가 실측으로 필요하면 [부분 조회·수정 수렴 제안](docs/pagination-contract.md)을 구현 검토 입력으로 사용한다. 기존 전체 GET의 opt-in 상한/tuple cursor를 제안하고 원래 전체 응답과 권한은 유지한다. 종료 회의부터 전환하며 진행 회의는 기존 경로를 유지한다. 새 revision writer·주변 조회 endpoint는 최초 범위에 추가하지 않고 인용·전체 작업은 기존 전체 조회로 처리한다. 다음 표는 이 제안이 지켜야 할 경계다.

| 경계 | 검토할 조건 |
| --- | --- |
| 발화 페이지 | 기존 `TranscriptQueryDao.findAfter`의 정렬 축과 복합 커서를 재사용한다. 같은 시작 시각의 발화, 빈 마지막 페이지, 상한과 다음 페이지 판단에서 누락·중복이 없어야 한다. |
| 수정 수렴 | 마지막 커서 이후 추가만 읽어서는 과거 변경을 알 수 없다. 제안은 세대 취소와 전체 replace 재조회로 수렴하며 trigger·실패·다른 사용자 변경 규칙을 계약 문서에 둔다. 단일 snapshot이 필요한 경우 revision 설계를 먼저 한다. |
| 인용 이동 | 받은 페이지 밖 segment도 주변 발화를 읽고 근거 하이라이트·스크롤을 완료할 수 있어야 한다. 없는 근거와 아직 안 받은 근거를 구분한다. |
| 전체 복사·검색 | 현재 화면의 페이지를 전체 전사로 오인하지 않는다. 전체 작업의 완료·실패·취소와 미수신 범위를 명시한다. |
| 실시간·지연 저장 | 세션 재연결과 HTTP 지연 저장 결과를 발화 ID 기준으로 수렴하고 기존 final 교정·화자 재할당을 보존한다. |
| 세션·공백 | `AudioGaps.derive`와 `TranscriptGaps.visible`은 전체 회의 경계를 사용한다. 페이지 일부로 전체 공백을 재계산하지 않는다. 메타데이터 조회 시점과 발화 수정의 일관성을 정한다. |
| 권한·기존 소비자 | 일반 노트 멤버 권한을 유지하고 기존 전체 조회 소비자를 보존한다. 외부 agent의 위임 권한 API를 일반 웹에서 호출하지 않는다. |

관측 결과와 이 경계를 검토한 뒤 계약 문서의 서버 옵션/권한/전체 메타데이터→생성 미러/Orval→종료 웹 소비자와 전체 fallback→운영 비교 순서로 후속 구현 범위를 나눈다. 기존 전체 조회는 종료하지 않는다. 계약 제안은 구현 성공이나 성능 개선의 증거가 아니며 문서만으로 운영 TTFB 개선을 주장하지 않는다.

## 검토한 다른 안

| 대안 | 선택하지 않은 이유 |
| --- | --- |
| 캐시 TTL 증가·화자 폴링 삭제 | 첫 지연 원인을 구분하지 못하며 최종 발화·화자 결과 수렴을 손상할 수 있다. |
| 측정·기능 검증 없이 가상화 도입 | 인용 DOM ref, 가변 높이, 브라우저 검색·선택·복사에 영향을 준다. 반복 렌더는 APP-909에서 별도로 줄였고 남은 DOM 비용부터 측정한다. |
| 서버 전체 전사 미리 조립 계층 | 확정 발화는 이미 저장 시 조립된다. 추가 캐시·무효화 계층의 필요성을 입증하지 않았다. |
| agent API 그대로 재사용 | DAO 정렬·projection은 참고할 수 있지만 권한·메타데이터·웹 수정 수렴 계약이 다르다. |

## 범위 밖

관측 절차·부분 조회 경계 검토와 웹 가상화·로컬 검색을 처리한다. 운영 API·스키마·폴링·TTL을 변경하거나 새 성능 계측 서비스와 운영 부하 시험을 추가하지 않는다. 부분 조회 계약 구현은 결과 검토 후 별도 이슈로 정한다. 앱 온보딩·공개 배포는 APP-913·895 범위다.

## 실패와 되돌리기

측정에서 본문이나 인증정보가 저장되면 해당 증거를 폐기하고 집계 메타데이터로 다시 측정한다. 접근 불가·빈 표본은 느리지 않다는 증거가 아니므로 미확인으로 기록한다. 합성 데이터 결과는 운영 지연으로 확대하지 않는다. 웹 적용은 저장 데이터를 변경하지 않으며, 웹 소비자를 이전 전체 렌더로 되돌릴 수 있다. 이후 부분 조회 전환은 기존 전체 경로를 유지한 상태에서 회귀가 발생하면 웹 소비자를 되돌릴 수 있어야 한다.

## 열린 질문

- [X] SQL·ALB 단독 표본과 동일 합성 데이터의 전체 렌더/가상화 비교로 조회·렌더 비용을 구분했다. [측정 조건과 한계](docs/measurement-plan.md)를 따르며 운영 p95·요청별 DB/JVM trace는 미확인이다.
- [ ] 현재 운영 trace가 발화·화자·오디오 객체 조회를 개별 span으로 구분하는가. 구분 불가면 기존 route 지표로 DB 원인을 단정하지 않는다.
- [ ] opt-in bounded 조회와 기존 전체 replace 수렴의 eventual consistency를 허용할 것인가. 더 강한 snapshot이 필요하면 revision writer 범위가 선행한다.
- [ ] 실제 응답량으로 page 상한과 과거 수정의 허용 표시 지연을 정한다. 코드 설정이 소유하며 미측정 수치를 문서에서 고정하지 않는다.

## 성공 기준

- [X] 민감 본문 없이 재현 가능한 측정 절차·접근 가능 범위와 한계가 기록된다.
- [X] 페이지 경계·과거 수정·인용·전체 작업·세션 공백의 검토 결과와 남은 결정이 각각 확인 가능하다.
- [X] 서버 계약 구현과 웹 전환의 후속 범위·순서·복구 경계가 정해진다. 미측정 원인을 해결했다고 표시하지 않는다.


## 웹 가상화·검색 적용

사용자가 측정·복합 실험 결과를 검토하고 웹 적용 및 dev/main 통합을 승인했다. 서버의 전체 전사 조회와 기존 캐시·종료 후 수렴은 유지하고, 종료된 긴 회의의 표시 DOM만 가상화한다. 짧은 전사는 기존 렌더 경로를 유지한다. 길이 판정은 웹 구현이 소유하며 진행 중 전사와 메뉴바의 실시간 경로는 변경하지 않는다.

전사 상단 도구 모음의 검색 버튼이 입력창·결과 수·이전/다음 이동·닫기를 아래 한 줄로 펼친다. 기존 제품 글꼴·색·컨트롤을 재사용한다. 받은 전체 전사 데이터에서 대소문자를 구분하지 않고 발화 단위로 검색한다. 입력과 검색 이동은 서버 API를 호출하지 않는다. Enter/Shift+Enter는 다음/이전 결과로 이동하며 검색 입력 포커스를 유지한다. 한글 조합 중 Enter는 이동으로 처리하지 않는다. Escape는 검색만 닫고 노트는 유지한다. 빈 결과는 이동 버튼을 비활성화하며 query 재수신 후 결과도 현재 데이터에 맞춰 다시 계산한다.

화자 지정·인용 이동·복사는 기존 전체 데이터를 사용한다. 화면 밖 인용은 행을 생성한 뒤 이동·강조하고, 열린 화자 메뉴와 키보드 포커스의 행은 유지한다. 폭 변경은 가변 높이를 다시 측정하면서 읽던 발화의 상대 위치를 복원한다. 상단 도구 모음의 높이도 목록 좌표에 반영한다. 사용자 결정으로 긴 전사는 가상화 보기 하나로 통일하며 전체 텍스트 보기·빠르게 보기 전환 버튼을 제공하지 않는다. 화면 밖 발화의 브라우저 기본 검색과 여러 화면에 걸친 드래그 선택은 지원 범위에서 제외한다. 전체 전사 검색은 앱 내부 검색, 전체 텍스트 가져오기는 복사 기능을 사용한다.

서버 페이지 API·저장 조립 캐시·DB 인덱스 변경은 이번 구현에 포함하지 않는다. [측정·복합 검증 결과](docs/measurement-plan.md)의 관측 조건과 제한을 적용하며 기존 부분 조회 제안은 향후 필요할 때 사용할 검토 자료로 유지한다. 웹만 되돌리면 기존 전체 렌더로 복구할 수 있다. 실제 Electron·Safari·스크린리더 검증을 Chromium/MSW 결과로 대신 주장하지 않는다.

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-910/긴-회의-전사-조회렌더링검색-개선)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

일반 웹 전사 API는 전체 발화와 세션·오디오 공백·화자 정보를 매번 조회합니다. 기존 증분 API와 외부 에이전트의 복합 커서 페이지 구현은 있지만 일반 웹의 첫 화면 부분 조회·교정 수렴 계약은 없습니다. 운영 SQL·ALB 단독 표본과 합성 전사 렌더 비교를 확보했습니다. 요청별 DB/JVM trace와 운영 p95는 미확인이며 단독 표본을 전체 운영 성능으로 일반화하지 않습니다.

## 하는 것

- [X] 민감 본문 없이 SQL·ALB 단독 표본과 동일 합성 데이터의 렌더 비교를 기록합니다. 요청별 DB/JVM trace와 운영 p95는 미확인으로 남깁니다.
- [X] 일반 웹용 페이지 상한·복합 커서·다음 페이지·수정 revision 또는 수렴 규칙을 설계합니다.
- [X] 인용 대상 주변 조회·전체 복사·검색·화자 지정 변경·실시간 추가·지연 저장·세션/전사 공백의 조회 경계를 정합니다.
- [X] 기존 agent cursor DAO·projection·인덱스와 권한 검증을 재사용할 범위를 검토합니다.

## 안 하는 것

* 설계·관측과 승인된 웹 가상화·로컬 검색을 처리하며 운영 API를 변경하지 않습니다.
* 외부 에이전트 API의 위임 권한 경로를 일반 웹 API로 전용하지 않습니다.
* 이미 저장 시 서버에서 조립되는 확정 발화 위에 새 전체 전사 조립 계층을 만들지 않습니다.

## 완료 기준

- [X] 운영 실측 가능 범위와 접근 제약이 기록되고, 재현 가능한 비용 측정 절차가 있습니다.
- [X] 페이지별 발화 누락·중복, 교정·재할당 수렴, 인용 점프·전체 작업·공백 정확성 계약이 docs에서 검토 가능합니다.
- [X] 서버 계약 구현과 웹 전환의 후속 범위·선후 관계가 정해집니다.
- 선행: 없음
- 후속: 없음

## 마감 범위 확정 · 2026-10-06

사용자가 Windows 실기기 검증 취소와 완료한 작업을 기준으로 프로젝트 마감을 요청했습니다. 이 이슈는 부분 조회 커서·수정 수렴·인용·전체 작업·공백 계약 설계, 운영 비용 측정 절차와 후속 구현 순서 정리를 완료 범위로 닫습니다. 미실행 실기기 수용·미측정 성능은 통과로 표시하지 않고 이번 마감 범위에서 제외합니다. Windows 실기기 검증은 취소합니다. 별도 QA 이슈는 만들지 않습니다.

[확정 범위와 증거](<https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EB%A7%88%EA%B0%90-%EB%B2%94%EC%9C%84-%ED%99%95%EC%A0%95>) · docs main `3a276cfdc69397268074330302d7fdaff7cea2aa`.

## 웹 적용 범위

- [X] 종료된 긴 전사를 가상화하고 전체 조회·캐시·복사 동작을 유지합니다.
- [X] 웹에서 받은 전체 전사를 검색하며 검색 입력·결과 이동은 서버 요청을 만들지 않습니다.
- [X] 검색 도구를 전사 상단에 배치하고 입력 포커스·모바일 폭·이전/다음·검색 닫기를 검증합니다.
- [X] 인용·화자 지정·전체 복사·앱 내부 검색·폭 전환·지연 재조회 조합을 검증합니다.
- [X] 전체 검사와 로컬 리뷰 후 dev에 squash 통합하고 main을 fast-forward합니다.

서버 API·페이지 조회·저장 데이터와 실시간 전사/메뉴바는 변경하지 않습니다. 설계·측정 완료 범위는 유지하며 이번 웹 구현은 사용자가 추가 승인한 범위입니다.

설계: docs `projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-910/spec.md`

## 전사 단일 보기 · 2026-10-06

사용자 결정으로 전체 텍스트 보기·빠르게 보기 전환을 제거했습니다. 긴 전사는 가상화 보기로 통일하며 앱 내부 검색과 전체 복사를 유지합니다. 브라우저 기본 검색과 여러 화면에 걸친 드래그 선택은 지원 범위에서 제외합니다. side/full 폭 변경 시 읽던 위치를 보존합니다.
```

### Linear 댓글 원문

#### 댓글 00f4f633-92f7-4dde-9850-5be38edacbdb

```json
{
  "id": "00f4f633-92f7-4dde-9850-5be38edacbdb",
  "attachments": [],
  "createdAt": "2026-10-06T04:06:45.785Z",
  "updatedAt": "2026-10-06T04:06:45.756Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
전사 단일 보기 후속 작업을 완료했습니다.

① 구현: 전체 텍스트 보기·빠르게 보기 버튼과 전환 상태를 제거했습니다. 긴 전사는 기본 가상화를 사용하며 앱 내부 검색·전체 복사·화자 지정·인용 이동·side/full 읽기 위치 보존을 유지합니다.

② 검증: Node 24 단위 테스트 157파일 2,090개, Chromium E2E 90개, 8,114발화 production MSW 복합 검증 23개, 화면 밖 발화를 대상으로 한 화자 지정 E2E 2개가 통과했습니다. typecheck·일반 production build·MSW production build·diff check도 통과했습니다. lint 오류 0개, 기존 React Compiler/TanStack Virtual 호환성 경고 1개입니다. 실제 Electron·Safari·스크린리더 검증은 포함하지 않습니다. 브라우저 기본 검색과 여러 화면에 걸친 드래그 선택은 사용자 결정으로 지원 범위에서 제외합니다.

③ 문서: docs main `a1500e5`에 APP-910 spec과 측정·검증 기록을 갱신했습니다. 이전 성능 수치는 `a969fba` 독립 측정임을 유지했습니다.

④ 리뷰: 이번 변경의 CLI codex review 1회차에서 재현 가능한 결함이 발견되지 않았습니다.

⑤ 통합·배포: 로컬에서 dev squash merge 후 main fast-forward, 두 브랜치 모두 `c379852aca7191a6b33c857822367de4975a34c0` push를 확인했습니다. Git 연동 Vercel dev 및 main 운영 배포 모두 Ready, 운영 alias heymoa.app/www.heymoa.app를 확인했습니다. 원격 PR·원격 작업 브랜치를 만들지 않았으며 로컬 작업 worktree와 feature 브랜치를 정리했습니다.
```

#### 댓글 fe05fb0e-f2a0-4a83-b28f-0cf66cf54e98

```json
{
  "id": "fe05fb0e-f2a0-4a83-b28f-0cf66cf54e98",
  "attachments": [],
  "createdAt": "2026-10-06T03:59:39.462Z",
  "updatedAt": "2026-10-06T03:59:39.447Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
사용자 결정으로 전사 보기 모드 전환을 제거합니다. 종료된 긴 전사는 기본 가상화로 통일하고 웹 내부 검색·전체 복사는 유지합니다. 브라우저 기본 검색과 여러 화면에 걸친 드래그 선택은 지원 범위에서 제외하며 spec·복합 검증을 현재 동작에 맞춥니다. 기존 폭 변경 앵커 복원은 유지합니다.
```

#### 댓글 d36a2771-9976-4540-84c6-fec80fec2364

```json
{
  "id": "d36a2771-9976-4540-84c6-fec80fec2364",
  "attachments": [],
  "createdAt": "2026-10-06T02:52:30.474Z",
  "updatedAt": "2026-10-06T02:52:30.436Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
사용자 요청으로 운영 반영 코드 `a969fba`의 성능을 동일 조건으로 다시 비교했습니다. 동일 합성 8,114발화·3세션, Chromium 1440×1000, production MSW build에서 가상화 비활성/활성 각각 3회입니다.

JSON 파싱 후 DOM 삽입 감지 중앙값: 1,604.1ms → 19.5ms (약 82.3배). 두 requestAnimationFrame까지의 중앙값: 2,616.2ms → 35.6ms (약 73.5배, 시간 98.6% 감소). 두 프레임 표본 범위는 전체 렌더 2,557–2,678ms, 가상화 33–51ms이며 최초 발화 DOM 행은 8,114 → 18입니다.

이는 전사 응답을 받은 뒤의 초기 표시 구간입니다. 서버 대기·다운로드·초기 JS·MSW 생성·전체 페이지 로딩·side/full 전환 시간·GPU 표시 완료·운영 INP를 측정하거나 개선했다고 주장하지 않습니다. 파싱·전체 데이터 조회는 유지됩니다.

조건과 원시 표본·비교 결과를 docs main `2b1711c`의 APP-910/docs/measurement-plan.md에 반영했습니다. 코드/배포 변경은 없고 Linear Done 상태를 유지합니다.
```

#### 댓글 2df1ae93-f317-49ad-a439-239288b91063

```json
{
  "id": "2df1ae93-f317-49ad-a439-239288b91063",
  "attachments": [],
  "createdAt": "2026-10-06T02:44:57.087Z",
  "updatedAt": "2026-10-06T02:44:57.045Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
반영: web dev/main `a969fba744208499ad7f81720fdb19ea6746e277` (로컬 squash 후 main fast-forward) · docs main `e0c6851dc2b862de7dafe8d94c876a28f04381de`

**된 것**
- 종료된 긴 전사의 DOM을 가상화하고 전체 조회·캐시·복사를 유지합니다. 전사 상단에서 펼치는 웹 로컬 검색은 받은 전체 데이터를 사용하며 서버 API 추가 요청 없이 결과로 이동합니다.
- 인용·화자 지정·전체 텍스트 모드·폭 전환·지연 재조회·빠른 스크롤·모바일 폭·검색 키보드 동작의 합성 MSW 복합 24개를 통과했습니다. 화면보다 긴 발화의 내부 위치, 목록 시작 좌표, 폭 변경 앵커, 도구 버튼의 Enter 활성화를 리뷰에서 찾아 수정했습니다.
- Node 24로 고정한 단위 157파일 2,090개, typecheck, 일반 production build, Chromium E2E 90개가 통과했습니다. lint 오류 0개·현재 비활성 React Compiler의 TanStack Virtual 호환성 경고 1개입니다. 로컬 코드 리뷰 4회차에 추가 수정 필요 결함은 없었습니다. 리뷰 자체는 읽기 전용 코드 검사이며 테스트 실행 근거는 별도 검사 결과입니다.
- Vercel dev 미리보기와 main 운영 배포 모두 동일 SHA의 Ready를 확인했습니다. 운영 별칭은 heymoa.app·www.heymoa.app입니다. feature 원격 브랜치·PR은 만들지 않았으며 로컬 실험 worktree/feature 브랜치를 정리했습니다.

**안 된 것**
- 실제 Electron·Safari·스크린리더·브라우저 기본 검색창 자체의 실기기 검증과 운영 p95/요청별 DB·JVM trace는 이번 검증에 포함하지 않았습니다. Windows 실기기 검증 취소 결정은 유지합니다. 전체 텍스트 모드는 전체 DOM 비용이 남습니다.

**설계와 달라진 것**
- 기존 부분 조회 계약 제안은 유지하되, 이번 적용에서는 서버 페이지 API·저장 조립 캐시·DB 인덱스를 추가하지 않습니다. 전사 전체 데이터는 유지하고 웹 표시 DOM과 검색만 개선합니다. 확정 동작과 검증 조건은 APP-910 spec·measurement-plan에 반영했습니다.
```

#### 댓글 7885874e-7f40-4d50-b968-c2a989aca195

```json
{
  "id": "7885874e-7f40-4d50-b968-c2a989aca195",
  "attachments": [],
  "createdAt": "2026-10-06T02:39:44.972Z",
  "updatedAt": "2026-10-06T02:39:44.865Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
추가 리뷰에서 검색 컨테이너의 Enter 단축키가 이전 결과·닫기 버튼의 기본 키보드 활성화를 막는 문제를 확인했습니다. Enter 처리를 검색 입력에만 제한하고, 두 버튼을 Enter로 실행하는 회귀 검증을 추가했습니다. 마감 전 전체 검사와 리뷰를 다시 확인합니다.
```

#### 댓글 5a580bff-75be-41b1-9f91-dae311a9e432

```json
{
  "id": "5a580bff-75be-41b1-9f91-dae311a9e432",
  "attachments": [],
  "createdAt": "2026-10-06T02:34:37.069Z",
  "updatedAt": "2026-10-06T02:34:37.053Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
추가 코드 리뷰에서 상단 도구 모음 높이를 제외한 가상 목록 좌표와 폭 변경 시 높이 캐시 초기화로 인한 읽기 위치 이동을 확인했습니다. 실제 목록 시작 위치(scrollMargin)를 반영하고, 폭 변경에도 발화 앵커를 복원하도록 보완했습니다. 마지막 행 전체 노출·검색 도구 모음 확장·멀리 스크롤한 뒤 side/full 위치 보존을 회귀 검증에 추가하여 확인 중입니다.
```

#### 댓글 e0594359-e0f9-48a6-876a-5977e33a2869

```json
{
  "id": "e0594359-e0f9-48a6-876a-5977e33a2869",
  "attachments": [],
  "createdAt": "2026-10-06T02:25:35.729Z",
  "updatedAt": "2026-10-06T02:25:35.704Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
최종 로컬 리뷰 1회차에서 화면보다 긴 발화의 중간을 읽다가 보기 모드를 전환하면 앵커가 없어지는 P2를 확인했습니다. 화면과 교차하는 발화의 ID와 발화 내부 상대 위치를 함께 보존하도록 수정했습니다. 화면보다 긴 합성 발화의 중간에서 두 모드 전환을 검사하는 실행 회귀를 추가하고 재검증합니다. 원격 PR은 만들지 않습니다.
```

#### 댓글 b7efabe7-9cb0-496f-ab8f-429126a86234

```json
{
  "id": "b7efabe7-9cb0-496f-ab8f-429126a86234",
  "attachments": [],
  "createdAt": "2026-10-06T02:19:06.836Z",
  "updatedAt": "2026-10-06T02:19:06.729Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
사용자가 실험 결과의 웹 적용과 dev/main 통합을 승인하셨습니다. 기존 설계·측정 완료에 웹 가상화·로컬 검색 범위를 추가하고 진행 중으로 전환했습니다. 서버 변경 없이 기존 전사 데이터와 캐시를 사용합니다. 검색은 전사 상단 도구 모음에서 펼치며 입력 포커스와 좁은 화면을 검증한 후 로컬 squash/FF로 반영합니다.
```

#### 댓글 82a4e61a-da04-43a8-b74c-606c6e5711a3

```json
{
  "id": "82a4e61a-da04-43a8-b74c-606c6e5711a3",
  "attachments": [],
  "createdAt": "2026-10-06T02:12:35.687Z",
  "updatedAt": "2026-10-06T02:12:35.598Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
긴 전사 가상화 로컬 실험을 완료했습니다. 운영 변경·배포 없이 dev `6a4d89d`에서 독립 `experiment/transcript-virtual` worktree로 진행했습니다.

- MSW 합성 8,114행·3세션·공백·가변 길이·화자 지정 상태. 운영 원문/토큰은 복제하지 않았습니다.
- 같은 fixture의 production build + Chromium, 각 3회: JSON 이후 DOM 삽입/두 프레임까지 전체 렌더 1,531–1,622ms / 2,529–2,621ms → 가상화 16–20ms / 50–70ms. 전사 DOM 8,114→18행, 전체 DOM 97,250→1,313개. HTTP/초기 JS와 운영 기기 INP는 측정 밖입니다.
- 인용 이동·side/full·전체 복사·화자 지정/해제/덮어쓰기 취소·메뉴 열린 상태 스크롤·패널 이동·검색/선택·지연 재조회·빠른 스크롤 조합·390/768/1440px 등 복합 19개 통과, runtime error 0건.
- 기존 브라우저 61개 중 59개 일괄 통과, 화면 밖 행 동시 비교 2개는 전체 텍스트 모드로 보완해 별도 통과. 해당 큰 fixture의 전체 DOM 기능 검사만 60초 허용(덮어쓰기 복합 테스트 전체 36.5초). 집중 단위 199개, typecheck/build/diff check 통과. lint는 오류 0개·Compiler 경고 1개.

가상화에서는 화면 밖 브라우저 검색·긴 드래그 선택이 제한되므로 전체 텍스트 모드를 실험했습니다. 이 모드의 전체 렌더 비용은 남습니다. `window.find()` 검색 가능성과 검색된 행 방문 후 보기 전환을 검사했으며 브라우저 기본 검색창 자체, Safari/스크린리더/실제 Electron·Windows는 미검증입니다.

실험 기록: 로컬 worktree의 `EXPERIMENT.md`, docs worktree의 `projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-910/docs/measurement-plan.md`에 조건·결과·한계를 추가했습니다. docs 변경도 아직 로컬이며 commit/push하지 않았습니다. web 원격 PR/브랜치/push/운영 통합은 하지 않았습니다. 기존 완료 범위와 분리된 실험이므로 APP-910 Done 및 PRO-55 Completed는 유지합니다.
```

#### 댓글 f73e5603-13d4-4580-8d96-ef6afb320188

```json
{
  "id": "f73e5603-13d4-4580-8d96-ef6afb320188",
  "attachments": [],
  "createdAt": "2026-10-06T01:36:21.358Z",
  "updatedAt": "2026-10-06T01:36:21.336Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
추가로 전사 최초 렌더를 실제 시간으로 재현했습니다. 웹6a4d89d와 동일한 로컬 production build/Chromium headless1440×1000, 각3회. 운영 원문 없이 짧은 합성 문장·운영에서 본 행 구조 비율을 적용했습니다.

JSON 파싱 완료→전체 전사 DOM 삽입 감지 / 그 뒤 두번째 rAF까지(앞 기준부터 누적):
-200행:47–48ms /80–98ms
-1000행:204–226ms /335–359ms
-8114행:1517–1592ms /2402–2509ms
JSON파싱8114행은 약2ms였습니다.

운영 노트 자체의 프로파일이나 INP가 아닙니다. 합성DOM89085 vs운영87506, 문장/이름/주변UI차이있음. 마지막지표는레이아웃·프레임대기를포함하며순수React render/GPU완료가아닙니다. 메타준비후응답을해제해서 서버·다운로드·초기JS/하이드레이션은제외했습니다.

전체행 렌더부담의재현근거가확보되어, 전체데이터수신은유지하면서화면에만드는행을제한하는후보를먼저검토할수있습니다. 인용/동적높이/선택/검색/복사검증은필요합니다. 제품코드·운영배포는바꾸지않았습니다. docs main b6dd326의 측정문서에방법·결과·한계를기록했습니다. Done/Completed유지.
```

#### 댓글 2437e31d-16a9-4a99-8d6d-08030d3bd521

```json
{
  "id": "2437e31d-16a9-4a99-8d6d-08030d3bd521",
  "attachments": [],
  "createdAt": "2026-10-06T01:27:07.394Z",
  "updatedAt": "2026-10-06T01:27:07.367Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
웹 외 서버·ECS·ALB·Electron 경로까지 추가 조사했습니다. 웹만 원인이라고 단정하지 않습니다.

- 실제 운영 ALB 최근30분 전사 GET6건 모두200, target_processing95–129ms, sent_bytes1,324,862–1,324,871B(헤더+본문). 이는 서버 응답 헤더가 준비되는 시간이며 본문 다운로드 완료/DB시간이 아닙니다. DB27ms 표본과 같은 요청이 아니므로 빼기로 JVM비용을 산출하지 않습니다.
- ECS2태스크 각1vCPU/4GB. CPU1.43–2.60%,메모리26.32–26.39%(300sAverage6표본)이며 해당시간창자원포화 근거없음. 권한검사는note/project PK와workspace membership. 매전사요청OAuth호출 및 행별DB N+1 없음. JDBC·오디오/gap·화자통계·DTO/JSON 각단계 비용은 trace미확보입니다. 실제 응답압축은미확인입니다.
- 운영 Chrome에서 지정노트8114전사행/87506DOM요소를 실제확인. 원문수집없이 개수만읽었고 조사탭닫음. 최초 commit시간측정은아닙니다.
- Electron은운영web을loadURL하며 자체전사API/sidefull재조회 없음. 메뉴바는최근120명제/8인용 snapshot IPC를사용, 네트워크직접조회없음. 캡처별도hiddenwindow/AudioWorklet. 웹renderer긴동기작업이PCM ACK를늦출가능성은있지만실발생미측정. 비활성snapshot계산/숨겨진popup반복IPC는P3최적화후보이며현재지연의원인이라고단정하지않아코드변경하지않았습니다.
- 우선순위: 실제긴노트의초기JSON/commit/레이아웃계측→응답Content-Encoding확인→필요하면bounded cursor계약. 추가인덱스/사전조립저장/추정최적화는하지않았습니다.

[측정 문서](https://github.com/team-minswon/docs/blob/main/projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-910/docs/measurement-plan.md) docs main6029f98에표본/측정범위/미확인을갱신했습니다. DB·코드·운영설정·사용자녹음은변경하지않았고 기존Done/프로젝트Completed를유지합니다.
```

#### 댓글 f55569ff-3236-4604-93be-3ecb4a4a0344

```json
{
  "id": "f55569ff-3236-4604-93be-3ecb4a4a0344",
  "attachments": [],
  "createdAt": "2026-10-06T01:21:37.771Z",
  "updatedAt": "2026-10-06T01:21:37.718Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
사용자 요청에 따라 AWS SSO로 운영 RDS의 지정 긴 회의를 읽기 전용 조사했습니다. DB/DDL/배포 변경 없이 본인 생성 터널 종료까지 완료했습니다.

- PostgreSQL18.4/db.t4g.small/gp3/MultiAZ. 전사8,114행(전체52,721행의15.4%),3세션,본문139,900bytes. 본문 길이 평균7.42자/중앙값2자,구간 중앙값60ms로 행이 잘게 나뉩니다.
- 공개 전사 DAO는 필요한8개 컬럼의 projection이며 tokens JSONB는 선택하지 않습니다. 저장 tokens 약5.32MB는 public 조회/응답에 포함되지 않습니다. 화자 projection도 raw_result/전사 tokens를 읽지 않습니다.
- note 범위 EXPLAIN ANALYZE warm-cache1회: 전체전사27.460ms,라벨전사17.724ms,오디오1.939ms,turn1.293ms. 전사 정렬은 메모리993KB,임시디스크/shared read0. 기존 note_id/started_at_ms/sequence 복합 인덱스 및 segment assignment unique가 있습니다. 전체SeqScan선택만으로 인덱스 추가를 정당화하지 않습니다.
- LIMIT200 비교 SQL0.423ms. 현재 public after 경로는 limit=null로 뒤쪽 전체를 읽으므로 운영200행페이징이 적용됐다는 뜻이 아닙니다. 행별 DB N+1은 확인되지 않았습니다.
- 09:47~10:17KST CloudWatch300초Average6표본:CPU평균5.82%,credit576,여유메모리최소494MiB,ReadLatency최대2ms. 이 시간창에서 DB자원포화 증거는 없었습니다.
- 사용자 제공 전사 Network 단일 표본:총265.28ms,응답대기145.61ms,다운로드118.84ms.3.57초는 요청 시작 좌표이며 소요 시간이 아닙니다. 실제 wire bytes·HTTP p95·JVM 조립·JSON/DOM비용은 아직 미측정입니다.
- 전환 렌더 병목은 별도 APP-908에서 수정해 dev/main6a4d89d 및 운영 READY 반영했습니다. 초기 조회의 후속 판단은 HTTP/서버조립/브라우저비용을 분리하고, 필요 시 기존 cursor로 bounded 조회와 화자 정정·인용·전체복사 수렴을 함께 설계하는 순서입니다.

[측정 절차·증거](https://github.com/team-minswon/docs/blob/main/projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-910/docs/measurement-plan.md)에 익명화된 표본과 한계를 기록했습니다(docs main555ca8e). APP-910 Done·프로젝트 Completed 유지합니다.
```

#### 댓글 01ba39d3-fb0b-40ca-88df-68a5dcfeb7db

```json
{
  "id": "01ba39d3-fb0b-40ca-88df-68a5dcfeb7db",
  "attachments": [],
  "createdAt": "2026-10-05T22:44:55.371Z",
  "updatedAt": "2026-10-05T22:44:55.333Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
반영: web dev/main `2e14edb`, 공개 native source `497c8d9`, [docs main 마감 기록](https://github.com/team-minswon/docs/commit/3a276cfdc69397268074330302d7fdaff7cea2aa)

**된 것**
- 부분 조회 커서·수정 수렴·인용·전체 작업·공백 계약 설계, 운영 비용 측정 절차와 후속 구현 순서 정리를 완료했습니다. 실제 실행 범위와 기존 검증 근거는 [QA](https://github.com/team-minswon/docs/blob/3a276cfdc69397268074330302d7fdaff7cea2aa/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md)에 연결했습니다.

**안 된 것**
- 미실행 실기기 수용 및 미측정 성능은 이번 완료 범위에서 제외했습니다. Windows 실기기 검증은 사용자 요청으로 취소했습니다. 미검증을 성공으로 표시하지 않았습니다.

**설계와 달라진 것**
- 2026-10-06 사용자 요청에 따라 전체 OS 수용 대신 완료한 구현·배포·설계·검증을 기준으로 마감했습니다. 이 기준으로 Done 처리했습니다.
```

#### 댓글 d75b25e4-353a-4d72-b8ce-1fa58f7fa315

```json
{
  "id": "d75b25e4-353a-4d72-b8ce-1fa58f7fa315",
  "attachments": [],
  "createdAt": "2026-10-05T16:48:36.882Z",
  "updatedAt": "2026-10-05T16:48:36.849Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
설계 및 관측 절차·접근 제약·후속 순서는 docs PR170에 반영해 체크했습니다. 기존 tuple DAO/인덱스를 재사용하고, metadata는 전체 좌표를 유지하며, 구 서버/인용/전체복사/검색은 기존 전체 조회로 대체하는 설계입니다. 적대적 검토에서 불필요한 완료회의 전체 polling을 제거했습니다.
실제 운영 TTFB/p95/DB span·응답크기 관측은 아직 미실행입니다. 설계 완료와 실제 병목 확인을 구분해 이 항목은 미체크/In Progress로 유지합니다. https://github.com/team-minswon/docs/pull/170
```

#### 댓글 395c606c-71ea-4d15-bbe9-da37f15190b1

```json
{
  "id": "395c606c-71ea-4d15-bbe9-da37f15190b1",
  "attachments": [],
  "createdAt": "2026-10-05T16:28:01.966Z",
  "updatedAt": "2026-10-05T16:28:01.928Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
부분 조회 계약 검토를 docs/pro-55/specs에 보완했습니다: 종료 회의의 opt-in limit/복합 cursor, 기존 전체 조회 호환 fallback, 같은 ms 경계·빈 마지막 page·지연 저장, 화자 지정 삭제의 전체 replace 수렴, 페이지/전체 조회 세대 경합, 인용·전체 복사/검색·공백·권한 경계를 명시했습니다. 적대적 리뷰에서 불필요한 완료 회의 전체 폴링을 지적해 최초안에서 제외했습니다. 구서버의 pagination 없는 전체 응답과 전체 재조회 A/B 역전도 반영했습니다.

서버 옵션→계약/Orval→웹 종료 회의 소비자→운영 비교의 선후 범위가 기록됐습니다. 합의 전 운영 API를 바꾸지 않았습니다. 실제 운영 TTFB/p95/DB span은 현재 Grafana 도구·표본 부재로 미측정이므로 관측 체크와 상태는 In Progress입니다. side/full 전환 자체의 중복 조회는 코드와 24개 집중 회귀에서 해결된 것으로 확인했으며, 그 증거를 최초 전사 HTTP 성능으로 확대하지 않습니다.
```

#### 댓글 8b4a773c-b5e9-4571-9544-c74186daf9a5

```json
{
  "id": "8b4a773c-b5e9-4571-9544-c74186daf9a5",
  "attachments": [],
  "createdAt": "2026-10-05T16:04:59.827Z",
  "updatedAt": "2026-10-05T16:04:59.798Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
전사 조회·사이드/전체 화면 전환을 최신 웹 source `497c8d9`와 대조했습니다. NoteView는 History API로 URL 상태를 바꾸고 NoteRouteSurface는 같은 포털·본문을 유지합니다. 전사 query key는 noteId만 포함하며 view 전환 자체가 전체 조회를 새로 시작하지 않습니다. 실제 React Query 구독을 쓰는 기존 side→full→side 회귀에서 read 한 번·동일 DOM·스크롤 유지가 확인됐고, note-view/route-surface/transcript-rendering 집중 24개가 모두 통과했습니다.

서버 MAPPED 화자 표시도 projection을 일괄 조회한 뒤 묶으며 화자별 DB N+1은 이 경로에 없습니다. 종료 직후 최종 조회·화자 처리 중 폴링·진행 회의 재조회는 수렴 의도가 있어 임의로 제거하지 않았습니다. 이번 조사에서 새 성능 결함은 확인하지 못해 API·TTL·폴링 변경을 추가하지 않았습니다.

관측 spec과 최소 측정 절차는 docs `docs/app-910/request-audit-plan @ 598b2be`의 `projects/PRO-55-데스크톱-회의-사운드-캡처/spec/APP-910/`에 기록했고 화면 전환 검증을 후속 로컬 checkpoint에 보완했습니다. 인증된 운영 전사 HTTP 표본·DB trace·p95는 아직 확보하지 못했습니다. 현재 세션에 호출 가능한 Grafana 조회 도구가 없다는 제약을 기록했으며 기존 refresh 로그를 전사 속도 근거로 쓰지 않았습니다. 최초 조회/JSON/DOM/DB 비용과 수정 수렴 계약이 아직 미확정이므로 In Progress를 유지합니다. 원격 웹 PR·작업 브랜치 push나 운영 API 변경은 수행하지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-910",
  "uuid": "978f1647-a3d4-45fb-b162-06182f5f0120",
  "title": "긴 회의 전사 조회·렌더링·검색 개선",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-910/긴-회의-전사-조회렌더링검색-개선",
  "gitBranchName": "feature/app-910-긴-회의-전사-조회렌더링검색-개선",
  "createdAt": "2026-10-05T15:03:02.273Z",
  "updatedAt": "2026-10-06T04:06:47.369Z",
  "archivedAt": null,
  "completedAt": "2026-10-06T02:44:55.801Z",
  "startedAt": "2026-10-05T15:51:19.966Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "6d67a834-d4e3-48c3-9772-b17457efed3c",
      "title": "실제 검증 결과와 남은 완료 조건",
      "subtitle": "",
      "url": "https://github.com/team-minswon/docs/blob/09050cf43d32f018cdd26f4c13b0e770d0507ce7/projects/PRO-55-%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%ED%9A%8C%EC%9D%98-%EC%82%AC%EC%9A%B4%EB%93%9C-%EC%BA%A1%EC%B2%98/docs/qa.md#%EC%8B%A4%EC%A0%9C-%EC%82%AC%EC%9A%A9-%EA%B2%80%EC%A6%9D%EA%B3%BC-%EB%82%A8%EC%9D%80-%EB%A7%88%EA%B0%90-%EC%A1%B0%EA%B1%B4"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-05T15:03:02.273Z",
      "endedAt": "2026-10-05T15:51:19.975Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-05T15:51:19.975Z",
      "endedAt": "2026-10-05T22:44:54.048Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-05T22:44:54.048Z",
      "endedAt": "2026-10-06T02:19:05.572Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T02:19:05.572Z",
      "endedAt": "2026-10-06T02:44:55.801Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T02:44:55.801Z",
      "endedAt": "2026-10-06T03:59:38.445Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-06T03:59:38.445Z",
      "endedAt": "2026-10-06T04:06:47.365Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-06T04:06:47.365Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
