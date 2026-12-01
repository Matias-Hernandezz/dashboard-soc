import os
import unittest

# El router importa la configuración; estos valores son ficticios y solo permiten importarlo.
os.environ.setdefault("DATABASE_URL", "postgresql://test@localhost/test")
os.environ.setdefault("AUTH_PASSWORD_HASH", "test")
os.environ.setdefault("SESSION_SECRET", "test")

from app.routers.incidents import _serialize_incident_row  # noqa: E402


class TestIncidentSerialization(unittest.TestCase):
    def test_wazuh_alert_id_keeps_its_decimal_text(self):
        # soc_events.wazuh_alert_id es varchar con el id del indexador (p. ej., «1794554746.7171535», E.8).
        row = {"incident_id": 877, "event_id": 6469, "wazuh_alert_id": "1794554746.7171535"}
        self.assertEqual(_serialize_incident_row(row)["wazuh_alert_id"], "1794554746.7171535")

    def test_missing_event_fields_stay_null(self):
        row = {"incident_id": 1, "event_id": None, "wazuh_alert_id": None, "src_ip": None, "title": None}
        item = _serialize_incident_row(row)
        self.assertIsNone(item["event_id"])
        self.assertIsNone(item["wazuh_alert_id"])
        self.assertIsNone(item["title"])


if __name__ == "__main__":
    unittest.main()
