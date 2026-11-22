# -*- coding: utf-8 -*-
"""docx -> raw jsonl，保留 run 级上下标（vertAlign）。

用法：python scripts/extract_docx.py
输出：content/raw/ch{N}.jsonl

每条记录：
  {"i": 行号, "kind": "p", "text": "1s^{2}2s^{2}...", "plain": "1s22s2...", "style": "Normal"}
  {"i": 行号, "kind": "table", "rows": [[cell_text, ...], ...]}
"""
import io
import json
import os
import re
import sys

import docx
from docx.table import Table
from docx.text.paragraph import Paragraph

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def runs_to_marked(par):
    """把一个段落转成带 _{}/^{} 标记的文本，并合并同类相邻 run。"""
    parts = []  # (kind, text) kind in normal/sub/sup
    for r in par.runs:
        t = r.text
        if not t:
            continue
        kind = 'normal'
        if r.font.subscript:
            kind = 'sub'
        elif r.font.superscript:
            kind = 'sup'
        if parts and parts[-1][0] == kind:
            parts[-1] = (kind, parts[-1][1] + t)
        else:
            parts.append((kind, t))
    out = []
    for kind, t in parts:
        if kind == 'sub':
            out.append('_{%s}' % t)
        elif kind == 'sup':
            out.append('^{%s}' % t)
        else:
            out.append(t)
    return ''.join(out)


def plain_of(text):
    return text.replace('_{', '').replace('^{', '').replace('}', '')


def iter_block(parent):
    body = parent.element.body
    for child in body.iterchildren():
        tag = child.tag.split('}')[-1]
        if tag == 'p':
            yield Paragraph(child, parent)
        elif tag == 'tbl':
            yield Table(child, parent)


def cell_marked(cell):
    return '\n'.join(runs_to_marked(p) for p in cell.paragraphs if p.text.strip())


def convert(path, out_path):
    d = docx.Document(path)
    idx = 0
    with io.open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        for block in iter_block(d):
            if isinstance(block, Paragraph):
                marked = runs_to_marked(block)
                rec = {
                    'i': idx,
                    'kind': 'p',
                    'text': marked,
                    'plain': plain_of(marked),
                    'style': block.style.name if block.style is not None else '',
                    'bold': bool(block.runs and all(x.bold for x in block.runs if x.text.strip())),
                }
                if marked.strip() or rec['bold']:
                    f.write(json.dumps(rec, ensure_ascii=False) + '\n')
            else:
                rows = []
                for row in block.rows:
                    rows.append([cell_marked(c) for c in row.cells])
                rec = {'i': idx, 'kind': 'table', 'rows': rows}
                f.write(json.dumps(rec, ensure_ascii=False) + '\n')
            idx += 1
    print('OK %s -> %s' % (os.path.basename(path), os.path.relpath(out_path, ROOT)))


def main():
    raw_dir = os.path.join(ROOT, 'content', 'raw')
    os.makedirs(raw_dir, exist_ok=True)
    docs = [
        ('第1章 物质组成、分类和转化（讲解整理）.docx', 'ch1'),
        ('第5章 金属及其化合物（讲解整理）.docx', 'ch5'),
        ('第6章 非金属及其化合物（讲解整理）.docx', 'ch6'),
        ('第8章 物质结构与性质 元素周期律（讲解整理）.docx', 'ch8'),
    ]
    done = 0
    for name, key in docs:
        p = os.path.join(ROOT, name)
        if not os.path.exists(p):
            print('MISS %s' % name)
            continue
        convert(p, os.path.join(raw_dir, key + '.jsonl'))
        done += 1
    print('done %d files' % done)


if __name__ == '__main__':
    main()
