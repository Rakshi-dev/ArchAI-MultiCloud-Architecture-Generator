import sys
import traceback
import json
import datetime
from sqlalchemy import create_engine, desc
from sqlalchemy.orm import sessionmaker

# Add backend to path
sys.path.append("backend")

from app import models, schemas, ai_service, main

def run_debug():
    # Setup db session
    engine = create_engine("sqlite:///backend/archai.db")
    Session = sessionmaker(bind=engine)
    session = Session()

    try:
        # Get LAST architecture (most recently created)
        arch = session.query(models.Architecture).order_by(models.Architecture.project_id.desc()).first()
        if not arch:
            print("No architecture found in database to test.")
            return

        project_id = arch.project_id
        project = session.query(models.Project).filter(models.Project.id == project_id).first()
        req_db = session.query(models.Requirement).filter(models.Requirement.project_id == project_id).first()
        
        print(f"[+] Testing project_id: {project_id}, name: {project.name}")
        req_input = schemas.RequirementInput(**req_db.extracted_data)
        current_design = arch.data
        
        print("[+] Calling refine_system_design...")
        refinement_result = ai_service.refine_system_design(
            req_input, 
            current_design, 
            "add redis cache", 
            [],
            None
        )
        
        updated_design = refinement_result["design"]
        ai_response = refinement_result["ai_response"]
        
        print("[+] Replicating DB operations...")
        
        # Save updated design back to DB
        arch.data = updated_design
        
        # Sync database spec records
        session.query(models.ApiSpec).filter(models.ApiSpec.project_id == project_id).delete()
        for api in updated_design["apis"]:
            db_api = models.ApiSpec(
                project_id=project_id,
                endpoint=api["path"],
                method=api["method"],
                description=api["description"],
                auth=api["auth"]
            )
            session.add(db_api)
            
        # Sync cost
        session.query(models.CostEstimate).filter(models.CostEstimate.project_id == project_id).delete()
        cost = models.CostEstimate(
            project_id=project_id,
            monthly_cost=updated_design["cost"]["monthly_total"],
            yearly_cost=updated_design["cost"]["yearly_total"],
            details=updated_design["cost"]
        )
        session.add(cost)
        
        project.updated_at = datetime.datetime.utcnow()
        session.commit()
        print("[+] DB operations and commit successful!")
        
    except Exception as e:
        print("[-] Exception caught:")
        traceback.print_exc()
        session.rollback()
    finally:
        session.close()

if __name__ == "__main__":
    run_debug()
