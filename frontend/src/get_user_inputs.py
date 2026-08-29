import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
transcript_full_path = os.path.join(log_dir, "transcript_full.jsonl")

with open(transcript_full_path, "r", encoding="utf-8") as f:
    for line in f:
        try:
            data = json.loads(line)
            step = data.get("step_index")
            if step >= 585 and data.get("type") == "USER_INPUT":
                print(f"Step {step}: user_input={data.get('content')}")
        except Exception as e:
            pass
