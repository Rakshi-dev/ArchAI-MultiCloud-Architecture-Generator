import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\3c2d343c-039e-4df6-be13-b75691115427\.system_generated\logs"
transcript_full_path = os.path.join(log_dir, "transcript_full.jsonl")

replacements = []
with open(transcript_full_path, "r", encoding="utf-8") as f:
    for idx, line in enumerate(f):
        try:
            data = json.loads(line)
            if data.get("type") == "PLANNER_RESPONSE":
                tcs = data.get("tool_calls", [])
                for tc in tcs:
                    if tc.get("name") == "replace_file_content":
                        args = tc.get("args", {})
                        if "App.jsx" in args.get("TargetFile", ""):
                            replacements.append({
                                "step": data.get("step_index"),
                                "start": args.get("StartLine"),
                                "end": args.get("EndLine"),
                                "target": args.get("TargetContent"),
                                "replacement": args.get("ReplacementContent"),
                                "type": "replace"
                            })
                    elif tc.get("name") == "write_to_file":
                        args = tc.get("args", {})
                        if "App.jsx" in args.get("TargetFile", ""):
                            replacements.append({
                                "step": data.get("step_index"),
                                "content": args.get("CodeContent"),
                                "type": "write"
                            })
        except Exception as e:
            pass

print(f"Found {len(replacements)} operations on App.jsx:")
for r in replacements:
    if r["type"] == "write":
        print(f"Step {r['step']}: WRITE file (len={len(r['content'])})")
    else:
        print(f"Step {r['step']}: REPLACE lines {r['start']}-{r['end']} (target len={len(r['target'])}, replacement len={len(r['replacement'])})")
