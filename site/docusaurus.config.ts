import type * as Preset from '@docusaurus/preset-classic';
import type { Config } from '@docusaurus/types';
import { themes as prismThemes } from 'prism-react-renderer';

const config: Config = {
  title: 'HeyMoa 기술 문서',
  tagline: '회의가 끝나면 정리는 이미 끝나 있다',
  favicon: 'img/favicon.ico',

  headTags: [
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

  // mermaid 흐름도에 노드 클릭 탐색 + 전체화면을 붙인다
  clientModules: ['./src/js/mermaid-explorer.js'],

  markdown: {
    mermaid: true,
    // format 을 'detect'(CommonMark) 로 두면 mermaid remark 플러그인이 돌지 않아
    // 다이어그램이 **에러 없이 조용히 사라진다.** MDX 를 유지한다.
    // 대신 문서에 꺾쇠 표기(`<결정>`)를 쓸 때는 반드시 코드 스팬으로 감싼다.
    hooks: { onBrokenMarkdownLinks: 'warn' },
  },
  themes: [
    '@docusaurus/theme-mermaid',
    [
      // 정적 빌드 타임 인덱스. Algolia 신청 없이 동작한다.
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        language: ['ko', 'en'],
        indexBlog: true,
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
          routeBasePath: '/', // 문서가 사이트 루트다. 별도 랜딩 페이지를 두지 않는다.
          sidebarPath: './sidebars.ts',
          // ADR 은 번호가 곧 식별자다. /adr/0001-... 로 남긴다
          numberPrefixParser: false,
          showLastUpdateTime: true,
          showLastUpdateAuthor: true,
          editUrl: 'https://github.com/team-minswon/docs/tree/main/',
        },
        blog: {
          path: 'blog',
          routeBasePath: 'blog',
          blogTitle: '기술 블로그',
          blogDescription: 'HeyMoa를 만들면서 부딪힌 것들',
          blogSidebarTitle: '최근 글',
          blogSidebarCount: 20,
          showReadingTime: true,
          onUntruncatedBlogPosts: 'ignore',
          editUrl: 'https://github.com/team-minswon/docs/tree/main/',
        },
        theme: {
          customCss: ['./src/css/custom.css', './src/css/mermaid-explorer.css'],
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
        { type: 'docSidebar', sidebarId: 'contracts', label: '계약', position: 'left' },
        { type: 'docSidebar', sidebarId: 'adr', label: 'ADR', position: 'left' },
        { to: '/team/', label: '역할분담', position: 'left' },
        { to: '/blog', label: '기술 블로그', position: 'left' },
        { href: 'https://heymoa.app', label: 'heymoa.app', position: 'right' },
      ],
    },

    footer: {
      style: 'dark',
      links: [
        {
          title: '문서',
          items: [
            { label: '개요', to: '/' },
            { label: 'System Architecture', to: '/architecture/system-architecture' },
            { label: '인터페이스 규약', to: '/interfaces/' },
            { label: 'ADR', to: '/adr/' },
          ],
        },
        {
          title: '팀',
          items: [
            { label: '역할분담', to: '/team/' },
            { label: '기술 블로그', to: '/blog' },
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

    // 큰 다이어그램이 잘리지 않게 텍스트 상한만 올린다 (그 외는 기본값)
    mermaid: { options: { maxTextSize: 90000, layout: 'elk' } },
  } satisfies Preset.ThemeConfig,
};

export default config;
