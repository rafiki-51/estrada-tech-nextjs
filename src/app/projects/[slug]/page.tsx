import Link from "next/link";
import { notFound } from "next/navigation";

const projectDetails = {
  pethealth: {
    title: "PetHealth Record Platform",
    category: "Product / Full Stack",
    description:
      "Aplicación web desarrollada con React y TypeScript para la gestión digital de historiales médicos de mascotas, integrando usuarios, veterinarios, registros clínicos y marketplace.",
  },
  "academic-system": {
    title: "Academic Management System",
    category: "Backend / PHP",
    description:
      "Sistema web académico desarrollado en PHP con arquitectura MVC personalizada, manejo de roles, matrícula, notas, asistencia y administración de usuarios.",
  },
  amipet: {
    title: "Amipet — Pet E-commerce MVP",
    category: "E-commerce / Cloud",
    description:
      "MVP en desarrollo para una plataforma de e-commerce de productos para mascotas con catálogo dinámico, rutas por producto y enfoque en delivery local.",
  },
  bandtour: {
    title: "Band Tour Management System",
    category: "Web App / MVC",
    description:
      "Aplicación web desarrollada con ASP.NET MVC para gestionar conciertos, incluyendo creación, edición, eliminación, autenticación y panel administrativo.",
  },
  "gym-system": {
    title: "Gym Payment Management System",
    category: "Web Forms",
    description:
      "Sistema web desarrollado en ASP.NET Web Forms para administrar membresías, clientes, pagos y facturas de un gimnasio.",
  },
  rentacar: {
    title: "Car Rental Calculation System",
    category: "Desktop App",
    description:
      "Aplicación desarrollada en C# con arquitectura en capas para calcular alquileres de vehículos, incluyendo tarifas, recargos e IVA.",
  },
  "product-comparator": {
    title: "Product Comparator Demo",
    category: "Frontend / UX",
    description:
      "Prototipo funcional de una plataforma de comparación de productos que permite buscar artículos y visualizar diferentes opciones con precios, tiendas y badges destacados.",
  },
  roomies: {
    title: "Roomies Shopping List",
    category: "Web App / Realtime",
    description:
      "Aplicación web colaborativa desarrollada con React y Firebase que permite a múltiples usuarios gestionar listas de compras compartidas en tiempo real.",
  },
} as const;

export function generateStaticParams() {
  return Object.keys(projectDetails).map((slug) => ({
    slug,
  }));
}

type ProjectKey = keyof typeof projectDetails;

type ProjectDetailProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function ProjectDetail({ params }: ProjectDetailProps) {
  const { slug } = await params;
  const project = projectDetails[slug as ProjectKey];

  if (!project) {
    notFound();
  }

  return (
    <section className="py-20 max-w-4xl mx-auto">
      <Link
        href="/projects"
        className="mb-8 inline-flex text-sm font-medium text-blue-400 hover:text-blue-300 transition"
      >
        ← Volver a proyectos
      </Link>

      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
        {project.category}
      </p>

      <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
        {project.title}
      </h1>

      <p className="text-gray-300 text-lg leading-relaxed">
        {project.description}
      </p>
    </section>
  );
}