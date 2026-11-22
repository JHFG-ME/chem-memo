# -*- coding: utf-8 -*-
"""化学方程式配平 / 电荷配平校验（支持 _{}/^{} 标记与箭头条件）。

输入 JSON：[{"id": "ch3-u1", "eq": "H^{+} + OH^{-} = H_{2}O"}, ...]
用法：python scripts/check_balance.py content/candidates/eq_ch3.json
退出码 1 = 有不平衡项。
"""
import json
import re
import sys

ELEMENTS = set("""
H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu
Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba
La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi
Po At Rn Fr Ra Ac Th Pa U
""".split())

SUP = re.compile(r'\^\{([^{}]*)\}')
SUB = re.compile(r'_\{([^{}]*)\}')
ARROW = re.compile(r'—[^—→]*→|—+→|→|⇌|⟶|<=>')
NOISE = set('↑↓ ')


def norm(eq):
    s = eq.strip()
    s = s.replace('−', '-').replace('－', '-').replace('＝', '=').replace('＋', '+')
    s = ARROW.sub('=', s)
    for ch in NOISE:
        s = s.replace(ch, '')
    s = re.sub(r'\((s|l|g|aq)\)', '', s)
    return s


def split_side(side):
    """按顶层 + 拆物种；^{...} 里的 + 不算分隔符。"""
    parts = []
    depth = 0
    curly = 0
    cur = ''
    for i, ch in enumerate(side):
        if ch == '^' and i + 1 < len(side) and side[i + 1] == '{':
            curly += 1
        elif ch == '}' and curly:
            curly -= 1
        elif ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == '+' and depth == 0 and curly == 0:
            parts.append(cur)
            cur = ''
        else:
            cur += ch
    parts.append(cur)
    return [p.strip() for p in parts if p.strip()]


def parse_species(tok):
    tok = tok.strip()
    # 系数
    m = re.match(r'^(\d+(?:/\d+)?)(?=[A-Z(\[A-Za-z])', tok)
    coef = 1.0
    if m:
        raw = m.group(1)
        coef = eval(raw) if '/' in raw else float(raw)
        tok = tok[m.end():]
    # 电荷：^{...}
    charge = 0
    sups = SUP.findall(tok)
    for s in sups:
        s = s.strip()
        if not s:
            continue
        sign = 1 if s.endswith('+') else -1 if s.endswith('-') else 0
        num = s[:-1].strip() if sign else s
        if sign == 0:
            raise ValueError('看不懂的上标 %r' % s)
        charge += sign * (int(num) if num else 1)
    tok = SUP.sub('', tok)
    # 下标：_{数字} -> 数字；非数字视为无法校验
    def sub_repl(m2):
        v = m2.group(1).strip()
        if v.isdigit():
            return v
        raise ValueError('非数字下标 %r（物种 %r）' % (v, tok))

    body = SUB.sub(sub_repl, tok)
    if not body.strip():
        raise ValueError('空物种')
    # 裸电荷（有些数据写成 SO4 2- 或 Cl-）
    m = re.search(r'(?<=[A-Za-z\)\]])(\d*)([+-])$', body)
    if m:
        num, sign = m.group(1), m.group(2)
        charge += (1 if sign == '+' else -1) * (int(num) if num else 1)
        body = body[:m.start()]

    counts = {}
    i, n = 0, len(body)
    stack = [counts]
    while i < n:
        ch = body[i]
        if ch in '([':
            stack.append({})
            i += 1
        elif ch in ')]':
            grp = stack.pop()
            i += 1
            num = ''
            while i < n and body[i].isdigit():
                num += body[i]
                i += 1
            mult = int(num) if num else 1
            for k, v in grp.items():
                stack[-1][k] = stack[-1].get(k, 0) + v * mult
        elif ch.isupper():
            sym = ch
            i += 1
            while i < n and body[i].islower():
                sym += body[i]
                i += 1
            if sym not in ELEMENTS:
                raise ValueError('未知元素 %r（物种 %r）' % (sym, tok))
            num = ''
            while i < n and body[i].isdigit():
                num += body[i]
                i += 1
            cnt = int(num) if num else 1
            stack[-1][sym] = stack[-1].get(sym, 0) + cnt
        elif ch == '·':
            i += 1
            num = ''
            while i < n and body[i].isdigit():
                num += body[i]
                i += 1
            k = int(num) if num else 1
            j = i
            while j < n and body[j] != '·':
                j += 1
            sub_tok = body[i:j]
            if sub_tok:
                _, sub_counts, sub_q = parse_species(sub_tok)
                for kk, vv in sub_counts.items():
                    counts[kk] = counts.get(kk, 0) + vv * k
                charge += sub_q * k
            i = j
        else:
            raise ValueError('无法解析字符 %r（物种 %r）' % (ch, tok))
    if len(stack) != 1:
        raise ValueError('括号不匹配: %r' % tok)
    return coef, counts, charge


def check(eq):
    s = norm(eq)
    if s.count('=') != 1:
        return 'unparsable', '等号/箭头数量异常: %r' % eq
    left, right = s.split('=')
    acc = {}
    charge = 0.0
    for side, sign in ((left, 1), (right, -1)):
        for tok in split_side(side):
            try:
                coef, counts, q = parse_species(tok)
            except Exception as exc:  # noqa: BLE001
                return 'unparsable', str(exc)
            for k, v in counts.items():
                acc[k] = acc.get(k, 0) + sign * v * coef
            charge += sign * q * coef
    diffs = ['%s:%g' % (k, v) for k, v in acc.items() if abs(v) > 1e-6]
    if abs(charge) > 1e-6:
        diffs.append('电荷:%g' % charge)
    return ('ok' if not diffs else 'bad'), ' '.join(diffs)


def load(path):
    obj = json.load(open(path, encoding='utf-8-sig'))
    if isinstance(obj, dict):
        return obj.get('equations') or [], obj.get('judges') or []
    return obj, []


def main():
    if len(sys.argv) < 2:
        print('用法: python scripts/check_balance.py <json>')
        return 2
    eqs, judges = load(sys.argv[1])
    bad = 0
    for it in eqs:
        eq = it.get('answer') or it.get('eq') or ''
        status, msg = check(eq)
        if status != 'ok':
            bad += 1
            print('[%s] %s\t%s\n\t-> %s' % (status, it.get('id', '?'), eq, msg))
    jbad = 0
    for it in judges:
        jid = it.get('id', '?')
        if not isinstance(it.get('answer'), bool):
            jbad += 1
            print("[judge] %s\tanswer 必须是 true/false" % jid)
        if not str(it.get('statement', '')).strip():
            jbad += 1
            print('[judge] %s\t缺 statement' % jid)
        if it.get('answer') is False and not str(it.get('correction', '')).strip():
            jbad += 1
            print('[judge] %s\t错句必须给 correction' % jid)
    print('方程式 %d 条，问题 %d 条；判断 %d 条，问题 %d 条' % (len(eqs), bad, len(judges), jbad))
    return 1 if (bad or jbad) else 0


if __name__ == '__main__':
    sys.exit(main())
