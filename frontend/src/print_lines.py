import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
transcript_full_path = os.path.join(log_dir, "transcript_full.jsonl")

with open(transcript_full_path, "r", encoding="utf-8") as f:
    for i in range(5):
        line = f.readline()
        if not line:
            break
        print(f"Line {i}:")
        try:
            data = json.loads(line)
            # Print keys and some fields
            for k in ["step_index", "source", "type", "status", "created_at"]:
                print(f"  {k}: {data.get(k)}")
            # print tool calls if present
            if "tool_calls" in data:
                print("  tool_calls:", [tc.get("name") for tc in data["tool_calls"]])
        except Exception as e:
            print("  Error:", e)
