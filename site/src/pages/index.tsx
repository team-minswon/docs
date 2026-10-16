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

/**
 * 이 저장소가 내놓는 문서.
 *
 * 아키텍처 넷은 **순서가 뜻을 가진다** — IA 에서 CA 로 내려갈수록 구체적이고,
 * 그 순서가 곧 의존 순서다. 그래서 약칭을 왼쪽에 세워 층으로 읽히게 둔다.
 * 흐름 둘은 대등하므로 층 표시를 붙이지 않는다.
 */
const SECTIONS = [
  {
    name: "아키텍처",
    href: "/architecture/",
    items: [
      { tag: "IA", label: "정보 구조", href: "/architecture/information-architecture/" },
      { tag: "AA", label: "애플리케이션 아키텍처", href: "/architecture/application-architecture/" },
      { tag: "SA", label: "시스템 아키텍처", href: "/architecture/system-architecture/" },
      { tag: "CA", label: "클라우드 아키텍처", href: "/architecture/cloud-architecture/" },
    ],
  },
  {
    name: "핵심 흐름",
    href: "/flows/",
    items: [
      { label: "회의 처리 흐름", href: "/flows/meeting-lifecycle/" },
      { label: "AI 실행 구조", href: "/flows/ai-agent/" },
      { label: "회의 중 실시간 처리", href: "/flows/ai-live/" },
      { label: "에이전트 채팅", href: "/flows/ai-chat/" },
      { label: "회의 뒤 분석", href: "/flows/ai-analysis/" },
      { label: "AI 평가 방법론과 실험", href: "/flows/ai-evaluation/" },
    ],
  },
  {
    name: "설계 결정 (ADR)",
    href: "/adr/",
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

            <Heading as="h2" className="margin-top--xl">
              산출물
            </Heading>

            <div className="hm-outputs">
              {SECTIONS.map(({ name, href, items }) => (
                <section className="hm-output" key={href}>
                  <Link className="hm-output__head" to={href}>
                    {name}
                  </Link>

                  {items.length > 0 && (
                    <ul className="hm-output__list">
                      {items.map((item) => (
                        <li key={item.href}>
                          <Link className="hm-item" to={item.href}>
                            {"tag" in item && <span className="hm-item__tag">{item.tag}</span>}
                            <span className="hm-item__label">{item.label}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
