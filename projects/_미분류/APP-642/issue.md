# siteConfig.url 이 박혀 있어 랩 호스트가 운영 canonical·sitemap·robots 를 광고한다

> Linear APP-642 · Done · heymoa-web, Improvement · 생성 2026-09-16 · 완료 2026-09-16
> 프로젝트: 없음

## 지금

`lib/site.ts`

```ts
url: "https://heymoa.app",
```

이 값이 가는 곳이 넷이다:

| 파일 | 쓰임 |
| -- | -- |
| `app/layout.tsx:70` | `metadataBase` — 모든 상대 OG/canonical URL 의 기준 |
| `app/layout.tsx:103` | `openGraph.url` |
| `app/robots.ts:12` | `sitemap: ${url}/sitemap.xml` |
| `app/sitemap.ts:10,16,22` | 사이트맵 전 항목 |

랩(`env-001.realillust.com`)에서 열면 `/robots.txt` 와 `/sitemap.xml` 이 **운영 주소를 가리킨다.** 크롤러에게는 랩이 운영의 거울이라고 말하는 셈이고, OG 카드 미리보기도 운영 것이 뜬다. 지금 셋(env-001/002/003)이 인터넷에 열려 있다.

기능이 깨지는 건 아니다 — SEO·공유 카드가 거짓말을 한다.

## 한다

```ts
url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://heymoa.app",
```

`siteConfig` 가 `as const` 라 `url` 의 타입이 리터럴에서 `string` 으로 넓어진다. 쓰는 곳이 전부 템플릿 문자열·`new URL()` 이라 문제 없다 — 빌드로 확인한다.

기본값을 남기므로 **운영은 아무것도 안 바뀐다.** 랩 compose 가 `NEXT_PUBLIC_SITE_URL` 을 `LAB_ORIGIN` 으로 준다(1줄).

`NEXT_PUBLIC_` 접두사가 필요하다 — `app/sitemap.ts` 등이 서버지만 `opengraph-image.tsx` 처럼 번들에 실리는 자리도 같이 읽는다.

## 곁가지 — 랩은 크롤링당하면 안 된다

이건 별개지만 같이 볼 값어치가 있다: 랩 환경 셋이 `robots.txt` 로 `Allow: /` 를 내고 있다. `app/robots.ts` 가 운영이 아닐 때 `disallow: "/"` 를 내도록 같은 환경변수로 가르는 것이 한 줄이다.

## 확인

* `pnpm build` 통과 (타입 넓어짐)
* 환경변수 없이 `/sitemap.xml` 이 `https://heymoa.app` 그대로
* 랩에서 `curl https://env-001.realillust.com/robots.txt` 가 랩 주소
