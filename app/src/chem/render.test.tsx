import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { ChemText, toPlain } from './chem'
import { seedCards } from '../data/seed'

function html(s: string): string {
  return renderToStaticMarkup(<ChemText text={s} /> as never)
}

describe('化学式渲染：所有卡片字段都不能漏出存储标记', () => {
  it('易错/现象/原理 里的 _{ } ^{ } 必须被吃掉', () => {
    const sample = 'S_{2}Cl_{2} 中 S 为 +1 价，Cl 为 −1 价'
    const out = html(sample)
    expect(out).not.toContain('_{')
    expect(out).not.toContain('^{')
    expect(out).toContain('chem-sub')
  })

  it('全部种子卡的 question/answer/phenomenon/principle/pitfall 渲染后都不含标记', () => {
    const offenders: string[] = []
    for (const c of seedCards) {
      for (const [field, v] of Object.entries({
        question: c.question,
        answer: c.answer,
        phenomenon: c.phenomenon,
        principle: c.principle,
        pitfall: c.pitfall,
      })) {
        if (typeof v !== 'string' || !v) continue
        const out = html(v)
        // 残留标记：_{ ^{ 或未识别的 "—条件→/⇌"（正文里的破折号不算）
        if (out.includes('_{') || out.includes('^{') || /—[^—→⇌]*[→⇌]/.test(out)) {
          offenders.push(`${c.id}.${field}: ${v.slice(0, 40)}`)
        }
      }
    }
    expect(offenders).toEqual([])
  })

  it('复制成纯文本时用的是 Unicode 下标', () => {
    expect(toPlain('S_{2}Cl_{2}')).toBe('S₂Cl₂')
  })
})
