import requests
import uuid

# Unique email
email = f"user_{uuid.uuid4().hex[:6]}@test.com"
password = "Password123!"

register_url = "http://localhost:8000/api/auth/register"
login_url = "http://localhost:8000/api/auth/login"

try:
    # 1. Register
    r_reg = requests.post(register_url, json={"name": "Test User", "email": email, "password": password})
    print("Register Response Status:", r_reg.status_code)
    print("Register Response Content:", r_reg.text)
    
    # 2. Login
    r_login = requests.post(login_url, data={"username": email, "password": password})
    print("Login Response Status:", r_login.status_code)
    token = r_login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    
    # 3. Create Project
    create_url = "http://localhost:8000/api/projects"
    r_create = requests.post(create_url, json={"name": "Test Project", "description": "This is a test project with auth and database and AI features. Let us generate this architecture layout now."}, headers=headers)
    project_id = r_create.json()["id"]
    print("Project Created, ID:", project_id)
    
    # 4. Generate Design
    gen_url = f"http://localhost:8000/api/projects/{project_id}/generate"
    gen_payload = {
        "description": "This is a test project with auth and database and AI features. Let us generate this architecture layout now.",
        "expected_users": 50000,
        "availability": "High",
        "monthly_budget": 500,
        "region": "us-east-1",
        "compliance": [],
        "preferred_stack": "React + FastAPI"
    }
    r_gen = requests.post(gen_url, json=gen_payload, headers=headers)
    print("Generate Response Status:", r_gen.status_code)
    
    # 5. Refine Design
    refine_url = f"http://localhost:8000/api/projects/{project_id}/refine"
    refine_payload = {
        "message": "add s3 storage",
        "history": []
    }
    r_refine = requests.post(refine_url, json=refine_payload, headers=headers)
    print("Refine Response Status:", r_refine.status_code)
    print("Refine Response Content:", r_refine.text[:500])
except Exception as e:
    print("Error during test:", e)
