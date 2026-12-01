import type { ServicePageContent } from "@/types/service-page";

export const digitalTransformation: ServicePageContent = {
  serviceId: "transformation",
  hero: {
    graphic: "transformation", title: "Transformamos la manera en que tu empresa opera.", highlight: "tu empresa opera",
    description: "Conectamos procesos, personas e información mediante soluciones digitales que acompañan la evolución y el crecimiento de tu negocio.",
    primaryLabel: "Hablemos de tu proyecto", secondaryLabel: "Explorar servicios",
  },
  needsIntro: "Para pequeñas y medianas empresas, transformar la operación puede empezar por mejorar un proceso concreto. Aprovechamos e integramos los sistemas existentes cuando responden a la necesidad, priorizando cambios graduales.",
  catalogHeading: { title: "Procesos conectados.", accent: "Una operación con dirección.", description: "El punto de partida es cómo trabaja tu empresa: sus personas, su información y los procesos que necesitan evolucionar. La tecnología se elige en función de esas prioridades.", examplesLabel: "Ejemplos de aplicación" },
  needs: [
    { title: "Dependencia de papel y registros manuales", description: "Organizar solicitudes, documentos y datos que hoy dependen de hojas de cálculo o anotaciones difíciles de consultar." },
    { title: "Información dispersa entre áreas y herramientas", description: "Conectar la información que ventas, administración y operación necesitan compartir para coordinar su trabajo." },
    { title: "Procesos difíciles de medir y supervisar", description: "Definir responsables, estados e indicadores que permitan conocer qué está pasando y dónde se acumula el trabajo." },
    { title: "Canales de atención y venta desconectados", description: "Dar continuidad a consultas, pedidos y seguimiento entre los canales que utilizan tus clientes." },
  ],
  catalog: [
    { id: "process-digitization", title: "Digitalización de procesos empresariales", description: "Organización de solicitudes, aprobaciones y registros digitales con etapas y responsabilidades claras.", scope: "Gestión de procesos de negocio (BPM) para definir etapas, responsables y seguimiento de solicitudes y aprobaciones.", icon: "pipeline", capabilityStatus: "pending-validation" },
    { id: "operations-modernization", title: "Modernización de operaciones", description: "Revisión de cómo se ejecuta el trabajo para mejorar puntos de fricción y facilitar la coordinación.", scope: "Flujos operativos, distribución de responsabilidades y trazabilidad, conservando herramientas útiles para la operación.", icon: "refresh", capabilityStatus: "pending-validation" },
    { id: "business-integration", title: "Integración de áreas y sistemas empresariales", description: "Conexión de ventas, administración, inventario y atención para facilitar el intercambio de información.", scope: "Evaluación de integración con ERP, sistemas de gestión empresarial, y CRM, herramientas para gestionar relaciones con clientes.", icon: "enterprise", capabilityStatus: "pending-validation" },
    { id: "document-management", title: "Gestión documental digital", description: "Organización de documentos para facilitar búsqueda, revisión y acceso según las responsabilidades de cada persona.", scope: "Expedientes digitales, control de versiones, permisos y circuitos de revisión documental.", icon: "document-folder", capabilityStatus: "pending-validation" },
    { id: "business-intelligence", title: "Business Intelligence e indicadores de negocio", description: "Conversión de información consolidada en reportes que apoyen el seguimiento de los objetivos del negocio.", scope: "Dashboards, paneles de seguimiento, y KPIs, indicadores clave de desempeño, definidos según los objetivos y las fuentes disponibles.", icon: "business-dashboard", capabilityStatus: "pending-validation" },
    { id: "customer-experience", title: "Experiencia digital del cliente", description: "Mejora de consultas, solicitudes y seguimiento en los puntos de contacto digitales de tu empresa.", scope: "Portales y recorridos de atención que ayuden al cliente a encontrar información y conocer el estado de sus solicitudes.", icon: "customer-journey", capabilityStatus: "pending-validation" },
    { id: "sales-channels", title: "Digitalización comercial y canales de venta", description: "Coordinación de ventas físicas y digitales según las necesidades de tu operación comercial.", scope: "Omnicanalidad para dar continuidad a la información y la atención entre canales de venta y servicio.", icon: "sales-channels", capabilityStatus: "pending-validation" },
    { id: "technology-adoption", title: "Adopción tecnológica y gestión del cambio", description: "Apoyo a las personas para incorporar nuevas herramientas y formas de trabajo dentro de su operación.", scope: "Capacitación, guías, pilotos y acompañamiento acordado para facilitar la adopción y recoger observaciones de los usuarios.", icon: "people-adoption", capabilityStatus: "pending-validation" },
    { id: "digital-roadmap", title: "Estrategia y hoja de ruta de transformación digital", description: "Priorización de iniciativas según su impacto esperado, esfuerzo y dependencias con los procesos actuales.", scope: "Diagnóstico, etapas e indicadores de seguimiento con una situación inicial de referencia para evaluar avances.", icon: "roadmap", capabilityStatus: "pending-validation" },
  ],
  examplesIntro: "Ejemplos ilustrativos de cómo conectar procesos, personas e información para modernizar la operación de una pequeña o mediana empresa.",
  exampleLabel: "Ejemplo ilustrativo",
  examples: [
    { title: "Modernización de una operación comercial", need: "Las ventas físicas, el comercio electrónico y el inventario se gestionan por separado y requieren coordinación manual.", solution: "Definir un flujo integrado entre canales, inventario y administración, aprovechando las herramientas existentes que respondan a las necesidades del negocio.", benefit: "Facilitar la coordinación y la consulta de información consistente.", graphic: "digital-commerce" },
    { title: "Digitalización de procesos administrativos", need: "Las solicitudes, los documentos y las aprobaciones circulan entre papel, hojas de cálculo y correos electrónicos.", solution: "Organizar un circuito digital con responsables, estados, permisos y documentación asociada, incorporándolo por etapas.", benefit: "Facilitar el seguimiento y dar visibilidad al trabajo pendiente.", graphic: "digital-administration" },
    { title: "Visibilidad de la operación empresarial", need: "Distintas áreas mantienen información que cuesta consolidar para conocer el estado de la operación.", solution: "Acordar indicadores, revisar la calidad de los datos y construir una vista de seguimiento con fuentes y criterios compartidos.", benefit: "Apoyar decisiones con información más accesible y contextualizada.", graphic: "digital-indicators" },
  ],
  criteria: [
    { title: "Alineación con los objetivos del negocio", description: "Prioridades y cambios definidos a partir de las necesidades reales de la empresa.", icon: "compass" },
    { title: "Integración y calidad de la información", description: "Fuentes, responsables y criterios compartidos para organizar datos útiles y consistentes.", icon: "flow" },
    { title: "Adopción por parte de las personas", description: "Participación de usuarios, capacitación y revisión de cómo las herramientas se incorporan al trabajo.", icon: "code" },
    { title: "Evolución gradual y resultados medibles", description: "Cambios por etapas e indicadores acordados con una situación inicial de referencia, sin prometer mejoras específicas.", icon: "automation" },
  ],
  process: [
    { title: "Descubrimiento", description: "Analizar procesos actuales, herramientas, responsables y dificultades de la operación.", icon: "search" },
    { title: "Diseño", description: "Definir el estado objetivo, las prioridades y los indicadores de seguimiento, identificando qué sistemas conviene conservar e integrar.", icon: "design" },
    { title: "Implementación", description: "Introducir cambios graduales y pilotos, validando su funcionamiento con las personas que utilizan los procesos.", icon: "build" },
    { title: "Entrega", description: "Documentar, capacitar y acordar acompañamiento durante la adopción, revisando avances y necesidades de ajuste.", icon: "delivery" },
  ],
  contact: { title: "¿Qué parte de tu operación necesita evolucionar?", description: "Conversemos sobre cómo trabaja tu empresa y qué procesos querés mejorar para definir un siguiente paso concreto.", actionLabel: "Hablemos de tu proyecto" },
  seo: { title: "Transformación digital para empresas y pymes", description: "Digitalización de procesos, integración de información, indicadores de negocio y adopción tecnológica para modernizar la operación de empresas y pymes." },
};
