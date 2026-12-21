---
title: "Fixture del blog: todo el subconjunto admitido"
description: Fixture de prueba que ejercita cada construcción del Markdown restringido del blog corporativo.
abstractEn: Test fixture covering every construct of the restricted Markdown subset.
category: seguridad-nube
publishedAt: 2026-03-10
updatedAt: 2026-04-02
status: published
---

Párrafo inicial con **negrita**, *cursiva*, `código en línea`, un [enlace externo](https://cloud.google.com/iam/docs) y una [ruta interna](/services/cybersecurity).
Esta segunda línea continúa el mismo párrafo.

## Primer tema

### Un subtítulo

- Elemento sin orden uno.
- Elemento sin orden dos con `código`.

1. Paso uno.
2. Paso dos.

```gcloud
gcloud projects get-iam-policy mi-proyecto <sin-html>
```

```
texto sin etiqueta
```

> [!PRACTICA]
> Usa cuentas de servicio dedicadas.
>
> Un segundo párrafo de la nota.

> [!NOTA]
> Una nota informativa.

> [!ATENCION]
> Un aviso importante.

| Rol | Alcance |
| --- | :---: |
| Viewer | **Lectura** |
| Editor | Escritura |

## Primer tema

Un h2 repetido para verificar ids únicos.

## Conclusión previa

> [!CONCLUSION]
> Cierre del fixture.
