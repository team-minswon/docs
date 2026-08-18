import type { ComponentType, SVGProps } from 'react';
import langGraphIcon from './assets/langgraph.svg';
import openAiIcon from './assets/openai.svg';
import cloudflareIcon from 'simple-icons/icons/cloudflare.svg';
import fastapiIcon from 'simple-icons/icons/fastapi.svg';
import githubIcon from 'simple-icons/icons/github.svg';
import grafanaIcon from 'simple-icons/icons/grafana.svg';
import kotlinIcon from 'simple-icons/icons/kotlin.svg';
import linearIcon from 'simple-icons/icons/linear.svg';
import nextjsIcon from 'simple-icons/icons/nextdotjs.svg';
import postgresqlIcon from 'simple-icons/icons/postgresql.svg';
import redisIcon from 'simple-icons/icons/redis.svg';
import springBootIcon from 'simple-icons/icons/springboot.svg';
import vercelIcon from 'simple-icons/icons/vercel.svg';
import styles from './styles.module.css';

export type TechnologyId =
  | 'Next.js'
  | 'Spring Boot'
  | 'Kotlin'
  | 'FastAPI'
  | 'LangGraph'
  | 'PostgreSQL'
  | 'Redis'
  | 'GitHub'
  | 'Linear'
  | 'OpenAI'
  | 'Cloudflare'
  | 'Vercel'
  | 'Grafana';

type BrandIcon = {
  source: ComponentType<SVGProps<SVGSVGElement> & { title?: string }>;
  color: string;
};

const BRAND_ICONS: Partial<Record<TechnologyId, BrandIcon>> = {
  'Next.js': { source: nextjsIcon, color: '#111827' },
  'Spring Boot': { source: springBootIcon, color: '#6DB33F' },
  Kotlin: { source: kotlinIcon, color: '#7F52FF' },
  FastAPI: { source: fastapiIcon, color: '#009688' },
  PostgreSQL: { source: postgresqlIcon, color: '#4169E1' },
  Redis: { source: redisIcon, color: '#FF4438' },
  GitHub: { source: githubIcon, color: '#24292F' },
  Linear: { source: linearIcon, color: '#5E6AD2' },
  LangGraph: { source: langGraphIcon, color: '#1C3C3C' },
  OpenAI: { source: openAiIcon, color: '#111827' },
  Cloudflare: { source: cloudflareIcon, color: '#F38020' },
  Vercel: { source: vercelIcon, color: '#111827' },
  Grafana: { source: grafanaIcon, color: '#F46800' },
};

const DETECTABLE_TECHNOLOGIES: readonly TechnologyId[] = [
  'Spring Boot',
  'PostgreSQL',
  'Cloudflare',
  'LangGraph',
  'Next.js',
  'FastAPI',
  'Grafana',
  'Kotlin',
  'GitHub',
  'Linear',
  'OpenAI',
  'Vercel',
  'Redis',
];

export function technologiesInText(text: string): TechnologyId[] {
  const normalized = text.toLocaleLowerCase();
  return DETECTABLE_TECHNOLOGIES
    .map((technology) => ({
      technology,
      index: normalized.indexOf(technology.toLocaleLowerCase()),
    }))
    .filter((match) => match.index >= 0)
    .sort((a, b) => a.index - b.index || b.technology.length - a.technology.length)
    .map((match) => match.technology);
}

export default function TechnologyIcon({ technology }: { technology: TechnologyId }) {
  const icon = BRAND_ICONS[technology];
  if (!icon) {
    return (
      <span className={styles.technologyFallback} data-technology-fallback="true">
        {technology}
      </span>
    );
  }

  const source = icon.source as unknown;
  if (typeof source === 'string') {
    return (
      <span
        className={styles.technologyIcon}
        role="img"
        aria-label={technology}
        title={technology}
        style={{
          backgroundColor: icon.color,
          maskImage: `url(${source})`,
          WebkitMaskImage: `url(${source})`,
        }}
      />
    );
  }

  const Icon = source as ComponentType<SVGProps<SVGSVGElement>>;
  return (
    <span className={styles.technologyIcon} role="img" aria-label={technology} title={technology}>
      <Icon aria-hidden className={styles.technologyGlyph} style={{ color: icon.color }} />
    </span>
  );
}
