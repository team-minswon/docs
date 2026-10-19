# APP-973 — core 이동 0 — realtime 이 쓰는 커널

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-973/core-이동-0-realtime-이-쓰는-커널)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

api↔realtime 컴파일 차단(PRD 핵심 기준)은 realtime 이 실제로 import 하는 코드가 공용 계층에 있으면 성립한다. realtime 소속 후보(전사 STOMP·스트림 런타임·Soniox·ECS 클라이언트·리스·드레인 스케줄러·노트 토픽)의 import 폐포는 노트·전사·워크스페이스 멤버십·공통 타입 안에서 닫히고, 공용 쪽 파일이 폐포 밖으로 나가는 후방 의존(노트 접근 확인→프로젝트, 전사 지표→프로젝트, 전사→분석 예외)은 <issue id="ba779cfd-10b1-4e08-a701-bc60ae950e6d" href="https://linear.app/minswon/issue/APP-981/공용-타입의-소속-정리-예외-열거형-값-객체-설정-타입">APP-981</issue>·<issue id="b1a2afe7-639d-44ce-a8fa-335fe41042a4" href="https://linear.app/minswon/issue/APP-994/노트-접근-확인의-프로젝트-의존-끊기-프로젝트-조회-포트">APP-994</issue>·<issue id="d4dc7a19-8fd7-44ae-9c5a-e10052c6aa9e" href="https://linear.app/minswon/issue/APP-943/노트전사의-후방-의존-해소-삭제-기여자-오디오-저장소-트래픽-분류">APP-943</issue> 가 끊는다. 그래서 도메인 전체를 옮기는 <issue id="077f66c4-1f78-43c0-822d-2e2fafc2da0c" href="https://linear.app/minswon/issue/APP-951/공용-계층-이동-1-workspace-user-outbox-notification-auth-integration">APP-951</issue>\~<issue id="e047f677-7e03-4f14-8d78-a7b45906750b" href="https://linear.app/minswon/issue/APP-963/공용-계층-이동-3-analysis-project-agentchat-agentcontext-agentdelegation">APP-963</issue> 을 기다리지 않고, 이 폐포에서 realtime 소속을 뺀 파일(<issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 커널 목록)만 먼저 공용 계층으로 옮겨 realtime 이동(<issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>·<issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue>)의 선행으로 삼는다. realtime 에서만 쓰는 스트림 내부 클래스는 공용 계층으로 내리지 않고 realtime 이동에서 함께 옮긴다. 폐포 밖 파일은 <issue id="077f66c4-1f78-43c0-822d-2e2fafc2da0c" href="https://linear.app/minswon/issue/APP-951/공용-계층-이동-1-workspace-user-outbox-notification-auth-integration">APP-951</issue>\~<issue id="e047f677-7e03-4f14-8d78-a7b45906750b" href="https://linear.app/minswon/issue/APP-963/공용-계층-이동-3-analysis-project-agentchat-agentcontext-agentdelegation">APP-963</issue> 이 같은 방식으로 이어서 옮긴다.

## 하는 것

