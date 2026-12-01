# Despliegue — un proyecto en Vercel

UI y API salen en el mismo dominio. No hay proyecto de Railway ni variables `VITE_*` con secretos. Los secretos viven en el panel de Vercel (y, para probar en la máquina, en `backend/.env`, que git ignora).

La configuración sigue la documentación actual de Vercel (Functions en Fluid compute, FastAPI y Services):

- [Deploy a FastAPI app](https://vercel.com/docs/frameworks/backend/fastapi): la app es una sola Function. Entrypoint con `app = FastAPI()`. En este repo el archivo es `backend/app/main.py` y el servicio lo apunta con `entrypoint: app.main:app`. Dependencias en `backend/requirements.txt` (tiene que incluir `fastapi` para que Vercel detecte el preset). Versión de Python en `backend/.python-version` (`3.12`; Vercel también ofrece 3.13 y 3.14).
- [Services](https://vercel.com/docs/services): un proyecto, dos builds. El `vercel.json` de la raíz de `dashboard/` enruta el tráfico.
- [Vite SPA](https://vercel.com/docs/frameworks/frontend/vite): el servicio frontend reescribe `/(.*)` a `/index.html`.
- CLI mínima para FastAPI: **48.1.8**. Local: `vercel dev` (el script usa `npx vercel@latest`).

## Límites de la Function (Fluid compute)

Cifras de [Vercel Functions Limits](https://vercel.com/docs/functions/limitations) y [memoria](https://vercel.com/docs/functions/configuring-functions/memory). No se fijan en `vercel.json`: Vercel avisa en el build si alguien pone `memory` ahí.

| | Hobby | Pro / Enterprise |
| --- | --- | --- |
| Memoria / CPU | Siempre 2 GB / 1 vCPU. No se puede cambiar. | Default 2 GB / 1 vCPU. En el dashboard (Settings → Functions → Function CPU) se puede pasar a Performance: 4 GB / 2 vCPU. |
| Duración | Default y máximo 300 s | Default 300 s, máximo 800 s (1800 s en beta, con configuración por función) |
| Bundle Python sin comprimir | 500 MB (250 MB en otros runtimes). Large Functions, en beta, hasta 5 GB si el proyecto lo tiene habilitado. | Igual |

`requirements.txt` lista solo dependencias de runtime. `.vercelignore` deja afuera `.venv` y `.env`. En `vercel.json` la función `app/main.py` tiene `maxDuration: 60` (el tope de Hobby es 300 s; las consultas cortan antes, a los 10 s) y `excludeFiles` de `.venv`, tests y caché de pytest.

Cuerpo de request/response: 4,5 MB. No aplica a este dashboard.

## Cómo queda el tráfico

`dashboard/vercel.json`:

1. `/api/(.*)` → servicio `backend` (recibe el path original, por ejemplo `/api/kpis`).
2. Cualquier otro path → servicio `frontend`.
3. Dentro del frontend, `/(.*)` → `/index.html` (rutas de React Router: `/login`, `/incidentes`, …).

Mismo host: la cookie `soc_session` es `HttpOnly`, `SameSite=Lax`, `Secure` solo en HTTPS. No hace falta `SameSite=None`.

## 1. Variables (panel de Vercel)

Project → Settings → Environment Variables. Cargarlas en **Production**. No las pongas en git ni en variables `VITE_*`.

| Variable | Valor |
| --- | --- |
| `DATABASE_URL` | Cadena **pooled** de Neon del rol `dashboard_ro`. El host tiene que contener `-pooler`. `sslmode=require`. |
| `AUTH_USER` | Usuario del login. |
| `AUTH_PASSWORD_HASH` | Hash bcrypt. Ver abajo. |
| `SESSION_SECRET` | Aleatorio, ≥ 32 caracteres, distinto del hash. |

Opcionales:

| Variable | Producción |
| --- | --- |
| `COOKIE_SECURE` | `true` |
| `COOKIE_SAMESITE` | `lax` |
| `SESSION_MAX_AGE_SECONDS` | `86400` |

`ALLOWED_ORIGINS` no hace falta cuando el navegador habla con el mismo origen.

Ejemplo de host (sin contraseña real):

```text
postgresql://dashboard_ro:…@ep-xxxx-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require
```

Si alguien pega el host directo (`ep-xxxx.…` sin `-pooler`), el proceso lo reescribe al pooled antes de conectar. Cada request abre una conexión y la cierra; no hay pool dentro de la Function. En esa transacción corre `SET LOCAL statement_timeout = 10000` (10 s) y `transaction_read_only`. `psycopg` va con `prepare_threshold=None` porque el pooler de Neon está en modo transacción.

`GET /api/health` no abre la base. Responde `database: "not_checked"`. La pantalla Salud muestra «no consultada».

### Hash bcrypt (una vez, en local)

Desde `dashboard/backend`, con el venv:

```powershell
.\.venv\Scripts\Activate.ps1
python -c "import bcrypt; print(bcrypt.hashpw(b'TU_CONTRASEÑA', bcrypt.gensalt()).decode())"
```

Copiá la salida a `AUTH_PASSWORD_HASH` en el panel. No la commitees.

## 2. Proyecto en Vercel (no lo ejecutes desde el agente)

1. Importá el repositorio de Git.
2. **Root Directory** = `dashboard`.
3. No pises Build Command, Install Command ni Output Directory a nivel de proyecto: están en cada servicio de `vercel.json`. Si el importador ofrece un preset único (solo Vite o solo FastAPI), no lo fuerces; el archivo declara los dos servicios.
4. Cargá las variables de la tabla.
5. Deploy desde el dashboard o con `npx vercel deploy` cuando el equipo lo decida.

`backend/requirements.txt` y `backend/.python-version` viajan con el servicio backend. El frontend instala con `pnpm install --frozen-lockfile` y publica `frontend/dist`.

## 3. Probar en local (sin deploy)

```powershell
cd E:\mati\facu\CiberSeguridad\SOC\dashboard
Copy-Item backend\.env.example backend\.env   # solo la primera vez
# Completar DATABASE_URL (host -pooler), AUTH_USER, AUTH_PASSWORD_HASH, SESSION_SECRET
powershell -File .\scripts\vercel-dev.ps1
```

El script lee `backend/.env` sin imprimir los valores, fuerza `COOKIE_SECURE=false` y `COOKIE_SAMESITE=lax` (en HTTP la cookie Secure no se guarda) y ejecuta:

```text
npx vercel@latest dev --local --listen 127.0.0.1:3000
```

`--local` no autentica contra Vercel Cloud y no despliega. CLI ≥ 48.1.8.

Abrí `http://127.0.0.1:3000/login`. Después del login, Resumen (`/`) y `/api/kpis` salen del mismo origen.

En Windows, sin Modo de desarrollador, la CLI 65 puede cortar al crear symlinks en `%LOCALAPPDATA%\com.vercel.cli\Cache` (`EPERM`). El archivo igual se interpreta: el log lista el servicio frontend (Vite) y el backend (FastAPI) antes de ese error. Activá Modo de desarrollador, o abrí la terminal como administrador, y volvé a correr el script.

`pnpm dev` en el frontend (puerto 5173, proxy a uvicorn en el 8000) sigue sirviendo para trabajar la UI sin la CLI.

## 4. Checklist

- [ ] Root directory del proyecto = `dashboard`
- [ ] `DATABASE_URL` con usuario `dashboard_ro` y host `-pooler`
- [ ] `AUTH_USER`, `AUTH_PASSWORD_HASH`, `SESSION_SECRET` solo en el panel
- [ ] `COOKIE_SECURE=true` y `COOKIE_SAMESITE=lax` en Production
- [ ] Ninguna variable `VITE_` con secretos
- [ ] `/api/health` responde 200 sin consultar Neon
- [ ] Login, un KPI y una ruta profunda (`/incidentes`) en el dominio de Vercel
