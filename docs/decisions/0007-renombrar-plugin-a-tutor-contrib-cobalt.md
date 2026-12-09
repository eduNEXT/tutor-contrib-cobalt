# ADR-0007: Renombrar el plugin a tutor-contrib-cobalt y usar el prefijo COBALT_

## Estado

Aceptado, 2026-12-01. Reemplaza de ADR-0006 la decisión de conservar el nombre
del plugin y los nombres de las flags `ENABLE_COBALT_*`; el resto de esa
decisión sigue vigente.

## Contexto

ADR-0006 distinguió el plugin (`tutor-modern-theming`) del tema que entrega
(Cobalt). Como resultado, el repositorio, el paquete y los settings de Tutor
usan un nombre distinto al del tema. Además, las flags `ENABLE_COBALT_*` no
empiezan con el prefijo `COBALT_`, a diferencia de las llaves de contenido.

## Decisión

Usar el nombre Cobalt también para el plugin, y empezar con `COBALT_` los
settings propios que se renombran a continuación:

| Elemento | Antes | Ahora |
|---|---|---|
| Repositorio y paquete | `tutor-modern-theming` | `tutor-contrib-cobalt` |
| Módulo de Python | `tutor_modern_theming` | `tutorcobalt` |
| Nombre del plugin en Tutor | `tutor-modern-theming` | `cobalt` |
| Carpeta de plantillas | `templates/tutor-modern-theming` | `templates/cobalt` |
| Setting del ref de Git | `MODERN_THEMING_GIT_REF` | `COBALT_GIT_REF` |
| Setting de versión | `TUTOR_MODERN_THEMING_VERSION` | `COBALT_VERSION` |
| Flag del footer | `ENABLE_COBALT_FOOTER` | `COBALT_ENABLE_FOOTER` |
| Flag del header | `ENABLE_COBALT_HEADER` | `COBALT_ENABLE_HEADER` |
| Flag del banner | `ENABLE_COBALT_HOME_BANNER` | `COBALT_ENABLE_HOME_BANNER` |

Se mantienen sin cambio:

- Las llaves de contenido `COBALT_FOOTER_*`, `COBALT_HEADER_*` y
  `COBALT_HOME_BANNER_*`.
- La opción de theming `footer_override`.
- Las llaves estándar de Open edX que el tema lee (`LMS_BASE_URL`, `LOGO_URL`,
  `SITE_NAME`, `SUPPORT_URL`, `PARAGON_THEME_URLS`, etc.).

No se leen los nombres anteriores como respaldo.

## Consecuencias

**Positivas**

- El plugin y el tema comparten el mismo nombre.
- Los settings renombrados usan el prefijo `COBALT_`.

**Negativas**

- Cambio incompatible: cada instalación debe reemplazar el plugin anterior,
  renombrar sus settings, reconstruir las imágenes `mfe` y `openedx` y volver a
  desplegar.
- El plugin activa las tres flags por defecto. Un sitio o tenant que solo tenga
  una flag anterior en `false` verá de nuevo ese componente de Cobalt.
- Las versiones hasta la 0.5.0 conservan los nombres anteriores.
- Los ADR anteriores conservan los nombres de su momento. Para los nombres que
  cambian aquí, este ADR es la referencia.
- El `MFE_CONFIG` de un tenant reemplaza al de los settings de Tutor, así que
  los valores por defecto del plugin no llegan a él. Hay que renombrar todas las
  flags anteriores en cada tenant, también las que están en `true`; un tenant
  que conserve `ENABLE_COBALT_*: true` pierde el componente de Cobalt hasta que
  se renombre.
