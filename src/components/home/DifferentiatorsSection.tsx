import { ServiceIcon } from "@/components/ServiceIcon";
import type { ServiceIcon as IconName } from "@/types/service";
const principles: {
    icon: IconName;
    title: string;
    text: string;
}[] = [
    { icon: "compass", title: "Claridad antes de construir", text: "Problema, alcance y criterios de aceptación definidos para tomar decisiones con contexto." },
    { icon: "shield", title: "Seguridad desde el diseño", text: "Identidad, accesos y protección de información considerados desde las primeras decisiones." },
    { icon: "code", title: "Continuidad después de entregar", text: "Documentación, transferencia de conocimiento y decisiones que faciliten el mantenimiento." },
];
export function DifferentiatorsSection() { return <section className="section-space approach-section"><div className="section-shell approach-grid"><div className="section-heading"><p className="eyebrow">NUESTRO CRITERIO</p><h2>La solución empieza<br />por hacer las<br /><span>preguntas correctas.</span></h2><p>No todos los problemas necesitan más tecnología. Primero entendemos qué debe cambiar y qué vale la pena construir.</p></div><div>{principles.map(item => <article className="principle" key={item.title}><ServiceIcon name={item.icon}/><div><h3>{item.title}</h3><p>{item.text}</p></div></article>)}</div></div></section>; }
