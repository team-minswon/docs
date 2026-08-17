import TechnologyIcon, { technologiesInText } from './TechnologyIcon';
import styles from './styles.module.css';

export default function BoundaryLabel({ label, offsetY }: { label: string; offsetY?: number }) {
  const technologies = technologiesInText(label);
  return (
    <span className={styles.boundaryLabel} style={offsetY === undefined ? undefined : { marginTop: offsetY }}>
      <span>{label}</span>
      {technologies.length ? (
        <span className={styles.boundaryTechnologies} aria-label="영역 기술">
          {technologies.map((technology) => <TechnologyIcon key={technology} technology={technology} />)}
        </span>
      ) : null}
    </span>
  );
}
