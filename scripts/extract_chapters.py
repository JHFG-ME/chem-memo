# -*- coding: utf-8 -*-
"""把工作区里所有「讲解整理」docx 抽成纯文本，供人工/模型建卡。

输出 content/raw/ch{N}.txt
  - 段落逐行输出（保留 _{}/^{} 上下标标记）
  - 表格按行输出，单元格用 " | " 分隔
用法：python scripts/extract_chapters.py [章号 ...]
"""
import io
import os
import re
import sys

import docx
from docx.table import Table
from docx.text.paragraph import Paragraph

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def runs_to_marked(par):
    parts = []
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


def iter_block(parent):
    body = parent.element.body
    for child in body.iterchildren():
        tag = child.tag.split('}')[-1]
        if tag == 'p':
            yield Paragraph(child, parent)
        elif tag == 'tbl':
            yield Table(child, parent)


def cell_text(cell):
    return ' '.join(runs_to_marked(p) for p in cell.paragraphs if p.text.strip())


def find_docs():
    found = {}
    for name in os.listdir(ROOT):
        m = re.match(r'^第(\d+)章.*\.docx$', name)
        if m and '答案册' not in name:
            found[int(m.group(1))] = os.path.join(ROOT, name)
    return found


def convert(path, out_path):
    d = docx.Document(path)
    rows = 0
    with io.open(out_path, 'w', encoding='utf-8', newline='\n') as f:
        for block in iter_block(d):
            if isinstance(block, Paragraph):
                t = runs_to_marked(block).strip()
                if t:
                    f.write(t + '\n')
            else:
                f.write('\n<<TABLE>>\n')
                for row in block.rows:
                    cells = [cell_text(c).replace('\n', ' ') for c in row.cells]
                    f.write(' | '.join(cells) + '\n')
                    rows += 1
                f.write('<<END TABLE>>\n\n')
    return rows


def main():
    wanted = {int(x) for x in sys.argv[1:]} if len(sys.argv) > 1 else None
    raw_dir = os.path.join(ROOT, 'content', 'raw')
    os.makedirs(raw_dir, exist_ok=True)
    docs = find_docs()
    for n in sorted(docs):
        if wanted and n not in wanted:
            continue
        out = os.path.join(raw_dir, 'ch%d.txt' % n)
        trows = convert(docs[n], out)
        size = os.path.getsize(out)
        print('ch%-3d %7d bytes  table_rows=%-4d %s' % (n, size, trows, os.path.basename(docs[n])))
    missing = [n for n in range(1, 14) if n not in docs]
    print('缺 docx 的章：', missing)


if __name__ == '__main__':
    main()
