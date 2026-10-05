# 워크스페이스 목록 화면 이동

> 할 일 화면은 쓰이지 않는 서버 조회를 기다리지 않고 열리며, 목록 이동 중에는 선택한 항목이 진행 상태를 표시합니다.

- 이슈: [APP-900](https://linear.app/minswon/issue/APP-900)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 관련 설계: `projects/_미분류/APP-884/spec.md`
- 읽은 문서: docs origin/main @ 87e0601, 설치된 Next.js의 linking/navigation 및 loading 문서

## 문제

할 일 서버 page는 `prefetchTasksRoute`에서 프로젝트 목록과 프로젝트별 할 일을 기다립니다. 실제 `AllTasks`는 워크스페이스 단위 생성 훅을 사용하므로 그 서버 snapshot을 소비하지 않습니다. 모든 노트 서버 page는 조회 없이 반환하지만 사이드바의 router 이동에는 진행 표시가 없어 서버 route 응답을 기다리는 동안 이전 화면이 유지됩니다. 운영 UI에서 두 이동 직후 이전 화면이 유지되는 것을 관찰했으며 정확한 지연 시간이나 DB 질의의 소요 시간은 측정하지 않았습니다.

## 설계

할 일 page는 params만 해석하고 기존 `AllTasks`를 반환합니다. 그곳의 캐시·skeleton·오류 재시도를 유지하고 죽은 프로젝트별 prefetch 함수와 import를 제거합니다. 최초 워크스페이스의 공통 SSR prefetch와 HydrationBoundary는 유지합니다.

사이드바에서 현재 노트 목록의 프로젝트 선택은 기존 필터 버튼으로 유지합니다. 다른 route에서 모든 노트 또는 프로젝트 목록으로 이동할 때는 Next Link가 navigation을 담당하고 `onNavigate`에서 선택 상태만 기존 shell callback에 전달합니다. 키보드 이동에서도 선택이 반영되며 새 탭을 여는 modifier-click은 현재 창의 필터를 바꾸지 않습니다. 할 일 Link와 목록 Link의 아이콘은 `useLinkStatus`가 pending일 때 진행 표시를 보여 줍니다. Next 기본 prefetch를 사용하며 강제 전체 prefetch·별도 router polling·낙관적 pathname 상태를 만들지 않습니다. 프로젝트 dropdown과 삭제 후 선택 해제의 기존 동작을 유지합니다.

## 검토한 다른 안

- 공통 SSR prefetch를 모두 제거하는 안은 최초 진입의 인증된 server snapshot과 hydration을 바꾸므로 제외합니다.
- task prefetch를 워크스페이스 조회로 바꾸는 안도 route를 데이터 응답에 계속 묶으므로 제외합니다.
- 새로운 layout별 loading은 필요성을 확인하지 못했으므로 추가하지 않습니다. 기존 화면 안의 skeleton과 Link pending 표시가 각 대기를 담당합니다.

## 범위 밖

서버 API·SQL·데스크톱 기능과 운영 배포는 변경하지 않습니다. 원격 웹 push·PR·공유 dev 편집은 하지 않습니다.

## 실패와 되돌리기

느린 task 응답 중 화면 제목과 로딩 상태, 실패 후 재시도, 목록 왕복과 프로젝트 선택을 검증합니다. 선택 callback과 Link가 중복 navigation을 만들지 않는지 확인합니다. API나 저장 데이터를 바꾸지 않아 로컬 구현 커밋을 되돌리는 것으로 복구할 수 있습니다.

## 열린 질문

운영 지연의 정확한 개선 폭은 배포 후 계측할 항목이며 이번 로컬 테스트 수치를 운영 실측으로 사용하지 않습니다.

## 성공 기준

- task route가 프로젝트별 서버 조회를 시작하거나 기다리지 않습니다.
- task 데이터가 미완료 상태여도 요청한 화면의 제목과 skeleton이 보입니다.
- 모든 노트·프로젝트 필터·할 일 왕복과 재시도, 키보드 Link 동작을 유지합니다.
- 단위·lint·typecheck·build·E2E와 적대적 리뷰 결과를 이슈에 기록합니다.
