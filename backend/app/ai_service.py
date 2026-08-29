import json
import os
print("GROQ_API_KEY =", os.getenv("GROQ_API_KEY"))
import logging
from typing import Optional, List
from groq import Groq
from .prompts.phase1_prompt import PHASE1_PROMPT
from .prompts.phase2_prompt import PHASE2_PROMPT
from .schemas import RequirementInput, ChatMessage
from .generator import generate_design as local_generate_design
from .cloud.cloud_orchestrator import CloudOrchestrator
from .cloud.cloud_comparator import CloudComparator
from .cloud.recommendation_engine import RecommendationEngine
from .mcp.orchestrator import MCPOrchestrator

logger = logging.getLogger("archai")

# Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
DEFAULT_MODEL = "llama-3.1-8b-instant"  # Switched from 70b to avoid rate limits

def get_groq_client(api_key: Optional[str] = None) -> Optional[Groq]:
    key = api_key or os.getenv("GROQ_API_KEY", GROQ_API_KEY)
    if not key:
        return None
    try:
        return Groq(api_key=key)
    except Exception as e:
        logger.error(f"Failed to initialize Groq client: {e}")
        return None

def generate_system_design(req: RequirementInput, api_key: Optional[str] = None) -> dict:
    orchestrator = MCPOrchestrator()
    client = get_groq_client(api_key)
    if not client:
        logger.warning("⚠️ Groq API key not configured. Using local AI service fallback. Set GROQ_API_KEY environment variable for enhanced design generation.")
        local_design = local_generate_design(req)
        return orchestrator.orchestrate(req, local_design)

    user_prompt_p1 = f"""Generate a highly detailed, cloud-agnostic application architecture and Product Brief for:
Description: {req.description}
Expected Users: {req.expected_users}
Availability: {req.availability}
Monthly Budget: ${req.monthly_budget}
Region: {req.region}
Compliance Needs: {", ".join(req.compliance) if req.compliance else "None"}
Preferred Stack: {req.preferred_stack}
"""

    try:
        # Phase 1 Call: Application Architecture & Brief
        response_p1 = client.chat.completions.create(
            messages=[
                {"role": "system", "content": PHASE1_PROMPT},
                {"role": "user", "content": user_prompt_p1}
            ],
            model=DEFAULT_MODEL,
            response_format={"type": "json_object"},
            temperature=0.2,
            max_tokens=4000,
        )
        content_p1 = response_p1.choices[0].message.content
        result_p1 = json.loads(content_p1)

        # Phase 2 Call: Cloud Architectures
        user_prompt_p2 = f"Here is the Phase 1 Logical Architecture JSON. Map this to AWS, Azure, and GCP equivalents:\n\n{json.dumps(result_p1, indent=2)}\n\nProject Budget: ${req.monthly_budget}"
        
        response_p2 = client.chat.completions.create(
            messages=[
                {"role": "system", "content": PHASE2_PROMPT},
                {"role": "user", "content": user_prompt_p2}
            ],
            model=DEFAULT_MODEL,
            response_format={"type": "json_object"},
            temperature=0.2,
            max_tokens=4000,
        )
        content_p2 = response_p2.choices[0].message.content
        result_p2 = json.loads(content_p2)

        # Merge results from both phases
        result = {**result_p1, **result_p2}

        # The 8B model sometimes skips non-critical keys.
        # Instead of failing entirely, we generate a fallback design and merge the Groq result on top!
        local_design = local_generate_design(req)
        
        # This guarantees every required key exists, but Groq's generated parts take precedence!
        result = {**local_design, **result}
        
        # Deep merge cloud_architectures to ensure no cloud is dropped if the 8B model is lazy
        result["cloud_architectures"] = {
            **local_design.get("cloud_architectures", {}),
            **result.get("cloud_architectures", {})
        }

        # Route through MCP orchestrator
        result = orchestrator.orchestrate(req, result)

        # Ensure backward compatibility keys exist
        rec_str = result.get("recommended_cloud", {}).get("recommended_cloud", "AWS").lower()
        if "azure" in rec_str:
            rec_cloud = "azure"
        elif "gcp" in rec_str or "google" in rec_str:
            rec_cloud = "gcp"
        else:
            rec_cloud = "aws"
        
        # Set default architecture for React Flow view
        result["architecture"] = result.get("cloud_architectures", {}).get(rec_cloud)
        
        # Set default cost for schema saving
        rec_cost = result.get("cloud_costs", {}).get(rec_cloud, {})
        result["cost"] = {
            "currency": "USD",
            "monthly_total": rec_cost.get("monthly_total", 0),
            "yearly_total": rec_cost.get("yearly_total", 0),
            "budget": req.monthly_budget,
            "status": "Within budget" if rec_cost.get("monthly_total", 0) <= req.monthly_budget else "Review required",
            "breakdown": rec_cost.get("breakdown", [])
        }

        import datetime
        result["generated_at"] = datetime.datetime.utcnow().isoformat()

        print("\n===== MULTI CLOUD RESULT =====")
        print("Success! Merged Groq generation with fallback skeleton.")
        print("=============================\n")

        return result
    except Exception as e:
        logger.error(f"Error calling Groq API: {e}. Falling back to local generator.")
        local_design = local_generate_design(req)
        return orchestrator.orchestrate(req, local_design)

