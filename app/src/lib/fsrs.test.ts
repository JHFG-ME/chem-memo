import { describe, expect, it } from 'vitest'
import { emptySrs, intervalText, rate } from './fsrs'

describe('FSRS 三档', () => {
  it('新卡第一次评级后 reps +1', () => {
    const row = emptySrs('c1')
    const r = rate(row, 3, row.lastReviewedAt + 1000)
    expect(r.row.reps).toBe(row.reps + 1)
    expect(r.row.lastRating).toBe(3)
  })

  it('「忘记」把间隔压到 1 天左右，并记一次 lapse（Review 态）', () => {
    const now = Date.now()
    const row = {
      ...emptySrs('c1', now - 30 * 86400000),
      state: 2 as const,
      stability: 12,
      difficulty: 5,
      reps: 3,
      scheduledDays: 10,
      due: now - 86400000,
      lastReviewedAt: now - 10 * 86400000,
    }
    const r = rate(row, 1, now)
    expect(r.row.due).toBeGreaterThan(now)
    expect(r.row.due - now).toBeLessThanOrEqual(1.5 * 86400000)
    expect(r.row.lapses).toBe(row.lapses + 1)
    expect(r.row.state).toBe(2) // 关掉短期步骤后，「忘记」仍留在 Review 态、只是把间隔压回 1 天
  })

  it('新卡第一次按「忘记」进 1 天内的重学，不留在分钟级', () => {
    const row = emptySrs('c2')
    const r = rate(row, 1, row.lastReviewedAt + 1000)
    expect(r.row.reps).toBe(row.reps + 1)
    expect(r.row.due).toBeGreaterThan(row.lastReviewedAt)
    expect(r.row.due - row.lastReviewedAt).toBeLessThanOrEqual(3 * 86400000)
  })

  it('新卡按「会了」直接排到下一天或更远，不会当天再回来', () => {
    const row = emptySrs('c3')
    const now = row.lastReviewedAt
    const r = rate(row, 3, now)
    expect(r.row.due - now).toBeGreaterThan(20 * 3600000)
    expect(r.days).toBeGreaterThanOrEqual(1)
  })

  it('Review 态「会了」间隔明显推后', () => {
    const now = Date.now()
    const row = {
      ...emptySrs('c1', now - 30 * 86400000),
      state: 2 as const,
      stability: 12,
      difficulty: 5,
      reps: 3,
      scheduledDays: 10,
      due: now - 86400000,
      lastReviewedAt: now - 10 * 86400000,
    }
    const r = rate(row, 3, now)
    expect(r.days).toBeGreaterThanOrEqual(1)
    expect(r.row.due).toBeGreaterThan(now + 86400000)
  })

  it('间隔文案', () => {
    expect(intervalText(0)).toBe('稍后再复习')
    expect(intervalText(1)).toBe('明天复习')
    expect(intervalText(4)).toBe('4 天后复习')
  })
})
