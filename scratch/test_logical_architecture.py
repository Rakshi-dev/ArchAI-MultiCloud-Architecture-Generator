import requests
import uuid

email = f"user_{uuid.uuid4().hex[:6]}@test.com"
password = "Password123!"

register_url = "http://localhost:8000/api/auth/register"
login_url = "http://localhost:8000/api/auth/login"

try:
    # 1. Register & Login
    requests.post(register_url, json={"name": "Test User", "email": email, "password": password})
    r_login = requests.post(login_url, data={"username": email, "password": password})
    token = r_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    
    # 2. Test dynamic prompts
    prompts = [
        ("Banking App", "A high-security banking ledger database app with cryptographic logs"),
        ("Netflix App", "A video streaming netflix app with massive file uploads and global CDN"),
        ("Generic App", "A basic e-commerce system with product catalogue and search indexing")
    ]
    
    for label, text in prompts:
        # Create Project
        r_create = requests.post("http://localhost:8000/api/projects", json={"name": label, "description": text}, headers=headers)
        project_id = r_create.json()["id"]
        
        # Generate Design
        gen_payload = {
            "description": text,
            "expected_users": 10000,
            "availability": "Standard",
            "monthly_budget": 500,
            "region": "us-east-1",
            "compliance": [],
            "preferred_stack": "React + FastAPI"
        }
        r_gen = requests.post(f"http://localhost:8000/api/projects/{project_id}/generate", json=gen_payload, headers=headers)
        design = r_gen.json()
        
        # Extract Logical Architecture Nodes
        logical_arch = design.get("logical_architecture", {})
        workflow = logical_arch.get("application_workflow", {})
        steps = workflow.get("steps", [])
        
        app_arch = design.get("application_architecture", {})
        nodes = app_arch.get("nodes", [])
        node_labels = [n["label"] for n in nodes]
        
        print(f"\n[*] Prompt Type: {label}")
        print(f"    Prompt: {text}")
        print(f"    Nodes Count: {len(nodes)}")
        print(f"    Nodes: {node_labels}")
        print(f"    Workflow Steps: {steps}")

except Exception as e:
    print("Error during test:", e)
