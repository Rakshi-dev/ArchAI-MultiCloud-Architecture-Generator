import requests
import uuid

# Unique email
email = f"user_{uuid.uuid4().hex[:6]}@test.com"
password = "Password123!"

register_url = "http://localhost:8000/api/auth/register"
login_url = "http://localhost:8000/api/auth/login"

try:
    # 1. Register
    requests.post(register_url, json={"name": "Test User", "email": email, "password": password})
    
    # 2. Login
    r_login = requests.post(login_url, data={"username": email, "password": password})
    token = r_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    
    # 3. Create Project
    create_url = "http://localhost:8000/api/projects"
    r_create = requests.post(create_url, json={"name": "Simple CRUD", "description": "A simple CRUD catalog app without any advanced features."}, headers=headers)
    project_id = r_create.json()["id"]
    
    # 4. Generate Design
    gen_url = f"http://localhost:8000/api/projects/{project_id}/generate"
    gen_payload = {
        "description": "A simple CRUD catalog app without any advanced features.",
        "expected_users": 1000,
        "availability": "Standard",
        "monthly_budget": 100,
        "region": "us-east-1",
        "compliance": [],
        "preferred_stack": "React + FastAPI"
    }
    requests.post(gen_url, json=gen_payload, headers=headers)
    
    # 5. Refine Design (Add S3 Storage)
    refine_url = f"http://localhost:8000/api/projects/{project_id}/refine"
    refine_payload = {
        "message": "add s3 storage",
        "history": []
    }
    r_refine = requests.post(refine_url, json=refine_payload, headers=headers)
    res_data = r_refine.json()
    
    print("Refine Response Status:", r_refine.status_code)
    print("AI Response:", res_data.get("ai_response"))
    
    nodes = res_data.get("design", {}).get("architecture", {}).get("nodes", [])
    node_ids = [n["id"] for n in nodes]
    print("Nodes in architecture:", node_ids)
    if "storage" in node_ids:
        print("[+] SUCCESS: Storage node was successfully added!")
    else:
        print("[-] FAILURE: Storage node was NOT added.")
        
except Exception as e:
    print("Error during test:", e)
