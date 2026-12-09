import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { verifyContext } from "./container-context.mjs";
import { resolveConfig, assertCoherent } from "./app-config.mjs";
import { inspectRuntimeArtifact } from "./inspect-runtime-artifact.mjs";
import { validateArtifact } from "./artifact-validation.mjs";

try {
  if (process.env.APP_CONTAINER_BUILD !== "1" || process.env.NODE_ENV !== "production") throw new Error("Modo de construcción de contenedor inválido");
  const context = verifyContext(process.cwd(), { dependencies: true });
  assertCoherent(context.config, resolveConfig(process.env));
  if (process.env.APP_SOURCE_REVISION !== context.provenance.baseCommit) throw new Error("Revisión declarada distinta de las entradas del contexto");
  const run = args => {
    const result = spawnSync(process.execPath, args, { stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
    if (result.error || result.status !== 0) throw new Error("Falló una comprobación del build");
  };
  run(["--test", "tests/container-runtime.test.mjs"]);
  run(["node_modules/eslint/bin/eslint.js"]);
  run(["scripts/app.mjs", "build"]);
  const evidence = inspectRuntimeArtifact(process.cwd(), { standalone: true });
  validateArtifact(process.cwd(), process.env);
  fs.writeFileSync(path.join(".app-build", "container-inspection.json"), JSON.stringify(evidence, null, 2));
  console.log(JSON.stringify({ verifiedStandalone: true, ...evidence }, null, 2));
} catch (error) { console.error(`Construcción rechazada: ${error.message}`); process.exitCode = 1; }
