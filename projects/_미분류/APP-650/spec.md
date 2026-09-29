# heymoa-web 의존성 취약점 46건 정리

> Dependabot 이 heymoa-web 에서 취약점 46건을 보고했다. 직접 의존 넷을 올리고 전이 의존은 취약 범위만 좁게 핀해 `pnpm audit` 52건과 Dependabot 46건을 0으로 만들었다.

- 이슈: [APP-650](https://linear.app/minswon/issue/APP-650)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 현상(2026-09-18): Dependabot 46건(critical 15·high 15·moderate 14·low 2), 로컬 `pnpm audit` 52건. runtime 범위는 next·nanoid·browserslist·sharp·postcss·baseline-browser-mapping 여섯이고 나머지는 빌드·테스트 도구였다.
- 직접 의존: next 16.2.11 → 16.3.3, orval 8.16 → 8.33, vitest·@vitest/coverage-v8 4.1.10 → 4.1.11.
- 전이 의존 12종은 `pnpm-workspace.yaml` overrides 로 **취약 범위만 좁게** 핀했다. 넓게 잡으면 다른 major 를 쓰는 소비자까지 끌려간다. 실험에서 두 번 걸렸다.
  - `undici: '>=7.29.0'` 은 8.x 로 올라가 jsdom 29(`undici ^7.25`)가 `undici/lib/handler/wrap-handler.js` 를 못 찾아 vitest 135파일이 전부 실패했다. `'>=7.29.0 <8'` 로 조였다.
  - `js-yaml: '>=4.3.2'` 는 5.x 로 올라가 orval 8.22 의 default import(`import jsYaml from "js-yaml"`)가 죽었다. `'js-yaml@>=4.0.0 <5.0.0': '>=4.3.2'` 로 잡고 orval 은 4.3.2 를 직접 요구하는 8.33 으로 올렸다.
- `postcss: '8.5.19'` 핀은 APP-454 커밋에서 들어왔는데 이유가 기록에 없어 `'>=8.5.23'` 으로 풀었고 빌드가 통과했다.
- orval 8.33 으로 생성물 348파일을 재생성했다(손 편집 없음). Next 16.3 이 다시 쓰는 CLAUDE.md 에이전트 블록을 같이 커밋했다. `pnpm update` 로 무관한 직접 의존(base-ui·tanstack·zod·motion 등)을 함께 올리는 것은 실험에서 됐다가 되돌렸다.
- 반영: heymoa-web [`5d1fe1b`](https://github.com/team-minswon/heymoa-web/commit/5d1fe1b)(dev squash → main ff). 게이트 다섯 통과(vitest 1,646·e2e 69), codex P1·P2 없음. push 직후 Dependabot 열린 경고 0건을 API 로 확인했다.
- 남은 것: eslint 9.39 deprecated 경고와 peer dependency 경고는 취약점이 아니라 그대로 뒀다. sharp(이미지 최적화)·postcss(빌드 CSS) 운영 실사용 확인은 Vercel Production 배포 뒤로 남겼다.
