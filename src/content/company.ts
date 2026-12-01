import type { CompanyContent } from "@/types/company";

export const company: CompanyContent = {
  hero: {
    title: "Ingeniería con criterio.", accent: "Tecnología con propósito.",
    description: "Estrada Engineering conecta software, infraestructura, seguridad y procesos para abordar necesidades empresariales con una visión integral y un alcance claro.",
  },
  about: {
    paragraphs: [
      "Estrada Engineering nace con el propósito de conectar la ingeniería y la tecnología con las necesidades reales de las empresas.",
      "Nuestro enfoque integra desarrollo de software, infraestructura cloud, inteligencia artificial, automatización, ciberseguridad y consultoría tecnológica para diseñar soluciones alineadas con los objetivos de cada organización.",
      "Creemos que la tecnología debe estar al servicio del negocio, y no el negocio al servicio de la tecnología.",
    ],
    collaboration: "Según las necesidades y el alcance de cada proyecto, la ejecución puede contemplar la participación de colaboradores y especialistas externos.",
  },
  mission: "Impulsar el crecimiento y la evolución de las empresas mediante soluciones tecnológicas seguras, eficientes y sostenibles, integrando ingeniería, innovación y conocimiento del negocio.",
  vision: "Consolidarnos como una empresa de ingeniería y soluciones tecnológicas reconocida en Costa Rica y la región por su excelencia técnica, capacidad de innovación y compromiso con el éxito de sus clientes.",
  values: [
    { title: "Excelencia técnica", description: "Construir soluciones con criterio, calidad y buenas prácticas de ingeniería.", icon: "code" },
    { title: "Seguridad y responsabilidad", description: "Proteger la información y considerar los riesgos desde el diseño.", icon: "shield" },
    { title: "Innovación con propósito", description: "Aplicar nuevas tecnologías cuando aporten valor al negocio.", icon: "automation" },
    { title: "Integridad y transparencia", description: "Comunicar con claridad los alcances, costos, riesgos y limitaciones.", icon: "compass" },
    { title: "Orientación al cliente", description: "Entender las necesidades empresariales antes de recomendar soluciones.", icon: "flow" },
    { title: "Mejora continua", description: "Aprender, evolucionar y construir soluciones preparadas para el futuro.", icon: "cloud" },
  ],
  philosophy: {
    title: "Primero el negocio.", accent: "Después la tecnología.",
    paragraphs: [
      "No todas las necesidades requieren desarrollar una aplicación, migrar a la nube o incorporar inteligencia artificial.",
      "Nuestro punto de partida es comprender el problema, evaluar las alternativas y recomendar la solución que mejor responda a los objetivos, recursos y circunstancias de cada empresa.",
    ],
  },
  approach: "Las necesidades empresariales rara vez pertenecen a una sola disciplina. Una aplicación depende de sus datos e infraestructura; un proceso necesita personas y controles; una decisión requiere evaluar costos, riesgos y alternativas.",
  founder: {
    name: "Rafael Estrada", role: "Fundador de Estrada Engineering.",
    paragraphs: [
      "Profesional con una trayectoria multidisciplinaria en ingeniería, gestión de operaciones, infraestructura tecnológica, desarrollo de software y ciberseguridad.",
      "Su enfoque combina la perspectiva empresarial de la ingeniería industrial con las capacidades técnicas de la informática, la seguridad y la innovación tecnológica.",
    ],
  },
  contact: { title: "Conversemos sobre el siguiente paso de tu empresa.", label: "Hablemos de tu proyecto" },
};
