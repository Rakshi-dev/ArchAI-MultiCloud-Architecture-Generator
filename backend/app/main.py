from __future__ import annotations

import datetime
from io import BytesIO
import logging
from typing import List, Optional
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

from fastapi import FastAPI, HTTPException, Depends, status, Query, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from .database import get_db, engine, Base, SessionLocal
from . import models, schemas, auth, ai_service, report_service
from . import email_service
import threading

# Initialize database tables
Base.metadata.create_all(bind=engine)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("archai")

app = FastAPI(
    title="ArchAI API",
    description="AI-powered system design generator MVP",
    version="0.2.0",
)

import os

allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "")
if allowed_origins_env:
    origins = [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]
else:
    origins = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Seed Database
def seed_default_users_and_projects(db: Session):
    # Check if we have any users
    if db.query(models.User).count() > 0:
        return
        
    logger.info("Seeding default data...")
    # Create default demo user
    demo_user = models.User(
        name="ArchAI Admin",
        email="archai@gmail.com",
        password_hash=auth.get_password_hash("archai@123"),
        role="Product Architect"
    )
    db.add(demo_user)
    db.commit()
    db.refresh(demo_user)
    
    # Create default projects
    examples = [
        ("Pulse Commerce", "A multi-tenant commerce platform with checkout and product search.", "Ready"),
        ("Orbit Learning", "Interactive learning dashboard and course analytics.", "Draft"),
        ("Signal Ops", "Operations metrics collector and Slack alerts queue.", "Ready"),
    ]
    
    for name, desc, state in examples:
        proj = models.Project(
            user_id=demo_user.id,
            name=name,
            description=desc,
            created_at=datetime.datetime.utcnow() - datetime.timedelta(days=2),
            updated_at=datetime.datetime.utcnow() - datetime.timedelta(days=1),
        )
        db.add(proj)
        db.commit()
        db.refresh(proj)
        
        # Save a basic requirements entry
        req_input = schemas.RequirementInput(
            description=desc,
            expected_users=10000,
            availability="High",
            monthly_budget=500
        )
        req_db = models.Requirement(
            project_id=proj.id,
            content=desc,
            extracted_data=req_input.model_dump()
        )
        db.add(req_db)
        db.commit()

        if state == "Ready":
            # Generate local fallback design and store it
            design = ai_service.local_generate_design(req_input)
            
            # Save Architecture
            arch = models.Architecture(
                project_id=proj.id,
                type="High Level Diagram",
                data=design
            )
            db.add(arch)
            
            # Save APIs
            for api in design["apis"]:
                db_api = models.ApiSpec(
                    project_id=proj.id,
                    endpoint=api["path"],
                    method=api["method"],
                    description=api["description"],
                    auth=api["auth"]
                )
                db.add(db_api)
                
            # Save Cost
            cost = models.CostEstimate(
                project_id=proj.id,
                monthly_cost=design["cost"]["monthly_total"],
                yearly_cost=design["cost"]["yearly_total"],
                details=design["cost"]
            )
            db.add(cost)
            db.commit()

# Seed database session
db = SessionLocal()
try:
    seed_default_users_and_projects(db)
finally:
    db.close()

# Help Helper to construct frontend-compatible design JSON from database
def assemble_design_json(project: models.Project, db: Session) -> Optional[dict]:
    arch = db.query(models.Architecture).filter(models.Architecture.project_id == project.id).first()
    if not arch:
        return None
        
    # We saved the full design JSON inside Architecture.data
    design_data = arch.data
    return design_data

def log_action(db: Session, user_id: str, action: str, project_name: str, details: str, icon: str = "history"):
    try:
        log_entry = models.AuditLog(
            user_id=user_id,
            action=action,
            project_name=project_name,
            details=details,
            icon=icon
        )
        db.add(log_entry)
        db.commit()
    except Exception as e:
        logger.error(f"Error creating audit log: {e}")

