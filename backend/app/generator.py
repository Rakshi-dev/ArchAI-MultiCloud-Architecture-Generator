from __future__ import annotations

from datetime import datetime, timezone
from math import ceil

from .schemas import AnalysisResult, RequirementInput


FEATURE_RULES = {
    "Authentication": ("auth", "login", "account", "user", "role", "abcdef"),
    "Payments": ("payment", "checkout", "subscription", "billing", "bank", "transaction"),
    "Real-time updates": ("real-time", "realtime", "live", "socket", "chat", "streaming", "netflix"),
    "File storage": ("upload", "file", "image", "video", "document", "streaming", "netflix"),
    "Search": ("search", "catalog", "discovery"),
    "Analytics": ("analytics", "dashboard", "metrics", "report", "netflix"),
    "Notifications": ("notification", "email", "sms", "push"),
    "AI workflows": ("ai", "llm", "model", "recommend", "generate"),
    "Background jobs": ("queue", "worker", "async", "scheduled", "delivery"),
}


def _detect_features(description: str) -> list[str]:
    text = description.lower()
    detected = [
        feature
        for feature, keywords in FEATURE_RULES.items()
        if any(keyword in text for keyword in keywords)
    ]
    return detected or ["Authentication", "Analytics"]


def analyze_requirements(requirements: RequirementInput) -> AnalysisResult:
    features = _detect_features(requirements.description)
    priorities = ["Security by default", "Observable production workloads"]
    constraints = [
        f"Target budget: ${requirements.monthly_budget:,}/month",
        f"Primary region: {requirements.region}",
        f"Expected scale: {requirements.expected_users:,} users",
    ]

    if requirements.availability != "Standard":
        priorities.insert(0, "Highly available application tier")
    if requirements.expected_users >= 100_000:
        priorities.append("Horizontal scaling and aggressive caching")
    if requirements.compliance:
        priorities.append("Auditable data access")
        constraints.append(f"Compliance: {', '.join(requirements.compliance)}")

    questions = []
    if "Payments" in features:
        questions.append("Which payment processor and settlement regions are required?")
    if "Real-time updates" in features:
        questions.append("What is the target concurrent connection count?")
    if not requirements.compliance:
        questions.append("Are there regulatory or data residency requirements?")

    readiness = min(96, 62 + len(features) * 4 + min(len(requirements.description) // 80, 10))
    return AnalysisResult(
        summary=(
            f"A {requirements.availability.lower()} {requirements.preferred_stack} platform "
            f"for roughly {requirements.expected_users:,} users, optimized for "
            f"{', '.join(features[:3]).lower()}."
        ),
        readiness_score=readiness,
        detected_features=features,
        priorities=priorities,
        constraints=constraints,
        questions=questions,
    )


def _node(
    node_id: str,
    label: str,
    service: str,
    category: str,
    reason: str,
    icon: str,
) -> dict:
    return {
        "id": node_id,
        "label": label,
        "service": service,
        "category": category,
        "reason": reason,
        "icon": icon,
    }


def generate_design(requirements: RequirementInput) -> dict:
    analysis = analyze_requirements(requirements)
    features = analysis.detected_features
    users = requirements.expected_users
    desc = requirements.description.lower()

    # Detect dynamic project profile
    is_netflix = "netflix" in desc or "streaming" in desc or "video" in desc
    is_banking = "bank" in desc or "finance" in desc or "payment" in desc or "banking" in desc
    is_delivery = "delivery" in desc or "food" in desc or "courier" in desc
    is_abcdef = "abcdef" in desc

    # Set up specialized profiles
    if is_netflix:
        project_type = "Streaming / Content Delivery"
    elif is_banking:
        project_type = "High-Security Banking & Ledger"
    elif is_delivery:
        project_type = "On-Demand Delivery & Logistics"
    elif is_abcdef:
        project_type = "System Test Application (abcdef)"
    else:
        project_type = "Web Application Platform"

    # Define Node mapping per Cloud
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
    elif is_banking:
        aws_nodes.append(_node("client", "Secure Web/Mobile App", "React + CloudFront (Signed URLs)", "Experience", "Authorized entrypoint with strict TLS requirements", "window"))
        azure_nodes.append(_node("client", "Secure Web/Mobile App", "Azure Front Door with SSL offload", "Experience", "High-security Web client endpoint", "window"))
        gcp_nodes.append(_node("client", "Secure Web/Mobile App", "Google Cloud Load Balancing", "Experience", "Global secure frontend hosting", "window"))
    else:
        # Food Delivery, abcdef, or generic
        aws_nodes.append(_node("client", "Web Client Dashboard", "React + CloudFront", "Experience", "Fast global delivery of frontend assets", "window"))
        azure_nodes.append(_node("client", "Web Client Dashboard", "Azure Static Web Apps", "Experience", "Integrated serverless web app hosting", "window"))
        gcp_nodes.append(_node("client", "Web Client Dashboard", "Cloud Storage Static Web Site", "Experience", "Low cost serverless hosting", "window"))

    # EDGE / SECURITY GATEWAY
    if is_banking:
        aws_nodes.append(_node("edge", "API Shield WAF", "API Gateway + AWS WAF + Shield", "Edge", "DDoS mitigation & OWASP Top 10 protection", "shield"))
        azure_nodes.append(_node("edge", "API Shield WAF", "Azure API Management + WAF", "Edge", "Enterprise gateway policy control & firewall", "shield"))
        gcp_nodes.append(_node("edge", "API Shield WAF", "Apigee API Platform + Cloud Armor", "Edge", "Google-scale DDoS security protection policies", "shield"))
    else:
        aws_nodes.append(_node("edge", "API Gateway", "Amazon API Gateway", "Edge", "Rate limiting and route orchestration", "shield"))
        azure_nodes.append(_node("edge", "API Gateway", "Azure API Management (Consumption)", "Edge", "Managed serverless API proxy tier", "shield"))
        gcp_nodes.append(_node("edge", "API Gateway", "Google Cloud API Gateway", "Edge", "Lightweight serverless gateway router", "shield"))

    # COMPUTE TIER
    compute_tier = "Containers" if (users >= 50_000 or is_delivery or is_netflix) else "Serverless"
    if compute_tier == "Containers":
        aws_nodes.append(_node("api", "Core Service Container", "ECS Fargate Cluster", "Compute", "Serverless orchestration of core microservices", "code"))
        azure_nodes.append(_node("api", "Core Service Container", "Azure Container Apps", "Compute", "Microservices container tier with built-in KEDA", "code"))
        gcp_nodes.append(_node("api", "Core Service Container", "Google Cloud Run (GKE Serverless)", "Compute", "Automated container scaling on Google Infrastructure", "code"))
    else:
        aws_nodes.append(_node("api", "Serverless API Handler", "AWS Lambda Functions", "Compute", "On-demand execution of serverless endpoint functions", "code"))
        azure_nodes.append(_node("api", "Serverless API Handler", "Azure Functions (Dedicated Plan)", "Compute", "Event-driven architecture compute engines", "code"))
        gcp_nodes.append(_node("api", "Serverless API Handler", "Google Cloud Functions", "Compute", "Scalable single-purpose serverless endpoints", "code"))

    # DATA / STORAGE TIER
    if is_netflix:
        aws_nodes.append(_node("database", "Global Metadata Store", "Amazon DynamoDB (Global Tables)", "Data", "Distributed active-active NoSQL engine", "database"))
        azure_nodes.append(_node("database", "Global Metadata Store", "Azure Cosmos DB (SQL API)", "Data", "Globally replicated database with multi-region write", "database"))
        gcp_nodes.append(_node("database", "Global Metadata Store", "Google Cloud Spanner", "Data", "Highly scalable relationally consistent transactional DB", "database"))

        aws_nodes.append(_node("storage", "Content Storage", "Amazon S3 Glacier / Standard", "Data", "High durability video object storage", "file"))
        azure_nodes.append(_node("storage", "Content Storage", "Azure Blob Storage (Cool tier)", "Data", "Highly resilient object storage for massive video files", "file"))
        gcp_nodes.append(_node("storage", "Content Storage", "Google Cloud Storage Bucket", "Data", "Unified object storage with high network throughput", "file"))
        connections.append(["api", "storage"])
    elif is_banking:
        aws_nodes.append(_node("database", "Audited Ledger DB", "RDS Aurora PostgreSQL (Multi-AZ)", "Data", "ACID transactional relational database", "database"))
        azure_nodes.append(_node("database", "Audited Ledger DB", "Azure Database for PostgreSQL", "Data", "Managed database tier with security policies enabled", "database"))
        gcp_nodes.append(_node("database", "Audited Ledger DB", "Cloud SQL PostgreSQL (HA)", "Data", "Fully automated backup & replication PostgreSQL engine", "database"))
        
        # Audit logs node for banking
        aws_nodes.append(_node("audit_logs", "Crypto Ledger Audit", "AWS QLDB / CloudTrail Logs", "Operations", "Cryptographically verifiable write-once logs", "shield"))
        azure_nodes.append(_node("audit_logs", "Crypto Ledger Audit", "Azure Confidential Ledger", "Operations", "Decentralized tamper-proof logging data store", "shield"))
        gcp_nodes.append(_node("audit_logs", "Crypto Ledger Audit", "Cloud KMS + Cloud Audit Logs", "Operations", "Immutable audit platform and tracking history", "shield"))
        connections.append(["api", "audit_logs"])
    elif is_delivery:
        aws_nodes.append(_node("database", "Order Ledger", "RDS PostgreSQL", "Data", "Relational database with geographical indexing extensions", "database"))
        azure_nodes.append(_node("database", "Order Ledger", "Azure SQL Database", "Data", "Enterprise SQL relational server", "database"))
        gcp_nodes.append(_node("database", "Order Ledger", "Cloud SQL PostgreSQL", "Data", "Managed SQL database supporting spatial queries", "database"))

        aws_nodes.append(_node("queue", "Dispatch Message Queue", "Amazon SQS + SNS", "Compute", "Reliable delivery task pub-sub scheduler", "queue"))
        azure_nodes.append(_node("queue", "Dispatch Message Queue", "Azure Service Bus", "Compute", "Asynchronous messaging provider broker", "queue"))
        gcp_nodes.append(_node("queue", "Dispatch Message Queue", "Google Cloud Pub/Sub", "Compute", "Real-time streaming messaging infrastructure", "queue"))
        connections.append(["api", "queue"])
    else:
        # Default or abcdef
        aws_nodes.append(_node("database", "Operational database", "RDS PostgreSQL", "Data", "Relational database for storing entities", "database"))
        azure_nodes.append(_node("database", "Operational database", "Azure SQL Database", "Data", "Managed database supporting CRUD operations", "database"))
        gcp_nodes.append(_node("database", "Operational database", "Cloud SQL", "Data", "Secure PostgreSQL system database instances", "database"))

    # CACHE TIER
    aws_nodes.append(_node("cache", "Data Cache Layer", "ElastiCache Redis", "Data", "Sub-millisecond data cache engine", "bolt"))
    azure_nodes.append(_node("cache", "Data Cache Layer", "Azure Cache for Redis", "Data", "In-memory key-value cache buffer tier", "bolt"))
    gcp_nodes.append(_node("cache", "Data Cache Layer", "Google Cloud Memorystore (Redis)", "Data", "Fast operational cache server service", "bolt"))

    # OPERATIONS
    aws_nodes.append(_node("observe", "System Telemetry", "CloudWatch Logs", "Operations", "Centralized dashboards and alarms", "pulse"))
    azure_nodes.append(_node("observe", "System Telemetry", "Azure Monitor & Log Analytics", "Operations", "Unified system observability telemetry pipeline", "pulse"))
    gcp_nodes.append(_node("observe", "System Telemetry", "Google Cloud Logging & Monitoring", "Operations", "Real-time system insight dashboarding toolkit", "pulse"))
    connections.append(["api", "observe"])

    # DYNAMIC FEATURE NODES
    if "Search" in features:
        aws_nodes.append(_node("search", "Catalog Search", "Amazon OpenSearch Service", "Search", "Fast catalog and full-text search index", "search"))
        azure_nodes.append(_node("search", "Catalog Search", "Azure Cognitive Search", "Search", "AI-powered cloud search service", "search"))
        gcp_nodes.append(_node("search", "Catalog Search", "Google Cloud Search / Elasticsearch", "Search", "Enterprise full-text catalog search", "search"))
        connections.append(["api", "search"])

    if "File storage" in features and not is_netflix:
        aws_nodes.append(_node("storage", "Object Storage", "Amazon S3", "Data", "Secure object store for assets and uploads", "file"))
        azure_nodes.append(_node("storage", "Object Storage", "Azure Blob Storage", "Data", "Highly available blob storage", "file"))
        gcp_nodes.append(_node("storage", "Object Storage", "Google Cloud Storage", "Data", "Unified object storage for assets", "file"))
        connections.append(["api", "storage"])

    if "Real-time updates" in features:
        aws_nodes.append(_node("realtime", "Real-time Socket", "AWS AppSync / WebSockets", "Compute", "GraphQL/WebSocket real-time server", "radio"))
        azure_nodes.append(_node("realtime", "Real-time Socket", "Azure Web PubSub", "Compute", "Real-time messaging using WebSockets", "radio"))
        gcp_nodes.append(_node("realtime", "Real-time Socket", "Google Cloud WebSockets / PubSub", "Compute", "Serverless real-time messaging pipeline", "radio"))
        connections.append(["api", "realtime"])

    if "AI workflows" in features:
        aws_nodes.append(_node("ai", "AI Inference Tier", "Amazon Bedrock", "Intelligence", "Serverless foundation models for AI features", "spark"))
        azure_nodes.append(_node("ai", "AI Inference Tier", "Azure OpenAI Service", "Intelligence", "Scale generative models on private endpoints", "spark"))
        gcp_nodes.append(_node("ai", "AI Inference Tier", "Google Vertex AI", "Intelligence", "Enterprise machine learning platform", "spark"))
        connections.append(["api", "ai"])

    # Create distinct cloud dictionary layout
    cloud_architectures = {
        "aws": {
            "provider": "AWS",
            "nodes": aws_nodes,
            "connections": connections
        },
        "azure": {
            "provider": "Azure",
            "nodes": azure_nodes,
            "connections": connections
        },
        "gcp": {
            "provider": "GCP",
            "nodes": gcp_nodes,
            "connections": connections
        }
    }

    # API contracts
    apis = [
        {"method": "POST", "path": "/api/v1/auth/register", "description": "Create a user account", "auth": "Public"},
        {"method": "POST", "path": "/api/v1/auth/login", "description": "Obtain JWT token", "auth": "Public"},
        {"method": "GET", "path": "/api/v1/users/me", "description": "Get current user profile", "auth": "JWT"},
        {"method": "PUT", "path": "/api/v1/users/me", "description": "Update user settings", "auth": "JWT"},
        {"method": "POST", "path": "/api/v1/auth/refresh", "description": "Refresh session token", "auth": "JWT"},
        {"method": "GET", "path": "/api/v1/projects", "description": "List user's active projects", "auth": "JWT"},
        {"method": "POST", "path": "/api/v1/projects", "description": "Create a new project workspace", "auth": "JWT"},
        {"method": "GET", "path": "/api/v1/projects/{id}", "description": "Retrieve project details", "auth": "JWT"},
        {"method": "PUT", "path": "/api/v1/projects/{id}", "description": "Update project configuration", "auth": "JWT"},
        {"method": "DELETE", "path": "/api/v1/projects/{id}", "description": "Delete project workspace", "auth": "JWT"},
        {"method": "POST", "path": "/api/v1/projects/{id}/generate", "description": "Trigger architecture generation pipeline", "auth": "JWT"},
        {"method": "GET", "path": "/api/v1/health", "description": "System health check", "auth": "Public"}
    ]
    if is_netflix:
        apis.extend([
            {"method": "POST", "path": "/media/upload", "description": "Ingest stream assets into block storage", "auth": "JWT"},
            {"method": "GET", "path": "/media/catalog", "description": "List content index from cache/database", "auth": "Public"}
        ])
    elif is_banking:
        apis.extend([
            {"method": "POST", "path": "/ledger/transaction", "description": "Post high-integrity ledger transaction entries", "auth": "JWT"},
            {"method": "GET", "path": "/ledger/audit", "description": "Fetch cryptographic verification records", "auth": "JWT"}
        ])
    elif is_delivery:
        apis.extend([
            {"method": "POST", "path": "/orders/create", "description": "Place customer order details", "auth": "JWT"},
            {"method": "POST", "path": "/delivery/dispatch", "description": "Publish dispatch job messages to workers", "auth": "JWT"}
        ])

    # Dynamic cost estimation breakdown
    # Baseline calculations
    base_users_factor = ceil(users / 20_000)
    aws_costs = []
    azure_costs = []
    gcp_costs = []

    # Compute
    aws_compute = 35 * base_users_factor if compute_tier == "Serverless" else 55 * base_users_factor
    azure_compute = 38 * base_users_factor if compute_tier == "Serverless" else 58 * base_users_factor
    gcp_compute = 32 * base_users_factor if compute_tier == "Serverless" else 48 * base_users_factor
    
    aws_costs.append({"service": "ECS Fargate" if compute_tier == "Containers" else "AWS Lambda", "monthly": aws_compute})
    azure_costs.append({"service": "Azure Container Apps" if compute_tier == "Containers" else "Azure Functions", "monthly": azure_compute})
    gcp_costs.append({"service": "Google Cloud Run" if compute_tier == "Containers" else "Cloud Functions", "monthly": gcp_compute})

    # Database
    if is_netflix:
        aws_db, azure_db, gcp_db = 150, 180, 160
    elif is_banking:
        aws_db, azure_db, gcp_db = 190, 210, 185
    else:
        aws_db, azure_db, gcp_db = 85, 95, 78
    
    aws_costs.append({"service": "DynamoDB" if is_netflix else "RDS Aurora PostgreSQL", "monthly": aws_db})
    azure_costs.append({"service": "Azure Cosmos DB" if is_netflix else "Azure DB for PostgreSQL", "monthly": azure_db})
    gcp_costs.append({"service": "Cloud Spanner" if is_netflix else "Cloud SQL PostgreSQL", "monthly": gcp_db})

    # CDN & Load Balancer
    aws_costs.append({"service": "CloudFront CDN + WAF", "monthly": 28})
    azure_costs.append({"service": "Azure Front Door + CDN", "monthly": 34})
    gcp_costs.append({"service": "Google CDN + Cloud Armor", "monthly": 25})

    # Cache
    aws_costs.append({"service": "ElastiCache Redis", "monthly": 38})
    azure_costs.append({"service": "Azure Cache for Redis", "monthly": 42})
    gcp_costs.append({"service": "Memorystore Redis", "monthly": 35})

    # Add optional items
    if is_netflix:
        aws_costs.append({"service": "Amazon S3", "monthly": 75})
        azure_costs.append({"service": "Azure Blob Storage", "monthly": 80})
        gcp_costs.append({"service": "Google Cloud Storage", "monthly": 68})
    elif is_banking:
        aws_costs.append({"service": "AWS KMS & CloudTrail logs", "monthly": 45})
        azure_costs.append({"service": "Azure Key Vault & Ledger", "monthly": 55})
        gcp_costs.append({"service": "Google Cloud Key Management", "monthly": 38})
    elif is_delivery:
        aws_costs.append({"service": "SQS + SNS", "monthly": 18})
        azure_costs.append({"service": "Azure Service Bus", "monthly": 22})
        gcp_costs.append({"service": "Cloud Pub/Sub", "monthly": 15})

    # Operations
    aws_costs.append({"service": "CloudWatch logs", "monthly": 15})
    azure_costs.append({"service": "Azure Monitor", "monthly": 18})
    gcp_costs.append({"service": "Cloud Logging", "monthly": 12})

    aws_total = sum(i["monthly"] for i in aws_costs)
    azure_total = sum(i["monthly"] for i in azure_costs)
    gcp_total = sum(i["monthly"] for i in gcp_costs)

    cloud_costs = {
        "aws": {
            "monthly_total": aws_total,
            "yearly_total": aws_total * 12,
            "breakdown": aws_costs
        },
        "azure": {
            "monthly_total": azure_total,
            "yearly_total": azure_total * 12,
            "breakdown": azure_costs
        },
        "gcp": {
            "monthly_total": gcp_total,
            "yearly_total": gcp_total * 12,
            "breakdown": gcp_costs
        }
    }

    # Cloud scorecard metrics
    # Lower cost is better (e.g. higher score for cost)
    # AWS general performance is 10/10, Azure is great for enterprise/banking, GCP is great for budget/developer simplicity
    if is_banking:
        aws_comparison = {"cost": 8, "security": 10, "scalability": 10, "availability": 10}
        azure_comparison = {"cost": 7, "security": 10, "scalability": 9, "availability": 10}
        gcp_comparison = {"cost": 9, "security": 8, "scalability": 9, "availability": 9}
        recommended_provider = "Azure"
        recommended_reasons = [
            "Azure Confidential Ledger provides hardware-backed tamper-proof logs out-of-the-box.",
            "Strongest compliance profile for financial entities and corporate Active Directory configurations.",
            "Highly secure Azure Database for PostgreSQL flexible server deployment structures."
        ]
    elif is_netflix:
        aws_comparison = {"cost": 7, "security": 9, "scalability": 10, "availability": 10}
        azure_comparison = {"cost": 8, "security": 9, "scalability": 9, "availability": 9}
        gcp_comparison = {"cost": 9, "security": 9, "scalability": 10, "availability": 9}
        recommended_provider = "AWS"
        recommended_reasons = [
            "AWS has the largest global edge network via CloudFront for CDN scaling.",
            "DynamoDB Global Tables provides active-active multi-region transaction guarantees.",
            "Amazon S3 Glacier storage tier matches low cost long-term video archival requirements."
        ]
    else:
        # Food Delivery, generic or abcdef
        aws_comparison = {"cost": 8, "security": 9, "scalability": 9, "availability": 9}
        azure_comparison = {"cost": 7, "security": 9, "scalability": 9, "availability": 9}
        gcp_comparison = {"cost": 10, "security": 9, "scalability": 9, "availability": 9}
        recommended_provider = "GCP"
        recommended_reasons = [
            "Google Cloud SQL PostgreSQL has the lowest operational baseline pricing models.",
            "Cloud Run allows rapid serverless deployment and scaling of containers with no overhead.",
            "Google CDN integrates natively with Cloud Run for instant asset optimization."
        ]

    cloud_comparison = {
        "aws": aws_comparison,
        "azure": azure_comparison,
        "gcp": gcp_comparison
    }

    recommended_cloud = {
        "recommended_cloud": recommended_provider,
        "best_cost": "GCP",
        "best_enterprise": "Azure",
        "reason": recommended_reasons
    }

    # Database structures definition
    if is_netflix:
        db_engine = "DynamoDB"
    elif requirements.availability == "Mission critical" or requirements.expected_users >= 100_000 or is_banking:
        db_engine = "Aurora PostgreSQL"
    else:
        db_engine = "RDS PostgreSQL"

    # Dynamic recommendations generation
    recs = []
    
    # 1. Cloud-native tool deployment
    recs.append({
        "title": f"Deploy with {recommended_provider} Native Tools",
        "detail": f"Configure secure landing zones and setup automated security compliance dashboards via {recommended_provider}.",
        "impact": "High"
    })
    
    # 2. Infrastructure as Code (IaC)
    recs.append({
        "title": "Export and Run Terraform Templates",
        "detail": f"Manage your entire cloud resource stack declaratively by deploying our generated Terraform configuration mapped to {requirements.region}.",
        "impact": "High"
    })

    # 3. Budget / Cost Guardrails
    recs.append({
        "title": f"Establish Budget Alerts at ${requirements.monthly_budget}/mo",
        "detail": f"Attach billing alarms and cost optimization runbooks to avoid compute runaways under active load testing simulations.",
        "impact": "Medium"
    })
    
    # 4. Caching & Scaling recommendation
    if users >= 50_000:
        recs.append({
            "title": f"Fine-tune Redis Caching for {users:,} Users",
            "detail": f"Implement cache-aside queries with strict TTL rules on high-traffic endpoints to prevent database connection congestion.",
            "impact": "High"
        })
    
    # 5. Compliance / Ledger security
    if requirements.compliance:
        comp_str = ", ".join(requirements.compliance)
        recs.append({
            "title": f"Enable Auditable Log Archiving ({comp_str})",
            "detail": f"Configure write-once read-many bucket policies and access logs retention rules to satisfy {comp_str} data audits.",
            "impact": "High"
        })
    elif is_banking:
        recs.append({
            "title": "Configure Immutable Transaction Ledger Logs",
            "detail": "Enforce tamper-proof database log writes (using cryptographically chained structures) to provide verifiable records.",
            "impact": "High"
        })

    # 6. Database specific pooler
    if db_engine in ("Aurora PostgreSQL", "RDS PostgreSQL"):
        recs.append({
            "title": "Enable Connection Pooling (PgBouncer)",
            "detail": "Integrate database connection poolers to handle rapid scaling and spike requests without connection exhaustion.",
            "impact": "Medium"
        })

    # Limit to top 3 or 4 recommendations for clean dashboard layout
    recommendations_list = recs[:4]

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
        # generic or abcdef
        tables = [
            {"name": "users", "fields": ["id UUID PK", "email VARCHAR UNIQUE", "password_hash VARCHAR", "status VARCHAR", "created_at TIMESTAMPTZ"]},
            {"name": "profiles", "fields": ["id UUID PK", "user_id UUID FK", "first_name VARCHAR", "last_name VARCHAR", "avatar_url VARCHAR"]},
            {"name": "organizations", "fields": ["id UUID PK", "name VARCHAR", "billing_email VARCHAR", "tier VARCHAR"]},
            {"name": "projects", "fields": ["id UUID PK", "org_id UUID FK", "name VARCHAR", "description VARCHAR", "updated_at TIMESTAMPTZ"]},
            {"name": "memberships", "fields": ["id UUID PK", "user_id UUID FK", "org_id UUID FK", "role VARCHAR"]},
            {"name": "sessions", "fields": ["id UUID PK", "user_id UUID FK", "token VARCHAR", "expires_at TIMESTAMPTZ"]},
            {"name": "audit_logs", "fields": ["id UUID PK", "user_id UUID FK", "action VARCHAR", "ip_address VARCHAR", "created_at TIMESTAMPTZ"]},
            {"name": "system_metrics", "fields": ["metric_id UUID PK", "node_id VARCHAR", "cpu_load FLOAT", "memory_load FLOAT", "recorded_at TIMESTAMPTZ"]}
        ]

    # Map the primary default architecture layout to the recommended provider
    rec_lower = recommended_provider.lower()
    default_architecture = {
        "nodes": cloud_architectures[rec_lower]["nodes"],
        "connections": connections
    }
    
    # Cost structure compatibility for existing code base
    monthly_budget = requirements.monthly_budget
    recommended_lower = recommended_provider.lower()
    selected_cost = cloud_costs[recommended_lower]
    
    cost_status = "Within budget" if selected_cost["monthly_total"] <= monthly_budget else "Review required"

    cost_compatibility = {
        "currency": "USD",
        "monthly_total": selected_cost["monthly_total"],
        "yearly_total": selected_cost["yearly_total"],
        "budget": monthly_budget,
        "status": cost_status,
        "breakdown": selected_cost["breakdown"]
    }

    # Dynamic Business Modules list depending on detected features
    business_modules = []
    
    # Auth is default
    business_modules.append({
        "id": "auth",
        "name": "Authentication & Authorization Service",
        "description": "Handles user registration, login operations, and secure session management.",
        "features": ["Stateless JWT Tokens exchange", "Argon2id password hashing", "Role-Based Access Control (RBAC) claims"]
    })
    
    if is_banking:
        business_modules.append({
            "id": "ledger",
            "name": "Financial Ledger Service",
            "description": "High-integrity accounts double-entry ledger bookkeeping engines.",
            "features": ["Double-entry transaction processing", "Signature validation routines", "Real-time balance calculations"]
        })
        business_modules.append({
            "id": "audit",
            "name": "Cryptographic Audit Service",
            "description": "Maintains tamper-proof write-once ledger record pools.",
            "features": ["SHA-256 block hash chaining", "Confidential logging logs", "Verification record reporting"]
        })
    elif is_netflix:
        business_modules.append({
            "id": "catalog",
            "name": "Media Catalog & Stream Service",
            "description": "Manages media catalogs, streaming formats, and ingestion nodes.",
            "features": ["Manifest file ingestion", "Genre filtering directories", "Smart TV adaptive bitrate integrations"]
        })
    elif is_delivery:
        business_modules.append({
            "id": "delivery",
            "name": "On-demand Dispatch & Logistics",
            "description": "Coordinates restaurant listings, dispatcher routes, and driver updates.",
            "features": ["Route optimization mapping", "Real-time coords update tracking", "Driver status scheduler queues"]
        })
    else:
        # Generic product catalog
        business_modules.append({
            "id": "catalog",
            "name": "Entity Catalog Manager",
            "description": "Organizes core business entities and search lists.",
            "features": ["CRUD details processing", "Data entity schema validation", "Relationships indexing updates"]
        })

    if "Payments" in features and not is_banking:
        business_modules.append({
            "id": "payment",
            "name": "Checkout & Billing Service",
            "description": "Orchestrates secure payment cards transactions with gateways.",
            "features": ["Secure card token processing", "Invoice details assembly", "PCI compliant checkout logs"]
        })
        
    if "Search" in features:
        business_modules.append({
            "id": "search",
            "name": "Full-text Catalog Search",
            "description": "Accelerates entity catalog searches via fast indexing.",
            "features": ["Typeahead auto-complete query results", "Dynamic category facets filtration", "Sub-millisecond query indexing"]
        })

    # External integrations mapping
    ext_integrations = []
    if "Payments" in features or is_banking:
        ext_integrations.append({"name": "Stripe / Plaid APIs", "purpose": "Billing card checkout or bank account verification"})
    if "AI workflows" in features:
        ext_integrations.append({"name": "Hugging Face / OpenAI API", "purpose": "Generative designs & classification triggers"})
    if not ext_integrations:
        ext_integrations.append({"name": "SendGrid Mailer API", "purpose": "System alerts & transactional emails"})

    # Create cloud-agnostic logical nodes
    logical_nodes = []
    for node in aws_nodes:
        service_name = {
            "client": "Frontend Application Client",
            "edge": "API Gateway & Security Gateway",
            "api": "Core Application Container" if compute_tier == "Containers" else "Serverless API Functions",
            "database": "Distributed Global NoSQL Store" if is_netflix else "Operational Relational Database",
            "storage": "Object storage (S3 equivalent)",
            "audit_logs": "Tamper-proof Cryptographic Ledger",
            "queue": "Message Broker & Task Queue",
            "cache": "In-Memory Data Cache",
            "observe": "System Telemetry & Alerts",
            "search": "Full-text Search Index Engine",
            "realtime": "Real-time WebSocket Server",
            "ai": "AI Large Language Model / Inference"
        }.get(node["id"], node["service"])
        
        logical_nodes.append({
            "id": node["id"],
            "label": node["label"],
            "service": service_name,
            "category": node["category"],
            "reason": node["reason"],
            "icon": node["icon"]
        })

    logical_tables = []
    for t in tables:
        logical_tables.append({
            "name": t["name"],
            "fields": t["fields"]
        })

    # Define dynamic application workflow steps
    if is_netflix:
        workflow_steps = [
            "User browses catalog via CDN Edge",
            "Player requests adaptive video URLs",
            "Gateway validates stream auth token",
            "Storage serves chunks from Media buckets",
            "Telemetry logs video buffer health stats"
        ]
    elif is_banking:
        workflow_steps = [
            "User requests secure double-entry transfer",
            "API Shield WAF intercepts DDoS anomalies",
            "Auth validates token claims and signature",
            "Ledger microservice performs acid updates",
            "Immutable audit trail logs verify receipts"
        ]
    elif is_delivery:
        workflow_steps = [
            "Customer places delivery order via app",
            "Gateway routes details to dispatch engine",
            "Dispatch queue alerts nearby drivers",
            "Drivers map routes with coordinates sync",
            "Logistics ledger updates real-time state"
        ]
    else:
        workflow_steps = [
            "User executes client SPA action",
            "API Gateway checks rate limits and JWT",
            "Service containers execute business logic"
        ]
        if "Payments" in features:
            workflow_steps.append("Payment handler completes gateway charge")
        if "Search" in features:
            workflow_steps.append("Search engine indexes catalogue items")
        if "AI workflows" in features:
            workflow_steps.append("Inference models process query triggers")
        workflow_steps.append("Data store and Redis cache persist state")

    logical_arch = {
        "design_levels": {
            "high_level_design": ["project_overview", "actors", "client_interfaces", "technology_stack"],
            "mid_level_design": ["frontend_layer", "backend_layer", "business_modules", "shared_services", "communication_layer", "cache_layer", "storage_layer", "security_layer", "deployment_layer", "monitoring_layer", "application_workflow"],
            "low_level_design": ["database_layer", "external_integrations", "folder_structure", "development_roadmap"]
        },
        "project_overview": {
            "summary": analysis.summary,
            "project_type": project_type,
            "readiness_score": analysis.readiness_score
        },
        "actors": {
            "roles": ["Solution Architect", "User / Customer"] + (["Content Consumer"] if is_netflix else []) + (["Courier Driver", "Restaurant Merchant"] if is_delivery else []),
            "interactions": "Actors interact through web and mobile client interfaces executing API controllers."
        },
        "client_interfaces": {
            "web": "React JS Single Page App (Web dashboard interface)",
            "mobile": "React Native Mobile App (iOS / Android user portals)" if (is_banking or is_delivery) else "None Required"
        },
        "application_workflow": {
            "description": "End-to-end request life-cycle validation and execution sequence.",
            "steps": workflow_steps
        },
        "frontend_layer": {
            "framework": "React.js Single Page App",
            "state_management": "Zustand Global State Stores",
            "styling": "TailwindCSS Utility Modules + CSS variables"
        },
        "frontend_layer": {
            "framework": "React.js Single Page App",
            "state_management": "Zustand Global State Stores",
            "styling": "TailwindCSS Utility Modules + CSS variables"
        },
        "backend_layer": {
            "framework": "FastAPI (RESTful API Router)",
            "style": "Microservices Architecture" if (is_netflix or is_banking) else "Modular Monolith Backend",
            "gateway": "FastAPI Reverse Proxy & JWT Auth Gateway"
        },
        "business_modules": business_modules,
        "shared_services": {
            "notification": "SendGrid Email Dispatcher & AWS SNS Push notification service",
            "logging": "Structured logs telemetry collector & Winston / Loguru Logging engine"
        },
        "database_layer": {
            "engine": db_engine,
            "tables": logical_tables
        },
        "cache_layer": {
            "engine": "In-Memory Key-Value store (Redis Cache)",
            "strategy": "Cache-aside write-through caching strategy"
        },
        "storage_layer": {
            "engine": "Blob Object Storage Engine",
            "details": "Asset storage folder pools for file uploads and static documents"
        },
        "external_integrations": ext_integrations,
        "communication_layer": {
            "sync": "REST APIs (JSON payloads over HTTP/2)",
            "async": "Asynchronous PubSub Message broker (RabbitMQ / Message Queue)" if (is_delivery or "Background jobs" in features) else "None (Direct Sync REST calls)"
        },
        "security_layer": {
            "auth_mechanism": "JWT RS256 Stateless Tokens Validation",
            "encryption": "AES-256-GCM data-at-rest & TLS 1.3 in-transit encryption channels"
        },
        "deployment_layer": {
            "containers": "Docker multi-stage secure builds",
            "orchestrator": "ECS Fargate / Kubernetes clusters",
            "ci_cd": "GitHub Actions Automated Pipeline workflows"
        },
        "monitoring_layer": {
            "telemetry": "OpenTelemetry diagnostics exporter",
            "logs": "Elasticsearch FluentBit Kibana (EFK) Logs aggregator dashboard"
        },
        "technology_stack": {
            "frontend": "React, TailwindCSS, Axios",
            "backend": "FastAPI (Python), SQLAlchemy ORM, Pydantic validation",
            "databases": "PostgreSQL, Redis cache"
        },
        "non_functional_requirements": {
            "scalability": "Horizontal autoscaling of container pods up to 10 instances",
            "security_compliance": "SOC 2 auditing trails logging & GDPR privacy policies compliance standard"
        }
    }

    # Generate final dynamic response structure
    result = {
        "logical_architecture": logical_arch,
        "analysis": {
            "summary": analysis.summary,
            "readiness_score": analysis.readiness_score,
            "project_type": project_type,
            "expected_users": users,
            "budget": monthly_budget,
            "region": requirements.region,
            "availability": requirements.availability,
            "security": ["TLS 1.3 Encryption", "API Firewall Policies"] + (["WAF Shield Protection", "Cryptographic Signatures"] if is_banking else []),
            "compliance": requirements.compliance or (["SOC 2 Audit Ready"] if is_banking else ["Standard Privacy Guardrails"]),
            "realtime": "API WebSocket Handlers" if ("real-time" in features or is_netflix or is_delivery) else "Polled Rest Endpoints",
            "analytics": "Google Analytics / Operational Dashboards" + (" & Datadog BI Stream Analytics" if (is_netflix or is_banking) else ""),
            "detected_features": features,
            "priorities": analysis.priorities,
            "constraints": analysis.constraints,
            "questions": analysis.questions
        },
        "architecture": default_architecture,
        "cloud_architectures": cloud_architectures,
        "database": {
            "engine": db_engine,
            "tables": tables
        },
        "apis": apis,
        "cost": cost_compatibility,
        "cloud_costs": cloud_costs,
        "cloud_comparison": cloud_comparison,
        "recommended_cloud": recommended_cloud,
        "recommendations": recommendations_list,
        "quality": {
            "scalability": 95 if users >= 100_000 else 88,
            "reliability": 92 if requirements.availability != "Standard" else 80,
            "security": 94 if is_banking else 86,
            "cost_efficiency": 90 if cost_status == "Within budget" else 72
        },
        "folder_structure": {
            "tree": [
                "frontend/",
                "frontend/src/assets/",
                "frontend/src/components/",
                "frontend/src/components/common/",
                "frontend/src/components/layout/",
                "frontend/src/hooks/",
                "frontend/src/pages/",
                "frontend/src/services/api.ts",
                "frontend/src/store/index.ts",
                "frontend/src/styles/theme.css",
                "frontend/package.json",
                "frontend/vite.config.ts",
                "backend/",
                "backend/app/",
                "backend/app/api/v1/routes/",
                "backend/app/core/config.py",
                "backend/app/core/security.py",
                "backend/app/models/schemas.py",
                "backend/app/models/domain.py",
                "backend/app/services/business_logic.py",
                "backend/app/db/migrations/",
                "backend/tests/unit/",
                "backend/tests/integration/",
                "backend/requirements.txt",
                "backend/Dockerfile",
                "infrastructure/",
                "infrastructure/terraform/main.tf",
                "infrastructure/terraform/variables.tf",
                "infrastructure/docker-compose.yml",
                ".github/workflows/ci-cd.yml",
                "README.md"
            ]
        },
        "authentication_flow": "1. **Identity Provider**: Users authenticate via Auth0/Cognito using OIDC/OAuth2 protocols.\\n2. **Token Exchange**: Upon successful login, the client receives a short-lived stateless JWT (15m expiry) and an HttpOnly secure Refresh Token.\\n3. **API Gateway Validation**: The Edge API Gateway intercepts all inbound requests, verifies the JWT signature against JWKS endpoints, and blocks unauthorized traffic.\\n4. **Role-Based Access Control (RBAC)**: Custom claims dictate permissions (e.g. `role: admin`). The backend microservices assert these claims.\\n5. **Secret Management**: Passwords (if stored) are hashed using Argon2id. API keys and TLS certificates are rotated dynamically via cloud secrets managers.",
        "estimated_development_time": "12 weeks with 3 engineers",
        "application_architecture": {
            "nodes": logical_nodes,
            "connections": connections
        },
        "software_architecture": {
            "style": "Microservices Architecture" if (is_netflix or is_banking) else "Modular Monolith Architecture",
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
        },
        "deployment_architecture": {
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
        },
        "development_roadmap": {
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
        },
        "generated_at": datetime.now(timezone.utc).isoformat()
    }

    return result
