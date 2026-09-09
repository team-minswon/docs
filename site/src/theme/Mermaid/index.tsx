import OriginalMermaid from '@theme-original/Mermaid';
import type MermaidType from '@theme/Mermaid';
import type { WrapperProps } from '@docusaurus/types';
import DiagramShell from '@site/src/components/DiagramShell';

/**
 * mermaid 블록도 draw.io 그림과 같은 껍데기에 담는다 — 확대·이동·전체화면.
 *
 * 강조(누르면 이웃만 남기)는 아직 없다. draw.io 는 SVG 에 원본 XML 이 실려 있어
 * 연결을 읽을 수 있지만 mermaid SVG 에는 그 정보가 없다.
 */
type Props = WrapperProps<typeof MermaidType>;

export default function Mermaid(props: Props) {
  return (
    <DiagramShell label="다이어그램" title="끌어서 이동 · ⌘/Ctrl + 휠로 확대">
      <OriginalMermaid {...props} />
    </DiagramShell>
  );
}
