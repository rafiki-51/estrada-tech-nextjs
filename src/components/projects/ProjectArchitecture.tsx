import type { ProjectDetails } from "@/types/project";
import { ProjectDiagram } from "./ProjectDiagram";

// Compatibility for earlier content while new diagrams use explicit variants.
export function ProjectArchitecture({ steps }: { steps: NonNullable<ProjectDetails["architectureFlow"]> }) {
  if (!steps.length) return null;
  return <ProjectDiagram diagram={{
    id: "legacy-flow", kind: "functional", title: "Organización funcional",
    description: steps.map(step => `${step.title}: ${step.description}`).join(" "),
    width: 800, height: steps.length * 140,
    nodes: steps.map((step, index) => ({ id: String(index), label: step.title, x: 400, y: 65 + index * 140 })),
    edges: steps.slice(1).map((_, index) => ({ from: String(index), to: String(index + 1) })),
  }} />;
}
