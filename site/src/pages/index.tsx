import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Mermaid from '@theme/Mermaid';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import type { ReactNode } from 'react';

const SYSTEM = `flowchart LR
    U(["진행자 · 참여자 · ADMIN"])
    CDN["Vercel Edge<br/>heymoa.app"]
    NGX["nginx + Certbot<br/>api.heymoa.app"]
    WEB["heymoa-web<br/>Next.js 16 · React 19"]
    SRV["heymoa-server<br/>Kotlin · Spring Boot 3.5"]
    AI["heymoa-ai<br/>FastAPI · LangGraph"]
    DB1[("heymoa<br/>PostgreSQL · 원본")]
    DB2[("heymoa_ai<br/>pgvector · 파생")]
    EXT["외부 시스템 8종"]

    U --> CDN
    CDN --> WEB
    WEB -->|"REST · STOMP · SSE"| NGX
    NGX --> SRV
    SRV --> DB1
    SRV -->|"분석 push · 채팅 relay"| AI
    AI -->|"callback · 컨텍스트 pull"| SRV
    AI --> DB2
    SRV --> EXT
    AI --> EXT

    classDef web fill:#e8f1fa,stroke:#4a7fb0,color:#1c1917
    classDef srv fill:#e6f7f1,stroke:#2f8f74,color:#1c1917
    classDef ai fill:#f0ebf8,stroke:#7a5fa8,color:#1c1917
    classDef db fill:#fdefe5,stroke:#b5713f,color:#1c1917
    classDef ext fill:#f0efed,stroke:#777169,color:#1c1917
    classDef edge fill:#fbeef1,stroke:#b06a7e,color:#1c1917
    classDef actor fill:#ffffff,stroke:#292524,color:#1c1917

    class WEB web
    class SRV srv
    class AI ai
    class DB1,DB2 db
    class EXT ext
    class CDN,NGX edge
    class U actor`;

const SERVICES = [
  {
    name: 'heymoa-web',
    stack: 'Next.js 16 · React 19',
    why: '브라우저 능력(마이크·AudioWorklet)이 필요하고 화면 수명주기가 서버와 다르다. 영속 저장소를 갖지 않는다.',
  },
  {
    name: 'heymoa-server',
    stack: 'Kotlin · Spring Boot 3.5 · 도메인 12',
    why: '인증·권한·도메인 상태가 한 곳에 모여야 감사와 잠금이 성립한다. public edge 전부를 혼자 진다.',
  },
  {
    name: 'heymoa-ai',
    stack: 'Python · FastAPI · LangGraph',
    why: 'LLM 호출은 초 단위로 느리고 실패율이 다르다. 202로 끊고 callback으로 되돌려준다.',
  },
];

const ENTRY = [
  ['사용자가 무엇을 보나, URL은 어떻게 생겼나', 'Information Architecture', '/architecture/information-architecture/'],
  ['코드를 어디에 넣나, 이 import가 허용되나', 'Application Architecture', '/architecture/application-architecture/'],
  ['무엇이 무엇과 붙어 있나, 왜 여기서 끊겼나', 'System Architecture', '/architecture/system-architecture/'],
  ['어디에 떠 있나, 배포는 어떻게 되나', 'Cloud Architecture', '/architecture/cloud-architecture/'],
  ['데이터가 어디서 나서 어디로 흐르나', 'Data Architecture', '/architecture/data-architecture/'],
  ['API·이벤트 스키마', '계약', '/contracts/'],
  ['계약을 어떻게 쓰나 (식별자·오류·멱등성·SSE 종료)', '인터페이스 규약', '/interfaces/'],
  ['도메인 용어와 권한', '도메인 모델', '/domain/domain-model'],
  ['왜 그렇게 정했나', 'ADR', '/adr/'],
  ['누가 무엇을 맡나', '역할분담', '/team/'],
] as const;

