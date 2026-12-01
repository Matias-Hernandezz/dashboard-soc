import unittest
from datetime import datetime, timezone

from app.services.trace_builder import build_trace_payload


def _p8_row(**overrides):
    """Fila con las marcas del evento 6469 de P8 (tesis, Anexo E.8)."""
    row = {
        "event_id": 6469,
        "wazuh_alert_id": "1794554746.7171535",
        "wazuh_timestamp": datetime(2026, 11, 13, 7, 25, 46, 560000, tzinfo=timezone.utc),
        "event_created_at": datetime(2026, 11, 13, 7, 26, 19, 780000, tzinfo=timezone.utc),
        "enriched": True,
        "enriched_at": datetime(2026, 11, 13, 7, 27, 38, 334000),
        "src_ip": "191.81.208.xxx",
        "ip_country": "AR",
        "ip_reputation": 0,
        "incident_id": 877,
        "incident_created_at": datetime(2026, 11, 13, 7, 27, 44, 849000, tzinfo=timezone.utc),
        "incident_resolved_at": datetime(2026, 11, 13, 7, 27, 45, 564000, tzinfo=timezone.utc),
        "notify_executed_at": datetime(2026, 11, 13, 7, 27, 45, 564000, tzinfo=timezone.utc),
        "view_event_count": 127,
        "table_event_count": 127,
    }
    row.update(overrides)
    return row


class TestTraceBuilder(unittest.TestCase):
    def test_builds_steps_with_deltas(self):
        row = {
            "event_id": 1,
            "wazuh_alert_id": 99,
            "wazuh_timestamp": datetime(2026, 1, 1, 10, 0, 0, tzinfo=timezone.utc),
            "event_created_at": datetime(2026, 1, 1, 10, 1, 40, tzinfo=timezone.utc),
            "enriched": True,
            "enriched_at": datetime(2026, 1, 1, 10, 2, 0),
            "incident_id": 7,
            "incident_created_at": datetime(2026, 1, 1, 10, 2, 5, tzinfo=timezone.utc),
            "incident_resolved_at": datetime(2026, 1, 1, 10, 3, 0, tzinfo=timezone.utc),
            "notify_executed_at": datetime(2026, 1, 1, 10, 2, 10, tzinfo=timezone.utc),
        }
        payload = build_trace_payload(row)
        self.assertIsNotNone(payload)
        assert payload is not None
        self.assertEqual(payload["summary"]["wazuh_to_incident_seconds"], 125.0)
        self.assertIsNone(payload["steps"][0]["delta_seconds"])

    def test_steps_report_time_since_alert(self):
        payload = build_trace_payload(_p8_row())
        assert payload is not None
        since = {s["key"]: s["since_alert_seconds"] for s in payload["steps"]}
        self.assertEqual(since["wazuh_alert"], 0.0)
        self.assertAlmostEqual(since["event_persisted"], 33.22, places=2)
        self.assertAlmostEqual(since["incident"], 118.29, places=2)
        self.assertAlmostEqual(since["closure"], 119.0, places=2)

    def test_p8_trace_verifies_c1_to_c5(self):
        payload = build_trace_payload(_p8_row())
        assert payload is not None
        self.assertEqual(
            payload["conditions"],
            {"C1": True, "C2": True, "C3": True, "C4": True, "C5": True},
        )
        self.assertEqual(payload["view_check"], {"view_event_count": 127, "table_event_count": 127})

    def test_r3_without_incident_fails_c3_and_c5(self):
        payload = build_trace_payload(
            _p8_row(incident_id=None, incident_created_at=None, incident_resolved_at=None, notify_executed_at=None),
        )
        assert payload is not None
        self.assertEqual(
            payload["conditions"],
            {"C1": True, "C2": True, "C3": False, "C4": True, "C5": False},
        )

    def test_p7_without_ip_fails_c1_and_c2(self):
        payload = build_trace_payload(
            _p8_row(src_ip=None, enriched=False, enriched_at=None, ip_country=None, ip_reputation=None),
        )
        assert payload is not None
        self.assertFalse(payload["conditions"]["C1"])
        self.assertFalse(payload["conditions"]["C2"])

    def test_view_mismatch_fails_c4(self):
        payload = build_trace_payload(_p8_row(view_event_count=120))
        assert payload is not None
        self.assertFalse(payload["conditions"]["C4"])


if __name__ == "__main__":
    unittest.main()
