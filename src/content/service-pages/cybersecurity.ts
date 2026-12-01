import type { ServicePageContent } from "@/types/service-page";

export const cybersecurity: ServicePageContent = {
  serviceId: "security",
  hero: {
    graphic: "security", title: "Protegemos lo que hace funcionar tu negocio.", highlight: "tu negocio",
    description: "Integramos seguridad en tus identidades, aplicaciones, datos e infraestructura para gestionar riesgos y fortalecer la confianza en tu operación.",
    primaryLabel: "Hablemos de tu proyecto", secondaryLabel: "Explorar servicios",
  },
  needsIntro: "Identidades, recursos, claves y certificados conectan la operación de tu empresa. Entender cómo se usan y quién puede acceder es el punto de partida para gestionar sus riesgos.",
  catalogHeading: { title: "Identidad como punto de partida.", accent: "Protección con criterio.", description: "IAM, Cloud Security, criptografía y PKI conectados con la seguridad de tus aplicaciones y las prioridades de tu negocio.", examplesLabel: "Ejemplos de aplicación" },
  needs: [
    { title: "Accesos dispersos y permisos difíciles de revisar", description: "Organizar la autenticación y los permisos para facilitar altas, cambios y bajas de acceso según las responsabilidades de cada persona." },
    { title: "Datos y recursos cloud que necesitan controles consistentes", description: "Revisar configuraciones y accesos considerando la sensibilidad de la información y las dependencias de la operación." },
    { title: "Claves y certificados cuyo ciclo de vida requiere organización", description: "Dar visibilidad a responsables, usos y vencimientos para planificar rotaciones y renovaciones." },
    { title: "Aplicaciones y decisiones que requieren evaluación de riesgos", description: "Identificar debilidades y priorizar mejoras de acuerdo con su impacto y el contexto del negocio." },
  ],
  catalog: [
    { id: "iam", title: "Identity & Access Management (IAM)", description: "Centralización de la autenticación y organización de permisos para que cada identidad tenga el acceso que necesita.", scope: "Inicio de sesión único (SSO), autenticación multifactor (MFA) y mínimo privilegio mediante roles (RBAC) o atributos (ABAC). SAML y OpenID Connect para federación e inicio de sesión; OAuth 2.0 para autorización delegada, sin confundirla con autenticación.", icon: "identity-access", capabilityStatus: "pending-validation" },
    { id: "cloud-security", title: "Cloud Security", description: "Revisión de accesos, configuraciones y protección de recursos cloud según las aplicaciones y los datos de tu empresa.", scope: "Evaluación de permisos, redes y configuraciones en Google Cloud, AWS o Microsoft Azure, según el proyecto.", icon: "cloud-shield", capabilityStatus: "pending-validation" },
    { id: "cryptography", title: "Criptografía y gestión de claves", description: "Organización del cifrado, las claves criptográficas y los secretos que utilizan tus sistemas.", scope: "Evaluación de servicios de gestión de claves (KMS) y módulos de seguridad de hardware (HSM), permisos de uso, rotación y gestión de secretos. Las claves criptográficas y los secretos de aplicación requieren controles acordes con su función.", icon: "key-management", capabilityStatus: "pending-validation" },
    { id: "pki", title: "PKI y certificados digitales", description: "Gestión de identidades digitales y certificados para apoyar conexiones protegidas y relaciones de confianza entre sistemas.", scope: "Infraestructura de clave pública (PKI), inventario, emisión, renovación y revocación de certificados. En conexiones conocidas como SSL/TLS, se prioriza TLS para implementaciones actuales.", icon: "certificate", capabilityStatus: "pending-validation" },
    { id: "application-security", title: "Seguridad de aplicaciones", description: "Incorporación de controles de seguridad durante el diseño, desarrollo y evolución de aplicaciones.", scope: "Seguridad de APIs, autenticación y prácticas de ciclo de desarrollo seguro (Secure SDLC), utilizando OWASP como referencia.", icon: "application-shield", capabilityStatus: "pending-validation" },
    { id: "security-assessment", title: "Evaluaciones de seguridad y pentesting", description: "Identificación de debilidades mediante revisiones y pruebas con autorización explícita, alcance y condiciones acordadas.", scope: "Sistemas autorizados, ventanas de trabajo, técnicas permitidas, tratamiento de evidencias y condiciones de detención definidos antes de las pruebas. Hallazgos y propuesta de remediación según el alcance.", icon: "security-review", capabilityStatus: "pending-validation" },
    { id: "vulnerabilities", title: "Gestión de vulnerabilidades", description: "Organización y priorización de hallazgos para orientar las mejoras según su riesgo y el contexto de la operación.", scope: "Registro de vulnerabilidades, responsables, seguimiento de remediación y verificación de correcciones dentro del alcance acordado.", icon: "vulnerability", capabilityStatus: "pending-validation" },
    { id: "zero-trust", title: "Arquitectura Zero Trust", description: "Evaluación de accesos mediante identidad, contexto y permisos delimitados, sin confiar únicamente en la ubicación de red.", scope: "Revisión de políticas de acceso, segmentación y validaciones según el recurso y la sensibilidad de la operación.", icon: "zero-trust", capabilityStatus: "pending-validation" },
    { id: "governance", title: "Gobernanza, riesgo y cumplimiento", description: "Revisión de políticas, responsabilidades y riesgos para orientar decisiones y organizar evidencias de control.", scope: "Análisis de brechas y planes de mejora con NIST e ISO 27001 como marcos de referencia según corresponda, sin equivaler a una certificación ni garantizar cumplimiento.", icon: "governance", capabilityStatus: "pending-validation" },
  ],
  examplesIntro: "Ejemplos ilustrativos de cómo conectar identidad, protección de información y evaluación de riesgos con necesidades concretas de tu empresa.",
  exampleLabel: "Ejemplo ilustrativo",
  examples: [
    { title: "Modernización de identidades y accesos", need: "La autenticación está dispersa y los permisos son difíciles de mantener entre aplicaciones.", solution: "Evaluar la centralización de identidades, revisar accesos e incorporar SSO y MFA por etapas, considerando federación y permisos según cada sistema.", benefit: "Facilitar la administración y fortalecer el control de acceso.", graphic: "security-identities" },
    { title: "Protección de datos e infraestructura cloud", need: "La empresa necesita revisar configuraciones, claves de cifrado, certificados y permisos sobre sus recursos.", solution: "Evaluar controles, organizar el ciclo de vida de claves y certificados, y proponer ajustes priorizados en accesos y configuraciones.", benefit: "Mejorar la visibilidad y consistencia de las medidas de protección.", graphic: "security-cloud" },
    { title: "Evaluación de una aplicación empresarial", need: "La empresa necesita conocer debilidades antes de introducir cambios o ampliar el uso de una aplicación.", solution: "Realizar revisión y pruebas con autorización explícita y alcance acordado, documentar hallazgos y proponer remediación. Definir previamente técnicas, ventanas, tratamiento de evidencias y condiciones de detención.", benefit: "Contar con información priorizada para decidir qué corregir y cómo verificarlo.", graphic: "security-assessment" },
  ],
  criteria: [
    { title: "Seguridad desde el diseño", description: "Controles considerados desde las primeras decisiones sobre identidades, aplicaciones, datos e infraestructura.", icon: "shield" },
    { title: "Mínimo privilegio y defensa en profundidad", description: "Permisos limitados a lo necesario y capas de protección proporcionales al riesgo de cada recurso.", icon: "flow" },
    { title: "Gestión de riesgos y trazabilidad", description: "Decisiones, cambios y evidencias documentados para facilitar revisión y seguimiento.", icon: "compass" },
    { title: "Continuidad operativa y mejora continua", description: "Cambios coordinados con la operación y mejoras priorizadas según su impacto.", icon: "automation" },
  ],
  process: [
    { title: "Descubrimiento", description: "Conocer activos, identidades, datos, riesgos y restricciones de la operación.", icon: "search" },
    { title: "Diseño", description: "Acordar alcance, autorizaciones, controles y criterios de evaluación. Para pruebas, definir sistemas, ventanas, técnicas permitidas, tratamiento de evidencias y condiciones de detención.", icon: "design" },
    { title: "Implementación", description: "Configurar, revisar o realizar pruebas según el servicio, respetando las condiciones acordadas y protegiendo las evidencias.", icon: "build" },
    { title: "Entrega", description: "Documentar resultados, priorizar mejoras y transferir conocimiento, acordando conservación y entrega o eliminación de evidencias según el alcance.", icon: "delivery" },
  ],
  contact: { title: "¿Qué necesita proteger y fortalecer tu empresa?", description: "Conversemos sobre tus identidades, sistemas y prioridades para definir una ruta de trabajo con alcance claro.", actionLabel: "Hablemos de tu proyecto" },
  seo: { title: "Ciberseguridad empresarial, IAM y Cloud Security", description: "Identidades, protección cloud, claves criptográficas, certificados digitales y evaluación de riesgos para fortalecer la seguridad de tu empresa." },
};
