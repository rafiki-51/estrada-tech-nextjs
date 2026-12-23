import type { ServicePageContent } from "@/types/service-page";

export const softwareEngineering: ServicePageContent = {
  serviceId: "software",
  needsIntro: "La decisión de construir software empieza por identificar qué está frenando el trabajo y qué debería ser más sencillo.",
  catalogHeading: { examplesLabel: "Ejemplos de aplicación", title: "Del proceso al producto.", accent: "Software con dirección.", description: "Un catálogo para distintos momentos de tu negocio: construir, conectar, modernizar y evolucionar." },
  hero: {
    graphic: "software",
    title: "Desarrollamos software a la medida de tu negocio.", highlight: "tu negocio", primaryLabel: "Hablemos de tu proyecto", secondaryLabel: "Explorar servicios",
    description: "Creamos aplicaciones, plataformas digitales y sistemas empresariales que optimizan procesos, conectan información y acompañan el crecimiento de tu empresa.",
  },
  needs: [
    { title: "Procesos que dependen de tareas manuales", description: "Digitalizar solicitudes, aprobaciones y registros para facilitar el seguimiento del trabajo." },
    { title: "Información dispersa entre herramientas", description: "Organizar datos y conectar sistemas para que cada área trabaje con el contexto que necesita." },
    { title: "Sistemas que ya no acompañan la operación", description: "Evaluar mejoras y modernización sin perder de vista los procesos que deben continuar funcionando." },
    { title: "Una idea que necesita convertirse en producto", description: "Definir usuarios, funcionalidades y prioridades para construir una primera versión con un propósito claro." },
  ],
  catalog: [
    { id: "custom", title: "Software a la medida", description: "Soluciones alrededor de los procesos que una herramienta estándar no cubre adecuadamente.", scope: "Flujos de trabajo, reglas de negocio y herramientas internas.", icon: "custom", capabilityStatus: "pending-validation" },
    { id: "web", title: "Aplicaciones web", description: "Aplicaciones accesibles desde el navegador para conectar usuarios, tareas e información.", scope: "Portales, paneles operativos y plataformas de autoservicio.", icon: "browser", capabilityStatus: "pending-validation" },
    { id: "commerce", title: "Comercio electrónico", description: "Experiencias de venta digital alineadas con tu catálogo y tu operación comercial.", scope: "Catálogos, flujos de compra e integración con servicios de pago.", icon: "cart", capabilityStatus: "pending-validation" },
    { id: "mobile", title: "Aplicaciones móviles", description: "Soluciones para procesos y experiencias que necesitan acompañar al usuario en movimiento.", scope: "Operaciones de campo, acceso móvil y experiencias para clientes.", icon: "mobile", capabilityStatus: "pending-validation" },
    { id: "enterprise", title: "Sistemas empresariales", description: "Herramientas para organizar operaciones, responsabilidades e información entre áreas.", scope: "Gestión administrativa, inventarios y seguimiento de operaciones.", icon: "enterprise", capabilityStatus: "pending-validation" },
    { id: "saas", title: "Plataformas SaaS", description: "Productos de software con una base pensada para sus usuarios, su operación y su evolución.", scope: "Definición de MVP, cuentas de organizaciones y funcionalidades por perfil.", icon: "saas", capabilityStatus: "pending-validation" },
    { id: "integrations", title: "APIs e integraciones", description: "Conexiones entre aplicaciones para reducir transferencias manuales y coordinar información.", scope: "APIs, intercambio de datos y conexión con plataformas externas.", icon: "plug", capabilityStatus: "pending-validation" },
    { id: "modernization", title: "Modernización de aplicaciones", description: "Evolución de sistemas existentes con una transición que considere sus dependencias y su uso real.", scope: "Revisión técnica, actualización de componentes y migración gradual.", icon: "refresh", capabilityStatus: "pending-validation" },
    { id: "maintenance", title: "Mantenimiento y evolución de software", description: "Mejoras y continuidad técnica con prioridades y condiciones de atención acordadas.", scope: "Correcciones, nuevas funcionalidades y revisión de deuda técnica.", icon: "maintenance", capabilityStatus: "pending-validation" },
  ],
  examplesIntro: "Ejemplos ilustrativos de cómo el software puede responder a necesidades concretas de tu operación.",
  exampleLabel: "Ejemplo ilustrativo",
  examples: [
    { graphic: "workflow", title: "Portal de solicitudes y aprobaciones", need: "Las solicitudes se reciben por distintos canales y cuesta conocer su estado.", solution: "Un portal con formularios de trabajo, responsables y seguimiento por etapa.", benefit: "Facilitar la trazabilidad y dar visibilidad al trabajo pendiente." },
    { graphic: "exchange", title: "Ventas e inventario conectados", need: "La información comercial se copia manualmente entre herramientas.", solution: "Una integración para intercambiar datos entre ventas, inventario y facturación.", benefit: "Reducir tareas duplicadas y facilitar la consistencia de la información." },
    { graphic: "work-order", title: "Gestión de órdenes de trabajo", need: "La planificación y el seguimiento de tareas operativas dependen de registros dispersos.", solution: "Una aplicación con asignaciones, estados e historial de cada orden.", benefit: "Organizar la operación y facilitar el seguimiento de responsabilidades." },
  ],
  criteria: [
    { title: "Seguridad", description: "Accesos, roles y protección de datos considerados desde el diseño.", icon: "shield" },
    { title: "Integración", description: "Interfaces y dependencias alineadas con los sistemas de tu operación.", icon: "flow" },
    { title: "Mantenimiento", description: "Código comprensible, documentación y decisiones técnicas con contexto.", icon: "code" },
    { title: "Crecimiento", description: "Arquitectura proporcional a la demanda, los costos y la evolución prevista.", icon: "compass" },
  ],
  process: [
    { icon: "search", title: "Descubrimiento", description: "Conocer el negocio, los usuarios y las restricciones del proyecto." },
    { icon: "design", title: "Diseño", description: "Acordar requerimientos, alcance, entregables y criterios de aceptación." },
    { icon: "build", title: "Implementación", description: "Desarrollar por avances revisables y contrastar la solución con el uso esperado." },
    { icon: "delivery", title: "Entrega", description: "Preparar la puesta en marcha, documentar y acordar los siguientes pasos." },
  ],
  contact: { actionLabel: "Hablemos de tu proyecto", title: "¿Qué proceso o sistema necesitas mejorar?", description: "Cuéntanos el contexto de tu empresa y lo que quieres resolver. El primer paso es definir juntos el problema y el alcance." },
  seo: { title: "Desarrollo de software empresarial", description: "Software a la medida, aplicaciones web y móviles, comercio electrónico, plataformas SaaS e integraciones para los procesos de tu empresa." },
};
