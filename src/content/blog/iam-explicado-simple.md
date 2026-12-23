---
title: ¿Qué es IAM? Identidades, accesos y privilegios en tu empresa
seoTitle: ¿Qué es IAM? Identidades, accesos y privilegios
description: Qué es IAM y cómo te ayuda a controlar quién entra, a qué accede y qué puede hacer cada identidad en los sistemas de tu empresa.
abstractEn: IAM (Identity and Access Management) decides who can sign in to your systems, what they can reach and what they can do there. We explain digital identities, phishing-resistant MFA, roles and least privilege, the Joiner-Mover-Leaver lifecycle and what IAM looks like in Google Cloud, with five practical steps to get started.
category: identidad-accesos
publishedAt: 2027-01-15
status: draft
---

Imagina que una persona dejó tu empresa hace seis meses y todavía puede entrar al correo corporativo. O que todo un departamento comparte la misma contraseña para el sistema de facturación, y nadie sabe con certeza quién la tiene. No son escenarios rebuscados: aparecen con facilidad cuando nadie revisa los accesos.

Un antivirus o un firewall no están diseñados para resolverlos. Para eso existe IAM, que complementa esos controles; no los sustituye.

## Qué es IAM, en pocas palabras

IAM significa *Identity and Access Management*, es decir, gestión de identidades y accesos. Es el conjunto de procesos y herramientas con el que tu empresa responde tres preguntas sobre cada persona o sistema que usa sus recursos:

1. ¿Quién eres?
2. ¿A qué puedes entrar?
3. ¿Qué puedes hacer ahí?

Piensa en el gafete de un edificio de oficinas. Te identifica en la recepción, abre las puertas de tu piso y no las del centro de datos, y deja de funcionar el día que te vas. IAM es ese gafete, aplicado a tus aplicaciones, tus datos y tu nube.

## Identidad: quién eres

Una identidad digital es la representación de una persona, una aplicación, un dispositivo o un servicio dentro de un sistema. Lo primero que viene a la mente son las personas: colaboradores, contratistas y proveedores. Pero en una empresa moderna también hay identidades **no humanas**: cuentas de servicio, integraciones entre plataformas, scripts automáticos y, cada vez más, agentes de IA que consultan datos o ejecutan tareas.

Para demostrar quién es, una identidad se **autentica**. La autenticación multifactor (MFA) combina factores de categorías distintas: algo que sabes (una contraseña), algo que tienes (el teléfono o una llave de seguridad) y algo que eres (tu huella o tu rostro). Dos contraseñas no son MFA. Las opciones más robustas son las llaves de seguridad físicas y las passkeys, que resisten el phishing porque están vinculadas al sitio legítimo y no funcionan en una página falsa.

