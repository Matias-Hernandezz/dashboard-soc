# Dashboard SOC (tesis) — reglas para agentes

Las reglas generales (cómo leer los pedidos, cómo razonar y verificar, idioma, git y Engram) están en el `AGENTS.md` de la raíz y valen también acá. Este archivo agrega solo las reglas propias del dashboard.

## Alcance

- **Todo el código vive en `dashboard/`**. No modificar archivos fuera de esta carpeta.
- Se puede **leer** `sql/`, `knowledge-base/` y el resto del repo solo para entender el esquema y la lógica de negocio.

## Entorno

- **Sin instalaciones globales**: Python en `dashboard/backend/.venv`; **pnpm** solo en `dashboard/frontend` (no usar npm en este proyecto).
- Antes de agregar una dependencia nueva, documentar **para qué** sirve en el PR o en el commit.

## Base de datos

- Conexión **solo lectura**: únicamente `SELECT`, consultas **parametrizadas**, `statement_timeout` = 10 s.
- Prohibido DDL, DML de escritura y `REFRESH` desde la API.
- Secretos solo en `dashboard/backend/.env` (ignorado por git). Plantilla: `dashboard/backend/.env.example`.
- Evidencia: solo consultas del catálogo `app/evidence/catalog.py` — **nunca** SQL libre del cliente.

## API

- Auth: **sesión por cookie httpOnly** (`soc_session`), login `POST /api/auth/login` (bcrypt contra `AUTH_PASSWORD_HASH`).
- Público sin sesión: `/api/health`, `/api/auth/*`.
- CORS: `ALLOWED_ORIGINS` (por defecto localhost). Credenciales habilitadas para cookies.
- Cada respuesta incluye `generated_at` (UTC), `data_range` y `git_commit`.
- **Enmascarado de IP en el backend**: IPs públicas → último octeto `xxx`; subred `192.168.x.x` sin enmascarar.
- **Sin datos inventados**: si no hay filas o no aplica la métrica, devolver `null` y la UI muestra «sin datos».

## Criterios de datos (los mismos de la tesis)

Los predicados viven en `backend/app/queries/filters.py`: reutilizarlos, no reescribirlos en cada consulta.

- **Vínculo incidente → evento:** `soc_incidents.alert_id` guarda el id de `soc_events` (tesis § 5.6, DD-10). Unir con `soc_events e ON e.id = i.alert_id`. **No** pasar por `soc_alerts`: quedó sin uso operativo y solo coincide por azar con algunos incidentes.
- **Sintéticos:** excluir siempre los eventos `id` 61 a 99 y los incidentes 1001 a 1005 (`sql/wf4_seed_incidents.sql`), con lista explícita (`NOT BETWEEN`). No usar `id < 1000`: desde P8R hay incidentes reales por encima de 1000.
- **Estados:** el pipeline solo escribe `DETECTED` y `RESOLVED`. «Activo» es todo estado distinto de `RESOLVED`.
- **Enriquecimiento:** informar la tasa sobre eventos con IP pública y sobre el total. Los eventos sin IP no se enriquecen.
- **Enmascarado:** aplicar `mask_ip` a las columnas de IP y `mask_text` a todo texto libre (descripciones de reglas, títulos de incidentes), porque algunas reglas escriben la IP en la descripción.

## MTTA / MTTR

- Calcular desde tablas base (`soc_incidents` unido a `soc_events` por `alert_id`), **no** usar `vw_mtta_mttr` (stub).
- MTTA = `incident.created_at − event.wazuh_timestamp`
- MTTR = `incident.resolved_at − event.wazuh_timestamp` (solo incidentes con `resolved_at`).
- Población: incidentes reales cuyo evento cae en el rango (`event.wazuh_timestamp`), como B.5d. En el corpus (10 al 22/09/2026) da 55 incidentes, MTTA de 64,62 s y MTTR de 70,17 s (medianas).

## Trazas

- La traza evalúa C1 a C5 con las definiciones del § 1.3 de la tesis; C4 compara `vw_events_timeline` con `soc_events` en la hora del evento, como la consulta E.8.
- Traza confirmatoria (la que sostiene el veredicto de la tesis): P9b, eventos 28423, 28801, 29344, 29794 y 30262, con los incidentes 1629, 1641, 1648, 1663 y 1676 (R1 a R5), sobre la versión `91f94109`.
- Trazas exploratorias de referencia: P8 (evento 6469, incidente 877), P7 (evento 2351, incidente 76) y R3 de P8R (evento 9602, sin incidente).

## MITRE

- Mapeo en `backend/app/mitre_map.json` (validar contra reglas Wazuh / tesis).

## Stack backend

FastAPI, psycopg (SQL directo, sin ORM), pydantic-settings, bcrypt, itsdangerous.

## Despliegue

- Un solo proyecto Vercel. Root directory: `dashboard/`. Sin Railway.
- `vercel.json`: servicio frontend (Vite estático) y servicio backend (FastAPI, entrypoint `app.main:app`, `requirements.txt`).
- Rewrites: `/api/*` → backend; el resto → frontend, y dentro del frontend `/(.*)` → `/index.html`.
- Mismo dominio: cookie `soc_session` con `SameSite=lax`. Sin `VITE_*` que lleven secretos.
- Guía: `docs/despliegue.md`. Secretos en el panel de Vercel y, en local, en `backend/.env`. **No commitear secretos.**