- [ ] <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 커널 목록을 착수 시점의 코드로 다시 구해(realtime 소속 파일의 import 폐포 가운데 realtime 소속이 아닌 파일. 같은 패키지의 이름 참조까지 읽는다) 공용 계층으로 옮긴다. <issue id="2a9eeacc-ece4-4f01-a22d-28716661f282" href="https://linear.app/minswon/issue/APP-984/이벤트-타입의-공용-위치-이동">APP-984</issue> 가 옮긴 이벤트·payload 타입처럼 목록을 만든 뒤 공용 위치로 온 파일이 더해진다. 대상은 노트·전사 공용의 `domain`·`application`, 워크스페이스 멤버십 조회, 두 도메인이 쓰는 `common` 의 공용 계층 소속(<issue id="5e63624d-1223-45ff-98b6-f64e453499d8" href="https://linear.app/minswon/issue/APP-988/common-해체-1-순수-타입-이동">APP-988</issue>·<issue id="6e53ff26-4c0c-42ee-b1ea-1551f58c836f" href="https://linear.app/minswon/issue/APP-966/드레인-신호-타입의-공용-위치-api-sse-realtime-노트-구독이-공유하는-신호">APP-966</issue>·<issue id="8e93db0f-83dd-40e8-b322-5327c3c55d02" href="https://linear.app/minswon/issue/APP-986/common-해체-2-api-공용-설정의-소속-정리">APP-986</issue> 이 정한 위치)과 감사 필드 기반 타입이다. 엔티티는 JPA 어노테이션을 가진 채 임시로 함께 간다. 영속 구현(`infra/persistence`)·외부 어댑터·`presentation`·realtime 소속 파일(스트림 내부 클래스 포함)과 목록 밖 파일은 조립 모듈에 남긴다
- [ ] 조립 모듈이 공용 계층을 의존하게 한다. <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 에서 정한 Q 클래스 생성 방식과 `internal` 방침을 이 이슈가 처음 실제 코드에 적용한다: 공용 계층으로 간 엔티티를 조립 모듈의 Dao 와 엔티티가 Q 클래스·`@MappedSuperclass` 로 쓰는 과도기 구성을 기동과 영속 통합 테스트로 확인하고, 공용 계층의 `@Transactional`·`@Configuration` 클래스가 프록시로 뜨는지(`kotlin-spring` 적용) 기동으로 확인하며, 목록 안 파일의 `internal` 선언을 쓰는 테스트에는 <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 의 방침을 적용한다
- [ ] 목록과 코드가 어긋나면 컴파일 결과로 확정한다. 공용 계층은 조립 모듈 클래스를 볼 수 없으므로 같은 패키지의 암묵 참조(import 줄에 안 나타난다)까지 컴파일러가 잡고, 빠진 파일은 목록에 더해 같은 PR 에서 옮긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 영속 구현 이동(<issue id="764bfd4a-6283-40bd-844e-80fbda138272" href="https://linear.app/minswon/issue/APP-989/영속-구현의-영속-모듈-이전">APP-989</issue>)
* realtime 소속 파일 이동(<issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>, <issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue>)
* <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 커널 목록 밖 파일의 이동(<issue id="077f66c4-1f78-43c0-822d-2e2fafc2da0c" href="https://linear.app/minswon/issue/APP-951/공용-계층-이동-1-workspace-user-outbox-notification-auth-integration">APP-951</issue>\~<issue id="e047f677-7e03-4f14-8d78-a7b45906750b" href="https://linear.app/minswon/issue/APP-963/공용-계층-이동-3-analysis-project-agentchat-agentcontext-agentdelegation">APP-963</issue>)
* 패키지 이름 변경

## 완료 기준