const OPEN = [
  [
    '①',
    'AI 산출물의 원문 근거 연결이 아직 없다',
    '제품 원칙이자 차별화의 본체. 설계(APP-391)는 끝났고 구현 전',
    'IA §7',
    '/architecture/information-architecture/',
  ],
  [
    '②',
    'server → ai 경계에 애플리케이션 인증이 없다',
    '지금은 보안그룹 하나가 막고 있다',
    'SA §4·§12',
    '/architecture/system-architecture/',
  ],
  [
    '③',
    '앱 인스턴스 1개가 기능 정확성의 조건이다',
    'enableSimpleBroker는 JVM 내부 브로커라 스케일아웃하면 팬아웃이 조용히 반쪽 난다',
    'SA §10',
    '/architecture/system-architecture/',
  ],
  [
    '④',
    'IaC가 없다',
    '운영 형상이 콘솔에만 있어 재생성이 전부 수작업이다',
    'CA §3·§8',
    '/architecture/cloud-architecture/',
  ],
] as const;

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();

  return (
    <Layout
      title="개요"
      description="HeyMoa 기술 문서 — 아키텍처 · 계약 · 설계 결정"
    >
      <main className="container margin-vert--xl">
        <div className="row">
          <div className="col col--10 col--offset-1">
            <Heading as="h1">{siteConfig.title}</Heading>
            <p className="hero__subtitle">
              회의를 녹음하면 실시간으로 전사되고, 끝나면 개요·액션아이템·결정으로 정리된다.
              정리된 회의록 위에서 챗봇에게 물어보고, 답을 Linear 이슈나 GitHub 이슈로 바로 내보낸다.
            </p>

            <div className="margin-vert--lg">
              <Link className="button button--primary button--lg margin-right--sm" to="/architecture/">
                아키텍처 보기
              </Link>
              <Link className="button button--secondary button--lg margin-right--sm" to="/adr/">
                설계 결정
              </Link>
              <Link className="button button--secondary button--lg" href="https://heymoa.app">
                heymoa.app
              </Link>
            </div>

            <div className="alert alert--secondary margin-bottom--lg" role="note">
              이 사이트는 <b>지금 무엇이 어떻게 서 있는가</b>를 적은 것이다. 기능이 구현돼 있다는
              사실이 제품 방향의 근거가 되지는 않는다 — MVP 1은 완성된 제품이 아니라 PoC·베타테스트였다.
            </div>

            <Heading as="h2">시스템</Heading>
            <Mermaid value={SYSTEM} />

            <div className="row margin-top--md">
              {SERVICES.map((s) => (
                <div className="col col--4" key={s.name}>
                  <div className="card padding--md margin-bottom--md" style={{ height: '100%' }}>
                    <Heading as="h3" className="margin-bottom--xs">
                      <code>{s.name}</code>
                    </Heading>
                    <p className="text--italic margin-bottom--sm">{s.stack}</p>
                    <p className="margin-bottom--none">{s.why}</p>
                  </div>
                </div>
              ))}
            </div>

            <Heading as="h2">어디부터 읽나</Heading>
            <table>
              <thead>
                <tr>
                  <th>궁금한 것</th>
                  <th>문서</th>
                </tr>
              </thead>
              <tbody>
                {ENTRY.map(([q, name, href]) => (
                  <tr key={href + q}>
                    <td>{q}</td>
                    <td>
                      <Link to={href}>{name}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <Heading as="h2">지금 열려 있는 큰 것 넷</Heading>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>무엇</th>
                  <th>어디에</th>
                </tr>
              </thead>
              <tbody>
                {OPEN.map(([n, what, detail, where, href]) => (
                  <tr key={n}>
                    <td>{n}</td>
                    <td>
                      <b>{what}</b> — {detail}
                    </td>
                    <td>
                      <Link to={href}>{where}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p>
              <b>추정을 사실로 승격하지 않는다.</b> 각 문서는 확인한 사실 / 설계 전제(뒤집힐 조건과 함께) /
              미확인을 구분해서 적는다.
            </p>
          </div>
        </div>
      </main>
    </Layout>
  );
}
