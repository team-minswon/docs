# 데스크톱 로그인 완료 화면이 앱을 연 뒤 일회용 code 를 DOM 에서 지운다

- 이슈: [APP-1181](https://linear.app/minswon/issue/APP-1181) — 선행 [APP-1155](https://linear.app/minswon/issue/APP-1155)(완료 화면 도입)
- 프로젝트: [PRO-55 데스크톱 회의 사운드 캡처](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음

## 무엇이 문제인가

완료 화면(`DesktopAuthCompletionPage`)은 앱 콜백(일회용 code 포함)을 「앱 열기」 링크의 `href` 로 싣는다. 앱을 연 뒤에도 그 `href` 가 DOM 에 남아, 탭이 열려 있는 동안 확장 프로그램이나 개발자 도구로 읽힐 수 있다.

## 이렇게 만든다

- 스크립트가 앱 열기를 시도한 뒤 링크의 `href` 를 DOM 에서 지우고 콜백은 클로저에만 둔다. 수동 재열기는 클릭 · Enter · Space 로 그대로 동작한다(`role="button"` · `tabIndex=0`).
- 응답 본문의 `href` 는 스크립트가 꺼진 환경의 대비로 남긴다. 응답은 `no-store` 다.

## 하지 않은 것

- 본문에서 code 를 아예 없애려면 302 `Location` 으로 보내야 하는데, 그러면 공급자 로딩 문서가 탭에 남는 APP-1155 의 원래 문제가 되살아난다.
- 실제 브라우저에서 DOM 의 `href` 가 지워지는지는 직접 확인하지 못했다. 단위 시험은 응답에 스크립트 문구가 있는지만 본다.
