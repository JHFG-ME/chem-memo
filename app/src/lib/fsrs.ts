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
    enable_short_term: true,
    learning_steps: ['1m', '10m'],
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
  const { card } = scheduler.next(toFsrs(row), new Date(now), grade)
  return { row: fromFsrs(row.cardId, card, rating, now), days: card.scheduled_days }
}

/** "X 天后复习"的文案 */
export function intervalText(days: number): string {
  if (days <= 0) return '稍后再复习'
  if (days === 1) return '明天复习'
  return `${days} 天后复习`
}
