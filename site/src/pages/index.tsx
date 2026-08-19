import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import Layout from "@theme/Layout";
import Heading from "@theme/Heading";
import type { ReactNode } from "react";

/**
 * 홈은 손으로 쓴다. 저장소 `README.md` 와는 별개다 —
 * README 는 저장소를 여는 사람에게, 이 페이지는 사이트를 여는 사람에게 말한다.
 *
 * **보여줄 것만 둔다.** 저장소 운영 규칙이나 문서 작성 원칙은 여기 오지 않는다.
 */

/** 이 저장소가 내놓는 문서. 관점별 구조 넷, 처리 흐름 둘, 그 결정 기록. */
const OUTPUTS = [
  {
    group: "아키텍처",
    href: "/architecture/",
    items: [
      ["정보 구조 (IA)", "/architecture/information-architecture/"],
      ["애플리케이션 아키텍처 (AA)", "/architecture/application-architecture/"],
      ["시스템 아키텍처 (SA)", "/architecture/system-architecture/"],
      ["클라우드 아키텍처 (CA)", "/architecture/cloud-architecture/"],
    ],
  },
  {
    group: "핵심 흐름도",
    href: "/flows/",
    items: [
      ["회의 처리 흐름", "/flows/meeting-lifecycle/"],
      ["AI Agent 실행 구조", "/flows/ai-agent/"],
    ],
  },
  {
    group: "설계 결정 (ADR)",
    href: "/adr/",
    items: [],
  },
  {
    group: "다이어그램",
    href: "/diagrams",
    items: [],
  },
] as const;

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();

  return (
    <Layout title="개요" description="HeyMoa 기술 문서 — 아키텍처와 설계 결정">
      <main className="container margin-vert--xl">
        <div className="row">
          <div className="col col--10 col--offset-1">
            <Heading as="h1">{siteConfig.title}</Heading>
            <Heading as="h2" className="hero__subtitle">
              회의를 가치있게,
              <br />
              회의 전 / 중 / 후 맥락을 관리합니다.
            </Heading>

            <div className="margin-vert--lg">
              <Link
                className="button button--primary button--lg margin-right--sm"
                to="/architecture/"
              >
                아키텍처 보기
              </Link>
              <Link
                className="button button--secondary button--lg margin-right--sm"
                to="/adr/"
              >
                설계 결정
              </Link>
              <Link
                className="button button--secondary button--lg"
                href="https://heymoa.app"
              >
                heymoa.app
              </Link>
            </div>

            <Heading as="h2">산출물</Heading>
            <ul>
              {OUTPUTS.map(({ group, href, items }) => (
                <li key={group}>
                  {href ? <Link to={href}>{group}</Link> : group}
                  {items.length > 0 && (
                    <ul>
                      {items.map(([name, itemHref]) => (
                        <li key={itemHref}>
                          <Link to={itemHref}>{name}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </Layout>
  );
}