- [ ] `./gradlew :core:build` 가 조립 모듈 클래스 없이 단독으로 통과하고 전체 `./gradlew build` 가 통과한다
- [ ] 영속 통합 테스트와 기동(`@Query` JPQL 검증)이 이동 전후 같은 결과를 내고 <issue id="bb30e34a-ffb1-4a4b-a295-62fe5172e3f3" href="https://linear.app/minswon/issue/APP-971/영속-동작-고정-테스트-전사-세션-전사-발화-노트">APP-971</issue> 의 동작 테스트가 이동 전후 같은 결과를 낸다
- [ ] 공용 계층으로 옮긴 엔티티와 `@MappedSuperclass` 클래스가 final 이 아님을 확인하는 시험이 있다(final 이면 지연 로딩 프록시가 조용히 달라진다)
- [ ] 새 JPA 엔티티를 공용 계층에 추가하면 <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue> 의 임시 규칙 테스트가 실패한다(<issue id="ca60956c-1716-4bf8-b73a-128ce7741a03" href="https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트-같은-모듈-안-허용되지-않는-import">APP-945</issue> 이 규칙 테스트가 모듈 소스를 읽게 했다)
- [ ] <issue id="2f807ad2-fcb9-4e80-ace0-47807e5c2b10" href="https://linear.app/minswon/issue/APP-969/이벤트-처리-시점-기준선-테스트-동기-커밋-뒤-비동기-직접-aftercommit">APP-969</issue> 의 처리 시점 기준선 테스트가 이동 전과 같은 목록으로 통과한다
- [ ] <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 규칙 테스트 허용 목록에서 커널 파일의 항목이 모두 빠져 있다(realtime 소속·금지 패키지·api 소속을 import 하지 않는다)
- [ ] 단일 jar 로 기동해 `/actuator/health` 가 UP 이고 `TranscriptionAcceptanceTest` 가 기준선과 같은 통과·실패 목록이다
- [ ] <issue id="1d0273cd-045c-4414-acc9-eeb6ad774f73" href="https://linear.app/minswon/issue/APP-944/시작-시점-기준선-테스트-결과-계약-산출물-이벤트-처리-시점">APP-944</issue> 의 컨텍스트 인벤토리 비교(`@Scheduled` 작업·이벤트 리스너·빈 이름 목록)가 기준선과 같고, 공용 계층의 `@Transactional`·`@Configuration` 클래스가 프록시로 떠 있다(`kotlin-spring` 적용 점검)
- [ ] `./gradlew koverXmlReport` 의 `build/reports/kover/report.xml` 에 옮긴 클래스가 들어 있다(공용 계층으로 가며 커버리지 집계에서 조용히 빠지지 않는다)
- [ ] 이전·이후 이미지를 번갈아 기동해 같은 점검(헬스체크, WebSocket 접속, 로그 키)이 통과한 기록이 이슈 계획 폴더에 있다(공용 모듈 jar 가 실행 jar 안에 처음 실리는 이슈다)
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

이 이슈가 옮기는 엔티티에는 녹음 세션(소유권 펜싱·핸드오버)과 노트(잠금 순서)가 들어 있어, 모듈이 갈린 뒤 프록시·변경 감지·잠금이 조용히 달라지면 영속 통합 테스트로만 드러난다. 그래서 <issue id="bb30e34a-ffb1-4a4b-a295-62fe5172e3f3" href="https://linear.app/minswon/issue/APP-971/영속-동작-고정-테스트-전사-세션-전사-발화-노트">APP-971</issue> 의 동작 테스트가 선행이다. 컴파일이 잡지 못하는 런타임 결합(컴포넌트 스캔 범위, 설정 바인딩, 이벤트 리스너 등록과 실행 순서, 기본 스케줄러 풀)은 기동과 <issue id="1d0273cd-045c-4414-acc9-eeb6ad774f73" href="https://linear.app/minswon/issue/APP-944/시작-시점-기준선-테스트-결과-계약-산출물-이벤트-처리-시점">APP-944</issue> 의 인벤토리·<issue id="2f807ad2-fcb9-4e80-ace0-47807e5c2b10" href="https://linear.app/minswon/issue/APP-969/이벤트-처리-시점-기준선-테스트-동기-커밋-뒤-비동기-직접-aftercommit">APP-969</issue> 의 기준선 테스트로 확인한다. 착수 때 구한 커널 목록에 제안 엔티티 계열이나 프로젝트 엔티티가 들어 있거나 <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 가 기록한 목록보다 눈에 띄게 커져 있으면 중단하고 <issue id="2a9eeacc-ece4-4f01-a22d-28716661f282" href="https://linear.app/minswon/issue/APP-984/이벤트-타입의-공용-위치-이동">APP-984</issue>·<issue id="b1a2afe7-639d-44ce-a8fa-335fe41042a4" href="https://linear.app/minswon/issue/APP-994/노트-접근-확인의-프로젝트-의존-끊기-프로젝트-조회-포트">APP-994</issue> 의 분리를 먼저 보강한다(커널이 부풀면 이 순서의 이득이 줄어든다). <issue id="5ad3ba7b-9af0-402b-a27f-cdcd2673213c" href="https://linear.app/minswon/issue/APP-947/회의-생애주기-경계-노트-녹음-세션-회의-종료-유스케이스">APP-947</issue> 이 회의 종료·봉인 진입점을 같은 시기에 바꾸면 먼저 병합되는 쪽 위로 다른 쪽이 맞춘다. 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다. 병합 판정과 겹침 계산은 squash 를 아는 점검으로 한다: 이 저장소는 PR 을 squash 로 병합해 병합된 브랜치도 `origin/dev...<브랜치>` 세 점 diff 에 남으므로, 합본 diff 의 patch-id 를 `dev` 커밋과 대조하고 겹침은 브랜치 끝과 `origin/dev` 의 같은 경로 blob 이 다른 파일만 센다. 원격 ref 가 없는 로컬 보류 브랜치(`git branch --list`)도 realtime 소속·커널 파일을 건드리는 것은 이 이슈 전에 병합하거나 폐기를 확정한다. 이전 이미지 교차 기동은 <issue id="3594a0f5-54a4-4fe0-a5e5-c6f0926f107c" href="https://linear.app/minswon/issue/APP-996/모듈-뼈대-루트-프로젝트를-조립-모듈로-고정-docker-빌드의-소스-복사-일반화-롤백-리허설">APP-996</issue> 에서 마련한 lab 또는 로컬 compose 에서 한다. 후속 이슈가 병합된 뒤에는 이 이슈를 단독으로 되돌리지 않고 병합의 역순으로 되돌린다.

