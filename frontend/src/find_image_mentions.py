import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
transcript_full_path = os.path.join(log_dir, "transcript_full.jsonl")

# Let's search the transcript for the image name
with open(transcript_full_path, "r", encoding="utf-8") as f:
    for line in f:
        try:
            data = json.loads(line)
            step = data.get("step_index")
            content_str = str(data)
            if "media__1782718117066" in content_str:
                print(f"Step {step}: type={data.get('type')}, source={data.get('source')}")
                if data.get("type") == "USER_INPUT":
                    print("  User Input:", repr(data.get("content")[:300]))
                elif data.get("type") == "PLANNER_RESPONSE":
                    print("  Model response tool calls:")
                    tcs = data.get("tool_calls", [])
                    for tc in tcs:
                        print("    ", tc.get("name"), list(tc.get("args", {}).keys()))
        except Exception as e:
            pass
