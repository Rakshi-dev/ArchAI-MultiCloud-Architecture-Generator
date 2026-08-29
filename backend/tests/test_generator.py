import unittest

from app.generator import analyze_requirements, generate_design
from app.schemas import RequirementInput


class GeneratorTests(unittest.TestCase):
    def test_detects_features_and_generates_matching_services(self):
        requirement = RequirementInput(
            description=(
                "Build a real-time AI commerce platform with payments, "
                "product search, image uploads, and customer notifications."
            ),
            expected_users=250_000,
            availability="Mission critical",
            monthly_budget=2_000,
        )

        analysis = analyze_requirements(requirement)
        design = generate_design(requirement)
        node_ids = {node["id"] for node in design["architecture"]["nodes"]}

        self.assertIn("Payments", analysis.detected_features)
        self.assertIn("Real-time updates", analysis.detected_features)
        self.assertTrue({"search", "storage", "realtime", "ai"}.issubset(node_ids))
        self.assertEqual(design["database"]["engine"], "Aurora PostgreSQL")
        self.assertGreater(design["cost"]["monthly_total"], 0)

    def test_respects_small_system_defaults(self):
        requirement = RequirementInput(
            description="A simple internal team dashboard for project analytics and reports.",
            expected_users=100,
            availability="Standard",
            monthly_budget=300,
        )
        design = generate_design(requirement)

        self.assertEqual(design["database"]["engine"], "RDS PostgreSQL")
        self.assertEqual(design["cost"]["status"], "Within budget")


if __name__ == "__main__":
    unittest.main()