---

* 선행: <issue id="bb30e34a-ffb1-4a4b-a295-62fe5172e3f3" href="https://linear.app/minswon/issue/APP-971/영속-동작-고정-테스트-전사-세션-전사-발화-노트">APP-971</issue>, <issue id="ba779cfd-10b1-4e08-a701-bc60ae950e6d" href="https://linear.app/minswon/issue/APP-981/공용-타입의-소속-정리-예외-열거형-값-객체-설정-타입">APP-981</issue>, <issue id="5e63624d-1223-45ff-98b6-f64e453499d8" href="https://linear.app/minswon/issue/APP-988/common-해체-1-순수-타입-이동">APP-988</issue>, <issue id="b1a2afe7-639d-44ce-a8fa-335fe41042a4" href="https://linear.app/minswon/issue/APP-994/노트-접근-확인의-프로젝트-의존-끊기-프로젝트-조회-포트">APP-994</issue>, <issue id="d4dc7a19-8fd7-44ae-9c5a-e10052c6aa9e" href="https://linear.app/minswon/issue/APP-943/노트전사의-후방-의존-해소-삭제-기여자-오디오-저장소-트래픽-분류">APP-943</issue>, <issue id="6e53ff26-4c0c-42ee-b1ea-1551f58c836f" href="https://linear.app/minswon/issue/APP-966/드레인-신호-타입의-공용-위치-api-sse-realtime-노트-구독이-공유하는-신호">APP-966</issue>, <issue id="70ad4c94-aa39-4ca2-a9f7-d49d429ba07e" href="https://linear.app/minswon/issue/APP-974/application-의-설정-타입-직접-의존-끊기-properties-실행기-이름-상수">APP-974</issue>, <issue id="8e93db0f-83dd-40e8-b322-5327c3c55d02" href="https://linear.app/minswon/issue/APP-986/common-해체-2-api-공용-설정의-소속-정리">APP-986</issue>, <issue id="ca60956c-1716-4bf8-b73a-128ce7741a03" href="https://linear.app/minswon/issue/APP-945/모듈-경계-규칙-테스트-같은-모듈-안-허용되지-않는-import">APP-945</issue>, <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue>, <issue id="ce7b4f58-cc3b-4764-ae94-c7cf8b4ef426" href="https://linear.app/minswon/issue/APP-972/application-의-지표수명주기-로그-보조-직접-의존-끊기">APP-972</issue>
* 후속: <issue id="077f66c4-1f78-43c0-822d-2e2fafc2da0c" href="https://linear.app/minswon/issue/APP-951/공용-계층-이동-1-workspace-user-outbox-notification-auth-integration">APP-951</issue>, <issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I60 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I60-core-cut-kernel.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 d65b57f7-52cb-4212-b541-7175d8e8aa96

