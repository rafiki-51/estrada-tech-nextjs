import "server-only";
import type { Project } from "@/types/project";

// Editorial preparation does not authorize publication. Only records listed in
// src/content/project-publication.mjs may carry publication: "published"; the build
// fails closed when both sets differ.
export const projectCandidates: readonly Project[] = [
  {
    "id": "rafapet",
    "slug": "rafapet",
    "name": "RafaPet",
    "subtitle": "Comercio electrónico y cuidado de mascotas",
    "categoryId": "digital-products",
    "area": "Comercio electrónico y cuidado de mascotas",
    "summary": "Una plataforma en desarrollo que reúne comercio electrónico y organización de información para el cuidado de mascotas.",
    "publication": "draft",
    "selection": "featured",
    "editorialStatus": "prepared",
    "nature": "own-product",
    "statusDescription": "Producto propio en desarrollo",
    "capabilities": [
      "Catálogo y pedidos",
      "Inventario y entregas",
      "Perfiles de mascotas"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "pet-commerce",
      "tone": "teal"
    },
    "relatedServiceIds": [
      "software",
      "transformation"
    ],
    "details": {
      "context": "RafaPet nace como una iniciativa de Estrada Engineering orientada a digitalizar las operaciones de comercios especializados en mascotas, integrando la experiencia de compra, la administración comercial y el cuidado de los animales de compañía dentro de una misma plataforma.",
      "need": "Conectar la compra de productos, el seguimiento de pedidos y la información de las mascotas en una misma experiencia.",
      "solution": "El recorrido comercial parte del catálogo y el carrito, continúa con el pedido y se complementa con herramientas de inventario, entregas locales y administración. Los perfiles de mascotas permiten organizar sus expedientes digitales.",
      "experience": "El recorrido conecta la compra y consulta de pedidos con perfiles de mascotas y administración comercial. Cada área responde a una responsabilidad distinta dentro de la plataforma.",
      "value": "La plataforma busca centralizar la operación de comercios de mascotas, digitalizar compras, organizar inventario y entregas, e incorporar servicios de cuidado que acompañen la relación con sus clientes. Su diseño permite evolucionar por áreas funcionales según las necesidades del producto.",
      "scope": "Producto propio de Estrada Engineering en desarrollo, con funcionalidades comerciales y administrativas implementadas. Su evolución contempla validación operativa y preparación para el lanzamiento. Los pagos se registran manualmente.",
      "architecture": {
        "description": "Aplicación web con Next.js y React; Supabase y PostgreSQL forman parte de la persistencia y Redis del stack documentado. El esquema resume responsabilidades, sin afirmar una topología de producción."
      },
      "stack": [
        "Next.js",
        "React",
        "TypeScript",
        "Tailwind",
        "Supabase",
        "PostgreSQL",
        "Redis"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Comercio electrónico",
          "description": "Catálogo, carrito y proceso de compra.",
          "icon": "code"
        },
        {
          "id": "module-2",
          "title": "Gestión comercial",
          "description": "Administración de pedidos, estados y registro manual de pagos.",
          "icon": "flow"
        },
        {
          "id": "module-3",
          "title": "Inventario",
          "description": "Disponibilidad de productos y validación de existencias.",
          "icon": "compass"
        },
        {
          "id": "module-4",
          "title": "Distribución local",
          "description": "Zonas de cobertura y organización de entregas.",
          "icon": "flow"
        },
        {
          "id": "module-5",
          "title": "Cuidado de mascotas",
          "description": "Perfiles, vacunas, medicamentos, peso, recordatorios e historial registrado por sus propietarios.",
          "icon": "code"
        },
        {
          "id": "module-6",
          "title": "Integridad de información",
          "description": "Autenticación, controles de acceso y operaciones transaccionales con idempotencia.",
          "icon": "shield"
        }
      ],
      "diagrams": [
        {
          "id": "pet-functional",
          "kind": "functional",
          "title": "Compra, gestión y cuidado",
          "description": "Ámbitos funcionales del producto, conectados por el recorrido de compra y atención.",
          "width": 800,
          "height": 415,
          "nodes": [
            {
              "id": "n0",
              "label": "Catálogo y carrito",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Pedidos e inventario",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "Entregas y cuidado",
              "x": 400,
              "y": 335
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            }
          ]
        },
        {
          "id": "pet-architecture",
          "kind": "logical",
          "title": "Arquitectura de RafaPet",
          "description": "Responsabilidades de aplicación, identidad, transacciones y control de solicitudes.",
          "width": 800,
          "height": 535,
          "nodes": [
            {
              "id": "n0",
              "label": "Navegador",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Next.js / React",
              "x": 400,
              "y": 195
            },
            {
              "id": "n2",
              "label": "API y lógica de negocio",
              "x": 400,
              "y": 325
            },
            {
              "id": "b0",
              "label": "Supabase Auth",
              "x": 140,
              "y": 455
            },
            {
              "id": "b1",
              "label": "PostgreSQL / RPC",
              "x": 400,
              "y": 455
            },
            {
              "id": "b2",
              "label": "Upstash Redis",
              "x": 660,
              "y": 455
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            },
            {
              "to": "b0",
              "from": "n2"
            },
            {
              "to": "b1",
              "from": "n2"
            },
            {
              "to": "b2",
              "from": "n2"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Aplicación",
          "items": [
            "Next.js",
            "React",
            "TypeScript",
            "Tailwind CSS"
          ]
        },
        {
          "title": "Datos e identidad",
          "items": [
            "Supabase Auth",
            "PostgreSQL",
            "RPC"
          ]
        },
        {
          "title": "Control de solicitudes",
          "items": [
            "Upstash Redis"
          ]
        }
      ]
    },
    "featuredIn": {
      "portfolio": 2,
      "home": 2
    },
    "maturity": "in-development"
  },
  {
    "id": "events",
    "slug": "invitaciones-digitales",
    "name": "Invitaciones digitales y gestión de asistencia",
    "subtitle": "",
    "categoryId": "process-digitalization",
    "area": "Invitaciones digitales y gestión de asistencia",
    "summary": "Una experiencia digital para comunicar una invitación privada y organizar la asistencia a un evento.",
    "publication": "published",
    "selection": "complementary",
    "editorialStatus": "prepared",
    "nature": "own-product",
    "maturity": "in-operation",
    "statusDescription": "Proyecto propio en uso para un evento privado",
    "capabilities": [
      "Invitaciones privadas",
      "Confirmación de asistencia",
      "Administración y CSV"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "events",
      "tone": "violet"
    },
    "relatedServiceIds": [
      "software",
      "transformation"
    ],
    "seo": {
      "title": "Invitaciones digitales y asistencia",
      "description": "Producto propio para invitaciones privadas, confirmación de asistencia y administración de invitados con exportación a CSV."
    },
    "details": {
      "context": "Este proyecto nace de la necesidad de modernizar la organización de eventos privados mediante una experiencia digital personalizada, integrando la presentación de invitaciones, la confirmación de asistencia y la administración centralizada de invitados. La solución transforma un proceso tradicionalmente gestionado mediante mensajes, llamadas y hojas de cálculo en una experiencia digital organizada.",
      "need": "Reunir confirmaciones y preferencias sin depender de mensajes dispersos o transcripción manual.",
      "solution": "Las personas invitadas responden de manera individual o en pareja. La administración consulta las respuestas y puede exportarlas para organizar la asistencia.",
      "experience": "La apertura de la invitación incorpora transiciones visuales y conduce a la presentación del evento, la confirmación de asistencia y el registro de preferencias. El panel reúne respuestas y herramientas de planificación.",
      "value": "Centralizar confirmaciones y preferencias puede facilitar la planificación y reducir la transcripción manual. Los principios de personalización y organización de respuestas podrían aplicarse a otras celebraciones o eventos; esa aplicabilidad no implica gestión multievento implementada.",
      "scope": "Proyecto propio desarrollado para un evento privado, con confirmación de asistencia y administración de invitados. Su alcance actual corresponde a ese evento; otras aplicaciones son posibilidades de evolución.",
      "architecture": {
        "description": "Interfaz y lógica web con Next.js y React, con Supabase y PostgreSQL para la información documentada del evento."
      },
      "stack": [
        "Next.js",
        "React",
        "TypeScript",
        "Supabase",
        "PostgreSQL"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Invitaciones privadas",
          "description": "Enlaces individuales para presentar la invitación de un evento.",
          "icon": "code"
        },
        {
          "id": "module-2",
          "title": "Gestión de invitados",
          "description": "Organización de invitaciones individuales y de parejas.",
          "icon": "flow"
        },
        {
          "id": "module-3",
          "title": "Asistencia",
          "description": "Confirmaciones, rechazos y respuestas parciales de parejas.",
          "icon": "compass"
        },
        {
          "id": "module-4",
          "title": "Preferencias",
          "description": "Alimentación, bebidas y restricciones alimentarias.",
          "icon": "flow"
        },
        {
          "id": "module-5",
          "title": "Administración",
          "description": "Indicadores, filtros y seguimiento manual del envío de invitaciones.",
          "icon": "code"
        },
        {
          "id": "module-6",
          "title": "Exportación",
          "description": "Archivo CSV para apoyar la planificación del evento.",
          "icon": "flow"
        }
      ],
      "diagrams": [
        {
          "id": "invitation-flow",
          "kind": "functional",
          "title": "De la invitación a la planificación",
          "description": "Recorrido funcional de un evento privado.",
          "width": 800,
          "height": 415,
          "nodes": [
            {
              "id": "n0",
              "label": "Invitación privada",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Confirmación y preferencias",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "Administración y CSV",
              "x": 400,
              "y": 335
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            }
          ]
        },
        {
          "id": "invitation-architecture",
          "kind": "logical",
          "title": "Aplicación e información del evento",
          "description": "Capas lógicas para presentar invitaciones, procesar respuestas y organizar datos.",
          "width": 800,
          "height": 550,
          "nodes": [
            {
              "id": "n0",
              "label": "Invitados y administrador",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Next.js / React",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "API y validaciones",
              "x": 400,
              "y": 335
            },
            {
              "id": "n3",
              "label": "Supabase / PostgreSQL",
              "x": 400,
              "y": 470
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            },
            {
              "to": "n3",
              "from": "n2"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Aplicación",
          "items": [
            "Next.js",
            "React",
            "TypeScript",
            "Tailwind CSS"
          ]
        },
        {
          "title": "Persistencia",
          "items": [
            "Supabase",
            "PostgreSQL"
          ]
        }
      ]
    }
  },
  {
    "id": "estrada",
    "slug": "estrada-engineering",
    "name": "Estrada Engineering",
    "subtitle": "Plataforma corporativa segura en Google Cloud",
    "categoryId": "technology-engineering",
    "area": "Plataforma web corporativa",
    "summary": "El sitio de esta empresa, construido y desplegado con las mismas prácticas de seguridad, identidad e infraestructura que proponemos para los sistemas de nuestros clientes.",
    "publication": "published",
    "selection": "featured",
    "editorialStatus": "prepared",
    "nature": "own-product",
    "maturity": "in-operation",
    "statusDescription": "Plataforma propia en operación",
    "capabilities": [
      "Infraestructura como código",
      "Mínimo privilegio",
      "Controles fail-closed"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "cloud-lab",
      "tone": "blue"
    },
    "relatedServiceIds": [
      "security",
      "cloud",
      "software"
    ],
    "seo": {
      "title": "Estrada Engineering: seguridad e infraestructura cloud",
      "description": "Caso de estudio: plataforma corporativa en Google Cloud con Terraform, identidades de mínimo privilegio, imágenes analizadas y controles fail-closed."
    },
    "details": {
      "context": "Estrada Engineering es el sitio corporativo de esta empresa y, a la vez, su caso de estudio más directo. Además de presentar servicios y proyectos, se construyó como se construye un sistema empresarial: con infraestructura reproducible, identidades separadas por función y controles que detienen un error antes de que llegue a producción.",
      "need": "Publicar un sitio corporativo sin depender de configuraciones manuales, credenciales permanentes ni permisos amplios, con la garantía de que el contenido en preparación nunca se publique por error.",
      "solution": "La infraestructura se declara con Terraform y se aplica solo después de revisar el plan exacto. Cada función (administrar, publicar imágenes y ejecutar la aplicación) tiene su propia cuenta de servicio, con permisos acotados y sin llaves permanentes. Las imágenes se construyen con un contexto cerrado, se analizan antes de publicarse y se despliegan en Cloud Run por su digest.",
      "experience": "Para quien visita el sitio, la seguridad no se nota: recorre servicios, proyectos y artículos en una interfaz rápida y accesible. Por debajo, cada página tiene metadatos propios, el contenido en preparación no entra en la versión pública y los entornos de prueba no aparecen en buscadores.",
      "value": "El sitio demuestra en un sistema real que la seguridad se diseña desde el inicio y no se agrega al final. La infraestructura como código permite reconstruir o revertir el entorno de forma controlada, y la separación de identidades limita el impacto de un error o de una credencial comprometida.",
      "scope": "Proyecto propio, desarrollado y operado por Estrada Engineering. El caso describe prácticas de arquitectura y seguridad sin publicar identificadores, configuraciones sensibles ni detalles que faciliten un ataque. Algunas automatizaciones, como la integración continua, se incorporan de forma gradual.",
      "architecture": {
        "description": "Aplicación Next.js empaquetada en un contenedor y ejecutada en Cloud Run, con imágenes en Artifact Registry e infraestructura declarada en Terraform. Los perfiles de construcción separan el contenido de revisión del contenido público."
      },
      "stack": [
        "Next.js",
        "TypeScript",
        "Docker",
        "Terraform",
        "Cloud Run",
        "Artifact Registry"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Infraestructura como código",
          "description": "Recursos de Google Cloud declarados en Terraform y aplicados tras revisar el plan.",
          "icon": "cloud"
        },
        {
          "id": "module-2",
          "title": "Identidades por función",
          "description": "Cuentas de servicio separadas para administrar, publicar y ejecutar, sin llaves permanentes.",
          "icon": "shield"
        },
        {
          "id": "module-3",
          "title": "Mínimo privilegio",
          "description": "Permisos acotados a cada función y, cuando es posible, a recursos concretos.",
          "icon": "shield"
        },
        {
          "id": "module-4",
          "title": "Cadena de imágenes",
          "description": "Contexto de construcción cerrado, análisis de vulnerabilidades y despliegue por digest.",
          "icon": "flow"
        },
        {
          "id": "module-5",
          "title": "Separación de contenido",
          "description": "Perfiles de revisión y público; lo que está en preparación no entra en la versión pública.",
          "icon": "compass"
        },
        {
          "id": "module-6",
          "title": "Controles fail-closed",
          "description": "Pruebas que detienen la construcción ante contenido privado, enlaces rotos o metadatos inválidos.",
          "icon": "code"
        }
      ],
      "diagrams": [
        {
          "id": "code-to-cloud",
          "kind": "deployment",
          "title": "Del código a la nube",
          "description": "Recorrido de un cambio hasta producción; cada paso puede detener el despliegue.",
          "width": 800,
          "height": 820,
          "nodes": [
            {
              "id": "n0",
              "label": "Repositorio",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Construcción con contexto cerrado",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "Análisis de vulnerabilidades",
              "x": 400,
              "y": 335
            },
            {
              "id": "n3",
              "label": "Artifact Registry (digest)",
              "x": 400,
              "y": 470
            },
            {
              "id": "n4",
              "label": "Plan de Terraform revisado",
              "x": 400,
              "y": 605
            },
            {
              "id": "n5",
              "label": "Cloud Run",
              "x": 400,
              "y": 740
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            },
            {
              "to": "n3",
              "from": "n2"
            },
            {
              "to": "n4",
              "from": "n3"
            },
            {
              "to": "n5",
              "from": "n4"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Aplicación",
          "items": [
            "Next.js App Router",
            "React",
            "TypeScript",
            "Tailwind CSS",
            "Zod"
          ]
        },
        {
          "title": "Infraestructura",
          "items": [
            "Google Cloud Run",
            "Artifact Registry",
            "Terraform",
            "Docker"
          ]
        },
        {
          "title": "Seguridad",
          "items": [
            "Cuentas de servicio dedicadas",
            "Tokens de corta duración",
            "Análisis de vulnerabilidades",
            "Despliegue por digest"
          ]
        }
      ]
    },
    "featuredIn": {
      "portfolio": 1,
      "home": 1
    }
  },
  {
    "id": "bandtour",
    "slug": "bandtour",
    "name": "MyBandTour",
    "subtitle": "Cartelera digital de conciertos",
    "categoryId": "digital-products",
    "area": "Cartelera digital de conciertos",
    "summary": "Un prototipo académico para consultar conciertos y administrar su información.",
    "publication": "draft",
    "selection": "complementary",
    "editorialStatus": "prepared",
    "nature": "academic",
    "statusDescription": "Prototipo académico",
    "capabilities": [
      "Cartelera pública",
      "Búsqueda",
      "Administración de conciertos"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "music",
      "tone": "teal"
    },
    "relatedServiceIds": [
      "software",
      "transformation"
    ],
    "details": {
      "context": "MyBandTour es un proyecto académico de desarrollo web orientado a centralizar la publicación, búsqueda y administración de conciertos musicales. La aplicación integra una cartelera de consulta pública y un área administrativa, aplicando principios de arquitectura de software, persistencia de datos y separación de responsabilidades.",
      "need": "Organizar una cartelera consultable y separar la consulta pública de las tareas de administración.",
      "solution": "La cartelera presenta conciertos y permite buscarlos; un área restringida permite administrar sus registros.",
      "experience": "La cartelera prioriza encontrar conciertos; las interfaces administrativas permiten gestionar sus registros de forma diferenciada.",
      "value": "El proyecto explora publicación dinámica de información, catálogos consultables y separación de responsabilidades entre consulta y administración. Estos principios pueden orientar futuros directorios o catálogos comerciales dentro del ecosistema Microsoft.",
      "scope": "Prototipo académico de aplicación web dinámica con ASP.NET MVC y SQL Server, centrado en consulta pública y administración de conciertos.",
      "architecture": {
        "description": "Aplicación ASP.NET MVC con Entity Framework 6 y SQL Server para la organización de datos."
      },
      "stack": [
        "C#",
        "ASP.NET MVC",
        "Entity Framework 6",
        "SQL Server",
        "Bootstrap"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Cartelera digital",
          "description": "Consulta pública de conciertos musicales.",
          "icon": "code"
        },
        {
          "id": "module-2",
          "title": "Búsqueda",
          "description": "Localización de conciertos por agrupación musical.",
          "icon": "compass"
        },
        {
          "id": "module-3",
          "title": "Gestión de conciertos",
          "description": "Registro, modificación y eliminación de información.",
          "icon": "flow"
        },
        {
          "id": "module-4",
          "title": "Administración",
          "description": "Acceso restringido a las tareas de gestión.",
          "icon": "code"
        }
      ],
      "diagrams": [
        {
          "id": "mvc-architecture",
          "kind": "logical",
          "title": "Consulta pública y administración",
          "description": "Arquitectura lógica MVC con acceso a datos en el ecosistema Microsoft.",
          "width": 800,
          "height": 685,
          "nodes": [
            {
              "id": "n0",
              "label": "Visitantes y administración",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Vistas Razor / Bootstrap",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "ASP.NET MVC / C#",
              "x": 400,
              "y": 335
            },
            {
              "id": "n3",
              "label": "Entity Framework / ADO.NET",
              "x": 400,
              "y": 470
            },
            {
              "id": "n4",
              "label": "SQL Server",
              "x": 400,
              "y": 605
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            },
            {
              "to": "n3",
              "from": "n2"
            },
            {
              "to": "n4",
              "from": "n3"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Aplicación",
          "items": [
            "C#",
            "ASP.NET MVC",
            "Razor",
            "Bootstrap"
          ]
        },
        {
          "title": "Persistencia",
          "items": [
            "Entity Framework 6",
            "ADO.NET",
            "SQL Server"
          ]
        }
      ]
    }
  },
  {
    "id": "pethealth",
    "slug": "pethealth",
    "name": "PetHealth Record",
    "subtitle": "Gestión de información veterinaria",
    "categoryId": "digital-products",
    "area": "Gestión de información veterinaria",
    "summary": "Un prototipo académico colaborativo para explorar la organización digital de información veterinaria.",
    "publication": "draft",
    "selection": "complementary",
    "editorialStatus": "prepared",
    "nature": "academic",
    "statusDescription": "Prototipo académico colaborativo",
    "capabilities": [
      "Expedientes",
      "Consultas y vacunas",
      "Directorio"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "animal-health",
      "tone": "violet"
    },
    "relatedServiceIds": [
      "software",
      "transformation"
    ],
    "details": {
      "context": "PetHealth Record es un proyecto académico colaborativo orientado a explorar la digitalización de información veterinaria mediante una plataforma que integra expedientes de mascotas, antecedentes médicos y diferentes perfiles de usuario. El proyecto aborda el diseño de interfaces especializadas y la organización de información relacionada con el cuidado animal.",
      "need": "Reunir antecedentes, consultas y vacunas de mascotas en una experiencia de consulta organizada.",
      "solution": "La interfaz permite explorar registros clínicos y un directorio con persistencia local en el navegador. Los roles son simulados y no representan autorización operativa.",
      "experience": "Las interfaces organizan expedientes y tareas por perfil simulado. El prototipo permite explorar cómo presentar información veterinaria especializada.",
      "value": "El prototipo permite explorar el modelado de información veterinaria, interfaces diferenciadas y expedientes digitales. Su arquitectura frontend modular facilita estudiar flujos especializados y necesidades de digitalización profesional.",
      "scope": "Prototipo académico colaborativo de frontend para información veterinaria, con roles simulados y almacenamiento local. Su alcance es explorar interfaces y flujos de usuario, no la operación de un sistema clínico.",
      "architecture": {
        "description": "Interfaz React y TypeScript construida con Vite. La persistencia documentada utiliza localStorage, sin atribuir servicios backend."
      },
      "stack": [
        "React",
        "TypeScript",
        "Vite",
        "localStorage"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Perfiles de mascotas",
          "description": "Organización de información de los animales de compañía.",
          "icon": "code"
        },
        {
          "id": "module-2",
          "title": "Expedientes veterinarios",
          "description": "Antecedentes y registros de atención.",
          "icon": "flow"
        },
        {
          "id": "module-3",
          "title": "Seguimiento clínico",
          "description": "Registro de vacunas, diagnósticos y procedimientos en el prototipo.",
          "icon": "compass"
        },
        {
          "id": "module-4",
          "title": "Experiencias por perfil",
          "description": "Interfaces para propietarios, veterinarios y administradores con roles simulados.",
          "icon": "code"
        },
        {
          "id": "module-5",
          "title": "Directorio",
          "description": "Consulta de proveedores y servicios.",
          "icon": "compass"
        },
        {
          "id": "module-6",
          "title": "Administración frontend",
          "description": "Prototipado de usuarios y profesionales con persistencia local.",
          "icon": "code"
        }
      ],
      "diagrams": [
        {
          "id": "frontend-architecture",
          "kind": "logical",
          "title": "Prototipo frontend veterinario",
          "description": "Interfaces y servicios frontend con roles simulados y persistencia local.",
          "width": 800,
          "height": 550,
          "nodes": [
            {
              "id": "n0",
              "label": "Perfiles simulados",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "React / TypeScript",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "Servicios frontend",
              "x": 400,
              "y": 335
            },
            {
              "id": "n3",
              "label": "localStorage",
              "x": 400,
              "y": 470
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            },
            {
              "to": "n3",
              "from": "n2"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Frontend",
          "items": [
            "React",
            "TypeScript",
            "Vite",
            "React Router",
            "Tailwind CSS"
          ]
        },
        {
          "title": "Persistencia local",
          "items": [
            "localStorage"
          ]
        }
      ]
    }
  },
  {
    "id": "roomies",
    "slug": "roomies",
    "name": "Listas de compras colaborativas",
    "subtitle": "",
    "categoryId": "process-digitalization",
    "area": "Listas de compras colaborativas",
    "summary": "Un prototipo personal para coordinar listas de compras entre varias personas.",
    "publication": "draft",
    "selection": "complementary",
    "editorialStatus": "prepared",
    "nature": "personal-prototype",
    "statusDescription": "Prototipo personal",
    "capabilities": [
      "Listas compartidas",
      "Historial",
      "Actualizaciones compartidas"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "shared-list",
      "tone": "blue"
    },
    "relatedServiceIds": [
      "software",
      "transformation",
      "cloud"
    ],
    "details": {
      "context": "Listas de compras colaborativas es una aplicación web desarrollada para facilitar la organización de compras entre personas que comparten responsabilidades cotidianas. El proyecto explora la integración de servicios cloud, autenticación de usuarios y sincronización de información para construir una experiencia colaborativa desde diferentes dispositivos.",
      "need": "Mantener una referencia compartida de artículos y cambios sin depender de conversaciones separadas.",
      "solution": "Las personas trabajan sobre listas y artículos, consultan historial y comparten enlaces. La aplicación utiliza suscripciones a cambios para actualizar la información mostrada.",
      "experience": "La lista concentra artículos pendientes e historial, con suscripciones a cambios y selección de tema visual para diferentes preferencias de uso.",
      "value": "Una referencia compartida puede mejorar la visibilidad de artículos pendientes y la coordinación cotidiana. Los principios de listas e historial también pueden orientar futuros checklists o herramientas de coordinación, sin atribuir esas funciones adicionales al prototipo actual.",
      "scope": "Prototipo personal para explorar colaboración mediante servicios cloud administrados, autenticación y actualización dinámica de listas. Su integración de Firebase corresponde al alcance de aprendizaje del proyecto.",
      "architecture": {
        "description": "Interfaz React con Firebase Auth y Firestore para identidad y datos compartidos."
      },
      "stack": [
        "React",
        "Firebase Auth",
        "Firestore"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Listas compartidas",
          "description": "Registro, consulta, marcado y eliminación de artículos.",
          "icon": "flow"
        },
        {
          "id": "module-2",
          "title": "Colaboración",
          "description": "Enlaces para acceder a listas compartidas.",
          "icon": "code"
        },
        {
          "id": "module-3",
          "title": "Actualización dinámica",
          "description": "Suscripciones de Cloud Firestore para recibir cambios.",
          "icon": "cloud"
        },
        {
          "id": "module-4",
          "title": "Historial",
          "description": "Consulta de compras registradas.",
          "icon": "compass"
        },
        {
          "id": "module-5",
          "title": "Identidad",
          "description": "Acceso mediante Google y correo electrónico con Firebase Authentication.",
          "icon": "cloud"
        },
        {
          "id": "module-6",
          "title": "Temas visuales",
          "description": "Opciones de apariencia clara y oscura.",
          "icon": "code"
        }
      ],
      "diagrams": [
        {
          "id": "collaboration-architecture",
          "kind": "logical",
          "title": "Identidad y datos compartidos",
          "description": "Integración de servicios administrados; no representa infraestructura cloud empresarial.",
          "width": 800,
          "height": 405,
          "nodes": [
            {
              "id": "n0",
              "label": "Navegadores de usuarios",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Aplicación React",
              "x": 400,
              "y": 195
            },
            {
              "id": "b0",
              "label": "Firebase Authentication",
              "x": 230,
              "y": 325
            },
            {
              "id": "b1",
              "label": "Cloud Firestore",
              "x": 570,
              "y": 325
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "b0",
              "from": "n1"
            },
            {
              "to": "b1",
              "from": "n1"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Frontend",
          "items": [
            "React",
            "JavaScript",
            "React Router",
            "CSS"
          ]
        },
        {
          "title": "Servicios administrados",
          "items": [
            "Firebase Authentication",
            "Cloud Firestore"
          ]
        }
      ]
    }
  },
  {
    "id": "network",
    "slug": "diseno-redes-empresariales",
    "name": "Diseño de redes empresariales",
    "subtitle": "",
    "categoryId": "technology-engineering",
    "area": "Diseño de redes empresariales",
    "summary": "Una simulación académica de red para un escenario empresarial hipotético.",
    "publication": "draft",
    "selection": "complementary",
    "editorialStatus": "prepared",
    "nature": "academic-simulation",
    "statusDescription": "Simulación académica grupal",
    "capabilities": [
      "Segmentación VLAN",
      "Direccionamiento VLSM",
      "Conectividad"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "network",
      "tone": "teal"
    },
    "relatedServiceIds": [
      "consulting"
    ],
    "details": {
      "context": "Proyecto de ingeniería orientado al diseño y simulación de una infraestructura de red empresarial para un escenario hipotético de aproximadamente 150 usuarios. La propuesta contempla la organización de segmentos de red, planificación del direccionamiento IP, conectividad entre departamentos y configuración de servicios de infraestructura mediante herramientas de simulación.",
      "need": "Planificar la organización de usuarios, servicios y conectividad antes de una eventual implementación física.",
      "solution": "El escenario representa segmentación VLAN, direccionamiento VLSM, servicios y conectividad mediante herramientas de simulación.",
      "experience": "El escenario se estudia mediante una topología y planes de direccionamiento, con configuraciones documentadas de equipos y servicios.",
      "value": "La simulación permite estudiar planificación de infraestructura, organización departamental, dimensionamiento de subredes y conectividad lógica. Su propósito es comunicar decisiones de diseño y evaluar alternativas en un escenario académico controlado.",
      "scope": "Proyecto académico colaborativo de diseño y simulación de redes mediante Cisco Packet Tracer. Explora direccionamiento, segmentación y conectividad; no acredita implementación física ni continuidad operativa.",
      "architecture": {
        "description": "Modelo de red en Cisco Packet Tracer con configuración IOS. El alcance es de simulación."
      },
      "stack": [
        "Cisco Packet Tracer",
        "Cisco IOS"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Diseño de red",
          "description": "Organización jerárquica de equipos en un escenario académico.",
          "icon": "compass"
        },
        {
          "id": "module-2",
          "title": "Segmentación",
          "description": "Organización lógica mediante VLAN.",
          "icon": "flow"
        },
        {
          "id": "module-3",
          "title": "Direccionamiento",
          "description": "Planificación de subredes mediante VLSM.",
          "icon": "compass"
        },
        {
          "id": "module-4",
          "title": "Conectividad",
          "description": "Enrutamiento, troncales y salida mediante NAT/PAT documentados.",
          "icon": "flow"
        },
        {
          "id": "module-5",
          "title": "Servicios",
          "description": "Configuraciones documentadas de DHCP, DNS y HTTP.",
          "icon": "code"
        },
        {
          "id": "module-6",
          "title": "Administración",
          "description": "Exploración de Cisco IOS y acceso mediante SSH.",
          "icon": "compass"
        }
      ],
      "diagrams": [
        {
          "id": "network-topology",
          "kind": "network",
          "title": "Organización de la red simulada",
          "description": "Esquema jerárquico conceptual. Los enlaces dobles están documentados como diseño; no acreditan redundancia o failover verificados.",
          "width": 800,
          "height": 705,
          "nodes": [
            {
              "id": "external",
              "label": "Red externa simulada",
              "x": 400,
              "y": 65
            },
            {
              "id": "router",
              "label": "Router perimetral",
              "x": 400,
              "y": 195
            },
            {
              "id": "da",
              "label": "Distribución A",
              "x": 230,
              "y": 325
            },
            {
              "id": "db",
              "label": "Distribución B",
              "x": 570,
              "y": 325
            },
            {
              "id": "a1",
              "label": "Acceso 1",
              "x": 230,
              "y": 475
            },
            {
              "id": "a2",
              "label": "Acceso 2",
              "x": 570,
              "y": 475
            },
            {
              "id": "segments",
              "label": "Usuarios y servicios",
              "x": 400,
              "y": 625
            }
          ],
          "edges": [
            {
              "to": "router",
              "from": "external"
            },
            {
              "to": "da",
              "from": "router"
            },
            {
              "to": "db",
              "from": "router"
            },
            {
              "to": "a1",
              "from": "da"
            },
            {
              "to": "a2",
              "from": "da"
            },
            {
              "to": "a1",
              "from": "db"
            },
            {
              "to": "a2",
              "from": "db"
            },
            {
              "to": "segments",
              "from": "a1"
            },
            {
              "to": "segments",
              "from": "a2"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Herramientas",
          "items": [
            "Cisco Packet Tracer",
            "Cisco IOS"
          ]
        },
        {
          "title": "Conceptos y protocolos",
          "items": [
            "TCP/IP",
            "VLAN",
            "VLSM",
            "IEEE 802.1Q",
            "DHCP",
            "DNS",
            "HTTP",
            "NAT/PAT",
            "SSH",
            "STP"
          ]
        }
      ]
    }
  },
  {
    "id": "data",
    "slug": "integracion-analisis-datos",
    "name": "Integración y análisis de datos",
    "subtitle": "",
    "categoryId": "technology-engineering",
    "area": "Integración y análisis de datos",
    "summary": "Un proyecto académico que organiza datos desde un origen relacional hasta un modelo orientado a consultas.",
    "publication": "published",
    "selection": "complementary",
    "editorialStatus": "prepared",
    "nature": "academic",
    "statusDescription": "Proyecto académico y de práctica",
    "capabilities": [
      "Integración de datos",
      "Modelo dimensional",
      "Consultas"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "data",
      "tone": "violet"
    },
    "relatedServiceIds": [
      "software",
      "transformation"
    ],
    "seo": {
      "title": "Integración de datos con Oracle",
      "description": "Proyecto académico de ingeniería de datos: ETL con SQL y PL/SQL desde un origen relacional hasta un modelo dimensional en Oracle."
    },
    "details": {
      "context": "Proyecto de ingeniería de datos orientado a la integración, transformación y organización de información transaccional relacionada con compras y almacén. La solución explora la construcción de una arquitectura de datos que transforma información operativa en estructuras dimensionales orientadas a consultas analíticas, mediante procesos de extracción, transformación y carga.",
      "need": "Preparar información dispersa en estructuras que faciliten su consulta y análisis.",
      "solution": "Los datos pasan por un área de preparación y procesos de extracción, transformación y carga hacia un modelo dimensional.",
      "experience": "El trabajo se expresa mediante modelos de datos, procesos ETL y consultas SQL. La lectura conjunta del pipeline y el esquema dimensional permite comprender el recorrido de la información.",
      "value": "La integración y transformación de datos transaccionales busca preparar información consistente para consultas analíticas. El modelo puede servir como base de futuros reportes o soluciones de inteligencia de negocios, fuera del alcance implementado del proyecto.",
      "scope": "Proyecto académico de ingeniería de datos con tecnologías Oracle, desarrollado con datos de ejercicios universitarios y de práctica, sin información de organizaciones reales. Explora integración, ETL y modelos dimensionales mediante cargas de inserción; no incluye dashboards ni una operación analítica productiva.",
      "architecture": {
        "description": "Oracle SQL y PL/SQL para origen relacional, staging, procesos ETL y modelo dimensional."
      },
      "stack": [
        "Oracle SQL",
        "PL/SQL"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Modelado relacional",
          "description": "Organización de datos transaccionales de compras y almacén.",
          "icon": "code"
        },
        {
          "id": "module-2",
          "title": "Preparación",
          "description": "Área de staging para organizar información de origen.",
          "icon": "flow"
        },
        {
          "id": "module-3",
          "title": "Integración ETL",
          "description": "Procesos de extracción, transformación y carga mediante SQL y PL/SQL.",
          "icon": "flow"
        },
        {
          "id": "module-4",
          "title": "Validación",
          "description": "Mecanismos de validación y registro de rechazos dentro del alcance académico.",
          "icon": "compass"
        },
        {
          "id": "module-5",
          "title": "Modelo dimensional",
          "description": "Tabla de hechos y dimensiones para estructurar consultas.",
          "icon": "code"
        },
        {
          "id": "module-6",
          "title": "Consulta analítica",
          "description": "Consultas SQL sobre la información consolidada.",
          "icon": "compass"
        }
      ],
      "diagrams": [
        {
          "id": "data-pipeline",
          "kind": "logical",
          "title": "Del origen a la consulta",
          "description": "Procesos de integración y preparación de información transaccional.",
          "width": 800,
          "height": 820,
          "nodes": [
            {
              "id": "n0",
              "label": "Origen relacional",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "ETL SQL / PL/SQL",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "Staging y validación",
              "x": 400,
              "y": 335
            },
            {
              "id": "n3",
              "label": "ETL al modelo dimensional",
              "x": 400,
              "y": 470
            },
            {
              "id": "n4",
              "label": "Data Warehouse",
              "x": 400,
              "y": 605
            },
            {
              "id": "n5",
              "label": "Consultas SQL",
              "x": 400,
              "y": 740
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            },
            {
              "to": "n3",
              "from": "n2"
            },
            {
              "to": "n4",
              "from": "n3"
            },
            {
              "to": "n5",
              "from": "n4"
            }
          ]
        },
        {
          "id": "star-model",
          "kind": "dimensional",
          "title": "Hechos y dimensiones",
          "description": "Modelo dimensional conceptual sin atributos. Calendario corresponde a la dimensión temporal DIM_TIEMPO.",
          "width": 800,
          "height": 600,
          "nodes": [
            {
              "id": "fact",
              "label": "FACT_TRANSACCION",
              "x": 400,
              "y": 345
            },
            {
              "id": "client",
              "label": "Cliente",
              "x": 140,
              "y": 165
            },
            {
              "id": "product",
              "label": "Producto",
              "x": 660,
              "y": 165
            },
            {
              "id": "type",
              "label": "Tipo de producto",
              "x": 140,
              "y": 505
            },
            {
              "id": "shipping",
              "label": "Tipo de envío",
              "x": 660,
              "y": 505
            },
            {
              "id": "time",
              "label": "Calendario / DIM_TIEMPO",
              "x": 400,
              "y": 65
            }
          ],
          "edges": [
            {
              "to": "client",
              "from": "fact"
            },
            {
              "to": "product",
              "from": "fact"
            },
            {
              "to": "type",
              "from": "fact"
            },
            {
              "to": "shipping",
              "from": "fact"
            },
            {
              "to": "time",
              "from": "fact"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Tecnologías",
          "items": [
            "Oracle Database",
            "SQL",
            "PL/SQL"
          ]
        },
        {
          "title": "Organización del código",
          "items": [
            "Packages",
            "Stored procedures",
            "Functions"
          ]
        },
        {
          "title": "Conceptos",
          "items": [
            "Modelo relacional",
            "Staging",
            "ETL",
            "Data Warehouse",
            "Modelo dimensional"
          ]
        }
      ]
    }
  },
  {
    "id": "containers-lab",
    "slug": "containerized-applications-lab",
    "name": "Contenedores y despliegue de aplicaciones",
    "subtitle": "",
    "categoryId": "technology-engineering",
    "area": "Contenedores y despliegue de aplicaciones",
    "summary": "Un laboratorio técnico sobre empaquetado de aplicaciones y configuración de su despliegue.",
    "publication": "published",
    "selection": "complementary",
    "editorialStatus": "prepared",
    "nature": "lab",
    "statusDescription": "Laboratorio técnico de aprendizaje y experimentación",
    "capabilities": [
      "Imágenes Docker",
      "Construcción multietapa",
      "Manifiestos Kubernetes"
    ],
    "visual": {
      "kind": "illustration",
      "graphic": "containers-lab",
      "tone": "blue"
    },
    "relatedServiceIds": [
      "cloud",
      "software"
    ],
    "seo": {
      "title": "Laboratorio de Docker y Kubernetes",
      "description": "Laboratorio de construcción multietapa con Docker y configuración declarativa de Deployment y Service en Kubernetes."
    },
    "details": {
      "context": "Laboratorio de ingeniería tecnológica orientado a explorar la construcción, empaquetado y despliegue de aplicaciones mediante tecnologías de contenedores. El proyecto integra diferentes estrategias de construcción de imágenes Docker y configuraciones declarativas de Kubernetes, utilizando aplicaciones web como escenarios de experimentación.",
      "need": "Explorar cómo separar la construcción de una aplicación de su entorno de ejecución.",
      "solution": "El laboratorio reúne imágenes simples y multietapa, aplicaciones web y manifiestos que describen Deployment y Service en Kubernetes.",
      "experience": "Los ejemplos separan la construcción multietapa de un frontend y la configuración de una aplicación backend en Kubernetes. Son dos laboratorios independientes.",
      "value": "Los laboratorios exploran estandarización de entornos, portabilidad, separación entre construcción y ejecución y configuración declarativa. La construcción multietapa ofrece una vía para estudiar optimización de imágenes; estos objetivos no equivalen a mejoras medidas ni a alta disponibilidad.",
      "scope": "Laboratorios prácticos en un entorno local con Docker y Minikube. No representan una implementación productiva ni una validación de extremo a extremo de todos sus componentes.",
      "architecture": {
        "description": "Docker para construcción de imágenes; Node.js, Express, React, Vite y Nginx en los ejemplos; manifiestos Kubernetes para describir recursos."
      },
      "stack": [
        "Docker",
        "Node.js",
        "Express",
        "React",
        "Vite",
        "Nginx",
        "Kubernetes"
      ],
      "modules": [
        {
          "id": "module-1",
          "title": "Contenedorización",
          "description": "Empaquetado de aplicaciones y dependencias con Docker.",
          "icon": "cloud"
        },
        {
          "id": "module-2",
          "title": "Construcción multietapa",
          "description": "Separación de compilación y ejecución del frontend.",
          "icon": "code"
        },
        {
          "id": "module-3",
          "title": "Backend de ejemplo",
          "description": "Aplicación Node.js y Express en un laboratorio independiente.",
          "icon": "code"
        },
        {
          "id": "module-4",
          "title": "Distribución del frontend",
          "description": "React y Vite con artefactos servidos por Nginx.",
          "icon": "cloud"
        },
        {
          "id": "module-5",
          "title": "Configuración declarativa",
          "description": "Deployment de Kubernetes con dos réplicas deseadas.",
          "icon": "flow"
        },
        {
          "id": "module-6",
          "title": "Exposición de servicios",
          "description": "Service con selección de Pods y mapeo del puerto 80 al 3000.",
          "icon": "cloud"
        }
      ],
      "diagrams": [
        {
          "id": "multistage-build",
          "kind": "build",
          "title": "Laboratorio de frontend multietapa",
          "description": "Construcción del frontend separada de su distribución mediante Nginx.",
          "width": 800,
          "height": 685,
          "nodes": [
            {
              "id": "n0",
              "label": "React / Vite y dependencias",
              "x": 400,
              "y": 65
            },
            {
              "id": "n1",
              "label": "Build con Node.js",
              "x": 400,
              "y": 200
            },
            {
              "id": "n2",
              "label": "Artefactos dist/",
              "x": 400,
              "y": 335
            },
            {
              "id": "n3",
              "label": "Runtime Nginx",
              "x": 400,
              "y": 470
            },
            {
              "id": "n4",
              "label": "Imagen final",
              "x": 400,
              "y": 605
            }
          ],
          "edges": [
            {
              "to": "n1",
              "from": "n0"
            },
            {
              "to": "n2",
              "from": "n1"
            },
            {
              "to": "n3",
              "from": "n2"
            },
            {
              "to": "n4",
              "from": "n3"
            }
          ]
        },
        {
          "id": "kubernetes-config",
          "kind": "kubernetes",
          "title": "Laboratorio de backend en Kubernetes",
          "description": "El Service dirige tráfico a Pods seleccionados. El Deployment declara dos réplicas deseadas; no representa Pods en ejecución.",
          "width": 800,
          "height": 625,
          "nodes": [
            {
              "id": "client",
              "label": "Cliente",
              "x": 400,
              "y": 65
            },
            {
              "id": "service",
              "label": "Service LoadBalancer",
              "x": 400,
              "y": 195
            },
            {
              "id": "p1",
              "label": "Pod: Node.js / Express",
              "x": 230,
              "y": 365
            },
            {
              "id": "p2",
              "label": "Pod: Node.js / Express",
              "x": 570,
              "y": 365
            },
            {
              "id": "deployment",
              "label": "Deployment: 2 réplicas",
              "x": 400,
              "y": 545
            }
          ],
          "edges": [
            {
              "to": "service",
              "label": "Puerto 80",
              "from": "client"
            },
            {
              "to": "p1",
              "label": "3000",
              "from": "service"
            },
            {
              "to": "p2",
              "label": "3000",
              "from": "service"
            },
            {
              "to": "p1",
              "label": "",
              "control": true,
              "from": "deployment"
            },
            {
              "to": "p2",
              "label": "",
              "control": true,
              "from": "deployment"
            }
          ]
        }
      ],
      "technologyGroups": [
        {
          "title": "Contenedores",
          "items": [
            "Docker",
            "Kubernetes"
          ]
        },
        {
          "title": "Aplicaciones de ejemplo",
          "items": [
            "Node.js",
            "Express",
            "React",
            "Vite",
            "Nginx"
          ]
        },
        {
          "title": "Contexto local documentado",
          "items": [
            "Docker Desktop",
            "Minikube",
            "WSL 2"
          ]
        }
      ]
    }
  }
];
