-- Rol de solo lectura para el dashboard (ejecutar como superusuario / owner en Neon).
-- Ajustar contraseña y usuario antes de aplicar.

-- CREATE USER dashboard_ro WITH PASSWORD 'CAMBIAR';
-- O en Neon: crear rol desde consola y usar este script solo para GRANTs.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'dashboard_ro') THEN
        RAISE NOTICE 'Crear primero el rol dashboard_ro con contraseña segura';
    END IF;
END
$$;

GRANT CONNECT ON DATABASE neondb TO dashboard_ro;
GRANT USAGE ON SCHEMA public TO dashboard_ro;

-- Tablas base del pipeline
GRANT SELECT ON TABLE
    soc_events,
    soc_alerts,
    soc_incidents,
    soc_rules,
    soc_actions,
    soc_ips_reputation,
    soc_metrics,
    soc_error_logs
TO dashboard_ro;

-- Vistas materializadas (opcional; el backend consulta tablas directamente)
GRANT SELECT ON TABLE
    vw_events_timeline,
    vw_top_attackers,
    vw_severity_distribution,
    vw_geo_attacks,
    vw_mtta_mttr,
    vw_error_timeline,
    vw_enrichment_rate
TO dashboard_ro;

-- Recomendado en Neon: connection string con ?sslmode=require y usuario dashboard_ro
