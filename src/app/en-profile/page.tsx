export default function EnglishProfilePage() {
  const focusAreas = [
    "Identity & Access Management",
    "Cloud Security",
    "Google Cloud KMS",
    "Certificate Lifecycle Management",
    "Security Architecture Reviews",
    "Software Development",
    "Automation",
    "Databases",
    "Cloud Infrastructure",
  ];

  const techStack = [
    "C#",
    "PHP",
    "JavaScript",
    "TypeScript",
    "Python",
    "React",
    "Next.js",
    "ASP.NET MVC",
    "ASP.NET Web Forms",
    "WinForms",
    "Tailwind CSS",
    "Bootstrap",
    "MySQL",
    "SQL Server",
    "Oracle Database",
    "Firebase",
    "Google Cloud",
    "Cloud Run",
    "Cloud Storage",
    "Cloud KMS",
    "Terraform",
    "Git / GitHub",
    "Azure DevOps",
    "ServiceNow",
    "Jira",
    "Jenkins",
    "Keyfactor",
  ];

  return (
    <section className="py-20">
      <p className="mb-4 text-sm font-semibold uppercase tracking-[0.3em] text-blue-400">
        English Profile
      </p>

      <h1 className="max-w-5xl text-4xl md:text-6xl font-bold tracking-tight mb-8">
        Building secure, scalable and practical solutions across IAM, cloud,
        software development and automation.
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6 text-gray-300 text-lg leading-relaxed">
          <p>
            I am Rafael Estrada, a technology professional focused on Identity
            and Access Management, cloud security, software development,
            automation and practical solution design for real-world environments.
          </p>

          <p>
            My experience combines IAM operations, Google Cloud KMS key
            management, certificate lifecycle management, preliminary security
            reviews, architecture analysis and the development of internal tools
            to optimize technical processes.
          </p>

          <p>
            In addition to security, I have built web applications,
            administrative systems, academic platforms, e-commerce MVPs and
            collaborative apps, working with multiple technologies and database
            systems. I focus on building solutions that are not only functional,
            but also secure, maintainable and useful.
          </p>

          <p>
            My goal is to grow into cloud security, architecture and automation
            roles where I can combine engineering, security and product thinking
            to deliver meaningful solutions.
          </p>
        </div>

        <aside className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
          <h2 className="text-xl font-bold mb-4">Focus Areas</h2>

          <div className="flex flex-wrap gap-2">
            {focusAreas.map((area) => (
              <span
                key={area}
                className="rounded-full border border-gray-700 px-3 py-1 text-sm text-gray-300"
              >
                {area}
              </span>
            ))}
          </div>
        </aside>
      </div>

      <div className="mt-14">
        <h2 className="text-3xl font-bold mb-6">Technical Profile</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
            <h3 className="text-2xl font-bold mb-3">Security & IAM</h3>
            <p className="text-gray-400 leading-relaxed">
              Access management, service accounts, cryptographic key handling,
              certificate lifecycle, security reviews and support for enterprise
              identity processes.
            </p>
          </div>

          <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
            <h3 className="text-2xl font-bold mb-3">Software Development</h3>
            <p className="text-gray-400 leading-relaxed">
              Development of web and desktop applications using React, Next.js,
              TypeScript, C#, PHP, ASP.NET, WinForms, Bootstrap and Tailwind CSS.
            </p>
          </div>

          <div className="rounded-3xl border border-gray-800 bg-gray-900/60 p-6">
            <h3 className="text-2xl font-bold mb-3">Cloud & Automation</h3>
            <p className="text-gray-400 leading-relaxed">
              Hands-on experience with Google Cloud, Cloud KMS, Cloud Run,
              Terraform, Jenkins and automation with Python to streamline
              technical workflows.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-14">
        <h2 className="text-3xl font-bold mb-6">Technologies & Tools</h2>

        <div className="flex flex-wrap gap-3">
          {techStack.map((tech) => (
            <span
              key={tech}
              className="rounded-full border border-gray-700 bg-gray-900/60 px-4 py-2 text-sm text-gray-300 hover:border-blue-500/60 transition"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-14 rounded-3xl border border-blue-500/40 bg-blue-500/10 p-8">
        <h2 className="text-3xl font-bold mb-4">How I Add Value</h2>

        <p className="text-gray-300 text-lg leading-relaxed">
          I can contribute to teams that need to build applications, automate
          processes, integrate systems, work with databases, improve operational
          workflows, review designs from a security perspective or implement
          cloud solutions. My strength lies in connecting security, development
          and operations to deliver clear, reliable and maintainable solutions.
        </p>
      </div>
    </section>
  );
}