```json
{
  "id": "d65b57f7-52cb-4212-b541-7175d8e8aa96",
  "attachments": [],
  "createdAt": "2026-10-07T16:43:26.324Z",
  "updatedAt": "2026-10-07T16:43:26.209Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/390 (프로젝트 브랜치에 squash 병합 `85d2c72b`)

**중단 조건 판정**: 착수 시점에 다시 구한 커널 목록은 **87개**로 APP-993 기록(79개)보다 +8(약 +10%)이라 중단 기준에 걸리지 않았습니다. 목록 안 영속 클래스는 `AuditableEntity`·`Note`·`AudioObject`·`TranscriptGap`·`TranscriptSegment`·`TranscriptionSession`·`WorkspaceMember` 일곱이고 제안·프로젝트 엔티티는 없습니다.

**된 것**
- 87개 파일을 `git mv` 로 `core/src/main/kotlin/…` 에 옮겼습니다(패키지·내용 불변, 순수 rename 87건). 목록과 컴파일 결과가 어긋난 파일은 없었고 `:core:compileKotlin` 이 조립 모듈 없이 통과했습니다
- 내용을 바꾼 파일은 여섯입니다: `core/build.gradle.kts`(`micrometer-core`·`jackson-annotations` 선언 — 루트가 이미 같은 버전으로 쓰던 것이라 새 의존성 아님) / 루트 `build.gradle.kts`(`kover(project(":core"))` 등 모듈 다섯 추가 — 이 선언이 없으면 이동한 클래스가 커버리지에서 빠짐을 실측: 선언 전 `Note` 0건·1616 클래스, 선언 후 1750 클래스) / `CoreEntityOpenTest.kt`(새 시험: core 의 `@Entity`·`@MappedSuperclass` 가 final 이 아님, 임시로 final 엔티티를 두면 실패함을 확인 후 원복) / `architecture.md`·`AGENTS.md`(모듈 절·경로 표) / `docs/issues/APP-944-*/listeners.sh`(소스 범위를 모듈 전체로 확장 — 안 하면 파일이 core 로 간 만큼 리스너 목록이 조용히 줄어듦)
- `docs/issues/APP-973-kernel-to-core-module/` 에 `plan.md` 와 교차 기동 스크립트 `rehearse.sh`
- **완료 기준 증거**: `:core:clean :core:build` 단독 통과 / core 에 임시 `@Entity` 를 두면 `BoundaryRuleTest` 새 엔티티 규칙 실패(확인 후 제거) / kover 리포트에 이동한 클래스 118개(117개가 한 줄 이상 실행) / 실행 jar `BOOT-INF/lib/core.jar` 261B → 323,040B / `docker build -f deploy/app/Dockerfile .` 이전·이후 이미지 통과, **교차 기동 4회(before·after·before·after) 모두 health UP·WebSocket 401/101/CONNECTED·로그 ERROR/Exception 0줄** / `TranscriptionAcceptanceTest` 전체 빌드 안에서 통과·기준선에서 사라진 케이스 없음
- 프로젝트 브랜치 head(`f0343397`) 위 rebase 후 전체 `clean spotlessCheck build` 통과(3분 40초, 테스트 3028건 실패 0)
- **기준선 대조**: 계약 해시 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`). 테스트 목록: 사라지거나 상태가 바뀐 테스트 0건(스크립트가 보인 19건은 APP-972 가 옮긴 `*MetricsTest` 3개로 단순 이름 기준 같은 PASSED). 기준선 파일에 이미 병합된 이슈의 변화가 섞여 있어 리스너 목록(66줄)과 인벤토리는 이동 직전 커밋을 같은 방법으로 돌려 맞댔고 둘 다 차이 없음(인벤토리는 바이트 단위로 같음)
- 허용 목록 삭제 0줄(`realtime-violations.txt` 는 이미 비어 있었고 `core-infra-imports.txt` 의 `AuditableEntity` 줄은 I46 에서 걷음)

