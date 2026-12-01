# Dashboard SOC (reemplazo liviano de Grafana)

API de solo lectura sobre Neon PostgreSQL para métricas del pipeline **Wazuh → n8n → PostgreSQL**.

- Reglas: [`AGENTS.md`](AGENTS.md)
- Esquema: [`docs/esquema.md`](docs/esquema.md)
- Despliegue (un proyecto Vercel): [`docs/despliegue.md`](docs/despliegue.md)

## Requisitos

- Python 3.11+, Node 18+
- Rol `dashboard_ro` en Neon — [`backend/sql/crear_rol_ro.sql`](backend/sql/crear_rol_ro.sql)

## Backend (PowerShell)

```powershell
cd E:\mati\facu\CiberSeguridad\SOC\dashboard\backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# DATABASE_URL, AUTH_PASSWORD_HASH (bcrypt), SESSION_SECRET, ALLOWED_ORIGINS
$env:PYTHONPATH = "."
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Generar hash bcrypt — ver [`docs/despliegue.md`](docs/despliegue.md).

Health público (sin login):

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

Tests:

```powershell
$env:PYTHONPATH = "."
python -m unittest discover -s tests -q
```

## Frontend (PowerShell)

```powershell
cd E:\mati\facu\CiberSeguridad\SOC\dashboard\frontend
Copy-Item .env.example .env
# Solo VITE_API_URL=http://127.0.0.1:8000
# Instalar pnpm (sin npm): https://pnpm.io/installation#on-windows
#   Ej.: iwr https://get.pnpm.io/install.ps1 -useb | iex
#   O: corepack enable && corepack prepare pnpm@10.12.1 --activate
pnpm install
pnpm dev
```

Build:

```powershell
pnpm run build
pnpm preview
```

UI: http://localhost:5173/login — sesión por cookie httpOnly (sin secretos en el bundle).

## Autenticación

| Ruta | Auth |
|------|------|
| `GET /api/health` | Pública |
| `GET /api/auth/session`, `POST /api/auth/login`, `POST /api/auth/logout` | Pública |
| Resto de `/api/*` | Cookie `soc_session` |

## Páginas

| Ruta | Contenido |
|------|-----------|
| `/` | Portada pública de presentación |
| `/login` | Ingreso. Con sesión, abre el tablero |
| `/tablero` | Resumen + campañas A/B + mapa mundial |
| `/tablero/incidentes` | Tabla + detalle lateral |
| `/tablero/trazas` | Timeline evento / incidente |
| `/tablero/mitre` | Grilla ATT&CK (`mitre_map.json`) |
| `/tablero/salud` | Lag ingesta, 24 h, errores WF |
| `/tablero/evidencia` | Whitelist B.* + export CSV |

## API (además de métricas)

| Ruta | Descripción |
|------|-------------|
| `/api/pipeline/salud` | Último evento, lag, serie 24 h, `soc_error_logs` |
| `/api/mitre/grid` | Disparos por técnica en el rango |
| `/api/geo/world` | Países con lat/lon para mapa |
| `/api/campaigns` | Ventanas A/B (`app/data/campaigns.json`) |
| `/api/evidence`, `/api/evidence/{id}` | Consultas whitelist |

## Dependencias nuevas (backend)

| Paquete | Uso |
|---------|-----|
| bcrypt | Verificar contraseña de login |
| itsdangerous | Cookie de sesión firmada |

## Dependencias nuevas (frontend)

| Paquete | Uso |
|---------|-----|
| react-simple-maps | Mapa mundial en Resumen |

## Pendientes

Revisado el 18/11/2026 contra el código.

- Validar `mitre_map.json` (reglas 100100/110/130 y tácticas) con reglas Wazuh reales del laboratorio. Su `_meta` sigue en «a validar por el autor».
- ~~Completar fechas en `backend/app/data/campaigns.json`.~~ Hecho: A, B, P7, P8 y P8R tienen ventana en UTC. Falta agregar **P9 y P9b** (la confirmatoria) y aclarar en la descripción de P8 que es exploratoria.
- Ampliar whitelist de evidencia (B.1, B.3, B.6…) si hace falta para defensa.
- `git_commit` en Vercel, sin `.git` en la función → suele ser `desconocido`.
- Producción mismo origen: `COOKIE_SAMESITE=lax` + `COOKIE_SECURE=true` (ver despliegue).
- Timeline de errores por hora. La vista `vw_error_timeline` existe en Neon, pero el backend todavía no la usa; `soc_error_logs` no tiene una columna `timestamp`: su marca es `created_at`.
- MITRE: ~~mapear 100101 y 100120~~ (hecho); falta 5503 y las reglas nativas de Wazuh si se quieren en la grilla.
- Falta página o endpoint dedicado a **exportación batch** de toda la evidencia de una vez.
