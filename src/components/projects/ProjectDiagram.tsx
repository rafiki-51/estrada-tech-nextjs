import { useId } from "react";
import type { ProjectDiagramData } from "@/types/project";
import styles from "./projects.module.css";

const kindLabels: Record<ProjectDiagramData["kind"], string> = {
  functional: "Flujo funcional", logical: "Arquitectura lógica", network: "Topología conceptual",
  dimensional: "Modelo dimensional", build: "Construcción de imágenes", deployment: "Flujo de despliegue", kubernetes: "Configuración declarativa",
};

function labelLines(label: string) {
  const lines: string[] = [];
  for (const word of label.split(" ")) {
    if (!lines.length || `${lines[lines.length - 1]} ${word}`.length > 23) lines.push(word);
    else lines[lines.length - 1] += ` ${word}`;
  }
  return lines;
}

export function ProjectDiagram({ diagram }: { diagram: ProjectDiagramData }) {
  const id = useId();
  const nodeById = new Map(diagram.nodes.map(node => [node.id, node]));
  return <figure className={styles.diagram}>
    <figcaption id={`${id}-caption`}><span className={styles.diagramKind}>{kindLabels[diagram.kind]}</span><h3>{diagram.title}</h3><p>{diagram.description}</p></figcaption>
    <svg className={styles.diagramSvg} viewBox={`0 0 ${diagram.width} ${diagram.height}`} role="img" aria-labelledby={`${id}-title ${id}-description`} focusable="false">
      <title id={`${id}-title`}>{diagram.title}</title>
      <desc id={`${id}-description`}>{diagram.description} {diagram.edges.map(edge => `${nodeById.get(edge.from)?.label} ${edge.control ? "gestiona" : "se conecta con"} ${nodeById.get(edge.to)?.label}${edge.label ? `: ${edge.label}` : ""}.`).join(" ")}</desc>
      <defs><marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" /></marker></defs>
      {diagram.edges.map((edge, index) => {
        const from = nodeById.get(edge.from);
        const to = nodeById.get(edge.to);
        if (!from || !to) return null;
        const dx = to.x - from.x, dy = to.y - from.y;
        // Fixed-size nodes and explicit authored positions; no automatic layout.
        const boundary = Math.min(dx ? 110 / Math.abs(dx) : Infinity, dy ? 40 / Math.abs(dy) : Infinity);
        const x1 = from.x + dx * boundary, y1 = from.y + dy * boundary;
        const x2 = to.x - dx * boundary, y2 = to.y - dy * boundary;
        return <g key={`${edge.from}-${edge.to}-${index}`} className={edge.control ? styles.controlEdge : styles.dataEdge}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} markerEnd={`url(#${id}-arrow)`} />
          {edge.label && <text x={(x1 + x2) / 2 + 8} y={(y1 + y2) / 2 - 10}>{edge.label}</text>}
        </g>;
      })}
      {diagram.nodes.map(node => {
        const lines = labelLines(node.label);
        return <g key={node.id} className={styles.diagramNode} transform={`translate(${node.x}, ${node.y})`}>
          <rect x="-110" y="-40" width="220" height="80" rx="10" />
          <text textAnchor="middle">{lines.map((line, index) => <tspan key={index} x="0" y={(index - (lines.length - 1) / 2) * 22 + 6}>{line}</tspan>)}</text>
        </g>;
      })}
    </svg>
    <div className={styles.diagramText}><ul>{diagram.nodes.map(node => <li key={node.id}>{node.label}</li>)}</ul><ul>{diagram.edges.map((edge, index) => <li key={index}>{nodeById.get(edge.from)?.label} → {nodeById.get(edge.to)?.label}{edge.control ? " (gestión de réplicas)" : ""}{edge.label ? `: ${edge.label}` : ""}</li>)}</ul></div>
    <p className={styles.conceptualCaption}>Representación conceptual simplificada.</p>
  </figure>;
}
