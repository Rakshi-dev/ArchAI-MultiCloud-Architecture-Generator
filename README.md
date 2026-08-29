# ArchAI: Autonomous LLM-Driven Multi-Cloud Architecture Generator

ArchAI is a full-stack AI-powered system design platform that turns product requirements into opinionated, ready-to-deploy cloud system architectures. It analyzes text briefs, designs multi-cloud systems, recommends AWS/Azure/GCP services, generates data models and API contracts, and estimates monthly infrastructure costs.

---

## 🚀 Key Features

*   **Requirements Analyzer:** Leverages Groq API for rapid cloud system synthesis.
*   **Multi-Cloud Mapper:** Compares architectures and maps design patterns to AWS, Azure, and GCP.
*   **Data Model & LLD Generator:** Proposes database tables, relational fields, and core API contracts.
*   **Infrastructure Cost Estimator:** Analyzes resources to calculate monthly and yearly cost breakdowns.
*   **Report Downloader:** Generates downloadable blueprints in PDF and Markdown formats.
*   **Unified Production Gateway:** Routed completely through a single CDN domain on AWS to eliminate CORS and Mixed-Content vulnerabilities.

---

## 🛠️ Technology Stack

*   **Frontend:** React 19, Vite, Vanilla CSS.
*   **Backend:** FastAPI (Python 3.11), SQLAlchemy, PostgreSQL (production) & SQLite (local fallback).
*   **Local Containerization:** Docker, Docker Compose.
*   **Infrastructure-as-Code:** Terraform (AWS Provider >= 5.0).
*   **AWS Infrastructure:**
    *   **Frontend CDN:** Amazon S3 + Amazon CloudFront.
    *   **Backend API:** AWS ECS Fargate + Application Load Balancer (ALB).
    *   **Database:** Amazon RDS PostgreSQL.
    *   **Registry:** AWS Elastic Container Registry (ECR).

---

## 💻 Local Development Setup

### Method 1: Docker Compose (Recommended)

To run the entire full-stack application (Frontend + Backend + PostgreSQL Database) in a containerized environment:

1.  Make sure Docker and Docker Compose are installed.
2.  Set up your Groq API key in your environment or write it in a `.env` file at the root:
    ```env
    GROQ_API_KEY=your_groq_api_key_here
    ```
3.  Launch the services:
    ```bash
    docker-compose up --build
    ```
4.  Open `http://localhost:5173` in your browser. The API docs will be available at `http://localhost:8000/docs`.

---

### Method 2: Manual Run

#### 1. Backend Server Setup
Ensure Python 3.11+ is installed.
```bash
cd backend
python -m venv venv
# Activate virtual environment:
# Windows:
.\venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
Interactive docs will load at `http://localhost:8000/docs`.

#### 2. Frontend React Setup
Ensure Node.js 20+ is installed.
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` to explore the workspace. If the FastAPI server is offline, the React app uses a local deterministic engine fallback.

---

## ☁️ Production Deployment on AWS

The production environment is provisioned via **Terraform** and utilizes a **Single-Domain/No-CORS CloudFront Routing** architecture:
*   Static assets (`/index.html`, `/assets/*`) are served directly from an S3 bucket.
*   API traffic (`/api/*`, `/docs`, `/openapi.json`) is routed dynamically to the Application Load Balancer, which forwards requests to Fargate containers.

```
                  ┌──────────────────────┐
                  │      User Agent      │
                  └──────────┬───────────┘
                             │ HTTPS (Port 443)
                             ▼
               ┌───────────────────────────┐
               │  CloudFront Distribution  │
               └──────┬─────────────┬──────┘
       /* (default)   │             │ /api/*, /docs
                      ▼             ▼
              ┌───────────┐     ┌───────────────────────────┐
              │ S3 Bucket │     │ Application Load Balancer │
              └───────────┘     └───────────┬───────────────┘
                                            │ HTTP (Port 80)
                                            ▼
                                   ┌─────────────────┐
                                   │   ECS Fargate   │
                                   │ (FastAPI Task)  │
                                   └────────┬────────┘
                                            │ DB Port 5432
                                            ▼
                                   ┌─────────────────┐
                                   │   RDS Postgres  │
                                   └─────────────────┘
```

### Deployment Instructions

#### 1. Setup Prerequisites
*   Configure AWS CLI on your system: `aws configure`.
*   Ensure Docker is running locally.

#### 2. Provision ECR & Push Backend Image
Deploying the registry first prevents ECS task startup timeouts during the main provisioning phase:

```bash
cd terraform
terraform init
# 1. Create the repository
terraform apply -target=aws_ecr_repository.backend
```
*Take note of the output `ecr_repository_url` (e.g. `<account_id>.dkr.ecr.us-east-1.amazonaws.com/archai-backend`).*

```bash
# 2. Login Docker to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account_id>.dkr.ecr.us-east-1.amazonaws.com

# 3. Build & Tag Docker Image
cd ..
docker build -t archai-backend ./backend
docker tag archai-backend:latest <account_id>.dkr.ecr.us-east-1.amazonaws.com/archai-backend:latest

# 4. Push Image
docker push <account_id>.dkr.ecr.us-east-1.amazonaws.com/archai-backend:latest
```

#### 3. Deploy Main Infrastructure
```bash
cd terraform
# Apply the remaining configuration (VPC, DB, ECS Service, Load Balancer, CloudFront)
terraform apply
```
*Note the output parameters:*
*   `cloudfront_domain_name`: Your public access URL.
*   `s3_bucket_name`: The S3 target bucket for frontend files.

#### 4. Build & Upload Frontend
```bash
cd ../frontend
npm install

# Force Vite to generate relative endpoints for CloudFront routing
# Windows (PowerShell):
$env:VITE_API_URL="/api"
npm run build

# Upload assets to S3
aws s3 sync dist/ s3://<s3_bucket_name> --delete
```

Go to your `cloudfront_domain_name` (e.g., `https://d12345abcdef.cloudfront.net`) to access your public platform!

---

## 🔑 Environment Variables Reference

### Backend Configuration
*   `DATABASE_URL`: Connection string for PostgreSQL (e.g. `postgresql://user:pass@host:5432/dbname`) or SQLite fallback.
*   `GROQ_API_KEY`: API authorization token for Groq Cloud Inference services.
*   `SECRET_KEY`: Random cryptographic string used for JWT authorization hashing.
*   `ALLOWED_ORIGINS`: Comma-separated list of origins permitted to access APIs (injected automatically in production with local developer and CloudFront domains).

### Frontend Configuration
*   `VITE_API_URL`: Base target endpoint for calls. Set to `/api` in production to enforce relative routing.

---

## 🧪 Testing

Run backend Python test discovers:
```bash
cd backend
python -m unittest discover -s tests
```
