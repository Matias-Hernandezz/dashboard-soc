"""Predicados SQL compartidos por todas las consultas del dashboard.

Siguen los criterios de la tesis:

- Sintéticos (§ 6.1): los eventos con id 61 a 99 y los incidentes 1001 a 1005
  (`sql/wf4_seed_incidents.sql`) no son datos reales. Se excluyen por lista
  explícita, no con `id < 1000`, porque desde P8R hay incidentes reales con
  id mayor que 1000.
- Vínculo incidente → evento (§ 5.6, DD-10): `soc_incidents.alert_id` guarda
  el id de `soc_events`. `soc_alerts` quedó sin uso operativo.
- IP pública: dirección no nula fuera de los rangos privados y de loopback.
"""


def real_events(alias: str = "e") -> str:
    """Excluye los eventos sintéticos (id 61 a 99)."""
    return f"{alias}.id NOT BETWEEN 61 AND 99"


def real_incidents(alias: str = "i") -> str:
    """Excluye los incidentes sintéticos de MTTA/MTTR (id 1001 a 1005)."""
    return f"{alias}.id NOT BETWEEN 1001 AND 1005"


def incident_event_join(incident_alias: str = "i", event_alias: str = "e", kind: str = "JOIN") -> str:
    """Une un incidente con su evento por `soc_incidents.alert_id = soc_events.id`."""
    return f"{kind} soc_events {event_alias} ON {event_alias}.id = {incident_alias}.alert_id"


def public_ip(alias: str = "e") -> str:
    """Evento con IP de origen pública."""
    col = f"{alias}.src_ip"
    return (
        f"({col} IS NOT NULL AND NOT ("
        f"{col} << inet '10.0.0.0/8' OR {col} << inet '172.16.0.0/12' "
        f"OR {col} << inet '192.168.0.0/16' OR {col} << inet '127.0.0.0/8'))"
    )


OPEN_INCIDENT = "i.status <> 'RESOLVED'"
"""El pipeline solo usa DETECTED y RESOLVED; el diseño prevé además TRIAGED, INVESTIGATING y CONTAINED."""
