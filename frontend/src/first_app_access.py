import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
transcript_full_path = os.path.join(log_dir, "transcript_full.jsonl")

# Let's search for the first time App.jsx was read/viewed/written in the transcript
with open(transcript_full_path, "r", encoding="utf-8") as f:
    for idx, line in enumerate(f):
        try:
            data = json.loads(line)
            content_str = str(data)
            if "App.jsx" in content_str:
                print(f"Step {data.get('step_index')}: type={data.get('type')}, keys={list(data.keys())}")
                if "tool_calls" in data:
                    for tc in data["tool_calls"]:
                        print("  tool call:", tc.get("name"), tc.get("args", {}).keys())
                # Let's print some details if it's a tool output
                if data.get("type") == "VIEW_FILE":
                    content = data.get("content", "")
                    print(f"  VIEW_FILE content length: {len(content)}")
                elif data.get("type") == "CODE_ACTION":
                    content = data.get("content", "")
                    print(f"  CODE_ACTION content length: {len(content)}")
                elif data.get("type") == "RUN_COMMAND":
                    content = data.get("content", "")
                    print(f"  RUN_COMMAND content length: {len(content)}")
        except Exception as e:
            pass
        if idx > 100:  # let's look at the first 100 lines
            break
