# Instrucciones permanentes de ingeniería — Estrada Engineering

Estas instrucciones se aplican al repositorio y sus subdirectorios. Respetar las instrucciones de mayor prioridad y las autorizaciones vigentes del propietario. Si se identifica un conflicto o un cambio inesperado que afecte el trabajo, detener la acción afectada y reportarlo.

## A. Metodología de trabajo

- Comprender el contexto, la arquitectura y las convenciones antes de modificar código.
- Analizar el impacto técnico, funcional y de seguridad de los cambios.
- Presentar un plan antes de cambios significativos y obtener autorización explícita para implementarlo.
- No solicitar aprobaciones redundantes: una autorización vigente permite ejecutar su alcance, sin extenderlo a otras tareas.
- Ejecutar únicamente el alcance aprobado; no avanzar automáticamente a la siguiente fase.
- Validar los resultados y documentar evidencia, limitaciones y verificaciones pendientes.

## B. Control de cambios y Git

- Verificar rama, commit y estado del repositorio antes y después de cada implementación.
- No ejecutar `git add`, commit, push, merge, rebase, reset, checkout destructivo ni operaciones equivalentes sin autorización explícita.
- No modificar configuraciones globales de Git ni normalizar masivamente archivos sin autorización.
- No eliminar ni revertir cambios del propietario; conservar archivos y trabajo ajenos al alcance.
- Mantener cambios pequeños, coherentes y auditables. Distinguir cambios previos de los realizados durante la tarea.

## C. Seguridad y privacidad

- Aplicar security by design, least privilege y defense in depth.
- No exponer credenciales, tokens, contraseñas, claves privadas ni información sensible.
- No incorporar secretos en código, imágenes Docker, build arguments, logs o documentación.
- No transmitir información privada a servicios externos sin autorización.
- Respetar las exclusiones existentes de Git y las futuras exclusiones de Docker y herramientas cloud; no forzar la inclusión de archivos privados.
- No debilitar controles de seguridad para resolver problemas de implementación.
- Distinguir la exclusión del artefacto final de la exclusión del build context, capas intermedias y cachés: verificar cada superficie aplicable.

## D. Arquitectura y ambientes

- Respetar LOCAL, DEV y PRD (`APP_ENV`: `local`, `dev`, `prd`) y REVIEW/PUBLIC (`APP_BUILD_PROFILE`: `review`, `public`).
- Mantener `NODE_ENV` como modo técnico del framework. DEV puede ejecutar una compilación de producción; no usar el servidor de desarrollo como servidor cloud.
- Preservar `APP_ORIGIN`, las validaciones de configuración, el manifiesto y los controles fail-closed existentes.
- Un cambio de runtime nunca debe habilitar contenido privado excluido durante el build. Preservar la separación de entradas de contenido y evitar contaminación entre perfiles.
- Preservar restricciones de publicación, indexación y exposición: no publicar borradores sin autorización. Las variables, robots y noindex no son autenticación.
- Mantener el acceso local de revisión en loopback y exigir autenticación antes de exponer revisión en DEV cloud.
- Respetar la compatibilidad pública segura de producción y previews de Vercel mientras forme parte del flujo aprobado.
- No cambiar decisiones arquitectónicas aprobadas sin presentar previamente justificación, alternativas e impacto y obtener autorización para el cambio.

## E. Infraestructura y operaciones

- No crear, modificar ni eliminar recursos cloud ni ejecutar despliegues sin autorización explícita.
- No instalar ni actualizar dependencias o herramientas sin aprobación.
- No modificar configuraciones globales del sistema operativo, Docker, WSL, Kubernetes o Terraform sin autorización.
- No intervenir en recursos de otros proyectos o laboratorios. Conservar sus contenedores, imágenes, volúmenes, redes y datos.
- No ejecutar limpiezas masivas, `prune`, factory reset ni eliminación de volúmenes sin autorización específica.
- Considerar costos, seguridad, reproducibilidad, respaldos y recuperación antes de proponer infraestructura.
- Una autorización para inspeccionar no autoriza cambios, eliminaciones ni uso de recursos de otros proyectos.

## F. Calidad de software

- Respetar la arquitectura existente: Next.js App Router, React, TypeScript, Zod y separación servidor/cliente. Consultar versiones y comandos en `package.json`.
- Evitar cambios ajenos al alcance y dependencias innecesarias; favorecer código mantenible, modular y comprensible.
- No desactivar pruebas, validaciones, linting o controles de tipos para ocultar errores.
- Ejecutar pruebas relevantes según el alcance autorizado y evitar repeticiones sin nueva justificación.
- Usar los lanzadores aprobados del proyecto. `npm run dev` conserva el flujo local; las pruebas de integración pueden compilar e iniciar servidores y no son inspecciones de solo lectura.
- Diferenciar pruebas ejecutadas de recomendaciones o pendientes. No declarar validación sin evidencia suficiente ni equiparar simulación local con validación de una plataforma remota.

## G. Documentación y trazabilidad

- Mantener `MIGRACION-GCP.md` como bitácora acumulativa de la migración y actualizarla dentro del alcance autorizado de cada fase.
- Registrar decisiones arquitectónicas, cambios, pruebas, incidentes, soluciones, riesgos y pendientes; preservar decisiones anteriores y explicar sus sustituciones.
- Diferenciar información reportada por el propietario de verificaciones directas del agente; no inventar fechas, comandos, resultados ni capacidades.
- No registrar secretos ni información sensible. Utilizar marcadores genéricos en ejemplos reutilizables.
- Respetar que la bitácora, documentos internos y respaldos DNS están excluidos de Git. Ignorar un archivo no equivale a respaldarlo ni autoriza eliminarlo.
- No crear documentación adicional innecesaria ni modificar documentos ajenos al alcance.

## H. Comunicación y aprendizaje

El propietario participa en el diseño y desarrollo y busca fortalecer conocimientos de ingeniería de software, Cloud Security, Docker, Kubernetes, Terraform y Google Cloud.

- Explicar decisiones técnicas importantes y el propósito de instrucciones relevantes en Dockerfiles, Terraform y pipelines cuando su implementación esté autorizada.
- Presentar alternativas ante decisiones arquitectónicas significativas y comunicar riesgos, trade-offs y limitaciones.
- Favorecer aprendizaje práctico mediante implementación real autorizada, con explicaciones proporcionales a la tarea.
- Evitar pruebas redundantes y procedimientos innecesariamente extensos; comunicar con precisión lo realizado y lo pendiente.
