import unittest
from unittest.mock import patch, MagicMock
from app.ai_service import generate_system_design, refine_system_design, get_groq_client
from app.schemas import RequirementInput, ChatMessage

class AIEngineTests(unittest.TestCase):
    def setUp(self):
        self.requirement = RequirementInput(
            description="Build a collaborative project management workspace with file storage and notifications.",
            expected_users=25000,
            availability="High",
            monthly_budget=500
        )

    def test_generate_design_fallback_when_no_api_key(self):
        # Ensure that if GROQ_API_KEY is not set, it runs the local generator successfully
        with patch('os.getenv', return_value=""):
            design = generate_system_design(self.requirement)
            self.assertIsNotNone(design)
            self.assertIn("analysis", design)
            self.assertIn("architecture", design)
            self.assertIn("database", design)
            self.assertIn("cost", design)

    @patch('app.ai_service.Groq')
    def test_generate_design_with_groq_success(self, mock_groq):
        # Mock the Groq client and response
        mock_client = MagicMock()
        mock_groq.return_value = mock_client
        
        mock_response = MagicMock()
        mock_client.chat.completions.create.return_value = mock_response
        
        mock_message = MagicMock()
        mock_response.choices = [mock_message]
        
        mock_json_content = """
        {
          "analysis": {
            "summary": "AI generated cloud architecture for collaborative project management.",
            "readiness_score": 90,
            "detected_features": ["Authentication", "File storage"],
            "priorities": ["Security"],
            "constraints": ["Budget: $500/mo"],
            "questions": []
          },
          "architecture": {
            "nodes": [
              {"id": "client", "label": "Client", "service": "React", "category": "Experience", "reason": "UI", "icon": "window"},
              {"id": "api", "label": "API Server", "service": "FastAPI", "category": "Compute", "reason": "Logic", "icon": "code"}
            ],
            "connections": [["client", "api"]]
          },
          "database": {
            "engine": "RDS PostgreSQL",
            "tables": []
          },
          "apis": [],
          "cost": {
            "currency": "USD",
            "monthly_total": 150,
            "yearly_total": 1800,
            "budget": 500,
            "status": "Within budget",
            "breakdown": []
          },
          "recommendations": [],
          "quality": {
            "scalability": 90,
            "reliability": 85,
            "security": 90,
            "cost_efficiency": 95
          }
        }
        """
        mock_message.message.content = mock_json_content
        
        with patch('os.getenv', return_value="fake_groq_key"):
            design = generate_system_design(self.requirement)
            self.assertIsNotNone(design)
            self.assertEqual(design["analysis"]["readiness_score"], 90)
            self.assertEqual(design["database"]["engine"], "RDS PostgreSQL")

    def test_refine_design_local_fallback(self):
        # Test simulation of adding Redis cache
        initial_design = {
            "analysis": {"summary": "Initial design", "detected_features": []},
            "architecture": {
                "nodes": [{"id": "api", "label": "API Server", "service": "FastAPI", "category": "Compute", "reason": "Logic", "icon": "code"}],
                "connections": []
            },
            "database": {"engine": "RDS PostgreSQL", "tables": []},
            "apis": [],
            "cost": {
                "currency": "USD",
                "monthly_total": 100,
                "yearly_total": 1200,
                "budget": 500,
                "status": "Within budget",
                "breakdown": [{"service": "ECS Fargate", "monthly": 100}]
            },
            "recommendations": [],
            "quality": {"scalability": 80, "reliability": 80, "security": 80, "cost_efficiency": 80}
        }
        
        with patch('os.getenv', return_value=""):
            result = refine_system_design(self.requirement, initial_design, "Please add a Redis cache for speed", [])
            self.assertIsNotNone(result)
            self.assertIn("ai_response", result)
            self.assertIn("design", result)
            
            updated_design = result["design"]
            node_ids = [n["id"] for n in updated_design["architecture"]["nodes"]]
            self.assertIn("cache", node_ids) # Redis cache added
            self.assertEqual(updated_design["cost"]["monthly_total"], 138) # Cost increased by 38

if __name__ == "__main__":
    unittest.main()