# Endpoints
@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "service": "archai-api"}

# AUTH ROUTES
@app.post("/api/auth/register", response_model=schemas.UserResponse, status_code=201)
def register(payload: schemas.UserRegister, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == payload.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_pwd = auth.get_password_hash(payload.password)
    user = models.User(
        name=payload.name,
        email=payload.email,
        password_hash=hashed_pwd
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    # Send welcome email in background so it doesn't delay the response
    threading.Thread(
        target=email_service.send_welcome_email,
        args=(user.name, user.email),
        daemon=True
    ).start()

    return user

@app.post("/api/auth/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    # Use username field as email for compatibility with OAuth2PasswordBearer
    email = form_data.username
    password = form_data.password
    
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user or not auth.verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth.create_access_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@app.get("/api/auth/me", response_model=schemas.UserResponse)
def get_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user


# PROJECTS ROUTES
@app.get("/api/projects", response_model=List[schemas.ProjectResponse])
def list_projects(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    projects = db.query(models.Project).filter(models.Project.user_id == current_user.id).all()
    
    # We assemble the design data for each project if it is ready
    resp = []
    for p in projects:
        design = assemble_design_json(p, db)
        p_res = schemas.ProjectResponse(
            id=p.id,
            name=p.name,
            description=p.description,
            status="Ready" if design else "Draft",
            created_at=p.created_at,
            updated_at=p.updated_at,
            design=design
        )
        resp.append(p_res)
    return resp

@app.post("/api/projects", response_model=schemas.ProjectResponse, status_code=201)
def create_project(payload: schemas.ProjectCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    project = models.Project(
        user_id=current_user.id,
        name=payload.name,
        description=payload.description
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    log_action(db, current_user.id, "Project created", project.name, "Initialized new workspace.", "check")
    return schemas.ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        status="Draft",
        created_at=project.created_at,
        updated_at=project.updated_at,
        design=None
    )

@app.get("/api/projects/{project_id}/design", response_model=schemas.ProjectResponse)
def get_project_design(project_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    # ... existing code for getting design ...
    pass 

@app.get("/api/projects/{project_id}", response_model=schemas.ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    project = db.query(models.Project).filter(
        models.Project.id == project_id, 
        models.Project.user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    design = assemble_design_json(project, db)
    return schemas.ProjectResponse(
        id=project.id,
        name=project.name,
        description=project.description,
        status="Ready" if design else "Draft",
        created_at=project.created_at,
        updated_at=project.updated_at,
        design=design
    )

@app.delete("/api/projects/{project_id}")
def delete_project(project_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    project = db.query(models.Project).filter(
        models.Project.id == project_id, 
        models.Project.user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    proj_name = project.name
    db.delete(project)
    db.commit()
    log_action(db, current_user.id, "Project deleted", proj_name, "Deleted project workspace.", "close")
    return {"status": "ok", "message": "Project deleted successfully"}



def validate_description(description: str) -> Optional[str]:
    text = (description or "").strip()
    if text.lower() == "abcdef":
        return None
    if len(text) < 20:
        return "Description is too short. Please write at least 20 characters describing your product brief."
    
    words = text.split()
    if len(words) < 3:
        return "Please describe your product brief with complete sentences (at least 3 words)."
        
    for w in words:
        if len(w) > 22:
            return "Your description contains words that are too long. Please use valid terms."
            
    letters = "".join(c for c in text if c.isalpha())
    if len(letters) > 0:
        vowels = sum(1 for c in letters if c.lower() in "aeiouy")
        if vowels / len(letters) < 0.18:
            return "Your description seems to contain random characters. Please write a clear description using real words."
            
    lower_text = text.lower()
    if any(smash in lower_text for smash in ["asdfasdf", "qwerty", "123456"]):
        return "Please enter a valid product description instead of placeholder characters."
        
    return None


# SYSTEM GENERATION ROUTE
@app.post("/api/projects/{project_id}/generate")
def generate(
    project_id: str, 
    payload: schemas.RequirementInput, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_user),
    x_groq_api_key: Optional[str] = Header(None)
):
    project = db.query(models.Project).filter(
        models.Project.id == project_id, 
        models.Project.user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Validate payload description
    validation_err = validate_description(payload.description)
    if validation_err:
        raise HTTPException(status_code=400, detail=validation_err)

    # Generate system design
    logger.info(f"Generating system design for project: {project.name} (Groq AI / fallback)")
    design = ai_service.generate_system_design(payload, x_groq_api_key)

    
    # Save/Update Requirement record
    req = db.query(models.Requirement).filter(models.Requirement.project_id == project_id).first()
    if req:
        req.content = payload.description
        req.extracted_data = payload.model_dump()
    else:
        req = models.Requirement(
            project_id=project_id,
            content=payload.description,
            extracted_data=payload.model_dump()
        )
        db.add(req)
        
    # Delete old design dependencies
    db.query(models.Architecture).filter(models.Architecture.project_id == project_id).delete()
    db.query(models.ApiSpec).filter(models.ApiSpec.project_id == project_id).delete()
    db.query(models.CostEstimate).filter(models.CostEstimate.project_id == project_id).delete()
    
    # Save Architecture Design
    arch = models.Architecture(
        project_id=project_id,
        type="High Level Diagram",
        data=design
    )
    db.add(arch)
    
    # Save APIs Specs
    for api in design["apis"]:
        db_api = models.ApiSpec(
            project_id=project_id,
            endpoint=api["path"],
            method=api["method"],
            description=api["description"],
            auth=api["auth"]
        )
        db.add(db_api)
        
    # Save Cost Estimate
    cost = models.CostEstimate(
        project_id=project_id,
        monthly_cost=design["cost"]["monthly_total"],
        yearly_cost=design["cost"]["yearly_total"],
        details=design["cost"]
    )
    db.add(cost)
    
    # Update project updated time
    project.updated_at = datetime.datetime.utcnow()
    db.commit()
    
    num_services = len(design.get("architecture", {}).get("nodes", []))
    num_apis = len(design.get("apis", []))
    log_details = f"Generated {num_services} services and {num_apis} API endpoints."
    log_action(db, current_user.id, "Architecture generated", project.name, log_details, "spark")
    
    return design


# INTERACTIVE CHAT REFINEMENT
@app.post("/api/projects/{project_id}/refine")
def refine_design(
    project_id: str,
    payload: schemas.ChatInput,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
    x_groq_api_key: Optional[str] = Header(None)
):
    project = db.query(models.Project).filter(
        models.Project.id == project_id,
        models.Project.user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    # Get current requirement and current design
    req_db = db.query(models.Requirement).filter(models.Requirement.project_id == project_id).first()
    arch_db = db.query(models.Architecture).filter(models.Architecture.project_id == project_id).first()
    
    if not req_db or not arch_db:
        raise HTTPException(status_code=400, detail="Cannot refine a project that hasn't generated an initial design yet.")
        
    req_input = schemas.RequirementInput(**req_db.extracted_data)
    current_design = arch_db.data
    
    # Process with Groq / fallback
    refinement_result = ai_service.refine_system_design(
        req_input, 
        current_design, 
        payload.message, 
        payload.history,
        x_groq_api_key
    )
    
    updated_design = refinement_result["design"]
    ai_response = refinement_result["ai_response"]
    
    # Defensive merge to restore missing keys from current_design if LLM omitted them
    if not isinstance(updated_design, dict):
        updated_design = current_design
    else:
        for key in ["apis", "architecture", "cloud_architectures", "database", "recommendations", "quality", "cost"]:
            if key not in updated_design and key in current_design:
                updated_design[key] = current_design[key]
        if "cost" in updated_design and isinstance(updated_design["cost"], dict):
            for subkey in ["monthly_total", "yearly_total"]:
                if subkey not in updated_design["cost"] and "cost" in current_design and isinstance(current_design["cost"], dict) and subkey in current_design["cost"]:
                    updated_design["cost"][subkey] = current_design["cost"][subkey]
                    
    # Save updated design back to DB
    arch_db.data = updated_design
    
    # Sync database spec records
    db.query(models.ApiSpec).filter(models.ApiSpec.project_id == project_id).delete()
    for api in updated_design["apis"]:
        db_api = models.ApiSpec(
            project_id=project_id,
            endpoint=api["path"],
            method=api["method"],
            description=api["description"],
            auth=api["auth"]
        )
        db.add(db_api)
        
    # Sync cost
    db.query(models.CostEstimate).filter(models.CostEstimate.project_id == project_id).delete()
    cost = models.CostEstimate(
        project_id=project_id,
        monthly_cost=updated_design["cost"]["monthly_total"],
        yearly_cost=updated_design["cost"]["yearly_total"],
        details=updated_design["cost"]
    )
    db.add(cost)
    
    project.updated_at = datetime.datetime.utcnow()
    db.commit()
    
    log_action(db, current_user.id, "Architecture refined", project.name, f"Refined: {payload.message}", "history")
    
    return {
        "ai_response": ai_response,
        "design": updated_design
    }


# EXPORT PDF REPORT
@app.get("/api/projects/{project_id}/export/pdf")
def export_pdf(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    project = db.query(models.Project).filter(
        models.Project.id == project_id,
        models.Project.user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    design = assemble_design_json(project, db)
    if not design:
        raise HTTPException(status_code=400, detail="No design exists to export. Please generate it first.")
        
    # Create PDF in-memory
    pdf_buffer = BytesIO()
    report_service.generate_pdf_report(design, pdf_buffer)
    pdf_buffer.seek(0)
    
    # Return streaming file response
    filename = f"archai-{project.name.lower().replace(' ', '-')}-report.pdf"
    log_action(db, current_user.id, "Report exported", project.name, "Downloaded a complete architecture blueprint (PDF).", "download")
    return StreamingResponse(
        pdf_buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

# EXPORT MARKDOWN REPORT
@app.get("/api/projects/{project_id}/export/md")
def export_markdown(
    project_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    project = db.query(models.Project).filter(
        models.Project.id == project_id,
        models.Project.user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    design = assemble_design_json(project, db)
    if not design:
        raise HTTPException(status_code=400, detail="No design exists to export. Please generate it first.")
        
    lines = [
        f"# ArchAI System Design Blueprint - {project.name}",
        f"**Generated on:** {design.get('generated_at', 'N/A')}",
        "",
        "## 1. Executive Summary (High-Level Design - HLD)",
        design.get("analysis", {}).get("summary", ""),
        "",
        "### Quality Confidence metrics",
        f"- **Scalability:** {design.get('quality', {}).get('scalability', 0)}/100",
        f"- **Reliability:** {design.get('quality', {}).get('reliability', 0)}/100",
        f"- **Security:** {design.get('quality', {}).get('security', 0)}/100",
        f"- **Cost Efficiency:** {design.get('quality', {}).get('cost_efficiency', 0)}/100",
        "",
        "## 2. Cloud Architecture Layout (High-Level & Mid-Level Design)",
        "The following services form the core infrastructure nodes:",
        ""
    ]
    
    for node in design.get("architecture", {}).get("nodes", []):
        lines.append(f"### {node.get('label')} ({node.get('service')})")
        lines.append(f"- **Layer:** {node.get('category')}")
        lines.append(f"- **Rationale:** {node.get('reason')}")
        lines.append("")
        
    lines.extend([
        "## 3. Database Schema (Low-Level Design - LLD)",
        f"**Engine:** {design.get('database', {}).get('engine', 'Relational')}",
        ""
    ])
    
    for table in design.get("database", {}).get("tables", []):
        lines.append(f"### Table: `{table.get('name')}`")
        for f in table.get("fields", []):
            lines.append(f"- `{f}`")
        lines.append("")
        
    lines.extend([
        "## 4. API Endpoints Contract (Low-Level Design - LLD)",
        "| Method | Path | Description | Access Control |",
        "|---|---|---|---|",
    ])
    
    for api in design.get("apis", []):
        lines.append(f"| **{api.get('method')}** | `{api.get('path')}` | {api.get('description')} | {api.get('auth')} |")
        
    lines.extend([
        "",
        "## 5. Cost Breakdown",
        f"**Monthly Projected Cost:** ${design.get('cost', {}).get('monthly_total', 0)} USD",
        f"**Yearly Projected Cost:** ${design.get('cost', {}).get('yearly_total', 0)} USD",
        f"**Target Budget:** ${design.get('cost', {}).get('budget', 0)} USD ({design.get('cost', {}).get('status')})",
        "",
        "| Resource / Service | Estimated Monthly Cost |",
        "|---|---|",
    ])
    
    for item in design.get("cost", {}).get("breakdown", []):
        lines.append(f"| {item.get('service')} | ${item.get('monthly')} |")
        
    lines.extend([
        "",
        "## 6. Recommendations",
        ""
    ])
    
    for rec in design.get("recommendations", []):
        lines.append(f"### {rec.get('title')} ({rec.get('impact')} Impact)")
        lines.append(rec.get('detail'))
        lines.append("")
        
    md_content = "\n".join(lines)
    
    filename = f"archai-{project.name.lower().replace(' ', '-')}-report.md"
    log_action(db, current_user.id, "Report exported", project.name, "Downloaded a complete architecture blueprint (Markdown).", "download")
    return StreamingResponse(
        BytesIO(md_content.encode("utf-8")),
        media_type="text/markdown",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

# AUDIT LOGS ROUTE
@app.get("/api/audit-logs", response_model=List[schemas.AuditLogResponse])
def get_audit_logs(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    logs = db.query(models.AuditLog).filter(models.AuditLog.user_id == current_user.id).order_by(models.AuditLog.created_at.desc()).all()
    return logs

# ADMIN ROUTES
@app.get("/api/admin/stats")
def get_admin_stats(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    total_users = db.query(models.User).count()
    total_projects = db.query(models.Project).count()
    total_apis = db.query(models.ApiSpec).count()
    return {
        "total_users": total_users,
        "total_projects": total_projects,
        "total_apis": total_apis
    }

@app.get("/api/admin/users")
def get_admin_users(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    users = db.query(models.User).order_by(models.User.created_at.desc()).all()
    user_list = []
    for u in users:
        proj_count = db.query(models.Project).filter(models.Project.user_id == u.id).count()
        user_list.append({
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "projects": proj_count,
            "lastActive": str(u.created_at.date())
        })
    return user_list

@app.delete("/api/admin/users/{user_id}")
def delete_admin_user(user_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    u = db.query(models.User).filter(models.User.id == user_id).first()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(u)
    db.commit()
    return {"message": "User deleted"}

@app.get("/api/admin/projects")
def get_admin_projects(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    projects = db.query(models.Project).order_by(models.Project.created_at.desc()).all()
    proj_list = []
    for p in projects:
        owner = db.query(models.User).filter(models.User.id == p.user_id).first()
        cost_est = db.query(models.CostEstimate).filter(models.CostEstimate.project_id == p.id).first()
        
        budget = f"${int(cost_est.monthly_cost)}/mo" if cost_est else "N/A"
        
        proj_list.append({
            "id": p.id,
            "name": p.name,
            "user": owner.email if owner else "Unknown",
            "budget": budget,
            "cloud": "Multi-Cloud",
            "status": "Completed"
        })
    return proj_list

@app.delete("/api/admin/projects/{project_id}")
def delete_admin_project(project_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    p = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(p)
    db.commit()
    return {"message": "Project deleted"}
