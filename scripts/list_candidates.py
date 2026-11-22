import json, re, io, sys, os

ROOT = r"D:\迁移数据\C盘数据\Desktop\LAA\AIGC\LAA化学app"
RAW = os.path.join(ROOT, "content", "raw")
OUT = os.path.join(ROOT, "content", "candidates")
os.makedirs(OUT, exist_ok=True)

def load(ch):
    p = os.path.join(RAW, f"ch{ch}.jsonl")
    rows = []
    with io.open(p, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows

for ch in (6, 8):
    rows = load(ch)
    cand = []
    for r in rows:
        t = r.get("plain") or ""
        if not t:
            continue
        if ("=" in t or "→" in t) and re.search(r"[A-Z][a-z]?", t):
            cand.append((r.get("i"), t))
    p = os.path.join(OUT, f"ch{ch}_equations.txt")
    with io.open(p, "w", encoding="utf-8") as f:
        for i, t in cand:
            f.write(f"{i}\t{t}\n")
    print(ch, "rows", len(rows), "candidates", len(cand), "->", p)