REFINE_SYSTEM_PROMPT = """You are an expert Cloud Architect and conversational AI Assistant.
The user has designed a system architecture. They will ask questions about the design, or request modifications/refinements to the design.

Analyze the user's message:
1. If the user is asking a general question about the design (e.g. explaining why a service was chosen, summarizing the cost, explaining APIs or databases, querying compliance, comparing alternatives, or giving recommendations), answer their question thoroughly, friendly, and concisely (3-5 sentences) in "ai_response". In this case, return the "design" field UNCHANGED (the exact original design JSON).
2. If the user requests a modification/refinement to the design (e.g. adding or removing a service, database, cache, or queue, or changing a database engine, or modifying an API), update the system design JSON object appropriately, explain the modifications in "ai_response" (2-4 sentences), and return the updated design JSON object in "design".

You must reply with a single valid JSON object containing exactly two fields:
1. "ai_response": A string containing your conversational response or explanation.
2. "design": The COMPLETE system design JSON object (either updated or unchanged, matching the exact schema).

Do not include any markdown formatting, triple backticks, or text outside the JSON object. Ensure the output is strictly valid JSON.
"""

def refine_system_design(req: RequirementInput, current_design: dict, chat_message: str, history: List[ChatMessage], api_key: Optional[str] = None) -> dict:
    client = get_groq_client(api_key)
    if not client:
        # Simple local refinement simulation
        logger.info("Groq API key not found. Using local refinement simulation.")
        return simulate_local_refinement(current_design, chat_message)

    messages = [
        {"role": "system", "content": REFINE_SYSTEM_PROMPT},
    ]
    # Add history
    for h in history:
        messages.append({"role": h.role, "content": h.content})

    user_prompt = f"""Current System Requirements:
    Description: {req.description}
    Expected Users: {req.expected_users}
    Availability: {req.availability}
    Monthly Budget: ${req.monthly_budget}
    Region: {req.region}
    Compliance: {req.compliance}
    Preferred Stack: {req.preferred_stack}

    Current System Design JSON:
    {json.dumps(current_design)}

    User Request for Refinement:
    "{chat_message}"
    """
    messages.append({"role": "user", "content": user_prompt})

    try:
        response = client.chat.completions.create(
            messages=messages,
            model=DEFAULT_MODEL,
            response_format={"type": "json_object"},
            temperature=0.3,
        )
        content = response.choices[0].message.content
        result = json.loads(content)
        if "ai_response" in result and "design" in result:
            import datetime
            result["design"]["generated_at"] = datetime.datetime.utcnow().isoformat()
            return result
        else:
            logger.warning("Groq refinement response JSON lacked expected fields.")
            return simulate_local_refinement(current_design, chat_message)
    except Exception as e:
        logger.error(f"Error calling Groq API for refinement: {e}")
        return simulate_local_refinement(current_design, chat_message)

