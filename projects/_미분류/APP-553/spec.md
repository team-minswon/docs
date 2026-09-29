# 랜딩 아트보드 이식과 제품 화면 자동 시연

> 방문자가 로그인 전에 제품이 무엇을 하는지 화면으로 본다. 히어로 아래 제품 화면이 회의 한 바퀴(전사 → 사건 흐름 → 에이전트 질의 → 회의 종료 → 요약)를 스스로 재생한다. 약관·개인정보도 같은 크림 면으로 옮겼고, 그 과정에서 사실과 다른 조항 다섯을 바로잡았다.

- 이슈: [APP-553](https://linear.app/minswon/issue/APP-553)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 디자인 판단: heymoa-web `DESIGN.md` 의 「랜딩 (Claude Design 아트보드)」 절

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 반영: heymoa-web [`cbd17df`](https://github.com/team-minswon/heymoa-web/commit/cbd17df)(dev squash → main ff, 2026-09-04). `pnpm test:run` 1,482·e2e 66 통과, codex 리뷰 여섯 라운드 마지막에 P1 없음.
- 아트보드(1440·390)를 `components/heymoa/landing/` 으로 옮기고 랜딩 토큰을 `.landing-surface`·`.landing-footer` 에 가뒀다. 대본과 시간은 `use-demo.ts`, 그리기는 `product-shot.tsx`. 방문자가 눌러도 대본은 안 멈추고 만진 기둥만 고정한다. 「회의 종료」는 누를 수 없다. 제품 화면의 원본은 아트보드가 아니라 제품 코드(`note-details`·`transcript-view`·`speaker-identity`·`meeting-controls`)다. 링크 CTA 는 `LinkButton` 으로 분리했다.
- 설계와 달라진 것: 「약관·개인정보 문구는 손대지 않는다」를 사용자 요청으로 어기고 사실이 틀린 조항 다섯을 고쳤다 — 음성 인식은 ElevenLabs 가 아니라 Soniox, 음성은 S3 `heymoa-audio` 에 적재한다(APP-416), 화자 분리를 위해 pyannote.ai 에 합본을 보낸다, 노트를 지워도 음성은 안 지워진다(`V28` 마이그레이션이 못박음), 노트 route 가 SSR 로 노트·전사를 prefetch 해 회의 데이터가 Vercel 을 지난다. 쿠키(`access_token`·`refresh_token`)와 접속 분석(GA4·Vercel)을 수집 항목에 넣고, 없는 「오류 추적 사업자」를 관측 사업자(Grafana Cloud)로 바꿨다. 같은 ElevenLabs 오류를 dev `baf5023`·`ba18813` 이 먼저 고쳐 머지에서 합쳤다. 시행일을 2026-09-04 로 옮겼다.
- 재지 않은 완료 기준: 밴드 높이 ±4px, 본문 명암비 4.5:1, 과녁 24px, 400% 확대·강제 색 모드는 그 값으로 맞췄지만 실측하지 않았다. 대본이 도는 동안 문서 높이 불변도 눈으로만 봤다. 마지막 P2(전사 패널이 시작하자마자 바닥으로 내려가던 것) 수정은 화면으로 확인 못 했다.
- 남은 법률 후속(코드로 닫을 수 없다, 이슈로 만들지 않았다): ⑴ 저장된 회의 음성이 실제로 파기되지 않는다 — 노트를 지워도 버킷의 PCM/FLAC 이 남고 수명주기 규칙도 없어 처리방침에 「파기 주기 확인 중」으로 적었다. ⑵ 개인정보 보호책임자 절이 없다(법 제31조가 개인을 요구하는데 정할 사람이 없었다). ⑶ 국외 이전의 소재 국가·보유 기간·거부 방법이 「확인 중」이다.
