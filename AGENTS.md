# Estrada Engineering - Engineering Guidelines

## 1. Metodologia

- Comprender el codigo y las convenciones relevantes antes de modificarlo.
- Implementar directamente las tareas autorizadas. Resolver decisiones menores sin solicitar aprobaciones adicionales.
- Consultar al propietario ante cambios arquitectonicos, riesgos materiales, costos o ampliaciones de alcance.
- Evitar sobreingenieria, investigaciones extensas y verificaciones redundantes.

## 2. Responsabilidades

- El agente de desarrollo (Codex o Claude Code) se encarga del analisis, desarrollo, refactorizacion y correccion de codigo.
- El propietario ejecuta Git, Docker, Terraform, gcloud, despliegues y operaciones rutinarias de terminal.
- Proporcionar los comandos necesarios para que el propietario los ejecute.
- El agente de desarrollo (Codex o Claude Code) puede realizar lecturas y comprobaciones locales necesarias para desarrollar codigo. Otras operaciones requieren autorizacion explicita.
- No revertir cambios del propietario ni intervenir en otros proyectos o laboratorios.

## 3. Seguridad

- Aplicar security by design, least privilege y defense in depth.
- Proteger secretos, credenciales, datos privados y configuraciones sensibles.
- No transmitir informacion privada a servicios externos sin autorizacion.
- Preservar exclusiones de Git, Docker, build contexts, capas y caches.
- No debilitar controles de seguridad ni ejecutar operaciones destructivas sin autorizacion.

## 4. Arquitectura

- Respetar Next.js App Router, React, TypeScript, Zod y la separacion servidor/cliente.
- Preservar APP_ENV, APP_BUILD_PROFILE, APP_ORIGIN, NODE_ENV y controles fail-closed.
- Mantener aislamiento LOCAL/DEV/PRD y REVIEW/PUBLIC.
- REVIEW local debe permanecer en loopback y REVIEW cloud requiere autenticacion.
- No exponer contenido privado ni alterar la compatibilidad segura con Vercel.
- No modificar arquitectura aprobada, instalar dependencias ni cambiar infraestructura sin autorizacion.

## 5. Calidad y eficiencia

- Consultar solamente los archivos relevantes para la tarea.
- Reutilizar evidencia vigente y ejecutar pruebas proporcionales al cambio.
- No desactivar pruebas, validaciones, linting ni controles de tipos.
- Utilizar los scripts existentes del proyecto.
- Entregar informes breves: cambios, resultados, bloqueos y siguiente accion.
- Distinguir resultados verificados de supuestos y recomendaciones.

## 6. Documentacion

- MIGRACION-GCP.md es un archivo historico. No leerlo ni actualizarlo rutinariamente.
- Consultar o modificar la bitacora solamente por solicitud expresa del propietario.
- No crear documentacion administrativa adicional sin necesidad.
- Mantener las exclusiones existentes y preservar los archivos historicos.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
