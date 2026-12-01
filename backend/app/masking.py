"""Enmascarado de direcciones IPv4 para respuestas de la API."""

import re

# Cuatro octetos que no forman parte de un número o de una versión más larga.
_IPV4_IN_TEXT = re.compile(r"(?<![\d.])(\d{1,3}(?:\.\d{1,3}){3})(?![\d]|\.\d)")


def mask_ipv4(ip: str) -> str:
    """
    IPs públicas: último octeto → xxx.
    Subred 192.168.0.0/16: sin cambios.
    """
    parts = ip.strip().split(".")
    if len(parts) != 4:
        return ip
    if parts[0] == "192" and parts[1] == "168":
        return ip
    return f"{parts[0]}.{parts[1]}.{parts[2]}.xxx"


def mask_ip(value: str | None) -> str | None:
    if value is None:
        return None
    raw = str(value).split("/")[0].strip()
    if not raw or ":" in raw:
        return raw
    parts = raw.split(".")
    if len(parts) != 4:
        return raw
    if not all(p.isdigit() and 0 <= int(p) <= 255 for p in parts):
        return raw
    return mask_ipv4(raw)


def mask_text(value: str | None) -> str | None:
    """Enmascara las IPv4 que aparecen dentro de un texto libre (descripciones, títulos)."""
    if value is None:
        return None
    return _IPV4_IN_TEXT.sub(lambda m: mask_ip(m.group(1)) or m.group(1), str(value))
