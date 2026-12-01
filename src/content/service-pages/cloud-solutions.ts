import type { ServicePageContent } from "@/types/service-page";

export const cloudSolutions: ServicePageContent = {
  serviceId: "cloud",
  hero: {
    title: "Infraestructura cloud al servicio de tu negocio.", highlight: "tu negocio", graphic: "cloud",
    description: "Diseñamos la evolución de tu infraestructura hacia entornos cloud que conectan aplicaciones, datos y operación, considerando seguridad, continuidad y costos.",
    primaryLabel: "Hablemos de tu proyecto", secondaryLabel: "Explorar servicios",
  },
  needsIntro: "Una infraestructura adecuada debe acompañar la operación de hoy y las decisiones de crecimiento de tu empresa.",
  catalogHeading: { title: "Una base para operar.", accent: "Una ruta para crecer.", description: "Arquitectura, migración y operación conectadas con las prioridades de tu negocio. Google Cloud, AWS y Microsoft Azure son plataformas que pueden evaluarse según el proyecto.", examplesLabel: "Ejemplos de aplicación" },
  needs: [
    { title: "Infraestructura que limita el crecimiento", description: "Evaluar alternativas cuando los servidores actuales requieren renovación o ya no responden a la demanda." },
    { title: "Una migración que necesita dirección", description: "Planificar la transición considerando dependencias, datos y procesos que deben continuar funcionando." },
    { title: "Despliegues y entornos difíciles de mantener", description: "Organizar configuraciones y automatizar tareas para facilitar cambios consistentes y revisables." },
    { title: "Costos y continuidad con poca visibilidad", description: "Relacionar consumo, rendimiento y medidas de recuperación con las necesidades reales de la operación." },
  ],
  catalog: [
    { id: "architecture", title: "Arquitectura y diseño cloud", description: "Definición de una infraestructura alineada con las aplicaciones, la operación y el crecimiento previsto de tu empresa.", scope: "Arquitecturas de referencia, redes y separación de entornos en Google Cloud, AWS o Microsoft Azure, según el proyecto.", icon: "cloud-architecture", capabilityStatus: "pending-validation" },
    { id: "migration", title: "Migración a la nube", description: "Planificación del traslado de infraestructura on-premises a entornos cloud, considerando dependencias y continuidad operativa.", scope: "Migración gradual de servidores, aplicaciones y servicios, con validaciones y un plan de transición.", icon: "cloud-migration", capabilityStatus: "pending-validation" },
    { id: "operations", title: "Implementación y gestión de infraestructura cloud", description: "Organización de recursos, configuraciones y procedimientos para facilitar la administración de tu entorno.", scope: "Configuración de entornos, monitoreo y procedimientos de operación con responsabilidades acordadas.", icon: "server", capabilityStatus: "pending-validation" },
    { id: "containers", title: "Contenedores y orquestación", description: "Entornos de ejecución consistentes para facilitar el despliegue y la gestión de aplicaciones.", scope: "Contenedores con Docker y orquestación con Kubernetes cuando la complejidad y el alcance lo justifiquen.", icon: "containers", capabilityStatus: "pending-validation" },
    { id: "devops", title: "DevOps y pipelines CI/CD", description: "Flujos automatizados para entregar cambios con validaciones y menos tareas manuales.", scope: "Pipelines de compilación, pruebas y despliegue con controles por entorno.", icon: "pipeline", capabilityStatus: "pending-validation" },
    { id: "iac", title: "Infrastructure as Code (IaC)", description: "Infraestructura definida como código para facilitar entornos reproducibles y cambios trazables.", scope: "Terraform, configuración versionada y revisión de cambios de infraestructura.", icon: "build", capabilityStatus: "pending-validation" },
    { id: "data", title: "Bases de datos y almacenamiento cloud", description: "Selección y organización de servicios de datos según su uso, acceso y necesidades de conservación.", scope: "Bases de datos administradas, almacenamiento de objetos y políticas de conservación.", icon: "database", capabilityStatus: "pending-validation" },
    { id: "optimization", title: "Optimización de costos y rendimiento cloud", description: "Revisión del consumo y la capacidad para identificar oportunidades de mejora en tu infraestructura.", scope: "Dimensionamiento, presupuestos, análisis de recursos y prácticas FinOps para relacionar costos con el uso del negocio.", icon: "cost-performance", capabilityStatus: "pending-validation" },
    { id: "continuity", title: "Alta disponibilidad, respaldos y recuperación ante desastres", description: "Medidas de continuidad definidas según el impacto de una interrupción y las prioridades de recuperación.", scope: "Redundancia, políticas de respaldo, procedimientos de restauración y objetivos de recuperación acordados.", icon: "recovery", capabilityStatus: "pending-validation" },
  ],
  examplesIntro: "Ejemplos ilustrativos de cómo la infraestructura cloud puede responder a necesidades concretas de tu operación.",
  exampleLabel: "Ejemplo ilustrativo",
  examples: [
    { title: "Migración gradual de una aplicación empresarial", need: "Una aplicación depende de servidores locales que requieren renovación, pero la operación debe continuar.", solution: "Definir dependencias, preparar el entorno cloud y ejecutar una migración por etapas con validaciones y una ruta de reversión.", benefit: "Facilitar una transición planificada y dar visibilidad a los riesgos de cada etapa.", graphic: "cloud-transition" },
    { title: "Entornos y despliegues consistentes", need: "Las diferencias de configuración y los pasos manuales dificultan la entrega de cambios.", solution: "Conectar infraestructura como código, contenedores y pipelines para preparar y actualizar entornos de manera controlada.", benefit: "Reducir tareas repetitivas y facilitar la trazabilidad de los cambios.", graphic: "cloud-delivery" },
    { title: "Continuidad de un sistema crítico", need: "La empresa necesita definir cómo responder ante una interrupción o pérdida de información.", solution: "Diseñar respaldos, redundancia y procedimientos de recuperación según las prioridades del sistema, incluyendo ejercicios de restauración.", benefit: "Contar con una ruta de recuperación documentada y criterios claros para validar su funcionamiento.", graphic: "cloud-continuity" },
  ],
  criteria: [
    { title: "Seguridad y control de acceso", description: "Permisos, segmentación y protección de datos considerados desde el diseño.", icon: "shield" },
    { title: "Continuidad operativa", description: "Dependencias y recuperación alineadas con el impacto de una interrupción.", icon: "cloud" },
    { title: "Operación y observabilidad", description: "Monitoreo, alertas y procedimientos que faciliten entender y administrar el entorno.", icon: "compass" },
    { title: "Costos y crecimiento", description: "Capacidad y consumo relacionados con la demanda y las prioridades del negocio.", icon: "flow" },
  ],
  process: [
    { title: "Descubrimiento", description: "Revisar inventario, dependencias, necesidades y restricciones de la infraestructura actual.", icon: "search" },
    { title: "Diseño", description: "Definir arquitectura, alcance, costos estimados y criterios de aceptación.", icon: "design" },
    { title: "Implementación", description: "Configurar o migrar por etapas, con validaciones y controles acordados.", icon: "build" },
    { title: "Entrega", description: "Documentar, transferir conocimiento y acordar procedimientos operativos y siguientes pasos.", icon: "delivery" },
  ],
  contact: { title: "¿Qué necesita tu infraestructura para acompañar el siguiente paso?", description: "Conversemos sobre tu entorno actual, tus aplicaciones y las prioridades de tu negocio para definir una ruta de trabajo.", actionLabel: "Hablemos de tu proyecto" },
  seo: { title: "Soluciones cloud para empresas", description: "Arquitectura, migración a la nube, infraestructura cloud, DevOps y continuidad operativa para las necesidades de tu empresa." },
};
