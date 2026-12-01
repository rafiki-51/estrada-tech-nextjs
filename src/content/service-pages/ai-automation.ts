import type { ServicePageContent } from "@/types/service-page";

export const aiAutomation: ServicePageContent = {
  serviceId: "ai",
  hero: {
    graphic: "ai", title: "Inteligencia artificial que transforma la manera de trabajar.", highlight: "que transforma la manera de trabajar",
    description: "Conectamos inteligencia artificial, información y procesos para asistir a tus equipos, automatizar tareas e integrar nuevas capacidades en tu operación, con controles acordes con tu negocio.",
    primaryLabel: "Hablemos de tu proyecto", secondaryLabel: "Explorar servicios",
  },
  needsIntro: "El punto de partida es entender dónde se concentra el trabajo manual, qué información hace falta y qué decisiones deben permanecer bajo control humano.",
  catalogHeading: { title: "Información que aporta contexto.", accent: "Automatización con control.", description: "Modelos de lenguaje (LLM), Gemini, modelos de OpenAI, APIs y plataformas de automatización son alternativas que pueden evaluarse según el proyecto. RAG recupera información documental para apoyar las respuestas; no garantiza su exactitud.", examplesLabel: "Ejemplos de aplicación" },
  needs: [
    { title: "Información interna difícil de consultar", description: "Facilitar la búsqueda de conocimiento respetando las fuentes y los permisos de cada usuario." },
    { title: "Procesos repetitivos con coordinación manual", description: "Conectar tareas y responsables para organizar flujos de trabajo y reducir pasos repetidos." },
    { title: "Documentos que requieren procesamiento", description: "Clasificar y extraer datos para apoyar la revisión y el tratamiento de información." },
    { title: "IA que necesita controles operativos", description: "Definir permisos, supervisión humana, evaluación de resultados y límites de consumo antes de incorporar nuevas capacidades." },
  ],
  catalog: [
    { id: "assistants", title: "Asistentes empresariales con inteligencia artificial", description: "Apoyo a equipos mediante consulta de información y orientación contextual dentro de sus procesos de trabajo.", scope: "Asistentes para operaciones, soporte interno y procedimientos con acceso a fuentes autorizadas.", icon: "ai-assistant", capabilityStatus: "pending-validation" },
    { id: "process-automation", title: "Automatización de procesos empresariales", description: "Conexión de etapas, información y responsables para facilitar el avance de procesos repetitivos.", scope: "Recepción de solicitudes, notificaciones y actualización de registros en plataformas de automatización.", icon: "pipeline", capabilityStatus: "pending-validation" },
    { id: "agents", title: "Agentes inteligentes y automatización de tareas", description: "Asistencia y ejecución de tareas delimitadas mediante herramientas autorizadas y límites de acción definidos.", scope: "Preparación de acciones, ejecución autorizada y aprobaciones según el impacto de cada tarea.", icon: "ai-agent", capabilityStatus: "pending-validation" },
    { id: "documents", title: "Procesamiento inteligente de documentos", description: "Clasificación y extracción de información para apoyar la revisión y el procesamiento documental.", scope: "Facturas, formularios y expedientes, con validación humana cuando corresponda.", icon: "document-scan", capabilityStatus: "pending-validation" },
    { id: "knowledge", title: "Bases de conocimiento inteligentes y RAG", description: "Recuperación de información de fuentes seleccionadas para apoyar respuestas contextualizadas.", scope: "Consulta documental con referencias cuando estén disponibles y restricciones de acceso aplicadas a la recuperación de información.", icon: "knowledge", capabilityStatus: "pending-validation" },
    { id: "ai-integration", title: "Integración de IA con sistemas existentes", description: "Incorporación de capacidades de inteligencia artificial en aplicaciones y flujos actuales.", scope: "APIs, sistemas administrativos y plataformas de automatización conectados con modelos de lenguaje.", icon: "plug", capabilityStatus: "pending-validation" },
    { id: "analysis", title: "Análisis inteligente de datos y apoyo a decisiones", description: "Apoyo a la exploración, síntesis e interpretación de información para orientar el análisis de tu equipo.", scope: "Resúmenes de indicadores y detección de patrones sujetos a revisión, sin delegar decisiones críticas al modelo.", icon: "data-insight", capabilityStatus: "pending-validation" },
    { id: "it-automation", title: "Automatización de operaciones TI", description: "Asistencia en clasificación, diagnóstico inicial y tareas operativas bajo procedimientos definidos.", scope: "Enriquecimiento de tickets y ejecución de procedimientos autorizados con trazabilidad.", icon: "server", capabilityStatus: "pending-validation" },
    { id: "responsible-ai", title: "Implementación responsable y segura de inteligencia artificial", description: "Definición de controles y criterios de evaluación para incorporar IA de manera proporcional al contexto de uso.", scope: "Tratamiento de datos, permisos, revisión de resultados, registros de acciones y límites de uso y consumo.", icon: "ai-control", capabilityStatus: "pending-validation" },
  ],
  examplesIntro: "Ejemplos ilustrativos de cómo la inteligencia artificial y la automatización pueden apoyar procesos concretos con permisos, revisión y límites definidos.",
  exampleLabel: "Ejemplo ilustrativo",
  examples: [
    { title: "Consulta de documentación interna", need: "Los equipos necesitan encontrar respuestas en documentación dispersa sin acceder a información fuera de sus permisos.", solution: "Un asistente recupera información de fuentes autorizadas según los permisos del usuario y presenta referencias cuando estén disponibles, señalando los límites de la información encontrada.", benefit: "Facilitar el acceso al conocimiento interno y la revisión de las fuentes utilizadas.", graphic: "ai-knowledge" },
    { title: "Recepción y procesamiento de documentos", need: "Los documentos requieren clasificación, extracción de datos y revisión antes de continuar con el proceso.", solution: "Un flujo recibe, clasifica y extrae información, derivando excepciones o información sensible a validación humana según las reglas acordadas.", benefit: "Organizar el procesamiento y concentrar la revisión donde se necesita.", graphic: "ai-documents" },
    { title: "Gestión asistida de solicitudes", need: "La atención de solicitudes combina consultas a sistemas y acciones manuales con distintos niveles de autorización.", solution: "Un agente consulta sistemas, prepara acciones y ejecuta tareas autorizadas dentro de límites definidos, solicitando aprobación cuando corresponda y registrando su actividad.", benefit: "Facilitar el seguimiento y reducir pasos manuales manteniendo el control sobre las acciones.", graphic: "ai-actions" },
  ],
  criteria: [
    { title: "Privacidad y protección de datos", description: "Fuentes, permisos y tratamiento de información definidos según la sensibilidad de los datos y el contexto de uso.", icon: "shield" },
    { title: "Supervisión humana y control de acciones", description: "Herramientas permitidas, límites y puntos de aprobación acordados según el impacto de cada acción.", icon: "compass" },
    { title: "Calidad y confiabilidad", description: "Evaluación con casos representativos, referencias cuando estén disponibles y manejo explícito de incertidumbre.", icon: "automation" },
    { title: "Integración, trazabilidad y costos operativos", description: "Conexiones, registros y límites de consumo para facilitar la operación y revisión del sistema.", icon: "flow" },
  ],
  process: [
    { title: "Descubrimiento", description: "Entender procesos, fuentes de información, permisos y restricciones del entorno.", icon: "search" },
    { title: "Diseño", description: "Definir alcance, integraciones, controles, revisión humana y criterios de evaluación.", icon: "design" },
    { title: "Implementación", description: "Configurar e integrar por etapas, con pruebas, evaluación de resultados y revisión humana.", icon: "build" },
    { title: "Entrega", description: "Documentar, transferir conocimiento y acordar monitoreo y condiciones de operación.", icon: "delivery" },
  ],
  contact: { title: "¿Qué proceso podría mejorar con inteligencia artificial y automatización?", description: "Conversemos sobre tu operación, la información disponible y las tareas que querés mejorar para definir un alcance claro.", actionLabel: "Hablemos de tu proyecto" },
  seo: { title: "Inteligencia artificial y automatización empresarial", description: "Asistentes empresariales, procesamiento de documentos, bases de conocimiento e integración de IA para apoyar los procesos de tu empresa." },
};
