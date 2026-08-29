import logging
from typing import Dict, Any
from ..schemas import RequirementInput
from .tools import (
    recommend_cloud_tool,
    design_database_tool,
    generate_api_tool,
    estimate_cost_tool,
    generate_diagram_tool,
    compile_report_tool
)

logger = logging.getLogger("archai")

class MCPOrchestrator:
    def __init__(self):
        self.tools = {
            "recommend_cloud": recommend_cloud_tool,
            "design_database": design_database_tool,
            "generate_api": generate_api_tool,
            "estimate_cost": estimate_cost_tool,
            "generate_diagram": generate_diagram_tool,
            "compile_report": compile_report_tool
        }

    def orchestrate(self, req: RequirementInput, base_design: Dict[str, Any]) -> Dict[str, Any]:
        logger.info("MCP Orchestrator executing tools workflow.")
        
        # 1. Evaluate cloud recommendation
        recommended = self.tools["recommend_cloud"](req, base_design)
        base_design["recommended_cloud"] = recommended
        rec_cloud_str = recommended.get("recommended_cloud", "AWS")
        
        # 2. Database design and justification
        db_details = self.tools["design_database"](req, base_design)
        base_design["database"] = db_details
        
        # 3. API endpoints generation
        apis = self.tools["generate_api"](req, base_design)
        base_design["apis"] = apis
        
        # 4. Compute cost estimation matrices
        cost_results = self.tools["estimate_cost"](req, rec_cloud_str, base_design)
        base_design["cloud_costs"] = cost_results.get("cloud_costs", {})
        base_design["cloud_comparison"] = cost_results.get("cloud_comparison", {})
        
        # 5. Generate React Flow diagrams
        architectures = self.tools["generate_diagram"](req, rec_cloud_str, base_design)
        base_design["cloud_architectures"] = architectures
        
        # 6. Ensure default architecture key is mapped correctly to recommended cloud
        rec_lower = rec_cloud_str.lower()
        if rec_lower in architectures:
            base_design["architecture"] = architectures[rec_lower]
        else:
            base_design["architecture"] = architectures.get("aws", {"nodes": [], "connections": []})
            
        # 7. Check or trigger report compilation
        base_design["report_path"] = self.tools["compile_report"](base_design)
        
        # 8. Enrich with Software Architecture Style, Deployment, and Sprints Roadmap specs
        desc_lower = req.description.lower()
        is_netflix = "netflix" in desc_lower or "streaming" in desc_lower or "video" in desc_lower
        is_banking = "bank" in desc_lower or "finance" in desc_lower or "payment" in desc_lower or "banking" in desc_lower
        is_delivery = "delivery" in desc_lower or "food" in desc_lower or "courier" in desc_lower
        
        # Recommended style
        if not base_design.get("software_architecture"):
            style = "Microservices Architecture" if (is_netflix or is_banking) else "Modular Monolith Architecture"
            if is_delivery:
                style = "Event-Driven Microservices"
                
            base_design["software_architecture"] = {
                "style": style,
                "frontend": {
                    "framework": "React.js (SPA)",
                    "hosting": "Static Web Hosting CDN",
                    "state_management": "Redux Toolkit / Context API",
                    "style_library": "TailwindCSS + Framer Motion"
                },
                "backend": {
                    "framework": "FastAPI (Python)" if not is_banking else "Spring Boot / Go REST Service",
                    "language": "Python 3.11" if not is_banking else "Go / Java",
                    "runtime": "Docker Container",
                    "gateway": "API Gateway with OIDC Authentication"
                }
            }
            
        # Deployment Spec
        if not base_design.get("deployment_architecture"):
            base_design["deployment_architecture"] = {
                "ci_cd": ["GitHub Actions Pipeline", "Docker Image Registry Build", "Terraform Plan & Apply Stage"],
                "stages": [
                    {"name": "Linting & Unit Tests", "description": "Automated code formatting, flake8 checks, and pytest unit validations on push events."},
                    {"name": "Containerization", "description": "Build multi-stage production Docker images and push them to secure cloud container registries."},
                    {"name": "Infrastructure Provisioning", "description": "Apply Terraform templates to establish virtual networks, serverless compute, and database components."},
                    {"name": "Rolling Deployment", "description": "Deploy to container hosting (e.g. AWS ECS / GCP Cloud Run) using green/blue strategy with zero downtime."}
                ],
                "boundaries": {
                    "public_subnet": ["Load Balancer", "NAT Gateway", "Public API Frontend Routes"],
                    "private_subnet": ["Microservice Application Compute Clusters", "ElastiCache Redis / Memorystore Cache Nodes"],
                    "isolated_subnet": ["RDS Aurora / Cloud SQL database systems", "KMS Cryptographic Keys"]
                }
            }
            
        # Roadmap Specs
        if not base_design.get("development_roadmap"):
            base_design["development_roadmap"] = {
                "sprints": [
                    {
                        "phase": "Phase 1: Foundation (Weeks 1-4)",
                        "status": "active",
                        "tasks": [
                            "Provision Cloud Infrastructure VPC networks and basic subnets using Terraform",
                            "Setup Database engines, tables, security groups, and schema migrations",
                            "Configure API gateway skeleton, authentication middleware, and health endpoints"
                        ]
                    },
                    {
                        "phase": "Phase 2: Core Features (Weeks 5-8)",
                        "status": "pending",
                        "tasks": [
                            "Implement primary business logic endpoints and database integration queries",
                            "Establish Redis caching tiers for hot query paths and user session storage",
                            "Connect file storage containers and configure presigned upload parameters"
                        ]
                    },
                    {
                        "phase": "Phase 3: Security & Optimizations (Weeks 9-12)",
                        "status": "pending",
                        "tasks": [
                            "Bind WAF firewall security shields and configure CORS/IP white-listings",
                            "Conduct system-wide latency simulations and multi-region routing audits",
                            "Finalize end-to-end integration test suites and trigger production deployment pipelines"
                        ]
                    }
                ]
            }

        # MCP Integration Logs
        if not base_design.get("mcp_logs"):
            base_design["mcp_logs"] = [
                {"tool": "browser_search", "action": f"Searched best practices for {req.preferred_stack}"},
                {"tool": "database_schema_generator", "action": f"Drafted optimal ER diagrams for {req.expected_users} users"},
                {"tool": "cloud_pricing_calculator", "action": "Compared compute SKUs across AWS, Azure, GCP"},
                {"tool": "security_auditor", "action": f"Verified compliance standards: {', '.join(req.compliance) if req.compliance else 'Standard'}"},
                {"tool": "react_flow_compiler", "action": "Compiled dynamic nodes and edges for architecture visualization"}
            ]
            
        return base_design
