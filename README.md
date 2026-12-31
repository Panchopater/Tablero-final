# Tablero Final

Resultados de básquet en vivo: partidos del día, próximos y anteriores, tablas de posiciones, bajas por lesión y noticias.

## Qué funciona hoy

| Sección | Fuente | Se actualiza |
| --- | --- | --- |
| NBA, NBA G League, WNBA, NCAA masculina y femenina: partidos y resultados | API pública de ESPN | Cada 30 segundos con partidos en vivo; si no, cada 5 minutos |
| Bajas de la NBA, con fecha estimada de regreso | Partes de lesiones de ESPN | Cada 10 minutos |
| Tablas de NBA, G League y WNBA | ESPN | Al abrir la página |
| Noticias (solo titular y link al medio) | Google Noticias, vía `scripts/news.mjs` | Cada 30 minutos con GitHub Actions |

Las ligas argentinas (Nacional, Argentina, Femenina y de Desarrollo) salen del sitio oficial de la Asociación de Clubes. Las sudamericanas, europeas y asiáticas aparecen en la sección Ligas como «Próximamente» hasta conectar sus fuentes. La Liga Federal (CABB) vuelve en 2027.

## Base propia de partidos (`data/historial/`)

Cada partido terminado que traen las fuentes queda guardado en `data/historial/<liga>.json`, un partido por renglón, con su resultado y su temporada (`temp`). Ese archivo nunca se borra: si el sitio de una liga deja de mostrar partidos, por ejemplo cuando pasa a la temporada siguiente, acá siguen estando.

- Lo arma `scripts/historial.mjs`, que corren las actualizaciones después de bajar los datos.
- Si una fuente deja de mostrar partidos jugados de la misma temporada, la página los sigue mostrando.
- Cuando una liga arranca otra temporada, cambiá su temporada en `SEASON`, dentro de `scripts/historial.mjs`, además del script de esa liga.
- Las planillas de las ligas argentinas se guardan aparte, en `data/partidos/`.
- La NBA, la G League, la WNBA y la NCAA no se guardan: la página las pide en el momento a ESPN.

## Publicar con GitHub Pages (gratis)

1. En el repositorio: **Settings → Pages**.
2. En **Source** elegí **Deploy from a branch**, rama **main** y carpeta **/ (root)**. Guardá.
3. En uno o dos minutos la página queda en `https://<usuario>.github.io/tablero-final/`.

Las noticias se cargan solas: el flujo **Noticias** (pestaña **Actions**) corre cada 30 minutos. Para la primera carga, entrá a **Actions → Noticias → Run workflow**.

## Dominio propio (tablerofinal.com.ar)

1. Registrá el dominio en NIC Argentina (nic.ar).
2. En **Settings → Pages → Custom domain** escribí `tablerofinal.com.ar` y guardá.
3. En la zona DNS del dominio cargá estos registros A apuntando a GitHub Pages: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`, y un CNAME `www` hacia `<usuario>.github.io`.
4. Cuando el certificado esté listo, activá **Enforce HTTPS**.

## Archivos

- `index.html`, `styles.css`, `app.js`: la página. Sin dependencias ni compilación.
- `scripts/news.mjs`: junta titulares y escribe `data/news.json`.
- `.github/workflows/news.yml`: corre el script cada 30 minutos.

## Servidor en vivo (Cloudflare Workers)

Las ligas argentinas se actualizan al momento con un servidor chico en Cloudflare Workers (carpeta `worker/`).
Lee el sitio oficial de la liga cuando alguien abre la página y guarda la respuesta 30 segundos.
Se publica solo desde GitHub Actions (`.github/workflows/worker.yml`) cuando cambia `worker/` o `scripts/adc.mjs`.
Necesita un secreto en el repositorio: `CLOUDFLARE_API_TOKEN`. El ID de la cuenta está en `worker/wrangler.toml`.
La dirección del servidor va en `app.js`, en la variable `API`. Si está vacía, la página usa solo lo que guarda el bot de GitHub.
