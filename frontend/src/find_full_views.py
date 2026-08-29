import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
transcript_full_path = os.path.join(log_dir, "transcript_full.jsonl")

views = []
with open(transcript_full_path, "r", encoding="utf-8") as f:
    for idx, line in enumerate(f):
        try:
            data = json.loads(line)
            if data.get("type") == "VIEW_FILE":
                # Wait, does the view_file tool call specify App.jsx?
                # We can check the corresponding PLANNER_RESPONSE or check the output length.
                content = data.get("content", "")
                if "import React" in content and "export default App" in content:
                    views.append({
                        "step": data.get("step_index"),
                        "length": len(content),
                        "lines": len(content.splitlines())
                    })
        except Exception as e:
            pass

print(f"Found {len(views)} full file views:")
for v in views:
    print(f"Step {v['step']}: length={v['length']}, lines={v['lines']}")
