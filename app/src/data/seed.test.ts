import { describe, expect, it } from 'vitest'
import { seedCards, seedJudge } from './seed'
import { tokenize } from '../chem/chem'

describe('内容质量门（PRD §11）', () => {
  it('方程式卡字段完整、id 唯一', () => {
    const ids = new Set<string>()
    for (const c of seedCards) {
      expect(c.id, c.id).toMatch(/^ch\d+-m\d+-e\d+$/)
      expect(ids.has(c.id), `重复 id: ${c.id}`).toBe(false)
      ids.add(c.id)
      expect(c.chapter, c.id).toBeTruthy()
      expect(c.module, c.id).toBeTruthy()
      expect(Number.isInteger(c.page), `${c.id} 缺 page`).toBe(true)
      expect(c.page, c.id).toBeGreaterThan(0)
      expect(c.question.length, c.id).toBeGreaterThan(4)
      expect(c.answer.length, c.id).toBeGreaterThan(3)
      expect(c.sourceText, `${c.id} 缺 sourceText`).toBeTruthy()
      expect(c.type).toBe('equation')
    }
  })

  it('判断题：false 必须给正确说法与原因，true 必须有依据', () => {
    const ids = new Set<string>()
    for (const j of seedJudge) {
      expect(j.id, j.id).toMatch(/^ch\d+-m\d+-j\d+$/)
      expect(ids.has(j.id), `重复 id: ${j.id}`).toBe(false)
      ids.add(j.id)
      expect(Number.isInteger(j.page), `${j.id} 缺 page`).toBe(true)
      expect(j.module, j.id).toBeTruthy()
      expect(j.sourceText, `${j.id} 缺 sourceText`).toBeTruthy()
      if (j.answer === false) {
        expect(j.correction, `${j.id} 缺 correction`).toBeTruthy()
        expect(j.why, `${j.id} 缺 why`).toBeTruthy()
      } else {
        expect(j.why, `${j.id} 正确项缺 why`).toBeTruthy()
      }
    }
  })

  it('效用：四章全覆盖，且每章不少于 10 张卡', () => {
    expect(seedCards.length).toBeGreaterThanOrEqual(20)
    expect(seedJudge.length).toBeGreaterThanOrEqual(10)
    const chapters = new Set([...seedCards, ...seedJudge].map((c) => c.chapter))
    for (const ch of ['第1章', '第5章', '第6章', '第8章']) {
      expect([...chapters].some((c) => c.startsWith(ch)), `缺少 ${ch} 的卡片`).toBe(true)
    }
    const byChapter = new Map<string, number>()
    for (const c of [...seedCards, ...seedJudge]) {
      const key = c.chapter.slice(0, 3)
      byChapter.set(key, (byChapter.get(key) ?? 0) + 1)
    }
    for (const [ch, n] of byChapter) {
      expect(n, `${ch} 只有 ${n} 张，低于 10 张`).toBeGreaterThanOrEqual(10)
    }
  })

  it('第 6 章方程式不少于 40 张，第 8 章判断题不少于 15 张', () => {
    expect(seedCards.filter((c) => c.chapter.startsWith('第6章')).length).toBeGreaterThanOrEqual(40)
    expect(seedJudge.filter((j) => j.chapter.startsWith('第8章')).length).toBeGreaterThanOrEqual(15)
  })

  it('第 5 章四个模块都有足够方程式（不再只有钠和铁）', () => {
    const ch5 = seedCards.filter((c) => c.chapter.startsWith('第5章'))
    expect(ch5.length).toBeGreaterThanOrEqual(55)
    for (const key of ['模块1', '模块2', '模块3', '模块4']) {
      const n = ch5.filter((c) => c.module.startsWith(key)).length
      expect(n, `第5章 ${key} 只有 ${n} 张`).toBeGreaterThanOrEqual(6)
    }
  })

  it('所有公式标记成对闭合', () => {
    for (const c of [...seedCards, ...seedJudge]) {
      const text = typeof c.answer === 'string'
        ? [c.answer, c.question, c.pitfall, c.principle]
        : [c.statement, c.correction, c.why]
      for (const t of text) {
        if (!t) continue
        const opens = (t.match(/_\{/g) ?? []).length + (t.match(/\^\{/g) ?? []).length
        const closes = (t.match(/\}/g) ?? []).length
        expect(opens, `${c.id} 标记不闭合: ${t}`).toBe(closes)
      }
    }
  })

  it('渲染器能解析每条答案且不产生空 token', () => {
    for (const c of seedCards) {
      const toks = tokenize(c.answer)
      expect(toks.length, c.id).toBeGreaterThan(0)
      expect(toks.some((t) => t.v.trim().length > 0)).toBe(true)
    }
  })
})
