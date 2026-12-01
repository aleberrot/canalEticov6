# Frontend en un servidor propio

Requiere Node 24+ solo para compilar. Ejecutar `npm ci`, `npm run check`, `npm test` y compilar con `VITE_CANAL_API_URL` igual al origen HTTPS de la API. No usar una ruta /api ni secretos en esa variable.

Linux: `VITE_CANAL_API_URL=https://canal.suempresa.cl npm run build`.

PowerShell: `$env:VITE_CANAL_API_URL='https://canal.suempresa.cl'` y luego `npm run build`.

Copiar el contenido de dist al directorio del servidor web. Configurar fallback de las rutas de la SPA a index.html y proxy de /api al backend, o usar un origen API separado y CORS exacto. La compilación contiene el origen API; cambiarlo exige recompilar. No reutilizar un dist construido para Render en el servidor del cliente sin verificarlo.

El Dockerfile usa Node para compilar y Nginx para servir. `deployment/server-nginx.conf` supone un servicio api:8080 en la misma red Docker y TLS terminado en un proxy confiable anterior. No exponer el puerto HTTP interno directamente a Internet.

La guía completa, Compose, ejemplos Linux/Windows, base nueva/migración, backup, correo y validaciones están en `deployment/handoff/` y `docs/entrega/` del backend. Colocar los repositorios en carpetas hermanas backend y frontend.
