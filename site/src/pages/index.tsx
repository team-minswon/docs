import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';
import type { ReactNode } from 'react';

/**
 * 홈은 손으로 쓴다. 저장소 `README.md` 와는 별개다 —
 * README 는 저장소를 여는 사람에게, 이 페이지는 사이트를 여는 사람에게 말한다.
 *
 * **보여줄 것만 둔다.** 저장소 운영 규칙이나 문서 작성 원칙은 여기 오지 않는다.
 * 제품 이야기는 저장소 `product/overview.md` 에서 줄여 온 것이고, 여기서 사실을 새로 만들지 않는다.
 */

/** 제품이 서는 자리 넷. 출처는 `product/overview.md` § 사용 경험은 어떻게 이어지는가. */
const MOMENTS = [
  {
    when: '회의 전',
    what: '최근 결정, 아직 안 끝난 일, 이번 논의와 부딪힐 변경을 짚어 준다. 사전 자료가 없어도 그냥 시작할 수 있다.',
  },
  {
    when: '회의 중',
    what: '발화와 화자를 기록하고 안건 · 질문 · 결정 후보 · 근거로 정리해 참석자 모두에게 같은 화면으로 보여 준다.',
  },
  {
    when: '회의 후',
    what: '결정과 할 일 후보를 원래 발언과 나란히 놓고 고치거나 기각한다. 사람이 승인해야 기억에 남는다.',
  },
  {
    when: '회의 사이',
    what: '지금 유효한 것과 그것이 바뀌어 온 과정을 묻는다. 승인한 일만 외부 도구로 나가고 실행 결과가 되돌아온다.',
  },
] as const;

/** 아키텍처 문서가 답하는 질문. 저장소 `architecture/README.md` 와 같은 문장을 쓴다. */
const ENTRY = [
  ['사용자는 어디서 무엇을 할 수 있는가', '정보 구조 (IA)', '/architecture/information-architecture/'],
  ['코드와 애플리케이션의 책임을 어떻게 나눌 것인가', '애플리케이션 아키텍처 (AA)', '/architecture/application-architecture/'],
  ['실행 중인 시스템들이 어떻게 협력하는가', '시스템 아키텍처 (SA)', '/architecture/system-architecture/'],
  ['이것을 실제 환경에 어떻게 배포할 것인가', '클라우드 아키텍처 (CA)', '/architecture/cloud-architecture/'],
  ['그래서 무엇이 어떤 순서로 일어나는가', '회의 생명주기', '/architecture/meeting-lifecycle/'],
  ['왜 그렇게 정했고 무엇을 대신 버렸나', '설계 결정 (ADR)', '/adr/'],
] as const;

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();

  return (
    <Layout title="개요" description="HeyMoa 기술 문서 — 아키텍처와 설계 결정">
      <main className="container margin-vert--xl">
        <div className="row">
          <div className="col col--10 col--offset-1">
            <Heading as="h1">{siteConfig.title}</Heading>
            <p className="hero__subtitle">
              회의를 받아 적는 데서 멈추지 않고, 그 자리에서 나온 결정과 할 일을 프로젝트의 현재 상태와
              실제 실행으로 이어 준다.
            </p>
            <p>
              회의록이 없어서 생기는 문제가 아니다. 기록이 있어도 회의가 거듭되면 <b>왜 그렇게 정했는지</b>가
              떨어져 나가고, 다음 회의는 지난 회의의 결과가 아니라 각자의 기억에서 다시 시작한다.
              HeyMoa 는 이것을 회의 한 건의 요약 문제가 아니라 <b>회의와 회의 사이가 끊기는 문제</b>로 본다.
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

            <Heading as="h2">제품이 서는 자리</Heading>
            <div className="row margin-top--md">
              {MOMENTS.map(({ when, what }) => (
                <div className="col col--3" key={when}>
                  <div className="card padding--md margin-bottom--md" style={{ height: '100%' }}>
                    <Heading as="h3" className="margin-bottom--xs">
                      {when}
                    </Heading>
                    <p className="margin-bottom--none">{what}</p>
                  </div>
                </div>
              ))}
            </div>

            <Heading as="h2">어디부터 읽나</Heading>
            <table>
              <thead>
                <tr>
                  <th>핵심 질문</th>
                  <th>문서</th>
                </tr>
              </thead>
              <tbody>
                {ENTRY.map(([question, name, href]) => (
                  <tr key={href}>
                    <td>{question}</td>
                    <td>
                      <Link to={href}>{name}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </Layout>
  );
}
