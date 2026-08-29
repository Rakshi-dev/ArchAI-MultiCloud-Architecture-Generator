import urllib.request
import urllib.parse
import json
import sys

base_url = "http://localhost:8000/api"

def print_fl(msg):
    print(msg)
    sys.stdout.flush()

def test_flow():
    # 1. Login
    login_url = f"{base_url}/auth/login"
    data = urllib.parse.urlencode({
        "username": "alex@archai.io",
        "password": "password123"
    }).encode("utf-8")
    
    req = urllib.request.Request(login_url, data=data, method="POST")
    try:
        print_fl("[*] Attempting login...")
        with urllib.request.urlopen(req, timeout=10) as res:
            res_data = json.loads(res.read().decode())
            token = res_data["access_token"]
            print_fl("[+] Login successful.")
    except Exception as e:
        print_fl(f"[-] Login failed: {e}")
        return

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }

    # 2. Create Project
    create_url = f"{base_url}/projects"
    project_payload = json.dumps({
        "name": "Full Audit Test Project",
        "description": "Project for checking all audit actions."
    }).encode("utf-8")
    
    req = urllib.request.Request(create_url, data=project_payload, headers=headers, method="POST")
    try:
        print_fl("[*] Creating project...")
        with urllib.request.urlopen(req, timeout=10) as res:
            proj = json.loads(res.read().decode())
            project_id = proj["id"]
            print_fl(f"[+] Project created (ID: {project_id})")
    except Exception as e:
        print_fl(f"[-] Project creation failed: {e}")
        return

    # 3. Generate Design
    generate_url = f"{base_url}/projects/{project_id}/generate"
    gen_payload = json.dumps({
        "description": "A secure banking app with transactions and high level audit trail ledger database.",
        "expected_users": 10000,
        "availability": "High",
        "monthly_budget": 500,
        "region": "us-east-1",
        "compliance": ["SOC2"],
        "preferred_stack": "React + FastAPI"
    }).encode("utf-8")
    
    req = urllib.request.Request(generate_url, data=gen_payload, headers=headers, method="POST")
    try:
        print_fl("[*] Generating design (can take 10-30s)...")
        with urllib.request.urlopen(req, timeout=60) as res:
            json.loads(res.read().decode())
            print_fl(f"[+] Design generated.")
    except Exception as e:
        print_fl(f"[-] Design generation failed: {e}")
        return

    # 4. Refine Design
    refine_url = f"{base_url}/projects/{project_id}/refine"
    refine_payload = json.dumps({
        "message": "Replace PostgreSQL with DynamoDB",
        "history": []
    }).encode("utf-8")
    
    req = urllib.request.Request(refine_url, data=refine_payload, headers=headers, method="POST")
    try:
        print_fl("[*] Refining design...")
        with urllib.request.urlopen(req, timeout=60) as res:
            json.loads(res.read().decode())
            print_fl(f"[+] Design refined.")
    except Exception as e:
        print_fl(f"[-] Design refinement failed: {e}")
        return

    # 5. Export PDF
    pdf_url = f"{base_url}/projects/{project_id}/export/pdf"
    req = urllib.request.Request(pdf_url, headers=headers, method="GET")
    try:
        print_fl("[*] Exporting PDF...")
        with urllib.request.urlopen(req, timeout=10) as res:
            res.read()
            print_fl(f"[+] Report PDF exported.")
    except Exception as e:
        print_fl(f"[-] PDF export failed: {e}")
        return

    # 6. Export MD
    md_url = f"{base_url}/projects/{project_id}/export/md"
    req = urllib.request.Request(md_url, headers=headers, method="GET")
    try:
        print_fl("[*] Exporting Markdown...")
        with urllib.request.urlopen(req, timeout=10) as res:
            res.read()
            print_fl(f"[+] Report Markdown exported.")
    except Exception as e:
        print_fl(f"[-] Markdown export failed: {e}")
        return

    # 7. Delete Project
    delete_url = f"{base_url}/projects/{project_id}"
    req = urllib.request.Request(delete_url, headers=headers, method="DELETE")
    try:
        print_fl("[*] Deleting project...")
        with urllib.request.urlopen(req, timeout=10) as res:
            json.loads(res.read().decode())
            print_fl(f"[+] Project deleted.")
    except Exception as e:
        print_fl(f"[-] Project deletion failed: {e}")
        return

    # 8. Fetch Audit Logs
    logs_url = f"{base_url}/audit-logs"
    req = urllib.request.Request(logs_url, headers=headers, method="GET")
    try:
        print_fl("[*] Fetching audit logs...")
        with urllib.request.urlopen(req, timeout=10) as res:
            logs = json.loads(res.read().decode())
            print_fl("\n[+] Audit logs fetched:")
            for log in logs:
                print_fl(f"  - [{log['created_at']}] {log['project_name']} | {log['action']} | {log['details']}")
    except Exception as e:
        print_fl(f"[-] Fetching audit logs failed: {e}")
        return

if __name__ == "__main__":
    test_flow()
