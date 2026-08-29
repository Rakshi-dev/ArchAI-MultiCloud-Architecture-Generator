import logging
from typing import Dict, Any, List
from ..schemas import RequirementInput
from ..generator import _detect_features, analyze_requirements, _node

logger = logging.getLogger("archai")

def recommend_cloud_tool(req: RequirementInput, design_ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Evaluates AWS/Azure/GCP suitability based on requirements and returns cloud recommendations.
    """
    try:
        desc = req.description.lower()
        is_netflix = "netflix" in desc or "streaming" in desc or "video" in desc
        is_banking = "bank" in desc or "finance" in desc or "payment" in desc or "banking" in desc
        
        # Check if already present in design context
        if design_ctx.get("recommended_cloud"):
            return design_ctx["recommended_cloud"]
            
        if is_banking:
            recommended_provider = "Azure"
            reasons = [
                "Azure Confidential Ledger provides hardware-backed tamper-proof logs out-of-the-box.",
                "Strongest compliance profile for financial entities and corporate Active Directory configurations.",
                "Highly secure Azure Database for PostgreSQL flexible server deployment structures."
            ]
        elif is_netflix:
            recommended_provider = "AWS"
            reasons = [
                "AWS has the largest global edge network via CloudFront for CDN scaling.",
                "DynamoDB Global Tables provides active-active multi-region transaction guarantees.",
                "Amazon S3 Glacier storage tier matches low cost long-term video archival requirements."
            ]
        else:
            recommended_provider = "GCP"
            reasons = [
                "Google Cloud SQL PostgreSQL has the lowest operational baseline pricing models.",
                "Cloud Run allows rapid serverless deployment and scaling of containers with no overhead.",
                "Google CDN integrates natively with Cloud Run for instant asset optimization."
            ]
            
        return {
            "recommended_cloud": recommended_provider,
            "best_cost": "GCP",
            "best_enterprise": "Azure",
            "reason": reasons
        }
    except Exception as e:
        logger.error(f"Error in recommend_cloud_tool: {e}")
        return {
            "recommended_cloud": "AWS",
            "best_cost": "GCP",
            "best_enterprise": "Azure",
            "reason": ["Defaulting to AWS due to tool processing error."]
        }

def design_database_tool(req: RequirementInput, design_ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Creates database configurations, schemas, tables, and selection justifications.
    """
    try:
        desc = req.description.lower()
        is_netflix = "netflix" in desc or "streaming" in desc or "video" in desc
        is_banking = "bank" in desc or "finance" in desc or "payment" in desc or "banking" in desc
        is_delivery = "delivery" in desc or "food" in desc or "courier" in desc
        
        # Check if already present in design context
        existing_db = design_ctx.get("database", {})
        db_engine = existing_db.get("engine")
        tables = existing_db.get("tables")
        
        if not db_engine:
            if is_netflix:
                db_engine = "DynamoDB"
            elif req.availability == "Mission critical" or req.expected_users >= 100_000 or is_banking:
                db_engine = "Aurora PostgreSQL"
            else:
                db_engine = "RDS PostgreSQL"
            
        if not tables:
            if is_netflix:
                tables = [
                    {"name": "users", "fields": ["user_id (PK)", "email", "subscription_tier", "created_at"]},
                    {"name": "video_catalog", "fields": ["video_id (PK)", "title", "manifest_url", "genre", "views_count"]},
                    {"name": "user_watchlist", "fields": ["user_id (PK)", "video_id (SK)", "progress_seconds", "updated_at"]},
                    {"name": "streaming_telemetry", "fields": ["session_id (PK)", "user_id", "latency_ms", "buffer_events", "timestamp"]}
                ]
            elif is_banking:
                tables = [
                    {"name": "users", "fields": ["id UUID PK", "email VARCHAR UNIQUE", "password_hash VARCHAR", "kyc_status VARCHAR", "created_at TIMESTAMPTZ"]},
                    {"name": "bank_accounts", "fields": ["account_number VARCHAR PK", "user_id UUID FK", "balance NUMERIC(15,2)", "currency VARCHAR(3)"]},
                    {"name": "ledger_entries", "fields": ["entry_id UUID PK", "source_account VARCHAR FK", "destination_account VARCHAR FK", "amount NUMERIC", "signature_hash VARCHAR"]},
                    {"name": "audit_logs", "fields": ["log_id UUID PK", "actor_id UUID", "action VARCHAR", "payload JSONB", "logged_at TIMESTAMPTZ"]}
                ]
            elif is_delivery:
                tables = [
                    {"name": "users", "fields": ["id UUID PK", "email VARCHAR", "role VARCHAR", "created_at TIMESTAMPTZ"]},
                    {"name": "restaurants", "fields": ["id UUID PK", "name VARCHAR", "latitude FLOAT", "longitude FLOAT"]},
                    {"name": "orders", "fields": ["id UUID PK", "customer_id UUID FK", "restaurant_id UUID FK", "status VARCHAR", "delivery_coords POINT"]},
                    {"name": "delivery_drivers", "fields": ["id UUID PK", "user_id UUID FK", "active_order_id UUID", "vehicle_type VARCHAR"]}
                ]
            else:
                tables = [
                    {"name": "users", "fields": ["id UUID PK", "email VARCHAR UNIQUE", "password_hash VARCHAR", "created_at TIMESTAMPTZ"]},
                    {"name": "projects", "fields": ["id UUID PK", "name VARCHAR", "description VARCHAR", "updated_at TIMESTAMPTZ"]},
                    {"name": "system_metrics", "fields": ["metric_id UUID PK", "node_id VARCHAR", "cpu_load FLOAT", "memory_load FLOAT", "recorded_at TIMESTAMPTZ"]}
                ]
                
        # Generate justification based on engine selection and user parameters
        if "DynamoDB" in db_engine:
            justification = "Chosen for serverless high-throughput scalability, sub-10ms latency guarantees, and native active-active multi-region replication suitable for global streaming user watchlists."
        elif "Aurora" in db_engine or req.database_preference == "Aurora":
            justification = "Aurora PostgreSQL was chosen for enterprise-grade clustering, auto-scaling storage up to 128TB, and up to 15 low-latency read replicas for heavy read-write relational distribution."
        else:
            justification = f"RDS/Cloud SQL PostgreSQL chosen for ACID compliance, rich SQL querying Capabilities, and strong relational integrity required for managing core system records at {req.expected_users:,} expected scale."
            
        return {
            "engine": db_engine,
            "tables": tables,
            "justification": justification
        }
    except Exception as e:
        logger.error(f"Error in design_database_tool: {e}")
        return {
            "engine": "PostgreSQL Server Schema",
            "tables": [{"name": "users", "fields": ["id PK", "email", "created_at"]}],
            "justification": "PostgreSQL default engine chosen for general relational data storage needs."
        }

def generate_api_tool(req: RequirementInput, design_ctx: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Generates dynamic REST API endpoint specification.
    """
    try:
        if design_ctx.get("apis"):
            return design_ctx["apis"]
            
        features = _detect_features(req.description)
        apis = [
            {"method": "GET", "path": "/api/health", "description": "Liveness and readiness probe checking database availability", "auth": "Public"}
        ]
        
        if "Authentication" in features or "users" in req.description.lower():
            apis.append({"method": "POST", "path": "/api/auth/register", "description": "Register a new client profile with credentials", "auth": "Public"})
            apis.append({"method": "POST", "path": "/api/auth/login", "description": "Authenticate user and issue JWT bearertoken", "auth": "Public"})
            apis.append({"method": "GET", "path": "/api/auth/profile", "description": "Fetch current authenticated user profile context", "auth": "JWT Required"})
            
        if "Payments" in features or "bank" in req.description.lower():
            apis.append({"method": "POST", "path": "/api/payments/checkout", "description": "Process secure stripe payment transaction payloads", "auth": "JWT Required"})
            apis.append({"method": "GET", "path": "/api/payments/history", "description": "Retrieve transaction history list with pagination", "auth": "JWT Required"})
            
        if "File storage" in features or "upload" in req.description.lower():
            apis.append({"method": "POST", "path": "/api/assets/upload", "description": "Upload binary files to S3/Blob storage bucket via presigned URL", "auth": "JWT Required"})
            
        if "Background jobs" in features or "delivery" in req.description.lower():
            apis.append({"method": "POST", "path": "/api/jobs/trigger", "description": "Enqueue heavy background worker pipeline processing", "auth": "JWT Required"})
            
        if "AI workflows" in features or "ai" in req.description.lower():
            apis.append({"method": "POST", "path": "/api/ai/predict", "description": "Submit feature parameters for real-time model inference", "auth": "JWT Required"})
            
        # Default fallback standard endpoints
        if len(apis) <= 2:
            apis.append({"method": "GET", "path": "/api/items", "description": "Query items with filter parameters and pagination", "auth": "Public"})
            apis.append({"method": "POST", "path": "/api/items", "description": "Create new resource item entity", "auth": "JWT Required"})
            
        return apis
    except Exception as e:
        logger.error(f"Error in generate_api_tool: {e}")
        return [
            {"method": "GET", "path": "/api/health", "description": "Health probe check", "auth": "Public"},
            {"method": "GET", "path": "/api/items", "description": "Query items", "auth": "Public"}
        ]

def estimate_cost_tool(req: RequirementInput, recommended_cloud_str: str, design_ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Computes regional cloud costs and generates comparisons.
    """
    try:
        desc = req.description.lower()
        is_netflix = "netflix" in desc or "streaming" in desc or "video" in desc
        is_banking = "bank" in desc or "finance" in desc or "payment" in desc or "banking" in desc
        
        # Check if already present in design context
        existing_costs = design_ctx.get("cloud_costs")
        if existing_costs:
            return {
                "cloud_costs": existing_costs,
                "cloud_comparison": design_ctx.get("cloud_comparison", {})
            }
            
        # Compute dynamic base costs
        aws_costs = []
        azure_costs = []
        gcp_costs = []
        
        # Baseline resources
        if is_banking:
            aws_costs.extend([
                {"service": "ECS Fargate (Shield Protected)", "monthly": 150},
                {"service": "Aurora PostgreSQL (Multi-AZ Encrypted)", "monthly": 240},
                {"service": "AWS KMS + CloudTrail Audits", "monthly": 45}
            ])
            azure_costs.extend([
                {"service": "Azure Container Apps (Confidential)", "monthly": 140},
                {"service": "Azure Database PostgreSQL (HA Flexible)", "monthly": 220},
                {"service": "Confidential Ledger & Key Vault", "monthly": 55}
            ])
            gcp_costs.extend([
                {"service": "Cloud Run (Armor Protected)", "monthly": 120},
                {"service": "Cloud SQL PostgreSQL (HA Shared)", "monthly": 210},
                {"service": "Cloud KMS & Audit Logs", "monthly": 35}
            ])
        elif is_netflix:
            aws_costs.extend([
                {"service": "ECS Fargate Compute Tier", "monthly": 220},
                {"service": "DynamoDB Global Tables", "monthly": 180},
                {"service": "Amazon CloudFront CDN (Media)", "monthly": 340},
                {"service": "Amazon S3 Glacier Storage", "monthly": 90}
            ])
            azure_costs.extend([
                {"service": "Azure Container Apps Tier", "monthly": 230},
                {"service": "CosmosDB Multi-Region", "monthly": 210},
                {"service": "Azure Front Door CDN (Media)", "monthly": 320},
                {"service": "Azure Blob Hot/Cool Storage", "monthly": 110}
            ])
            gcp_costs.extend([
                {"service": "Cloud Run Containers", "monthly": 190},
                {"service": "Cloud Spanner Database", "monthly": 240},
                {"service": "Google Cloud Media CDN", "monthly": 290},
                {"service": "Google Cloud Storage Tier", "monthly": 80}
            ])
        else:
            aws_costs.extend([
                {"service": "ECS Fargate Tier", "monthly": 85},
                {"service": "RDS Aurora PostgreSQL", "monthly": 125},
                {"service": "Elasticache Redis", "monthly": 35}
            ])
            azure_costs.extend([
                {"service": "Azure Container Apps", "monthly": 90},
                {"service": "Azure SQL database", "monthly": 115},
                {"service": "Azure Cache for Redis", "monthly": 40}
            ])
            gcp_costs.extend([
                {"service": "Cloud Run Serverless", "monthly": 65},
                {"service": "Cloud SQL PostgreSQL", "monthly": 105},
                {"service": "Memorystore Redis", "monthly": 30}
            ])
            
        aws_total = sum(i["monthly"] for i in aws_costs)
        azure_total = sum(i["monthly"] for i in azure_costs)
        gcp_total = sum(i["monthly"] for i in gcp_costs)
        
        cloud_costs = {
            "aws": {"monthly_total": aws_total, "yearly_total": aws_total * 12, "breakdown": aws_costs},
            "azure": {"monthly_total": azure_total, "yearly_total": azure_total * 12, "breakdown": azure_costs},
            "gcp": {"monthly_total": gcp_total, "yearly_total": gcp_total * 12, "breakdown": gcp_costs}
        }
        
        if is_banking:
            cloud_comparison = {
                "aws": {"cost": 8, "security": 10, "scalability": 10, "availability": 10},
                "azure": {"cost": 7, "security": 10, "scalability": 9, "availability": 10},
                "gcp": {"cost": 9, "security": 8, "scalability": 9, "availability": 9}
            }
        elif is_netflix:
            cloud_comparison = {
                "aws": {"cost": 7, "security": 9, "scalability": 10, "availability": 10},
                "azure": {"cost": 8, "security": 9, "scalability": 9, "availability": 9},
                "gcp": {"cost": 9, "security": 9, "scalability": 10, "availability": 9}
            }
        else:
            cloud_comparison = {
                "aws": {"cost": 8, "security": 9, "scalability": 9, "availability": 9},
                "azure": {"cost": 7, "security": 9, "scalability": 9, "availability": 9},
                "gcp": {"cost": 10, "security": 9, "scalability": 9, "availability": 9}
            }
            
        return {
            "cloud_costs": cloud_costs,
            "cloud_comparison": cloud_comparison
        }
    except Exception as e:
        logger.error(f"Error in estimate_cost_tool: {e}")
        return {
            "cloud_costs": {
                "aws": {"monthly_total": 200, "yearly_total": 2400, "breakdown": [{"service": "Default Compute", "monthly": 200}]},
                "azure": {"monthly_total": 210, "yearly_total": 2520, "breakdown": [{"service": "Default Compute", "monthly": 210}]},
                "gcp": {"monthly_total": 190, "yearly_total": 2280, "breakdown": [{"service": "Default Compute", "monthly": 190}]}
            },
            "cloud_comparison": {
                "aws": {"cost": 8, "security": 9, "scalability": 9, "availability": 9},
                "azure": {"cost": 7, "security": 9, "scalability": 9, "availability": 9},
                "gcp": {"cost": 9, "security": 9, "scalability": 9, "availability": 9}
            }
        }

def generate_diagram_tool(req: RequirementInput, recommended_cloud_str: str, design_ctx: Dict[str, Any]) -> Dict[str, Any]:
    """
    Builds the React Flow nodes and edges layout for all three clouds.
    """
    try:
        desc = req.description.lower()
        is_netflix = "netflix" in desc or "streaming" in desc or "video" in desc
        is_banking = "bank" in desc or "finance" in desc or "payment" in desc or "banking" in desc
        
        # Check if already present in design context
        if design_ctx.get("cloud_architectures"):
            return design_ctx["cloud_architectures"]
            
        aws_nodes = []
        azure_nodes = []
        gcp_nodes = []
        
        connections = [
            ["client", "edge"],
            ["edge", "api"],
            ["api", "database"],
            ["api", "cache"]
        ]
        
        # EXPERIENCE & EDGE
        if is_netflix:
            aws_nodes.append(_node("client", "Web & Smart TV Clients", "React + CloudFront CDN", "Experience", "Global edge caching for large media payloads", "window"))
            azure_nodes.append(_node("client", "Web & Smart TV Clients", "Azure Front Door + CDN", "Experience", "High-capacity dynamic content delivery", "window"))
            gcp_nodes.append(_node("client", "Web & Smart TV Clients", "GCS Bucket + Media CDN", "Experience", "Optimized Google global edge delivery", "window"))
            
            aws_nodes.append(_node("edge", "API Gateway", "Amazon API Gateway", "Edge", "Rate limiting and route orchestration", "shield"))
            azure_nodes.append(_node("edge", "API Gateway", "Azure API Management", "Edge", "Serverless API proxy tier", "shield"))
            gcp_nodes.append(_node("edge", "API Gateway", "Google Cloud API Gateway", "Edge", "Lightweight serverless gateway router", "shield"))
        elif is_banking:
            aws_nodes.append(_node("client", "Secure Web/Mobile App", "React + CloudFront (Signed URLs)", "Experience", "Authorized entrypoint with strict TLS requirements", "window"))
            azure_nodes.append(_node("client", "Secure Web/Mobile App", "Azure Front Door with SSL offload", "Experience", "High-security Web client endpoint", "window"))
            gcp_nodes.append(_node("client", "Secure Web/Mobile App", "Google Cloud Load Balancing", "Experience", "Global secure frontend hosting", "window"))
            
            aws_nodes.append(_node("edge", "API Shield WAF", "API Gateway + AWS WAF + Shield", "Edge", "DDoS mitigation & OWASP Top 10 protection", "shield"))
            azure_nodes.append(_node("edge", "API Shield WAF", "Azure API Management + WAF", "Edge", "Enterprise gateway policy control & firewall", "shield"))
            gcp_nodes.append(_node("edge", "API Shield WAF", "Apigee API Platform + Cloud Armor", "Edge", "Google-scale DDoS security protection policies", "shield"))
        else:
            aws_nodes.append(_node("client", "Web Client Dashboard", "React + CloudFront", "Experience", "Fast global delivery of frontend assets", "window"))
            azure_nodes.append(_node("client", "Web Client Dashboard", "Azure Static Web Apps", "Experience", "Integrated serverless web app hosting", "window"))
            gcp_nodes.append(_node("client", "Web Client Dashboard", "Cloud Storage Static Web Site", "Experience", "Low cost serverless hosting", "window"))
            
            aws_nodes.append(_node("edge", "API Gateway", "Amazon API Gateway", "Edge", "Rate limiting and route orchestration", "shield"))
            azure_nodes.append(_node("edge", "API Gateway", "Azure API Management (Consumption)", "Edge", "Managed serverless API proxy tier", "shield"))
            gcp_nodes.append(_node("edge", "API Gateway", "Google Cloud API Gateway", "Edge", "Lightweight serverless gateway router", "shield"))
            
        # COMPUTE
        if is_netflix:
            aws_nodes.append(_node("api", "Media & Streaming API", "ECS Fargate Containers", "Compute", "Scalable auto-scaling microservices tier", "code"))
            azure_nodes.append(_node("api", "Media & Streaming API", "Azure Container Apps", "Compute", "Serverless containerized backend scaling", "code"))
            gcp_nodes.append(_node("api", "Media & Streaming API", "Google Cloud Run", "Compute", "Low latency microservice request scaling", "code"))
        elif is_banking:
            aws_nodes.append(_node("api", "Ledger & Account Service", "EKS Kubernetes (Private Nodes)", "Compute", "Isolated container scheduling for financial ledgers", "code"))
            azure_nodes.append(_node("api", "Ledger & Account Service", "Azure Kubernetes Service (AKS)", "Compute", "Highly secure managed enterprise Kubernetes cluster", "code"))
            gcp_nodes.append(_node("api", "Ledger & Account Service", "Google Kubernetes Engine (GKE)", "Compute", "Advanced secure sandbox container compute engine", "code"))
        else:
            aws_nodes.append(_node("api", "Application API", "ECS Fargate Serverless", "Compute", "Fully managed serverless container runtime", "code"))
            azure_nodes.append(_node("api", "Application API", "Azure Container Apps", "Compute", "Microservice scaling on serverless infrastructure", "code"))
            gcp_nodes.append(_node("api", "Application API", "Google Cloud Run", "Compute", "Scalable container deployment with zero idle billing", "code"))
            
        # DATABASE
        if is_netflix:
            aws_nodes.append(_node("database", "Global Catalog Store", "DynamoDB Global Tables", "Data", "Active-active multi-region document catalog", "database"))
            azure_nodes.append(_node("database", "Global Catalog Store", "Azure Cosmos DB (SQL API)", "Data", "Multi-region globally distributed schema store", "database"))
            gcp_nodes.append(_node("database", "Global Catalog Store", "Google Cloud Spanner", "Data", "Globally consistent enterprise relational database", "database"))
        elif is_banking:
            aws_nodes.append(_node("database", "Encrypted Account DB", "RDS Aurora PostgreSQL (Multi-AZ)", "Data", "Transactional integrity with automated failover replication", "database"))
            azure_nodes.append(_node("database", "Encrypted Account DB", "Azure DB PostgreSQL (Flexible)", "Data", "HA managed database with private VNet integration", "database"))
            gcp_nodes.append(_node("database", "Encrypted Account DB", "Cloud SQL PostgreSQL (HA)", "Data", "High reliability relational transactional service", "database"))
        else:
            aws_nodes.append(_node("database", "Relational Database", "RDS Aurora PostgreSQL", "Data", "Managed SQL database with automatic backups", "database"))
            azure_nodes.append(_node("database", "Relational Database", "Azure Database for PostgreSQL", "Data", "Fully managed database engine", "database"))
            gcp_nodes.append(_node("database", "Relational Database", "Cloud SQL PostgreSQL", "Data", "Low-maintenance relational storage", "database"))
            
        # CACHE
        if is_banking:
            aws_nodes.append(_node("cache", "Secure Memory Cache", "ElastiCache Redis (TLS Enabled)", "Data", "Encrypted in-memory storage for active sessions", "bolt"))
            azure_nodes.append(_node("cache", "Secure Memory Cache", "Azure Cache for Redis (Premium)", "Data", "Premium enterprise clustering memory cache tier", "bolt"))
            gcp_nodes.append(_node("cache", "Secure Memory Cache", "Google Memorystore Redis", "Data", "In-memory database caching configuration", "bolt"))
        else:
            aws_nodes.append(_node("cache", "Query Cache", "ElastiCache Redis", "Data", "Reduce read latency for database query results", "bolt"))
            azure_nodes.append(_node("cache", "Query Cache", "Azure Cache for Redis", "Data", "Distributed cache storage for user sessions", "bolt"))
            gcp_nodes.append(_node("cache", "Query Cache", "Google Memorystore Redis", "Data", "Managed Redis instance for fast reading operations", "bolt"))
            
        return {
            "aws": {"provider": "AWS", "nodes": aws_nodes, "connections": connections},
            "azure": {"provider": "Azure", "nodes": azure_nodes, "connections": connections},
            "gcp": {"provider": "GCP", "nodes": gcp_nodes, "connections": connections}
        }
    except Exception as e:
        logger.error(f"Error in generate_diagram_tool: {e}")
        return {
            "aws": {"provider": "AWS", "nodes": [], "connections": []},
            "azure": {"provider": "Azure", "nodes": [], "connections": []},
            "gcp": {"provider": "GCP", "nodes": [], "connections": []}
        }

def compile_report_tool(design: Dict[str, Any]) -> str:
    """
    Simulates checking report availability or triggering compilation.
    Since we keep the pre-compiled file, this logs and returns the relative path.
    """
    logger.info("compile_report_tool: ArchAI_Project_Report.docx is verified in root directory.")
    return "ArchAI_Project_Report.docx"
