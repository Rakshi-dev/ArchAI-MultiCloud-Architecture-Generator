import json
import os

log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\ecd7288c-018d-4b02-9c7e-a68e516dd5cb\.system_generated\logs"
transcript = os.path.join(log_dir, "transcript_full.jsonl")

app_content = ""

# Since we don't know the initial state before the conversation, maybe we can just use the current state and reverse the specific changes.
# Actually, the subagent modified it. Let's parse the subagent's transcript and reverse its multi_replace_file_content!

sub_log_dir = r"C:\Users\Dell\.gemini\antigravity\brain\9f4ff9d4-a8ad-45a0-ba69-3bb655868ae7\.system_generated\logs"
sub_transcript = os.path.join(sub_log_dir, "transcript_full.jsonl")

with open(r"c:\Users\Dell\OneDrive\Desktop\ArchAi\frontend\src\App.jsx", "r", encoding="utf-8") as f:
    current_app = f.read()

# I also made 2 multi_replace_file_content modifications in the main conversation after the subagent.
# Let's just find my 2 multi_replace_file_content changes in the main transcript and reverse them.
main_reverts = []
with open(transcript, "r", encoding="utf-8") as f:
    for line in f:
        data = json.loads(line)
        if data.get("step_index") > 2940 and data.get("type") == "PLANNER_RESPONSE":
            tcs = data.get("tool_calls", [])
            for tc in tcs:
                if tc.get("name") == "multi_replace_file_content":
                    args = tc.get("args", {})
                    if "App.jsx" in args.get("TargetFile", ""):
                        chunks = args.get("ReplacementChunks", [])
                        for chunk in chunks:
                            main_reverts.append((chunk["ReplacementContent"], chunk["TargetContent"]))

for repl, targ in reversed(main_reverts):
    current_app = current_app.replace(repl, targ)

sub_reverts = []
with open(sub_transcript, "r", encoding="utf-8") as f:
    for line in f:
        data = json.loads(line)
        if data.get("type") == "PLANNER_RESPONSE":
            tcs = data.get("tool_calls", [])
            for tc in tcs:
                if tc.get("name") == "multi_replace_file_content" or tc.get("name") == "replace_file_content":
                    args = tc.get("args", {})
                    if "App.jsx" in args.get("TargetFile", ""):
                        if tc.get("name") == "replace_file_content":
                            sub_reverts.append((args.get("ReplacementContent"), args.get("TargetContent")))
                        else:
                            chunks = args.get("ReplacementChunks", [])
                            for chunk in chunks:
                                sub_reverts.append((chunk["ReplacementContent"], chunk["TargetContent"]))

for repl, targ in reversed(sub_reverts):
    current_app = current_app.replace(repl, targ)

with open(r"c:\Users\Dell\OneDrive\Desktop\ArchAi\frontend\src\App.jsx", "w", encoding="utf-8") as f:
    f.write(current_app)

print("Restored App.jsx!")
