import type * as Preset from '@docusaurus/preset-classic';
import type { Config } from '@docusaurus/types';
import { themes as prismThemes } from 'prism-react-renderer';

const REPO_URL = 'https://github.com/team-minswon/docs';

/** sync-content.mjs 가 만드는 페이지. 저장소에 원본이 없다. */
const GENERATED_DOCS = new Set(['diagrams.md', 'adr/index.md']);

const config: Config = {
  title: 'HeyMoa 기술 문서',
  tagline: '회의가 끝나면 정리는 이미 끝나 있다',
  favicon: 'img/favicon.ico',

  headTags: [
    // Pretendard — 동적 서브셋이라 페이지에 실제로 쓰인 글자 묶음만 내려받는다.
    // 폰트 파일이 CSS 와 다른 경로에 있어 preconnect 를 미리 열어둔다.
    { tagName: 'link', attributes: { rel: 'preconnect', href: 'https://cdn.jsdelivr.net', crossorigin: 'anonymous' } },
    {
      tagName: 'link',
      attributes: {
        rel: 'stylesheet',
        href: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.css',
      },
    },
    { tagName: 'link', attributes: { rel: 'apple-touch-icon', sizes: '180x180', href: '/img/apple-touch-icon.png' } },
    { tagName: 'link', attributes: { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/img/favicon-32x32.png' } },
    { tagName: 'link', attributes: { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/img/favicon-16x16.png' } },
    { tagName: 'link', attributes: { rel: 'manifest', href: '/site.webmanifest' } },
  ],

  url: 'https://tech.heymoa.app',
  baseUrl: '/',
  organizationName: 'team-minswon',
  projectName: 'docs',

  // 문서에 남은 상대 링크가 아직 정본이므로, 라우트로 잡히지 않는 링크는 경고로만 본다.
  onBrokenLinks: 'warn',
  onBrokenAnchors: 'warn',

  i18n: { defaultLocale: 'ko', locales: ['ko'] },

  markdown: {
    mermaid: true,
    // format 을 'detect'(CommonMark) 로 두면 mermaid remark 플러그인이 돌지 않아
    // 다이어그램이 **에러 없이 조용히 사라진다.** MDX 를 유지한다.
    // 대신 문서에 꺾쇠 표기(`<결정>`)를 쓸 때는 반드시 코드 스팬으로 감싼다.
    hooks: { onBrokenMarkdownLinks: 'warn' },
  },
  plugins: [
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: [
          { from: '/architecture/agent-chat/', to: '/architecture/ai-agent/' },
          { from: '/architecture/in-meeting-agent/', to: '/architecture/ai-agent/' },
        ],
      },
    ],
  ],
  themes: [
    '@docusaurus/theme-mermaid',
    [
      // 정적 빌드 타임 인덱스. Algolia 신청 없이 동작한다.
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        language: ['ko', 'en'],
        indexBlog: false,
        docsRouteBasePath: '/',
        highlightSearchTermsOnTargetPage: true,
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          path: 'docs',
          // 문서가 사이트 루트다. `/` 자리를 차지하는 문서가 없으므로
          // 그 자리는 `src/pages/index.tsx`(개요)가 가져간다.
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          // ADR 은 번호가 곧 식별자다. /adr/0001-... 로 남긴다
          numberPrefixParser: false,
          showLastUpdateTime: true,
          showLastUpdateAuthor: true,
          // `docs/` 는 sync-content.mjs 가 만든 사본이다. 편집 링크는 **원본**으로 보내야 한다 —
          // 폴더 문서는 복사하며 README.md → index.md 로 이름이 바뀌었으므로 되돌린다.
          // 생성 페이지(diagrams · adr 색인)는 원본이 없으므로 링크 자체를 띄우지 않는다.
          editUrl: ({ docPath }) =>
            GENERATED_DOCS.has(docPath)
              ? undefined
              : `${REPO_URL}/tree/main/${docPath.replace(/(^|\/)index\.md$/, '$1README.md')}`,
        },
        // 블로그 원본은 `site/blog/` 다. 동기화 대상이 아니다 —
        // 저장소 문서가 아니라 사이트에서만 사는 글이기 때문이다.
        blog: {
          path: 'blog',
          routeBasePath: 'blog',
          blogTitle: '기술 블로그',
          blogDescription: 'HeyMoa 를 만들면서 알게 된 것',
          blogSidebarTitle: '전체 글',
          blogSidebarCount: 'ALL',
          showReadingTime: true,
          editUrl: ({ blogPath }) => `${REPO_URL}/tree/main/site/blog/${blogPath}`,
        },
        theme: {
          customCss: ['./src/css/custom.css'],
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    // 링크 미리보기 이미지. 제대로 된 1200×630 카드가 생기면 그걸로 교체한다.
    image: 'img/android-chrome-512x512.png',

    docs: { sidebar: { hideable: true } },

    navbar: {
      title: 'HeyMoa',
      items: [
        { to: '/', label: '개요', position: 'left', activeBaseRegex: '^/$' },
        { to: '/architecture/', label: '아키텍처', position: 'left' },
        { to: '/adr/', label: '설계 결정', position: 'left' },
        { to: '/blog', label: '블로그', position: 'left' },
        { href: 'https://heymoa.app', label: 'heymoa.app', position: 'right' },
      ],
    },

    footer: {
      style: 'dark',
      links: [
        {
          title: '아키텍처',
          items: [
            { label: '개요', to: '/' },
            { label: '아키텍처 인덱스', to: '/architecture/' },
            { label: '다이어그램 색인', to: '/diagrams' },
          ],
        },
        {
          title: '기록',
          items: [
            { label: '설계 결정 (ADR)', to: '/adr/' },
            { label: '기술 블로그', to: '/blog' },
            { label: '저장소', href: REPO_URL },
          ],
        },
        {
          title: '서비스',
          items: [
            { label: 'heymoa.app', href: 'https://heymoa.app' },
          ],
        },
      ],
      copyright: `© ${new Date().getFullYear()} HeyMoa · team-minswon`,
    },

    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['kotlin', 'java', 'python', 'bash', 'yaml', 'json', 'sql'],
    },

    // 다이어그램도 본문과 같은 글꼴로. 기본 trebuchet 은 한글 대체 글꼴로 떨어져
    // 노드 안 글자만 다른 서체로 보인다. 나머지는 mermaid 기본값이다.
    mermaid: {
      options: {
        maxTextSize: 90000,
        layout: 'elk',
        fontFamily: "'Pretendard Variable', Pretendard, -apple-system, 'Apple SD Gothic Neo', sans-serif",
      },
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
