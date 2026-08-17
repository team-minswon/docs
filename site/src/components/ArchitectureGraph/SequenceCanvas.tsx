import type { SequenceDiagram } from '../../graphs/schema';
import { messageGeometry } from '../../graphs/sequence-layout';
import type { GraphRendererProps } from './types';
import styles from './styles.module.css';

export default function SequenceCanvas({ diagram, state, onSelect }: GraphRendererProps) {
  const sequence = diagram as SequenceDiagram;
  const selected = state.selectedNodeId;
  return (
    <div className={styles.sequence} data-architecture-view="sequence" role="img" aria-label={`${diagram.title} 시퀀스`}>
      <div className={styles.sequenceActors} style={{ gridTemplateColumns: `repeat(${sequence.actors.length}, minmax(150px, 1fr))` }}>
        {sequence.actors.map((actor) => (
          <button key={actor.id} type="button" className={`${styles.actor} ${selected && selected !== actor.id ? styles.dimmed : ''}`} onClick={() => onSelect(actor.id)}>
            {actor.label}
          </button>
        ))}
      </div>
      <ol className={styles.messages}>
        {sequence.steps.map((step) => step.type === 'section' ? (
          <li key={step.id} className={styles.sequenceSection}><span>{step.variant}</span>{step.label}</li>
        ) : (() => {
          const sourceIndex = sequence.actors.findIndex((actor) => actor.id === step.source);
          const targetIndex = sequence.actors.findIndex((actor) => actor.id === step.target);
          const geometry = messageGeometry(sourceIndex, targetIndex, sequence.actors.length);
          return (
            <li key={step.id} className={`${styles.message} ${selected && selected !== step.source && selected !== step.target ? styles.dimmed : ''}`}>
              <span className={styles.messageEndpoint} style={{ left: `${geometry.from}%` }}>{sequence.actors[sourceIndex]?.label ?? step.source}</span>
              <span className={`${styles.messageTrack} ${step.dashed ? styles.dashed : ''} ${geometry.reverse ? styles.reverse : ''} ${geometry.self ? styles.selfMessage : ''}`} style={{ left: `${geometry.left}%`, width: `${geometry.width}%` }} aria-hidden="true" />
              <span className={styles.messageLabel} style={{ left: `${geometry.left + geometry.width / 2}%` }}>{step.label}</span>
              <span className={styles.messageEndpoint} style={{ left: `${geometry.to}%` }}>{sequence.actors[targetIndex]?.label ?? step.target}</span>
            </li>
          );
        })())}
      </ol>
    </div>
  );
}
