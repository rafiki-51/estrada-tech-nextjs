import type { ServicePageContent } from "@/types/service-page";

export const technologyConsulting: ServicePageContent = {
  serviceId: "consulting",
  hero: {
    graphic: "consulting", title: "Mejores decisiones tecnológicas. Una dirección más clara.", highlight: "Una dirección más clara",
    description: "Te ayudamos a evaluar alternativas, gestionar riesgos y definir estrategias tecnológicas alineadas con los objetivos, recursos y necesidades de tu empresa.",
    primaryLabel: "Hablemos de tu proyecto", secondaryLabel: "Explorar servicios",
  },
  needsIntro: "La consultoría puede contratarse de manera independiente, sin obligación de contratar posteriormente desarrollo o implementación. Sus entregables te permiten decidir si avanzar, ajustar o posponer una iniciativa.",
  catalogHeading: { title: "Alternativas con contexto.", accent: "Decisiones fundamentadas.", description: "Análisis y recomendaciones para orientar tus decisiones tecnológicas. Los entregables se definen según el alcance acordado y pueden utilizarse para planificar o ejecutar con el proveedor que elijas.", examplesLabel: "Ejemplos de aplicación" },
  needs: [
    { title: "Incertidumbre sobre qué tecnologías incorporar", description: "Traducir necesidades del negocio en criterios que permitan comparar soluciones y definir prioridades." },
    { title: "Inversiones difíciles de evaluar", description: "Analizar costos, alternativas y riesgos con supuestos claros antes de comprometer recursos." },
    { title: "Sistemas existentes que necesitan evaluación técnica", description: "Conocer dependencias, brechas y opciones de evolución para decidir qué conservar, integrar o modernizar." },
    { title: "Proyectos que requieren orientación o revisión externa", description: "Revisar planificación, arquitectura y decisiones técnicas para definir cómo continuar con información fundamentada." },
  ],
  catalog: [
    { id: "diagnosis", title: "Diagnóstico tecnológico empresarial", description: "Evaluación de sistemas, procesos y dependencias para conocer la situación actual y sus prioridades.", scope: "Informes de diagnóstico, análisis de brechas entre el estado actual y el deseado, y prioridades de mejora.", icon: "search", capabilityStatus: "pending-validation" },
    { id: "architecture", title: "Arquitectura y diseño de soluciones", description: "Definición de cómo encajan aplicaciones, datos e infraestructura para responder a una necesidad concreta.", scope: "Diagramas de arquitectura y decisiones técnicas documentadas. Arquitectura empresarial para relacionar objetivos, procesos y sistemas; arquitectura de soluciones para diseñar una solución específica.", icon: "enterprise", capabilityStatus: "pending-validation" },
    { id: "technology-selection", title: "Evaluación y selección de tecnologías", description: "Comparación de alternativas según requerimientos, recursos y restricciones de tu empresa.", scope: "Matrices de evaluación, comparativas técnicas y recomendaciones fundamentadas con criterios explícitos.", icon: "alternatives", capabilityStatus: "pending-validation" },
    { id: "feasibility", title: "Estudios de viabilidad tecnológica", description: "Análisis de factibilidad técnica, económica y operativa para entender las condiciones necesarias para avanzar.", scope: "Estudios de viabilidad con escenarios, dependencias, restricciones y riesgos de las alternativas evaluadas.", icon: "feasibility", capabilityStatus: "pending-validation" },
    { id: "it-strategy", title: "Planificación estratégica de TI", description: "Relación entre iniciativas tecnológicas y objetivos empresariales para organizar prioridades y etapas.", scope: "Hojas de ruta tecnológicas, planes de acción y prioridades según recursos y dependencias.", icon: "roadmap", capabilityStatus: "pending-validation" },
    { id: "investment", title: "Evaluación de costos e inversiones tecnológicas", description: "Evaluación económica de alternativas con supuestos, escenarios e incertidumbres documentados.", scope: "Estimaciones de costos, costo total de propiedad (TCO), que incluye adquisición y operación, y retorno estimado de inversión (ROI), sujeto a supuestos y sin garantía de resultados.", icon: "investment", capabilityStatus: "pending-validation" },
    { id: "vendors", title: "Evaluación y selección de proveedores tecnológicos", description: "Definición de criterios y revisión de propuestas para apoyar la selección de proveedores.", scope: "Comparativas de cobertura, soporte, costos y dependencias, junto con preguntas para aclarar condiciones de las propuestas.", icon: "vendor-review", capabilityStatus: "pending-validation" },
    { id: "project-review", title: "Consultoría y revisión de proyectos TI", description: "Revisión de arquitectura, alcance, riesgos y decisiones técnicas antes de continuar o ajustar un proyecto.", scope: "Informes de observaciones, recomendaciones fundamentadas y planes de acción según el alcance de la revisión.", icon: "security-review", capabilityStatus: "pending-validation" },
    { id: "advisory", title: "Asesoría tecnológica continua", description: "Acompañamiento en decisiones tecnológicas mediante revisiones y sesiones con alcance y periodicidad acordados.", scope: "Recomendaciones documentadas, revisión de alternativas y seguimiento de prioridades y próximos pasos.", icon: "advisory", capabilityStatus: "pending-validation" },
  ],
  examplesIntro: "Ejemplos ilustrativos de cómo una evaluación puede ayudar a comparar opciones, priorizar inversiones y decidir los siguientes pasos de un proyecto.",
  exampleLabel: "Ejemplo ilustrativo",
  examples: [
    { title: "Comprar o desarrollar una solución", need: "La empresa necesita elegir entre adquirir una plataforma comercial, contratar un SaaS o desarrollar software a la medida.", solution: "Evaluar requerimientos, alternativas, costos, riesgos y restricciones mediante una comparativa documentada con criterios de decisión.", benefit: "Contar con criterios claros para seleccionar una alternativa.", graphic: "consulting-options" },
    { title: "Planificación de una inversión tecnológica", need: "La empresa necesita modernizar sistemas y cuenta con recursos limitados para abordar todas las iniciativas.", solution: "Diagnosticar la situación actual, priorizar iniciativas y elaborar una hoja de ruta por etapas con estimaciones y dependencias explícitas.", benefit: "Orientar la inversión según prioridades y dependencias.", graphic: "consulting-roadmap" },
    { title: "Evaluación de un proyecto tecnológico", need: "La empresa necesita revisar decisiones antes de continuar con una implementación.", solution: "Analizar arquitectura, alcance, riesgos y documentación, y presentar recomendaciones fundamentadas y próximos pasos.", benefit: "Disponer de una revisión fundamentada para decidir cómo continuar.", graphic: "consulting-review" },
  ],
  criteria: [
    { title: "Alineación estratégica con el negocio", description: "Evaluaciones orientadas por los objetivos, recursos y necesidades de la empresa.", icon: "compass" },
    { title: "Objetividad y evaluación de alternativas", description: "Criterios explícitos, supuestos documentados y comparación de opciones con sus ventajas y limitaciones.", icon: "flow" },
    { title: "Viabilidad técnica, económica y operativa", description: "Análisis de capacidades, costos y condiciones de operación para valorar cada alternativa.", icon: "code" },
    { title: "Gestión de riesgos y sostenibilidad tecnológica", description: "Dependencias, mantenimiento y riesgos considerados para orientar decisiones de continuidad y evolución.", icon: "shield" },
  ],
  process: [
    { title: "Descubrimiento", description: "Entender necesidades, objetivos, contexto y restricciones de la empresa.", icon: "search" },
    { title: "Diseño", description: "Definir el alcance de la evaluación, sus criterios y las alternativas que se analizarán.", icon: "design" },
    { title: "Análisis", description: "Evaluar información, riesgos, costos y escenarios, documentando supuestos y hallazgos.", icon: "data-insight" },
    { title: "Entrega", description: "Presentar recomendaciones, documentación y próximos pasos según el alcance acordado.", icon: "delivery" },
  ],
  contact: { title: "¿Qué decisión tecnológica necesita tomar tu empresa?", description: "Conversemos sobre tus alternativas y restricciones para definir una evaluación con entregables claros, independiente de una implementación posterior.", actionLabel: "Hablemos de tu proyecto" },
  seo: { title: "Consultoría tecnológica para empresas", description: "Diagnóstico tecnológico, arquitectura, evaluación de alternativas y planificación de inversiones con recomendaciones fundamentadas para tu empresa." },
};