def simulate_local_refinement(current_design: dict, chat_message: str) -> dict:
    msg = chat_message.lower()
    design = json.loads(json.dumps(current_design)) # Deep copy
    ai_response = ""
    modified = False
    
    # 1. Check for modifications/additions first
    if "dynamodb" in msg or ("database" in msg and "dynamodb" in msg) or ("rds" in msg and ("replace" in msg or "switch" in msg or "change" in msg or "instead" in msg)):
        # Find and replace RDS/Aurora with DynamoDB
        design_copy = json.loads(json.dumps(design))
        rds_node = None
        
        for node in design_copy["architecture"]["nodes"]:
            if node["id"] == "database" and ("RDS" in node["service"] or "Aurora" in node["service"]):
                rds_node = node
                break
        
        if rds_node:
            old_service = rds_node["service"]
            design_copy["cost"]["breakdown"] = [item for item in design_copy["cost"]["breakdown"] if item["service"] != old_service]
            rds_node["service"] = "DynamoDB"
            rds_node["reason"] = "Fully serverless NoSQL database with auto-scaling and pay-per-request pricing."
            design_copy["cost"]["breakdown"].append({"service": "DynamoDB", "monthly": 45})
            design_copy["cost"]["monthly_total"] = sum(item["monthly"] for item in design_copy["cost"]["breakdown"])
            design_copy["cost"]["yearly_total"] = design_copy["cost"]["monthly_total"] * 12
            
            ai_response += "Switched primary database from RDS PostgreSQL to DynamoDB. DynamoDB offers serverless scaling, lower baseline costs, and global replication."
            design = design_copy
            modified = True

    if "redis" in msg or "cache" in msg:
        has_cache = any(n["id"] == "cache" for n in design["architecture"]["nodes"])
        if not has_cache:
            design["architecture"]["nodes"].append({
                "id": "cache",
                "label": "Hot Data Cache",
                "service": "ElastiCache Redis",
                "category": "Data",
                "reason": "In-memory database cache for sub-millisecond data access.",
                "icon": "bolt"
            })
            design["architecture"]["connections"].append(["api", "cache"])
            design["cost"]["breakdown"].append({"service": "ElastiCache Redis", "monthly": 38})
            design["cost"]["monthly_total"] += 38
            design["cost"]["yearly_total"] = design["cost"]["monthly_total"] * 12
            ai_response += "Added Amazon ElastiCache (Redis) to cache database queries and reduce load."
            modified = True
            
    if "s3" in msg or "storage" in msg or "upload" in msg:
        has_storage = any(n["id"] == "storage" for n in design["architecture"]["nodes"])
        if not has_storage:
            design["architecture"]["nodes"].append({
                "id": "storage",
                "label": "Object Storage",
                "service": "Amazon S3",
                "category": "Data",
                "reason": "Secure, durable asset storage for file uploads.",
                "icon": "file"
            })
            design["architecture"]["connections"].append(["api", "storage"])
            design["cost"]["breakdown"].append({"service": "Amazon S3", "monthly": 16})
            design["cost"]["monthly_total"] += 16
            design["cost"]["yearly_total"] = design["cost"]["monthly_total"] * 12
            ai_response += "Added Amazon S3 object storage to support uploads and static assets."
            modified = True

    if "ai" in msg or "bedrock" in msg or "llm" in msg:
        has_ai = any(n["id"] == "ai" for n in design["architecture"]["nodes"])
        if not has_ai:
            design["architecture"]["nodes"].append({
                "id": "ai",
                "label": "AI Orchestrator",
                "service": "Amazon Bedrock",
                "category": "Intelligence",
                "reason": "Serverless foundation models for AI integration.",
                "icon": "spark"
            })
            design["architecture"]["connections"].append(["api", "ai"])
            design["cost"]["breakdown"].append({"service": "Amazon Bedrock", "monthly": 85})
            design["cost"]["monthly_total"] += 85
            design["cost"]["yearly_total"] = design["cost"]["monthly_total"] * 12
            ai_response += "Added Amazon Bedrock to support running AI LLM workflows and integrations."
            modified = True

    if modified:
        # Sync back to multi-cloud architectures mapping
        if "cloud_architectures" in design:
            rec_cloud = design.get("recommended_cloud", {}).get("recommended_cloud", "AWS").lower()
            provider_key = "aws"
            if "azure" in rec_cloud:
                provider_key = "azure"
            elif "gcp" in rec_cloud or "google" in rec_cloud:
                provider_key = "gcp"
            
            if provider_key in design["cloud_architectures"]:
                design["cloud_architectures"][provider_key] = design["architecture"]

        import datetime
        design["generated_at"] = datetime.datetime.utcnow().isoformat()
        return {
            "ai_response": ai_response.strip(),
            "design": design
        }

    # 2. Informational questions
    # Cost/Budget questions
    if any(k in msg for k in ["cost", "price", "budget", "billing", "how much", "monthly"]):
        cost = design.get("cost", {})
        monthly = cost.get("monthly_total", 0)
        yearly = cost.get("yearly_total", 0)
        budget = cost.get("budget", 500)
        status = cost.get("status", "OK")
        breakdown_items = cost.get("breakdown", [])
        breakdown = ", ".join([f"{item['service']}: ${item['monthly']}/mo" for item in breakdown_items])
        
        ai_response += (
            f"Here is a summary of the cost estimate: The projected monthly infrastructure cost is **${monthly} USD** "
            f"($**{yearly} USD** annually), which is **{status.lower()}** compared to your target budget of **${budget} USD**. "
            f"The service cost breakdown includes: {breakdown}."
        )
        return {"ai_response": ai_response, "design": design}
        
    # Database questions
    elif any(k in msg for k in ["database", "table", "schema", "sql", "nosql"]):
        db_info = design.get("database", {})
        engine = db_info.get("engine", "the selected database")
        justification = db_info.get("justification", "This fits the expected user load and access patterns.")
        tables = ", ".join([f"`{t['name']}`" for t in db_info.get("tables", [])])
        
        ai_response += (
            f"The system design uses **{engine}** as its primary database. "
            f"Justification: {justification} "
            f"The proposed database schema contains the following tables: {tables or 'none'}. "
            "You can view the detailed schema in the 'Database Design' tab."
        )
        return {"ai_response": ai_response, "design": design}
        
    # API questions
    elif any(k in msg for k in ["api", "endpoint", "route", "controller", "post", "get", "request"]):
        apis = design.get("apis", [])
        api_count = len(apis)
        endpoints = ", ".join([f"`{api.get('method')} {api.get('path')}`" for api in apis[:5]])
        
        ai_response += (
            f"Your system contract exposes **{api_count} API endpoints**. "
            f"Some of the key routes generated are: {endpoints}. "
            "You can inspect the full HTTP methods, paths, and security requirements in the 'API Design' tab."
        )
        return {"ai_response": ai_response, "design": design}
        
    # Security / Compliance questions
    elif any(k in msg for k in ["security", "comply", "compliance", "secure", "auth", "login", "jwt", "soc", "hipaa", "gdpr"]):
        compliance = design.get("analysis", {}).get("compliance", [])
        compliance_str = ", ".join(compliance) if compliance else "Standard compliance policies"
        security_nodes = [n.get("label") for n in design.get("architecture", {}).get("nodes", []) if n.get("category") in ("Operations", "Edge")]
        
        ai_response += (
            f"The architecture is designed to satisfy **{compliance_str}** regulations. "
            f"Security controls include HTTPS ingress, cloud IAM roles, VPC subnet isolation, and JWT session tokens. "
            f"Security and edge monitoring components in use: {', '.join(security_nodes) if security_nodes else 'Cognito, CloudWatch'}."
        )
        return {"ai_response": ai_response, "design": design}
        
    # General project info questions
    elif any(k in msg for k in ["recommend", "which cloud", "why aws", "why azure", "why gcp", "cloud comparison"]):
        rec_cloud = design.get("recommended_cloud", {}).get("recommended_cloud", "AWS")
        summary = design.get("analysis", {}).get("summary", "An optimized system architecture.")
        
        ai_response += (
            f"Based on the analysis of your product brief, **{rec_cloud}** is the recommended cloud provider for this project. "
            f"Overall system brief analysis: \"{summary}\" "
            "You can compare the ratings and latency characteristics of other cloud providers under 'Cloud Comparison' and 'Cloud Ratings' tabs."
        )
        return {"ai_response": ai_response, "design": design}

    # Business Modules questions
    elif any(k in msg for k in ["business", "module"]):
        modules = design.get("logical_architecture", {}).get("business_modules", [])
        if modules:
            desc = "\n".join([f"- **{m['name']}**: {m['description']}\n  *Key Features*: {', '.join(m.get('features', []))}" for m in modules])
            ai_response += (
                f"The system design comprises the following core **Business Modules**:\n\n{desc}\n\n"
                "These modules represent the high-level functional boundaries and domain services in your system architecture."
            )
        else:
            ai_response += (
                "The system architecture is structured using modular domain microservices including authentication, user profile management, "
                "and databases designed to handle core business logic."
            )
        return {"ai_response": ai_response, "design": design}

    # Shared Services questions
    elif any(k in msg for k in ["shared", "monitoring", "telemetry", "logging", "observe", "alert"]):
        shared = design.get("logical_architecture", {}).get("shared_services", {})
        notification = shared.get("notification", "AWS SNS / SendGrid")
        logging = shared.get("logging", "CloudWatch / FluentBit")
        ai_response += (
            f"The **Shared Services & Operations** layer handles cross-cutting system concerns:\n\n"
            f"- **System Telemetry & Logging**: {logging}\n"
            f"- **Notification Dispatcher**: {notification}\n\n"
            "This setup ensures continuous observability, structured logs aggregator integration, and reliable alert routing."
        )
        return {"ai_response": ai_response, "design": design}

    # Common out-of-architecture system design concepts
    elif any(term in msg for term in ["docker", "kubernetes", "nosql", "cache", "cicd", "graphql", "rest"]):
        common_explanations = {
            "docker": "Docker is a containerization platform that packages an application and all its dependencies into a standardized unit called a container. This ensures the app runs reliably across different computing environments.",
            "kubernetes": "Kubernetes (K8s) is an open-source container orchestration system for automating software deployment, scaling, and management of containerized applications.",
            "rest": "REST (Representational State Transfer) is an architectural style for providing standards between computer systems on the web, making it easier for systems to communicate using HTTP methods like GET, POST, PUT, and DELETE.",
            "graphql": "GraphQL is a query language for APIs and a runtime for fulfilling queries with existing data, allowing clients to request exactly the data they need and nothing more.",
            "nosql": "NoSQL (not only SQL) databases are non-tabular databases that store data differently than relational tables. They come in various types (document, key-value, wide-column, graph) and offer flexible schemas and horizontal scaling.",
            "cache": "A cache is a high-speed data storage layer that stores a subset of data, transient in nature, so that future requests for that data are served up faster than is possible by accessing the primary storage location.",
            "cicd": "CI/CD (Continuous Integration and Continuous Deployment) is a set of practices and tools that automate the software delivery lifecycle, allowing developers to push code updates safely, frequently, and reliably."
        }
        for term, explanation in common_explanations.items():
            if term in msg:
                ai_response += (
                    f"Regarding your query about **{term.upper()}**:\n\n"
                    f"{explanation}\n\n"
                    "In this generated architecture, we configure industry standard best practices to ensure optimal scaling, decoupling, and high availability."
                )
                return {"ai_response": ai_response, "design": design}

    # Deployment questions
    elif any(k in msg for k in ["deploy", "ci/cd", "terraform", "infrastructure", "docker", "kubernetes"]):
        deployment_stages = design.get("deployment_architecture", {}).get("stages", ["Docker Image Build", "Terraform Plan & Apply"])
        ci_cd = design.get("deployment_architecture", {}).get("ci_cd", ["GitHub Actions Automated deployment pipeline"])
        ai_response += (
            f"The **Deployment & Infrastructure** configuration includes:\n\n"
            f"- **Infrastructure as Code**: Terraform templates mapping variables and networks.\n"
            f"- **Continuous Integration**: {', '.join(ci_cd) if isinstance(ci_cd, list) else ci_cd}\n"
            f"- **Containerization**: Multi-stage Docker builds compiled and orchestrated securely.\n"
            "You can download these configurations directly via the Export action buttons."
        )
        return {"ai_response": ai_response, "design": design}

    # General question fallback (starts with what is, explain, etc.)
    elif any(k in msg for k in ["what is", "explain", "how do", "why", "tell me about"]):
        cleaned_topic = chat_message.strip("? .!").lower().replace("what is", "").replace("explain", "").replace("tell me about", "").strip()
        ai_response += (
            f"You asked about **{cleaned_topic}**.\n\n"
            f"In cloud-native system design, '{cleaned_topic}' represents a pattern or technology "
            "designed to address scalability, reliability, or decoupling challenges.\n\n"
            "For this specific project, the generated layout focuses on high availability, database scaling, "
            "and secure gateway authorization. Let me know if you want me to add a component or configuration for this topic to the current design!"
        )
        return {"ai_response": ai_response, "design": design}

    # Check for specific node explanation
    matched_nodes = []
    for node in design.get("architecture", {}).get("nodes", []):
        if (node["id"].lower() in msg or 
            node["label"].lower() in msg or 
            node["service"].lower() in msg):
            matched_nodes.append(node)
            
    if matched_nodes:
        node_desc = "\n".join([f"- **{n['label']} ({n['service']})**: {n['reason']}" for n in matched_nodes])
        ai_response += f"Here are the details for the queried system components in the architecture:\n\n{node_desc}"
    else:
        summary = design.get("analysis", {}).get("summary", "An optimized system architecture.")
        nodes = design.get("architecture", {}).get("nodes", [])
        node_labels = ", ".join([f"**{n['label']}** ({n['service']})" for n in nodes])
        ai_response += (
            f"Here is an overview of your generated system design:\n\n"
            f"* **Overview**: {summary}\n"
            f"* **Active Components**: {node_labels}\n\n"
            "You can refine this design by asking me to add services (e.g., 'add a cache layer', 'add a search index'), swap components, or query pricing, databases, and APIs."
        )

    import datetime
    design["generated_at"] = datetime.datetime.utcnow().isoformat()
    return {
        "ai_response": ai_response.strip(),
        "design": design
    }
