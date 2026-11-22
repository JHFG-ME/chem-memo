# -*- coding: utf-8 -*-
"""把 content/authored/*.json 转成 app/src/data/ext-*.ts（沿用现有 TS 卡片风格）。

用法：python scripts/authored_to_ts.py
每个 json 生成一个模块，导出 `extNCards` 与 `extNJudges`。
已存在的同答案/同句子会跳过（防止和现有人工卡重复）。
"""
import glob
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'app', 'src', 'data')
EXISTING = ['seed.ts', 'ch5more.ts', 'ch6.ts', 'ch8.ts']
ORDER = {'ch1': 1, 'ch2': 2, 'ch3': 3, 'ch4': 4, 'ch5': 5, 'ch6': 6,
         'ch7': 7, 'ch8': 8, 'ch9': 9, 'ch10': 10, 'ch11': 11, 'ch12': 12}


def q(s):
    """TS 单引号字符串安全转义。"""
    return "'" + str(s).replace('\\', '\\\\').replace("'", "\\'").replace('\n', ' ') + "'"


def norm(s):
    return re.sub(r'\s+', '', str(s))


def existing_ids():
    ids = set()
    for name in EXISTING:
        path = os.path.join(OUT, name)
        if not os.path.exists(path):
            continue
        for m in re.finditer(r"id:\s*'([^']+)'", open(path, encoding='utf-8').read()):
            ids.add(m.group(1))
    return ids


def existing_texts():
    seen = set()
    for name in EXISTING:
        path = os.path.join(OUT, name)
        if not os.path.exists(path):
            continue
        src = open(path, encoding='utf-8').read()
        for m in re.finditer(r"(answer|statement|question):\s*'((?:[^'\\]|\\.)*)'", src):
            seen.add(norm(m.group(2)))
    return seen


def main():
    seen = existing_texts()
    ids = existing_ids()
    total_e = total_j = 0
    for path in sorted(glob.glob(os.path.join(ROOT, 'content', 'authored', '*.json'))):
        key = os.path.splitext(os.path.basename(path))[0]
        tag = re.match(r'ch\d+', key)
        tag = tag.group(0) if tag else key
        order = ORDER.get(tag, 9)

        def ch_order(item):
            m = re.search(r'第(\d+)章', str(item.get('chapter', '')))
            return int(m.group(1)) if m else order
        data = json.load(open(path, encoding='utf-8-sig'))
        eqs = data.get('equations') or []
        judges = data.get('judges') or []

        e_lines, j_lines = [], []
        skipped = 0
        for e in eqs:
            k = norm(e.get('answer'))
            if k in seen:
                skipped += 1
                continue
            if e['id'] in ids:
                raise SystemExit('id 冲突: %s' % e['id'])
            ids.add(e['id'])
            seen.add(k)
            e_lines.append(
                "  { id: %s, type: 'equation', chapter: %s, module: %s, section: %s, page: %s, chapterOrder: %s,\n"
                "    question: %s,\n    answer: %s,\n    phenomenon: %s,\n    principle: %s,\n    pitfall: %s },"
                % (q(e['id']), q(e['chapter']), q(e['module']), q(e.get('section', '')),
                   int(e.get('page') or 0), ch_order(e), q(e['question']), q(e['answer']),
                   q(e.get('phenomenon', '')), q(e.get('principle', '')), q(e.get('pitfall', ''))))
        for j in judges:
            k = norm(j.get('statement'))
            if k in seen:
                skipped += 1
                continue
            if j['id'] in ids:
                raise SystemExit('id 冲突: %s' % j['id'])
            ids.add(j['id'])
            seen.add(k)
            j_lines.append(
                "  { id: %s, chapter: %s, module: %s, page: %s, chapterOrder: %s,\n"
                "    statement: %s,\n    answer: %s,\n    correction: %s,\n    why: %s },"
                % (q(j['id']), q(j['chapter']), q(j['module']), int(j.get('page') or 0), ch_order(j),
                   q(j['statement']), 'true' if j['answer'] else 'false',
                   q(j.get('correction', '')), q(j.get('why', ''))))

        camel = tag.replace('ch', 'ext')
        body = ["import type { Card, JudgeCard } from '../db/schema'", '']
        body.append('export const %sCards: Card[] = [' % camel)
        body.extend(e_lines or [])
        body.append(']')
        body.append('')
        body.append('export const %sJudges: JudgeCard[] = [' % camel)
        body.extend(j_lines or [])
        body.append(']')
        body.append('')
        target = os.path.join(OUT, 'ext-%s.ts' % tag)
        open(target, 'w', encoding='utf-8', newline='\n').write('\n'.join(body))
        total_e += len(e_lines)
        total_j += len(j_lines)
        print('%s -> %s 新增方程式 %d、判断 %d%s'
              % (key, os.path.basename(target), len(e_lines), len(j_lines),
                 ('，跳过重复 %d' % skipped) if skipped else ''))
    print('合计新增方程式 %d 条、判断 %d 条' % (total_e, total_j))


if __name__ == '__main__':
    main()
