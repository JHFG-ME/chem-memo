import {
  fsrs,
  createEmptyCard,
  generatorParameters,
  Rating as FRating,
  State as FState,
  type Card as FCard,
} from 'ts-fsrs'
import type { Rating, SrsRow, CardState } from '../db/schema'

const scheduler = fsrs(
  generatorParameters({
    enable_fuzz: true,
    // 不做分钟级的短期步骤：背完一张卡就该"明天/几天后"再见，
    // 否则刚背完 10 分钟又会回到今日队列，看上去像没有周期规划。
    enable_short_term: false,
    learning_steps: [],
    // 高三冲刺用，间隔比默认更密：会了最多排到 14 天，模糊最多到 8 天左右
    request_retention: 0.95,
    maximum_interval: 14,
  }),
)

export function emptySrs(cardId: string, now = Date.now()): SrsRow {
  const c = createEmptyCard(new Date(now))
  return fromFsrs(cardId, c, 1, now)
}

function fromFsrs(cardId: string, c: FCard, rating: Rating, reviewedAt: number): SrsRow {
  return {
    cardId,
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    reps: c.reps,
    lapses: c.lapses,
    wrongs: 0,
    state: c.state as CardState,
    elapsedDays: c.elapsed_days,
    scheduledDays: c.scheduled_days,
    learningSteps: (c as unknown as { learning_steps?: number }).learning_steps ?? 0,
    lastRating: rating,
    lastReviewedAt: reviewedAt,
  }
}

function toFsrs(row: SrsRow): FCard {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsedDays,
    scheduled_days: row.scheduledDays,
    learning_steps: row.learningSteps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state as FState,
    last_review: row.lastReviewedAt ? new Date(row.lastReviewedAt) : undefined,
  }
}

/** 三档：1 忘记(Again) / 2 模糊(Hard) / 3 会了(Good) */
export function rate(row: SrsRow, rating: Rating, now = Date.now()): { row: SrsRow; days: number } {
  const grade = rating === 1 ? FRating.Again : rating === 2 ? FRating.Hard : FRating.Good
  const base = toFsrs(row)
  let { card } = scheduler.next(base, new Date(now), grade)

  // 「模糊」特判：FSRS 的 Hard 间隔只比 Good 短一点，用在背记上几乎分不出来。
  // 这里强制压到「会了」的 60% 以内，让三档在真正的时间轴上拉开差距。
  if (rating === 2) {
    const good = scheduler.next(base, new Date(now), FRating.Good).card
    const cap = Math.max(1, Math.round(good.scheduled_days * 0.6))
    if (card.scheduled_days > cap) {
      card = {
        ...card,
        scheduled_days: cap,
        due: new Date(now + cap * 86400000),
      }
    }
  }

  return { row: { ...fromFsrs(row.cardId, card, rating, now), wrongs: row.wrongs ?? 0 }, days: card.scheduled_days }
}

/** "X 天后复习"的文案 */
export function intervalText(days: number): string {
  if (days <= 0) return '稍后再复习'
  if (days === 1) return '明天复习'
  return `${days} 天后复习`
}
