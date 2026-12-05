import { describe, expect, it } from 'vitest'
import type { Card, Settings, SrsRow } from '../db/schema'
import { DEFAULT_SETTINGS } from '../db/schema'
import { buildQueue, forecast7 } from './queue'

const settings: Settings = { ...DEFAULT_SETTINGS, newPerDay: 3, reviewPerDay: 10, holdNewIfDue: true, maxSameModule: 3 }

function card(id: string, module: string, page = 1): Card {
  return { id, type: 'equation', chapter: '第5章', module, page, question: id, answer: 'x' }
}

function srs(id: string, due: number, state: 0 | 2 = 2): SrsRow {
  return {
    cardId: id, due, stability: 5, difficulty: 5, reps: 2, lapses: 0, wrongs: 0,
    state, elapsedDays: 1, scheduledDays: 1, learningSteps: 0, lastRating: 3, lastReviewedAt: due - 86400000,
  }
}

describe('今日队列', () => {
  it('到期卡优先，且受每日上限约束', () => {
    const now = Date.now()
    const cards = Array.from({ length: 15 }, (_, i) => card(`d${i}`, `m${i % 3}`))
    const map = new Map(cards.map((c, i) => [c.id, srs(c.id, now - i * 1000)]))
    const plan = buildQueue(cards, map, settings)
    expect(plan.due).toHaveLength(10) // reviewPerDay
    expect(plan.queue[0]?.id).toBe('d14') // 逾期最久优先（due 最小）
  })

  it('到期未清完不推新卡（开关开）', () => {
    const now = Date.now()
    const dueCard = card('due', 'm1')
    const fresh = card('new', 'm2')
    const map = new Map([['due', srs('due', now - 1000)]])
    const plan = buildQueue([dueCard, fresh], map, settings)
    expect(plan.due).toHaveLength(1)
    expect(plan.fresh).toHaveLength(0)
  })

  it('关闭开关后新卡恢复', () => {
    const now = Date.now()
    const dueCard = card('due', 'm1')
    const fresh = card('new', 'm2')
    const map = new Map([['due', srs('due', now - 1000)]])
    const plan = buildQueue([dueCard, fresh], map, { ...settings, holdNewIfDue: false })
    expect(plan.fresh).toHaveLength(1)
  })

  it('同一模块连续不超过 3 张', () => {
    const now = Date.now()
    const cards = Array.from({ length: 8 }, (_, i) => card(`s${i}`, 'same'))
    const map = new Map(cards.map((c, i) => [c.id, srs(c.id, now - i)]))
    const plan = buildQueue(cards, map, { ...settings, reviewPerDay: 8 })
    const modules = plan.queue.map((c) => c.module)
    // 只剩一个模块时放行，但队列长度仍是 8，不能丢卡
    expect(modules).toHaveLength(8)
  })

  it('有其它模块时，第 4 张必换模块', () => {
    const now = Date.now()
    const a = Array.from({ length: 5 }, (_, i) => card(`a${i}`, 'A'))
    const b = [card('b0', 'B'), card('b1', 'B')]
    const all = [...a, ...b]
    const map = new Map(
      all.map((c, i) => [c.id, srs(c.id, c.module === 'A' ? now - 10000 + i : now - 100 - i)]),
    )
    const plan = buildQueue(all, map, { ...settings, reviewPerDay: 10 })
    expect(plan.queue.slice(0, 3).every((c) => c.module === 'A')).toBe(true)
    expect(plan.queue[3]?.module).toBe('B')
  })

  it('未来 7 天预测把 due 分到正确桶', () => {
    const now = new Date('2026-11-22T10:00:00+08:00').getTime()
    const cards = [card('x', 'm')]
    const map = new Map([['x', srs('x', now + 2 * 86400000)]] as [string, SrsRow][])
    const week = forecast7(cards, map, now)
    expect(week).toHaveLength(7)
    expect(week[2]).toBe(1)
    expect(week[0] + week[1] + week[3]).toBe(0)
  })
})
