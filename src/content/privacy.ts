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
        "Referencia, fechas y estados de la solicitud.",
        "Datos de su notificación interna: estado, fechas, intentos e identificadores técnicos. Se conservan con la solicitud.",
        "Constancia del consentimiento, con su fecha y la versión del aviso.",
        "Historial de gestión de la solicitud: operaciones realizadas, sus fechas, quién las realizó y motivos codificados.",
        "Identificadores técnicos seudonimizados para prevenir abusos y duplicados. El identificador para prevenir abusos se deriva de la dirección IP mediante una función criptográfica con clave.",
      ] },
      { kind: "text", text: "Cuando nos escribes por correo u otro canal comercial, recibimos los datos de contacto y el contenido que decidas incluir." },
      { kind: "text", text: "No solicitamos datos sensibles, información financiera, contraseñas, credenciales, información confidencial ni documentos de identificación. Te pedimos no incluirlos en el formulario ni en tus mensajes: la descripción puede formar parte de un aviso interno por correo." },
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
      { kind: "text", text: "El envío del formulario requiere tu aceptación expresa. Con la solicitud se registran la fecha de aceptación y la versión del aviso o de la política correspondiente. Esa constancia no se modifica durante la gestión de la solicitud." },
      { kind: "text", text: "Puedes revocar tu consentimiento por medio del correo de privacidad. La revocación no tiene efectos retroactivos y puede impedir que continuemos atendiendo una consulta o negociación." },
      { kind: "text", text: "La empresa es un dato opcional. Si no proporcionas los datos obligatorios o no aceptas su tratamiento, no podremos recibir la solicitud mediante el formulario." },
      { kind: "current", text: "La casilla del formulario de revisión registra el identificador que vincula su aviso con este borrador. Esa aceptación es únicamente de prueba y no constituye un consentimiento comercial definitivo." },
    ],
  },
  {
    id: "proveedores", title: "Proveedores y tratamiento internacional",
    blocks: [
      { kind: "text", text: "Para operar el sitio y sus comunicaciones se contemplan estos proveedores:" },
      { kind: "list", items: ["Google Cloud: infraestructura y almacenamiento.", "Resend: envío de notificaciones.", "Zoho Mail: comunicaciones corporativas por correo electrónico."] },
      { kind: "text", text: "Estos proveedores podrían procesar información fuera de Costa Rica. La revisión jurídica de esas transferencias internacionales está pendiente." },
      { kind: "text", text: "Cuando los avisos internos están habilitados, una solicitud del formulario genera un correo dirigido a Estrada Engineering con los datos de la solicitud: nombre, empresa, correo electrónico, servicio de interés y descripción. Ese correo transita por Resend y se almacena en Zoho Mail." },
      { kind: "current", text: "En los ambientes de revisión, esos avisos solo deben contener datos ficticios. Los mensajes técnicos de prueba no contienen datos personales de quienes consultan." },
      { kind: "current", text: "La conservación de los avisos en Resend y en Zoho Mail está pendiente de verificación antes de utilizar datos reales." },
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
      { kind: "text", text: "Los plazos previstos para las solicitudes y otras comunicaciones comerciales son:" },
      { kind: "list", items: [
        "Solicitudes nuevas, todavía sin gestión: seis meses naturales desde su recepción.",
        "Solicitudes activas: mientras exista una relación comercial activa. Se prevé revisarlas cuando pasen seis meses naturales sin interacciones comerciales.",
        "Solicitudes cerradas: seis meses naturales desde la última interacción comercial.",
        "Solicitudes rechazadas: treinta días desde el rechazo.",
        "Spam: treinta días desde su clasificación.",
        "Consultas recibidas por correo u otros canales comerciales: seis meses naturales desde la última interacción comercial.",
      ] },
      { kind: "text", text: "Dos reglas pueden ampliar esos plazos:" },
      { kind: "list", items: [
        "Margen de seguridad: al cerrar una solicitud, corregir una clasificación de spam o levantar una retención legal, la solicitud se conserva al menos treinta días más desde esa operación.",
        "Retención legal: cuando exista un motivo legal justificado, la eliminación se suspende mientras ese motivo se mantenga. Se prevé revisar cada retención a los noventa días.",
      ] },
      { kind: "text", text: "Los plazos previstos para los registros técnicos son:" },
      { kind: "list", items: [
        "Notificaciones técnicas de prueba finalizadas: treinta días desde su finalización. Las que sigan pendientes o requieran revisión se conservan hasta resolverse.",
        "Registros temporales para limitar solicitudes: veinticuatro horas desde el cierre de la ventana de control, que es de quince minutos o de un día UTC.",
      ] },
      { kind: "text", text: "La constancia del consentimiento, el historial de gestión y los datos de la notificación comercial forman parte de la solicitud: siguen su plazo de retención y se eliminan junto con ella." },
      { kind: "text", text: "La copia del aviso interno almacenada en Zoho Mail no se elimina automáticamente con la solicitud: se elimina manualmente." },
      { kind: "planned", text: "Los registros vencidos del formulario y de los sistemas técnicos se eliminarán mediante un proceso automático. La eliminación no será inmediata: podrá completarse algún tiempo después del vencimiento." },
      { kind: "current", text: "El sistema de revisión ya calcula las fechas de vencimiento de los registros nuevos, pero la eliminación automática no está activada y ningún registro se elimina por este medio. El tratamiento de los registros anteriores sin fecha de vencimiento está pendiente de definición." },
    ],
  },
  {
    id: "derechos", title: "Derechos de los titulares",
    blocks: [
      { kind: "text", text: "Según la legislación aplicable, puedes solicitar:" },
      { kind: "list", items: ["Acceso a tus datos e información sobre su tratamiento.", "Rectificación o actualización.", "Supresión.", "Revocación del consentimiento."] },
      { kind: "email", label: "Las solicitudes son gratuitas y se presentan por medio de" },
      { kind: "text", text: "Para proteger tus datos, podremos verificar tu identidad de forma proporcional a la solicitud. Las solicitudes se atenderán dentro de los plazos legales." },
      { kind: "text", text: "También puedes acudir a la Agencia de Protección de Datos de los Habitantes (PRODHAB), autoridad costarricense en esta materia." },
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
      { kind: "current", text: "Este documento es la versión 1.2 — Borrador y no tiene fecha de entrada en vigor." },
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
  version: "Versión 1.3 — Borrador",
  noticeVersion: PRIVACY_NOTICE.version,
  email: "privacy@estradatechsolutions.com",
  intro: "Cómo prevé Estrada Engineering recopilar, utilizar y proteger la información personal de quienes se comunican con nosotros.",
  draftNotice: "Este documento está pendiente de aprobación legal. No está vigente, no produce efectos como política definitiva y puede cambiar antes de su publicación.",
  pending: ["El formulario comercial en el sitio público.", "La eliminación automática de datos al vencer los plazos.", "El procedimiento administrativo para atender solicitudes de los titulares."],
  sections,
} as const;
