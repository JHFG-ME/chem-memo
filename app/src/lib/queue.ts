import type { Card, Settings, SrsRow } from '../db/schema'

export interface TodayPlan {
  due: Card[]
  fresh: Card[]
  dueTotal: number
  newTotal: number
  queue: Card[]
}

/** 今日队列：到期优先 → 新卡；应用上限、到期不清完不推新卡、同模块连续 ≤ N */
export function buildQueue(
  cards: Card[],
  srs: Map<string, SrsRow>,
  settings: Settings,
  now = Date.now(),
): TodayPlan {
  const usable = cards.filter((c) => !(c as Card & { disabled?: boolean }).disabled)

  const dueAll = usable
    .filter((c) => {
      const row = srs.get(c.id)
      return row && row.state !== 0 && row.due <= now
    })
    .sort((a, b) => (srs.get(a.id)!.due - srs.get(b.id)!.due))
  const due = dueAll.slice(0, settings.reviewPerDay)

  const freshAll = usable
    .filter((c) => {
      const row = srs.get(c.id)
      return !row || row.state === 0
    })
    .sort((a, b) => order(a) - order(b))
  let fresh = freshAll.slice(0, settings.newPerDay)
  if (settings.holdNewIfDue && dueAll.length > 0) fresh = []

  const queue = interleave(due, fresh, settings.maxSameModule)
  return { due, fresh, dueTotal: dueAll.length, newTotal: freshAll.length, queue }
}

function order(c: Card): number {
  const ch = c.chapterOrder ?? 99
  return ch * 10000 + c.page * 10
}

/** 贪心穿插：下一个与最近 N 张不同 module；没有别的就放行 */
function interleave(due: Card[], fresh: Card[], maxSame: number): Card[] {
  const rest = [...due, ...fresh]
  const out: Card[] = []
  while (rest.length) {
    let pick = rest.findIndex((c) => {
      const recent = out.slice(-maxSame)
      const blocked = recent.length === maxSame && recent.every((r) => r.module === c.module)
      return !blocked
    })
    if (pick === -1) pick = 0
    out.push(rest.splice(pick, 1)[0]!)
  }
  return out
}

/** 未来 7 天到期预测（今日起） */
export function forecast7(cards: Card[], srs: Map<string, SrsRow>, now = Date.now()): number[] {
  const dayMs = 86400000
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const buckets = Array.from({ length: 7 }, () => 0)
  for (const c of cards) {
    const row = srs.get(c.id)
    if (!row || row.state === 0) continue
    const idx = Math.floor((row.due - start.getTime()) / dayMs)
    if (idx >= 0 && idx < 7) buckets[idx] = (buckets[idx] ?? 0) + 1
  }
  return buckets
}
