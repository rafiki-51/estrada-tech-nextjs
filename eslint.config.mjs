import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{ group: ["@/content/project-candidates", "@/content/projects", "**/content/project-candidates", "**/content/projects", "./project-candidates"], message: "El runtime solo debe consumir @build/content; el inventario editorial no es una dependencia desplegable." }],
      }],
    },
  },
  { files: ["src/content/projects.ts"], rules: { "no-restricted-imports": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".app-build/**",
    ".app-next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Local evidence and tools, not versioned:
    ".container-evidence/**",
  ]),
]);

export default eslintConfig;
