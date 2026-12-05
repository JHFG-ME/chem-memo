import Dexie, { type Table } from 'dexie'

export interface Card {
  id: string
  type: 'equation'
  chapter: string
  module: string
  section?: string
  page: number
  question: string
  answer: string
  phenomenon?: string
  principle?: string
  pitfall?: string
  tags?: string[]
  sourceText?: string
  chapterOrder?: number
  starred?: boolean
  disabled?: boolean
}

export interface JudgeCard {
  id: string
  chapter: string
  module: string
  page: number
  statement: string
  answer: boolean
  correction?: string
  why?: string
  tags?: string[]
  sourceText?: string
  chapterOrder?: number
}

export type CardState = 0 | 1 | 2 | 3
export type Rating = 1 | 2 | 3 // Again / Hard / Good

export interface SrsRow {
  cardId: string
  due: number
  stability: number
  difficulty: number
  reps: number
  lapses: number
  /** 累计「忘记」次数——常错池按它排序，只增不清 */
  wrongs: number
  state: CardState
  elapsedDays: number
  scheduledDays: number
  learningSteps: number
  lastRating: Rating
  lastReviewedAt: number
}

export interface JudgeStat {
  cardId: string
  attempts: number
  wrongs: number
  lastResult: 'right' | 'wrong' | null
  lastAt: number
}

export interface StatRow {
  date: string
  reviewed: number
  again: number
  hard: number
  good: number
  durationMs: number
  judgeCount: number
  judgeWrong: number
}

export interface SettingRow {
  key: string
  value: unknown
}

export interface SessionSnapshot {
  id: 'current'
  kind: 'equation' | 'judge'
  queue: string[]
  index: number
  retryIds: string[]
  startedAt: number
  updatedAt: number
  meta?: {
    judgeGroupSize?: number
    scope?: string
    wrongIds?: string[]
  }
}

export interface Settings {
  examDate: string
  newPerDay: number
  reviewPerDay: number
  holdNewIfDue: boolean
  maxSameModule: number
  remindOn: boolean
  remindAt: string
  theme: 'system' | 'light' | 'dark'
  fontScale: 'sm' | 'md' | 'lg'
  onboarded: boolean
  lastBackupAt: number
  draftOpen: boolean
}

export const DEFAULT_SETTINGS: Settings = {
  examDate: '2027-06-07',
  newPerDay: 15,
  reviewPerDay: 120,
  holdNewIfDue: true,
  maxSameModule: 3,
  remindOn: true,
  remindAt: '21:30',
  theme: 'system',
  fontScale: 'md',
  onboarded: false,
  lastBackupAt: 0,
  draftOpen: false,
}

export class ChemDB extends Dexie {
  cards!: Table<Card, string>
  judgeCards!: Table<JudgeCard, string>
  srs!: Table<SrsRow, string>
  judgeStats!: Table<JudgeStat, string>
  stats!: Table<StatRow, string>
  settings!: Table<SettingRow, string>
  session!: Table<SessionSnapshot, string>

  constructor() {
    super('chem-memo')
    this.version(1).stores({
      cards: 'id, chapter, module, page, *tags',
      judgeCards: 'id, chapter, module, page, *tags',
      srs: 'cardId, due, state',
      judgeStats: 'cardId, wrongs',
      stats: 'date',
      settings: 'key',
      session: 'id',
    })
  }
}

export const db = new ChemDB()
