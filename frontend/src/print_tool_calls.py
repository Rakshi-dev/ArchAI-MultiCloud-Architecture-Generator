import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
transcript_full_path = os.path.join(log_dir, "transcript_full.jsonl")

with open(transcript_full_path, "r", encoding="utf-8") as f:
    for idx, line in enumerate(f):
        try:
            data = json.loads(line)
            if data.get("type") == "PLANNER_RESPONSE":
                tcs = data.get("tool_calls", [])
                for tc in tcs:
                    args = tc.get("arguments", {})
                    # Print any tool call that has TargetFile or AbsolutePath
                    path = args.get("TargetFile") or args.get("AbsolutePath") or args.get("SearchPath")
                    if path:
                        print(f"Step {data.get('step_index')}: tc={tc.get('name')}, path={path}")
        except Exception as e:
            pass