**안 된 것**
- lab·ECS 기동, SQS·S3·SES 경로, 오디오 프레임 WebSocket 흐름, 로그 키 점검은 못 했습니다(APP-996 과 같은 한계)
- `TranscriptSegmentProjection`(`@QueryProjection`)은 APP-1000 방침(투영은 persistence)과 달리 core 에 남아 있습니다 — 영속 이동 이슈 몫으로 plan 에 기록

**설계와 달라진 것**
- 루트 `kover(project(":core"))` 선언·`listeners.sh` 소스 범위 수정·core 의 두 라이브러리 선언은 이슈 본문에 없던 추가입니다(완료 기준이 「빠지면 build 스크립트 보완」을 허용)
- 로거를 선언한 `AudioIngestHandler`·`TranscriptionSessionLifecycleHandler` 는 옮겼습니다. 규칙이 막는 것은 로거 이름이 바뀌는 패키지 이동인데 이번에는 패키지와 클래스 이름이 같습니다. 대시보드가 읽는 로그를 내는 클래스는 realtime 소속이라 이번에 옮기지 않았고 이 구분을 `architecture.md` 에 적었습니다
- 새로 연 `internal` 선언은 없어 APP-1000 의 영구/되돌릴 목록은 바뀌지 않았습니다

**남은 위험**
- 이동한 87개 파일의 내용을 수정하는 형제 브랜치와 충돌할 수 있습니다(대개 rename 감지로 자동 병합되지만 작은 파일은 감지가 실패할 수 있음). 겹칠 수 있는 파일: `architecture.md` 모듈 절, `AGENTS.md` 경로 표, 루트·core 의 `build.gradle.kts`
- 이동 직후 첫 병합 컴파일에서 루트 `kspKotlin` 이 한 번 FAILED 였고 원인 출력은 못 잡았으며 같은 명령 재실행에서 통과했습니다. 이후 `clean` 빌드 여러 번에서는 재발하지 않았습니다(KSP 증분 캐시 의심)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-973",
  "uuid": "b10d0e88-f084-498c-bd5a-a4947dcaaeb4",
  "title": "core 이동 0 — realtime 이 쓰는 커널",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-973/core-이동-0-realtime-이-쓰는-커널",
  "gitBranchName": "feature/app-973-core-이동-0-realtime-이-쓰는-커널",
  "createdAt": "2026-10-07T11:06:32.017Z",
  "updatedAt": "2026-10-07T16:43:11.213Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T16:43:11.062Z",
  "startedAt": "2026-10-07T15:57:38.729Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "3bc0c96c-09b0-47a9-b375-a8498a22886f",
      "title": "[APP-973] core 이동 0 — realtime 이 쓰는 커널",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/390"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-07T11:06:32.017Z",
      "endedAt": "2026-10-07T11:31:00.500Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:31:00.500Z",
      "endedAt": "2026-10-07T15:57:38.758Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T15:57:38.758Z",
      "endedAt": "2026-10-07T16:43:11.191Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T16:43:11.191Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-57] 하나의 boot 안에서 ws와 api 경계 분리",
  "projectId": "290c4b47-a059-48b5-8dfa-151068bf8133",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [
      {
        "id": "APP-995",
        "title": "노트 토픽의 realtime 이전"
      },
      {
        "id": "APP-951",
        "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
      },
      {
        "id": "APP-945",
        "title": "모듈 경계 규칙 테스트"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-944",
        "title": "시작 시점 기준선 — 테스트 결과 · 계약 해시 · 리스너·빈 인벤토리"
      },
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      },
      {
        "id": "APP-996",
        "title": "루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설"
      },
      {
        "id": "APP-989",
        "title": "영속 구현의 persistence 모듈 이전"
      },
      {
        "id": "APP-964",
        "title": "경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지"
      },
      {
        "id": "APP-958",
        "title": "core 이동 2 — note · proposal · diarization · transcription"
      }
    ],
    "duplicateOf": null
  }
}
```
