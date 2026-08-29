import json
import os

log_dir = r"C:\Users\Dell\OneDrive\Desktop\ArchAi\frontend\src" # wait, target file is in the log folder
transcript_full_path = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs\transcript_full.jsonl"

with open(transcript_full_path, "r", encoding="utf-8") as f:
    for idx, line in enumerate(f):
        try:
            data = json.loads(line)
            if data.get("type") == "PLANNER_RESPONSE":
                tcs = data.get("tool_calls", [])
                for tc in tcs:
                    # Let's print the entire tc structure for step 4 or 2
                    print(f"Step {data.get('step_index')}: tc={tc}")
                    if data.get('step_index') > 10:
                        break
        except Exception as e:
            pass
        if idx > 20:
            break
