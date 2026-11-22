# -*- coding: utf-8 -*-
"""从章节纯文本里抓「反应候选行」，输出紧凑清单，供建卡用。

判据：同一行里出现 等号/箭头/可逆号，且至少出现一个化学式样 token。
用法：python scripts/list_reactions.py 3 4
输出：content/candidates/ch{N}_rx.txt（每行 "<序号>\t<原文>"）
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

EQS = ('=', '→', '⇌', '⟶', '＝')
FORMULA = re.compile(r'[A-Z][a-z]?\d*|\(|\)|\[|\]')
CJK = re.compile(r'[\u4e00-\u9fff]')


def has_reaction(line):
    if not any(e in line for e in EQS):
        return False
    # 排除纯文字说明里的箭头（如「→ 见下页」）
    if len(re.findall(r'[A-Za-z]', line)) < 2:
        return False
    return True


def main():
    nums = [int(x) for x in sys.argv[1:]] or [3, 4]
    cand_dir = os.path.join(ROOT, 'content', 'candidates')
    os.makedirs(cand_dir, exist_ok=True)
    for n in nums:
        src = os.path.join(ROOT, 'content', 'raw', 'ch%d.txt' % n)
        if not os.path.exists(src):
            print('MISS ch%d' % n)
            continue
        lines = open(src, encoding='utf-8').read().split('\n')
        out = []
        seen = set()
        for ln in lines:
            s = ln.strip()
            if not s or s.startswith('<<') or not has_reaction(s):
                continue
            key = re.sub(r'\s+', '', s)
            if key in seen:
                continue
            seen.add(key)
            out.append(s)
        dst = os.path.join(cand_dir, 'ch%d_rx.txt' % n)
        with open(dst, 'w', encoding='utf-8', newline='\n') as f:
            for i, s in enumerate(out, 1):
                f.write('%d\t%s\n' % (i, s))
        print('ch%d 候选 %d 条 -> %s' % (n, len(out), os.path.relpath(dst, ROOT)))


if __name__ == '__main__':
    main()
