import "server-only";
import { PRIVACY_NOTICE } from "@/lib/contact/schema";

export type PrivacyBlock =
  | { kind: "text" | "current" | "planned"; text: string }
  | { kind: "list"; items: readonly string[] }
  | { kind: "email"; label: string };
type PrivacySection = { id: string; title: string; blocks: readonly PrivacyBlock[] };

const sections: readonly PrivacySection[] = [
  {
    id: "responsable", title: "Identidad del responsable",
    blocks: [
      { kind: "text", text: "El responsable del tratamiento es Rafael Estrada Castillo, persona física, que opera bajo la marca Estrada Engineering en Costa Rica. El dominio del sitio es estradatechsolutions.com." },
      { kind: "email", label: "Correo para asuntos de privacidad" },
      { kind: "text", text: "Dirección profesional: pendiente de definición." },
    ],
  },
  {
    id: "alcance", title: "Alcance",
    blocks: [
      { kind: "text", text: "Esta política abarca la información personal recibida mediante el sitio web, el formulario de contacto, el correo electrónico y otros canales comerciales de Estrada Engineering." },
      { kind: "text", text: "El marco normativo de referencia es la Ley N.º 8968 de Costa Rica, Ley de Protección de la Persona frente al Tratamiento de sus Datos Personales." },
      { kind: "current", text: "El formulario comercial no está habilitado en el sitio público. Funciona únicamente en ambientes de revisión, donde deben utilizarse datos ficticios. El sitio público ofrece contacto por correo electrónico y LinkedIn." },
    ],
  },
  {
    id: "informacion", title: "Información recopilada",
    blocks: [
      { kind: "text", text: "El formulario de contacto está diseñado para recibir:" },
      { kind: "list", items: ["Nombre.", "Correo electrónico.", "Empresa u organización, de forma opcional.", "Servicio de interés.", "Descripción de la consulta."] },
      { kind: "text", text: "Al registrar una solicitud, el sistema también genera o conserva:" },
      { kind: "list", items: [
        "Origen de la solicitud dentro del sitio, cuando está disponible: inicio, servicios o portafolio.",
        "Referencia, fechas y estados de la solicitud y de su notificación.",
        "Constancia del consentimiento, con su fecha y la versión del aviso.",
        "Identificadores técnicos seudonimizados para prevenir abusos y duplicados. El identificador para prevenir abusos se deriva de la dirección IP mediante una función criptográfica con clave.",
      ] },
      { kind: "text", text: "Cuando nos escribís por correo u otro canal comercial, recibimos los datos de contacto y el contenido que decidás incluir." },
      { kind: "text", text: "No solicitamos datos sensibles, información financiera, credenciales ni documentos de identificación. Te pedimos no incluirlos en tus mensajes." },
    ],
  },
  {
    id: "finalidad", title: "Finalidad",
    blocks: [
      { kind: "text", text: "Utilizamos la información para:" },
      { kind: "list", items: ["Atender consultas.", "Elaborar propuestas y cotizaciones.", "Gestionar negociaciones.", "Proteger la aplicación.", "Cumplir obligaciones legales."] },
      { kind: "text", text: "No vendemos datos personales, no los compartimos para publicidad y no los utilizamos para entrenar modelos de inteligencia artificial. Tampoco realizamos marketing sin un consentimiento independiente." },
    ],
  },
  {
    id: "consentimiento", title: "Consentimiento",
    blocks: [
      { kind: "text", text: "El envío del formulario requiere tu aceptación expresa. Con la solicitud se registran la fecha de aceptación y la versión del aviso o de la política correspondiente." },
      { kind: "text", text: "Podés revocar tu consentimiento por medio del correo de privacidad. La revocación no tiene efectos retroactivos y puede impedir que continuemos atendiendo una consulta o negociación." },
      { kind: "text", text: "La empresa es un dato opcional. Si no proporcionás los datos obligatorios o no aceptás su tratamiento, no podremos recibir la solicitud mediante el formulario." },
      { kind: "current", text: "La casilla del formulario de revisión registra el identificador que vincula su aviso con este borrador. Esa aceptación es únicamente de prueba y no constituye un consentimiento comercial definitivo." },
    ],
  },
  {
    id: "proveedores", title: "Proveedores y tratamiento internacional",
    blocks: [
      { kind: "text", text: "Para operar el sitio y sus comunicaciones se contemplan estos proveedores:" },
      { kind: "list", items: ["Google Cloud: infraestructura y almacenamiento.", "Resend: envío de notificaciones.", "Zoho Mail: comunicaciones corporativas por correo electrónico."] },
      { kind: "text", text: "Estos proveedores podrían procesar información fuera de Costa Rica. La revisión jurídica de esas transferencias internacionales está pendiente." },
      { kind: "current", text: "Las notificaciones mediante Resend se limitan a mensajes técnicos de prueba, sin datos de quienes consultan. Las solicitudes del formulario no generan correos." },
    ],
  },
  {
    id: "seguridad", title: "Seguridad",
    blocks: [
      { kind: "text", text: "Las medidas de protección contempladas incluyen:" },
      { kind: "list", items: [
        "Cifrado de las comunicaciones con el sitio y los proveedores.",
        "Protección de la información almacenada mediante controles de acceso y los mecanismos del proveedor de infraestructura.",
        "Mínimo privilegio y separación de ambientes.",
        "Validación de las entradas.",
        "Protección de credenciales.",
        "Prevención de abusos mediante límites de solicitudes.",
      ] },
      { kind: "text", text: "La aplicación no cifra por separado cada campo del formulario. Ningún sistema ofrece seguridad absoluta, por lo que no podemos garantizar la ausencia total de riesgos." },
    ],
  },
  {
    id: "retencion", title: "Retención",
    blocks: [
      { kind: "text", text: "Los plazos definidos como política objetivo son:" },
      { kind: "list", items: [
        "Consultas e información comercial: seis meses desde la última interacción comercial.",
        "Spam: treinta días.",
        "Registros técnicos de notificaciones: treinta días.",
      ] },
      { kind: "text", text: "Podrán aplicarse excepciones justificadas para casos activos y obligaciones legales." },
      { kind: "planned", text: "La información se eliminará al finalizar el período correspondiente. Estos plazos están pendientes de implementación efectiva." },
      { kind: "current", text: "No existe todavía un mecanismo de retención y eliminación automática." },
    ],
  },
  {
    id: "derechos", title: "Derechos de los titulares",
    blocks: [
      { kind: "text", text: "Según la legislación aplicable, podés solicitar:" },
      { kind: "list", items: ["Acceso a tus datos e información sobre su tratamiento.", "Rectificación o actualización.", "Supresión.", "Revocación del consentimiento."] },
      { kind: "email", label: "Las solicitudes son gratuitas y se presentan por medio de" },
      { kind: "text", text: "Para proteger tus datos, podremos verificar tu identidad de forma proporcional a la solicitud. Las solicitudes se atenderán dentro de los plazos legales." },
      { kind: "text", text: "También podés acudir a la Agencia de Protección de Datos de los Habitantes (PRODHAB), autoridad costarricense en esta materia." },
      { kind: "planned", text: "El procedimiento administrativo para recibir, verificar y responder estas solicitudes está pendiente de implementación." },
    ],
  },
  {
    id: "cookies", title: "Cookies y tecnologías similares",
    blocks: [
      { kind: "current", text: "Según la revisión estática del código, no se identificaron cookies propias, analítica, publicidad ni mecanismos de seguimiento comercial." },
      { kind: "text", text: "La verificación del comportamiento del hosting y de los servicios externos permanece pendiente. Los enlaces a sitios de terceros, como LinkedIn, se rigen por las políticas de esos sitios." },
    ],
  },
  {
    id: "modificaciones", title: "Modificaciones",
    blocks: [
      { kind: "text", text: "Cada versión de esta política tendrá un número y, una vez aprobada, una fecha de entrada en vigor. Cuando un cambio lo requiera, solicitaremos nuevamente tu consentimiento." },
      { kind: "current", text: "Este documento es la versión 1.0 — Borrador y no tiene fecha de entrada en vigor." },
    ],
  },
  {
    id: "contacto", title: "Contacto",
    blocks: [
      { kind: "text", text: "Estrada Engineering, Costa Rica." },
      { kind: "email", label: "Correo electrónico" },
    ],
  },
];

export const privacyPolicy = {
  version: "Versión 1.0 — Borrador",
  noticeVersion: PRIVACY_NOTICE.version,
  email: "privacy@estradatechsolutions.com",
  intro: "Cómo prevé Estrada Engineering recopilar, utilizar y proteger la información personal de quienes se comunican con nosotros.",
  draftNotice: "Este documento está pendiente de aprobación legal. No está vigente, no produce efectos como política definitiva y puede cambiar antes de su publicación.",
  pending: ["El formulario comercial en el sitio público.", "La retención y eliminación automática de datos.", "El procedimiento administrativo para atender solicitudes de los titulares."],
  sections,
} as const;
