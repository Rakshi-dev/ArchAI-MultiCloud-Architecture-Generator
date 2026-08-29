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
    r_create = requests.post(create_url, json={"name": "Knowledge test", "description": "A secure banking system for ledger accounts."}, headers=headers)
    project_id = r_create.json()["id"]
    
    # 4. Generate Design
    gen_url = f"http://localhost:8000/api/projects/{project_id}/generate"
    gen_payload = {
        "description": "A secure banking system for ledger accounts.",
        "expected_users": 10000,
        "availability": "High",
        "monthly_budget": 500,
        "region": "us-east-1",
        "compliance": [],
        "preferred_stack": "React + FastAPI"
    }
    requests.post(gen_url, json=gen_payload, headers=headers)
    
    # 5. Test Queries
    refine_url = f"http://localhost:8000/api/projects/{project_id}/refine"
    
    queries = [
        "what is the use of business module in the given architecture",
        "what is docker",
        "explain shared services and monitoring"
    ]
    
    for q in queries:
        print(f"\n[*] Query: '{q}'")
        refine_payload = {
            "message": q,
            "history": []
        }
        r_refine = requests.post(refine_url, json=refine_payload, headers=headers)
        res_data = r_refine.json()
        print("Response status:", r_refine.status_code)
        print("AI Response:")
        print(res_data.get("ai_response"))
        
except Exception as e:
    print("Error during test:", e)