No es un riesgo teórico. El [Data Breach Investigations Report 2026 de Verizon](https://verizon.com/dbir), que analizó más de 22.000 brechas confirmadas, encontró abuso de credenciales en algún punto de la cadena del ataque en el 39 % de los casos. Como vía de acceso inicial pesó menos (13 %), pero las credenciales siguen siendo clave para que un atacante avance una vez dentro.

> [!NOTA]
> Las cuentas de servicio no salen de vacaciones ni renuncian, así que nadie nota cuando siguen activas o acumulan permisos que ya no usan. Cada una debería tener una persona responsable, solo los permisos que necesita y una fecha de revisión, igual que cualquier cuenta humana.

## Acceso y privilegios: qué puedes hacer

Autenticarse no es lo mismo que tener permiso. La **autenticación** confirma quién eres; la **autorización** decide qué puedes hacer. Que alguien entre al sistema contable no significa que deba aprobar pagos.

La forma ordenada de autorizar es con **roles**. En lugar de dar permisos persona por persona, defines qué necesita cada función y asignas a cada persona el rol que le corresponde. Así, cuando alguien entra o cambia de puesto, solo cambias su rol.

| Rol | Puede ver | Puede editar | Puede administrar |
|---|---|---|---|
| Contabilidad | Facturas y reportes financieros | Facturas | Nada |
| Ventas | Clientes y cotizaciones | Cotizaciones | Nada |
| TI | Configuración de los sistemas | Usuarios y equipos | Plataformas, con aprobación |

No es lo mismo poder **ver** información que poder modificarla, borrarla o decidir quién más tiene acceso. Cada nivel adicional es un riesgo adicional si esa cuenta cae en manos equivocadas.

> [!PRACTICA]
> Aplica el principio de mínimo privilegio: cada identidad debe tener solo los permisos que necesita para su trabajo, y nada más. Es más fácil agregar un permiso que alguien pide que descubrir uno que nunca debió tener.

## El ciclo de vida: entrar, cambiar de puesto, salir

Los accesos no se configuran una vez y ya. Cada identidad pasa por tres momentos, que en la industria se conocen como *Joiner, Mover, Leaver* (JML), y en cada uno algo puede salir mal:

- **Alta (Joiner):** la persona entra y recibe acceso a lo que necesita desde el primer día, no a «todo, por si acaso».
- **Cambio de puesto (Mover):** recibe los permisos del nuevo rol y pierde los del anterior. Cuando esto último no pasa, los permisos se acumulan, y con los años alguien que pasó por Ventas, Contabilidad y TI termina con acceso a casi todo.
- **Salida (Leaver):** los accesos se revocan en coordinación con la desvinculación efectiva, ni días antes ni días después. No basta con desactivar la cuenta: también hay que cerrar las sesiones abiertas y revocar los tokens y las llaves de acceso, que pueden seguir funcionando aunque la contraseña cambie.

> [!ATENCION]
> Las cuentas de exempleados que siguen activas son una puerta abierta. Si la baja depende de que alguien se acuerde de avisar a TI, tarde o temprano una cuenta se queda abierta.

## Cómo se ve en la nube

En las plataformas de nube, IAM es la primera línea de defensa. En Google Cloud, cada permiso responde a una fórmula simple: **quién** (una persona, un grupo o una cuenta de servicio) tiene **qué rol** sobre **qué recurso** (un proyecto, un bucket de almacenamiento, una base de datos).

Un error frecuente es asignar el rol Owner (propietario) para «que no haya problemas». Owner concede permisos muy amplios y potencialmente destructivos, como borrar recursos o cambiar quién tiene acceso al proyecto. Lo recomendable es asignar un rol acotado a la tarea. Este comando ilustrativo, que solo debe ejecutar alguien autorizado para administrar el bucket, permite a un grupo de analistas consultar sus archivos:

```gcloud
gcloud storage buckets add-iam-policy-binding gs://reportes-finanzas \
  --member="group:analistas@example.com" \
  --role="roles/storage.objectViewer"
```

El rol Storage Object Viewer permite ver y descargar los archivos, pero por sí mismo no concede permisos para modificarlos, borrarlos ni cambiar quién tiene acceso. Ten en cuenta que en Google Cloud los permisos se suman: el grupo podría tener otros roles asignados en el bucket o heredados del proyecto, así que conviene revisar el conjunto. Y como el permiso se asigna a un grupo y no a personas, dar o quitar acceso es tan simple como agregar o sacar a alguien del grupo.

## Por dónde empezar en tu empresa

No necesitas un proyecto enorme para mejorar. Estos cinco pasos ya reducen buena parte del riesgo:

1. **Haz un inventario.** Lista las cuentas que existen en tus sistemas principales (correo, nube, sistemas financieros), incluidas las de servicio, y a quién pertenece cada una. Lo que no está en la lista no se puede proteger.
2. **Activa MFA en todo lo crítico.** Empieza por el correo, las cuentas de administración y la nube.
3. **Elimina las cuentas compartidas.** Cada persona con su propia cuenta: así sabes quién hizo qué y puedes quitar un acceso sin afectar a los demás.
4. **Define roles.** Agrupa los permisos por función y asígnalos por rol, no persona por persona.
5. **Revisa los accesos con una frecuencia definida.** Por ejemplo, cada trimestre: cada responsable confirma que su equipo, y las cuentas de servicio a su cargo, tienen solo lo que necesitan.

> [!CONCLUSION]
> IAM no es solo crear usuarios o dar permisos: es la forma en que tu empresa controla quién puede hacer qué con su información. No hace falta resolverlo todo de una vez. Un inventario, MFA y roles claros ya cambian el panorama, y cada paso hace más fácil el siguiente.
