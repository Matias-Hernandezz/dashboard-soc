import os
import unittest

# El executor importa la configuración; estos valores son ficticios y solo permiten importarlo.
os.environ.setdefault("DATABASE_URL", "postgresql://test@localhost/test")
os.environ.setdefault("AUTH_PASSWORD_HASH", "test")
os.environ.setdefault("SESSION_SECRET", "test")

from app.masking import mask_ip, mask_ipv4, mask_text


class TestMaskText(unittest.TestCase):
    def test_masks_ip_inside_rule_description(self):
        self.assertEqual(
            mask_text("CyberLab: Patrón de ataque web simulado (path_traversal_attempt) desde 198.51.100.77"),
            "CyberLab: Patrón de ataque web simulado (path_traversal_attempt) desde 198.51.100.xxx",
        )

    def test_masks_every_ip_and_keeps_private_lab_network(self):
        self.assertEqual(
            mask_text("Alert from malicious IP 203.0.113.9 hacia 192.168.1.60"),
            "Alert from malicious IP 203.0.113.xxx hacia 192.168.1.60",
        )

    def test_leaves_versions_and_alert_ids_untouched(self):
        text = "Wazuh 4.14.10, alerta 1789085228.49083"
        self.assertEqual(mask_text(text), text)

    def test_none_stays_none(self):
        self.assertIsNone(mask_text(None))


class TestEvidenceCells(unittest.TestCase):
    def test_evidence_text_cell_masks_embedded_ip(self):
        from app.evidence.executor import serialize_cell

        self.assertEqual(
            serialize_cell("rule_description", "Suricata: Alert from malicious IP 203.0.113.9."),
            "Suricata: Alert from malicious IP 203.0.113.xxx.",
        )

    def test_evidence_ip_column_still_masked(self):
        from app.evidence.executor import serialize_cell

        self.assertEqual(serialize_cell("src_ip", "198.51.100.20"), "198.51.100.xxx")


class TestMasking(unittest.TestCase):
    def test_public_ip_masked(self):
        self.assertEqual(mask_ipv4("203.0.113.45"), "203.0.113.xxx")

    def test_private_192_168_unchanged(self):
        self.assertEqual(mask_ipv4("192.168.1.100"), "192.168.1.100")

    def test_mask_ip_cidr_stripped(self):
        self.assertEqual(mask_ip("86.54.31.22/32"), "86.54.31.xxx")

    def test_mask_ip_none(self):
        self.assertIsNone(mask_ip(None))

    def test_10_network_masked_per_rule(self):
        self.assertEqual(mask_ipv4("10.0.0.5"), "10.0.0.xxx")


if __name__ == "__main__":
    unittest.main()
