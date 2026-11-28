const steps = [
    ["Entender", "Escuchamos el contexto, los procesos y las restricciones de tu negocio."],
    ["Definir", "Acordamos viabilidad, alcance, entregables y criterios para evaluar el resultado."],
    ["Construir y validar", "Proponemos avances revisables para contrastar la solución con la necesidad real."],
    ["Entregar y acompañar", "Documentamos y acordamos la transferencia y el soporte que requiera el proyecto."],
];
export function ProcessSection() { return <section id="metodologia" className="section-space"><div className="section-shell"><div className="section-heading split-heading"><div><p className="eyebrow">CÓMO TRABAJAMOS</p><h2>Un proceso claro.<br /><span>Un siguiente paso concreto.</span></h2></div><p>Una forma de trabajo por etapas, con puntos de revisión y expectativas acordadas desde el inicio.</p></div><ol className="process-grid">{steps.map(([title, text]) => <li key={title}><span className="process-marker" aria-hidden="true"/><h3>{title}</h3><p>{text}</p></li>)}</ol></div></section>; }
