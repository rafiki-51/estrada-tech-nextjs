import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateArtifact } from "./artifact-validation.mjs";

export function validateContainerRuntime(root, env) {
  if (env.NODE_ENV !== "production") throw new Error("El contenedor exige NODE_ENV=production");
  if (!/^[1-9][0-9]{0,4}$/.test(env.PORT ?? "") || Number(env.PORT) > 65535) throw new Error("PORT inválido");
  if (env.NEXT_MANUAL_SIG_HANDLE !== undefined) throw new Error("No se admite desactivar las señales de Next");
  return validateArtifact(root, env, { explicit: true, standalone: true });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    validateContainerRuntime(root, process.env);
    if (process.getuid?.() === 0) throw new Error("El servidor no debe ejecutarse como root");
    process.env.HOSTNAME = "0.0.0.0";
    process.env.NEXT_TELEMETRY_DISABLED = "1";
    await import(pathToFileURL(path.join(root, "server.js")).href);
  } catch (error) {
    console.error(`Inicio rechazado: ${error.message}`);
    process.exitCode = 1;
  }
}
