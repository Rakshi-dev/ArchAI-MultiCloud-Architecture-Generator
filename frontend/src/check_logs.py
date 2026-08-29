import os
log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
if os.path.exists(log_dir):
    print("Files in logs dir:", os.listdir(log_dir))
    for f in os.listdir(log_dir):
        p = os.path.join(log_dir, f)
        print(f"File: {f}, Size: {os.path.getsize(p)} bytes")
else:
    print("Logs dir does not exist:", log_dir)
