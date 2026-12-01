# WEBETIKO — frontend

Aplicación React 18, TypeScript y Vite del Canal Ético. Presenta canales por empresa, formularios General/Ley Karin, sucursales, seguimiento con aportes y adjuntos, y administración. El backend se mantiene en [aleberrot/canal_etico](https://github.com/aleberrot/canal_etico).

`emp-01` y `emp-02` son canales de ejemplo; Mathiesen es el canal del cliente, con 17 sucursales. La navegación conserva el contexto de empresa. Las fechas se presentan en America/Santiago.

## Declaraciones y términos

Ambos formularios requieren términos, declaración de veracidad y verificación de seguridad. Karin exige además identificación del denunciante. Al intentar enviar sin marcar «Declaro que la información es verídica», aparece un aviso emergente, se bloquea el envío y el foco vuelve a esa casilla. La comprobación cubre ratón y teclado; después de marcarla continúan las demás validaciones.

Los términos se mantienen en `src/app/data/terms.ts`, con una versión enviada al backend. Son un texto común aprobado de plataforma: la introducción adapta el nombre de la empresa, pero no existen términos particulares por cliente o país. La declaración del navegador no acredita la veracidad de los hechos.

## Requisitos y ejecución

Node 24 o superior y npm. `package-lock.json` es el bloqueo canónico de esta entrega.

```sh
npm ci
# Copiar .env.example a .env.local y establecer la API de desarrollo.
npm run dev
npm run check
npm test
node scripts/build-vercel.mjs
npm run test:truth
```

Vite expone las variables `VITE_*` al navegador: nunca poner secretos en ellas. En Vercel configurar `VITE_CANAL_API_URL` con el endpoint HTTPS del backend antes de compilar. La SPA necesita la reescritura de `vercel.json`.

`test:truth` inicia un Vite local y prueba el aviso de veracidad en General/Karin, escritorio/móvil y teclado. Intercepta la API con datos sintéticos; no crea denuncias ni envía correos reales. Requiere Chromium de Playwright (`npx playwright install chromium`) o `CHROME_EXECUTABLE` con un Chrome local.

La compilación productiva utiliza el script anterior para resolver el origen HTTPS autorizado. `npm run build` también está disponible cuando se configura explícitamente una API HTTPS válida; una API local HTTP sirve para desarrollo, no para compilar producción.

Vercel ejecuta `scripts/build-vercel.mjs`: usa la variable canónica o el origen público revisado de `deployment/production-api.mjs`, sin heredar el alias histórico de Oracle. Una variable canónica explícita insegura o dirigida al destino retirado bloquea el build. Tras publicar, comprobar el bundle y la API real; ver `docs/INCIDENTE_CARGA_20261125.md`.

## Prueba funcional aislada

Arrancar el arnés `AuditBrowserPreviewTest` del backend en 18081, con H2, correo y archivos simulados. Arrancar Vite en `localhost:5173` apuntando a esa API. Instalar el Chromium de Playwright con `npx playwright install chromium` o definir `CHROME_EXECUTABLE` hacia un Chrome local. Ejecutar:

```sh
npm run test:browser
```

El ensayo usa datos sintéticos, acepta términos únicamente locales y no llama a producción. Evidencias en `test-artifacts/`, excluidas de Git. El arnés fija el reloj UTC para verificar la presentación de Chile, incluso con el navegador en UTC.

## Entrega

- `docs/WEBETIKO_REPORTE_CAMBIOS_2026-11-23.md`: matriz de las 20 láminas, pruebas, pendientes y rollback.
- `docs/WEBETIKO_DOCUMENTACION_TECNICA.md`: arquitectura, configuración, operación y transferencia.
- `src/app/services/businessTime.ts`: zona de negocio y tratamiento de fechas históricas.
- `src/app/services/navigation.ts`: retorno contextual a cada empresa.
- `public/marca/webetiko-2026.webp`: logo original de la PPT, optimizado conservando transparencia.

## Correos y publicación

El frontend guarda denuncias y aportes mediante la API. El backend registra sus eventos y envía los avisos de forma asíncrona. Una confirmación de creación no acredita recepción del correo. Gmail API, OAuth, destinatarios y activación se documentan en `docs/CORREO_GMAIL_API.md` del backend; el navegador nunca debe recibir esos secretos.

Publicar el frontend no migra PostgreSQL ni configura el correo. Después del despliegue, verificar el origen incluido en el bundle, los canales y la API activa. Los informes fechados documentan sus versiones históricas y no sustituyen la comprobación del entorno actual.

El CAPTCHA actual se valida en el navegador y la administración conserva autenticación Basic en el almacenamiento del navegador; sus límites están documentados en las auditorías. Sucursales y cambios de alojamiento mantienen su alcance comercial separado de las correcciones originales. Este README no modifica acuerdos de pagos, propiedad o soporte.

## Instalación en servidor del cliente

Consultar [despliegue en servidor](docs/DESPLIEGUE_SERVIDOR.md). El Dockerfile es opcional; también se puede servir dist con Nginx o IIS. La entrega no incluye credenciales ni copias de datos reales.
