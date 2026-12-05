import type { ReactNode } from 'react'

export type Tok = { k: 't' | 'sub' | 'sup' | 'arrow'; v: string; g?: '→' | '⇌' }

/** 解析存储标记：_{下标}、^{上标}、—条件→、—条件⇌ */
export function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  const re = /_\{([^{}]*)\}|\^\{([^{}]*)\}|—([^—→⇌]*)(→|⇌)/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(src)) !== null) {
    if (m.index > last) out.push({ k: 't', v: src.slice(last, m.index) })
    if (m[1] !== undefined) out.push({ k: 'sub', v: m[1] })
    else if (m[2] !== undefined) out.push({ k: 'sup', v: m[2] })
    else out.push({ k: 'arrow', v: m[3] ?? '', g: (m[4] as '→' | '⇌') ?? '→' })
    last = re.lastIndex
  }
  if (last < src.length) out.push({ k: 't', v: src.slice(last) })
  return out
}

/**
 * 纯文本兜底：给没有标记的化学式补上下标。
 * 1) 物种后的 2+/− 视为电荷上标；2) 空格后独立的 2- 也视为电荷；
 * 3) 元素或右括号后的数字视为下标；4) 行首/运算符后的数字保持系数原样。
 */
export function autoMark(src: string): string {
  let s = src
  s = s.replace(/([A-Za-z\)\]])(\d{0,2})([+\-−])(?=$|[\s=→）)])/g, '$1^{$2$3}')
  s = s.replace(/(^|\s)(\d{1,2})([+\-−])(?=$|[\s=→])/g, '$1^{$2$3}')
  s = s.replace(/([A-Za-z\)])(\d+)/g, '$1_{$2}')
  return s
}

/** 先解析标记，再只对纯文本片段跑兜底 */
export function tokens(src: string): Tok[] {
  const out: Tok[] = []
  for (const t of tokenize(src)) {
    if (t.k !== 't') {
      out.push(t)
      continue
    }
    if (!/[A-Za-z\)\]]/.test(t.v)) {
      out.push(t)
      continue
    }
    for (const inner of tokenize(autoMark(t.v))) out.push(inner)
  }
  return out
}

const SUBS: Record<string, string> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '−': '₋', '=': '₌', '(': '₍', ')': '₎',
}
const SUPS: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '−': '⁻', 'n': 'ⁿ',
}

function mapText(v: string, table: Record<string, string>): string {
  return Array.from(v).map((ch) => table[ch] ?? ch).join('')
}

/** 复制用纯文本：转 Unicode 上下标，箭头转 → */
export function toPlain(src: string): string {
  return tokens(src)
    .map((t) => {
      if (t.k === 'sub') return mapText(t.v, SUBS)
      if (t.k === 'sup') return mapText(t.v, SUPS)
      if (t.k === 'arrow') return t.v ? `→(${t.v})` : (t.g ?? '→')
      return t.v
    })
    .join('')
}

/* 字号继承母级，字重交给 .chem-t（600）——之前全去掉加粗反而显细弱 */
const TONE = {
  t: 'chem-t',
  sub: 'chem-sub',
  sup: 'chem-sup',
}

/* 等号在多数中英混排字体里短得像连字符，单独包一层横向拉宽，才像化学方程式 */
function renderText(v: string, key: string): ReactNode {
  if (!v.includes('=')) return v
  return v.split('=').map((seg, i, arr) => (
    <span key={`${key}-${i}`}>
      {seg}
      {i < arr.length - 1 ? <span className="chem-eq">=</span> : null}
    </span>
  ))
}

/* 箭头上的条件（如 MnO_{2}/△）也可能带下标，同样要解析 */
function renderCond(v: string): ReactNode {
  return tokens(v).map((t, i) => {
    if (t.k === 'sub') {
      return (
        <span key={i} className={TONE.sub}>
          {t.v}
        </span>
      )
    }
    if (t.k === 'sup') {
      return (
        <span key={i} className={TONE.sup}>
          {t.v}
        </span>
      )
    }
    if (t.k === 'arrow') return null
    return (
      <span key={i} className={TONE.t}>
        {t.v}
      </span>
    )
  })
}

export function ChemText({
  text,
  className = '',
  size = 'text-[1em]',
}: {
  text: string
  className?: string
  size?: string
}): ReactNode {
  return (
    <span className={`chem inline ${size} ${className}`}>
      {tokens(text).map((t, i) => {
        if (t.k === 'arrow') {
          return (
            <span key={i} className="chem-arrow inline-flex flex-col items-center align-middle">
              {t.v ? <span className="chem-arrow-cond">{renderCond(t.v)}</span> : null}
              <span className="chem-arrow-glyph">{t.g ?? '→'}</span>
            </span>
          )
        }
        return (
          <span key={i} className={TONE[t.k === 't' ? 't' : t.k]}>
            {t.k === 't' ? renderText(t.v, String(i)) : t.v}
          </span>
        )
      })}
    </span>
  )
}
