import OriginalMermaid from '@theme-original/Mermaid';
import type MermaidType from '@theme/Mermaid';
import type { WrapperProps } from '@docusaurus/types';
import DiagramShell from '@site/src/components/DiagramShell';

/**
 * mermaid 블록도 draw.io 그림과 같은 껍데기에 담는다 — 확대·이동·전체화면.
 *
 * 강조(올리면 이웃만 남기)는 없다. draw.io 그림은 빌드 때 `.drawio` 에서 뽑은
 * 그래프를 옆에 두지만, mermaid 는 브라우저에서 그려져 그럴 자리가 없다.
 */
type Props = WrapperProps<typeof MermaidType>;

export default function Mermaid(props: Props) {
  return (
    <DiagramShell label="다이어그램" title="⌘/Ctrl + 휠로 확대">
      <OriginalMermaid {...props} />
    </DiagramShell>
  );
}
